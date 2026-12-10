import { createClient } from "redis";
import type { ICacheService } from "../Application/ICacheService";
import { logger } from "./Logger";

export interface RedisConfig {
  host: string;
  port: number;
  ttlSeconds: number;
}

/** Az ICacheService Redis-es megvalósítása (cache-aside mintához). */
export class RedisCacheService implements ICacheService {
  private readonly client;
  private reportedDown = false;

  constructor(private readonly config: RedisConfig) {
    this.client = createClient({
      socket: {
        host: config.host,
        port: config.port,
        // Kapcsolat megszakadásakor növekvő várakozással (max. 5 mp) újrapróbálkozik.
        reconnectStrategy: (retries: number) => Math.min(retries * 500, 5000),
      },
      // Leállt Redis esetén a parancsok azonnal hibát adnak, nem várakoznak
      // a kapcsolatra, így a kérés az adatbázisból kiszolgálható.
      disableOfflineQueue: true,
    });

    // Az újrapróbálkozások hibáit csak egyszer naplózzuk, nem minden kísérletnél.
    this.client.on("error", (error: Error & { code?: string }) => {
      if (!this.reportedDown) {
        this.reportedDown = true;
        logger.warn("A Redis nem elérhető, a cache ki van kapcsolva.", {
          reason: error.code ?? error.message,
        });
      }
    });
    this.client.on("ready", () => {
      this.reportedDown = false;
      logger.info("Redis-kapcsolat létrejött.");
    });
  }

  /** A kapcsolódás a háttérben történik: ha a Redis nem fut, a szerver ettől még elindul. */
  connect(): void {
    this.client.connect().catch(() => {
      // A hibát az "error" eseménykezelő már naplózta.
    });
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.client.isReady) return null;
    try {
      const value = await this.client.get(key);
      return value === null ? null : (JSON.parse(value) as T);
    } catch (error) {
      logger.warn("Cache olvasási hiba", { key, error });
      return null;
    }
  }

  async set(key: string, value: unknown): Promise<void> {
    if (!this.client.isReady) return;
    try {
      await this.client.set(key, JSON.stringify(value), { EX: this.config.ttlSeconds });
    } catch (error) {
      logger.warn("Cache írási hiba", { key, error });
    }
  }

  async delete(key: string): Promise<void> {
    if (!this.client.isReady) return;
    try {
      await this.client.del(key);
    } catch (error) {
      // Ha a törlés nem sikerül, a régi lista legfeljebb a TTL lejártáig maradhat a cache-ben.
      logger.warn("Cache törlési hiba", { key, error });
    }
  }
}
