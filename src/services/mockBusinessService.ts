import { calculateCartSummary } from '../utils/commerce';
import {
  ICashbackService,
  ICatalogService,
  CreateProductDraftInput,
  IGovernanceService,
  IOnboardingService,
  IOrderService,
  PlaceOrderInput,
  PreviewProductVariantFields,
  ProductDraftFields,
  SubmitApplicationInput,
} from './contracts';
import {
  resetPersistedBusinessState,
  resolveBrowserStorage,
  savePersistedBusinessState,
  StorageLike,
} from './storage';
import {
  ApplicationStatus,
  AuditLogEntry,
  CashbackStatus,
  CmsPageItem,
  CustomerAddress,
  CustomerProfile,
  DemoSession,
  DistributorAccountStatus,
  DistributorApplication,
  KycDocumentRecord,
  KycStatus,
  Order,
  OrderStatus,
  PaymentStatus,
  PersistedBusinessState,
  PreviewInventoryMovement,
  Product,
  StaffUser,
  SupportTicket,
} from '../types';

function nowTimestamp(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function appendAudit(
  logs: AuditLogEntry[],
  actor: string,
  action: string,
  target: string,
  category: AuditLogEntry['category'],
  outcome: AuditLogEntry['outcome'] = 'Recorded'
): AuditLogEntry[] {
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: nowTimestamp(),
    actor,
    action,
    target,
    category,
    outcome,
  };
  return [entry, ...logs];
}

export class LocalStorageMockAdapter
  implements
    ICatalogService,
    IOrderService,
    IOnboardingService,
    ICashbackService,
    IGovernanceService
{
  private readonly storage: StorageLike;
  private readonly delayMs: number;
  private simulateErrorNext = false;

  constructor(storage: StorageLike = resolveBrowserStorage(), delayMs = 150) {
    this.storage = storage;
    this.delayMs = delayMs;
  }

  setSimulateNextError(flag: boolean): void {
    this.simulateErrorNext = flag;
  }

  private async runStep(): Promise<void> {
    if (this.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    }
    if (this.simulateErrorNext) {
      this.simulateErrorNext = false;
      throw new Error(
        'Simulated service communication error triggered via Developer Demo Controls. Retry to proceed.'
      );
    }
  }

  private commit(next: PersistedBusinessState): PersistedBusinessState {
    return savePersistedBusinessState(next, this.storage);
  }

  async createProductDraft(
    state: PersistedBusinessState,
    input: CreateProductDraftInput,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const name = input.name.trim();
    const slug = input.slug.trim();
    if (!name || !slug) throw new Error('A product name is required to create a draft.');
    if (state.products.some((product) => product.id === input.id || product.slug === slug)) {
      throw new Error('A preview product with this identity already exists.');
    }

    const product: Product = {
      id: input.id,
      slug,
      name,
      category: input.category,
      hairNeeds: [],
      shortSummary: input.shortSummary.trim(),
      description: input.description.trim(),
      ingredientsNote: input.ingredientsNote.trim(),
      usageSteps: input.usageSteps.map((step) => step.trim()).filter(Boolean),
      image: '',
      gallery: [],
      variants: [],
      published: false,
      featured: false,
      isIllustrativeAsset: false,
      previewDraft: true,
    };
    const auditLogs = appendAudit(
      state.auditLogs,
      actor,
      'Created local preview product draft',
      product.name,
      'Catalogue'
    );
    return this.commit({ ...state, products: [...state.products, product], auditLogs });
  }

  async saveProductDraft(
    state: PersistedBusinessState,
    productId: string,
    fields: ProductDraftFields,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const target = state.products.find((product) => product.id === productId);
    if (!target) throw new Error('Product record not found.');
    const name = fields.name.trim();
    if (!name || !fields.shortSummary.trim() || !fields.description.trim()) {
      throw new Error('Product name, summary, and description are required.');
    }
    const products = state.products.map((product) =>
      product.id === productId
        ? {
            ...product,
            ...fields,
            name,
            shortSummary: fields.shortSummary.trim(),
            description: fields.description.trim(),
            ingredientsNote: fields.ingredientsNote.trim(),
            usageSteps: fields.usageSteps.map((step) => step.trim()).filter(Boolean),
          }
        : product
    );
    const auditLogs = appendAudit(
      state.auditLogs,
      actor,
      'Saved product content in local preview',
      target.name,
      'Catalogue'
    );
    return this.commit({ ...state, products, auditLogs });
  }

  async addProductVariant(
    state: PersistedBusinessState,
    productId: string,
    variantId: string,
    fields: PreviewProductVariantFields,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const target = state.products.find((product) => product.id === productId);
    if (!target) throw new Error('Product record not found.');
    const sku = fields.sku.trim();
    if (!sku || !fields.label.trim() || !fields.sizeText.trim()) {
      throw new Error('SKU, variant label, and size are required.');
    }
    if (state.products.some((product) => product.variants.some(
      (variant) => variant.sku.toLocaleLowerCase() === sku.toLocaleLowerCase()
    ))) {
      throw new Error('SKU must be unique across the preview catalogue.');
    }
    if (!Number.isSafeInteger(fields.illustrativePriceNgn) || fields.illustrativePriceNgn < 500) {
      throw new Error('Use the existing demo price floor of ₦500 or greater.');
    }

    const products = state.products.map((product) =>
      product.id === productId
        ? {
            ...product,
            variants: [
              ...product.variants,
              {
                id: variantId,
                sku,
                label: fields.label.trim(),
                sizeText: fields.sizeText.trim(),
                illustrativePriceNgn: fields.illustrativePriceNgn,
                stockQty: 0,
                inStock: false,
              },
            ],
          }
        : product
    );
    const auditLogs = appendAudit(
      state.auditLogs,
      actor,
      'Added SKU to local preview product',
      `${target.name} (${sku})`,
      'Catalogue'
    );
    return this.commit({ ...state, products, auditLogs });
  }

  async updateProductVariantDetails(
    state: PersistedBusinessState,
    productId: string,
    variantId: string,
    fields: PreviewProductVariantFields,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const target = state.products.find((product) => product.id === productId);
    const currentVariant = target?.variants.find((variant) => variant.id === variantId);
    if (!target || !currentVariant) throw new Error('Product variant not found.');
    const sku = fields.sku.trim();
    if (!sku || !fields.label.trim() || !fields.sizeText.trim()) {
      throw new Error('SKU, variant label, and size are required.');
    }
    if (
      sku.toLocaleLowerCase() !== currentVariant.sku.toLocaleLowerCase() &&
      state.products.some((product) => product.variants.some(
        (variant) => variant.id !== variantId && variant.sku.toLocaleLowerCase() === sku.toLocaleLowerCase()
      ))
    ) {
      throw new Error('SKU must be unique across the preview catalogue.');
    }
    if (!Number.isSafeInteger(fields.illustrativePriceNgn) || fields.illustrativePriceNgn < 500) {
      throw new Error('Use the existing demo price floor of ₦500 or greater.');
    }

    const products = state.products.map((product) =>
      product.id === productId
        ? {
            ...product,
            variants: product.variants.map((variant) =>
              variant.id === variantId
                ? {
                    ...variant,
                    sku,
                    label: fields.label.trim(),
                    sizeText: fields.sizeText.trim(),
                    illustrativePriceNgn: fields.illustrativePriceNgn,
                  }
                : variant
            ),
          }
        : product
    );
    const auditLogs = appendAudit(
      state.auditLogs,
      actor,
      'Updated SKU details in local preview',
      `${target.name} (${currentVariant.sku})`,
      'Catalogue'
    );
    return this.commit({ ...state, products, auditLogs });
  }

  async recordPreviewStockAdjustment(
    state: PersistedBusinessState,
    productId: string,
    variantId: string,
    delta: number,
    reason: string,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const product = state.products.find((item) => item.id === productId);
    const variant = product?.variants.find((item) => item.id === variantId);
    if (!product || !variant) throw new Error('Product variant not found.');
    if (!Number.isSafeInteger(delta) || delta === 0) {
      throw new Error('Enter a non-zero whole-number preview adjustment.');
    }
    if (!reason.trim()) throw new Error('Add a reason for this preview adjustment.');
    const quantityAfter = variant.stockQty + delta;
    if (quantityAfter < 0) throw new Error('The adjustment cannot result in a negative recorded quantity.');

    const movement: PreviewInventoryMovement = {
      id: `preview-move-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      reference: `PREVIEW-${Date.now()}`,
      productId,
      variantId,
      sku: variant.sku,
      delta,
      quantityBefore: variant.stockQty,
      quantityAfter,
      reason: reason.trim(),
      actor,
      timestamp: new Date().toISOString(),
      previewOnly: true,
    };
    const products = state.products.map((item) =>
      item.id === productId
        ? {
            ...item,
            variants: item.variants.map((candidate) =>
              candidate.id === variantId
                ? { ...candidate, stockQty: quantityAfter, inStock: quantityAfter > 0 }
                : candidate
            ),
          }
        : item
    );
    const auditLogs = appendAudit(
      state.auditLogs,
      actor,
      'Recorded preview-only quantity adjustment',
      `${product.name} (${variant.sku})`,
      'Catalogue'
    );
    return this.commit({
      ...state,
      products,
      previewInventoryMovements: [movement, ...(state.previewInventoryMovements ?? [])],
      auditLogs,
    });
  }

  async toggleProductPublished(
    state: PersistedBusinessState,
    productId: string,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const target = state.products.find((p) => p.id === productId);
    if (!target) throw new Error('Product record not found.');

    const nextProducts = state.products.map((p) =>
      p.id === productId ? { ...p, published: !p.published } : p
    );
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      target.published ? 'Unpublished storefront product' : 'Published storefront product',
      target.name,
      'Catalogue'
    );
    return this.commit({ ...state, products: nextProducts, auditLogs: nextLogs });
  }

  async toggleProductStock(
    state: PersistedBusinessState,
    productId: string,
    variantId: string,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const target = state.products.find((p) => p.id === productId);
    if (!target) throw new Error('Product record not found.');

    const nextProducts = state.products.map((p) =>
      p.id === productId
        ? {
            ...p,
            variants: p.variants.map((v) =>
              v.id === variantId
                ? { ...v, inStock: !v.inStock, stockQty: !v.inStock ? Math.max(10, v.stockQty) : 0 }
                : v
            ),
          }
        : p
    );
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      'Updated SKU variant stock availability',
      `${target.name} (${variantId})`,
      'Catalogue'
    );
    return this.commit({ ...state, products: nextProducts, auditLogs: nextLogs });
  }

  async updateProductVariant(
    state: PersistedBusinessState,
    productId: string,
    variantId: string,
    newPrice: number,
    stockQty: number,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    if (!Number.isFinite(newPrice) || newPrice < 500) {
      throw new Error('Illustrative price must be at least ₦500.');
    }
    const cleanPrice = Math.round(newPrice);
    const cleanStock = Math.max(0, Math.floor(Number.isFinite(stockQty) ? stockQty : 0));
    const target = state.products.find((p) => p.id === productId);
    const currentVariant = target?.variants.find((variant) => variant.id === variantId);
    if (!target || !currentVariant) throw new Error('Product variant not found.');
    const nextProducts = state.products.map((p) =>
      p.id === productId
        ? {
            ...p,
            variants: p.variants.map((v) =>
              v.id === variantId
                ? {
                    ...v,
                    illustrativePriceNgn: cleanPrice,
                    stockQty: cleanStock,
                    inStock: cleanStock > 0,
                  }
                : v
            ),
          }
        : p
    );
    const changes = [
      cleanPrice !== currentVariant.illustrativePriceNgn ? 'illustrative price' : '',
      cleanStock !== currentVariant.stockQty ? 'recorded quantity' : '',
    ].filter(Boolean);
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      changes.length
        ? `Updated ${changes.join(' and ')} for SKU ${currentVariant.sku}`
        : `Saved unchanged SKU ${currentVariant.sku}`,
      `${target.name} (${variantId})`,
      'Catalogue'
    );
    return this.commit({ ...state, products: nextProducts, auditLogs: nextLogs });
  }

  async placeOrder(
    state: PersistedBusinessState,
    input: PlaceOrderInput,
    session: DemoSession
  ): Promise<{ nextState: PersistedBusinessState; order: Order }> {
    await this.runStep();
    const summary = calculateCartSummary(state.cart, state.products, input.deliveryMethod);
    if (summary.lines.length === 0) {
      throw new Error('Shopping bag is empty.');
    }

    const seq = 1050 + state.orders.length;
    const isDistChannel =
      input.channel === 'distributor_own_purchase' && Boolean(session.activeDistributorId);
    const reference = `${isDistChannel ? 'NF-DST' : 'NF-ORD'}-2026-${seq}`;
    const paymentStatus: PaymentStatus =
      input.paymentOutcome === 'success'
        ? 'Paid (Simulated)'
        : input.paymentOutcome === 'pending'
          ? 'Pending'
          : 'Failed';
    const orderStatus: OrderStatus =
      input.paymentOutcome === 'success'
        ? 'Processing'
        : input.paymentOutcome === 'pending'
          ? 'Pending Verification'
          : 'Cancelled';

    const customerId = isDistChannel
      ? session.activeDistributorId ?? 'dist-001'
      : session.isAuthenticated
        ? state.profile.id
        : `guest-${input.email.trim().toLowerCase()}`;

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      reference,
      customerId,
      customerName: input.fullName.trim(),
      customerEmail: input.email.trim(),
      customerPhone: input.phone.trim(),
      channel: isDistChannel ? 'distributor_own_purchase' : 'retail_customer',
      createdAt: new Date().toISOString(),
      status: orderStatus,
      paymentStatus,
      deliveryMethod: input.deliveryMethod,
      shippingAddressText:
        input.deliveryMethod === 'Lagos Hub Pickup (Illustrative)'
          ? 'Lagos Pickup Desk [Address TBC]'
          : `${input.street.trim()}, ${input.city.trim()}, ${input.state}`,
      items: summary.lines.map((l) => ({
        productId: l.product.id,
        productName: l.product.name,
        variantLabel: l.variant.label,
        sku: l.variant.sku,
        unitPriceNgn: l.variant.illustrativePriceNgn,
        quantity: l.quantity,
        image: l.product.image,
      })),
      subtotalNgn: summary.subtotalNgn,
      discountNgn: 0,
      deliveryFeeNgn: summary.deliveryFeeNgn,
      totalNgn: summary.totalNgn,
      paymentMethodLabel:
        input.paymentOutcome === 'success'
          ? 'Verified Simulated Gateway'
          : input.paymentOutcome === 'pending'
            ? 'Pending Transfer Verification'
            : 'Declined Simulation',
    };

    const nextOrders = [newOrder, ...state.orders];
    const nextCart = input.paymentOutcome === 'failed' ? state.cart : [];

    let nextLedger = state.cashbackLedger;
    if (isDistChannel && input.paymentOutcome !== 'failed') {
      const distId = session.activeDistributorId ?? 'dist-001';
      nextLedger = [
        {
          id: `cb-${Date.now()}`,
          orderReference: reference,
          distributorId: distId,
          distributorName: input.fullName.trim(),
          level: 1,
          policyVersion: 'v0.1-DRAFT (TBC)',
          illustrativeAmountNgn: Math.round(summary.subtotalNgn * 0.05),
          status: 'Estimated',
          recordedAt: new Date().toISOString().slice(0, 10),
          note: 'Illustrative 5% sample calculation pending formal Finance schedule (TBC).',
        },
        ...state.cashbackLedger,
      ];
    }

    const nextLogs = appendAudit(
      state.auditLogs,
      input.email.trim(),
      `Created order (${paymentStatus})`,
      reference,
      'Order',
      input.paymentOutcome === 'failed' ? 'Warning' : 'Recorded'
    );

    const nextState = this.commit({
      ...state,
      orders: nextOrders,
      cart: nextCart,
      cashbackLedger: nextLedger,
      auditLogs: nextLogs,
    });

    return { nextState, order: newOrder };
  }

  async transitionOrderStatus(
    state: PersistedBusinessState,
    orderId: string,
    status: OrderStatus,
    reason: string,
    actor: string,
    markPaid = false
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const target = state.orders.find((o) => o.id === orderId);
    if (!target) throw new Error('Order not found.');

    const cleanReason = reason.trim();
    if ((status === 'Cancelled' || status === 'Refunded') && cleanReason.length < 4) {
      throw new Error('A clear audit reason is required before cancelling or refunding an order.');
    }

    const nextOrders = state.orders.map((o) =>
      o.id === orderId
        ? {
            ...o,
            status,
            paymentStatus:
              status === 'Refunded'
                ? 'Refunded'
                : markPaid
                  ? 'Paid (Simulated)'
                  : o.paymentStatus,
            notes: cleanReason || o.notes,
          }
        : o
    );

    let nextLedger = state.cashbackLedger;
    if (status === 'Refunded' || status === 'Cancelled') {
      nextLedger = state.cashbackLedger.map((entry) =>
        entry.orderReference === target.reference
          ? {
              ...entry,
              status: 'Reversed',
              note: `Auto-reversed following order ${status.toLowerCase()}${cleanReason ? `: ${cleanReason}` : ''}.`,
            }
          : entry
      );
    }

    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      `Transitioned order to ${status}${cleanReason ? ` (${cleanReason})` : ''}`,
      target.reference,
      'Order'
    );

    return this.commit({
      ...state,
      orders: nextOrders,
      cashbackLedger: nextLedger,
      auditLogs: nextLogs,
    });
  }

  async submitApplication(
    state: PersistedBusinessState,
    input: SubmitApplicationInput
  ): Promise<{ nextState: PersistedBusinessState; application: DistributorApplication }> {
    await this.runStep();
    const trimmedSponsor = input.sponsorCodeUsed?.trim().toUpperCase();
    if (trimmedSponsor) {
      const validSponsor = state.distributors.some(
        (d) => d.sampleReferralCode.toUpperCase() === trimmedSponsor && d.status === 'Active'
      );
      if (!validSponsor) {
        throw new Error(
          `Sponsor code "${trimmedSponsor}" was not matched to an active distributor (try NF-DIST-001-SAMPLE or leave blank).`
        );
      }
    }

    const reference = `NF-APP-2026-${100 + state.applications.length}`;
    const newApp: DistributorApplication = {
      id: `app-${Date.now()}`,
      reference,
      applicantName: input.applicantName.trim(),
      businessName: input.businessName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      territoryState: input.territoryState,
      city: input.city.trim(),
      channelFocus: input.channelFocus.trim(),
      sponsorCodeUsed: trimmedSponsor || undefined,
      submittedAt: new Date().toISOString().slice(0, 10),
      status: 'Pending Review',
    };

    const nextLogs = appendAudit(
      state.auditLogs,
      input.email.trim(),
      'Submitted distributor onboarding application',
      reference,
      'Application'
    );

    const nextState = this.commit({
      ...state,
      applications: [newApp, ...state.applications],
      auditLogs: nextLogs,
    });

    return { nextState, application: newApp };
  }

  async resubmitApplicationCorrection(
    state: PersistedBusinessState,
    applicationId: string,
    distributorId: string,
    payload: { city: string; channelFocus: string; note?: string },
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const target = state.applications.find((a) => a.id === applicationId);
    if (!target || !distributorId || target.distributorAccountId !== distributorId) {
      throw new Error('Application not found.');
    }
    if (!payload.city.trim() || !payload.channelFocus.trim()) {
      throw new Error('City and distribution channel clarification are required before resubmitting.');
    }

    const cleanNote = payload.note?.trim();
    const nextApps = state.applications.map((a) =>
      a.id === applicationId
        ? {
            ...a,
            city: payload.city.trim(),
            channelFocus: payload.channelFocus.trim(),
            status: 'Pending Review' as const,
            reviewerNote: cleanNote
              ? `Applicant resubmitted corrections: ${cleanNote}`
              : 'Applicant submitted requested city/channel corrections (awaiting reviewer check).',
          }
        : a
    );
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      'Applicant resubmitted requested onboarding correction',
      target.reference,
      'Application'
    );
    return this.commit({ ...state, applications: nextApps, auditLogs: nextLogs });
  }

  async reviewApplication(
    state: PersistedBusinessState,
    applicationId: string,
    decision: Extract<ApplicationStatus, 'Approved' | 'Correction Requested' | 'Declined'>,
    note: string,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const target = state.applications.find((a) => a.id === applicationId);
    if (!target) throw new Error('Application not found.');
    const cleanNote = note.trim();
    if (decision !== 'Approved' && cleanNote.length < 4) {
      throw new Error('A reviewer note is mandatory when requesting corrections or declining an application.');
    }

    const nextApps = state.applications.map((a) =>
      a.id === applicationId
        ? { ...a, status: decision, reviewerNote: cleanNote || 'Baseline eligibility verified.' }
        : a
    );
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      `Application marked ${decision}`,
      target.reference,
      'Application'
    );
    return this.commit({ ...state, applications: nextApps, auditLogs: nextLogs });
  }

  async toggleDistributorStatus(
    state: PersistedBusinessState,
    distributorId: string,
    status: DistributorAccountStatus,
    reason: string,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const target = state.distributors.find((d) => d.id === distributorId);
    if (!target) throw new Error('Distributor account not found.');
    if (status === 'Suspended' && reason.trim().length < 4) {
      throw new Error('Suspension requires a documented reason for the audit log.');
    }

    const nextDist = state.distributors.map((d) =>
      d.id === distributorId ? { ...d, status } : d
    );
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      `Updated distributor account status to ${status}${reason.trim() ? `: ${reason.trim()}` : ''}`,
      target.distributorCode,
      'Access'
    );
    return this.commit({ ...state, distributors: nextDist, auditLogs: nextLogs });
  }

  async updateDistributorProfile(
    state: PersistedBusinessState,
    distributorId: string,
    patch: { businessName: string; territory: string; businessPhone?: string; channelNote?: string },
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    if (patch.businessName.trim().length < 2 || patch.territory.trim().length < 2) {
      throw new Error('Business name and operating territory are required.');
    }
    const target = state.distributors.find((d) => d.id === distributorId);
    if (!target) throw new Error('Distributor account not found.');

    const nextDist = state.distributors.map((d) =>
      d.id === distributorId
        ? {
            ...d,
            businessName: patch.businessName.trim(),
            territory: patch.territory.trim(),
            businessPhone: patch.businessPhone?.trim() || d.businessPhone,
            channelNote: patch.channelNote?.trim() || d.channelNote,
          }
        : d
    );
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      'Updated distributor business profile settings',
      target.distributorCode,
      'Access'
    );
    return this.commit({ ...state, distributors: nextDist, auditLogs: nextLogs });
  }

  async uploadKycDocument(
    state: PersistedBusinessState,
    distributorId: string,
    distributorName: string,
    docType: KycDocumentRecord['documentType'],
    rawFileName: string,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const trimmed = rawFileName.trim();
    if (!trimmed) throw new Error('Select a valid document file reference.');

    const ext = trimmed.includes('.') ? trimmed.split('.').pop() : 'pdf';
    const masked = `${docType.toLowerCase().replace(/[^a-z]/g, '_').slice(0, 10)}_****.${ext} (Protected Ref)`;
    const rec: KycDocumentRecord = {
      id: `kyc-${Date.now()}`,
      distributorId,
      distributorName,
      documentType: docType,
      fileNameMasked: masked,
      uploadedAt: new Date().toISOString().slice(0, 10),
      status: 'Pending Review',
    };

    const nextDist = state.distributors.map((d) =>
      d.id === distributorId ? { ...d, kycStatus: 'Pending Review' as const } : d
    );
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      `Submitted ${docType} reference for restricted KYC review`,
      masked,
      'KYC'
    );

    return this.commit({
      ...state,
      kycRecords: [rec, ...state.kycRecords],
      distributors: nextDist,
      auditLogs: nextLogs,
    });
  }

  async reviewKycRecord(
    state: PersistedBusinessState,
    kycId: string,
    status: Extract<KycStatus, 'Approved' | 'Correction Requested' | 'Rejected'>,
    note: string,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const target = state.kycRecords.find((k) => k.id === kycId);
    if (!target) throw new Error('KYC record not found.');
    const cleanNote = note.trim();
    if (status !== 'Approved' && cleanNote.length < 4) {
      throw new Error('Mandatory compliance note required for Correction Requested or Rejected KYC decisions.');
    }

    const nextKyc = state.kycRecords.map((k) =>
      k.id === kycId ? { ...k, status, reviewerNote: cleanNote || k.reviewerNote } : k
    );
    const nextDist = state.distributors.map((d) =>
      d.id === target.distributorId
        ? {
            ...d,
            kycStatus: status,
            status: status === 'Approved' ? ('Active' as const) : d.status,
          }
        : d
    );
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      `KYC decision: ${status}${cleanNote ? ` (${cleanNote})` : ''}`,
      target.fileNameMasked,
      'KYC'
    );

    return this.commit({
      ...state,
      kycRecords: nextKyc,
      distributors: nextDist,
      auditLogs: nextLogs,
    });
  }

  async transitionCashbackEntry(
    state: PersistedBusinessState,
    entryId: string,
    status: CashbackStatus,
    note: string,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const target = state.cashbackLedger.find((e) => e.id === entryId);
    if (!target) throw new Error('Cashback ledger entry not found.');
    const cleanNote = note.trim();
    if (status === 'Reversed' && cleanNote.length < 4) {
      throw new Error('Finance reversal requires a documented reason note.');
    }

    const nextLedger = state.cashbackLedger.map((e) =>
      e.id === entryId ? { ...e, status, note: cleanNote || e.note } : e
    );
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      `Cashback ledger status -> ${status}`,
      `${target.orderReference} (${entryId})`,
      'Cashback'
    );
    return this.commit({ ...state, cashbackLedger: nextLedger, auditLogs: nextLogs });
  }

  async updateCustomerProfile(
    state: PersistedBusinessState,
    patch: Partial<CustomerProfile>
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    if (patch.fullName !== undefined && patch.fullName.trim().length < 2) {
      throw new Error('Full name must contain at least 2 characters.');
    }
    return this.commit({
      ...state,
      profile: { ...state.profile, ...patch },
    });
  }

  async saveAddress(
    state: PersistedBusinessState,
    address: Omit<CustomerAddress, 'id'> & { id?: string }
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const cleared = address.isDefault
      ? state.addresses.map((a) => ({ ...a, isDefault: false }))
      : state.addresses;

    let nextAddresses: CustomerAddress[];
    if (address.id) {
      nextAddresses = cleared.map((a) =>
        a.id === address.id ? { ...address, id: address.id } : a
      );
    } else {
      const created: CustomerAddress = { ...address, id: `addr-${Date.now()}` };
      nextAddresses = [created, ...cleared];
    }
    return this.commit({ ...state, addresses: nextAddresses });
  }

  async setDefaultAddress(
    state: PersistedBusinessState,
    addressId: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    return this.commit({
      ...state,
      addresses: state.addresses.map((a) => ({ ...a, isDefault: a.id === addressId })),
    });
  }

  async deleteAddress(
    state: PersistedBusinessState,
    addressId: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    return this.commit({
      ...state,
      addresses: state.addresses.filter((a) => a.id !== addressId),
    });
  }

  async submitSupportTicket(
    state: PersistedBusinessState,
    requesterName: string,
    requesterRole: 'customer' | 'distributor',
    subject: string,
    category: string,
    message: string
  ): Promise<{ nextState: PersistedBusinessState; ticket: SupportTicket }> {
    await this.runStep();
    const ticket: SupportTicket = {
      id: `tkt-${Date.now()}`,
      reference: `NF-SUP-${310 + state.tickets.length}`,
      requesterName: requesterName.trim(),
      requesterRole,
      subject: subject.trim(),
      category,
      message: message.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
      status: 'Logged (CRM Unverified)',
    };
    const nextLogs = appendAudit(
      state.auditLogs,
      requesterName,
      'Support ticket recorded locally (DuceCRM API entitlement unverified)',
      ticket.reference,
      'CRM Sync',
      'Warning'
    );
    const nextState = this.commit({
      ...state,
      tickets: [ticket, ...state.tickets],
      auditLogs: nextLogs,
    });
    return { nextState, ticket };
  }

  async updateCmsPage(
    state: PersistedBusinessState,
    cmsId: string,
    patch: Partial<Pick<CmsPageItem, 'status' | 'contentSummary'>>,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const nextCms = state.cmsPages.map((p) =>
      p.id === cmsId
        ? { ...p, ...patch, lastUpdated: new Date().toISOString().slice(0, 10) }
        : p
    );
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      `Updated CMS entry (${patch.status ?? 'summary edited'})`,
      cmsId,
      'Catalogue'
    );
    return this.commit({ ...state, cmsPages: nextCms, auditLogs: nextLogs });
  }

  async inviteStaffUser(
    state: PersistedBusinessState,
    name: string,
    email: string,
    role: StaffUser['role'],
    scopeNote: string,
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    if (!name.trim() || !email.trim()) {
      throw new Error('Staff full name and corporate email are required.');
    }
    const created: StaffUser = {
      id: `stf-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      role,
      scopeNote: scopeNote.trim() || 'Least-privilege role assignment pending verification',
      status: 'Invited',
      lastActive: 'Invite pending',
    };
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      `Invited staff user (${role})`,
      email.trim(),
      'Access'
    );
    return this.commit({
      ...state,
      staffUsers: [created, ...state.staffUsers],
      auditLogs: nextLogs,
    });
  }

  async toggleStaffUserStatus(
    state: PersistedBusinessState,
    staffId: string,
    status: StaffUser['status'],
    actor: string
  ): Promise<PersistedBusinessState> {
    await this.runStep();
    const target = state.staffUsers.find((s) => s.id === staffId);
    const nextStaff = state.staffUsers.map((s) =>
      s.id === staffId ? { ...s, status, lastActive: nowTimestamp().slice(0, 16) } : s
    );
    const nextLogs = appendAudit(
      state.auditLogs,
      actor,
      `Staff account status -> ${status}`,
      target?.email ?? staffId,
      'Access'
    );
    return this.commit({ ...state, staffUsers: nextStaff, auditLogs: nextLogs });
  }

  async resetDemoDataset(): Promise<PersistedBusinessState> {
    await this.runStep();
    return resetPersistedBusinessState(this.storage);
  }
}
