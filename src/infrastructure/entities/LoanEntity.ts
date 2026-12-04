import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { CopyEntity } from "./CopyEntity";
import { UserEntity } from "./UserEntity";

@Entity("loans")
export class LoanEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id", type: "integer" })
  userId: number;

  @ManyToOne(() => UserEntity, (user) => user.loans, { nullable: false })
  @JoinColumn({ name: "user_id" })
  user: UserEntity;

  @Column({ name: "copy_id", type: "integer" })
  copyId: number;

  @ManyToOne(() => CopyEntity, (copy) => copy.loans, { nullable: false })
  @JoinColumn({ name: "copy_id" })
  copy: CopyEntity;

  @Column({ name: "borrowed_at", type: "timestamp" })
  borrowedAt: Date;

  @Column({ name: "due_date", type: "timestamp" })
  dueDate: Date;

  @Column({ name: "returned_at", type: "timestamp", nullable: true })
  returnedAt: Date | null;
}
