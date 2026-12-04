import { Repository } from "typeorm";
import { Book } from "../../domain/Book";
import { Copy } from "../../domain/Copy";
import { AppDataSource } from "../database/dataSource";
import { BookEntity } from "../entities/BookEntity";
import { CopyEntity } from "../entities/CopyEntity";

export type BookChanges = Partial<
  Pick<
    BookEntity,
    | "title"
    | "author"
    | "publishedYear"
    | "pageNumber"
    | "publishers"
    | "coverLink"
    | "subjects"
  >
>;

// Az ORM-entitás és a domain objektum közötti átalakítás itt történik,
// így a domain réteg nem függ a TypeORM-tól.
export class BookRepository {
  // Lusta lekérés: a repository csak az adatbázis-kapcsolat felépülése után érhető el.
  private get repo(): Repository<BookEntity> {
    return AppDataSource.getRepository(BookEntity);
  }

  async findAll(): Promise<Book[]> {
    const entities = await this.repo.find({
      relations: { copies: true },
      order: { id: "ASC" },
    });
    return entities.map((entity) => this.toDomain(entity));
  }

  async findById(id: number): Promise<Book | null> {
    const entity = await this.repo.findOne({
      where: { id },
      relations: { copies: true },
    });
    return entity ? this.toDomain(entity) : null;
  }

  // A törölt könyveket is nézi, mert az ISBN egyedisége rájuk is vonatkozik.
  async existsByIsbn(isbn: string): Promise<boolean> {
    return this.repo.exists({ where: { isbn }, withDeleted: true });
  }

  async create(book: Book): Promise<Book> {
    const saved = await this.repo.save(this.toEntity(book));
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

  private toDomain(entity: BookEntity): Book {
    const copies = (entity.copies ?? [])
      .sort((a, b) => a.id - b.id)
      .map((copy) => new Copy(copy.id, copy.inventoryCode, copy.status));

    return new Book({
      id: entity.id,
      title: entity.title,
      author: entity.author,
      isbn: entity.isbn,
      publishedYear: entity.publishedYear,
      pageNumber: entity.pageNumber,
      publishers: entity.publishers,
      coverLink: entity.coverLink,
      subjects: entity.subjects,
      createdAt: entity.createdAt,
      deletedAt: entity.deletedAt,
      copies,
    });
  }

  private toEntity(book: Book): BookEntity {
    const { props } = book;
    const entity = this.repo.create({
      title: props.title,
      author: props.author,
      isbn: props.isbn,
      publishedYear: props.publishedYear,
      pageNumber: props.pageNumber,
      publishers: props.publishers,
      coverLink: props.coverLink,
      subjects: props.subjects,
    });
    entity.copies = props.copies.map((copy) => {
      const copyEntity = new CopyEntity();
      copyEntity.inventoryCode = copy.inventoryCode;
      copyEntity.status = copy.status;
      return copyEntity;
    });
    return entity;
  }
}
