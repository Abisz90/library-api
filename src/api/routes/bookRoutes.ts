import { Router } from "express";
import { BookController } from "../controllers/BookController";
import { BookService } from "../../application/BookService";
import { BookRepository } from "../../infrastructure/repositories/BookRepository";

// Egyszerű, kézi összekötés; a DI konténer (container.ts) a 8. feladatban jön.
const bookController = new BookController(new BookService(new BookRepository()));

export const bookRoutes = Router();

bookRoutes.get("/", bookController.list);
bookRoutes.get("/:id", bookController.getById);
bookRoutes.post("/", bookController.create);
bookRoutes.patch("/:id", bookController.update);
bookRoutes.delete("/:id", bookController.remove);
