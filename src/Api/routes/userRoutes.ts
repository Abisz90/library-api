import { Router } from "express";
import type { UserController } from "../controllers/UserController";
import { adminMiddleware } from "../middleware/adminMiddleware";
import { authMiddleware } from "../middleware/authMiddleware";

export function userRoutes(controller: UserController): Router {
  const router = Router();

  // Minden felhasználókezelő végpont csak adminnak érhető el.
  router.use(authMiddleware, adminMiddleware);

  router.patch("/:id/role", controller.updateRole);
  router.delete("/:id", controller.remove);

  return router;
}
