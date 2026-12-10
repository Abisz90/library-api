import { Request, Response } from "express";
import { LoanService } from "../../Application/LoanService";
import { CreateLoanDto } from "../../Communication/dto/LoanDto";
import { checkInteger, ensureObject, parseId, validationError } from "../validation";

// Minden végpont az authMiddleware után fut, így a req.user biztosan létezik.
export class LoanController {
  constructor(private readonly loanService: LoanService) {}

  // GET /api/v1/loans
  list = async (req: Request, res: Response): Promise<void> => {
    const { userId, role } = req.user!;
    res.status(200).json(await this.loanService.list(userId, role));
  };

  // POST /api/v1/loans
  create = async (req: Request, res: Response): Promise<void> => {
    const dto = validateCreateLoan(req.body);
    res.status(201).json(await this.loanService.borrow(req.user!.userId, dto));
  };

  // PATCH /api/v1/loans/:id/return
  returnLoan = async (req: Request, res: Response): Promise<void> => {
    const id = parseId(req.params.id);
    res.status(200).json(await this.loanService.returnLoan(id));
  };
}

function validateCreateLoan(rawBody: unknown): CreateLoanDto {
  const body = ensureObject(rawBody);
  const errors: string[] = [];
  checkInteger(body, "bookId", 1, 2147483647, errors);
  if (errors.length > 0) throw validationError(errors);
  return { bookId: body.bookId as number };
}
