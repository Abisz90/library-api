import express, { type Express } from "express";
import { AppError } from "../Application/errors";
import type { Controllers } from "./container";
import { errorHandler } from "./middleware/errorHandler";
import { requestLogger } from "./middleware/requestLogger";
import { authRoutes } from "./routes/authRoutes";
import { bookRoutes } from "./routes/bookRoutes";
import { userRoutes } from "./routes/userRoutes";

/** Az Express alkalmazás összeállítása. Adatbázis nélkül is létrehozható (tesztekhez). */
export function createApp(controllers: Controllers): Express {
  const app = express();

  app.use(requestLogger);
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", service: "library-api" });
  });

  app.use("/api/v1/auth", authRoutes(controllers.auth));
  app.use("/api/v1/books", bookRoutes(controllers.books));
  app.use("/api/v1/users", userRoutes(controllers.users));

  // Nem létező útvonalak (404)
  app.use((_req, _res, next) => {
    next(new AppError(404, "NOT_FOUND", "A keresett végpont nem található."));
  });

  // A központi hibakezelő MINDIG az utolsó middleware.
  app.use(errorHandler);
  return app;
}
