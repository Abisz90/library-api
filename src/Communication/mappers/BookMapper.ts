import type { Book } from "../../Domain/Book";
import { BookResponseDto } from "../dto/BookDto";

export const BookMapper = {
  // A belső mezők (createdAt, deletedAt, példánylista) nem kerülnek a válaszba.
  toResponseDto(book: Book): BookResponseDto {
    return {
      id: book.id,
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      // Az opcionális mezők csak akkor jelennek meg, ha van értékük.
      ...(book.publishedYear !== null && { publishedYear: book.publishedYear }),
      ...(book.pageNumber !== null && { pageNumber: book.pageNumber }),
      ...(book.publishers !== null && { publishers: book.publishers }),
      ...(book.coverLink !== null && { coverLink: book.coverLink }),
      ...(book.subjects !== null && { subjects: book.subjects }),
      totalCopies: book.totalCopies,
      availableCopies: book.availableCopies,
    };
  },

  toResponseDtoList(books: Book[]): BookResponseDto[] {
    return books.map((book) => BookMapper.toResponseDto(book));
  },
};
