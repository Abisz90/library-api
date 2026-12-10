import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";
import type { IUserRepository } from "../Domain/IUserRepository";
import { User, UserRole } from "../Domain/User";
import {
  LoginDto,
  LoginResponseDto,
  RegisterDto,
  UserResponseDto,
} from "../Communication/dto/UserDto";
import { UserMapper } from "../Communication/mappers/UserMapper";
import type { EmailService } from "../Communication/EmailService";
import { AppError } from "./errors";
import type { ILogger } from "./ILogger";

// A JWT-be csak azonosító és szerepkör kerül, érzékeny adat soha
// (a payload aláírt, de nem titkosított, bárki el tudja olvasni).
export interface AuthTokenPayload {
  userId: number;
  role: UserRole;
}

const BCRYPT_COST = 10;

export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly emailService: EmailService,
    private readonly logger: ILogger,
  ) {}

  async register(dto: RegisterDto): Promise<UserResponseDto> {
    if (await this.userRepository.existsByEmail(dto.email)) {
      throw new AppError(
        409,
        "EMAIL_ALREADY_EXISTS",
        "Ezzel az email-címmel már regisztráltak.",
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_COST);
    const user = await this.userRepository.save(
      User.register(dto.name, dto.email, passwordHash),
    );

    // Az üdvözlő email nem várakoztatja a választ, és ha a küldés nem sikerül,
    // a regisztráció ettől még érvényes: a hibát csak naplózzuk.
    this.emailService.sendWelcomeEmail(user.email, user.name).catch((error) => {
      // Kapcsolódási hibánál a message üres lehet, ilyenkor a code (pl. ESOCKET) mondja meg az okot.
      this.logger.warn("Az üdvözlő email küldése nem sikerült", {
        userId: user.id,
        reason: [error?.code, error?.message].filter(Boolean).join(" ") || "ismeretlen hiba",
      });
    });

    return UserMapper.toResponseDto(user);
  }

  async login(dto: LoginDto): Promise<LoginResponseDto> {
    const user = await this.userRepository.findByEmail(dto.email);
    // Ugyanaz a hibaüzenet ismeretlen email és rossz jelszó esetén is,
    // így nem derül ki, hogy létezik-e a fiók.
    const isValid =
      user !== null && (await bcrypt.compare(dto.password, user.passwordHash));
    if (!user || !isValid) {
      throw new AppError(
        401,
        "INVALID_CREDENTIALS",
        "Hibás email-cím vagy jelszó.",
      );
    }

    const payload: AuthTokenPayload = { userId: user.id, role: user.role };
    const token = jwt.sign(payload, process.env.JWT_SECRET as string, {
      algorithm: "HS256",
      expiresIn: (process.env.JWT_EXPIRES_IN || "1h") as SignOptions["expiresIn"],
    });

    return { token, user: UserMapper.toResponseDto(user) };
  }

  async getProfile(userId: number): Promise<UserResponseDto> {
    const user = await this.userRepository.findById(userId);
    // Ha a felhasználót a token kiadása óta törölték, a token sem érvényes.
    if (!user) {
      throw new AppError(401, "UNAUTHORIZED", "Bejelentkezés szükséges.");
    }
    return UserMapper.toResponseDto(user);
  }
}
