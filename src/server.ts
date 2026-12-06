import "reflect-metadata";
import "dotenv/config";
import { createApp } from "./Api/app";
import { buildControllers } from "./Api/container";
import { AppDataSource } from "./Infrastructure/dataSource";

const PORT = Number(process.env.PORT) || 3000;

async function main(): Promise<void> {
  // A JWT aláírókulcs nélkül a bejelentkezés nem biztonságos, ezért el sem indulunk.
  if (!process.env.JWT_SECRET) {
    throw new Error("Hiányzó környezeti változó: JWT_SECRET");
  }

  await AppDataSource.initialize();
  console.log("Adatbázis-kapcsolat létrejött.");

  // Adatbetöltő migrációk (kezdő admin) a séma szinkronizálása után.
  const executed = await AppDataSource.runMigrations();
  for (const migration of executed) {
    console.log(`Migráció lefutott: ${migration.name}`);
  }

  const app = createApp(buildControllers(AppDataSource));
  app.listen(PORT, () => {
    console.log(`Szerver elindult: http://localhost:${PORT}`);
  });
}

main().catch((error) => {
  console.error("Indítási hiba:", error);
  process.exit(1);
});
