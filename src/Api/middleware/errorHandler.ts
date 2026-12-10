import { Request, Response, NextFunction } from "express";
import { AppError } from "../../Application/errors";
import { logger } from "../../Infrastructure/Logger";

export const errorHandler = (
  err: Error,
  req: Request,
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

  // A kérés törzsét és fejléceit szándékosan nem naplózzuk (jelszó, token lehet bennük).
  logger.error("Nem kezelt szerverhiba", {
    method: req.method,
    url: req.originalUrl,
    error: err,
  });
  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Váratlan szerverhiba történt.",
    },
  });
};
