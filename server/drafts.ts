import { Prisma } from './generated/prisma/client';
import type { Database } from './db';

const draftFields = { id: true, label: true, createdAt: true } as const;

export function listDrafts(db: Database, ownerId: string) {
  return db.settingDraft.findMany({ where: { ownerId }, select: draftFields,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 50 });
}

export async function saveDraft(db: Database, ownerId: string, requestKey: string, label: string, correlationId: string) {
  try {
    const draft = await db.$transaction(async tx => {
      const draft = await tx.settingDraft.create({ data: { ownerId, requestKey, label }, select: draftFields });
      const event = await tx.auditEvent.create({ data: { actorId: ownerId, action: 'draft.created', resourceId: draft.id, correlationId } });
      await tx.outboxEvent.create({ data: { auditId: event.id } });
      return draft;
    });
    return { draft, created: true };
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error;
    const draft = await db.settingDraft.findUnique({
      where: { ownerId_requestKey: { ownerId, requestKey } }, select: draftFields,
    });
    if (!draft) throw error;
    return { draft, created: false };
  }
}
