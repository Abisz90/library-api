import { NextFunction, Request, Response } from "express";
import jwt, { TokenExpiredError } from "jsonwebtoken";
import { AppError } from "../../Application/errors";
import { AuthTokenPayload } from "../../Application/AuthService";

// A req.user mező típusa: a sikeres ellenőrzés után ide kerül a bejelentkezett
// felhasználó azonosítója és szerepköre.
declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
    }
  }
}

// Védett végpontok kapuőre: érvényes "Authorization: Bearer <token>" fejléc nélkül 401.
export const authMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(
      new AppError(401, "UNAUTHORIZED", "Hiányzó bejelentkezési token."),
    );
  }

  const token = authHeader.slice("Bearer ".length).trim();
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET as string, {
      algorithms: ["HS256"],
    });
    if (
      typeof payload !== "object" ||
      typeof payload.userId !== "number" ||
      (payload.role !== "user" && payload.role !== "admin")
    ) {
      return next(new AppError(401, "INVALID_TOKEN", "Érvénytelen token."));
    }
    req.user = { userId: payload.userId, role: payload.role };
    next();
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      return next(new AppError(401, "TOKEN_EXPIRED", "A token lejárt."));
    }
    next(new AppError(401, "INVALID_TOKEN", "Érvénytelen token."));
  }
};
