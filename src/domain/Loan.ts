export const LOAN_PERIOD_DAYS = 30;

export class Loan {
  constructor(
    public readonly id: number | null,
    public readonly userId: number,
    public readonly copyId: number,
    public readonly borrowedAt: Date,
    public readonly dueDate: Date,
    public returnedAt: Date | null = null,
  ) {}

  isActive(): boolean {
    return this.returnedAt === null;
  }

  isOverdue(now: Date = new Date()): boolean {
    return this.isActive() && this.dueDate < now;
  }
}
