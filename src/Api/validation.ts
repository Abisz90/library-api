// Közös, egyszerű validációs segédfüggvények az API réteg controllereihez.
import { AppError } from "../Application/errors";

export type Body = Record<string, unknown>;

export function validationError(errors: string[]): AppError {
  return new AppError(400, "VALIDATION_ERROR", errors.join(" "));
}

export function parseId(raw: unknown): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw validationError(["Az azonosítónak pozitív egész számnak kell lennie."]);
  }
  return id;
}

export function ensureObject(body: unknown): Body {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw validationError(["A kérés törzsének JSON objektumnak kell lennie."]);
  }
  return body as Body;
}

export function checkString(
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

export function checkInteger(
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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function checkEmail(body: Body, field: string, errors: string[]): void {
  const value = body[field];
  if (typeof value !== "string" || !EMAIL_PATTERN.test(value.trim())) {
    errors.push(`A(z) '${field}' mező érvényes email-cím kell legyen.`);
  } else if (value.trim().length > 255) {
    errors.push(`A(z) '${field}' mező legfeljebb 255 karakter lehet.`);
  }
}
