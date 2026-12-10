import {
  ActiveRole,
  ApplicationStatus,
  CashbackStatus,
  CmsPageItem,
  CustomerAddress,
  CustomerProfile,
  DemoPersonaPreset,
  DemoSession,
  DistributorAccountStatus,
  DistributorApplication,
  KycDocumentRecord,
  KycStatus,
  Order,
  OrderStatus,
  PersistedBusinessState,
  Product,
  ProductVariant,
  StaffUser,
  SupportTicket,
} from '../types';

export interface PlaceOrderInput {
  fullName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  deliveryMethod: 'Courier Delivery (Illustrative)' | 'Lagos Hub Pickup (Illustrative)';
  paymentOutcome: 'success' | 'pending' | 'failed';
  channel: 'retail_customer' | 'distributor_own_purchase';
}

export interface SubmitApplicationInput {
  applicantName: string;
  businessName: string;
  email: string;
  phone: string;
  territoryState: string;
  city: string;
  channelFocus: string;
  sponsorCodeUsed?: string;
}

export interface ServiceExecutionOptions {
  simulateError?: boolean;
}

export type ProductDraftFields = Pick<
  Product,
  'name' | 'category' | 'shortSummary' | 'description' | 'ingredientsNote' | 'usageSteps'
>;

export type PreviewProductVariantFields = Pick<
  ProductVariant,
  'sku' | 'label' | 'sizeText' | 'illustrativePriceNgn'
>;

export interface CreateProductDraftInput extends ProductDraftFields {
  id: string;
  slug: string;
}

export interface IAuthService {
  getSession(): DemoSession;
  loginCustomer(identifier: string, password: string): Promise<DemoSession>;
  registerCustomer(
    fullName: string,
    email: string,
    phone: string,
    password: string
  ): Promise<DemoSession>;
  loginDistributor(
    identifier: string,
    password: string,
    personaDistributorId?: string
  ): Promise<DemoSession>;
  loginStaff(
    identifier: string,
    password: string,
    staffRole: Extract<ActiveRole, 'ops_staff' | 'kyc_reviewer' | 'finance_reviewer' | 'admin'>
  ): Promise<DemoSession>;
  switchDemoPersona(preset: DemoPersonaPreset): Promise<DemoSession>;
  logout(): Promise<DemoSession>;
}

export interface ICatalogService {
  createProductDraft(
    state: PersistedBusinessState,
    input: CreateProductDraftInput,
    actor: string
  ): Promise<PersistedBusinessState>;
  saveProductDraft(
    state: PersistedBusinessState,
    productId: string,
    fields: ProductDraftFields,
    actor: string
  ): Promise<PersistedBusinessState>;
  addProductVariant(
    state: PersistedBusinessState,
    productId: string,
    variantId: string,
    fields: PreviewProductVariantFields,
    actor: string
  ): Promise<PersistedBusinessState>;
  updateProductVariantDetails(
    state: PersistedBusinessState,
    productId: string,
    variantId: string,
    fields: PreviewProductVariantFields,
    actor: string
  ): Promise<PersistedBusinessState>;
  recordPreviewStockAdjustment(
    state: PersistedBusinessState,
    productId: string,
    variantId: string,
    delta: number,
    reason: string,
    actor: string
  ): Promise<PersistedBusinessState>;
  toggleProductPublished(
    state: PersistedBusinessState,
    productId: string,
    actor: string
  ): Promise<PersistedBusinessState>;
  toggleProductStock(
    state: PersistedBusinessState,
    productId: string,
    variantId: string,
    actor: string
  ): Promise<PersistedBusinessState>;
  updateProductVariant(
    state: PersistedBusinessState,
    productId: string,
    variantId: string,
    newPrice: number,
    stockQty: number,
    actor: string
  ): Promise<PersistedBusinessState>;
}

export interface IOrderService {
  placeOrder(
    state: PersistedBusinessState,
    input: PlaceOrderInput,
    session: DemoSession
  ): Promise<{ nextState: PersistedBusinessState; order: Order }>;
  transitionOrderStatus(
    state: PersistedBusinessState,
    orderId: string,
    status: OrderStatus,
    reason: string,
    actor: string,
    markPaid?: boolean
  ): Promise<PersistedBusinessState>;
}

export interface IOnboardingService {
  submitApplication(
    state: PersistedBusinessState,
    input: SubmitApplicationInput
  ): Promise<{ nextState: PersistedBusinessState; application: DistributorApplication }>;
  resubmitApplicationCorrection(
    state: PersistedBusinessState,
    applicationId: string,
    distributorId: string,
    payload: { city: string; channelFocus: string; note?: string },
    actor: string
  ): Promise<PersistedBusinessState>;
  reviewApplication(
    state: PersistedBusinessState,
    applicationId: string,
    decision: Extract<ApplicationStatus, 'Approved' | 'Correction Requested' | 'Declined'>,
    note: string,
    actor: string
  ): Promise<PersistedBusinessState>;
  toggleDistributorStatus(
    state: PersistedBusinessState,
    distributorId: string,
    status: DistributorAccountStatus,
    reason: string,
    actor: string
  ): Promise<PersistedBusinessState>;
  updateDistributorProfile(
    state: PersistedBusinessState,
    distributorId: string,
    patch: { businessName: string; territory: string; businessPhone?: string; channelNote?: string },
    actor: string
  ): Promise<PersistedBusinessState>;
  uploadKycDocument(
    state: PersistedBusinessState,
    distributorId: string,
    distributorName: string,
    docType: KycDocumentRecord['documentType'],
    rawFileName: string,
    actor: string
  ): Promise<PersistedBusinessState>;
  reviewKycRecord(
    state: PersistedBusinessState,
    kycId: string,
    status: Extract<KycStatus, 'Approved' | 'Correction Requested' | 'Rejected'>,
    note: string,
    actor: string
  ): Promise<PersistedBusinessState>;
}

export interface ICashbackService {
  transitionCashbackEntry(
    state: PersistedBusinessState,
    entryId: string,
    status: CashbackStatus,
    note: string,
    actor: string
  ): Promise<PersistedBusinessState>;
}

export interface IGovernanceService {
  updateCustomerProfile(
    state: PersistedBusinessState,
    patch: Partial<CustomerProfile>
  ): Promise<PersistedBusinessState>;
  saveAddress(
    state: PersistedBusinessState,
    address: Omit<CustomerAddress, 'id'> & { id?: string }
  ): Promise<PersistedBusinessState>;
  setDefaultAddress(
    state: PersistedBusinessState,
    addressId: string
  ): Promise<PersistedBusinessState>;
  deleteAddress(
    state: PersistedBusinessState,
    addressId: string
  ): Promise<PersistedBusinessState>;
  submitSupportTicket(
    state: PersistedBusinessState,
    requesterName: string,
    requesterRole: 'customer' | 'distributor',
    subject: string,
    category: string,
    message: string
  ): Promise<{ nextState: PersistedBusinessState; ticket: SupportTicket }>;
  updateCmsPage(
    state: PersistedBusinessState,
    cmsId: string,
    patch: Partial<Pick<CmsPageItem, 'status' | 'contentSummary'>>,
    actor: string
  ): Promise<PersistedBusinessState>;
  inviteStaffUser(
    state: PersistedBusinessState,
    name: string,
    email: string,
    role: StaffUser['role'],
    scopeNote: string,
    actor: string
  ): Promise<PersistedBusinessState>;
  toggleStaffUserStatus(
    state: PersistedBusinessState,
    staffId: string,
    status: StaffUser['status'],
    actor: string
  ): Promise<PersistedBusinessState>;
  resetDemoDataset(): Promise<PersistedBusinessState>;
}

export interface BusinessStateSnapshot {
  state: PersistedBusinessState;
  recoveredFromCorruption: boolean;
}

export interface StorageStats {
  storageKey: string;
  version: number;
  lastUpdated: string;
  sessionKey: string;
}

export type CatalogArray = Product[];
