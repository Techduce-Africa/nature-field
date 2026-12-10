export type ExperiencePortal =
  | 'public'
  | 'commerce'
  | 'customer'
  | 'distributor'
  | 'admin'
  | 'extensions';

export type ScopeFlag = 'E' | 'B' | 'X' | 'F';

export type ScreenId =
  | 'SC-001' | 'SC-002' | 'SC-003' | 'SC-004' | 'SC-005' | 'SC-006' | 'SC-007'
  | 'SC-008' | 'SC-009' | 'SC-010' | 'SC-011' | 'SC-012' | 'SC-013' | 'SC-014'
  | 'SC-015' | 'SC-016' | 'SC-017' | 'SC-018' | 'SC-019' | 'SC-020' | 'SC-021'
  | 'SC-022' | 'SC-023' | 'SC-024' | 'SC-025' | 'SC-026' | 'SC-027' | 'SC-028'
  | 'SC-029' | 'SC-030' | 'SC-031' | 'SC-032' | 'SC-033' | 'SC-034' | 'SC-035'
  | 'SC-036' | 'SC-037' | 'SC-038' | 'SC-039' | 'SC-040' | 'SC-041' | 'SC-042'
  | 'SC-043' | 'SC-044' | 'SC-045' | 'SC-046' | 'SC-047' | 'SC-048' | 'SC-049'
  | 'SC-050' | 'SC-051' | 'SC-052' | 'SC-053' | 'SC-054' | 'SC-055' | 'SC-056'
  | 'SC-057' | 'SC-058' | 'SC-059' | 'SC-060';

export interface ScreenDefinition {
  id: ScreenId;
  name: string;
  portal: Exclude<ExperiencePortal, 'extensions'>;
  scope: ScopeFlag;
  isOptionalExtension: boolean;
  layoutFamily: string;
  proposedRoute: string;
  primaryRole: string;
  requiredBehaviour: string;
  implementationNote: string;
}

export type ActiveRole =
  | 'public_visitor'
  | 'customer'
  | 'distributor_applicant'
  | 'approved_distributor'
  | 'ops_staff'
  | 'finance_reviewer'
  | 'kyc_reviewer'
  | 'admin';

export interface ProductVariant {
  id: string;
  sku: string;
  label: string;
  sizeText: string;
  illustrativePriceNgn: number;
  stockQty: number;
  inStock: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: 'Organic' | 'Hair Shampoo' | 'Hair Conditioner' | 'Hair Cream' | 'Styling & Care';
  hairNeeds: string[];
  shortSummary: string;
  description: string;
  ingredientsNote: string;
  usageSteps: string[];
  image: string;
  gallery: string[];
  variants: ProductVariant[];
  published: boolean;
  featured: boolean;
  isIllustrativeAsset: boolean;
  previewDraft?: boolean;
}

export interface PreviewInventoryMovement {
  id: string;
  reference: string;
  productId: string;
  variantId: string;
  sku: string;
  delta: number;
  quantityBefore: number;
  quantityAfter: number;
  reason: string;
  actor: string;
  timestamp: string;
  previewOnly: true;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export type OrderStatus =
  | 'Pending Verification'
  | 'Processing'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled'
  | 'Refunded';

export type PaymentStatus = 'Paid (Simulated)' | 'Pending' | 'Failed' | 'Refunded';

export interface OrderLineItem {
  productId: string;
  productName: string;
  variantLabel: string;
  sku: string;
  unitPriceNgn: number;
  quantity: number;
  image: string;
}

export interface Order {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  channel: 'retail_customer' | 'distributor_own_purchase';
  createdAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  deliveryMethod: 'Courier Delivery (Illustrative)' | 'Lagos Hub Pickup (Illustrative)';
  shippingAddressText: string;
  items: OrderLineItem[];
  subtotalNgn: number;
  discountNgn: number;
  deliveryFeeNgn: number;
  totalNgn: number;
  paymentMethodLabel: string;
  notes?: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  landmark?: string;
  isDefault: boolean;
}

export interface CustomerProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  preferredState: string;
  accountCreatedAt: string;
  marketingConsent: boolean;
}

export type ApplicationStatus =
  | 'Pending Review'
  | 'Correction Requested'
  | 'Approved'
  | 'Declined';

export interface DistributorApplication {
  id: string;
  distributorAccountId?: string;
  reference: string;
  applicantName: string;
  businessName: string;
  email: string;
  phone: string;
  territoryState: string;
  city: string;
  channelFocus: string;
  submittedAt: string;
  status: ApplicationStatus;
  reviewerNote?: string;
  sponsorCodeUsed?: string;
}

export type DistributorAccountStatus = 'Active' | 'Pending KYC' | 'Suspended';

export interface DistributorAccount {
  id: string;
  distributorCode: string;
  name: string;
  businessName: string;
  territory: string;
  joinedAt: string;
  status: DistributorAccountStatus;
  kycStatus: KycStatus;
  sampleReferralCode: string;
  sponsorCode?: string;
  level: 1 | 2 | 3;
  businessPhone?: string;
  channelNote?: string;
}

export type KycStatus =
  | 'Not Submitted'
  | 'Pending Review'
  | 'Correction Requested'
  | 'Approved'
  | 'Rejected';

export interface KycDocumentRecord {
  id: string;
  distributorId: string;
  distributorName: string;
  documentType: 'Government ID' | 'CAC / Business Registration' | 'Utility Proof of Address';
  fileNameMasked: string;
  uploadedAt: string;
  status: KycStatus;
  reviewerNote?: string;
}

export interface ReferralRecord {
  id: string;
  referralCode: string;
  maskedContactName: string;
  territory: string;
  level: 1 | 2 | 3;
  sponsorCode: string;
  onboardingStatus: 'Application Submitted' | 'Pending KYC' | 'Approved Active';
  qualifyingActivityStatus: 'Eligible Activity Logged' | 'Awaiting First Qualifying Order';
  joinedAt: string;
}

export type CashbackStatus = 'Estimated' | 'Pending' | 'Approved' | 'Reversed';

export interface CashbackEntry {
  id: string;
  orderReference: string;
  distributorId: string;
  distributorName: string;
  level: 1 | 2 | 3;
  policyVersion: string;
  illustrativeAmountNgn: number;
  status: CashbackStatus;
  recordedAt: string;
  note: string;
}

export interface SupportTicket {
  id: string;
  reference: string;
  requesterName: string;
  requesterRole: 'customer' | 'distributor';
  subject: string;
  category: string;
  message: string;
  createdAt: string;
  status: 'Open' | 'Logged (CRM Unverified)' | 'Resolved';
}

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  category: 'Washday Guides' | 'Botanical Ingredients' | 'Protective Styles' | 'Distributor Stories';
  readTime: string;
  publishedAt: string;
  excerpt: string;
  coverImage: string;
  bodyParagraphs: string[];
  relatedProductIds: string[];
}

export interface CmsPageItem {
  id: string;
  screenId: ScreenId;
  title: string;
  slug: string;
  status: 'Published' | 'Draft (TBC)' | 'Needs Client Copy';
  lastUpdated: string;
  owner: string;
  contentSummary: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: 'Operations / CS' | 'Catalogue Admin' | 'KYC Reviewer' | 'Finance / Cashback' | 'Privileged Admin';
  scopeNote: string;
  status: 'Active' | 'Invited' | 'Revoked';
  lastActive: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  category: 'Order' | 'Catalogue' | 'Application' | 'KYC' | 'Cashback' | 'Access' | 'CRM Sync';
  outcome: 'Recorded' | 'Warning' | 'Failed';
}

export interface WholesaleRule {
  id: string;
  tierName: string;
  moqCartons: number;
  illustrativeDiscountNote: string;
  version: string;
  status: 'Proposed Concept (X)';
}

export interface BulkOrderRecord {
  id: string;
  reference: string;
  distributorName: string;
  cartonsCount: number;
  illustrativeTotalNgn: number;
  status: 'Pending Concept Review (X)' | 'Dispatched (Concept)';
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
}

export type DemoPersonaPreset =
  | 'public_visitor'
  | 'customer'
  | 'dist_active'
  | 'dist_pending_kyc'
  | 'dist_suspended'
  | 'staff_ops'
  | 'staff_kyc'
  | 'staff_finance'
  | 'staff_admin';

export interface DemoSession {
  version: 2;
  isAuthenticated: boolean;
  role: ActiveRole;
  displayName: string;
  identifier: string;
  activeDistributorId?: string;
  staffUserId?: string;
  loggedInAt: string;
}

export interface PersistedBusinessState {
  previewBulkCart?: CartItem[];
  previewInventoryMovements?: PreviewInventoryMovement[];
  version: 2;
  updatedAt: string;
  products: Product[];
  cart: CartItem[];
  orders: Order[];
  profile: CustomerProfile;
  addresses: CustomerAddress[];
  applications: DistributorApplication[];
  distributors: DistributorAccount[];
  kycRecords: KycDocumentRecord[];
  referrals: ReferralRecord[];
  cashbackLedger: CashbackEntry[];
  tickets: SupportTicket[];
  cmsPages: CmsPageItem[];
  staffUsers: StaffUser[];
  auditLogs: AuditLogEntry[];
  wholesaleRulesX: WholesaleRule[];
  bulkOrdersX: BulkOrderRecord[];
}

export interface DashboardTriageItem {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  category: string;
  title: string;
  detail: string;
  count: number;
  actionLabel: string;
  targetRoute: string;
}

export interface ChartSeriesPoint {
  label: string;
  primaryValue: number;
  secondaryValue?: number;
}

