import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { SEED_BLOG_ARTICLES } from '../data/mockData';
import {
  getRoleDisplayLabel,
  resolveActiveDistributor,
} from '../domain/permissions';
import {
  CreateProductDraftInput,
  PlaceOrderInput,
  PreviewProductVariantFields,
  ProductDraftFields,
  StorageStats,
  SubmitApplicationInput,
} from '../services/contracts';
import { DemoAuthAdapter } from '../services/demoAuthService';
import { LocalStorageMockAdapter } from '../services/mockBusinessService';
import {
  BUSINESS_STATE_STORAGE_KEY,
  BUSINESS_STATE_VERSION,
  DEMO_SESSION_STORAGE_KEY,
  createDefaultDemoSession,
  createSeedBusinessState,
  loadDemoSession,
  loadPersistedBusinessState,
  resolvePreviewStorage,
  savePersistedBusinessState,
} from '../services/storage';
import {
  ActiveRole,
  ApplicationStatus,
  AuditLogEntry,
  BlogArticle,
  BulkOrderRecord,
  CartItem,
  CashbackEntry,
  CashbackStatus,
  ChartSeriesPoint,
  CmsPageItem,
  CustomerAddress,
  CustomerProfile,
  DashboardTriageItem,
  DemoPersonaPreset,
  DemoSession,
  DistributorAccount,
  DistributorAccountStatus,
  DistributorApplication,
  KycDocumentRecord,
  KycStatus,
  Order,
  OrderLineItem,
  OrderStatus,
  PersistedBusinessState,
  Product,
  PreviewInventoryMovement,
  ReferralRecord,
  StaffUser,
  SupportTicket,
  ToastItem,
  WholesaleRule,
} from '../types';
import {
  DistinctCustomerSummary,
  addCartItem,
  aggregateDistinctCustomers,
  buildAdminTriageQueue,
  buildDistributorTriageQueue,
  buildOrderChannelTrendSeries,
  removeCartItem,
  scopeDistributorCashback,
  scopeDistributorOrders,
  scopeDistributorReferrals,
  scopeDistributorTickets,
  updateCartItemQty,
} from '../utils/commerce';

declare const __NF_DEMO__: boolean;
declare const __NF_INSPECTOR__: boolean;

function requireDemoService<T>(service: T | null): T {
  if (!service) throw new Error('This service is unavailable in this environment.');
  return service;
}

interface AppStateContextValue {
  simulation: boolean;
  demoSession: DemoSession;
  activeRole: ActiveRole;
  customerSignedIn: boolean;
  isBusy: boolean;
  lastError: string | null;
  clearError: () => void;
  recoveredFromCorruption: boolean;
  dismissRecoveryNotice: () => void;
  simulateErrorNext: boolean;
  setSimulateErrorNext: (flag: boolean) => void;
  storageStats: StorageStats;

  // Auth methods (isolated Demo Auth adapter)
  loginCustomer: (identifier: string, password: string) => Promise<DemoSession | null>;
  registerCustomer: (
    fullName: string,
    email: string,
    phone: string,
    password: string
  ) => Promise<DemoSession | null>;
  loginDistributor: (
    identifier: string,
    password: string,
    personaDistributorId?: string
  ) => Promise<DemoSession | null>;
  loginStaff: (
    identifier: string,
    password: string,
    staffRole: Extract<ActiveRole, 'ops_staff' | 'kyc_reviewer' | 'finance_reviewer' | 'admin'>
  ) => Promise<DemoSession | null>;
  switchDemoPersona: (preset: DemoPersonaPreset) => Promise<DemoSession | null>;
  logout: () => Promise<void>;

  // Persisted business collections
  products: Product[];
  previewInventoryMovements: PreviewInventoryMovement[];
  cart: CartItem[];
  previewBulkCart: CartItem[];
  changePreviewBulkQuantity: (productId: string, variantId: string, delta: number) => void;
  orders: Order[];
  profile: CustomerProfile;
  addresses: CustomerAddress[];
  applications: DistributorApplication[];
  distributors: DistributorAccount[];
  kycRecords: KycDocumentRecord[];
  referrals: ReferralRecord[];
  cashbackLedger: CashbackEntry[];
  tickets: SupportTicket[];
  articles: BlogArticle[];
  cmsPages: CmsPageItem[];
  staffUsers: StaffUser[];
  auditLogs: AuditLogEntry[];
  wholesaleRulesX: WholesaleRule[];
  bulkOrdersX: BulkOrderRecord[];

  // Derived scoped & analytical selectors
  activeDistributor: DistributorAccount;
  activeDistributorOrders: Order[];
  activeDistributorCashback: CashbackEntry[];
  activeDistributorReferrals: ReferralRecord[];
  activeDistributorTickets: SupportTicket[];
  distinctCustomers: DistinctCustomerSummary[];
  adminTriageItems: DashboardTriageItem[];
  distributorTriageItems: DashboardTriageItem[];
  orderChannelTrend: ChartSeriesPoint[];

  // Cart & commerce mutations
  addToCart: (productId: string, variantId: string, quantity?: number) => void;
  reorderItemsToCart: (items: OrderLineItem[]) => void;
  updateCartQuantity: (productId: string, variantId: string, quantity: number) => void;
  removeFromCart: (productId: string, variantId: string) => void;
  clearCart: () => void;
  toggleProductPublished: (productId: string) => Promise<boolean>;
  toggleProductStock: (productId: string, variantId: string) => Promise<boolean>;
  updateProductVariant: (
    productId: string,
    variantId: string,
    newPrice: number,
    stockQty: number
  ) => Promise<boolean>;
  createProductDraft: (input: CreateProductDraftInput) => Promise<boolean>;
  saveProductDraft: (productId: string, fields: ProductDraftFields) => Promise<boolean>;
  addProductVariant: (
    productId: string,
    variantId: string,
    fields: PreviewProductVariantFields
  ) => Promise<boolean>;
  updateProductVariantDetails: (
    productId: string,
    variantId: string,
    fields: PreviewProductVariantFields
  ) => Promise<boolean>;
  recordPreviewStockAdjustment: (
    productId: string,
    variantId: string,
    delta: number,
    reason: string
  ) => Promise<boolean>;
  placeOrder: (
    payload: PlaceOrderInput
  ) => Promise<{ order: Order; succeeded: boolean } | null>;
  updateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    reason: string,
    markPaid?: boolean
  ) => Promise<boolean>;

  // Customer portal mutations
  updateProfile: (patch: Partial<CustomerProfile>) => Promise<boolean>;
  saveAddress: (address: Omit<CustomerAddress, 'id'> & { id?: string }) => Promise<boolean>;
  deleteAddress: (id: string) => Promise<boolean>;
  setDefaultAddress: (id: string) => Promise<boolean>;

  // Distributor & onboarding mutations
  submitDistributorApplication: (
    input: SubmitApplicationInput
  ) => Promise<DistributorApplication | null>;
  reviewApplication: (
    id: string,
    decision: Extract<ApplicationStatus, 'Approved' | 'Correction Requested' | 'Declined'>,
    note: string
  ) => Promise<boolean>;
  resubmitApplicationCorrection: (
    id: string,
    payload: { city: string; channelFocus: string; note?: string }
  ) => Promise<boolean>;
  updateDistributorStatus: (
    id: string,
    status: DistributorAccountStatus,
    reason: string
  ) => Promise<boolean>;
  updateDistributorProfile: (
    distributorId: string,
    patch: { businessName: string; territory: string; businessPhone?: string; channelNote?: string }
  ) => Promise<boolean>;
  uploadKycDocument: (
    distributorId: string,
    docType: KycDocumentRecord['documentType'],
    rawFileName: string
  ) => Promise<boolean>;
  reviewKycRecord: (
    id: string,
    status: Extract<KycStatus, 'Approved' | 'Correction Requested' | 'Rejected'>,
    note: string
  ) => Promise<boolean>;

  // Cashback & governance mutations
  updateCashbackStatus: (
    id: string,
    status: CashbackStatus,
    note: string
  ) => Promise<boolean>;
  submitSupportTicket: (
    requesterName: string,
    requesterRole: 'customer' | 'distributor',
    subject: string,
    category: string,
    message: string
  ) => Promise<SupportTicket | null>;
  updateCmsPage: (
    cmsId: string,
    patch: Partial<Pick<CmsPageItem, 'status' | 'contentSummary'>>
  ) => Promise<boolean>;
  inviteStaffUser: (
    name: string,
    email: string,
    role: StaffUser['role'],
    scopeNote: string
  ) => Promise<boolean>;
  toggleStaffStatus: (id: string, nextStatus: StaffUser['status']) => Promise<boolean>;
  resetDemoData: () => Promise<void>;

  // Notifications
  toasts: ToastItem[];
  pushToast: (title: string, tone?: ToastItem['tone'], description?: string) => void;
  dismissToast: (id: string) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children, preview, initialPersona }: {
  children: React.ReactNode;
  preview?: boolean;
  initialPersona?: DemoPersonaPreset;
}) {
  const simulation = __NF_INSPECTOR__ && preview === true;
  const demoEnabled = __NF_DEMO__ || (__NF_INSPECTOR__ && simulation);
  const [storage] = useState(() => __NF_INSPECTOR__ && simulation ? resolvePreviewStorage() : undefined);
  const [authService] = useState(() => __NF_DEMO__ || (__NF_INSPECTOR__ && simulation) ? new DemoAuthAdapter(storage) : null);
  const [bizService] = useState(() => __NF_DEMO__ || (__NF_INSPECTOR__ && simulation) ? new LocalStorageMockAdapter(storage) : null);
  const authServiceRef = useRef(authService);
  const bizServiceRef = useRef(bizService);

  const [demoSession, setDemoSession] = useState<DemoSession>(
    () => {
      if (__NF_INSPECTOR__ && simulation && initialPersona && authService) return authService.selectDemoPersona(initialPersona);
      return demoEnabled ? loadDemoSession(storage) : createDefaultDemoSession();
    }
  );
  const [initialSnapshot] = useState(() => demoEnabled ? loadPersistedBusinessState(storage) : {
    state: { ...createSeedBusinessState(), cart: [] },
    recoveredFromCorruption: false,
  });
  const [businessState, setBusinessState] = useState<PersistedBusinessState>(
    () => initialSnapshot.state
  );
  const [recoveredFromCorruption, setRecoveredFromCorruption] = useState<boolean>(
    () => initialSnapshot.recoveredFromCorruption
  );

  const [isBusy, setIsBusy] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [simulateErrorNext, setSimulateErrorNextState] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, tone: ToastItem['tone'] = 'info', description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, tone, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const clearError = useCallback(() => setLastError(null), []);
  const dismissRecoveryNotice = useCallback(() => setRecoveredFromCorruption(false), []);

  const setSimulateErrorNext = useCallback(
    (flag: boolean) => {
      if (!bizServiceRef.current) {
        pushToast('Development controls are unavailable', 'warning');
        return;
      }
      bizServiceRef.current.setSimulateNextError(flag);
      setSimulateErrorNextState(flag);
      pushToast(
        flag ? 'Next service write will fail (Test Mode)' : 'Error simulation cleared',
        flag ? 'warning' : 'info'
      );
    },
    [pushToast]
  );

  const actorLabel = useMemo(
    () =>
      demoSession.isAuthenticated
        ? demoSession.identifier || demoSession.displayName
        : 'public.visitor',
    [demoSession]
  );

  const runAsync = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T | null> => {
      setIsBusy(true);
      setLastError(null);
      try {
        if (!demoEnabled) throw new Error('This service is unavailable in this environment. No action was completed.');
        const res = await fn();
        setSimulateErrorNextState(false);
        return res;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'An unexpected service communication error occurred.';
        setLastError(message);
        setSimulateErrorNextState(false);
        pushToast('Action could not be completed', 'danger', message);
        return null;
      } finally {
        setIsBusy(false);
      }
    },
    [demoEnabled, pushToast]
  );

  // Auth methods
  const loginCustomer = useCallback(
    async (identifier: string, password: string) => {
      const next = await runAsync(() => requireDemoService(authServiceRef.current).loginCustomer(identifier, password));
      if (next) {
        setDemoSession(next);
        pushToast('Signed in to Customer Demo Session', 'success', next.displayName);
      }
      return next;
    },
    [pushToast, runAsync]
  );

  const registerCustomer = useCallback(
    async (fullName: string, email: string, phone: string, password: string) => {
      const next = await runAsync(async () => {
        const session = await requireDemoService(authServiceRef.current).registerCustomer(
          fullName,
          email,
          phone,
          password
        );
        const nextBiz = await requireDemoService(bizServiceRef.current).updateCustomerProfile(businessState, {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || businessState.profile.phone,
        });
        setBusinessState(nextBiz);
        return session;
      });
      if (next) {
        setDemoSession(next);
        pushToast('Demo customer account activated', 'success', next.displayName);
      }
      return next;
    },
    [businessState, pushToast, runAsync]
  );

  const loginDistributor = useCallback(
    async (identifier: string, password: string, personaDistributorId = 'dist-001') => {
      const next = await runAsync(() =>
        requireDemoService(authServiceRef.current).loginDistributor(identifier, password, personaDistributorId)
      );
      if (next) {
        setDemoSession(next);
        pushToast('Signed in to Distributor Demo Session', 'success', next.displayName);
      }
      return next;
    },
    [pushToast, runAsync]
  );

  const loginStaff = useCallback(
    async (
      identifier: string,
      password: string,
      staffRole: Extract<ActiveRole, 'ops_staff' | 'kyc_reviewer' | 'finance_reviewer' | 'admin'>
    ) => {
      const next = await runAsync(() =>
        requireDemoService(authServiceRef.current).loginStaff(identifier, password, staffRole)
      );
      if (next) {
        setDemoSession(next);
        pushToast('Signed in to Staff Demo Console', 'success', getRoleDisplayLabel(next.role));
      }
      return next;
    },
    [pushToast, runAsync]
  );

  const switchDemoPersona = useCallback(
    async (preset: DemoPersonaPreset) => {
      if (__NF_INSPECTOR__ && simulation && authServiceRef.current) {
        const next = authServiceRef.current.selectDemoPersona(preset);
        setDemoSession(next);
        return next;
      }
      const next = await runAsync(() => requireDemoService(authServiceRef.current).switchDemoPersona(preset));
      if (next) {
        setDemoSession(next);
        pushToast(
          `Demo Role: ${getRoleDisplayLabel(next.role)}`,
          'info',
          next.isAuthenticated ? next.displayName : 'Signed out to public storefront'
        );
      }
      return next;
    },
    [pushToast, runAsync, simulation]
  );

  const logout = useCallback(async () => {
    const next = await runAsync(() => requireDemoService(authServiceRef.current).logout());
    if (next) {
      setDemoSession(next);
      pushToast('Signed out of Demo Session', 'info');
    }
  }, [pushToast, runAsync]);

  // Cart helpers (synchronous UX + immediate versioned persistence)
  const changePreviewBulkQuantity = useCallback((productId: string, variantId: string, delta: number) => {
    if (!(__NF_INSPECTOR__ && simulation && storage)) {
      pushToast('Preview bulk cart is unavailable', 'warning');
      return;
    }
    if (!Number.isSafeInteger(delta) || !businessState.products.some(product =>
      product.id === productId && product.variants.some(variant => variant.id === variantId))) {
      pushToast('Invalid product or carton quantity', 'warning');
      return;
    }
    setBusinessState(prev => {
      const current = prev.previewBulkCart ?? [];
      const matches = (line: CartItem) => line.productId === productId && line.variantId === variantId;
      const quantity = (current.find(matches)?.quantity ?? 0) + delta;
      const next = current.filter(line => !matches(line));
      if (quantity > 0) next.push({ productId, variantId, quantity });
      return savePersistedBusinessState({ ...prev, previewBulkCart: next }, storage);
    });
  }, [businessState.products, pushToast, simulation, storage]);

  const commitCart = useCallback((nextCart: CartItem[]) => {
    if (!demoEnabled) {
      pushToast('Shopping is unavailable', 'warning', 'No items were added or ordered.');
      return false;
    }
    setBusinessState((prev) => {
      const next = savePersistedBusinessState({ ...prev, cart: nextCart }, storage);
      return next;
    });
    return true;
  }, [demoEnabled, pushToast, storage]);

  const addToCart = useCallback(
    (productId: string, variantId: string, quantity = 1) => {
      const product = businessState.products.find((p) => p.id === productId);
      const nextCart = addCartItem(businessState.cart, productId, variantId, quantity);
      if (!commitCart(nextCart)) return;
      pushToast(
        'Added to shopping bag',
        'success',
        product ? `${product.name} (${quantity})` : undefined
      );
    },
    [businessState.cart, businessState.products, commitCart, pushToast]
  );

  const reorderItemsToCart = useCallback(
    (items: OrderLineItem[]) => {
      let nextCart = [...businessState.cart];
      let addedCount = 0;
      for (const item of items) {
        const prod = businessState.products.find((p) => p.id === item.productId && p.published);
        if (!prod) continue;
        const variant =
          prod.variants.find((v) => v.sku === item.sku && v.inStock) ??
          prod.variants.find((v) => v.inStock);
        if (!variant) continue;
        nextCart = addCartItem(nextCart, prod.id, variant.id, item.quantity);
        addedCount += item.quantity;
      }
      if (!commitCart(nextCart)) return;
      if (addedCount > 0) {
        pushToast('Items added to bag for reorder', 'success', `${addedCount} unit(s) staged`);
      } else {
        pushToast('No in-stock SKUs from that order are currently available', 'warning');
      }
    },
    [businessState.cart, businessState.products, commitCart, pushToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, variantId: string, quantity: number) => {
      const nextCart = updateCartItemQty(businessState.cart, productId, variantId, quantity);
      commitCart(nextCart);
    },
    [businessState.cart, commitCart]
  );

  const removeFromCart = useCallback(
    (productId: string, variantId: string) => {
      const nextCart = removeCartItem(businessState.cart, productId, variantId);
      if (!commitCart(nextCart)) return;
      pushToast('Item removed from bag', 'info');
    },
    [businessState.cart, commitCart, pushToast]
  );

  const clearCart = useCallback(() => {
    commitCart([]);
  }, [commitCart]);

  // Business domain async mutations
  const toggleProductPublished = useCallback(
    async (productId: string) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).toggleProductPublished(businessState, productId, actorLabel)
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Product visibility updated', 'info');
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const toggleProductStock = useCallback(
    async (productId: string, variantId: string) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).toggleProductStock(businessState, productId, variantId, actorLabel)
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('SKU availability updated', 'info');
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const updateProductVariant = useCallback(
    async (productId: string, variantId: string, newPrice: number, stockQty: number) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).updateProductVariant(
          businessState,
          productId,
          variantId,
          newPrice,
          stockQty,
          actorLabel
        )
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Product SKU updated', 'success');
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const createProductDraft = useCallback(
    async (input: CreateProductDraftInput) => {
      if (!simulation) {
        setLastError('Product authoring is available only in the isolated local Developer Mode preview.');
        return false;
      }
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).createProductDraft(businessState, input, actorLabel)
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Preview product draft created', 'info', 'This draft exists only in this browser session.');
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync, simulation]
  );

  const saveProductDraft = useCallback(
    async (productId: string, fields: ProductDraftFields) => {
      if (!simulation) {
        setLastError('Product authoring is available only in the isolated local Developer Mode preview.');
        return false;
      }
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).saveProductDraft(businessState, productId, fields, actorLabel)
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Product details saved in local preview', 'success');
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync, simulation]
  );

  const addProductVariant = useCallback(
    async (productId: string, variantId: string, fields: PreviewProductVariantFields) => {
      if (!simulation) {
        setLastError('Variant authoring is available only in the isolated local Developer Mode preview.');
        return false;
      }
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).addProductVariant(
          businessState,
          productId,
          variantId,
          fields,
          actorLabel
        )
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('SKU added to local preview', 'success');
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync, simulation]
  );

  const updateProductVariantDetails = useCallback(
    async (productId: string, variantId: string, fields: PreviewProductVariantFields) => {
      if (!simulation) {
        setLastError('Variant authoring is available only in the isolated local Developer Mode preview.');
        return false;
      }
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).updateProductVariantDetails(
          businessState,
          productId,
          variantId,
          fields,
          actorLabel
        )
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('SKU details saved in local preview', 'success');
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync, simulation]
  );

  const recordPreviewStockAdjustment = useCallback(
    async (productId: string, variantId: string, delta: number, reason: string) => {
      if (!simulation) {
        setLastError('Stock adjustments are available only in the isolated local Developer Mode preview.');
        return false;
      }
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).recordPreviewStockAdjustment(
          businessState,
          productId,
          variantId,
          delta,
          reason,
          actorLabel
        )
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Preview quantity adjustment recorded', 'success', 'No live inventory was changed.');
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync, simulation]
  );

  const placeOrder = useCallback(
    async (payload: PlaceOrderInput) => {
      const result = await runAsync(() =>
        requireDemoService(bizServiceRef.current).placeOrder(businessState, payload, demoSession)
      );
      if (!result) return null;
      setBusinessState(result.nextState);
      return {
        order: result.order,
        succeeded: payload.paymentOutcome !== 'failed',
      };
    },
    [businessState, demoSession, runAsync]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus, reason: string, markPaid = false) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).transitionOrderStatus(
          businessState,
          orderId,
          status,
          reason,
          actorLabel,
          markPaid
        )
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Order status updated', 'success', `Status -> ${status}`);
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const updateProfile = useCallback(
    async (patch: Partial<CustomerProfile>) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).updateCustomerProfile(businessState, patch)
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Profile details saved', 'success');
      return true;
    },
    [businessState, pushToast, runAsync]
  );

  const saveAddress = useCallback(
    async (address: Omit<CustomerAddress, 'id'> & { id?: string }) => {
      const next = await runAsync(() => requireDemoService(bizServiceRef.current).saveAddress(businessState, address));
      if (!next) return false;
      setBusinessState(next);
      pushToast('Delivery address saved', 'success', address.label);
      return true;
    },
    [businessState, pushToast, runAsync]
  );

  const deleteAddress = useCallback(
    async (id: string) => {
      const next = await runAsync(() => requireDemoService(bizServiceRef.current).deleteAddress(businessState, id));
      if (!next) return false;
      setBusinessState(next);
      pushToast('Address removed', 'info');
      return true;
    },
    [businessState, pushToast, runAsync]
  );

  const setDefaultAddress = useCallback(
    async (id: string) => {
      const next = await runAsync(() => requireDemoService(bizServiceRef.current).setDefaultAddress(businessState, id));
      if (!next) return false;
      setBusinessState(next);
      pushToast('Default delivery address updated', 'success');
      return true;
    },
    [businessState, pushToast, runAsync]
  );

  const submitDistributorApplication = useCallback(
    async (input: SubmitApplicationInput) => {
      const res = await runAsync(() =>
        requireDemoService(bizServiceRef.current).submitApplication(businessState, input)
      );
      if (!res) return null;
      setBusinessState(res.nextState);
      pushToast('Application received', 'success', `Reference: ${res.application.reference}`);
      return res.application;
    },
    [businessState, pushToast, runAsync]
  );

  const reviewApplication = useCallback(
    async (
      id: string,
      decision: Extract<ApplicationStatus, 'Approved' | 'Correction Requested' | 'Declined'>,
      note: string
    ) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).reviewApplication(businessState, id, decision, note, actorLabel)
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Application decision recorded', 'success', decision);
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const resubmitApplicationCorrection = useCallback(
    async (id: string, payload: { city: string; channelFocus: string; note?: string }) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).resubmitApplicationCorrection(
          businessState,
          id,
          demoSession.activeDistributorId ?? '',
          payload,
          actorLabel
        )
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Corrections submitted', 'success', 'Returned to Pending Review');
      return true;
    },
    [actorLabel, businessState, demoSession.activeDistributorId, pushToast, runAsync]
  );

  const updateDistributorStatus = useCallback(
    async (id: string, status: DistributorAccountStatus, reason: string) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).toggleDistributorStatus(businessState, id, status, reason, actorLabel)
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Distributor account updated', 'info', status);
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const updateDistributorProfile = useCallback(
    async (
      distributorId: string,
      patch: { businessName: string; territory: string; businessPhone?: string; channelNote?: string }
    ) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).updateDistributorProfile(
          businessState,
          distributorId,
          patch,
          actorLabel
        )
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Distributor business profile saved', 'success', patch.businessName);
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const uploadKycDocument = useCallback(
    async (
      distributorId: string,
      docType: KycDocumentRecord['documentType'],
      rawFileName: string
    ) => {
      const dist = businessState.distributors.find((d) => d.id === distributorId);
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).uploadKycDocument(
          businessState,
          distributorId,
          dist?.name ?? 'Distributor Applicant',
          docType,
          rawFileName,
          actorLabel
        )
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('KYC reference queued for review', 'success', docType);
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const reviewKycRecord = useCallback(
    async (
      id: string,
      status: Extract<KycStatus, 'Approved' | 'Correction Requested' | 'Rejected'>,
      note: string
    ) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).reviewKycRecord(businessState, id, status, note, actorLabel)
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('KYC decision recorded', 'success', status);
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const updateCashbackStatus = useCallback(
    async (id: string, status: CashbackStatus, note: string) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).transitionCashbackEntry(businessState, id, status, note, actorLabel)
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Cashback ledger updated', status === 'Reversed' ? 'warning' : 'success', status);
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const submitSupportTicket = useCallback(
    async (
      requesterName: string,
      requesterRole: 'customer' | 'distributor',
      subject: string,
      category: string,
      message: string
    ) => {
      const res = await runAsync(() =>
        requireDemoService(bizServiceRef.current).submitSupportTicket(
          businessState,
          requesterName,
          requesterRole,
          subject,
          category,
          message
        )
      );
      if (!res) return null;
      setBusinessState(res.nextState);
      pushToast('Support enquiry recorded', 'success', `Ref: ${res.ticket.reference}`);
      return res.ticket;
    },
    [businessState, pushToast, runAsync]
  );

  const updateCmsPage = useCallback(
    async (cmsId: string, patch: Partial<Pick<CmsPageItem, 'status' | 'contentSummary'>>) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).updateCmsPage(businessState, cmsId, patch, actorLabel)
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('CMS page updated', 'success');
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const inviteStaffUser = useCallback(
    async (name: string, email: string, role: StaffUser['role'], scopeNote: string) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).inviteStaffUser(businessState, name, email, role, scopeNote, actorLabel)
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Staff invitation created', 'success', email);
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const toggleStaffStatus = useCallback(
    async (id: string, nextStatus: StaffUser['status']) => {
      const next = await runAsync(() =>
        requireDemoService(bizServiceRef.current).toggleStaffUserStatus(businessState, id, nextStatus, actorLabel)
      );
      if (!next) return false;
      setBusinessState(next);
      pushToast('Staff access state changed', 'info', nextStatus);
      return true;
    },
    [actorLabel, businessState, pushToast, runAsync]
  );

  const resetDemoData = useCallback(async () => {
    const fresh = await runAsync(() => requireDemoService(bizServiceRef.current).resetDemoDataset());
    if (fresh) {
      setBusinessState(fresh);
      setRecoveredFromCorruption(false);
      pushToast('Demo dataset reset to clean seed defaults', 'success');
    }
  }, [pushToast, runAsync]);

  // Derived selectors
  const activeDistributor = useMemo(
    () => resolveActiveDistributor(businessState.distributors, demoSession),
    [businessState.distributors, demoSession]
  );

  const activeDistributorOrders = useMemo(
    () => scopeDistributorOrders(businessState.orders, activeDistributor.id),
    [activeDistributor.id, businessState.orders]
  );

  const activeDistributorCashback = useMemo(
    () => scopeDistributorCashback(businessState.cashbackLedger, activeDistributor.id),
    [activeDistributor.id, businessState.cashbackLedger]
  );

  const activeDistributorReferrals = useMemo(
    () => scopeDistributorReferrals(businessState.referrals, activeDistributor),
    [activeDistributor, businessState.referrals]
  );

  const activeDistributorTickets = useMemo(
    () => scopeDistributorTickets(businessState.tickets, activeDistributor.name),
    [activeDistributor.name, businessState.tickets]
  );

  const distinctCustomers = useMemo(
    () => aggregateDistinctCustomers(businessState.orders, businessState.profile),
    [businessState.orders, businessState.profile]
  );

  const adminTriageItems = useMemo(
    () =>
      buildAdminTriageQueue({
        orders: businessState.orders,
        applications: businessState.applications,
        kycRecords: businessState.kycRecords,
        distributors: businessState.distributors,
        cashbackLedger: businessState.cashbackLedger,
        tickets: businessState.tickets,
      }),
    [
      businessState.applications,
      businessState.cashbackLedger,
      businessState.distributors,
      businessState.kycRecords,
      businessState.orders,
      businessState.tickets,
    ]
  );

  const distributorTriageItems = useMemo(
    () =>
      buildDistributorTriageQueue(
        activeDistributor,
        businessState.orders,
        businessState.kycRecords
      ),
    [activeDistributor, businessState.kycRecords, businessState.orders]
  );

  const orderChannelTrend = useMemo(
    () => buildOrderChannelTrendSeries(businessState.orders),
    [businessState.orders]
  );

  const storageStats: StorageStats = useMemo(
    () => ({
      storageKey: BUSINESS_STATE_STORAGE_KEY,
      version: BUSINESS_STATE_VERSION,
      lastUpdated: businessState.updatedAt,
      sessionKey: DEMO_SESSION_STORAGE_KEY,
    }),
    [businessState.updatedAt]
  );

  return (
    <AppStateContext.Provider
      value={{
        simulation,
        demoSession,
        activeRole: demoSession.role,
        customerSignedIn: demoSession.isAuthenticated && demoSession.role === 'customer',
        isBusy,
        lastError,
        clearError,
        recoveredFromCorruption,
        dismissRecoveryNotice,
        simulateErrorNext,
        setSimulateErrorNext,
        storageStats,
        loginCustomer,
        registerCustomer,
        loginDistributor,
        loginStaff,
        switchDemoPersona,
        logout,
        products: businessState.products,
        previewInventoryMovements: businessState.previewInventoryMovements ?? [],
        cart: businessState.cart,
        previewBulkCart: businessState.previewBulkCart ?? [],
        changePreviewBulkQuantity,
        orders: businessState.orders,
        profile: businessState.profile,
        addresses: businessState.addresses,
        applications: businessState.applications,
        distributors: businessState.distributors,
        kycRecords: businessState.kycRecords,
        referrals: businessState.referrals,
        cashbackLedger: businessState.cashbackLedger,
        tickets: businessState.tickets,
        articles: SEED_BLOG_ARTICLES,
        cmsPages: businessState.cmsPages,
        staffUsers: businessState.staffUsers,
        auditLogs: businessState.auditLogs,
        wholesaleRulesX: businessState.wholesaleRulesX,
        bulkOrdersX: businessState.bulkOrdersX,
        activeDistributor,
        activeDistributorOrders,
        activeDistributorCashback,
        activeDistributorReferrals,
        activeDistributorTickets,
        distinctCustomers,
        adminTriageItems,
        distributorTriageItems,
        orderChannelTrend,
        addToCart,
        reorderItemsToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleProductPublished,
        toggleProductStock,
        updateProductVariant,
        createProductDraft,
        saveProductDraft,
        addProductVariant,
        updateProductVariantDetails,
        recordPreviewStockAdjustment,
        placeOrder,
        updateOrderStatus,
        updateProfile,
        saveAddress,
        deleteAddress,
        setDefaultAddress,
        submitDistributorApplication,
        reviewApplication,
        resubmitApplicationCorrection,
        updateDistributorStatus,
        updateDistributorProfile,
        uploadKycDocument,
        reviewKycRecord,
        updateCashbackStatus,
        submitSupportTicket,
        updateCmsPage,
        inviteStaffUser,
        toggleStaffStatus,
        resetDemoData,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return ctx;
}
