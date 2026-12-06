import bcrypt from "bcrypt";
import { MigrationInterface, QueryRunner } from "typeorm";

// Kezdő admin felhasználó betöltése a .env-ben megadott adatokkal.
// A TypeORM a "migrations" táblában nyilvántartja, így csak egyszer fut le.
export class SeedInitialAdmin1796485500711 implements MigrationInterface {
  name = "SeedInitialAdmin1796485500711";

  public async up(queryRunner: QueryRunner): Promise<void> {
    const name = process.env.ADMIN_NAME?.trim();
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error(
        "A kezdő admin létrehozásához meg kell adni az ADMIN_NAME, ADMIN_EMAIL és ADMIN_PASSWORD környezeti változókat.",
      );
    }
    if (password.length < 8) {
      throw new Error("Az ADMIN_PASSWORD legalább 8 karakter legyen.");
    }

    const existing: { id: number }[] = await queryRunner.query(
      `SELECT id FROM users WHERE email = $1`,
      [email],
    );

    if (existing.length > 0) {
      // Ha már létezik ilyen fiók, csak admin szerepkört kap, a jelszava nem változik.
      await queryRunner.query(
        `UPDATE users SET role = 'admin', deleted_at = NULL WHERE email = $1`,
        [email],
      );
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await queryRunner.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')`,
      [name, email, passwordHash],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    if (email) {
      await queryRunner.query(`DELETE FROM users WHERE email = $1`, [email]);
    }
  }
}
