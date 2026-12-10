import { Router } from "express";
import type { BookController } from "../controllers/BookController";
import { adminMiddleware } from "../middleware/adminMiddleware";
import { authMiddleware } from "../middleware/authMiddleware";

export function bookRoutes(controller: BookController): Router {
  const router = Router();

  // Nyilvános: a katalógus böngészése
  router.get("/", controller.list);
  router.get("/:id", controller.getById);

  // Csak admin: a katalógus módosítása
  router.post("/", authMiddleware, adminMiddleware, controller.create);
  router.post("/import", authMiddleware, adminMiddleware, controller.importByIsbn);
  router.patch("/:id", authMiddleware, adminMiddleware, controller.update);
  router.delete("/:id", authMiddleware, adminMiddleware, controller.remove);

  return router;
}
