import { Book } from "../domain/Book";
import {
  BookResponseDto,
  CreateBookDto,
  UpdateBookDto,
} from "../communication/dtos/BookDto";
import { BookMapper } from "../communication/mappers/BookMapper";
import { BookRepository } from "../infrastructure/repositories/BookRepository";
import { AppError } from "./AppError";

export class BookService {
  constructor(private readonly bookRepository: BookRepository) {}

  async listBooks(): Promise<BookResponseDto[]> {
    const books = await this.bookRepository.findAll();
    return BookMapper.toResponseDtoList(books);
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

    const saved = await this.bookRepository.create(book);
    return BookMapper.toResponseDto(saved);
  }

  async updateBook(id: number, dto: UpdateBookDto): Promise<BookResponseDto> {
    await this.findExistingBook(id);
    const updated = await this.bookRepository.update(id, dto);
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
  }

  private async findExistingBook(id: number): Promise<Book> {
    const book = await this.bookRepository.findById(id);
    if (!book) {
      throw new AppError(404, "BOOK_NOT_FOUND", "A keresett könyv nem található.");
    }
    return book;
  }
}
