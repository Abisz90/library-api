import { Router } from "express";
import type { LoanController } from "../controllers/LoanController";
import { adminMiddleware } from "../middleware/adminMiddleware";
import { authMiddleware } from "../middleware/authMiddleware";

export function loanRoutes(controller: LoanController): Router {
  const router = Router();

  // Minden kölcsönzési végponthoz bejelentkezés kell.
  router.use(authMiddleware);

  router.get("/", controller.list);
  router.post("/", controller.create);
  // A visszavételt a könyvtáros (admin) rögzíti.
  router.patch("/:id/return", adminMiddleware, controller.returnLoan);

  return router;
}
