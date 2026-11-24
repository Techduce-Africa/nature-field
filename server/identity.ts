import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { foundationPath } from '../src/services/foundationContracts';
import type { Database } from './db';

export const authPath = `${foundationPath}/auth`;

export function createIdentity(db: Database, baseURL: string, secret: string) {
  return betterAuth({
    baseURL, basePath: authPath, secret,
    trustedOrigins: [baseURL],
    database: prismaAdapter(db, { provider: 'postgresql' }),
    emailAndPassword: { enabled: true, autoSignIn: false, minPasswordLength: 20, revokeSessionsOnPasswordReset: true },
    session: { cookieCache: { enabled: false } },
    rateLimit: { enabled: true, window: 60, max: 30 },
  });
}

export type Identity = ReturnType<typeof createIdentity>;
