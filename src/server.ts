import "reflect-metadata";
import "dotenv/config";
import { createApp } from "./Api/app";
import { buildControllers } from "./Api/container";
import { AppDataSource } from "./Infrastructure/dataSource";
import { logger } from "./Infrastructure/Logger";

const PORT = Number(process.env.PORT) || 3000;

async function main(): Promise<void> {
  // A JWT aláírókulcs nélkül a bejelentkezés nem biztonságos, ezért el sem indulunk.
  if (!process.env.JWT_SECRET) {
    throw new Error("Hiányzó környezeti változó: JWT_SECRET");
  }

  await AppDataSource.initialize();
  logger.info("Adatbázis-kapcsolat létrejött.");

  // Adatbetöltő migrációk (kezdő admin) a séma szinkronizálása után.
  const executed = await AppDataSource.runMigrations();
  for (const migration of executed) {
    logger.info("Migráció lefutott", { migration: migration.name });
  }

  const app = createApp(buildControllers(AppDataSource));
  app.listen(PORT, () => {
    logger.info(`Szerver elindult: http://localhost:${PORT}`);
  });
}

main().catch((error) => {
  logger.error("Indítási hiba", { error });
  process.exit(1);
});
