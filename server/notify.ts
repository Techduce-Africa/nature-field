import { randomBytes } from 'node:crypto';
import type { Prisma } from './generated/prisma/client';

export interface NotificationInput {
  kind: string;
  title: string;
  body?: string;
  link?: string;
}

// Writes an in-app notification inside the caller's transaction so it is only visible if the change commits.
export function notify(tx: Prisma.TransactionClient, userId: string, input: NotificationInput) {
  return tx.notification.create({ data: {
    userId, kind: input.kind.slice(0, 40), title: input.title.slice(0, 150),
    body: (input.body ?? '').slice(0, 500), link: (input.link ?? '').slice(0, 200),
  } });
}

// Notifies every active staff administrator, e.g. when a new application or order needs attention.
export async function notifyAdmins(tx: Prisma.TransactionClient, input: NotificationInput) {
  const admins = await tx.staffAccess.findMany({ where: { status: 'active', role: 'admin' }, select: { userId: true } });
  for (const admin of admins) await notify(tx, admin.userId, input);
}

export function reference(prefix: string) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`;
}
