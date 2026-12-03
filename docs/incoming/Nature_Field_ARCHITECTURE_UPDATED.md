# Nature Field — System Architecture (Current Implementation, Connected Local Foundation & Target)

**Last reconciled:** 2026-11-25  
**Architecture authority:** This file describes the inspected frontend architecture, the verified connected local backend foundation, and the proposed target product architecture.  
**Production hosting/provider status:** Open. DuceHost/Webuzo and Railway remain alternatives; email and managed object-storage providers are also undecided.

> **Status rule:** “Verified locally” means tested in the local development environment. It does not imply a hosted deployment, live external provider, production-ready commercial workflow, or client acceptance. The 60-screen PRD is an internal planning baseline, not a signed SOW.

---

## 1. Architecture at a glance

Nature Field is structured around five connected user experiences:

1. Public website
2. E-commerce storefront
3. Customer portal
4. Distributor centre
5. Business administration console

The current repository contains two distinct execution paths:

- **Default demo experience:** React/Vite frontend, route guards, typed service contracts, demo authentication and local browser persistence. This remains a UX/product demonstration and is not production authority.
- **Opt-in connected local foundation:** Express API, Better Auth, Zod, REST/OpenAPI, Prisma 7 and PostgreSQL 18.7. The verified connected scope is deliberately narrow: staff sign-in and account-owned draft-label operations. It does not replace every demo adapter or make the complete commerce/distributor/admin workflows server-authoritative.

The target product architecture extends these foundations incrementally through approved and testable domain workstreams.

## 2. Current frontend architecture — verified demo experience

### 2.1 Stack and entry points

- HTML entry: `index.html` loads the application and mounts `src/main.tsx`.
- Frontend: React 19, TypeScript 7, Vite 8, Tailwind CSS 4.
- Bootstrap: `src/main.tsx` mounts `src/App.tsx`.
- Routing: custom History API router in `src/app/router.tsx`; declarative route tables and guards in `src/App.tsx`.
- State: `src/app/AppStateContext.tsx` coordinates adapters, state and derived selectors.
- Shared interface: reusable controls and feedback in `src/components/ui.tsx` and `src/components/shared.tsx`.
- Screen registry: `src/data/screenRegistry.ts` defines the canonical `SC-001`–`SC-060` identifiers and scope flags.

### 2.2 Current frontend service path

```mermaid
flowchart TB
    APP["Five experience shells"] --> ROUTES["React routes / RoleGuard"]
    ROUTES --> STATE["AppStateContext"]
    STATE --> AUTH["DemoAuthAdapter"]
    STATE --> SERVICE["LocalStorageMockAdapter"]
    AUTH --> SESSION[("nf.v2.demo_session")]
    SERVICE --> DATA[("nf.v2.business_state")]
    DATA --> SAN["Sanitisation / corruption fallback / reset"]
```

The demo path provides navigable screens and illustrative business interactions. Demo login accepts non-empty credentials; personas/role changes are UX simulation. `localStorage` is versioned and sanitised, but it is not a shared database, trusted audit system, secure document vault or server-authoritative business record.

### 2.3 Canonical screen state

The project state records 60 canonical screen types: 53 baseline-planning screens and 7 optional `X` screens isolated under `/extensions/*`. Internal identifiers are retained for engineering traceability and are not required to appear as customer-facing labels.

See `Nature_Field_60_Screen_Story_Reconciliation.csv` in the delivery pack for the 1:1 planning trace between `SC-001`–`SC-060` and `NF-US-001`–`NF-US-060`, including current UI evidence and tracker QA status. The PM tracker currently marks story QA as **Not Run** and design approval as pending; local UI/test evidence is recorded separately.

## 3. Connected local engineering foundation — verified

### 3.1 Implemented stack

- Node.js 24.16.0
- Modular Express API
- PostgreSQL 18.7
- Prisma 7.10.1 (client, schema and migrations)
- Better Auth 1.7.27
- Zod 4.6.7
- REST API contract in `server/openapi.yaml`
- Correlation IDs and structured request handling
- PostgreSQL transactional outbox and local worker
- Private filesystem storage adapter behind `PrivateStorage`

### 3.2 Verified local topology

```mermaid
flowchart TB
    subgraph LOCAL["Local connected development path — verified"]
        ADMIN["Opt-in connected admin sign-in / draft surface"]
        API["Express API — Node 24.16.0"]
        AUTH["Better Auth — HttpOnly session cookie"]
        ZOD["Zod request validation"]
        OPENAPI["REST / OpenAPI contract"]
        PRISMA["Prisma 7.10.1"]
        PG[("PostgreSQL 18.7\n127.0.0.1:55432")]
        AUDIT["Append-only audit trigger"]
        OUT[("Transactional outbox")]
        WORKER["Worker — acknowledges internal outbox rows"]
        STORE["Private filesystem adapter\nbehind PrivateStorage interface"]
        ADMIN --> API
        API --> AUTH
        API --> ZOD
        API --> OPENAPI
        API <--> PRISMA <--> PG
        PG --> AUDIT
        PG --> OUT --> WORKER
        API --> STORE
    end
```

PostgreSQL runs as a user-level local instance, loopback-only on port `55432`, because port `5432` was already in use on the shared machine. Separate least-privilege `nf_dev` and `nf_test` roles own `nature_field_dev` and `nature_field_test`. Secrets remain in gitignored `.env` and `.env.test` files.

The initial migration applies 8 tables, 6 foreign keys, draft constraints and an append-only audit trigger; migration application was verified idempotent. The API starts and exposes a database-backed readiness endpoint. The local worker acknowledges internal outbox records only; no external notification, CRM, payment or courier dispatch is implied.

### 3.3 Precisely verified connected capability boundary

The connected increment is limited to:

- Staff authentication with server-derived identity.
- Staff-status, role and resource-ownership checks.
- No public staff registration.
- Account-owned draft-label create/list operations.
- Durable audit correlation and outbox linkage for those draft operations.
- Persistence across reload/new client and session sign-out/revocation behaviour.

The connected admin surface is opt-in and excluded from the default frontend build. It does **not** mean that all 60 screen workflows, catalogue, pricing, inventory, payments, distributor onboarding, KYC, cashback, support, CMS or reports are connected to the new backend.

## 4. Verification evidence — local only

The latest implementation report records:

| Check | Result |
|---|---:|
| Backend integration tests (Supertest + PostgreSQL) | 2/2 passed |
| Connected Chrome / Playwright flow | 1 passed |
| Existing unit tests | 17/17 passed |
| TypeScript check (`tsc --noEmit`) | 0 errors |
| Production build | Successful |
| `npm audit` | 0 vulnerabilities reported |
| Local Git state | 2 verified commits; clean working tree |
| GitHub remote / push | Not configured; nothing pushed |

The connected Chrome flow covered sign-in, draft creation, reload/persist and sign-out. Security tests include unauthenticated and role/ownership denial, caller-supplied actor rejection, cross-origin write rejection, viewer write rejection, audit/outbox correlation, append-only delete rejection and persistence. The exact test suite should be rerun after changes; these are the recorded results, not a guarantee that future revisions remain green.

## 5. Target product architecture — modular domain boundaries

The target architecture remains a modular application/API, with server-authoritative domain boundaries. The frontend consumes typed service interfaces; vendor SDKs and secrets remain server-side.

| Domain | Responsibility | Current status |
|---|---|---|
| Identity and access | Customer, distributor and staff identity; sessions, invitations, permissions and recovery | Staff connected slice exists locally; full customer/distributor identity and staff lifecycle remain future work |
| Business configuration | Versioned, scoped settings; draft/review/approve/activate/rollback; readiness | Proposed; draft-label foundation is not a configuration service |
| Catalogue and media | Product, category, SKU, variant, claims, approved images and publication versions | Demo/partial; complete authoring and managed media lifecycle not connected |
| Offers, pricing, tax and quotes | Effective-dated offers, authoritative totals, tax and delivery quote | Demo/partial or missing; requires approved values and server services |
| Inventory | Stock movement ledger, reservations, release and reconciliation | Demo quantity changes only; authoritative ledger/reservation not implemented |
| Cart, checkout and orders | Server quote, idempotent order creation, payment attempt and order snapshots | Frontend demo flow; connected production order service not implemented |
| Payments, refunds and reconciliation | Verified callbacks, amount/currency matching, refund and settlement | Simulated; provider and business rules open |
| Fulfilment, delivery and returns | Pick/pack, dispatch, tracking, inspection and compensating events | Demo transitions/target workflows; provider and operating policy open |
| Distributor lifecycle | Application, provisioning, invitation, account activation, KYC and action eligibility | Partial demo; authoritative end-to-end lifecycle not implemented |
| Referral and cashback | Attribution, policy version, earnings, disputes, reversal and payout | Demo/partial; no authoritative ledger or payout integration |
| Support | Customer-owned conversation, agent workspace, queues, assignment and SLA | Intake demo; full operations workspace not evidenced |
| CMS and legal content | Versioned drafts, approval, publish/withdraw and terms acknowledgement | Demo/partial; approved content and production publishing open |
| Notifications | Versioned templates, trigger/consent, delivery intent, retry and receipt | No live provider connected; provider choice open |
| CRM and integrations | DuceCRM, payment, courier, mail and storage adapters; sync retries | Not live; DuceCRM entitlement and provider contracts unverified |
| Reporting, audit and exceptions | Durable audit, scoped reports/exports and operational exception ownership | Connected draft audit foundation; complete domain audit/reporting remains future work |

The 26-item Functional Gap Register (`G-01`–`G-26`) is the detailed capability-level gap source. It should be used to sequence implementation; it is not an automatic approval to add routes, paid units or commercial scope.

## 6. Product experience and scope governance

### 6.1 Five connected experiences

1. Public website: brand discovery, product entry, distributor opportunity, learning, help and legal content.
2. E-commerce storefront: product discovery, search/filter, product detail, cart, quote/checkout and order outcome.
3. Customer portal: identity, profile, addresses, own orders, support and applicable privacy requests.
4. Distributor centre: application status, activation, KYC status, account-specific operations, referrals and cashback views.
5. Business administration console: scoped workspaces for Commerce, Order Operations, People & Access, Distributor Operations, Finance, Support, Content & Marketing and Governance.

### 6.2 Public navigation reconciliation baseline

The PRD v4.2 working navigation is:

`Home | Shop | Haircare Needs | Distributors | About | Learn | Contact`

Header utilities: Search, Account and Cart.

`Haircare Needs` may reuse filtered Shop/category patterns rather than requiring a separate bespoke page. The prototype must be checked against this exact hierarchy. Home and Haircare Needs must not be omitted or replaced by an invented navigation item. Final navigation/design still requires the appropriate review and approval record.

### 6.3 Screen and story baseline

The PRD defines 60 planning screen types: 14 public website, 7 e-commerce, 7 customer-account, 15 distributor and 17 administration. Seven conditional `X` screens are:

- `SC-031` Wholesale Shop
- `SC-032` Wholesale Product
- `SC-033` Bulk Cart
- `SC-041` Resources
- `SC-050` Wholesale Rules
- `SC-051` Bulk Orders
- `SC-057` Distributor Activity Reports

The remaining 53 are non-conditional planning screens with PRD classes `E` or `B`. **Neither `E` nor `B` proves inclusion in a signed SOW.** The working PRD says each must be reconciled to original customer requests and actual signed contractual source. New routes/modules or commercial functions discovered through journey analysis must be labelled proposed scope/change until authorised.

### 6.4 Experience-completion rule

Take ownership of making each approved journey coherent across forms, modals, buttons, loading/empty/success/error/denied states, permissions and recovery paths. Prefer completing the behaviour within existing canonical screens and reusable components where that meets the story. If a journey truly needs a new screen, module, integration or policy not covered by the approved baseline, document the reason and impact as a proposed scope change; do not silently promote it to committed scope.

## 7. File storage and document handling

- Current local implementation: private filesystem adapter behind a `PrivateStorage` interface. It is not exposed through public routes.
- Target separation: public product/CMS media; private KYC evidence; private customer/business/support documents; temporary exports.
- PostgreSQL stores metadata and controlled references, not file binaries by default.
- Production object-storage vendor is not selected. The storage abstraction must stay provider-neutral so a local filesystem, Railway-compatible bucket or another approved private storage provider can be evaluated.
- KYC access must be server-authorised and auditable, with restricted reads, short-lived access, file validation/scanning, retention and deletion policy. A private bucket alone is not the whole security control.

## 8. Notifications and external integrations

- Email provider remains open: DuceHost mail/SMTP and Resend API/SMTP are options to evaluate.
- Notification intents should be emitted through a durable outbox; email delivery failure must not undo a completed business transaction.
- Authentication (Better Auth) owns identity and sessions; the mail provider only delivers verification, recovery and transactional messages.
- DuceCRM API tier, endpoint, webhook/sync entitlement, field mapping and failure SLAs remain unverified.
- Payment and courier providers remain unselected. No live credentials or production integrations are evidenced.

## 9. Hosting and deployment topology — undecided

Candidate environments remain open:

- **DuceHost + Webuzo:** user confirms Node.js and PostgreSQL are available on the hosting platform. Webuzo application manager/passenger/PM2 behaviour, persistent process support, env injection, reverse proxy/domain routing, PostgreSQL version/permissions, worker support, resource quotas, backups and upgrade limits still require technical confirmation.
- **Railway:** managed application/database and object-storage options are candidates; compare actual usage cost, operational control, storage constraints, backup/recovery and security capabilities.

No hosted deployment, hosted CI or production environment is verified. Local PostgreSQL 18.7 on `127.0.0.1:55432` is not a production host. Do not commit credentials or `.env` files. Use separate dev/staging/production secrets and a reviewed migration/rollback process.

## 10. Delivery sequence and release gates

1. **Current foundation — locally verified:** React/Vite demo retained; connected Express/PostgreSQL/Prisma/Better Auth foundation established for staff sign-in and draft labels.
2. **Product reconciliation:** align prototype and actual code with PRD navigation, 60 stories, acceptance criteria, responsive behavior and action states; preserve baseline/optional flags.
3. **Configuration and governance slice:** build only after affected approval boundaries and acceptance criteria are agreed; begin with non-financial configuration capabilities that can be safely tested with unconfigured fixtures.
4. **Core commercial workflows:** catalogue/media, approved product content, offers/tax/delivery quotes, inventory movement/reservations, cart/checkout/order and payment reconciliation.
5. **Customer and distributor lifecycles:** customer identity/recovery; distributor application, separate invitation/activation, KYC, eligibility, referrals and support.
6. **Finance and operations:** cashback ledger, approvals/reversals/payout, fulfilment, returns/refunds, support operations and reporting.
7. **Integrations and production readiness:** approved CRM, email, payment, courier and storage adapters; backups, monitoring, security verification, independent QA and client UAT.

Each slice needs an owner, approved scope, decision dependencies, data/API contracts, failure/recovery cases, tests, security review and acceptance evidence. No production release is implied by a local test pass.

## 11. Open decisions

The current open-decision register `OD-01`–`OD-19` remains authoritative. In particular:

- Official brand assets, product facts, ingredients/claims and SKU data.
- Official retail prices, tax, shipping, cashback and payout rules.
- KYC requirements and retention.
- DuceCRM access and integration entitlement.
- Legal/corporate copy and policies.
- Staff/customer/distributor identity, permissions, MFA and invitation/recovery policy.
- Checkout channel and guest/customer/distributor rules.
- Business Configuration ownership, approval and rollback authority.
- Returns, support and service policies.
- Hosting, storage, email, payment and courier providers.
- Data governance, backup, environment promotion, runtime/migration privilege separation and trusted proxy configuration.

A sample value, prototype option or technically possible feature is not an approved business rule.

## 12. Architecture invariants

1. Backend-derived identity and server-side object/resource authorization.
2. No browser-supplied actor, role, financial outcome or whole-business-state authority.
3. Pricing, tax, inventory, payment, KYC eligibility and cashback become server-authoritative before production use.
4. Retryable mutations and provider events are idempotent and auditable.
5. Orders and financial records retain immutable policy/price snapshots; corrections are linked compensating events.
6. Configuration completeness, approval, activation and provider health are separate states.
7. Private KYC/support documents never become public media.
8. Secrets remain server-side and outside source control and browser bundles.
9. CRM/email/courier/payment integrations cannot silently become the source of truth for Nature Field transactions.
10. Demo adapters, illustrative records and local-only verification are labelled accurately.
11. Optional `X` screens remain excluded unless formally approved.
12. A rendered screen, successful route response or prototype interaction is not proof of workflow acceptance.

---

## Source records used for this reconciliation

- Master PRD v4.2 and 60-screen planning inventory (internal Stage 2 review; not signed SOW).
- PM Stage / Client Strategy / Sign-off and Evidence Tracker working draft, including `NF-US-001`–`NF-US-060` and the story acceptance fields.
- `PROJECT_STATE.md` (updated 2026-11-24 and local PostgreSQL cutover record).
- `ARCHITECTURE.md` (uploaded codebase architecture; reconciled here with the later PostgreSQL verification report).
- `OPEN_DECISIONS.md` (`OD-01`–`OD-19`).
- Expanded Product Experience Specification, Functional Gap Register, End-to-End Journeys and Stage B Implementation Blueprint.
- VS Code implementation report supplied 2026-11-25 (PostgreSQL 18.7, Prisma 7.10.1, Better Auth 1.7.27, Zod 4.6.7 and acceptance results).
