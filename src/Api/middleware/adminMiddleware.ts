import { NextFunction, Request, Response } from "express";
import { AppError } from "../../Application/errors";

// Az authMiddleware után használandó: érvényes token, de nem admin szerepkör esetén 403.
export const adminMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (!req.user) {
    return next(new AppError(401, "UNAUTHORIZED", "Bejelentkezés szükséges."));
  }
  if (req.user.role !== "admin") {
    return next(
      new AppError(403, "FORBIDDEN", "A művelethez admin jogosultság szükséges."),
    );
  }
  next();
};
