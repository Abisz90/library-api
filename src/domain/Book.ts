import { Copy } from "./Copy";

export interface BookProps {
  id: number | null;
  title: string;
  author: string;
  isbn: string;
  publishedYear: number | null;
  pageNumber: number | null;
  publishers: string | null;
  coverLink: string | null;
  subjects: string | null;
  createdAt: Date | null;
  deletedAt: Date | null;
  copies: Copy[];
}

// Aggregate root: a példányokat (Copy) csak a könyvön keresztül kezeljük.
export class Book {
  constructor(public readonly props: BookProps) {}

  get id(): number | null {
    return this.props.id;
  }

  get copies(): Copy[] {
    return this.props.copies;
  }

  get totalCopies(): number {
    return this.props.copies.length;
  }

  get availableCopies(): number {
    return this.props.copies.filter((copy) => copy.isAvailable()).length;
  }

  // Törlési szabály: nem törölhető, amíg van kikölcsönzött példánya.
  canBeDeleted(): boolean {
    return this.props.copies.every((copy) => copy.isAvailable());
  }

  // Új könyv létrehozása a megadott számú példánnyal.
  static create(
    data: Omit<BookProps, "id" | "createdAt" | "deletedAt" | "copies">,
    copyCount: number,
  ): Book {
    const copies: Copy[] = [];
    for (let i = 1; i <= copyCount; i++) {
      copies.push(new Copy(null, Book.inventoryCodeFor(data.isbn, i)));
    }
    return new Book({
      ...data,
      id: null,
      createdAt: null,
      deletedAt: null,
      copies,
    });
  }

  // Leltári szám: ISBN + sorszám, pl. 9780134494166-001
  private static inventoryCodeFor(isbn: string, index: number): string {
    return `${isbn}-${String(index).padStart(3, "0")}`;
  }
}
