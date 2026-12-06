import { Request, Response } from "express";
import { AuthService } from "../../Application/AuthService";
import { LoginDto, RegisterDto } from "../../Communication/dto/UserDto";
import {
  checkEmail,
  checkString,
  ensureObject,
  validationError,
} from "../validation";

const PASSWORD_MIN_LENGTH = 8;
// A bcrypt csak az első 72 bájtot veszi figyelembe, ezért ennél hosszabbat nem engedünk.
const PASSWORD_MAX_BYTES = 72;

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // POST /api/v1/auth/register
  register = async (req: Request, res: Response): Promise<void> => {
    const dto = validateRegister(req.body);
    res.status(201).json(await this.authService.register(dto));
  };

  // POST /api/v1/auth/login
  login = async (req: Request, res: Response): Promise<void> => {
    const dto = validateLogin(req.body);
    res.status(200).json(await this.authService.login(dto));
  };

  // GET /api/v1/auth/me (authMiddleware után, így a req.user biztosan létezik)
  me = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.authService.getProfile(req.user!.userId));
  };
}

// ---------- Alap validáció ----------

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function validateRegister(rawBody: unknown): RegisterDto {
  const body = ensureObject(rawBody);
  const errors: string[] = [];

  checkString(body, "name", 100, errors);
  checkEmail(body, "email", errors);
  const password = body.password;
  if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH) {
    errors.push(
      `A 'password' mező legalább ${PASSWORD_MIN_LENGTH} karakteres szöveg kell legyen.`,
    );
  } else if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) {
    errors.push(`A 'password' mező legfeljebb ${PASSWORD_MAX_BYTES} bájt lehet.`);
  }

  if (errors.length > 0) throw validationError(errors);

  return {
    name: (body.name as string).trim(),
    email: normalizeEmail(body.email as string),
    password: password as string,
  };
}

function validateLogin(rawBody: unknown): LoginDto {
  const body = ensureObject(rawBody);
  const errors: string[] = [];

  checkString(body, "email", 255, errors);
  if (typeof body.password !== "string" || body.password === "") {
    errors.push("A 'password' mező nem üres szöveg kell legyen.");
  }

  if (errors.length > 0) throw validationError(errors);

  return {
    email: normalizeEmail(body.email as string),
    password: body.password as string,
  };
}
