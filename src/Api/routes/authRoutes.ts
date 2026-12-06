import { Router } from "express";
import type { AuthController } from "../controllers/AuthController";
import { authMiddleware } from "../middleware/authMiddleware";

export function authRoutes(controller: AuthController): Router {
  const router = Router();

  router.post("/register", controller.register); // nyilvános
  router.post("/login", controller.login); // nyilvános
  router.get("/me", authMiddleware, controller.me); // bejelentkezett felhasználó

  return router;
}
