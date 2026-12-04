import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import type { CopyStatus } from "../../domain/Copy";
import { BookEntity } from "./BookEntity";
import { LoanEntity } from "./LoanEntity";

@Entity("copies")
export class CopyEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "book_id", type: "integer" })
  bookId: number;

  @ManyToOne(() => BookEntity, (book) => book.copies, { nullable: false })
  @JoinColumn({ name: "book_id" })
  book: BookEntity;

  @Column({ name: "inventory_code", type: "varchar", length: 255, unique: true })
  inventoryCode: string;

  @Column({ type: "varchar", length: 20, default: "available" })
  status: CopyStatus;

  @OneToMany(() => LoanEntity, (loan) => loan.copy)
  loans: LoanEntity[];
}
