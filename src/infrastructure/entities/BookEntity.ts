import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { CopyEntity } from "./CopyEntity";

@Entity("books")
export class BookEntity {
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

  @Column({ type: "text", nullable: true })
  subjects: string | null;

  @CreateDateColumn({ name: "created_at", type: "timestamp" })
  createdAt: Date;

  @DeleteDateColumn({ name: "deleted_at", type: "timestamp", nullable: true })
  deletedAt: Date | null;

  // cascade: a példányok a könyvvel együtt mentődnek (aggregátum)
  @OneToMany(() => CopyEntity, (copy) => copy.book, { cascade: ["insert"] })
  copies: CopyEntity[];
}
