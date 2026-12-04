import { Request, Response } from "express";
import { AppError } from "../../application/AppError";
import { BookService } from "../../application/BookService";
import { CreateBookDto, UpdateBookDto } from "../../communication/dtos/BookDto";

export class BookController {
  constructor(private readonly bookService: BookService) {}

  // GET /api/v1/books
  list = async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.bookService.listBooks());
  };

  // GET /api/v1/books/:id
  getById = async (req: Request, res: Response): Promise<void> => {
    const id = parseId(req.params.id);
    res.status(200).json(await this.bookService.getBook(id));
  };

  // POST /api/v1/books
  create = async (req: Request, res: Response): Promise<void> => {
    const dto = validateCreateBook(req.body);
    res.status(201).json(await this.bookService.createBook(dto));
  };

  // PATCH /api/v1/books/:id
  update = async (req: Request, res: Response): Promise<void> => {
    const id = parseId(req.params.id);
    const dto = validateUpdateBook(req.body);
    res.status(200).json(await this.bookService.updateBook(id, dto));
  };

  // DELETE /api/v1/books/:id
  remove = async (req: Request, res: Response): Promise<void> => {
    const id = parseId(req.params.id);
    await this.bookService.deleteBook(id);
    res.status(204).send();
  };
}

// ---------- Alap validáció ----------

type Body = Record<string, unknown>;

const CURRENT_YEAR = new Date().getFullYear();

function validationError(errors: string[]): AppError {
  return new AppError(400, "VALIDATION_ERROR", errors.join(" "));
}

function parseId(raw: unknown): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw validationError(["Az azonosítónak pozitív egész számnak kell lennie."]);
  }
  return id;
}

function ensureObject(body: unknown): Body {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw validationError(["A kérés törzsének JSON objektumnak kell lennie."]);
  }
  return body as Body;
}

function checkString(
  body: Body,
  field: string,
  maxLength: number,
  errors: string[],
): void {
  const value = body[field];
  if (typeof value !== "string" || value.trim() === "") {
    errors.push(`A(z) '${field}' mező nem üres szöveg kell legyen.`);
  } else if (value.trim().length > maxLength) {
    errors.push(`A(z) '${field}' mező legfeljebb ${maxLength} karakter lehet.`);
  }
}

function checkInteger(
  body: Body,
  field: string,
  min: number,
  max: number,
  errors: string[],
): void {
  const value = body[field];
  if (typeof value !== "number" || !Number.isInteger(value)) {
    errors.push(`A(z) '${field}' mező egész szám kell legyen.`);
  } else if (value < min || value > max) {
    errors.push(`A(z) '${field}' mező értéke ${min} és ${max} között lehet.`);
  }
}

// ISBN-10 vagy ISBN-13, kötőjelek és szóközök nélkül tároljuk.
function normalizeIsbn(value: string): string {
  return value.replace(/[-\s]/g, "").toUpperCase();
}

function isValidIsbn(isbn: string): boolean {
  return /^\d{9}[\dX]$/.test(isbn) || /^\d{13}$/.test(isbn);
}

// Az opcionális mezők szabályai (létrehozásnál és módosításnál is).
function checkOptionalFields(body: Body, errors: string[]): void {
  if (body.publishedYear != null) {
    checkInteger(body, "publishedYear", 1, CURRENT_YEAR, errors);
  }
  if (body.pageNumber != null) checkInteger(body, "pageNumber", 1, 100000, errors);
  if (body.publishers != null) checkString(body, "publishers", 100, errors);
  if (body.coverLink != null) checkString(body, "coverLink", 255, errors);
  if (body.subjects != null) checkString(body, "subjects", 10000, errors);
}

function trimOrNull(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

function validateCreateBook(rawBody: unknown): CreateBookDto {
  const body = ensureObject(rawBody);
  const errors: string[] = [];

  checkString(body, "title", 255, errors);
  checkString(body, "author", 255, errors);
  checkString(body, "isbn", 20, errors);
  if (typeof body.isbn === "string" && body.isbn.trim() !== "") {
    if (!isValidIsbn(normalizeIsbn(body.isbn))) {
      errors.push("Az 'isbn' mező érvényes ISBN-10 vagy ISBN-13 szám kell legyen.");
    }
  }
  checkInteger(body, "copyCount", 1, 100, errors);
  checkOptionalFields(body, errors);

  if (errors.length > 0) throw validationError(errors);

  return {
    title: (body.title as string).trim(),
    author: (body.author as string).trim(),
    isbn: normalizeIsbn(body.isbn as string),
    copyCount: body.copyCount as number,
    ...(body.publishedYear != null && { publishedYear: body.publishedYear as number }),
    ...(body.pageNumber != null && { pageNumber: body.pageNumber as number }),
    ...(body.publishers != null && { publishers: trimOrNull(body.publishers)! }),
    ...(body.coverLink != null && { coverLink: trimOrNull(body.coverLink)! }),
    ...(body.subjects != null && { subjects: trimOrNull(body.subjects)! }),
  };
}

const UPDATABLE_FIELDS = [
  "title",
  "author",
  "publishedYear",
  "pageNumber",
  "publishers",
  "coverLink",
  "subjects",
] as const;

function validateUpdateBook(rawBody: unknown): UpdateBookDto {
  const body = ensureObject(rawBody);
  const errors: string[] = [];

  if ("isbn" in body) errors.push("Az 'isbn' mező nem módosítható.");
  if ("copyCount" in body) errors.push("A 'copyCount' mező nem módosítható.");
  if (!UPDATABLE_FIELDS.some((field) => field in body)) {
    errors.push(`Legalább egy módosítható mezőt meg kell adni: ${UPDATABLE_FIELDS.join(", ")}.`);
  }

  // A kötelező adatok nem törölhetők (null), csak felülírhatók.
  if ("title" in body) checkString(body, "title", 255, errors);
  if ("author" in body) checkString(body, "author", 255, errors);
  checkOptionalFields(body, errors);

  if (errors.length > 0) throw validationError(errors);

  const dto: UpdateBookDto = {};
  if ("title" in body) dto.title = (body.title as string).trim();
  if ("author" in body) dto.author = (body.author as string).trim();
  // Az opcionális mezők null értékkel törölhetők.
  if ("publishedYear" in body) dto.publishedYear = (body.publishedYear as number | null) ?? null;
  if ("pageNumber" in body) dto.pageNumber = (body.pageNumber as number | null) ?? null;
  if ("publishers" in body) dto.publishers = trimOrNull(body.publishers);
  if ("coverLink" in body) dto.coverLink = trimOrNull(body.coverLink);
  if ("subjects" in body) dto.subjects = trimOrNull(body.subjects);
  return dto;
}
