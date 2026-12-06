import type { DataSource } from "typeorm";
import { AuthService } from "../Application/AuthService";
import { BookService } from "../Application/BookService";
import { UserService } from "../Application/UserService";
import { Book } from "../Domain/Book";
import { Loan } from "../Domain/Loan";
import { User } from "../Domain/User";
import { BookRepository } from "../Infrastructure/repositories/BookRepository";
import { LoanRepository } from "../Infrastructure/repositories/LoanRepository";
import { UserRepository } from "../Infrastructure/repositories/UserRepository";
import { AuthController } from "./controllers/AuthController";
import { BookController } from "./controllers/BookController";
import { UserController } from "./controllers/UserController";

export interface Controllers {
  auth: AuthController;
  books: BookController;
  users: UserController;
}

/**
 * Az objektumok "összedrótozása" egy helyen (kézi Dependency Injection):
 * minden osztály a konstruktorán keresztül kapja meg, amire szüksége van
 * (Infrastructure → Application → Api).
 */
export function buildControllers(dataSource: DataSource): Controllers {
  const bookRepository = new BookRepository(dataSource.getRepository(Book));
  const userRepository = new UserRepository(dataSource.getRepository(User));
  const loanRepository = new LoanRepository(dataSource.getRepository(Loan));

  return {
    auth: new AuthController(new AuthService(userRepository)),
    books: new BookController(new BookService(bookRepository)),
    users: new UserController(new UserService(userRepository, loanRepository)),
  };
}
