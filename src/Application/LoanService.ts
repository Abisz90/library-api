import { CreateLoanDto, LoanResponseDto } from "../Communication/dto/LoanDto";
import { LoanMapper } from "../Communication/mappers/LoanMapper";
import type { IBookRepository } from "../Domain/IBookRepository";
import type { BorrowerStatus, ILoanRepository } from "../Domain/ILoanRepository";
import type { IUserRepository } from "../Domain/IUserRepository";
import { Loan, MAX_ACTIVE_LOANS } from "../Domain/Loan";
import type { UserRole } from "../Domain/User";
import { BOOK_LIST_CACHE_KEY } from "./BookService";
import { AppError } from "./errors";
import type { ICacheService } from "./ICacheService";

export class LoanService {
  constructor(
    private readonly loanRepository: ILoanRepository,
    private readonly bookRepository: IBookRepository,
    private readonly userRepository: IUserRepository,
    private readonly cache: ICacheService,
  ) {}

  // Tag: csak a saját kölcsönzései; admin: az összes kölcsönzés.
  async list(userId: number, role: UserRole): Promise<LoanResponseDto[]> {
    const loans =
      role === "admin"
        ? await this.loanRepository.findAll()
        : await this.loanRepository.findByUserId(userId);
    return LoanMapper.toResponseDtoList(loans);
  }

  async borrow(userId: number, dto: CreateLoanDto): Promise<LoanResponseDto> {
    // A token a felhasználó törlése után még érvényes lehet, ezért ellenőrizzük.
    if (!(await this.userRepository.findById(userId))) {
      throw new AppError(401, "UNAUTHORIZED", "Bejelentkezés szükséges.");
    }

    // A logikailag törölt könyvet a repository nem adja vissza, arra nem indítható kölcsönzés.
    if (!(await this.bookRepository.findById(dto.bookId))) {
      throw new AppError(404, "BOOK_NOT_FOUND", "A keresett könyv nem található.");
    }

    // A szabályokat a repository a tranzakción belül, a tag zárolása után futtatja le,
    // így két egyidejű kérés sem tudja túllépni a limitet.
    const loan = await this.loanRepository.borrowAvailableCopy(
      userId,
      dto.bookId,
      new Date(),
      (status) => this.checkBorrowRules(status),
    );
    if (!loan) {
      throw new AppError(409, "NO_AVAILABLE_COPY", "A könyvnek jelenleg nincs szabad példánya.");
    }
    // A könyvlistában szereplő availableCopies megváltozott.
    await this.cache.delete(BOOK_LIST_CACHE_KEY);
    return LoanMapper.toResponseDto(await this.findExistingLoan(loan.id));
  }

  async returnLoan(id: number): Promise<LoanResponseDto> {
    const loan = await this.findExistingLoan(id);
    // completeReturn akkor is false, ha a kölcsönzést közben egy másik kérés zárta le.
    if (!loan.isActive() || !(await this.loanRepository.completeReturn(id, new Date()))) {
      throw new AppError(409, "LOAN_ALREADY_RETURNED", "A kölcsönzést már lezárták.");
    }
    await this.cache.delete(BOOK_LIST_CACHE_KEY);
    return LoanMapper.toResponseDto(await this.findExistingLoan(id));
  }

  // Késedelmi tiltás és kölcsönzési limit.
  private checkBorrowRules(status: BorrowerStatus): void {
    if (status.hasOverdueLoan) {
      throw new AppError(
        409,
        "OVERDUE_LOAN_EXISTS",
        "Lejárt határidejű kölcsönzés van, új kölcsönzés csak a visszavitele után indítható.",
      );
    }
    if (status.activeLoanCount >= MAX_ACTIVE_LOANS) {
      throw new AppError(
        409,
        "LOAN_LIMIT_REACHED",
        `Egyszerre legfeljebb ${MAX_ACTIVE_LOANS} aktív kölcsönzés lehet.`,
      );
    }
  }

  private async findExistingLoan(id: number): Promise<Loan> {
    const loan = await this.loanRepository.findById(id);
    if (!loan) {
      throw new AppError(404, "LOAN_NOT_FOUND", "A keresett kölcsönzés nem található.");
    }
    return loan;
  }
}
