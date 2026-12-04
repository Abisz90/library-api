import { Book } from "../../domain/Book";
import { BookResponseDto } from "../dtos/BookDto";

export const BookMapper = {
  // A belső mezők (createdAt, deletedAt, példánylista) nem kerülnek a válaszba.
  toResponseDto(book: Book): BookResponseDto {
    const { props } = book;
    return {
      id: props.id as number,
      title: props.title,
      author: props.author,
      isbn: props.isbn,
      // Az opcionális mezők csak akkor jelennek meg, ha van értékük.
      ...(props.publishedYear !== null && { publishedYear: props.publishedYear }),
      ...(props.pageNumber !== null && { pageNumber: props.pageNumber }),
      ...(props.publishers !== null && { publishers: props.publishers }),
      ...(props.coverLink !== null && { coverLink: props.coverLink }),
      ...(props.subjects !== null && { subjects: props.subjects }),
      totalCopies: book.totalCopies,
      availableCopies: book.availableCopies,
    };
  },

  toResponseDtoList(books: Book[]): BookResponseDto[] {
    return books.map((book) => BookMapper.toResponseDto(book));
  },
};
