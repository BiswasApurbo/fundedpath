import { PrismaLibSql } from "@prisma/adapter-libsql";
import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@/generated/prisma/client";

/** Serverless file systems are read-only, so the seeded SQLite file is copied to /tmp (writes there are temporary). */
function databaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const bundled = path.join(process.cwd(), "prisma", "dev.db");
  if (!process.env.VERCEL) return `file:${bundled}`;
  const writable = "/tmp/fundedpath.db";
  if (!existsSync(writable)) copyFileSync(bundled, writable);
  return `file:${writable}`;
}
/** True when database writes disappear on the next cold start. */
export const ephemeralDatabase = Boolean(process.env.VERCEL) && !process.env.DATABASE_URL;

const globalForDb = globalThis as unknown as { prisma?: PrismaClient };
export function db(): PrismaClient {
  globalForDb.prisma ??= new PrismaClient({
    adapter: new PrismaLibSql({ url: databaseUrl(), authToken: process.env.DATABASE_AUTH_TOKEN }),
  });
  return globalForDb.prisma;
}
