import { Book } from "../Domain/Book";
import type { IBookRepository } from "../Domain/IBookRepository";
import {
  BookResponseDto,
  CreateBookDto,
  UpdateBookDto,
} from "../Communication/dto/BookDto";
import { BookMapper } from "../Communication/mappers/BookMapper";
import { AppError } from "./errors";
import type { ICacheService } from "./ICacheService";

// A könyvlista cache-kulcsa. Minden olyan műveletnél törölni kell, ami a listát
// megváltoztatja (könyv létrehozása, módosítása, törlése, kölcsönzés, visszavétel).
export const BOOK_LIST_CACHE_KEY = "books:list";

export class BookService {
  constructor(
    private readonly bookRepository: IBookRepository,
    private readonly cache: ICacheService,
  ) {}

  // Cache-aside: először a cache-ben keres, ha nincs ott, az adatbázisból tölti be és elmenti.
  async listBooks(): Promise<BookResponseDto[]> {
    const cached = await this.cache.get<BookResponseDto[]>(BOOK_LIST_CACHE_KEY);
    if (cached) return cached;

    const books = BookMapper.toResponseDtoList(await this.bookRepository.findAll());
    await this.cache.set(BOOK_LIST_CACHE_KEY, books);
    return books;
  }

  async getBook(id: number): Promise<BookResponseDto> {
    const book = await this.findExistingBook(id);
    return BookMapper.toResponseDto(book);
  }

  async createBook(dto: CreateBookDto): Promise<BookResponseDto> {
    if (await this.bookRepository.existsByIsbn(dto.isbn)) {
      throw new AppError(
        409,
        "ISBN_ALREADY_EXISTS",
        "Ezzel az ISBN számmal már létezik könyv.",
      );
    }

    const book = Book.create(
      {
        title: dto.title,
        author: dto.author,
        isbn: dto.isbn,
        publishedYear: dto.publishedYear ?? null,
        pageNumber: dto.pageNumber ?? null,
        publishers: dto.publishers ?? null,
        coverLink: dto.coverLink ?? null,
        subjects: dto.subjects ?? null,
      },
      dto.copyCount,
    );

    const saved = await this.bookRepository.save(book);
    await this.cache.delete(BOOK_LIST_CACHE_KEY);
    return BookMapper.toResponseDto(saved);
  }

  async updateBook(id: number, dto: UpdateBookDto): Promise<BookResponseDto> {
    await this.findExistingBook(id);
    const updated = await this.bookRepository.update(id, dto);
    await this.cache.delete(BOOK_LIST_CACHE_KEY);
    return BookMapper.toResponseDto(updated as Book);
  }

  async deleteBook(id: number): Promise<void> {
    const book = await this.findExistingBook(id);
    if (!book.canBeDeleted()) {
      throw new AppError(
        409,
        "BOOK_HAS_ACTIVE_LOANS",
        "A könyv nem törölhető, mert jelenleg van hozzá tartozó aktív kölcsönzés.",
      );
    }
    await this.bookRepository.softDelete(id);
    await this.cache.delete(BOOK_LIST_CACHE_KEY);
  }

  private async findExistingBook(id: number): Promise<Book> {
    const book = await this.bookRepository.findById(id);
    if (!book) {
      throw new AppError(404, "BOOK_NOT_FOUND", "A keresett könyv nem található.");
    }
    return book;
  }
}
