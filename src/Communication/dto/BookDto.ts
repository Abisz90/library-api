export interface CreateBookDto {
  title: string;
  author: string;
  isbn: string;
  publishedYear?: number;
  pageNumber?: number;
  publishers?: string;
  coverLink?: string;
  subjects?: string;
  copyCount: number;
}

export interface ImportBookDto {
  isbn: string;
  copyCount: number;
}

export interface UpdateBookDto {
  title?: string;
  author?: string;
  publishedYear?: number | null;
  pageNumber?: number | null;
  publishers?: string | null;
  coverLink?: string | null;
  subjects?: string | null;
}

export interface BookResponseDto {
  id: number;
  title: string;
  author: string;
  isbn: string;
  publishedYear?: number;
  pageNumber?: number;
  publishers?: string;
  coverLink?: string;
  subjects?: string;
  totalCopies: number;
  availableCopies: number;
}
