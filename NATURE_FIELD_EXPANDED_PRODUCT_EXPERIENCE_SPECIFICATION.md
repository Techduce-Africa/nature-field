# Nature Field — Expanded Product Experience Specification

**Company:** New Nature Beauty Cosmetics Ltd  
**Document status:** Proposed product and implementation specification; not an approval to build  
**Evidence baseline:** Repository and existing project records inspected 2026-11-24  
**Related records:** `PROJECT_GOVERNANCE.md`, `PROJECT_STATE.md`, `ARCHITECTURE.md`, `SCREEN_COVERAGE.md`, `OPEN_DECISIONS.md`, `QA_REPORT.md`

## 1. Purpose, authority, and scope boundaries

This specification defines a configuration-ready target experience for the public website, e-commerce storefront, customer portal, distributor centre, and business administration console. It builds on (and does not replace) the existing PRD v4.2 canonical screen inventory and accepted architecture decisions.

It is a proposal for review. It does **not** make new functions, screens, commercial terms, service levels, role assignments, or integrations approved scope. The 53 current baseline screens and seven screens marked optional (`X`) retain their existing classifications. Proposed additional workflows and administrative capabilities are scope extensions until formally approved. Preserve the current experience and its service boundaries unless implementation is separately authorised.

### Evidence labels used in this document

- **Implemented (demo):** Supported by the inspected frontend code and/or the recorded QA evidence; this is not production authority.
- **Partial:** A related screen or mutation exists, but the complete lifecycle or control is absent.
- **Simulated:** Runs in the client-side demo service or uses illustrative data; it is not connected to a production service.
- **Missing:** No corresponding operational UI/service is evidenced in this repository.
- **Business decision required:** The interface can be prepared, but an approved value or policy is still outstanding in `OPEN_DECISIONS.md`.
- **Backend/provider dependency:** Cannot be made authoritative by frontend implementation alone.

### Existing approved/working baseline vs proposed extensions

| Area | Existing baseline/evidence | Proposal in this document |
|---|---|---|
| Screen inventory and visual experience | 60 canonical screen records; 53 baseline and 7 segregated optional screens; route and UI status is detailed in `PROJECT_STATE.md` and `QA_REPORT.md`. | Keep canonical IDs and existing scope labels. New configuration, support operations, richer product authoring, and activation flows may require new screens/routes or approved changes to existing screens. |
| Demo architecture | Typed service interfaces, `LocalStorageMockAdapter`, `DemoAuthAdapter`, versioned browser persistence, route guards, and demo reset. | Preserve replaceable frontend contracts, but implement authoritative records, permissions, policy calculations, payments, and audit on a server before production. |
| Commercial and regulatory data | Several seed values and policy pages are explicitly illustrative or TBC; approvals are recorded as open decisions. | Build empty/configuration-ready records and validation. Never fill gaps with invented official values. |
| Optional extensions | Seven `X` screens are isolated under `/extensions/*`. | Continue to exclude them from baseline unless separately approved. |

This specification uses **proposed** roles and fields to describe control boundaries, not to assert the client has approved them. Decisions that affect commercial, legal, regulatory, security, or contractual obligations remain subject to written approval.

## 2. Product-wide operating principles

1. **Configuration, not source edits:** Authorised business users can maintain approved rules, content, and provider settings through administrative interfaces. Changing settings must not require a developer to change application code.
2. **No invented authority:** A missing value remains unset and visibly unconfigured. Sample or seed values are labelled demo-only and cannot be activated as business policy.
3. **Server authority:** Authentication, authorization, price/tax/shipping calculations, payment confirmation, inventory allocation, KYC decisions, referral attribution, cashback, and eligibility are server-authoritative in production. Browser storage is never their authority.
4. **Replaceable services:** Experience components depend on typed domain/service contracts. Demo adapters and production adapters implement those contracts; vendor credentials and SDKs stay server-side.
5. **Explicit lifecycle states:** Draft, pending review, active, inactive, rejected/declined, and archived are distinct where relevant. UI actions are unavailable when prerequisites fail.
6. **Traceability:** Material changes record actor, timestamp, action, target, reason, before/after or version references, outcome, and correlation/reference ID. Audit records are append-only for business users.
7. **Safe change:** Validate the full candidate configuration, show a diff and impact summary, check dependencies, require appropriate independent approval, schedule/effect a change, monitor it, and support a controlled rollback.
8. **Privacy and least privilege:** Collect only necessary data; restrict PII, KYC files, credentials, and financial data by purpose and permission. Define retention and deletion from approved legal policy.
9. **Recoverable workflows:** Every process supports clear pending, failure, retry, correction, cancellation, and escalation outcomes without duplicate financial or operational side effects.
10. **Accessibility and responsiveness:** All portals must support keyboard operation, labelled controls, useful focus/error states, and mobile layouts; high-density records must remain operable without horizontal scrolling.

## 3. Business Configuration and Administration Centre

### 3.1 Common configuration record and lifecycle

Use a server-managed configuration domain with a stable key, domain, schema version, typed value, status, owner, change reason, effective period, creator, approver, timestamps, and immutable version reference. Configuration groups may be independently versioned, but activation must evaluate cross-group dependencies and publish a coherent effective snapshot.

**Lifecycle:** `Unconfigured` means no usable value is configured for the required scope. A candidate revision moves from `Draft` → `Pending approval` → `Approved` → optionally `Scheduled` → `Active` → `Inactive` or `Superseded` → `Archived`. `Rejected` records the decision on the submitted revision; the maker can open a new editable draft from it without overwriting the decision. The effective version and candidate revision have separate statuses.

| Operation | Proposed rules and safeguards |
|---|---|
| Create / view | A scoped editor creates a draft for a domain and scope. A permitted viewer can see the effective version, candidate, history and dependencies within that scope. Viewing does not imply edit or approval rights; secrets are excluded. |
| Edit / clone | Edit only a draft against its expected revision. Clone a permitted revision into a new draft with source lineage, but no copied approval, activation schedule, or credential binding. |
| Submit / approve / reject | Submit freezes the reviewed revision and records the reason and validation results. An authorised reviewer approves the exact revision or rejects it with actionable feedback. Consequential changes require an independent reviewer; edits after submission require fresh review. Approval does not activate. |
| Schedule / activate | A permitted operator schedules an approved revision or requests immediate activation. The scheduler rechecks approval, expected effective version, scope, effective time and live dependencies at execution. A failed check leaves the current effective version unchanged and records the failure for review. |
| Deactivate / roll back | Show affected workflows and in-flight work before confirming. Deactivation stops new use in the affected scope; apply only an explicitly approved fallback or show the dependent workflow as unavailable. Rollback revalidates a historical revision and activates it as a new audited event under the applicable approval policy. |
| Archive / controlled deletion | Archive inactive or superseded records to remove them from working lists while preserving read-only history. Hard deletion is limited to disposable drafts that were never submitted, approved, scheduled or active, have no references or legal hold, and meet retention rules. Require separate delete permission, confirmation and reason; keep a minimal audit record. Referenced configuration versions and transaction snapshots cannot be deleted through this workflow. |

Required controls:

- Field-level type, requiredness, range, uniqueness, cross-field, and effective-date validation; currency and units explicit.
- Distinguish an intentionally empty/disabled setting from a value that has not been configured.
- Preview affected customer, distributor, order, support, and admin experiences with a before/after diff.
- Block activation if dependencies are missing, active records would become invalid, or the effective time conflicts with an existing version.
- Configure dual control for consequential changes. The maker cannot approve their own change. Final approver roles and thresholds require client security/governance approval.
- Activation and rollback are atomic, idempotent server operations with concurrency/version checks. Record successful and failed attempts.
- Deactivation rules specify whether existing orders/claims retain the policy version under which they were created.
- Secrets are stored in a server-side secret manager; the admin UI displays a masked value and connection status, never the secret itself.
- Provide read-only access to the active value and history according to role; all reads of especially sensitive settings may be audited.

### 3.2 Configuration domains and controls

The role examples below are **proposals** based on current frontend role names and separation patterns. `admin` currently means a demo Super Admin role; it is not production security. Final permissions, approvers, and access scope require OD-09 and the new decision records in `OPEN_DECISIONS.md`.

| Domain | Administrators can manage | Validation / approval and connected workflows | Proposed access; logs; external dependency |
|---|---|---|---|
| **A. Product and pricing** | Product facts, category/slug, media references, variants/SKUs, price lists and channels, promotional rules, publication settings; keep pricing separate from product copy and stock. | Required regulatory fields must be approved before publication where applicable. Price changes validate currency, effective dates, duplicate SKU and downstream cart/order behavior. Consequential price changes use maker-checker. Existing order line prices remain immutable snapshots. | Catalogue editor drafts; authorised commercial/finance approver activates. Log field diff, reason, affected SKUs, version, actor/approver. Product truth and commercial approval required; server pricing API required. |
| **B. Distributor programme** | Programme availability, application prerequisites, qualification/requalification rules, status transitions, limits, and programme text references. | Validate incompatible thresholds, periods, and status effects; preview affected accounts and open applications. Approval by authorised business owner; no applicant becomes operational merely by application approval. | Operations/compliance may draft; designated independent approver activates. Log policy version and impacted accounts. Client programme rules and backend eligibility service required. |
| **C. Referral and cashback** | Attribution window/precedence, referral depth and conditions, qualifying events, percentages or fixed amounts, caps, holding/reversal rules, payout eligibility and schedules. Values may remain unconfigured. | Require client Finance approval, effective dating, version binding to each earning, boundary tests, exposure/impact estimate, and independent approval. Never recalculate historical entries silently. | Draft by designated operations/finance maker; independent finance/admin approver per approved policy. Log before/after, reason, version and impacted ledger/payout references. Payout provider and server ledger required. |
| **D. Delivery and fulfilment** | Service zones, address eligibility, methods, tariffs, pickup locations/hours, carrier mappings, dispatch/return options, free-delivery rules and service notices. | Validate overlapping zones, missing destination coverage, units/currency, effective periods, pickup availability and orders already quoted. Price-affecting changes require dual approval. | Logistics/operations editor; independent commercial approver for charges. Log tariffs, zones, carrier changes, coverage impact. Courier APIs/contract and address/quote service required. |
| **E. Tax** | Tax jurisdictions, inclusive/exclusive treatment, product/order applicability, rates, exemptions, rounding, effective dates, reporting codes. | No default rate is inferred. Require documented tax authority/accounting approval, test cases and independent authorization. Snapshot calculation inputs/outputs per order. | Restricted finance editor/approver (exact roles TBD). Log rate/rule version and affected transactions. Tax/legal approval and server calculation required. |
| **F. Payment methods/settings** | Enablement by channel/region, display labels, allowed currencies, operational instructions for manual methods, timeout/reconciliation policy, provider connection references. | No provider or production credential is selected by this specification. Validate provider readiness, webhook signature configuration, idempotency, fallback/reconciliation process and test/live mode before enablement. Secrets never returned to client. | Finance/admin and restricted integration operator; independent approval to go live. Log changes and connection test outcomes, not secret values. Gateway merchant account, backend, webhooks and provider approval required. |
| **G. KYC and verification** | Required document types, applicant segments, accepted formats, verification stages, expiry/review rules, evidence retention and eligibility effects. | Require compliance/legal approval, retention and deletion policy, access review, upload/virus and file-size controls, and test that rejection/correction does not activate accounts. | Compliance editor/reviewer; independent approval for policy changes. Log policy version, status and reviewer action, not document contents. Secure private object storage, server authorization, and applicable compliance interpretation required. |
| **H. CRM and integrations** | Provider selection, endpoint/environment, credentials reference, field mapping, event subscriptions, retry/backoff, conflict resolution, dead-letter handling and sync enablement. | Validate mapping against schemas, test connection, protect secrets, prevent duplicate event processing, define source of truth per field, and require explicit activation. A CRM outage must not invalidate orders or payments. | Restricted integration administrator; secrets manager access limited to service identity. Log configuration version, health, event IDs, errors and retries without credentials/PII. DuceCRM entitlement, API details and backend integration required. |
| **I. Customer support** | Categories, queues, assignment rules, priorities, SLA calendars, escalation targets, operating hours and closure/reopen policy. | Validate category/queue ownership, business-calendar behavior, escalation path and customer-visible text. SLA values are not set here. Test routing with synthetic tickets. | Support lead drafts; operations/admin approver activates. Log changes, assignments, response/resolution events and policy version. Notification service and potentially CRM integration required. |
| **J. Notifications/templates** | Event triggers, channels, localized templates, sender profiles, retry/expiry rules and opt-out behavior. | Validate required variables, length/provider constraints, link safety, consent and preview examples. Approval before use; secret sender credentials remain server-side. Maintain version used per delivery. | Content/support editor drafts; designated communications approver activates. Log template version, recipient reference, delivery result and provider ID with PII minimized. SMS/email provider and consent policy required. |
| **K. Website content and legal policies** | Pages, articles, legal notices, banners, media alt text, SEO metadata, publication time and revision status. | Draft/review/publish/withdraw workflow; legal copy must be supplied/approved by client counsel. Validate links, accessibility metadata and current terms references. Preserve prior published version. | Content editor drafts; legal/business owner approves relevant content. Log content versions and publish/withdraw reason. Approved copy, media rights and CMS/media backend required. |
| **L. Roles, permissions and security policies** | Staff invitation, role definitions from an approved catalog, capability grants, scopes, account state, session/MFA policies, recovery and revocation. | Permission changes require stronger authentication and independent approval as defined by policy; prevent last active Super Admin lockout and self-privilege escalation. Changes revoke or refresh sessions according to policy. | Super Admin/security administrators; sensitive changes require a separate approver. Immutable log includes old/new grants, actor, approver, target, reason and session revocation result. Production identity provider and server-side authorization required. |
| **M. General business settings** | Legal business identity/contact details, locale/time zone, base currency, supported channels, branding/media references, operational contacts, feature availability and maintenance messages. | Required fields and format validation; effective dates and dependency checks; legal identity/policy changes require appropriate approval. | Scoped admin/content roles; log before/after and approval. Official business values and hosting/configuration services required. |

### 3.3 Configuration screen experience

Proposed Centre entry point `/admin/configuration` is a new route (not a canonical PRD screen today). It provides the readiness overview, domain navigation, active/candidate versions, validation and impact previews, review queue, scheduling, history, rollback and audit links. Sensitive values are masked. Access-denied, read-only, empty/unconfigured, validation, conflict, failed activation and recovery states are first-class.

**Readiness dashboard.** Provide one row per applicable domain and scope across all A–M configuration domains in §3.2. See G-24 in the [Functional Gap Register](./NATURE_FIELD_FUNCTIONAL_GAP_REGISTER.md#32-g-24-readiness-coverage-and-ownership) for domain sources and ownership. Each row shows its owner, affected workflows, last update and a permission-aware link to the owning editor or review workspace. Report these dimensions separately:

| Dimension | What to show |
|---|---|
| Missing information | Required fields, records or evidence not supplied; separate optional and policy-exempt items. |
| Configuration completeness | `Unconfigured`, `Incomplete`, `Invalid` or `Complete`, using the current schema and required dependencies; completeness is not approval. |
| Approval state | Candidate revision and its review state, including feedback visible to the viewer. |
| Activation status | Effective version, candidate schedule and affected scope; a newer draft does not make a still-valid active version inactive. |
| Integration health | Last checked time and environment; distinguish not applicable, not configured, not checked, healthy, degraded, unavailable and stale/unknown. A successful test does not enable a connection or approve policy. |

Show blocking versus advisory issues and the next action without exposing restricted values or records. If a source cannot be reached, mark its status unknown or stale rather than treating it as complete.

### 3.4 Relationship to operational administration

The Centre owns readiness, cross-domain configuration governance, shared review and lifecycle controls. Operational modules own their domain editors and day-to-day records. Link from the Centre to the owning module and back to the relevant readiness item; do not duplicate editors, records or permission rules.

| Module | Operational responsibility |
|---|---|
| Commerce | Catalogue, variants, media, offers and inventory records. |
| Order Operations | Order processing, fulfilment, tracking, cancellations, returns and delivery exceptions. |
| People & Access | Staff profiles, invitations, assignments, recovery and sessions. |
| Distributor Operations | Applications, account activation, KYC review, eligibility and referral disputes. |
| Finance | Payment verification and reconciliation, refunds, cashback ledger and payout operations. |
| Customer Support | Ticket queues, assignments, conversations and escalation. |
| Content & Marketing | Website content, legal publication, merchandising and notification templates. |
| Governance | Approval oversight, cross-domain audit, and restricted integration administration and health. |

These are proposed navigation and ownership boundaries, not approved routes or permission grants. A user able to process an order, review KYC or resolve a ticket does not automatically gain permission to edit the governing policy.

## 4. Product lifecycle management

### 4.1 Separate records and ownership

Treat three related domains independently:

1. **Product information:** identity, approved copy, category, ingredients/composition, benefits/claims, usage, safety, regulatory references, media, SEO, and publication state.
2. **Commercial offer/pricing:** SKU/variant-specific price by channel/market, currency, effective period, tax treatment reference, promotions and wholesale terms if approved.
3. **Inventory operations:** location, on-hand/reserved/available quantity, movements, stock status, replenishment references, and reconciliation.

Use stable product and variant IDs. Orders store immutable snapshots of name, SKU, selected variant, price, discounts, tax/shipping calculation references and relevant policy versions. Do not treat price or stock as product description fields.

### 4.2 Product authoring fields and lifecycle

The editor must support:

- Product identity: internal ID, canonical name, slug, brand, category/subcategory, collections, status and owner.
- Content: short/long description, approved benefits/claims, usage steps, precautions, audience/suitability tags, ingredients/composition with display order, and claim/regulatory evidence references.
- Compliance: jurisdiction, registration/notification identifiers, evidence attachment reference, reviewer, approval date, expiry/review date, and claim restrictions. Actual values require client-supplied approved data.
- Media: multiple assets, captions/alt text, role (primary/gallery/lifestyle), ordering, crop/preview, rights/source, validation status and version. Binary media belongs in managed object storage, not localStorage.
- Variants/SKUs: variant ID, SKU/barcode where applicable, size/format/unit, attributes, market/channel availability and links to independent offers and inventory.
- Search/merchandising: SEO title/description, canonical URL, keywords, related products and featured flag.
- Audit and workflow: editor, reviewer, change reason, field diff, timestamps and published version.

**Proposed lifecycle:** `Draft` → `In review` → `Approved` → `Scheduled` (optional) → `Published`; subsequent edits create a new draft. A published item can be `Unpublished`/hidden or `Archived` under permission and dependency checks. Archive preserves historical order snapshots and cannot remove referenced transaction records. Deletion is restricted to unused drafts or is implemented as a reversible archive; hard deletion requires an approved retention policy and referential-integrity check.

Publication checks required fields, approved claims/regulatory fields, usable media/alt text, at least one valid offer when purchase is enabled, and valid availability. A product can be published as informational only if business policy allows it; availability/purchasing remains separately controlled.

#### Product media operations

- Upload multiple images in one selection. Show per-file progress, validation and processing state; allow cancellation and retry of individual failures without duplicating successful assets. A failed batch item must not change the published gallery.
- Validate allowed type against actual file contents, dimensions, size, checksum, and scanning rules on the server. Show actionable rejection reasons. Only processed, approved-for-use assets may be attached for publication.
- Preview gallery and thumbnail crops before saving. Store the original and versioned crop/derivative separately; changing a crop must not overwrite the original. Support explicit primary image selection and keyboard-accessible gallery reordering. Prevent publication without a valid primary image where required.
- Replace or remove an image in the draft gallery, preview the result and require a valid replacement primary if the current one is removed. Unlinking is distinct from deleting the underlying asset. Retain assets referenced by other products, variants, or supported historical versions; enforce rights, retention and reference checks before any purge.
- Reuse authorised assets from a media library by ID/version. Store product/variant media associations, order, crop, captions and alt text separately from the binary; a variant may have its own media without changing its offer or inventory. Log upload, reuse, crop, primary/order changes, replacement and removal with actor, time and version. Published versions keep their pinned assets until a new version is published.

### 4.3 Inventory movement and reconciliation

Do not silently overwrite stock. An inventory movement record includes product/variant, location, movement type, signed quantity, prior/resulting balance, actor, timestamp, reason, external/source reference, and correlation ID. Candidate movement types include receipt, reservation, release, shipment, customer return, damage/write-off, transfer and count reconciliation; final types and approval thresholds are operational decisions.

Use atomic, server-side availability checks and reservations to avoid overselling. Order payment and stock allocation must be coordinated with idempotent retry/compensation behavior. Adjustment permissions and independent approval are required for material write-offs or reconciliations. Report stock discrepancies and failed movements for resolution.

### 4.4 Current implementation boundary

`src/types/index.ts` has basic product/variant fields and the `illustrativePriceNgn` label; `SC-046` currently toggles publication/stock and edits a variant price/quantity via the mock service. The repository does not evidence create/delete product authoring, full compliance review, SKU matrix management, media upload/storage, versioned publication, separate offer records, or an inventory movement ledger. These are proposed extensions, not implemented product capabilities.

## 5. User, role, and access management

### 5.1 Proposed Super Administrator capabilities

An authorised Super Administrator can invite staff, view invitation state, resend/revoke an invite, assign an approved role and scope, change grants, activate/suspend/deactivate an account, initiate recovery, revoke sessions, inspect security/activity logs, and review permission history. Account state is distinct from invitation state. The user establishes their own credentials through a secure, expiring, single-use server-side invitation; staff credentials are never visible to admins.

The proposed People & Access staff detail shows identity/contact fields permitted to the viewer; account status and activation time; assigned roles, scoped grants and effective permissions; invitation history (requested, delivered or failed, expired, revoked or used); recovery status; last successful sign-in (or `Never signed in`/`Unknown`); active sessions; and administrative activity. Keep account, invitation, recovery and session states distinct. An administrator may initiate recovery, but the staff member completes it through the identity provider; do not display credentials, recovery links or tokens. Resending invalidates the prior invite. Authorised administrators can revoke an individual session or all sessions; show pending or failed revocation separately from confirmed revocation. Activity distinguishes actions by the staff member from administrative actions targeting them, with actor, outcome, reason and before/after grant or status references.

### 5.2 Permission model and controls

Use server-enforced capability permissions scoped by resource and action, with role templates and exceptional grants only where approved. The UI may display an understandable matrix but must not be the enforcement point. Proposed permission areas: orders/payments, catalogue/content, customer/support data, applications/distributors, KYC records, referral/cashback ledger, financial approval/payout, configuration domain, staff/security administration, reports/exports, and audit.

Controls:

- Least privilege, periodic access review, separation of maker and approver, MFA/step-up authentication for sensitive actions, secure recovery, rate limiting, and session expiry policies.
- A Super Admin cannot delete/deactivate/demote the final active Super Admin; prevent self-approval and privilege escalation.
- Role/grant changes require reason and, where policy requires, independent approval; terminate or re-evaluate existing sessions immediately.
- Session revocation reports success/failure and target session scope; do not claim remote revocation in demo mode.
- Audit invitation, activation, role/grant changes, status changes, recovery, failed authorization, session revocation, and sensitive exports.

### 5.3 Evidence and boundary

Current code contains four demo staff role labels/predicates and `SC-059` staff list/invite/status actions. Demo sessions and guards are client-side and accept demo credentials; they are not production authentication or authorization. Granular configurable grants, verified invitation delivery, credential recovery, MFA, remote session revocation, and production security audit are not evidenced.

## 6. Distributor application, account activation, and eligibility

Keep the following independent state dimensions; do not collapse approval into an active account:

1. **Application:** `Draft` (if supported), `Submitted`, `Pending review`, `Correction requested`, `Approved`, `Declined`, `Withdrawn`.
2. **Provisioning/invitation:** `Not provisioned`, `Provisioning pending`, `Invite sent`, `Invite expired`, `Invite revoked`, `Activated`, `Provisioning failed`.
3. **Account access:** `Not created`, `Active`, `Suspended`, `Deactivated`; sign-in/recovery is separate from application status.
4. **KYC:** `Not submitted`, `Pending review`, `Correction requested`, `Approved`, `Rejected`, `Expired` where approved policy requires.
5. **Commercial eligibility:** `Not eligible`, `Pending requirements`, `Eligible`, `Restricted`, `Suspended`; computed server-side from approved criteria and effective policy version.

Journey: submit validated application and reference → review with reasoned approve/correction/decline → on approval provision a separate account and send invitation → applicant establishes credentials and accepts approved terms → complete required KYC → authorized reviewer approves/corrects/rejects → server evaluates all operational criteria → grant only permitted workspace/actions. Application approval alone never activates credentials, approves KYC, or establishes payout/order/referral eligibility.

Administrative views must show each dimension, evidence and next action separately. Applicant-facing status view and notifications disclose the current actionable state without exposing reviewer-only data. Expiry/resend limits and terms acceptance requirements remain decision-dependent.

Handle duplicates, invalid sponsor references, invite delivery failure/expiry, applicant email change, correction/resubmission, KYC upload rejection, appeal where policy provides, account suspension/reactivation, incomplete approval, and notification failure. Audit every decision, state transition, invitation action, and eligibility evaluation with the policy version and actor.

**Current boundary:** `SC-008`, `SC-029`, `SC-048`, `SC-049`, and KYC screens support portions of application review/correction, demo status, KYC metadata and account toggles. Application review does not evidence the separate invitation/password activation pipeline; demo auth is not tied to such provisioning; KYC/eligibility transitions are not a complete authoritative state machine.

## 7. Customer and distributor support

### 7.1 Ticket record and lifecycle

Each ticket should include immutable reference, requester/account and channel, subject, approved category, priority, related order/application/account, created/updated timestamps, assignment and team, SLA policy/version and due times, status, messages, attachments, resolution code, and audit history.

Proposed statuses: `New`, `Open`, `Assigned`, `Awaiting customer`, `Awaiting internal/provider`, `Escalated`, `Resolved`, `Closed`, `Reopened`. A ticket can transition only through valid, permissioned actions; customer responses may reopen a closed ticket according to approved policy.

Every message has author, timestamp, visibility (`customer-visible` or `internal-only`), body and attachment references. Internal notes must never serialize into customer API responses. Attachments require size/type checks, malware scanning, private storage, access checks, retention rules, and safe download links.

### 7.2 Customer/distributor experience and support operations

Customer/distributor can submit a request, choose from configured categories, associate an order/application if relevant, attach allowed files, receive a reference, view their own ticket list and full public history, respond, and see status/next steps. No cross-account lookup by guessable reference alone.

Authorised agents can filter/search by status, priority, category, SLA risk, channel and ownership; claim/assign/reassign; add internal notes; send public replies; request missing information; escalate; resolve/close/reopen; and inspect a chronological communication and audit timeline. Queue views expose only data permitted by role.

SLA clocks use configured calendars/time zones and pause conditions, if approved. Escalations notify configured recipients and remain visible when delivery fails. No example response-time targets become active defaults.

**Current boundary:** `SC-003` and `SC-043` create local support records; customer/admin pages show limited ticket summaries/counts and the demo records a CRM-unverified warning. `SupportTicket` currently contains one message and a small status union. There is no evidenced ticket conversation, assignment/reassignment, internal/public notes, attachment workflow, SLA engine, admin support queue, or live CRM integration. A proposed `/admin/support` is a new route and scope candidate, not an existing canonical screen.

## 8. Operational workflows across portals

The [end-to-end journeys](./NATURE_FIELD_END_TO_END_JOURNEYS.md) detail customer account controls, ongoing distributor operations, fulfilment handoffs, consequential configuration changes, exception ownership and report/export flows. These are proposed target behaviours, not evidence of implementation or approval. See G-26 for the customer account lifecycle gap; G-09 remains the staff lifecycle.

| Workflow | Target end-to-end behavior and controls | Current evidence / boundary |
|---|---|---|
| **Orders and checkout** | Server revalidates catalog, offer, eligibility, inventory, delivery, tax, discounts and totals; creates an idempotent order with immutable snapshots and clear payment/fulfilment states. Support guest/account rules only when approved. | Demo cart and checkout persist via mock service with simulated outcomes. No authoritative API, concurrency control, server quote, tax engine or production guest/eligibility policy. |
| **Payment verification/reconciliation** | Separate initiation, pending, verified, failed, expired, reversed and refunded states as required by provider. Verify signed callbacks server-side, reconcile provider settlement/manual transfers, deduplicate events, and expose exception queue with evidence and audit. | Checkout has a demo outcome selector and admin can mark payment simulated. No live gateway, webhook, settlement feed or financial reconciliation service. Provider/methods remain unselected pending decisions. |
| **Fulfilment and delivery exceptions** | Reserve/allocate stock after authoritative payment/business rule; pick/pack, carrier/waybill, dispatch timestamp, tracking events, delivery confirmation, loss/delay/failed delivery and customer notification; support retry/exception ownership. | Admin can transition order status; no evidenced carrier, waybill, package, tracking integration or automated notification. |
| **Cancellation, returns, exchanges, refunds** | Customer requests against eligible order/lines; policy-version check; review and return authorization; receipt/inspection; approve/decline/exchange/refund; provider confirmation; reverse inventory and related cashback exactly once; customer-visible outcome. | Demo admin cancellation/refund requires an audit reason and can reverse linked cashback in mock state. No customer return workflow, inspection, exchange, refund provider or reconciliation. |
| **Inventory** | Movement ledger, reservation/release, receipts, transfers, adjustments, reconciliation, low-stock alerts and permissions. | Quantity is a mutable field; no ledger or backend inventory authority. |
| **Distributor referrals/attribution** | Server records immutable referral source and policy version, validates sponsor graph and attribution window, exposes privacy-scoped summaries, and supports documented dispute intake/review/appeal. | Demo sponsor validation/cycle guard and scoped referral views exist. No authoritative attribution service, dispute workflow or approved policy values. |
| **Cashback and payout** | Generate provisional earning only from eligible verified events; evaluate versioned rules; hold/approve/reverse with reasons; reconcile payable balance and payout; preserve adjustment lineage and idempotency. | Seed/mock ledger statuses and approval/reversal interactions exist; amounts are illustrative. No approved calculation policy or payout provider/service. |
| **CMS publication** | Content versions move through draft/review/scheduled/published/withdrawn; legal pages need appropriate approval; preview, publish, rollback, SEO and audit. | `SC-058` edits a content summary/status on mock data. No rich content versioning/scheduling or publication service. |
| **Notifications** | Event/outbox-based delivery with template version, consent, retry, provider receipt, redaction and delivery logs; business transaction stays valid if notification service is down. | No delivery provider or notification engine is evidenced. |
| **Reports and exports** | Role-scoped reports with documented source, time zone, policy definitions and reproducibility; export fields/minimization, authorization, audit and large-job handling. | Current sales summaries and CSV-style screen concepts use in-memory demo state; no backend reporting/export pipeline evidenced. |
| **Administrative audit/system activity** | Server-side append-only event trail, correlation across services, tamper controls, retention/access policy, redacted secrets/PII, searchable filters, failed action visibility and operational health. | `SC-060` displays mock audit/storage diagnostics; browser storage is mutable and not an immutable production audit store. |

Do not use a successful route response or a rendered screen as evidence that any of these workflows is complete. End-to-end acceptance criteria are in `NATURE_FIELD_FUNCTIONAL_GAP_REGISTER.md` and `NATURE_FIELD_END_TO_END_JOURNEYS.md`.

## 9. Service and integration boundary

### 9.1 Frontend contracts

Existing contracts in `src/services/contracts.ts` cover demo authentication, catalog mutations, orders, application/KYC onboarding, cashback transitions, customer profile/addresses, support submission, CMS updates, staff invitation/status and reset. Keep page-level consumers independent from adapter implementations. As approved scope is implemented, add typed contracts only for bounded domains actually needed, for example configuration, full product lifecycle/media, inventory, support operations, payment reconciliation, notification delivery status, and staff/session administration.

Contracts should describe business operations and typed outcomes, not expose storage schemas or vendor SDKs. Define stable IDs, pagination/filtering, optimistic concurrency/version tokens, validation errors, authorization errors, retryable provider failures, and idempotency keys for mutations. API payloads must be runtime-validated at trust boundaries.

### 9.2 Production service ownership

Production backend must own identity and authorization; configuration versioning/activation; catalog, offers and inventory; tax/delivery quotes; order/payment/refund state; onboarding/KYC eligibility; referral/cashback ledger and payouts; support records and private files; CMS publication; notifications; integrations; and audit. The frontend receives only permission-scoped data and short-lived references. Secrets are injected into backend services from managed secret storage.

DuceCRM is not verified as configured. Confirm vendor contract/API tier, credentials, mapping, data ownership, retry/dead-letter and privacy requirements before integration. Provider failure must not silently lose a support request or make an accepted order invalid; durable outbox/reconciliation behavior is required.

### 9.3 Integration administration

Provide a restricted Governance workspace for each approved provider/environment pair. Store provider, environment, endpoint, secret reference, required setting checklist, mapping version and enabled event subscriptions. Isolate test and production credentials, data and queues. Credential onboarding and rotation use an authorised server-side secret-management flow; configuration reads, audit logs, exports and error payloads expose only redacted metadata and never raw credentials.

Administration interfaces for CRM, payment, courier, notification and storage must support incomplete drafts before a provider or credentials are available. Accept frontend configuration workflows separately from durable backend administration and verified live operation. An incomplete draft cannot run connection tests, enable a connector or process live work until the applicable inputs and approvals are present.

- **Configure and test:** Check required settings independently of connection health. Validate mappings for required fields, allowed data, direction and ownership; validate subscriptions against supported events and provider entitlements. Run an authorised, non-mutating connection test for the selected environment. Show time, result and redacted reason; do not enable sync or move production data as part of a test.
- **Enable, disable and reconnect:** Require approved settings, valid mappings/subscriptions, a current successful check for the candidate configuration and an explicit enable action. Disable stops new provider sends; keep queued/in-flight work visible and handle it under the approved drain/hold policy. On expired credentials or lost connectivity, show degraded/disconnected status, preserve durable work, then reauthorize/rotate and retest before an authorised resume. Reconnection does not implicitly enable a disabled integration.
- **Observe and retry:** Show environment, event/reference, mapping version, time, attempt count and outcome in sync history. Separate retryable errors from permanent failures requiring intervention. Permit scoped retry or reconciliation with idempotency and audit; do not silently overwrite business records or resend already-completed events. Audit configuration, connection tests, mapping/subscription changes, enable/disable, reconnect and retries without secrets or unnecessary PII.

## 10. Implementation planning (Stage B; not authorization to implement)

The specification is the Stage A deliverable. The following is an ordered planning baseline only; obtain review and approval before implementation.

1. **Resolve governance and decisions:** Confirm business owners, contractual scope, canonical additions/routes, production roles/approvers, legal/regulatory sources, integration vendors, retention and environments. Keep unapproved domains unconfigured.
2. **Production foundation:** Select backend/database, identity/MFA, server authorization model, audit/event/outbox strategy, file storage, secret manager, API conventions, observability and deployment controls. Define migration/rollback and threat/privacy review.
3. **Domain models and contracts:** Configuration/version and approval; product/content/media; offer/pricing/tax; inventory movement; distributor application/provisioning/KYC/eligibility; support ticket/messages; order/payment/fulfilment/refund; referral/cashback/payout; staff/security; notification and audit.
4. **Configuration Centre and access control:** Implement readiness states, policy editors, validation/diff/dependency checks, maker-checker, scheduling, activation/rollback and audit. Begin with non-financial general/content settings only if independently approved; do not turn on unapproved rules.
5. **Operational lifecycles:** Product/offer/inventory and publishing; application/invitation/eligibility; ticket operations; order/payment/reconciliation/fulfilment/returns; referral/cashback/payout. Respect dependency order and persist policy-version references.
6. **External providers:** Integrate approved identity, payment, courier, email/SMS, private storage and CRM adapters behind server interfaces with sandbox testing, retry/idempotency and reconciliation.
7. **Migration and release:** Map demo seed fields to approved production records, label/discard illustrative data, perform access/retention checks, staged rollout, monitoring, recovery drills and operational training.

### Minimum acceptance gates

- No client-side authority for authentication, permissions, money, payment, KYC or eligibility.
- Unconfigured required settings block dependent production actions with actionable, non-misleading notices; demo values cannot activate accidentally.
- Configuration edits are validated, versioned, diffed, approved independently where required, effective-dated, dependency-checked and rollback-capable; audit is complete.
- Role tests cover allowed/denied access at both API and UI, least privilege, self-approval, session revocation and last-Super-Admin protection.
- Product and inventory tests cover immutable order snapshots, publication prerequisites, concurrent stock, movement accounting and archive references.
- Onboarding tests prove approval, provisioning, invitation, activation, KYC and eligibility remain separate, including retries, expiry, corrections and failures.
- Support tests prove public/internal visibility isolation, assignment, SLA/escalation, attachments and authorization.
- Payment/order/refund tests cover duplicate/out-of-order callbacks, reconciliation, failure recovery, refund idempotency and cashback/inventory compensation.
- Integration outage, notification failure, audit failure, export permission, privacy/retention, accessibility, responsive behavior and production observability are tested.

| Refinement | Additional acceptance criteria (UI and service/API) |
|---|---|
| Configuration lifecycle (§3.1) | Exercise every operation with allowed and denied roles. Verify cloning strips approval/schedule/credential bindings; rejection preserves the reviewed revision; self-approval and stale activation fail; failed scheduled validation leaves the effective version unchanged. Deactivate and roll back without rewriting a transaction snapshot. Delete an eligible disposable draft, but deny deletion of a submitted or referenced revision; verify audit outcomes. |
| Readiness (§3.3) | Seed each listed domain with cases for missing, invalid, complete but unapproved, approved but not active, and active with an unhealthy provider where applicable. Verify independent statuses, actionable links and restricted-data filtering. Simulate an unavailable source; it must show unknown/stale and never report a false pass. |
| Product media (§4.2) | Upload a mixed valid/invalid batch; verify per-file progress, rejection, cancellation and retry. Set primary, reorder, crop and preview in draft; publish and verify only the approved gallery changes. Reuse an asset, unlink it from one product and deny purge while another reference exists. Verify unauthorised mutations fail and history records changes. |
| Integration administration (§9.3) | Verify incomplete or invalid settings block enablement; a passing test leaves enablement unchanged; expired credentials cause a visible failure without data loss. Disable, reconnect, retest and resume in the correct environment. Retry a failed event without duplicated effects; verify permission checks and no credentials in reads, logs or exports. |
| Staff administration (§5) | Exercise invite delivery failure, expiry, resend and activation; verify account status and invitation history remain distinct. Test recovery without exposing secrets, last sign-in reflection from identity events, role/scope recalculation, individual and all-session revocation, provider failure reporting, denied access and audit of both actor and target. |
| Admin information architecture (§3.4) | Navigate from readiness to each owning workspace and back with an authorised role. Confirm the linked editor writes to the same authoritative record, operational access alone cannot change policies or grant approvals, restricted links expose no data and direct access is denied, and failed domain loads do not misrepresent readiness. |

## 11. Unresolved decisions and references

Continue to track OD-01–OD-18 in [OPEN_DECISIONS.md](./OPEN_DECISIONS.md); illustrative rates, provider names, deadlines and role patterns are not approved values. The refinement adds questions to existing decisions for lifecycle/retention, readiness ownership, media policy, staff identity administration and integration operations. No numerical values, document requirements, providers, terms, role entitlements or effective dates are authorised by this document.

## 12. Evidence reviewed

This specification is grounded in the 2026-11-24 repository snapshots of `PROJECT_STATE.md`, `SCREEN_COVERAGE.md`, `OPEN_DECISIONS.md`, `QA_REPORT.md`, `PROJECT_GOVERNANCE.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, ADR-001–ADR-004, `src/services/contracts.ts`, `src/services/storage.ts`, `src/types/index.ts`, `src/domain/permissions.ts`, `src/services/mockBusinessService.ts`, `src/app/AppStateContext.tsx`, `src/App.tsx`, and the relevant commerce, distributor and admin page modules. Verification claims remain limited to the evidence recorded in `QA_REPORT.md` and `PROJECT_STATE.md`; no new application behavior is claimed.
