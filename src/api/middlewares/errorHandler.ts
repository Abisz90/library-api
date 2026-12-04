import { Request, Response, NextFunction } from "express";
import { AppError } from "../../application/AppError";

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  // Hibás JSON formátum kezelése (express.json() dobja)
  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    res.status(400).json({
      error: {
        code: "INVALID_JSON",
        message: "A kérés törzse nem érvényes JSON formátumú.",
      },
    });
    return;
  }

  console.error("Nem kezelt szerverhiba:", err);
  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Váratlan szerverhiba történt.",
    },
  });
};
