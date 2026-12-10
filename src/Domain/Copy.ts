import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Book } from "./Book";
import { Loan } from "./Loan";

export type CopyStatus = "available" | "borrowed";

// Egy könyv fizikai példánya. Önállóan nem létezhet, a Book aggregátum része.
@Entity("copies")
export class Copy {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "book_id", type: "integer" })
  bookId: number;

  @ManyToOne(() => Book, (book) => book.copies, { nullable: false })
  @JoinColumn({ name: "book_id" })
  book: Book;

  @Column({ name: "inventory_code", type: "varchar", length: 255, unique: true })
  inventoryCode: string;

  @Column({ type: "varchar", length: 20, default: "available" })
  status: CopyStatus;

  @OneToMany(() => Loan, (loan) => loan.copy)
  loans: Loan[];

  isAvailable(): boolean {
    return this.status === "available";
  }

  // Elérhetőségi szabály: csak szabad példány kölcsönözhető ki.
  borrow(): void {
    if (!this.isAvailable()) {
      throw new Error(`A(z) ${this.inventoryCode} példány nem szabad.`);
    }
    this.status = "borrowed";
  }

  // Visszavételkor a példány újra kölcsönözhető.
  markAvailable(): void {
    this.status = "available";
  }
}
