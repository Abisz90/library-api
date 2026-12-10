import type { Loan } from "./Loan";

/** A tag kölcsönzési helyzete, amely alapján eldönthető, indíthat-e új kölcsönzést. */
export interface BorrowerStatus {
  activeLoanCount: number;
  hasOverdueLoan: boolean;
}

/** A Loan repository szerződése (megvalósítás: Infrastructure/repositories/LoanRepository). */
export interface ILoanRepository {
  findAll(): Promise<Loan[]>;
  findByUserId(userId: number): Promise<Loan[]>;
  findById(id: number): Promise<Loan | null>;
  countActiveByUserId(userId: number): Promise<number>;
  /**
   * Egy tranzakcióban: zárolja a tagot, lekérdezi a kölcsönzési helyzetét, és átadja
   * a checkRules függvénynek (ha az hibát dob, a tranzakció visszagördül). Ezután
   * lefoglalja a könyv egyik szabad példányát, és létrehozza rá a kölcsönzést.
   * Ha nincs szabad példány, null-t ad vissza.
   */
  borrowAvailableCopy(
    userId: number,
    bookId: number,
    now: Date,
    checkRules: (status: BorrowerStatus) => void,
  ): Promise<Loan | null>;
  /**
   * Egy tranzakcióban lezárja a kölcsönzést, és a példányt újra szabaddá teszi.
   * Ha a kölcsönzést közben már lezárták, false-t ad vissza.
   */
  completeReturn(id: number, now: Date): Promise<boolean>;
}
