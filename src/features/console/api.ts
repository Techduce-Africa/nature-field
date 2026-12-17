import { isDeveloperPreview } from '../../app/router';
import type { Permission, StaffRoleId } from '../../services/staffPermissions';
import type { KycCategory } from '../../services/distributorApplications';
import { isConnectedPreviewPath } from './paths';
import { FoundationApiError, request } from '../../services/foundationApi';
import { foundationPath } from '../../services/foundationContracts';

export type StockState = 'in' | 'low' | 'out';
export type OrderStatus = 'submitted' | 'approved' | 'fulfilled' | 'rejected' | 'cancelled';
export type ContentStatus = 'draft' | 'scheduled' | 'published' | 'archived';
export type MediaKind = 'image' | 'video' | 'audio' | 'document' | 'spreadsheet' | 'presentation';

export interface Workspace { id: 'admin' | 'distributor' | 'customer'; label: string; role: string; path: string; permissions?: Permission[] }
export interface Me { email: string; name: string; workspaces: Workspace[] }

export interface StaffMember {
  id: string; email: string; name: string; role: StaffRoleId; status: 'invited' | 'active' | 'suspended';
  createdAt: string; activated: boolean; lastActiveAt: string | null;
}
export interface KycSettings {
  enabled: boolean; mode: 'manual' | 'automated' | 'hybrid'; automatedEnabled: boolean; provider: string;
  fallbackToManual: boolean; manualReviewEnabled: boolean; autoApprove: boolean; categories: (KycCategory & { active: boolean })[];
}
export interface DeliveryZone { key: string; name: string; states: string[]; feeMinor: number | null; etaText: string; active: boolean }
export interface SettingSections {
  kyc: KycSettings;
  delivery: { zones: DeliveryZone[] };
  tax: { enabled: boolean; label: string; rateBasisPoints: number | null; pricesIncludeTax: boolean; registrationNumber: string };
  payments: { gateway: 'none' | 'paystack' | 'flutterwave'; mode: 'test' | 'live' };
}
export interface SettingsBundle {
  sections: { [K in keyof SettingSections]?: { value: SettingSections[K]; version: number; updatedAt: string | null } };
  integrations: { storage: string; email: string; paystack: string; flutterwave: string };
  kycProviders: string[];
  paymentGateways: string[];
}

export interface Variant {
  id: string; sku: string; name: string; retailPriceMinor: number | null; stockOnHand: number; stockReserved: number;
  lowStockAt: number | null; active: boolean; updatedAt: string; available: number; state: StockState;
}
export interface ProductImage { id: string; url: string; alt: string }
export interface Product {
  id: string; name: string; slug: string; description: string; category: string; status: 'draft' | 'active' | 'archived';
  mediaIds: string[]; images: ProductImage[]; variants: Variant[]; updatedAt: string; createdAt: string;
}
export interface InventoryItem extends Variant { product: { id: string; name: string; status: string } }
export interface CatalogueImport {
  applied: boolean; inventoryPermission: boolean;
  summary: { rows: number; errors: number; stockChanges: number; products: Record<'create' | 'update' | 'unchanged', number>; skus: Record<'create' | 'update' | 'unchanged', number> };
  rows: { line: number; slug: string; sku: string; action: 'create' | 'update' | 'unchanged'; changes: string[]; errors: string[] }[];
}
export interface Movement {
  id: string; type: string; quantity: number; onHandAfter: number; reservedAfter: number; reason: string;
  reference: string | null; actorId: string; createdAt: string;
}
export interface Distributor {
  id: string; email: string; businessName: string; status: 'active' | 'suspended'; tier: { id: string; name: string } | null;
  state: string; createdAt: string; orderCount: number; orderValueMinor: number; lastOrderAt: string | null;
}
export interface Offer { variantId: string; packSize: number; minPacks: number; packPriceMinor: number; active: boolean }
export interface Tier {
  id: string; name: string; description: string; active: boolean; version: number; offers: Offer[]; _count: { distributors: number };
}
export interface WholesaleAdmin {
  settings: { enabled: boolean; minOrderMinor: number | null; currency: string; version: number; updatedAt: string };
  tiers: Tier[];
  variants: { id: string; sku: string; name: string; active: boolean; product: { name: string; status: string } }[];
  outstanding: string[];
}
export interface Order {
  id: string; reference: string; status: OrderStatus; tierName: string; currency: string; totalPacks: number; totalUnits: number;
  subtotalMinor: number; note: string; staffNote: string; createdAt: string; updatedAt: string;
  distributor?: { businessName: string; user: { email: string } };
}
export interface OrderLine {
  id: string; variantId: string; sku: string; productName: string; variantName: string; packs: number; packSize: number;
  units: number; packPriceMinor: number; lineTotalMinor: number;
}
export interface OrderDetail extends Order { lines: OrderLine[]; settingsVersion?: number; tierVersion?: number }
export interface Overview {
  viewer: { email: string; role: string };
  catalogue: { products: number; activeProducts: number; skus: number; stock: Record<StockState, number> };
  distributors: Partial<Record<'active' | 'suspended', number>> & { dormant?: number };
  wholesaleOrders: Partial<Record<OrderStatus, { count: number; valueMinor: number }>>;
  content: Partial<Record<ContentStatus, number>>;
  media: { files: number; bytes: number };
  orderTrend: { day: string; valueMinor: number; count: number }[];
  recentOrders: { id: string; reference: string; status: OrderStatus; subtotalMinor: number; currency: string; createdAt: string; distributor: { businessName: string } }[];
}
export interface MediaAsset {
  id: string; fileName: string; title: string; altText: string; folder: string; mimeType: string; kind: MediaKind;
  sizeBytes: number; visibility: 'public' | 'private'; createdAt: string; updatedAt: string; uploadedBy: string; url: string;
}
export interface MediaPage { total: number; page: number; pageSize: number; assets: MediaAsset[]; folders: string[]; storage: string | null }

export type Block =
  | { id: string; type: 'heading'; level: 2 | 3 | 4; text: string }
  | { id: string; type: 'paragraph'; text: string }
  | { id: string; type: 'list'; style: 'bulleted' | 'numbered'; items: string[] }
  | { id: string; type: 'quote'; text: string; cite: string }
  | { id: string; type: 'callout'; tone: 'info' | 'success' | 'warning'; title: string; text: string }
  | { id: string; type: 'image'; mediaId: string; caption: string }
  | { id: string; type: 'gallery'; mediaIds: string[]; caption: string }
  | { id: string; type: 'video'; mediaId: string; caption: string }
  | { id: string; type: 'audio'; mediaId: string; caption: string }
  | { id: string; type: 'file'; mediaId: string; label: string }
  | { id: string; type: 'embed'; url: string; caption: string }
  | { id: string; type: 'button'; label: string; href: string; style: 'primary' | 'secondary' }
  | { id: string; type: 'divider' };

export interface PostFields {
  type: 'post' | 'page'; title: string; slug: string; excerpt: string; blocks: Block[]; category: string; tags: string[];
  featuredMediaId: string | null; seoTitle: string; seoDescription: string; authorName: string;
}
export interface PostSummary {
  id: string; type: 'post' | 'page'; title: string; slug: string; status: ContentStatus; category: string; tags: string[];
  authorName: string; publishedAt: string | null; updatedAt: string; featuredMediaId: string | null;
}
export interface PostDetail extends PostFields {
  id: string; status: ContentStatus; publishedAt: string | null; updatedAt: string; createdAt: string;
  revisions: { id: string; version: number; action: string; status: ContentStatus; createdAt: string; actor: string }[];
}
export interface PublicMedia { id: string; title: string; altText: string; kind: MediaKind; mimeType: string; fileName: string; sizeBytes: number; url: string }
export interface PublicPost {
  type: 'post' | 'page'; title: string; slug: string; excerpt: string; blocks: Block[]; category: string; tags: string[];
  authorName: string; publishedAt: string; seoTitle: string; seoDescription: string; featuredMediaId: string | null;
}
export interface PublicPostSummary { slug: string; title: string; excerpt: string; category: string; tags: string[]; authorName: string; publishedAt: string; image: string | null }

export interface QuoteLine {
  variantId: string; sku: string; productName: string; variantName: string; packs: number; units: number; lineTotalMinor: number;
  issues: string[]; available: number; offer: Offer | null;
}
export interface Quote {
  currency: string; lines: QuoteLine[]; totalPacks: number; totalUnits: number; subtotalMinor: number; minOrderMinor: number | null;
  issues: string[]; canSubmit: boolean;
}
export interface WholesaleSku { variantId: string; sku: string; name: string; packSize: number; minPacks: number; packPriceMinor: number; availablePacks: number }
export interface WholesaleCatalogue {
  enabled: boolean; currency: string; tier: { name: string; active: boolean } | null;
  products: { id: string; name: string; slug: string; category: string; description: string; images: ProductImage[]; skus: WholesaleSku[] }[];
}
export interface DistributorMe {
  email: string; businessName: string; tier: { name: string; active: boolean } | null;
  orders: Partial<Record<OrderStatus, { count: number; valueMinor: number }>>;
}
export interface ActivityEvent { id: string; action: string; resourceId: string; correlationId: string; occurredAt: string; actor: string }
export interface BusinessProfileInput {
  businessName: string; registeredName: string; registrationNumber: string; contactEmail: string;
  contactPhone: string; address: string; website: string; instagram: string; facebook: string; version: number;
}
export interface BusinessProfile extends BusinessProfileInput { updatedAt: string }

const qs = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== '') search.set(key, String(value));
  const text = search.toString();
  return text ? `?${text}` : '';
};
const get = <T,>(path: string) => request(path) as Promise<T>;
const send = <T,>(path: string, method: string, data: object, key?: string) => request(path, method, data, key) as Promise<T>;

export function newKey() {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

export function uploadFile(file: File, options: { folder?: string; visibility?: 'public' | 'private'; replaceId?: string },
  onProgress: (fraction: number) => void): Promise<MediaAsset> {
  if (isDeveloperPreview(window.location.search) && !isConnectedPreviewPath(window.location.pathname)) return Promise.reject(new FoundationApiError(403, 'Uploads are disabled in the local simulation.'));
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(options.replaceId ? 'PUT' : 'POST', `${foundationPath}/admin/media${options.replaceId ? `/${options.replaceId}/file` : ''}`);
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-NF-Request', 'foundation');
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
    if (options.folder) xhr.setRequestHeader('X-Folder', encodeURIComponent(options.folder));
    if (options.visibility) xhr.setRequestHeader('X-Visibility', options.visibility);
    xhr.upload.onprogress = event => { if (event.lengthComputable) onProgress(event.loaded / event.total); };
    xhr.onerror = () => reject(new FoundationApiError(0, 'The upload was interrupted. Check the connection and try again.'));
    xhr.onload = () => {
      let body: { asset?: MediaAsset; message?: string } | undefined;
      try { body = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status >= 200 && xhr.status < 300 && body?.asset) resolve(body.asset);
      else reject(new FoundationApiError(xhr.status, xhr.status === 413 ? 'This file is larger than the upload limit.'
        : body?.message ?? 'The upload failed.', xhr.getResponseHeader('X-Correlation-Id') ?? undefined));
    };
    xhr.send(file);
  });
}

export const consoleApi = {
  me: () => get<Me>('/me/workspaces'),
  switchWorkspace: (workspace: Workspace['id']) => send<{ workspace: Workspace }>('/me/workspace', 'POST', { workspace }),
  signOut: () => send('/auth/sign-out', 'POST', {}),
  overview: () => get<Overview>('/admin/overview'),
  products: (p: { q?: string; status?: string; category?: string }) => get<{ products: Product[]; categories: string[] }>(`/admin/products${qs(p)}`),
  product: (id: string) => get<{ product: Product }>(`/admin/products/${id}`),
  saveProduct: (data: object, id?: string) => send<{ id: string }>(id ? `/admin/products/${id}` : '/admin/products', id ? 'PUT' : 'POST', data),
  catalogueExportUrl: `${foundationPath}/admin/products/export.csv`,
  importCatalogue: (data: { csv: string; apply: boolean; reason?: string }) => send<CatalogueImport>('/admin/products/import', 'POST', data),
  inventory: (p: { q?: string; state?: string }) => get<{ items: InventoryItem[] }>(`/admin/inventory${qs(p)}`),
  movements: (variantId: string) => get<{ movements: Movement[] }>(`/admin/variants/${variantId}/movements`),
  adjustStock: (variantId: string, data: { type: 'receive' | 'adjust' | 'count'; quantity: number; reason: string }) =>
    send<{ movement: Movement }>(`/admin/variants/${variantId}/stock`, 'POST', data),
  distributors: (p?: { state?: string; dormant?: boolean }) => get<{ distributors: Distributor[]; states: string[] }>(`/admin/distributors${qs({ state: p?.state, dormant: p?.dormant ? 'true' : undefined })}`),
  territoryAnalytics: () => get<{ currency: string; territories: TerritoryRow[] }>('/admin/analytics/territory'),
  intelligenceOverview: () => get<IntelligenceOverview>('/admin/analytics/intelligence'),
  productsByLocation: (p?: { state?: string; zone?: string; country?: string; productName?: string }) => get<{ currency: string; products: ProductLocationRow[]; totalValue: number }>(`/admin/analytics/products-by-location${qs(p ?? {})}`),
  distributorLeaderboard: (p?: { sortBy?: string; state?: string; zone?: string; country?: string; period?: string }) => get<{ currency: string; distributors: LeaderboardRow[] }>(`/admin/analytics/leaderboard${qs(p ?? {})}`),
  createCheckIn: (distributorId: string, data: { checkInType: string; outcome: string; notes: string; followUpDate?: string }) => send<{ checkIn: CheckIn }>(`/admin/distributors/${distributorId}/checkins`, 'POST', data),
  getCheckIns: (distributorId: string) => get<{ checkIns: CheckIn[] }>(`/admin/distributors/${distributorId}/checkins`),
  opportunityGaps: () => get<{ noDistributor: { state: string; zone: string | null }[]; noOrders: { state: string; zone: string | null }[] }>('/admin/analytics/opportunities'),
  createDistributor: (data: { email: string; businessName: string; initialPassword: string; tierId: string | null }) =>
    send<{ id: string }>('/admin/distributors', 'POST', data),
  updateDistributor: (id: string, data: { businessName?: string; status?: 'active' | 'suspended'; tierId?: string | null }) =>
    send(`/admin/distributors/${id}`, 'PATCH', data),
  wholesale: () => get<WholesaleAdmin>('/admin/wholesale'),
  saveWholesaleSettings: (data: { enabled: boolean; minOrderMinor: number | null }) => send('/admin/wholesale/settings', 'PUT', data),
  createTier: (data: { name: string; description: string; active: boolean }) => send<{ tier: Tier }>('/admin/wholesale/tiers', 'POST', data),
  saveTier: (id: string, data: { name: string; description: string; active: boolean; offers: Offer[] }) => send(`/admin/wholesale/tiers/${id}`, 'PUT', data),
  orders: (p: { q?: string; status?: string }) => get<{ orders: Order[] }>(`/admin/wholesale/orders${qs(p)}`),
  order: (id: string) => get<{ order: OrderDetail; movements: Movement[] }>(`/admin/wholesale/orders/${id}`),
  transitionOrder: (id: string, to: 'approved' | 'fulfilled' | 'rejected' | 'cancelled', note: string) =>
    send<{ order: Order }>(`/admin/wholesale/orders/${id}/transition`, 'POST', { to, note }),
  media: (p: { q?: string; kind?: string; page?: number }) => get<MediaPage>(`/admin/media${qs(p)}`),
  updateMedia: (id: string, data: { title?: string; altText?: string; folder?: string; visibility?: 'public' | 'private' }) =>
    send<{ asset: MediaAsset }>(`/admin/media/${id}`, 'PATCH', data),
  deleteMedia: (id: string) => request(`/admin/media/${id}`, 'DELETE'),
  posts: (p: { q?: string; status?: string }) => get<{ posts: PostSummary[] }>(`/admin/content${qs(p)}`),
  post: (id: string) => get<{ post: PostDetail; media: MediaAsset[] }>(`/admin/content/${id}`),
  savePost: (data: PostFields & { expectedUpdatedAt?: string }, id?: string) =>
    send<{ id: string; updatedAt: string }>(id ? `/admin/content/${id}` : '/admin/content', id ? 'PUT' : 'POST', data),
  postStatus: (id: string, action: 'publish' | 'schedule' | 'unpublish' | 'archive', scheduledFor?: string) =>
    send<{ status: ContentStatus; publishedAt: string | null; updatedAt: string }>(`/admin/content/${id}/status`, 'POST', { action, scheduledFor }),
  deletePost: (id: string) => request(`/admin/content/${id}`, 'DELETE'),
  activity: (action?: string) => get<{ events: ActivityEvent[] }>(`/admin/activity${qs({ action })}`),
  distributorMe: () => get<DistributorMe>('/distributor/me'),
  wholesaleCatalogue: () => get<WholesaleCatalogue>('/distributor/wholesale/catalogue'),
  cart: () => get<Quote>('/distributor/wholesale/cart'),
  setCart: (variantId: string, packs: number) => send<Quote>(`/distributor/wholesale/cart/${variantId}`, 'PUT', { packs }),
  submitOrder: (note: string, key: string) => send<{ order: Order; replayed?: boolean }>('/distributor/wholesale/orders', 'POST', { note }, key),
  myOrders: () => get<{ orders: Order[] }>('/distributor/wholesale/orders'),
  myOrder: (id: string) => get<{ order: OrderDetail }>(`/distributor/wholesale/orders/${id}`),
  cancelMyOrder: (id: string) => send<{ order: Order }>(`/distributor/wholesale/orders/${id}/cancel`, 'POST', {}),
  publicPosts: () => get<{ posts: PublicPostSummary[] }>('/content/posts'),
  publicPost: (slug: string) => get<{ post: PublicPost; media: PublicMedia[] }>(`/content/posts/${encodeURIComponent(slug)}`),
};

// ---------- Retail, customers, engagement and finance ----------
export type RetailStatus = 'pending_payment' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentState = 'awaiting' | 'paid' | 'failed' | 'refunded';
export const retailStatusLabel: Record<RetailStatus, string> = {
  pending_payment: 'Awaiting payment', paid: 'Paid', processing: 'Being prepared', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled',
};
export const paymentMethodLabel: Record<string, string> = { bank_transfer: 'Bank transfer', pay_on_delivery: 'Pay on delivery', whatsapp: 'WhatsApp' };
export interface ShopVariant { id: string; sku: string; name: string; retailPriceMinor: number | null; availability: StockState; available: number }
export interface ShopProduct { id: string; name: string; slug: string; description: string; category: string; images: ProductImage[]; variants: ShopVariant[] }
export interface ShopSettings { enabled: boolean; currency: string; paymentMethods: { id: string; label: string }[]; flatShippingMinor: number | null; freeShippingFromMinor: number | null; checkoutMode?: string; whatsappNumber?: string; whatsappTemplate?: string }
export interface Address {
  id: string; label: string; recipient: string; phone: string; line1: string; line2: string; city: string; state: string; postalCode: string; country: string; isDefault: boolean;
}
export type AddressInput = Omit<Address, 'id' | 'country'>;
export interface RetailLine {
  variantId: string; sku: string; productName: string; productSlug: string; variantName: string; quantity: number; unitPriceMinor: number;
  lineTotalMinor: number; available: number; issues: string[]; image: string | null;
}
export interface RetailQuote {
  currency: string; lines: RetailLine[]; totalItems: number; subtotalMinor: number; shippingMinor: number; totalMinor: number;
  freeShippingFromMinor: number | null; paymentMethods: { id: string; label: string }[]; issues: string[]; canCheckout: boolean;
  delivery?: { zone: { name: string; etaText: string } | null; zonesConfigured: boolean; state: string | null };
}
export interface RetailOrder {
  id: string; reference: string; status: RetailStatus; paymentMethod: string; paymentStatus: PaymentState; currency: string; totalItems: number;
  subtotalMinor: number; shippingMinor: number; totalMinor: number; shippingAddress: Omit<Address, 'id' | 'isDefault'>; note: string; staffNote: string;
  trackingNumber: string; createdAt: string; updatedAt: string;
  customer?: { displayName: string; phone?: string; user: { email: string } };
}
export interface RetailOrderLine { id: string; variantId: string; sku: string; productName: string; variantName: string; quantity: number; unitPriceMinor: number; lineTotalMinor: number }
export interface PaymentRecord {
  id: string; orderType?: string; orderRef?: string; method: string; providerRef?: string | null; amountMinor: number; currency: string; status: PaymentState; note?: string; createdAt: string;
}
export interface CustomerOverview {
  email: string; displayName: string; phone: string; currency: string; orders: Partial<Record<RetailStatus, { count: number; valueMinor: number }>>;
  recentOrders: RetailOrder[]; unreadNotifications: number; openTickets: number; addresses: number; cartItems: number;
}
export interface AppNotification { id: string; kind: string; title: string; body: string; link: string; readAt: string | null; createdAt: string }
export type TicketStatus = 'open' | 'answered' | 'closed';
export interface Ticket {
  id: string; reference: string; subject: string; orderRef: string; status: TicketStatus; portal: string; createdAt: string; updatedAt: string;
  user?: { email: string; name: string }; _count?: { messages: number };
}
export interface TicketDetail extends Ticket { messages: { id: string; fromStaff: boolean; body: string; createdAt: string }[] }
export interface RetailSettings {
  enabled: boolean; currency: string; flatShippingMinor: number | null; freeShippingFromMinor: number | null; bankTransferEnabled: boolean;
  bankTransferDetails: string; payOnDeliveryEnabled: boolean;
  checkoutMode: string; whatsappNumber: string; whatsappEnabled: boolean; whatsappTemplate: string; whatsappConfirmedAt: string | null;
  version: number; updatedAt: string;
}
export interface PaymentProof { id: string; bankName: string; note: string; verifiedAt: string; hasReceipt: boolean; receiptDataUrl: string | null }
export interface CustomerSummary { id: string; email: string; displayName: string; phone: string; active: boolean; joinedAt: string; orderCount: number; orderValueMinor: number; lastOrderAt: string | null }
export interface CustomerDetail { id: string; email: string; displayName: string; phone: string; active: boolean; joinedAt: string; addresses: Address[]; orders: RetailOrder[]; tickets: Ticket[] }
export type LedgerType = 'cashback' | 'referral' | 'adjustment' | 'payout';
export type LedgerStatus = 'pending' | 'available' | 'paid' | 'reversed';
export interface LedgerEntry {
  id: string; type: LedgerType; status: LedgerStatus; amountMinor: number; currency: string; orderRef: string; description: string; createdAt: string; businessName?: string; distributorId?: string;
}
export interface Earnings {
  currency: string; rates: { cashbackBasisPoints: number | null; referralBasisPoints: number | null }; totals: Record<LedgerStatus, number>;
  paidOut: number; availableBalanceMinor: number; scheduledPayoutMinor: number; fulfilledPurchasesMinor: number; estimatedCashbackMinor: number | null; entries: LedgerEntry[];
}
export interface ReferralTreeNode {
  id: string; businessName: string; status: string; joinedAt: string; state: string; children: ReferralTreeNode[];
}
export interface Referrals {
  referralCode: string | null; referralBasisPoints: number | null; pendingApplications: number;
  referrals: { id: string; businessName: string; status: string; joinedAt: string }[];
  tree: ReferralTreeNode[];
  earned: Partial<Record<LedgerStatus, number>>;
}
export interface DistributorApplicationStatus {
  id: string; reference: string; status: string; reviewNote: string; businessName: string;
  createdAt: string; updatedAt: string; identityStatus: string; businessStatus: string; authorityStatus: string; category: string;
}
export interface TerritoryRow { state: string; orderCount: number; valueMinor: number; units: number; distributorCount: number }

export interface GeoRow { key: string; label: string; group: string; distributorCount: number; activeCount: number; orderCount: number; valueMinor: number; units: number; dormantCount: number; neverOrderedCount: number }
export interface IntelligenceOverview {
  currency: string;
  summary: {
    totalDistributors: number; activeDistributors: number; dormant60: number; neverOrdered: number;
    nigeria: number; diaspora: number; unassigned: number;
    totalOrders: number; totalOrderValue: number; avgOrderValue: number; totalUnits: number;
    coveredTerritoryCount: number; uncoveredZoneCount: number; uncoveredStateCount: number;
  };
  zones: GeoRow[];
  states: GeoRow[];
  countries: GeoRow[];
  uncoveredZones: string[];
  uncoveredStates: string[];
}
export interface ProductLocationRow { productName: string; variantName: string; sku: string; units: number; orderCount: number; valueMinor: number; sharePercent: number }
export interface LeaderboardRow {
  userId: string; businessName: string; status: string;
  location: { state: string; city: string; country: string; zone: string | null; canonicalState: string | null };
  email: string; phone: string; tierName: string | null;
  totalValue: number; totalUnits: number; orderCount: number; avgOrder: number;
  lastOrderDate: string | null; joinedAt: string; currency: string;
}
export interface CheckIn {
  id: string; distributorId: string; staffId: string; staffName: string; staffEmail: string;
  checkInType: string; outcome: string; notes: string; followUpDate: string | null;
  createdAt: string; updatedAt: string;
}
export interface DistributorProfile { businessName: string; contactName: string; email: string; phone: string; city: string; state: string; createdAt: string; referralCode: string | null; tier: string | null }
export interface Finance {
  currency: string; rates: { cashbackBasisPoints: number | null; referralBasisPoints: number | null }; entries: LedgerEntry[]; payments: PaymentRecord[];
  retail: Partial<Record<PaymentState, { count: number; valueMinor: number }>>; wholesale: Partial<Record<OrderStatus, { count: number; valueMinor: number }>>;
  ledger: { type: LedgerType; status: LedgerStatus; amountMinor: number }[];
}
export type Portal = 'customer' | 'distributor';

export type ContactStatus = 'new' | 'read' | 'archived';
export interface ContactEntry {
  id: string; name: string; email: string; subject: string; message: string;
  status: ContactStatus; ipAddress: string; userAgent: string; createdAt: string;
}
export interface AdminCustomer {
  userId: string; email: string; name: string; displayName: string; phone: string;
  active: boolean; orderCount: number; createdAt: string; lastActiveAt: string | null;
}
export interface AdminDistributor {
  userId: string; email: string; name: string; businessName: string;
  status: 'active' | 'suspended'; tier: string | null; referralCode: string | null;
  phone: string; city: string; state: string; orderCount: number; createdAt: string;
}
export interface ImpersonationResult {
  token: string; expiresAt: string; targetName: string; targetEmail: string; portalUrl: string | null;
}

export const platformApi = {
  businessProfile: () => get<{ profile: BusinessProfile }>('/admin/settings/business-profile'),
  saveBusinessProfile: (data: BusinessProfileInput) => send<{ profile: BusinessProfile }>('/admin/settings/business-profile', 'PUT', data),
  settingSections: () => get<SettingsBundle>('/admin/settings/sections'),
  saveSettingSection: <K extends keyof SettingSections>(key: K, value: SettingSections[K], version: number) =>
    send<{ section: { value: SettingSections[K]; version: number; updatedAt: string } }>(`/admin/settings/sections/${key}`, 'PUT', { value, version }),
  staff: () => get<{ currentUserId: string; staff: StaffMember[] }>('/admin/staff'),
  inviteStaff: (data: { email: string; name: string; role: StaffRoleId }) => send<{ id: string; invitation: { token: string; expiresAt: string } | null }>('/admin/staff', 'POST', data),
  updateStaff: (id: string, data: { role?: StaffRoleId; status?: 'active' | 'suspended' }) => send<{ ok: true }>(`/admin/staff/${encodeURIComponent(id)}`, 'PATCH', data),
  reissueStaffInvitation: (id: string) => send<{ invitation: { token: string; expiresAt: string } }>(`/admin/staff/${encodeURIComponent(id)}/invitation`, 'POST', {}),
  activateStaff: (token: string, password: string) => send<void>('/staff/activate', 'POST', { token, password }),
  registerCustomer: (data: { name: string; email: string; password: string; consent: true }) => send('/customer/register', 'POST', data),
  shopSettings: () => get<ShopSettings>('/shop/settings'),
  shopProducts: () => get<{ products: ShopProduct[] }>('/catalogue/products'),
  shopProduct: (slug: string) => get<{ product: ShopProduct }>(`/shop/products/${encodeURIComponent(slug)}`),
  customerOverview: () => get<CustomerOverview>('/customer/overview'),
  saveCustomerAccount: (data: { displayName: string; phone: string }) => send<{ email: string; displayName: string; phone: string }>('/customer/account', 'PUT', data),
  addresses: () => get<{ addresses: Address[] }>('/customer/addresses'),
  saveAddress: (data: AddressInput, id?: string) => send<{ address: Address }>(id ? `/customer/addresses/${id}` : '/customer/addresses', id ? 'PUT' : 'POST', data),
  deleteAddress: (id: string) => request(`/customer/addresses/${id}`, 'DELETE'),
  retailCart: (addressId?: string) => get<RetailQuote>(`/customer/cart${addressId ? `?addressId=${encodeURIComponent(addressId)}` : ''}`),
  setRetailCart: (variantId: string, quantity: number) => send<RetailQuote>(`/customer/cart/${variantId}`, 'PUT', { quantity }),
  checkout: (data: { addressId: string; paymentMethod: string; note: string }, key: string) =>
    send<{ order: RetailOrder; replayed?: boolean }>('/customer/orders', 'POST', data, key),
  customerOrders: () => get<{ orders: RetailOrder[] }>('/customer/orders'),
  customerOrder: (id: string) => get<{ order: RetailOrder & { lines: RetailOrderLine[] }; payments: PaymentRecord[]; bankTransferDetails: string }>(`/customer/orders/${id}`),
  cancelCustomerOrder: (id: string) => send<{ order: RetailOrder }>(`/customer/orders/${id}/cancel`, 'POST', {}),
  notifications: () => get<{ notifications: AppNotification[]; unread: number }>('/notifications'),
  readNotification: (id: string) => send(`/notifications/${id}/read`, 'POST', {}),
  readAllNotifications: () => send('/notifications/read-all', 'POST', {}),
  tickets: (portal: Portal) => get<{ tickets: Ticket[] }>(`/support/tickets${qs({ portal })}`),
  ticket: (id: string) => get<{ ticket: TicketDetail }>(`/support/tickets/${id}`),
  openTicket: (data: { portal: Portal; subject: string; orderRef: string; body: string }) => send<{ ticket: Ticket }>('/support/tickets', 'POST', data),
  replyTicket: (id: string, body: string) => send(`/support/tickets/${id}/messages`, 'POST', { body }),
  distributorProfile: () => get<{ profile: DistributorProfile }>('/distributor/profile'),
  saveDistributorProfile: (data: { contactName: string; phone: string; city: string; state: string }) => send('/distributor/profile', 'PUT', data),
  referrals: () => get<Referrals>('/distributor/referrals'),
  createReferralCode: () => send<{ referralCode: string }>('/distributor/referrals/code', 'POST', {}),
  distributorApplicationStatus: () => get<{ application: DistributorApplicationStatus | null }>('/distributor/application-status'),
  earnings: () => get<Earnings>('/distributor/earnings'),
  // Staff
  retailSettings: () => get<{ settings: RetailSettings }>('/admin/retail/settings'),
  saveRetailSettings: (data: Omit<RetailSettings, 'currency' | 'version' | 'updatedAt' | 'whatsappConfirmedAt'>) => send<{ settings: RetailSettings }>('/admin/retail/settings', 'PUT', data),
  retailOrders: (p: { q?: string; status?: string }) => get<{ orders: RetailOrder[] }>(`/admin/retail/orders${qs(p)}`),
  retailOrder: (id: string) => get<{ order: RetailOrder & { lines: RetailOrderLine[] }; movements: Movement[]; payments: PaymentRecord[]; next: RetailStatus[]; proof: PaymentProof | null }>(`/admin/retail/orders/${id}`),
  transitionRetailOrder: (id: string, data: { to: 'processing' | 'shipped' | 'delivered' | 'cancelled'; note: string; trackingNumber?: string }) =>
    send<{ order: RetailOrder }>(`/admin/retail/orders/${id}/transition`, 'POST', data),
  recordRetailPayment: (id: string, data: { status: 'paid' | 'refunded'; providerRef: string; note: string }) =>
    send<{ order: RetailOrder }>(`/admin/retail/orders/${id}/payment`, 'POST', data),
  verifyWhatsAppPayment: (id: string, data: { bankName: string; note?: string; receiptMime?: string; receiptData?: string }) =>
    send<{ order: RetailOrder }>(`/admin/retail/orders/${id}/whatsapp-payment`, 'POST', data),
  customers: (q?: string) => get<{ customers: CustomerSummary[] }>(`/admin/customers${qs({ q })}`),
  customer: (id: string) => get<{ customer: CustomerDetail }>(`/admin/customers/${id}`),
  setCustomerActive: (id: string, active: boolean) => send(`/admin/customers/${id}`, 'PATCH', { active }),
  supportQueue: (status?: string) => get<{ tickets: Ticket[] }>(`/admin/support${qs({ status })}`),
  supportTicket: (id: string) => get<{ ticket: TicketDetail }>(`/admin/support/${id}`),
  answerTicket: (id: string, body: string, close: boolean) => send(`/admin/support/${id}/messages`, 'POST', { body, close }),
  setTicketStatus: (id: string, status: 'open' | 'closed') => send(`/admin/support/${id}/status`, 'POST', { status }),
  finance: () => get<Finance>('/admin/finance'),
  saveRates: (data: { cashbackBasisPoints: number | null; referralBasisPoints: number | null }) => send('/admin/finance/rates', 'PUT', data),
  addLedgerEntry: (data: { distributorId: string; type: 'adjustment' | 'payout'; amountMinor: number; description: string }) => send('/admin/finance/ledger', 'POST', data),
  setLedgerStatus: (id: string, status: 'available' | 'paid' | 'reversed') => send(`/admin/finance/ledger/${id}/status`, 'POST', { status }),
  // Enquiries (contact form inbox)
  enquiries: (status?: ContactStatus) => get<{ entries: ContactEntry[] }>(`/admin/enquiries${status ? `?status=${status}` : ''}`),
  updateEnquiry: (id: string, status: ContactStatus) => send<{ entry: ContactEntry }>(`/admin/enquiries/${id}`, 'PATCH', { status }),
  // User management
  adminCustomers: (q?: string) => get<{ customers: AdminCustomer[] }>(`/admin/users/customers${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  adminCustomer: (userId: string) => get<{ customer: AdminCustomer & { orders: RetailOrder[]; addresses: Address[] } }>(`/admin/users/customers/${userId}`),
  updateAdminCustomer: (userId: string, data: { displayName?: string; phone?: string; active?: boolean; email?: string }) =>
    send(`/admin/users/customers/${userId}`, 'PATCH', data),
  adminDistributors: (q?: string) => get<{ distributors: AdminDistributor[] }>(`/admin/users/distributors${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  updateAdminDistributor: (userId: string, data: { businessName?: string; phone?: string; status?: 'active' | 'suspended'; email?: string; city?: string; state?: string }) =>
    send(`/admin/users/distributors/${userId}`, 'PATCH', data),
  generatePasswordReset: (userId: string) => send<{ resetUrl: string; expiresAt: string; email: string }>(`/admin/users/${userId}/password-reset`, 'POST', {}),
  generateImpersonation: (userId: string) => send<ImpersonationResult>(`/admin/users/${userId}/impersonate`, 'POST', {}),
  endImpersonation: (token: string) => send<{ ended: boolean }>('/admin/impersonation/end', 'POST', { token }),
  validateImpersonation: (token: string) => get<{ valid: boolean; adminName: string; targetName: string; targetEmail: string; expiresAt: string }>(`/impersonate/validate?token=${encodeURIComponent(token)}`),
};

// Public contact form submission (no auth required)
export const submitContact = (data: { name: string; email: string; subject: string; message: string; trap: string }) =>
  request('/contact', 'POST', data) as Promise<{ message: string }>;

// Password reset (no auth required)
export const consumePasswordReset = (token: string, password: string) =>
  request('/auth-ext/reset-password', 'POST', { token, password }) as Promise<{ message: string }>;

export function errorText(failure: unknown, fallback = 'Something went wrong. Try again.') {
  if (failure instanceof FoundationApiError) return [failure.message, failure.correlationId && `Reference ${failure.correlationId}`].filter(Boolean).join(' · ');
  return fallback;
}
export const isStatus = (failure: unknown, status: number) => failure instanceof FoundationApiError && failure.status === status;

export function formatMoney(minor: number | null | undefined, currency = 'NGN') {
  if (minor === null || minor === undefined) return '—';
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency, maximumFractionDigits: 2 }).format(minor / 100);
}
export const toMinor = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const number = Number(trimmed.replace(/,/g, ''));
  return Number.isFinite(number) && number >= 0 ? Math.round(number * 100) : Number.NaN;
};
export const fromMinor = (minor: number | null | undefined) => (minor === null || minor === undefined ? '' : (minor / 100).toFixed(2));
export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit += 1; }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`;
}
export const formatDate = (value: string | null | undefined, withTime = false) => value
  ? new Date(value).toLocaleString('en-GB', withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }) : '—';
