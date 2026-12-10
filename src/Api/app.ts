import cors from "cors";
import express, { type Express } from "express";
import { AppError } from "../Application/errors";
import { logger } from "../Infrastructure/Logger";
import type { Controllers } from "./container";
import { errorHandler } from "./middleware/errorHandler";
import { requestLogger } from "./middleware/requestLogger";
import { authRoutes } from "./routes/authRoutes";
import { bookRoutes } from "./routes/bookRoutes";
import { loanRoutes } from "./routes/loanRoutes";
import { userRoutes } from "./routes/userRoutes";

/** Az Express alkalmazás összeállítása. Adatbázis nélkül is létrehozható (tesztekhez). */
export function createApp(controllers: Controllers): Express {
  const app = express();

  app.use(requestLogger);
  app.use(corsMiddleware());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", service: "library-api" });
  });

  app.use("/api/v1/auth", authRoutes(controllers.auth));
  app.use("/api/v1/books", bookRoutes(controllers.books));
  app.use("/api/v1/loans", loanRoutes(controllers.loans));
  app.use("/api/v1/users", userRoutes(controllers.users));

  // Nem létező útvonalak (404)
  app.use((_req, _res, next) => {
    next(new AppError(404, "NOT_FOUND", "A keresett végpont nem található."));
  });

  // A központi hibakezelő MINDIG az utolsó middleware.
  app.use(errorHandler);
  return app;
}

/**
 * CORS: böngészőből csak egyetlen, a .env-ben megadott frontend-origin hívhatja az API-t.
 * Ha a CORS_ORIGIN nincs megadva, más originről érkező böngészős kérés nem engedélyezett
 * (a Postman, curl és más nem böngészős kliensekre a CORS nem vonatkozik).
 */
function corsMiddleware() {
  const allowedOrigin = process.env.CORS_ORIGIN?.trim();
  if (!allowedOrigin) {
    logger.warn("CORS_ORIGIN nincs megadva: böngészőből más originről nem hívható az API.");
  }
  return cors({
    origin: allowedOrigin || false,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });
}
