import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Copy } from "./Copy";

export interface NewBookData {
  title: string;
  author: string;
  isbn: string;
  publishedYear: number | null;
  pageNumber: number | null;
  publishers: string | null;
  coverLink: string | null;
  subjects: string | null;
}

/**
 * Aggregate root: a könyv és a fizikai példányai (Copy) egy egységet alkotnak.
 * Példány csak a könyvön keresztül jöhet létre (Book.create).
 */
@Entity("books")
export class Book {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 255 })
  title: string;

  @Column({ type: "varchar", length: 255 })
  author: string;

  @Column({ type: "varchar", length: 20, unique: true })
  isbn: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  publishers: string | null;

  @Column({ name: "published_year", type: "integer", nullable: true })
  publishedYear: number | null;

  @Column({ name: "page_number", type: "integer", nullable: true })
  pageNumber: number | null;

  @Column({ name: "cover_link", type: "varchar", length: 255, nullable: true })
  coverLink: string | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  subjects: string | null;

  @CreateDateColumn({ name: "created_at", type: "timestamp" })
  createdAt: Date;

  @DeleteDateColumn({ name: "deleted_at", type: "timestamp", nullable: true })
  deletedAt: Date | null;

  // cascade: a példányok a könyvvel együtt mentődnek
  @OneToMany(() => Copy, (copy) => copy.book, { cascade: ["insert"] })
  copies: Copy[];

  get totalCopies(): number {
    return this.copies?.length ?? 0;
  }

  get availableCopies(): number {
    return (this.copies ?? []).filter((copy) => copy.isAvailable()).length;
  }

  // Törlési szabály: nem törölhető, amíg van kikölcsönzött példánya.
  canBeDeleted(): boolean {
    return (this.copies ?? []).every((copy) => copy.isAvailable());
  }

  // Új könyv létrehozása a megadott számú, szabad példánnyal.
  static create(data: NewBookData, copyCount: number): Book {
    const book = Object.assign(new Book(), data);
    book.copies = [];
    for (let i = 1; i <= copyCount; i++) {
      const copy = new Copy();
      copy.inventoryCode = Book.inventoryCodeFor(data.isbn, i);
      copy.status = "available";
      book.copies.push(copy);
    }
    return book;
  }

  // Leltári szám: ISBN + sorszám, pl. 9780134494166-001
  private static inventoryCodeFor(isbn: string, index: number): string {
    return `${isbn}-${String(index).padStart(3, "0")}`;
  }
}
