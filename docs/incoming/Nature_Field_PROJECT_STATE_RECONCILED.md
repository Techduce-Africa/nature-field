# Nature Field — Project State & Verification Register

> **Last updated:** 2026-11-25  
> **Current Delivery Stage:** **Product experience reconciliation + verified local connected foundation** (React/Vite demo experience retained; PostgreSQL/Express connected staff-and-draft slice verified locally; full business-domain integration and customer stage approvals remain outstanding).  
> **Governance Status Scale (`PROJECT_GOVERNANCE.md` §7):** `Not started` | `In progress` | `Implemented — unverified` | `Verified` | `Blocked` | `Deferred` | `Out of scope`

---

## 1. Executive Summary of Current State

- **Commercial Visual & Product Elevation**: All customer-facing and partner-facing interfaces have been stripped of internal development screen IDs (`SC-001` through `SC-060`), scope markers (`Scope A/B/E/X`), and prototype annotations. Interfaces now use natural, high-polish commercial language while maintaining canonical SC identifiers internally for engineering traceability.
- **60 Canonical Screens Connected (`SC-001`–`SC-060`)**: 53 baseline (`E`/`B`) screens + 7 segregated Optional Extension (`X`) screens (`/extensions/*`), routed via declarative route tables and `<RoleGuard>` in `src/App.tsx`.
- **Isolated Demo Authentication & Duty Separation**: Customer (`/account/auth`), Distributor (`/distributor/auth`), and Staff/Admin (`/admin/auth`) support any non-empty identifier + password in Demo Mode alongside 1-click persona switching via `DemoControlDrawer.tsx` and explicit `Demo Logout`. Internal staff roles (`ops_staff`, `kyc_reviewer`, `finance_reviewer`, `admin`) enforce duty separation across Admin screens. **Frontend UX simulation only — not production security.**
- **Centralised Service Layer & Versioned `localStorage` (`nf.v2.*`)**: All business mutations route through `LocalStorageMockAdapter` (`src/services/mockBusinessService.ts`) and `DemoAuthAdapter` (`src/services/demoAuthService.ts`), backed by `src/services/storage.ts` (`version: 2`, key sanitization excluding passwords/secrets/card fields/raw KYC files, JSON corruption fallback, and `Reset Demo Data` in `SC-060` and `DemoControlDrawer`).
- **Exception-First Triage Dashboards & Responsive Tables**: `SC-044` Admin Dashboard and `SC-030` Distributor Overview elevate priority exception queues (`TriageQueuePanel`) paired with accessible inline SVG charts (`SvgOrderChannelTrendChart`, `SvgCashbackDistributionChart`), while primary Admin/Distributor tables include responsive mobile card layouts (`< md`).
- **Persona & Data Scoping Fixed**: Distributor portal views (`SC-030`, `SC-034`, `SC-036`, `SC-038`–`SC-040`, `SC-042`, `SC-043`) dynamically scope to `activeDistributor` (`dist-001` Chidinma Active, `dist-003` Hauwa Pending KYC, `dist-004` Bolanle Suspended), and `SC-047` aggregates distinct retail buyers (`aggregateDistinctCustomers`).

---

## 2. Screen Implementation Status Register (Summary by Experience)

*Using `PROJECT_GOVERNANCE.md` §7 taxonomy based on code inspection, unit tests, TypeScript check, production build, and Playwright verification.*

### A. Public Website (`SC-001`–`SC-014` & Utility `/screen-map`)
- **Verified:** `SC-001` Home (desktop `1440x900` & mobile `390x844`, clean 3-zone header without top switcher bar, zero image/overflow/console errors), `/screen-map` (`ScreenMapPage` 60-screen register with fixed demo slugs `/shop/category/Hair%20Shampoo` & `/product/hair-revitalizing-shampoo`).
- **Implemented — functional & type-checked (spot browser checked where linked):** `SC-002` About Us, `SC-003` Contact (async mutation + `InlineErrorAlert`), `SC-004` Help, `SC-005`–`SC-007` Distributor Opportunity/How-It-Works/FAQ, `SC-008` Distributor Application (active sponsor code check + async error feedback), `SC-009` Blog, `SC-010` Article Detail (`NotFoundRecovery` on unknown slug), `SC-011`–`SC-014` Policy templates (`[TBC]` client review required).

### B. E-Commerce Storefront (`SC-015`–`SC-021`)
- **Verified:** `SC-015` Shop, `SC-016` Category (`/shop/category/Hair%20Shampoo` verified in Playwright), `SC-017` Product Detail (`/product/hair-revitalizing-shampoo` verified; `NotFoundRecovery` for invalid slugs), `SC-019` Cart, `SC-020` Checkout (persona-aware channel, role warning, async `placeOrder`, `InlineErrorAlert`), `SC-021` Order Confirmation (verified persisted across `page.reload()` and cleared cleanly on `Reset Demo Data`; `NotFoundRecovery` on unknown refs).
- **Implemented — functional & type-checked:** `SC-018` Search (`/search`).

### C. Customer Account Portal (`SC-022`–`SC-028`)
- **Verified:** `SC-022` Login/Register (`DemoAuthCard`), `SC-023` Account Overview (`RoleGuard` enforced; Active/Latest Delivery Tracker, 1-click Reorder CTA, Customer Enquiries card; Demo Logout verified).
- **Implemented — functional & type-checked:** `SC-024` Orders, `SC-025` Order Detail (`NotFoundRecovery` + Reorder), `SC-026` Profile (persisted), `SC-027` Addresses (persisted), `SC-028` Password Recovery (Demo notice preserved).

### D. Distributor Centre (`SC-029`, `SC-030`, `SC-034`–`SC-040`, `SC-042`–`SC-043` Baseline; `SC-031`–`SC-033`, `SC-041` Optional `X`)
- **Verified:** `SC-030` Distributor Overview (`RoleGuard` enforced; scoped to `activeDistributor` including `dist-003` Hauwa Musa `NF-D-128` Pending KYC banner, `TriageQueuePanel`, and `SvgCashbackDistributionChart`), `SC-040` KYC Verification (verified desktop layout & scoped KYC feedback).
- **Implemented — functional & type-checked:** `SC-029` Application Status (applicant correction resubmission flow), `SC-034` Distributor Orders (scoped to `activeDistributorOrders` + mobile cards), `SC-035` Order Detail (`NotFoundRecovery`), `SC-036` Referrals (active distributor code), `SC-037` Referral Detail (`NotFoundRecovery`), `SC-038` Cashback & `SC-039` Cashback History (scoped `activeDistributorCashback`), `SC-042` Distributor Profile (editable `businessPhone`/`channelNote`), `SC-043` Support (scoped `activeDistributorTickets`).
- **Segregated Optional Extensions (`X`) — Out of Baseline Scope:** `SC-031` Wholesale Shop, `SC-032` Wholesale Product (`NotFoundRecovery`), `SC-033` Bulk Cart, `SC-041` Resources.

### E. Business Administration Console (`SC-044`–`SC-049`, `SC-052`–`SC-056`, `SC-058`–`SC-060` Baseline; `SC-050`, `SC-051`, `SC-057` Optional `X`)
- **Verified:** `SC-044` Admin Dashboard (`RoleGuard`, Priority Exception Triage Queue, `SvgOrderChannelTrendChart`, `SvgCashbackDistributionChart`, Recent Audit preview), `SC-045` Admin Orders (mobile responsive cards verified; audit reason validation covered in unit tests), `SC-055` KYC Review & `SC-059` Users & Roles (duty separation tested: blocked for `ops_staff`, permitted for `admin`), `SC-060` Audit & Storage Health (mobile responsive layout verified; search, storage diagnostics, `Reset Demo Data`, `Simulate Next Write Error`).
- **Implemented — functional & type-checked:** `SC-046` Products (`updateProductVariant` + publish toggle + mobile cards), `SC-047` Customers (`distinctCustomers` aggregation verified in unit tests + mobile cards), `SC-048` Applications Review (inline validation error preserved inside modal), `SC-049` Distributor Accounts (audit reason + mobile cards), `SC-052` Referral Hierarchy & Anti-Cycle Guard, `SC-053` Cashback Ledger (chart + mobile cards), `SC-054` Cashback Approvals (Finance Reviewer duty-separated + audit reversal reason), `SC-056` Sales Reports (SVG chart), `SC-058` Content CMS (editable draft summary & status).
- **Segregated Optional Extensions (`X`) — Out of Baseline Scope:** `SC-050` Wholesale Rules, `SC-051` Bulk Orders, `SC-057` Distributor Activity Reports.

---

## 3. Workflow Verification Status

| Workflow | Status | Evidence & Remaining Scope Notes |
|---|---|---|
| Storefront Browse -> Cart -> Checkout -> Confirmation + Reload Persistence | **Verified (Simulated Payment)** | Playwright E2E confirmed order confirmation persists across `page.reload()` and restores seed state after `Reset Demo Data`. Unit tests verify failed payment retains cart and successful distributor order creates `Estimated` cashback. |
| Demo Auth Login, Persona Switch & Demo Logout (`IAuthService`) | **Verified (Demo UX Only)** | Playwright E2E verified unauthenticated guard on `/account`, `/distributor`, `/admin`, non-empty credential login, `DemoControlDrawer` persona switching, and `Demo Logout`. Unit tests verify zero password storage. |
| Role Duty Separation (`ops_staff` vs `kyc_reviewer` vs `finance_reviewer` vs `admin`) | **Verified (Frontend UX Guard)** | Playwright confirmed `ops_staff` blocked from `/admin/kyc-review` and `/admin/users-roles` while `admin` accesses both; unit tests verify all permission predicates. |
| Order Cancellation / Refund -> Automatic Cashback Reversal | **Verified (Unit Tested)** | Verified in `src/services/services.test.ts`: requires >= 4 char audit reason and automatically marks linked cashback entries `Reversed`. |
| Versioned `localStorage` (`nf.v2.*`), Sanitization & Corruption Recovery | **Verified (Unit + Browser Reset)** | Verified in `src/services/services.test.ts`: corrupted JSON or v1 state triggers seed recovery; sensitive keys stripped; Playwright tested `Reset Demo Data`. |
| Distributor Onboarding (`SC-008`) -> Review (`SC-048`) -> Correction (`SC-029`) | **Implemented — unit/type-checked** | Sponsor validation tested in `services.test.ts`; modal validation and correction resubmission implemented across `SC-008`/`SC-048`/`SC-029`. |

---

## 4. Remaining Constraints, Deferred Refinements & Blockers

1. **Frontend Simulation Only (No Server API)**: All pricing totals, payment webhooks, CRM sync (`DuceCRM`), KYC document references, and auth sessions execute client-side. Server-authoritative endpoints are required prior to production go-live (`PROJECT_GOVERNANCE.md` §6.4).
2. **Feature Sub-File Modularisation (Deferred Low-Risk Polish)**: `App.tsx`, `AppStateContext.tsx`, `shared.tsx`, `AdminOpsPages.tsx`, `AdminGovernancePages.tsx`, and feature pages remain organized by experience module cleanly, though several feature files remain ~450–1,020 lines; further splitting into single-screen files is optional for maintenance.
3. **Commercial & Governance `[TBC]` Blockers (`OPEN_DECISIONS.md`)**: `OD-01`–`OD-10` remain open; the Stage A specification also records proposed configuration ownership, support policy, backend/data governance, provider selection, and integration authority decisions (`OD-11`–`OD-18`). None are approved production values or permissions.

---

## 5. Verification Log (Actual Recorded Runs — 2026-11-23)

- `npx --yes tsx --test src/data/screenRegistry.test.ts src/utils/commerce.test.ts src/services/services.test.ts` -> **17 / 17 tests passed** (screen registry, commerce helpers, customer aggregation, distributor scoping, triage queue builders, `nf.v2.*` storage sanitization & corruption recovery, `DemoAuthAdapter`, RBAC duty separation, `LocalStorageMockAdapter` checkout/refund/error simulation).
- `npm run lint` (`tsc --noEmit`) -> **0 errors** (exited cleanly).
- `npm run build` (`vite build` via `compile_applet`) -> **Succeeded**.
- Headless Chromium Playwright verification (`1440x900` desktop + `390x844` mobile) -> **`ALL_PLAYWRIGHT_VERIFICATIONS_PASSED`**: zero console errors, zero page errors, zero broken images after scroll decode, zero horizontal overflow across tested desktop & mobile routes, RoleGuard & duty separation verified, `Savanna Beauty Loft` (`NF-D-128`) Pending KYC scoping verified, Cart -> Checkout -> Confirmation reload persistence & `Reset Demo Data` verified.

---

## 6. Next Actions

1. Review the Stage A deliverables and the [Stage B blueprint](./NATURE_FIELD_STAGE_B_IMPLEMENTATION_BLUEPRINT.md); obtain written decisions for the relevant items in `OPEN_DECISIONS.md` (`OD-01`–`OD-19`).
2. Approve the first workstream, its architecture decisions and acceptance gates before changing code or replacing demo adapters.

---

## 7. Expanded Product Experience Specification — Stage A Discovery (2026-11-24)

**Status:** Documentation/specification stage completed for review; no application source code changed in this stage. This is not approval to implement proposed scope.

- Produced `NATURE_FIELD_EXPANDED_PRODUCT_EXPERIENCE_SPECIFICATION.md`, `NATURE_FIELD_FUNCTIONAL_GAP_REGISTER.md`, and `NATURE_FIELD_END_TO_END_JOURNEYS.md`; aligned this register and `OPEN_DECISIONS.md` with the evidence baseline.
- Confirmed existing architecture is a React/TypeScript client-side SPA using `IAuthService`/domain service contracts, `DemoAuthAdapter`, `LocalStorageMockAdapter`, and versioned browser persistence. No production API/backend or live provider integration is evidenced.
- Existing UI covers portions of catalog edits, order/payment simulation, application review, KYC metadata/review, cashback, CMS, support intake, staff administration, and demo audit. These partial flows are not equivalent to full product, financial, security, onboarding, support or fulfilment operations.
- No Business Configuration Centre, configurable/versioned active business policies, complete product authoring/media/compliance lifecycle, staff invitation/MFA/session revocation, complete distributor activation pipeline, ticket operations workspace, provider-backed payment/reconciliation, tracking, customer return workflow, or inventory movement ledger is evidenced.
- Existing implementation and test claims remain those recorded in Sections 2–5 and `QA_REPORT.md`; the documentation task did not rerun tests or claim new runtime verification. Proposed routes/capabilities are scope candidates only; the seven `X` screens remain segregated.

### Review gate and next actions

1. Review the three specification deliverables and confirm which proposed scope extensions are approved.
2. Resolve `OD-01`–`OD-18` with the appropriate business, legal, compliance, finance, operations and security owners; do not activate unconfirmed values.
3. Only after written specification approval, produce an implementation plan with backend/integration decisions, data models/contracts, screens, dependencies and acceptance tests.
4. Do not begin application implementation until the separate review/approval gate is recorded.

### Specification refinement (2026-11-24)

- Refined the proposed configuration lifecycle and readiness dashboard, product media operations, staff detail and session administration, integration controls, and separation between the Centre and the eight operational modules. Added UI and service/API acceptance criteria and updated the gap, journey, screen and decision records.
- No runtime changes or new verification claims. Canonical screen classifications and all seven optional `X` exclusions remain unchanged. Proposed capabilities and navigation changes still require separate scope and implementation approval.
- Planning dependencies remain open: authoritative configuration storage and scheduling, audit and retention controls, permission-scoped readiness sources, media storage and processing, identity/session administration, and provider adapters with secret management and durable sync. See the refinement questions in [OPEN_DECISIONS.md](./OPEN_DECISIONS.md).
- The refined [Functional Gap Register](./NATURE_FIELD_FUNCTIONAL_GAP_REGISTER.md) distinguishes provider-independent administration readiness from backend authority and live launch acceptance. All A–M configuration domains are covered in the proposed readiness dashboard; this changes no implementation or verification status.

### End-to-end journey completion (2026-11-24)

- Documented proposed customer and ongoing distributor lifecycles, fulfilment handoffs, configuration impact, shared exception ownership and management reporting. G-26 tracks the customer lifecycle gap separately from staff administration; no new canonical screens or routes were assigned.
- Guest checkout, policy controls, report/export scope and launch dependencies remain open. The work adds no runtime capability or verification; all seven optional `X` screens remain segregated.

## 8. Stage B Implementation Blueprint (2026-11-24)

- Stage B planning drafted for review in [NATURE_FIELD_STAGE_B_IMPLEMENTATION_BLUEPRINT.md](./NATURE_FIELD_STAGE_B_IMPLEMENTATION_BLUEPRINT.md). No application implementation is authorised or started. The blueprint maps G-01–G-26, the journeys and all 60 canonical screen IDs to workstreams and acceptance gates.
- Source inspection confirmed the demo contracts exchange browser snapshots and caller-provided actor/session data. Retain the adapter boundary, but replace those inputs with scoped commands/queries and server-derived actors before production use.
- OD-19 records unresolved platform topology and delivery choices alongside OD-16. No stack, provider, policy, route, or new scope was selected.
- Validation was documentary and read-only; no application source, packages, routes, migrations, tests or builds were changed or run. Historical QA evidence remains unchanged; the route-probe count in that report needs reconciliation before it is used as a baseline metric.

## 9. Workstreams 0–1: Connected Local Foundation (2026-11-24)

- Opt-in connected mode on the existing admin sign-in route uses a loopback Express API and SQLite migration. Explicit local staff provisioning, hashed passwords, server sessions, ownership-scoped draft create/list, transactional idempotency and durable audit are implemented. No commercial settings can be activated. Normal demo mode and the 60-screen inventory are unchanged.
- Baseline: 17 tests, type check and build passed. Connected verification: backend integration test passed (including reopen/restart, rejected access, replay and audit correlation); Chrome verified sign-in, draft creation, retrieval after reload and sign-out/denial. See the README for startup.
- At this milestone, OD-19 was still open. The SQLite verification above is historical and is not evidence for the PostgreSQL cutover below.

## 10. Approved Core Stack and PostgreSQL Cutover

- The user approved the core stack under OD-19. The foundation source now targets PostgreSQL/Prisma and Better Auth with server-side access checks; it has no SQLite runtime fallback. No legacy SQLite artefact existed on this machine, so no records needed preserving or importing.
- **PostgreSQL 18.7 is installed and running locally and the foundation acceptance gate passed against it.** The EDB installer requires administrator rights that were unavailable, and the EDB endpoint intermittently blocked automated access, so the official EDB Windows **binary archive** was used instead: extracted under `%USERPROFILE%\pg-bin`, `initdb` with scram-sha-256, started with `pg_ctl` as a user-level process (no Windows service, no admin, no Docker, no cloud). Another tenant on this shared machine already expected port 5432, so the instance listens on **127.0.0.1:55432** (a demonstrated conflict). Separate least-privilege roles (`nf_dev`, `nf_test`) own separate databases (`nature_field_dev`, `nature_field_test`); credentials live only in gitignored `.env`/`.env.test`.
- Verified against real PostgreSQL 18.7: `prisma migrate deploy` applied the initial migration (8 tables, 6 FKs, draft check constraints, append-only audit trigger) and is idempotent; the Express backend starts and serves DB-backed `/ready`; Supertest integration covers denied access, role/ownership checks, idempotent replay, `409` key conflict, correlated durable audit, outbox linkage, append-only trigger rejection, session revocation and persistence across a new client; Playwright drove the real Chrome connected flow (sign in → create draft → reload/persist → sign out). Also green: 17 unit tests, `tsc --noEmit`, production build, and zero `npm audit` advisories after a same-major Effect override for Prisma tooling.
- The local worker only acknowledges internal outbox records. The private storage adapter is not exposed through public routes. Public staff registration is not mounted. Production hosting, privilege separation (migration vs runtime roles), identity recovery/invitation delivery, administrative revocation, MFA, S3-compatible storage, and a trusted-proxy IP configuration for Better Auth rate limiting still need decisions and verification.
- A local Git repository was initialised and a verified checkpoint commit made; `.env`/`.env.test`/`server/generated`/data dirs are ignored and no real credentials are tracked. No remote is configured and nothing was pushed — confirming the intended GitHub repository and pushing require user authorization. Retain the 53 baseline and seven optional screens. The Business Configuration Centre may now proceed on this foundation.


---

## 11. PostgreSQL Core Foundation — Final Local Verification Update (2026-11-25)

**Status:** Local acceptance work for the connected core foundation is complete and verified. This is not a hosted deployment, production release or acceptance of all Nature Field product workflows.

### 11.1 Environment and installed stack

- Node.js `v24.16.0`.
- PostgreSQL `18.7`, installed as a native user-level instance under `%USERPROFILE%\pg-bin`, initialised with SCRAM-SHA-256 and running through `pg_ctl`.
- PostgreSQL listens on `127.0.0.1:55432`; port `5432` was already claimed by another tenant on the shared machine.
- Separate least-privilege roles/databases: `nf_dev` / `nature_field_dev` and `nf_test` / `nature_field_test`.
- Credentials remain in gitignored `.env` and `.env.test`; no real credentials are tracked.
- Prisma Client/CLI `7.10.1`; Better Auth `1.7.27`; Zod `4.6.7`; plus `pg`, Supertest and Playwright test tooling.

### 11.2 Database and backend verification

- Initial Prisma migration applied and confirmed idempotent.
- Database schema includes 8 tables, 6 foreign keys, draft check constraints and an append-only audit trigger.
- Express API starts and serves a database-backed readiness endpoint.
- Better Auth sign-in issues an HttpOnly cookie; sign-out revokes the session.
- Server derives identity and enforces staff status, role and resource ownership.
- Negative-path tests verified unauthenticated request rejection (`401`), caller-supplied `actorId` rejection (`400`), cross-origin write rejection (`403`) and viewer write rejection (`403`).
- Draft mutations create correlated durable audit and outbox records; append-only trigger rejects deletion.
- The local worker acknowledges internal outbox records only; it is not evidence of live external notifications or integration dispatch.
- Private filesystem storage adapter remains behind `PrivateStorage` and is not exposed through public routes.

### 11.3 Final acceptance results recorded by VS Code

| Check | Result |
|---|---:|
| Backend integration tests (Supertest + PostgreSQL) | 2/2 passed |
| Connected Chrome / Playwright flow | 1 passed |
| Existing unit tests | 17/17 passed |
| `tsc --noEmit` | 0 errors |
| Production build | Successful |
| `npm audit` | 0 vulnerabilities reported |

The Playwright flow covered staff sign-in, draft creation, reload/persistence and sign-out. These are local acceptance results for the connected foundation, not the formal 60-story acceptance run or the complete customer/distributor/commerce platform.

### 11.4 Connected feature boundary

Verified connected capability is deliberately limited to staff authentication and account-owned draft-label create/list operations. The connected admin surface is opt-in and excluded from the default demo frontend build. Catalogue, products, pricing, tax, delivery, inventory, checkout, payments, orders, distributor provisioning, KYC, eligibility, referrals, cashback, support, CMS and reporting remain demo/partial/planned until their server adapters and acceptance tests are implemented.

### 11.5 Source control and deployment boundary

- Local Git repository initialised; two verified commits; working tree clean.
- No GitHub remote configured and nothing pushed.
- No hosted CI run or production deployment.
- Production privilege separation (migration/runtime), identity recovery/invitation delivery, administrative session revocation, MFA, production object storage, trusted-proxy IP configuration and hosting/environment promotion remain open.
- DuceHost/Webuzo and Railway remain candidate hosting options. Email remains open between DuceHost mail/SMTP and Resend API/SMTP. No production provider is selected by this local verification.

### 11.6 Customer stage-gate distinction

The PM working tracker continues to record strategy approval, signed design, architecture/data approvals, customer staging build, independent QA/UAT, launch and handover as open/not started or blocked. This internal local engineering foundation does not replace those formal customer-stage approvals or acceptance records.
