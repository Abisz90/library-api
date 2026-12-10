import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Copy } from "./Copy";
import { User } from "./User";

// Automatikus határidő: a kölcsönzés napjától számított 30 nap.
export const LOAN_PERIOD_DAYS = 30;
// Kölcsönzési limit: egy tagnak egyszerre legfeljebb 5 aktív kölcsönzése lehet.
export const MAX_ACTIVE_LOANS = 5;

@Entity("loans")
export class Loan {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id", type: "integer" })
  userId: number;

  @ManyToOne(() => User, (user) => user.loans, { nullable: false })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "copy_id", type: "integer" })
  copyId: number;

  @ManyToOne(() => Copy, (copy) => copy.loans, { nullable: false })
  @JoinColumn({ name: "copy_id" })
  copy: Copy;

  @Column({ name: "borrowed_at", type: "timestamp" })
  borrowedAt: Date;

  @Column({ name: "due_date", type: "timestamp" })
  dueDate: Date;

  @Column({ name: "returned_at", type: "timestamp", nullable: true })
  returnedAt: Date | null;

  isActive(): boolean {
    return this.returnedAt === null;
  }

  isOverdue(now: Date = new Date()): boolean {
    return this.isActive() && this.dueDate < now;
  }

  // Új kölcsönzés egy (már kikölcsönzött állapotba tett) példányra, automatikus határidővel.
  static start(userId: number, copy: Copy, now: Date = new Date()): Loan {
    const loan = new Loan();
    loan.userId = userId;
    loan.copyId = copy.id;
    loan.copy = copy;
    loan.borrowedAt = now;
    loan.dueDate = new Date(now.getTime() + LOAN_PERIOD_DAYS * 24 * 60 * 60 * 1000);
    loan.returnedAt = null;
    return loan;
  }

  markReturned(now: Date = new Date()): void {
    this.returnedAt = now;
  }
}
