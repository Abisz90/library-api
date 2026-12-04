import { DataSource } from "typeorm";
import { BookEntity } from "../entities/BookEntity";
import { CopyEntity } from "../entities/CopyEntity";
import { LoanEntity } from "../entities/LoanEntity";
import { UserEntity } from "../entities/UserEntity";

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
  entities: [UserEntity, BookEntity, CopyEntity, LoanEntity],
});
