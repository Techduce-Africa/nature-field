import 'dotenv/config';
import { z } from 'zod';

export function databaseUrl() {
  const result = z.string().regex(/^postgres(?:ql)?:\/\//).safeParse(process.env.DATABASE_URL);
  if (!result.success) throw new Error('Set DATABASE_URL to a PostgreSQL connection URL.');
  return result.data;
}

export function authConfig() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error('Set BETTER_AUTH_SECRET to a random secret of at least 32 characters.');
  return { secret, origin: process.env.BETTER_AUTH_URL ?? 'http://127.0.0.1:3100' };
}

export function stagingConfig() {
  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Set PORT to a valid staging listener port.');
  }
  const origin = process.env.BETTER_AUTH_URL;
  const url = origin && URL.canParse(origin) ? new URL(origin) : undefined;
  const hosted = process.env.NODE_ENV === 'production';
  if (!url || url.origin !== origin ||
      (hosted ? url.protocol !== 'https:' : origin !== `http://127.0.0.1:${port}`)) {
    throw new Error('Set BETTER_AUTH_URL to the exact staging origin (HTTPS for hosted staging, loopback for local smoke tests).');
  }
  return { port, host: hosted ? '0.0.0.0' : '127.0.0.1' };
}
