import type { NewBookData } from "../Domain/Book";
import { logger } from "../Infrastructure/Logger";

/** Az Open Library nem érhető el, vagy nem értelmezhető választ adott. */
export class OpenLibraryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OpenLibraryError";
  }
}

// A hiba okát itt naplózzuk, a hívó (BookService) már csak 502-es választ készít belőle.
function failure(message: string, isbn: string, cause?: unknown): OpenLibraryError {
  // A fetch hálózati hibájánál a valódi ok (pl. ECONNREFUSED) a cause-ban van.
  const inner = (cause as { cause?: { code?: string } } | undefined)?.cause?.code;
  const reason = cause instanceof Error ? [cause.message, inner].filter(Boolean).join(": ") : undefined;
  logger.warn(message, { isbn, ...(reason && { reason }) });
  return new OpenLibraryError(message);
}

// Az Open Library Books API válaszának az a része, amit felhasználunk.
interface OpenLibraryBook {
  title?: string;
  authors?: { name?: string }[];
  publishers?: { name?: string }[];
  number_of_pages?: number;
  publish_date?: string;
  cover?: { large?: string; medium?: string };
  subjects?: { name?: string }[];
}

const TIMEOUT_MS = 5000;

/** Könyvadatok lekérése ISBN alapján az Open Library Books API-ból. */
export class OpenLibraryClient {
  constructor(private readonly baseUrl: string) {}

  /** A könyv adatai, vagy null, ha az Open Library nem ismeri az ISBN-t. */
  async findByIsbn(isbn: string): Promise<NewBookData | null> {
    const url = new URL("/api/books", this.baseUrl);
    url.searchParams.set("bibkeys", `ISBN:${isbn}`);
    url.searchParams.set("format", "json");
    url.searchParams.set("jscmd", "data");

    let response: Response;
    try {
      // Időkorlát nélkül egy lassú külső szolgáltatás a mi kérésünket is feltartaná.
      response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (error) {
      throw failure("Az Open Library nem érhető el.", isbn, error);
    }
    if (!response.ok) {
      throw failure(`Az Open Library hibát adott vissza (HTTP ${response.status}).`, isbn);
    }

    let body: Record<string, OpenLibraryBook>;
    try {
      body = (await response.json()) as Record<string, OpenLibraryBook>;
    } catch (error) {
      throw failure("Az Open Library válasza nem érvényes JSON.", isbn, error);
    }

    // Ismeretlen ISBN esetén a válasz egy üres objektum.
    const book = body?.[`ISBN:${isbn}`];
    if (!book?.title?.trim()) return null;
    return toNewBookData(isbn, book);
  }
}

// ---------- Külső adatmodell → belső adatmodell ----------

function toNewBookData(isbn: string, book: OpenLibraryBook): NewBookData {
  return {
    title: truncate(book.title!.trim(), 255),
    author: joinNames(book.authors, 255) ?? "Ismeretlen szerző",
    isbn,
    publishedYear: extractYear(book.publish_date),
    pageNumber:
      Number.isInteger(book.number_of_pages) && book.number_of_pages! > 0
        ? book.number_of_pages!
        : null,
    publishers: joinNames(book.publishers, 100),
    coverLink: pick(book.cover?.large ?? book.cover?.medium, 255),
    subjects: joinNames(book.subjects, 255),
  };
}

// A megjelenés dátuma szabad szöveg (pl. "September 10, 2017"), ebből az évszámot vesszük ki.
function extractYear(date: string | undefined): number | null {
  const match = date?.match(/\b(\d{4})\b/);
  const year = match ? Number(match[1]) : NaN;
  return year >= 1 && year <= new Date().getFullYear() ? year : null;
}

// Nevek vesszővel összefűzve; ami már nem fér bele a mezőbe, az kimarad.
function joinNames(items: { name?: string }[] | undefined, maxLength: number): string | null {
  let result = "";
  for (const name of (items ?? []).map((item) => item.name?.trim()).filter(Boolean)) {
    const next = result ? `${result}, ${name}` : name!;
    if (next.length > maxLength) break;
    result = next;
  }
  return result || (items?.[0]?.name ? truncate(items[0].name.trim(), maxLength) : null);
}

function pick(value: string | undefined, maxLength: number): string | null {
  return value && value.length <= maxLength ? value : null;
}

function truncate(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : value.slice(0, maxLength);
}
