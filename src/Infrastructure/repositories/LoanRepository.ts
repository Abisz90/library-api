import { IsNull, type Repository } from "typeorm";
import type { ILoanRepository } from "../../Domain/ILoanRepository";
import { Loan } from "../../Domain/Loan";

/**
 * Az ILoanRepository TypeORM-es megvalósítása. Egyelőre csak a felhasználó
 * törléséhez szükséges lekérdezés; a kölcsönzések kezelése később bővíti.
 */
export class LoanRepository implements ILoanRepository {
  constructor(private readonly repo: Repository<Loan>) {}

  async countActiveByUserId(userId: number): Promise<number> {
    return this.repo.count({ where: { userId, returnedAt: IsNull() } });
  }
}
