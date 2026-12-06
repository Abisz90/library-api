/** A Loan repository szerződése (megvalósítás: Infrastructure/repositories/LoanRepository). */
export interface ILoanRepository {
  countActiveByUserId(userId: number): Promise<number>;
}
