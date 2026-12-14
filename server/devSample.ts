// Loads clearly labelled LOCAL DEV SAMPLE data into nature_field_dev so Developer Mode dashboards
// have something to show. Wholesale values are placeholders, not approved commercial rules.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse as parseEnv } from 'dotenv';
import { authConfig, databaseUrl } from './config';
import { connectDatabase } from './db';
import { SEED_PRODUCTS } from '../src/data/mockData';

const TIER = 'Dev sample tier (placeholder pricing)';
const PACK_SIZE = 12;
const MIN_PACKS = 2;

async function main() {
  const url = databaseUrl();
  const target = new URL(url);
  const { origin } = authConfig();
  if (process.env.NODE_ENV === 'production' || !['127.0.0.1', 'localhost'].includes(target.hostname)
    || decodeURIComponent(target.pathname) !== '/nature_field_dev' || origin !== 'http://127.0.0.1:3100') {
    throw new Error('Sample data can only be loaded into the local nature_field_dev database.');
  }
  const db = connectDatabase(url);
  try {
    const admin = await db.user.findUnique({ where: { email: 'dev-admin@example.test' } });
    const distributor = await db.distributorAccess.findFirst({ where: { user: { email: 'dev-distributor@example.test' } } });
    if (!admin || !distributor) throw new Error('Run npm run dev:accounts first.');
    const credentials = parseEnv(await readFile('.env.dev-accounts'));
    const base = `${origin}/api/foundation/v1`;
    const login = await fetch(`${base}/auth/sign-in/email`, { method: 'POST',
      headers: { Origin: origin, 'X-NF-Request': 'foundation', 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: credentials.NF_DEV_ADMIN_EMAIL, password: credentials.NF_DEV_ADMIN_PASSWORD }) });
    if (!login.ok) throw new Error(`Local administrator sign-in failed (${login.status}). Do not recreate existing accounts.`);
    const cookie = login.headers.getSetCookie().find(c => c.startsWith('better-auth.session_token='))?.split(';')[0];
    if (!cookie) throw new Error('Local administrator sign-in returned no session cookie.');
    const headers = { Origin: origin, 'X-NF-Request': 'foundation', Cookie: cookie };
    let linkedImages = 0;

    const tier = await db.wholesaleTier.upsert({
      where: { name: TIER }, update: {},
      create: { name: TIER, description: 'LOCAL DEV SAMPLE – placeholder pack prices and minimums, not approved.' },
    });
    await db.wholesaleSettings.upsert({ where: { id: 1 }, update: { enabled: true }, create: { id: 1, enabled: true } });
    await db.distributorAccess.update({ where: { userId: distributor.userId }, data: { tierId: tier.id } });

    const variants: { id: string; sku: string; name: string; productName: string; packPriceMinor: number }[] = [];
    for (const product of SEED_PRODUCTS) {
      const existing = await db.product.findUnique({ where: { slug: product.slug }, include: { variants: true } });
      const record = existing ?? await db.product.create({
        data: {
          name: product.name, slug: product.slug, category: product.category, status: 'active',
          description: `${product.description} (Local dev sample)`.slice(0, 4000),
          variants: {
            create: product.variants.map((variant, index) => ({
              sku: `DEV-${product.id}-${index + 1}`, name: variant.label,
              retailPriceMinor: variant.illustrativePriceNgn * 100, stockOnHand: 240, lowStockAt: 24,
            })),
          },
        },
        include: { variants: true },
      });
      if (!record.mediaIds.length) {
        const mediaIds: string[] = [];
        for (const image of [...new Set([product.image, ...product.gallery])]) {
          if (image === '/assets/revamp/nf-product-image-gap.svg') {
            console.info(`Missing supplied pack shot: ${product.name}. Keeping the explicitly labelled image placeholder.`);
            continue;
          }
          const bytes = await readFile(path.join('public', ...image.split('/').filter(Boolean)));
          const checksum = createHash('sha256').update(bytes).digest('hex');
          let asset = await db.mediaAsset.findFirst({ where: { checksum, kind: 'image', visibility: 'public' } });
          if (!asset) {
            const uploaded = await fetch(`${base}/admin/media`, { method: 'POST', headers: {
              ...headers, 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(path.basename(image)),
              'X-Folder': 'Local development catalogue', 'X-Visibility': 'public',
            }, body: new Uint8Array(bytes) });
            const body = await uploaded.json();
            if (!uploaded.ok) throw new Error(`Catalogue image upload failed (${uploaded.status}): ${body.message ?? image}`);
            asset = await db.mediaAsset.findUniqueOrThrow({ where: { id: body.asset.id } });
          }
          mediaIds.push(asset.id);
        }
        if (mediaIds.length) {
          const saved = await fetch(`${base}/admin/products/${record.id}`, { method: 'PUT',
            headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({
              name: record.name, slug: record.slug, description: record.description, category: record.category, status: record.status,
              mediaIds, expectedUpdatedAt: record.updatedAt.toISOString(),
              variants: record.variants.map(v => ({ id: v.id, sku: v.sku, name: v.name, retailPriceMinor: v.retailPriceMinor, lowStockAt: v.lowStockAt, active: v.active })),
            }) });
          if (!saved.ok) throw new Error(`Catalogue image association failed (${saved.status}): ${(await saved.json()).message}`);
          linkedImages += mediaIds.length;
        }
      }
      for (const variant of record.variants) {
        if (!existing) {
          await db.stockMovement.create({ data: {
            variantId: variant.id, type: 'adjustment', quantity: variant.stockOnHand, onHandAfter: variant.stockOnHand,
            reservedAfter: 0, reason: 'Local dev sample opening stock', actorId: admin.id,
          } });
        }
        const packPriceMinor = Math.round((variant.retailPriceMinor ?? 100000) * PACK_SIZE * 0.8);
        await db.wholesaleOffer.upsert({
          where: { tierId_variantId: { tierId: tier.id, variantId: variant.id } }, update: {},
          create: { tierId: tier.id, variantId: variant.id, packSize: PACK_SIZE, minPacks: MIN_PACKS, packPriceMinor },
        });
        variants.push({ id: variant.id, sku: variant.sku, name: variant.name, productName: record.name, packPriceMinor });
      }
    }

    console.info(`Local dev catalogue ready: ${SEED_PRODUCTS.length} products, ${variants.length} variants, ${linkedImages} images linked, tier "${TIER}". Existing records and stock preserved. Use dev:scenarios for real order workflows.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : 'Sample data could not be loaded.');
  process.exitCode = 1;
});
