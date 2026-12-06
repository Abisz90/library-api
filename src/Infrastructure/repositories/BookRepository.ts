import type { Repository } from "typeorm";
import { Book } from "../../Domain/Book";
import type { BookChanges, IBookRepository } from "../../Domain/IBookRepository";

/** Az IBookRepository TypeORM-es megvalósítása. */
export class BookRepository implements IBookRepository {
  constructor(private readonly repo: Repository<Book>) {}

  // A logikailag törölt könyveket a TypeORM automatikusan kiszűri.
  async findAll(): Promise<Book[]> {
    return this.repo.find({
      relations: { copies: true },
      order: { id: "ASC", copies: { id: "ASC" } },
    });
  }

  async findById(id: number): Promise<Book | null> {
    return this.repo.findOne({
      where: { id },
      relations: { copies: true },
      order: { copies: { id: "ASC" } },
    });
  }

  // A törölt könyveket is nézi, mert az ISBN egyedisége rájuk is vonatkozik.
  async existsByIsbn(isbn: string): Promise<boolean> {
    return this.repo.exists({ where: { isbn }, withDeleted: true });
  }

  // A példányok a cascade miatt a könyvvel együtt mentődnek.
  async save(book: Book): Promise<Book> {
    const saved = await this.repo.save(book);
    return (await this.findById(saved.id)) as Book;
  }

  async update(id: number, changes: BookChanges): Promise<Book | null> {
    if (Object.keys(changes).length > 0) {
      await this.repo.update({ id }, changes);
    }
    return this.findById(id);
  }

  async softDelete(id: number): Promise<void> {
    await this.repo.softDelete({ id });
  }
}
