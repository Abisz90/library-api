import "reflect-metadata";
import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import { requestLogger } from "./api/middlewares/requestLogger";
import { errorHandler } from "./api/middlewares/errorHandler";
import { AppError } from "./application/AppError";
import { bookRoutes } from "./api/routes/bookRoutes";
import { AppDataSource } from "./infrastructure/database/dataSource";

const app = express();
const PORT = process.env.PORT || 3000;

// Alap middleware-ek
app.use(requestLogger);
app.use(express.json());

// Teszt végpont
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok", service: "library-api" });
});

// API útvonalak
app.use("/api/v1/books", bookRoutes);

// Nem létező útvonalak (404)
app.use((_req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(404, "NOT_FOUND", "A keresett végpont nem található."));
});

// Központi hibakezelő (mindig utolsóként regisztráljuk)
app.use(errorHandler);

// A szerver csak sikeres adatbázis-kapcsolat után indul el.
AppDataSource.initialize()
  .then(() => {
    console.log("Adatbázis-kapcsolat létrejött.");
    app.listen(PORT, () => {
      console.log(`Szerver elindult: http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Nem sikerült csatlakozni az adatbázishoz:", error);
    process.exit(1);
  });
