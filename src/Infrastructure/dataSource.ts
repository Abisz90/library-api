import { DataSource } from "typeorm";
import { Book } from "../Domain/Book";
import { Copy } from "../Domain/Copy";
import { Loan } from "../Domain/Loan";
import { User } from "../Domain/User";
import { SeedInitialAdmin1796485500711 } from "./migrations/1796485500711-SeedInitialAdmin";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Fejlesztéshez: a séma automatikusan igazodik az entitásokhoz.
  // Éles környezetben ezt ki kell kapcsolni, és migrációkat kell használni.
  synchronize: process.env.NODE_ENV !== "production",
  logging: false,
  entities: [User, Book, Copy, Loan],
  // Adatbetöltő migrációk (pl. kezdő admin). Ezeket a server.ts futtatja a séma
  // szinkronizálása után, mert a TypeORM a migrationsRun opcióval még előtte futtatná.
  migrations: [SeedInitialAdmin1796485500711],
});
