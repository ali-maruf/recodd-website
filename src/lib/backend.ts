import "server-only";
import { Redis } from "@upstash/redis";

/**
 * Where the admin's data lives.
 *
 *   "files"  — a normal server (VPS, your Mac): everything in DATA_DIR.
 *   "cloud"  — a host with no disk (Vercel): copy and leads in Upstash
 *              Redis, uploads in Vercel Blob.
 *
 * The mode is chosen by which credentials exist, so the same code runs in
 * both places with no build flags.
 */
export type Backend = "files" | "cloud";

/** Vercel's KV integration and a direct Upstash setup use different names. */
const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export function hasRedis(): boolean {
  return Boolean(REDIS_URL && REDIS_TOKEN);
}

export function hasBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function backend(): Backend {
  return hasRedis() ? "cloud" : "files";
}

let client: Redis | null = null;

/** The Redis connection, created once per server instance. */
export function redis(): Redis {
  if (!hasRedis()) {
    throw new Error(
      "No database configured. Set KV_REST_API_URL and KV_REST_API_TOKEN (Vercel → Storage), " +
        "or run with a writable DATA_DIR instead."
    );
  }
  if (!client) client = new Redis({ url: REDIS_URL!, token: REDIS_TOKEN! });
  return client;
}

/** Keys, namespaced so the database can be shared with something else. */
export const KEY = {
  content: "recodd:content",
  backups: "recodd:backups", // list of { name, createdAt, json }
  leads: "recodd:leads", // hash: id -> Submission JSON
  contentUpdatedAt: "recodd:content:updatedAt",
} as const;
