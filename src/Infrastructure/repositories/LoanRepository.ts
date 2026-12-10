import { IsNull, LessThan, type FindManyOptions, type Repository } from "typeorm";
import { Copy } from "../../Domain/Copy";
import type { BorrowerStatus, ILoanRepository } from "../../Domain/ILoanRepository";
import { Loan } from "../../Domain/Loan";
import { User } from "../../Domain/User";

// A válaszhoz kell a példány és a könyv is. A withDeleted miatt a logikailag
// törölt könyvek kölcsönzési előzményei is megmaradnak a listában.
const WITH_COPY_AND_BOOK: FindManyOptions<Loan> = {
  relations: { copy: { book: true } },
  withDeleted: true,
};

/** Az ILoanRepository TypeORM-es megvalósítása. */
export class LoanRepository implements ILoanRepository {
  constructor(private readonly repo: Repository<Loan>) {}

  async findAll(): Promise<Loan[]> {
    return this.repo.find({ ...WITH_COPY_AND_BOOK, order: { borrowedAt: "DESC", id: "DESC" } });
  }

  async findByUserId(userId: number): Promise<Loan[]> {
    return this.repo.find({
      ...WITH_COPY_AND_BOOK,
      where: { userId },
      order: { borrowedAt: "DESC", id: "DESC" },
    });
  }

  async findById(id: number): Promise<Loan | null> {
    return this.repo.findOne({ ...WITH_COPY_AND_BOOK, where: { id } });
  }

  async countActiveByUserId(userId: number): Promise<number> {
    return this.repo.count({ where: { userId, returnedAt: IsNull() } });
  }

  async borrowAvailableCopy(
    userId: number,
    bookId: number,
    now: Date,
    checkRules: (status: BorrowerStatus) => void,
  ): Promise<Loan | null> {
    return this.repo.manager.transaction(async (manager) => {
      // A tag sorának zárolása: ugyanannak a tagnak az egyidejű kölcsönzései
      // egymás után futnak, így a limit és a késedelmi tiltás nem kerülhető meg.
      await manager
        .getRepository(User)
        .createQueryBuilder("user")
        .where("user.id = :userId", { userId })
        .setLock("pessimistic_write")
        .getOne();

      const loans = manager.getRepository(Loan);
      checkRules({
        activeLoanCount: await loans.count({ where: { userId, returnedAt: IsNull() } }),
        hasOverdueLoan: await loans.exists({
          where: { userId, returnedAt: IsNull(), dueDate: LessThan(now) },
        }),
      });

      // SELECT ... FOR UPDATE SKIP LOCKED: két egyidejű kérés nem kaphatja meg
      // ugyanazt a példányt; a már zárolt példányt a másik kérés átugorja.
      const copy = await manager
        .getRepository(Copy)
        .createQueryBuilder("copy")
        .where("copy.book_id = :bookId", { bookId })
        .andWhere("copy.status = :status", { status: "available" })
        .orderBy("copy.id", "ASC")
        .setLock("pessimistic_write")
        .setOnLocked("skip_locked")
        .getOne();
      if (!copy) return null;

      copy.borrow();
      await manager.save(copy);
      return manager.save(Loan.start(userId, copy, now));
    });
  }

  async completeReturn(id: number, now: Date): Promise<boolean> {
    return this.repo.manager.transaction(async (manager) => {
      // A kölcsönzés sorát zároljuk, így két egyidejű visszavétel nem futhat le kétszer.
      const loan = await manager.findOne(Loan, {
        where: { id },
        lock: { mode: "pessimistic_write" },
      });
      if (!loan || !loan.isActive()) return false;

      const copy = await manager.findOneByOrFail(Copy, { id: loan.copyId });
      loan.markReturned(now);
      copy.markAvailable();
      await manager.save(copy);
      await manager.save(loan);
      return true;
    });
  }
}
