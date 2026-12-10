import type { DataSource } from "typeorm";
import { AuthService } from "../Application/AuthService";
import { BookService } from "../Application/BookService";
import { LoanService } from "../Application/LoanService";
import { UserService } from "../Application/UserService";
import { EmailService } from "../Communication/EmailService";
import { OpenLibraryClient } from "../Communication/OpenLibraryClient";
import { Book } from "../Domain/Book";
import { Loan } from "../Domain/Loan";
import { User } from "../Domain/User";
import { BookRepository } from "../Infrastructure/repositories/BookRepository";
import { LoanRepository } from "../Infrastructure/repositories/LoanRepository";
import { UserRepository } from "../Infrastructure/repositories/UserRepository";
import { logger } from "../Infrastructure/Logger";
import { RedisCacheService } from "../Infrastructure/RedisCacheService";
import { AuthController } from "./controllers/AuthController";
import { BookController } from "./controllers/BookController";
import { LoanController } from "./controllers/LoanController";
import { UserController } from "./controllers/UserController";

export interface Controllers {
  auth: AuthController;
  books: BookController;
  loans: LoanController;
  users: UserController;
}

/**
 * Az objektumok "összedrótozása" egy helyen (kézi Dependency Injection):
 * minden osztály a konstruktorán keresztül kapja meg, amire szüksége van
 * (Infrastructure, Communication → Application → Api).
 */
export function buildControllers(dataSource: DataSource): Controllers {
  const bookRepository = new BookRepository(dataSource.getRepository(Book));
  const userRepository = new UserRepository(dataSource.getRepository(User));
  const loanRepository = new LoanRepository(dataSource.getRepository(Loan));

  const cache = new RedisCacheService({
    host: process.env.REDIS_HOST || "localhost",
    port: Number(process.env.REDIS_PORT) || 6379,
    ttlSeconds: Number(process.env.REDIS_TTL) || 60,
  });
  cache.connect();

  const openLibraryClient = new OpenLibraryClient(
    process.env.OPEN_LIBRARY_API_URL || "https://openlibrary.org",
  );

  const emailService = new EmailService({
    host: process.env.SMTP_HOST || "localhost",
    port: Number(process.env.SMTP_PORT) || 1025,
    user: process.env.SMTP_USER || undefined,
    pass: process.env.SMTP_PASS || undefined,
    from: process.env.SMTP_FROM || "Könyvtár <noreply@library.local>",
  });

  return {
    auth: new AuthController(new AuthService(userRepository, emailService, logger)),
    books: new BookController(
      new BookService(bookRepository, cache, openLibraryClient, logger),
    ),
    loans: new LoanController(
      new LoanService(loanRepository, bookRepository, userRepository, cache),
    ),
    users: new UserController(new UserService(userRepository, loanRepository)),
  };
}
