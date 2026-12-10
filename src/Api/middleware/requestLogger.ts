import { Request, Response, NextFunction } from "express";
import { logger } from "../../Infrastructure/Logger";

export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    // Csak metódus, útvonal, státusz és idő: a törzs és a fejlécek (jelszó, token) kimaradnak.
    const level =
      res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info";
    logger.log(level, `${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  });

  next();
};
