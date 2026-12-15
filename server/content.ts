import { createHash } from 'node:crypto';
import express, { type Router } from 'express';
import { z } from 'zod';
import type { Database } from './db';
import { Prisma } from './generated/prisma/client';
import { ApiError, idParam, parse, recordAudit, wrap, type ApiContext } from './http';
import { inspectFile, maxUploadBytes, type MediaStorage } from './mediaStorage';

const text = (max: number) => z.string().max(max);
const safeUrl = z.string().trim().max(500).refine(value => /^(https:\/\/|\/(?!\/))/.test(value), 'Use an https:// link or a site path starting with /.');
const embedUrl = z.string().trim().max(500).refine(value =>
  /^https:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|vimeo\.com\/\d|open\.spotify\.com\/|soundcloud\.com\/)/.test(value),
'Embeds support YouTube, Vimeo, Spotify and SoundCloud links.');
const mediaId = z.string().uuid();

export const blockSchema = z.discriminatedUnion('type', [
  z.strictObject({ id: z.string().max(40), type: z.literal('heading'), level: z.union([z.literal(2), z.literal(3), z.literal(4)]), text: text(200).min(1) }),
  z.strictObject({ id: z.string().max(40), type: z.literal('paragraph'), text: text(10000).min(1) }),
  z.strictObject({ id: z.string().max(40), type: z.literal('list'), style: z.enum(['bulleted', 'numbered']), items: z.array(text(1000).min(1)).min(1).max(100) }),
  z.strictObject({ id: z.string().max(40), type: z.literal('quote'), text: text(2000).min(1), cite: text(200) }),
  z.strictObject({ id: z.string().max(40), type: z.literal('callout'), tone: z.enum(['info', 'success', 'warning']), title: text(200), text: text(2000).min(1) }),
  z.strictObject({ id: z.string().max(40), type: z.literal('image'), mediaId, caption: text(300) }),
  z.strictObject({ id: z.string().max(40), type: z.literal('gallery'), mediaIds: z.array(mediaId).min(2).max(24), caption: text(300) }),
  z.strictObject({ id: z.string().max(40), type: z.literal('video'), mediaId, caption: text(300) }),
  z.strictObject({ id: z.string().max(40), type: z.literal('audio'), mediaId, caption: text(300) }),
  z.strictObject({ id: z.string().max(40), type: z.literal('file'), mediaId, label: text(150) }),
  z.strictObject({ id: z.string().max(40), type: z.literal('embed'), url: embedUrl, caption: text(300) }),
  z.strictObject({ id: z.string().max(40), type: z.literal('button'), label: text(80).min(1), href: safeUrl, style: z.enum(['primary', 'secondary']) }),
  z.strictObject({ id: z.string().max(40), type: z.literal('divider') }),
]);
type Block = z.infer<typeof blockSchema>;

const postInput = z.strictObject({
  type: z.enum(['post', 'page']),
  title: z.string().trim().min(1, 'Add a title.').max(200),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase words separated by dashes.'),
  excerpt: z.string().trim().max(400),
  blocks: z.array(blockSchema).max(300),
  category: z.string().trim().max(60),
  tags: z.array(z.string().trim().min(1).max(40)).max(20),
  featuredMediaId: mediaId.nullable(),
  seoTitle: z.string().trim().max(70),
  seoDescription: z.string().trim().max(160),
  authorName: z.string().trim().min(1).max(100),
  expectedUpdatedAt: z.string().datetime().optional(),
});

function referencedMedia(blocks: Block[], featured: string | null) {
  const ids = new Set<string>(featured ? [featured] : []);
  for (const b of blocks) {
    if ('mediaId' in b) ids.add(b.mediaId);
    if (b.type === 'gallery') b.mediaIds.forEach(id => ids.add(id));
  }
  return [...ids];
}

const mediaSelect = { id: true, fileName: true, title: true, altText: true, folder: true, mimeType: true, kind: true,
  sizeBytes: true, visibility: true, createdAt: true, updatedAt: true, uploadedBy: { select: { user: { select: { email: true } } } } } as const;
const mediaView = (m: Prisma.MediaAssetGetPayload<{ select: typeof mediaSelect }>) => ({
  ...m, uploadedBy: m.uploadedBy.user.email, url: `/api/foundation/v1/media/${m.id}/file`,
});

const publishedWhere = () => ({ status: { in: ['published', 'scheduled'] as ('published' | 'scheduled')[] }, publishedAt: { lte: new Date() } });

export function contentRoutes(router: Router, db: Database, ctx: ApiContext, storage: MediaStorage | null) {
  const requireStorage = () => {
    if (!storage) throw new ApiError(503, 'STORAGE_NOT_CONFIGURED', 'Durable media storage is not configured. Set NF_STORAGE_DRIVER=s3 and the NF_S3_* variables.');
    return storage;
  };
  const raw = express.raw({ type: () => true, limit: maxUploadBytes });
  const fileName = (value: string | undefined) => {
    let name = '';
    try { name = decodeURIComponent(value ?? ''); } catch { /* invalid encoding */ }
    name = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(-200);
    if (!name) throw new ApiError(400, 'INVALID_FILE', 'The file name is missing.');
    return name;
  };

  // ---------- Media ----------
  router.get('/media/:id/file', wrap(async (req, res) => {
    const asset = await db.mediaAsset.findUnique({ where: { id: idParam(req) } });
    if (!asset) throw new ApiError(404, 'NOT_FOUND', 'File not found.');
    if (asset.visibility === 'private') await ctx.staff(req);
    const bytes = await requireStorage().read(asset.storageKey);
    const inline = ['image', 'video', 'audio'].includes(asset.kind) || asset.mimeType === 'application/pdf';
    res.set({
      'Content-Type': asset.mimeType, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox",
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(asset.fileName)}`,
      'Cache-Control': asset.visibility === 'public' ? 'public, max-age=300' : 'private, no-store', ETag: `"${asset.checksum}"`,
    });
    if (req.get('If-None-Match') === `"${asset.checksum}"`) return res.status(304).end();
    res.send(Buffer.from(bytes));
  }));

  router.get('/admin/media', wrap(async (req, res) => {
    await ctx.staff(req);
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const kind = typeof req.query.kind === 'string' && req.query.kind ? req.query.kind : undefined;
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const where: Prisma.MediaAssetWhereInput = { kind, ...(q ? { OR: [{ title: { contains: q, mode: 'insensitive' } }, { fileName: { contains: q, mode: 'insensitive' } }, { folder: { contains: q, mode: 'insensitive' } }] } : {}) };
    const [total, assets, folders] = await Promise.all([
      db.mediaAsset.count({ where }),
      db.mediaAsset.findMany({ where, select: mediaSelect, orderBy: { createdAt: 'desc' }, skip: (page - 1) * 48, take: 48 }),
      db.mediaAsset.findMany({ distinct: ['folder'], select: { folder: true } }),
    ]);
    res.json({ total, page, pageSize: 48, assets: assets.map(mediaView), folders: folders.map(f => f.folder).sort(), storage: storage?.driver ?? null });
  }));

  async function storeUpload(req: express.Request) {
    const bytes = Buffer.isBuffer(req.body) ? new Uint8Array(req.body) : new Uint8Array();
    const name = fileName(req.get('X-File-Name'));
    const check = inspectFile(name, bytes);
    if (!check.ok) throw new ApiError(415, 'UNSUPPORTED_FILE', check.message);
    const key = await requireStorage().put(bytes, check.rule.mime);
    return { name, key, rule: check.rule, size: bytes.length, checksum: createHash('sha256').update(bytes).digest('hex') };
  }

  router.post('/admin/media', raw, wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'media.manage');
    const stored = await storeUpload(req);
    const folder = (req.get('X-Folder') ? decodeURIComponent(req.get('X-Folder')!) : 'General').trim().slice(0, 60) || 'General';
    const visibility = req.get('X-Visibility') === 'private' ? 'private' : 'public';
    try {
      const asset = await db.$transaction(async tx => {
        const asset = await tx.mediaAsset.create({ data: {
          storageKey: stored.key, fileName: stored.name, title: stored.name.replace(/\.[^.]+$/, '').slice(0, 200), folder, visibility,
          mimeType: stored.rule.mime, kind: stored.rule.kind, sizeBytes: stored.size, checksum: stored.checksum, uploadedById: actor.id,
        }, select: mediaSelect });
        await recordAudit(tx, actor.id, 'media.uploaded', asset.id, res.locals.correlationId);
        return asset;
      });
      res.status(201).json({ asset: mediaView(asset) });
    } catch (error) {
      await storage?.remove(stored.key).catch(() => undefined);
      throw error;
    }
  }));

  router.put('/admin/media/:id/file', raw, wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'media.manage');
    const id = idParam(req);
    const current = await db.mediaAsset.findUnique({ where: { id } });
    if (!current) throw new ApiError(404, 'NOT_FOUND', 'File not found.');
    const stored = await storeUpload(req);
    if (stored.rule.kind !== current.kind) {
      await storage?.remove(stored.key);
      throw new ApiError(415, 'KIND_MISMATCH', `Replace this ${current.kind} with another ${current.kind} file so existing content keeps working.`);
    }
    const asset = await db.$transaction(async tx => {
      const asset = await tx.mediaAsset.update({ where: { id }, data: { storageKey: stored.key, fileName: stored.name, mimeType: stored.rule.mime,
        sizeBytes: stored.size, checksum: stored.checksum }, select: mediaSelect });
      await recordAudit(tx, actor.id, 'media.replaced', id, res.locals.correlationId);
      return asset;
    });
    await storage?.remove(current.storageKey).catch(() => undefined);
    res.json({ asset: mediaView(asset) });
  }));

  router.patch('/admin/media/:id', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'media.manage');
    const input = parse(z.strictObject({ title: z.string().trim().min(1).max(200).optional(), altText: z.string().trim().max(300).optional(),
      folder: z.string().trim().min(1).max(60).optional(), visibility: z.enum(['public', 'private']).optional() }), req.body, 'INVALID_MEDIA');
    const id = idParam(req);
    if (input.visibility === 'private') {
      const used = await db.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM "ContentPost" WHERE status IN ('published','scheduled')
        AND ("featuredMediaId" = ${id} OR blocks::text LIKE ${'%' + id + '%'})`;
      if (Number(used[0]?.n)) throw new ApiError(409, 'MEDIA_IN_USE', 'This file appears in published content, so it must stay public.');
    }
    const asset = await db.$transaction(async tx => {
      const asset = await tx.mediaAsset.update({ where: { id }, data: input, select: mediaSelect });
      await recordAudit(tx, actor.id, 'media.updated', id, res.locals.correlationId);
      return asset;
    }).catch(error => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new ApiError(404, 'NOT_FOUND', 'File not found.');
      throw error;
    });
    res.json({ asset: mediaView(asset) });
  }));

  router.delete('/admin/media/:id', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'media.manage');
    const id = idParam(req);
    const [posts, products] = await Promise.all([
      db.$queryRaw<{ title: string }[]>`SELECT title FROM "ContentPost" WHERE "featuredMediaId" = ${id} OR blocks::text LIKE ${'%' + id + '%'} LIMIT 5`,
      db.product.findMany({ where: { mediaIds: { has: id } }, select: { name: true }, take: 5 }),
    ]);
    const uses = [...posts.map(p => p.title), ...products.map(p => p.name)];
    if (uses.length) throw new ApiError(409, 'MEDIA_IN_USE', `Remove this file from: ${uses.join(', ')} before deleting it.`);
    const asset = await db.$transaction(async tx => {
      const asset = await tx.mediaAsset.delete({ where: { id } });
      await recordAudit(tx, actor.id, 'media.deleted', id, res.locals.correlationId);
      return asset;
    }).catch(error => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new ApiError(404, 'NOT_FOUND', 'File not found.');
      throw error;
    });
    await storage?.remove(asset.storageKey).catch(() => undefined);
    res.status(204).end();
  }));

  // ---------- CMS: staff ----------
  const listSelect = { id: true, type: true, title: true, slug: true, status: true, category: true, tags: true, authorName: true,
    publishedAt: true, updatedAt: true, featuredMediaId: true } as const;

  router.get('/admin/content', wrap(async (req, res) => {
    await ctx.staff(req);
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const status = ['draft', 'scheduled', 'published', 'archived'].includes(String(req.query.status)) ? String(req.query.status) as 'draft' : undefined;
    const posts = await db.contentPost.findMany({ where: { status, ...(q ? { OR: [{ title: { contains: q, mode: 'insensitive' } }, { tags: { has: q } }] } : {}) },
      select: listSelect, orderBy: { updatedAt: 'desc' }, take: 200 });
    res.json({ posts });
  }));

  router.get('/admin/content/:id', wrap(async (req, res) => {
    await ctx.staff(req);
    const post = await db.contentPost.findUnique({ where: { id: idParam(req) }, include: {
      revisions: { select: { id: true, version: true, action: true, status: true, createdAt: true, actor: { select: { user: { select: { email: true } } } } }, orderBy: { version: 'desc' }, take: 50 } } });
    if (!post) throw new ApiError(404, 'NOT_FOUND', 'Content not found.');
    const media = await db.mediaAsset.findMany({ where: { id: { in: referencedMedia(post.blocks as Block[], post.featuredMediaId) } }, select: mediaSelect });
    res.json({ post: { ...post, revisions: post.revisions.map(r => ({ ...r, actor: r.actor.user.email })) }, media: media.map(mediaView) });
  }));

  async function revision(tx: Prisma.TransactionClient, post: { id: string; title: string; blocks: Prisma.JsonValue; status: 'draft' | 'scheduled' | 'published' | 'archived' }, action: string, actorId: string) {
    const last = await tx.contentRevision.findFirst({ where: { postId: post.id }, orderBy: { version: 'desc' }, select: { version: true } });
    await tx.contentRevision.create({ data: { postId: post.id, version: (last?.version ?? 0) + 1, action, title: post.title,
      blocks: post.blocks as Prisma.InputJsonValue, status: post.status, actorId } });
  }

  async function checkMedia(blocks: Block[], featured: string | null, requirePublic: boolean) {
    const ids = referencedMedia(blocks, featured);
    const assets = await db.mediaAsset.findMany({ where: { id: { in: ids } }, select: { id: true, kind: true, visibility: true } });
    for (const b of blocks) {
      const expected = b.type === 'image' || b.type === 'gallery' ? 'image' : b.type === 'video' ? 'video' : b.type === 'audio' ? 'audio' : null;
      const refs = b.type === 'gallery' ? b.mediaIds : 'mediaId' in b ? [b.mediaId] : [];
      for (const ref of refs) {
        const asset = assets.find(a => a.id === ref);
        if (!asset) throw new ApiError(400, 'INVALID_CONTENT', `A ${b.type} block references a file that no longer exists.`);
        if (expected && asset.kind !== expected) throw new ApiError(400, 'INVALID_CONTENT', `The ${b.type} block needs a ${expected} file.`);
      }
    }
    if (featured && assets.find(a => a.id === featured)?.kind !== 'image') throw new ApiError(400, 'INVALID_CONTENT', 'The featured image must be an image file.');
    if (requirePublic && assets.some(a => a.visibility !== 'public')) throw new ApiError(409, 'PRIVATE_MEDIA', 'Published content can only use public media. Make the files public first.');
  }

  async function savePost(actorId: string, correlationId: string, input: z.infer<typeof postInput>, id?: string) {
    const { expectedUpdatedAt, ...data } = input;
    const current = id ? await db.contentPost.findUnique({ where: { id } }) : null;
    if (id && !current) throw new ApiError(404, 'NOT_FOUND', 'Content not found.');
    if (current && expectedUpdatedAt && current.updatedAt.toISOString() !== expectedUpdatedAt) {
      throw new ApiError(409, 'STALE_CONTENT', 'Someone else saved this content. Reload to see their changes before saving.');
    }
    await checkMedia(data.blocks, data.featuredMediaId, current?.status === 'published' || current?.status === 'scheduled');
    return db.$transaction(async tx => {
      const post = current ? await tx.contentPost.update({ where: { id: current.id }, data })
        : await tx.contentPost.create({ data: { ...data, authorId: actorId } });
      await revision(tx, post, current ? 'saved' : 'created', actorId);
      await recordAudit(tx, actorId, current ? 'content.updated' : 'content.created', post.id, correlationId);
      return post;
    }).catch(error => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ApiError(409, 'DUPLICATE', 'That URL slug is already used.');
      throw error;
    });
  }

  router.post('/admin/content', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'content.manage');
    const post = await savePost(actor.id, res.locals.correlationId, parse(postInput, req.body, 'INVALID_CONTENT'));
    res.status(201).json({ id: post.id, updatedAt: post.updatedAt });
  }));
  router.put('/admin/content/:id', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'content.manage');
    const post = await savePost(actor.id, res.locals.correlationId, parse(postInput, req.body, 'INVALID_CONTENT'), idParam(req));
    res.json({ id: post.id, updatedAt: post.updatedAt });
  }));

  router.post('/admin/content/:id/status', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'content.manage');
    const input = parse(z.strictObject({ action: z.enum(['publish', 'schedule', 'unpublish', 'archive']), scheduledFor: z.string().datetime().optional() }), req.body, 'INVALID_STATUS');
    const id = idParam(req);
    const post = await db.contentPost.findUnique({ where: { id } });
    if (!post) throw new ApiError(404, 'NOT_FOUND', 'Content not found.');
    let data: { status: 'draft' | 'scheduled' | 'published' | 'archived'; publishedAt: Date | null };
    if (input.action === 'publish' || input.action === 'schedule') {
      const blocks = post.blocks as Block[];
      if (!blocks.length) throw new ApiError(400, 'INVALID_CONTENT', 'Add at least one content block before publishing.');
      await checkMedia(blocks, post.featuredMediaId, true);
      if (input.action === 'schedule') {
        const when = input.scheduledFor ? new Date(input.scheduledFor) : null;
        if (!when || when.getTime() <= Date.now() + 60_000) throw new ApiError(400, 'INVALID_STATUS', 'Choose a publication time at least one minute in the future.');
        data = { status: 'scheduled', publishedAt: when };
      } else data = { status: 'published', publishedAt: post.status === 'published' && post.publishedAt ? post.publishedAt : new Date() };
    } else data = { status: input.action === 'archive' ? 'archived' : 'draft', publishedAt: null };
    const updated = await db.$transaction(async tx => {
      const updated = await tx.contentPost.update({ where: { id }, data });
      await revision(tx, updated, input.action, actor.id);
      await recordAudit(tx, actor.id, `content.${input.action}`, id, res.locals.correlationId);
      return updated;
    });
    res.json({ status: updated.status, publishedAt: updated.publishedAt, updatedAt: updated.updatedAt });
  }));

  router.delete('/admin/content/:id', wrap(async (req, res) => {
    const actor = await ctx.staff(req, 'content.manage');
    const id = idParam(req);
    await db.$transaction(async tx => {
      const post = await tx.contentPost.findUnique({ where: { id } });
      if (!post) throw new ApiError(404, 'NOT_FOUND', 'Content not found.');
      if (post.status === 'published') throw new ApiError(409, 'PUBLISHED', 'Unpublish this content before deleting it.');
      await tx.contentPost.delete({ where: { id } });
      await recordAudit(tx, actor.id, 'content.deleted', id, res.locals.correlationId);
    });
    res.status(204).end();
  }));

  // ---------- CMS: public ----------
  router.get('/content/posts', wrap(async (req, res) => {
    const type = req.query.type === 'page' ? 'page' : 'post';
    const posts = await db.contentPost.findMany({ where: { ...publishedWhere(), type }, orderBy: { publishedAt: 'desc' }, take: 100,
      select: { slug: true, title: true, excerpt: true, category: true, tags: true, authorName: true, publishedAt: true, featuredMediaId: true } });
    res.json({ posts: posts.map(({ featuredMediaId, ...p }) => ({ ...p, image: featuredMediaId ? `/api/foundation/v1/media/${featuredMediaId}/file` : null })) });
  }));
  router.get('/content/posts/:slug', wrap(async (req, res) => {
    const post = await db.contentPost.findFirst({ where: { ...publishedWhere(), slug: String(req.params.slug).slice(0, 120) } });
    if (!post) throw new ApiError(404, 'NOT_FOUND', 'This article is not published.');
    const media = await db.mediaAsset.findMany({ where: { id: { in: referencedMedia(post.blocks as Block[], post.featuredMediaId) }, visibility: 'public' },
      select: { id: true, title: true, altText: true, kind: true, mimeType: true, fileName: true, sizeBytes: true } });
    res.json({ post: { type: post.type, title: post.title, slug: post.slug, excerpt: post.excerpt, blocks: post.blocks, category: post.category, tags: post.tags,
      authorName: post.authorName, publishedAt: post.publishedAt, seoTitle: post.seoTitle, seoDescription: post.seoDescription,
      featuredMediaId: post.featuredMediaId }, media: media.map(m => ({ ...m, url: `/api/foundation/v1/media/${m.id}/file` })) });
  }));
}
