import { promises as fs } from "node:fs";
import path from "node:path";
import type { AppDatabase } from "../types.ts";
import { createSeedDatabase } from "../seed.ts";

/**
 * $0/month Nonprofit Data Repository Adapter.
 *
 * - Local / Hackathon: `LocalJsonRepository` writes atomically to `data/db.json`.
 * - Production ($0/month, zero sleep): swap this single adapter for Cloudflare D1
 *   (5 GB SQLite, 5M reads/day, 100k writes/day free) without changing UI or Stellar logic.
 */
export interface DataRepository {
  read(): Promise<AppDatabase>;
  write(db: AppDatabase): Promise<void>;
  update<T>(fn: (db: AppDatabase) => T | Promise<T>): Promise<T>;
}

const DATA_DIR =
  process.env.RENOVA_DATA_DIR ||
  (process.env.VERCEL
    ? path.join("/tmp", "renova-data")
    : path.join(process.cwd(), "data"));
const DB_PATH = path.join(DATA_DIR, "db.json");

let writeQueue: Promise<unknown> = Promise.resolve();

class LocalJsonRepository implements DataRepository {
  async read(): Promise<AppDatabase> {
    try {
      const raw = await fs.readFile(DB_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<AppDatabase>;
      return {
        foundationPublicKey: parsed.foundationPublicKey ?? "",
        organizations: Array.isArray(parsed.organizations)
          ? parsed.organizations
          : [],
        campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : [],
        ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
        receipts: Array.isArray(parsed.receipts) ? parsed.receipts : [],
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      };
    } catch {
      const seeded = createSeedDatabase();
      try {
        await this.write(seeded);
      } catch {
        // Fallback safely in read-only serverless environments
      }
      return seeded;
    }
  }

  async write(db: AppDatabase): Promise<void> {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpPath = `${DB_PATH}.${Date.now()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), "utf8");
    await fs.rename(tmpPath, DB_PATH);
  }

  update<T>(fn: (db: AppDatabase) => T | Promise<T>): Promise<T> {
    const run = async (): Promise<T> => {
      const db = await this.read();
      const result = await fn(db);
      await this.write(db);
      return result;
    };
    const next = writeQueue.then(run, run);
    writeQueue = next.catch(() => undefined);
    return next;
  }
}

export const dbRepository: DataRepository = new LocalJsonRepository();
