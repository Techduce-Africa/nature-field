# Nature Field — Canonical 60-Screen Coverage Register (PRD v4.2)

This register confirms 1-to-1 coverage of all **60 canonical screens** (`SC-001` through `SC-060`) after applying all reconciliations from `Nature_Field_Screen_ID_Mismatch_Register.csv`.

- **Baseline Scope (`E` + `B`)**: 53 connected screens across Experiences A–E.
- **Segregated Optional Extensions (`X`)**: 7 concept screens isolated under `/extensions/*`.

## Experience A — Public Website (14 Baseline Screens)

| Screen ID | Canonical PRD Title | Scope | Layout Family | SPA Route | Module |
|---|---|---|---|---|---|
| `SC-001` | Home | E | Marketing landing | `/` | `features/public/HomePage.tsx` |
| `SC-002` | About Us | E | Corporate content | `/about` | `features/public/PublicPages.tsx` |
| `SC-003` | Contact | E | Corporate content | `/contact` | `features/public/PublicPages.tsx` |
| `SC-004` | Help | E | FAQ | `/help` | `features/public/PublicPages.tsx` |
| `SC-005` | Distributor Opportunity | B | Programme landing | `/distributors` | `features/public/PublicPages.tsx` |
| `SC-006` | Distributor How It Works | B | On-page timeline | `/distributors#how-it-works` (legacy URL redirects) | `features/public/PublicPages.tsx` |
| `SC-007` | Distributor FAQ | B | FAQ | `/distributors/faq` | `features/public/PublicPages.tsx` |
| `SC-008` | Distributor Application | B | Application | `/distributors/apply` | `features/public/PublicPages.tsx` |
| `SC-009` | Blog | E | Article listing | `/learn` | `features/public/PublicPages.tsx` |
| `SC-010` | Article | E | Article detail | `/learn/:slug` | `features/public/PublicPages.tsx` |
| `SC-011` | Shipping | E | Legal/policy | `/policies/shipping` | `features/public/PublicPages.tsx` |
| `SC-012` | Returns | E | Legal/policy | `/policies/returns` | `features/public/PublicPages.tsx` |
| `SC-013` | Privacy | E | Legal/policy | `/policies/privacy` | `features/public/PublicPages.tsx` |
| `SC-014` | Terms | E | Legal/policy | `/policies/terms` | `features/public/PublicPages.tsx` |

## Experience B — Ecommerce (7 Baseline Screens)

| Screen ID | Canonical PRD Title | Scope | Layout Family | SPA Route | Module |
|---|---|---|---|---|---|
| `SC-015` | Shop | E | Catalogue | `/shop` | `features/commerce/ShopPages.tsx` |
| `SC-016` | Category | E | Catalogue | `/shop/category/:slug` | `features/commerce/ShopPages.tsx` |
| `SC-017` | Product Detail | E | Product detail | `/product/:slug` | `features/commerce/ShopPages.tsx` |
| `SC-018` | Search | E | Catalogue | `/search` | `features/commerce/ShopPages.tsx` |
| `SC-019` | Cart | E | Cart | `/cart` | `features/commerce/CheckoutPages.tsx` |
| `SC-020` | Checkout | E | Checkout | `/checkout` | `features/commerce/CheckoutPages.tsx` |
| `SC-021` | Order Confirmation | E | Confirmation | `/checkout/confirmation/:ref` | `features/commerce/CheckoutPages.tsx` |

## Experience C — Customer Account Portal (7 Baseline Screens)

| Screen ID | Canonical PRD Title | Scope | Layout Family | SPA Route | Module |
|---|---|---|---|---|---|
| `SC-022` | Login / Register | E | Authentication | `/account/auth` | `features/customer/CustomerPages.tsx` |
| `SC-023` | Account Overview | E | Customer dashboard | `/account` | `features/customer/CustomerPages.tsx` |
| `SC-024` | Orders | E | List view | `/account/orders` | `features/customer/CustomerPages.tsx` |
| `SC-025` | Order Detail | E | Detail view | `/account/orders/:ref` | `features/customer/CustomerPages.tsx` |
| `SC-026` | Profile | E | Detail view | `/account/profile` | `features/customer/CustomerPages.tsx` |
| `SC-027` | Addresses | E | List view | `/account/addresses` | `features/customer/CustomerPages.tsx` |
| `SC-028` | Password Recovery | E | Authentication | `/account/recover-password` | `features/customer/CustomerPages.tsx` |

## Experience D — Distributor Centre (11 Baseline + 4 Segregated Optional X)

| Screen ID | Canonical PRD Title | Scope | Layout Family | SPA Route | Module |
|---|---|---|---|---|---|
| `SC-029` | Application Status | B | Detail view | `/distributor/application-status` | `features/distributor/DistributorPages.tsx` |
| `SC-030` | Distributor Overview | B | Distributor dashboard | `/distributor` | `features/distributor/DistributorPages.tsx` |
| `SC-031` | Wholesale Shop (X) | X | Catalogue | `/extensions/wholesale-shop` | `features/extensions/ExtensionsPages.tsx` |
| `SC-032` | Wholesale Product (X) | X | Product detail | `/extensions/wholesale-product/:id` | `features/extensions/ExtensionsPages.tsx` |
| `SC-033` | Bulk Cart (X) | X | Cart | `/extensions/bulk-cart` | `features/extensions/ExtensionsPages.tsx` |
| `SC-034` | Distributor Orders | B | List view | `/distributor/orders` | `features/distributor/DistributorPages.tsx` |
| `SC-035` | Distributor Order Detail | B | Detail view | `/distributor/orders/:ref` | `features/distributor/DistributorPages.tsx` |
| `SC-036` | Referrals | B | List view | `/distributor/referrals` | `features/distributor/DistributorPages.tsx` |
| `SC-037` | Referral Detail | B | Detail view | `/distributor/referrals/:id` | `features/distributor/DistributorPages.tsx` |
| `SC-038` | Cashback | B | Financial ledger | `/distributor/cashback` | `features/distributor/DistributorPages.tsx` |
| `SC-039` | Cashback History | B | Financial ledger | `/distributor/cashback/history` | `features/distributor/DistributorPages.tsx` |
| `SC-040` | Verification / KYC | B | Detail view | `/distributor/kyc` | `features/distributor/DistributorPages.tsx` |
| `SC-041` | Resources (X) | X | Corporate content | `/extensions/resources` | `features/extensions/ExtensionsPages.tsx` |
| `SC-042` | Distributor Profile | B | Detail view | `/distributor/profile` | `features/distributor/DistributorPages.tsx` |
| `SC-043` | Support | B | Corporate content | `/distributor/support` | `features/distributor/DistributorPages.tsx` |

## Experience E — Business Administration (14 Baseline + 3 Segregated Optional X)

| Screen ID | Canonical PRD Title | Scope | Layout Family | SPA Route | Module |
|---|---|---|---|---|---|
| `SC-044` | Admin Dashboard | B | Admin dashboard | `/admin` | `features/admin/AdminOpsPages.tsx` |
| `SC-045` | Admin Orders | E | List view | `/admin/orders` | `features/admin/AdminOpsPages.tsx` |
| `SC-046` | Admin Products | E | Management configuration | `/admin/products` | `features/admin/AdminOpsPages.tsx` |
| `SC-047` | Admin Customers | E | List view | `/admin/customers` | `features/admin/AdminOpsPages.tsx` |
| `SC-048` | Admin Applications | B | List view | `/admin/applications` | `features/admin/AdminOpsPages.tsx` |
| `SC-049` | Distributor Accounts | B | List view | `/admin/distributors` | `features/admin/AdminOpsPages.tsx` |
| `SC-050` | Wholesale Rules (X) | X | Management configuration | `/extensions/wholesale-rules` | `features/extensions/ExtensionsPages.tsx` |
| `SC-051` | Bulk Orders (X) | X | List view | `/extensions/bulk-orders` | `features/extensions/ExtensionsPages.tsx` |
| `SC-052` | Referral Hierarchy | B | Detail view | `/admin/referrals` | `features/admin/AdminGovernancePages.tsx` |
| `SC-053` | Cashback Ledger | B | Financial ledger | `/admin/cashback-ledger` | `features/admin/AdminGovernancePages.tsx` |
| `SC-054` | Cashback Approvals | B | Financial ledger | `/admin/cashback-approvals` | `features/admin/AdminGovernancePages.tsx` |
| `SC-055` | KYC Review | B | Detail view | `/admin/kyc-review` | `features/admin/AdminGovernancePages.tsx` |
| `SC-056` | Sales Reports | E | Admin dashboard | `/admin/reports` | `features/admin/AdminGovernancePages.tsx` |
| `SC-057` | Distributor Activity Reports (X) | X | Admin dashboard | `/extensions/distributor-reports` | `features/extensions/ExtensionsPages.tsx` |
| `SC-058` | Content CMS | E | Management configuration | `/admin/cms` | `features/admin/AdminGovernancePages.tsx` |
| `SC-059` | Users and Roles | B | Management configuration | `/admin/users-roles` | `features/admin/AdminGovernancePages.tsx` |
| `SC-060` | Audit and System Health | B | List view | `/admin/audit` | `features/admin/AdminGovernancePages.tsx` |

---

## Experience & Operational Workflow Coverage Summary (2026-11-24)

The canonical inventory above is unchanged: 60 screen records, 53 baseline and 7 optional `X`. The 2026-11-24 QA record reports route probes for 58 canonical routes; route responses and screen rendering do not establish workflow completeness or production readiness.

The [60-Screen Story Reconciliation CSV](./docs/reconciliation/Nature_Field_60_Screen_Story_Reconciliation.csv) maps the original IDs to the Master Tracker stories. The original PRD confirms `B` for `SC-044` and `SC-059`, as recorded above; the integrated CSV corrects those two cells from the incoming extract. See the [requirements classifications](./docs/README.md#requirements-and-ownership) for expanded journey requirements that do not require new canonical screens.

### Existing screen coverage vs. lifecycle gaps

- Current implementations and recorded verification are summarized in `PROJECT_STATE.md` and `QA_REPORT.md`. Authentication, persistence, transactions, approvals, support records, CRM notices and audit views described there are frontend/demo behaviors unless explicitly connected to a production service (none is currently verified).
- Relevant existing screens include `SC-046` Products, `SC-048` Applications, `SC-049` Distributor Accounts, `SC-055` KYC Review, `SC-058` CMS, `SC-059` Users and Roles, `SC-060` Audit and System Health, plus existing commerce and customer/distributor screens. Their canonical IDs and baseline scope do not imply that the expanded lifecycles in the specification are already present.
- Refer to `NATURE_FIELD_FUNCTIONAL_GAP_REGISTER.md` for evidence-based status and `NATURE_FIELD_END_TO_END_JOURNEYS.md` for proposed target state.

### Proposed routes and capability extensions — not canonical or approved baseline

These are candidates for scope review, not current screens. `SC-044-EXT`, `SC-046-EXT`, and `SC-045-EXT` are not canonical IDs and must not be used as if assigned by PRD v4.2.

| Candidate | Possible route | Relationship to canonical inventory | Approval gate |
|---|---|---|---|
| Business Configuration Centre | `/admin/configuration` | New readiness and lifecycle capability linking to owning operational modules; not a replacement for their workspaces. | Confirm contractual scope, settings owners, roles, approval/retention policy and backend model. |
| Product authoring/media/compliance workflow | Extend `/admin/products` or add `/admin/products/editor` | Proposed expansion of `SC-046` in Commerce, including media library and gallery operations. | Confirm product data, regulatory review, authoring roles, media storage and catalogue scope. |
| Staff detail and administration | Extend `/admin/users-roles`; detail route TBD | Proposed `SC-059` expansion in People & Access for invitation/recovery history, grants and sessions. | Confirm identity provider capabilities and access/security policies. |
| Integration administration | Governance workspace; route TBD | Proposed provider administration; `SC-060` diagnostics are not an integration-management screen. | Confirm vendor entitlement, environment isolation, credentials, mappings and operational ownership. |
| Support operations workspace | `/admin/support` | New operational screen; customer/distributor support submission already has limited demo UI. | Confirm support scope, categories, permissions, service policy and route/screen-register change. |
| Distributor provisioning and activation | Applicant activation route to be determined | Extends `SC-008`/`SC-029` with account invitation, activation and eligibility states. | Confirm identity provider, invitation/terms, KYC and eligibility policies. |
| Payment reconciliation, fulfilment, return/refund operations | Extend `/admin/orders` or add approved subroutes | Proposed extensions to `SC-045` and customer order screens. | Confirm payment/delivery providers, financial controls, return policy and operational ownership. |

No example setting, route, threshold, provider, time period or role in the companion specification is an approved business value. All 7 optional screens (`SC-031`, `SC-032`, `SC-033`, `SC-041`, `SC-050`, `SC-051`, `SC-057`) remain segregated under `/extensions/*` pending written approval.

The eight proposed module boundaries and their ownership are defined in [Expanded Product Experience Specification, §3.4](./NATURE_FIELD_EXPANDED_PRODUCT_EXPERIENCE_SPECIFICATION.md#34-relationship-to-operational-administration). They do not renumber or replace existing screens.

