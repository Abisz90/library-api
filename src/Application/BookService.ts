import { Book, NewBookData } from "../Domain/Book";
import type { IBookRepository } from "../Domain/IBookRepository";
import {
  BookResponseDto,
  CreateBookDto,
  ImportBookDto,
  UpdateBookDto,
} from "../Communication/dto/BookDto";
import { BookMapper } from "../Communication/mappers/BookMapper";
import { OpenLibraryError, type OpenLibraryClient } from "../Communication/OpenLibraryClient";
import { AppError } from "./errors";
import type { ICacheService } from "./ICacheService";
import type { ILogger } from "./ILogger";

// A könyvlista cache-kulcsa. Minden olyan műveletnél törölni kell, ami a listát
// megváltoztatja (könyv létrehozása, módosítása, törlése, kölcsönzés, visszavétel).
export const BOOK_LIST_CACHE_KEY = "books:list";

export class BookService {
  constructor(
    private readonly bookRepository: IBookRepository,
    private readonly cache: ICacheService,
    private readonly openLibrary: OpenLibraryClient,
    private readonly logger: ILogger,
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
    await this.ensureIsbnIsFree(dto.isbn);
    return this.saveNewBook(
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
  }

  // Könyv felvétele az Open Library adatai alapján.
  async importBook(dto: ImportBookDto): Promise<BookResponseDto> {
    // Előbb a saját adatbázist nézzük, így fölösleges külső hívás sem történik.
    await this.ensureIsbnIsFree(dto.isbn);

    let data: NewBookData | null;
    try {
      data = await this.openLibrary.findByIsbn(dto.isbn);
    } catch (error) {
      if (!(error instanceof OpenLibraryError)) throw error;
      this.logger.warn(error.message, {
        isbn: dto.isbn,
        ...(error.reason && { reason: error.reason }),
      });
      throw new AppError(
        502,
        "EXTERNAL_API_ERROR",
        "A külső könyvadatbázis (Open Library) jelenleg nem érhető el, próbáld újra később.",
      );
    }
    if (!data) {
      throw new AppError(
        404,
        "ISBN_NOT_FOUND_EXTERNAL",
        "Ezzel az ISBN számmal nem található könyv az Open Library adatbázisában.",
      );
    }
    return this.saveNewBook(data, dto.copyCount);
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

  private async ensureIsbnIsFree(isbn: string): Promise<void> {
    if (await this.bookRepository.existsByIsbn(isbn)) {
      throw new AppError(409, "ISBN_ALREADY_EXISTS", "Ezzel az ISBN számmal már létezik könyv.");
    }
  }

  private async saveNewBook(data: NewBookData, copyCount: number): Promise<BookResponseDto> {
    const saved = await this.bookRepository.save(Book.create(data, copyCount));
    await this.cache.delete(BOOK_LIST_CACHE_KEY);
    return BookMapper.toResponseDto(saved);
  }

  private async findExistingBook(id: number): Promise<Book> {
    const book = await this.bookRepository.findById(id);
    if (!book) {
      throw new AppError(404, "BOOK_NOT_FOUND", "A keresett könyv nem található.");
    }
    return book;
  }
}
