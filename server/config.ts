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
