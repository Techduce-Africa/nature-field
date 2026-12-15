import type { Request, RequestHandler } from 'express';
import type { Prisma } from './generated/prisma/client';
import type { Permission, StaffRoleId } from '../src/services/staffPermissions';

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); }
}

export const wrap = (handler: RequestHandler): RequestHandler => (req, res, next) =>
  Promise.resolve().then(() => handler(req, res, next)).catch(next);

export interface StaffActor {
  id: string; email: string; name: string; role: StaffRoleId; permissions: readonly Permission[]; canManageDrafts: boolean;
}
export interface DistributorActor { id: string; email: string; businessName: string; tierId: string | null }

export interface CustomerActor { id: string; email: string; displayName: string }

export interface ApiContext {
  /** `true` requires the Super Administrator role; a permission requires that specific grant. */
  staff(req: Request, need?: boolean | Permission | readonly Permission[]): Promise<StaffActor>;
  distributor(req: Request): Promise<DistributorActor>;
  customer(req: Request): Promise<CustomerActor>;
  sessionUser(req: Request): Promise<{ id: string; email: string; name: string }>;
}

export async function recordAudit(tx: Prisma.TransactionClient, actorId: string, action: string, resourceId: string, correlationId: string) {
  const event = await tx.auditEvent.create({ data: { actorId, action, resourceId, correlationId } });
  await tx.outboxEvent.create({ data: { auditId: event.id } });
}

export function parse<T>(schema: { safeParse(value: unknown): { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } },
  value: unknown, code: string): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue?.path.map(String).join('.');
    throw new ApiError(400, code, field ? `${field}: ${issue.message}` : issue?.message ?? 'Invalid request.');
  }
  return result.data;
}

export const idParam = (req: Request) => {
  const id = req.params.id;
  if (!/^[a-f0-9-]{36}$/.test(id ?? '')) throw new ApiError(404, 'NOT_FOUND', 'Record not found.');
  return id!;
};

export const userIdParam = (req: Request) => {
  const id = req.params.id;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id ?? '')) throw new ApiError(404, 'NOT_FOUND', 'Account not found.');
  return id;
};
