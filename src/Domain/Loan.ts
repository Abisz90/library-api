import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Copy } from "./Copy";
import { User } from "./User";

export const LOAN_PERIOD_DAYS = 30;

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
}
