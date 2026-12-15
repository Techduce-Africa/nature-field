import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Database } from './db';
import type { Prisma } from './generated/prisma/client';
import { ApiError } from './http';
import type { Identity } from './identity';

export const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const invalid = () => new ApiError(400, 'INVALID_TOKEN', 'This activation link is invalid, expired or already used. Contact Nature Field if you need help.');

async function canActivate(tx: Prisma.TransactionClient, userId: string) {
  // Serialize invitation replacement and activation with each other and with staff suspension.
  const [distributor] = await tx.$queryRaw<{ status: string }[]>`
    SELECT status FROM "DistributorAccess" WHERE "userId" = ${userId} FOR UPDATE`;
  const [staff] = await tx.$queryRaw<{ status: string }[]>`
    SELECT status::text FROM "StaffAccess" WHERE "userId" = ${userId} FOR UPDATE`;
  const allowed = distributor?.status === 'active' || staff?.status === 'invited' || staff?.status === 'active';
  // A suspended grant in either workspace blocks activation.
  const blocked = distributor?.status === 'suspended' || staff?.status === 'suspended';
  return allowed && !blocked && !await tx.account.count({ where: { userId, providerId: 'credential' } });
}

export async function issueActivationToken(tx: Prisma.TransactionClient, userId: string) {
  if (!await canActivate(tx, userId)) {
    throw new ApiError(409, 'ACTIVATION_UNAVAILABLE', 'An invitation cannot be issued for an activated or suspended account.');
  }
  await tx.activationToken.deleteMany({ where: { userId, usedAt: null } });
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 72 * 3_600_000);
  await tx.activationToken.create({ data: { tokenHash: hash(token), userId, expiresAt } });
  return { token, expiresAt };
}

export async function consumeActivationToken(db: Database, auth: Identity, token: string, password: string) {
  const tokenHash = hash(token);
  const invitation = await db.activationToken.findUnique({ where: { tokenHash } });
  if (!invitation || invitation.usedAt || invitation.expiresAt <= new Date()) throw invalid();
  const { password: credentials } = await auth.$context;
  const hashed = await credentials.hash(password);
  await db.$transaction(async tx => {
    const userId = invitation.userId;
    if (!await canActivate(tx, userId)) throw invalid();
    const claimed = await tx.activationToken.updateMany({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() },
    });
    if (!claimed.count) throw invalid();
    await tx.account.create({ data: {
      id: randomUUID(), accountId: userId, providerId: 'credential', userId, password: hashed,
      createdAt: new Date(), updatedAt: new Date(),
    } });
    await tx.user.update({ where: { id: userId }, data: { emailVerified: true } });
    await tx.staffAccess.updateMany({ where: { userId, status: 'invited' }, data: { status: 'active' } });
  });
}
