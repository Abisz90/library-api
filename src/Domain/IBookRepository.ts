import type { Book } from "./Book";

export type BookChanges = Partial<
  Pick<
    Book,
    | "title"
    | "author"
    | "publishedYear"
    | "pageNumber"
    | "publishers"
    | "coverLink"
    | "subjects"
  >
>;

/**
 * A Book aggregátum repository-jának szerződése. Az Application réteg ezt az
 * interfészt használja, a TypeORM-es megvalósítás az Infrastructure rétegben van.
 */
export interface IBookRepository {
  findAll(): Promise<Book[]>;
  findById(id: number): Promise<Book | null>;
  existsByIsbn(isbn: string): Promise<boolean>;
  save(book: Book): Promise<Book>;
  update(id: number, changes: BookChanges): Promise<Book | null>;
  softDelete(id: number): Promise<void>;
}
