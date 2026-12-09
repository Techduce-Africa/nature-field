# Nature Field — Technical Architecture

> **Purpose:** Records the implemented demo and opt-in connected local architecture, with the boundaries of future production work. The broader product and journey diagrams live in the [Product System and Experience Architecture](./docs/architecture/NATURE_FIELD_SYSTEM_AND_EXPERIENCE_ARCHITECTURE.md).
>
> **Evidence:** The Stage 2 frontend and subsequent connected-local checks are recorded separately in [QA_REPORT.md](./QA_REPORT.md). This reconciliation did not rerun them.

---

## 1. Implemented Stage 2 Architecture (Verified on Disk)

### 1.1 Tech Stack & Entry Points
- **HTML Entry:** `index.html` loads Google Fonts (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`) and mounts `/src/main.tsx`.
- **App Bootstrap:** `src/main.tsx` mounts `<App />` (`src/App.tsx`) with `src/index.css` (`@import "tailwindcss";` + `@theme` custom design tokens).
- **Build & Tooling:** Vite `^8.3.0` (`vite.config.ts`), React `^19.0.1`, TypeScript `^7.0.2`, `lucide-react`, `motion`. (`express` and `@google/genai` exist in `package.json` from the starter template and are unused.)

### 1.2 Actual Repository Folder Structure

```text
/
├── index.html                          # SPA document root & font imports
├── package.json                        # Scripts (dev, build, lint) and dependencies
├── PROJECT_GOVERNANCE.md               # Mandatory governance & engineering rules
├── PROJECT_STATE.md                    # Verified screen/workflow status & verification log
├── ARCHITECTURE.md                     # Implemented vs target production architecture
├── CHANGELOG.md                        # Chronological implementation & doc log
├── OPEN_DECISIONS.md                   # Client TBC & commercial uncertainty register
├── SCREEN_COVERAGE.md                  # Canonical 60-screen inventory mapping
├── QA_REPORT.md                        # Stage 1 test & Chromium verification log
├── architecture/decisions/             # Architecture Decision Records (ADR-001..ADR-004)
├── public/assets/media/                # Curated campaign & product imagery
└── src/
    ├── App.tsx                         # Declarative route tables, RoleGuards, ErrorBoundary & DemoControlDrawer
    ├── index.css                       # Tailwind v4 @theme definitions & font families
    ├── main.tsx                        # React 19 root mount
    ├── app/
    │   ├── router.tsx                  # Custom History-API SPA RouterProvider, matchRoutePattern & useRouter()
    │   └── AppStateContext.tsx         # Async-ready React Context delegating mutations to services + derived selectors
    ├── components/
    │   ├── BrandMark.tsx               # Provisional Nature Field emblem
    │   ├── DemoControlDrawer.tsx       # Expandable bottom-left Demo Persona switcher, error simulator & Reset Demo Data
    │   ├── ProductCard.tsx             # Storefront product card component
    │   ├── shared.tsx                  # DemoAuthCard, RoleGuard, InlineErrorAlert, NotFoundRecovery, TriageQueuePanel, SVG charts, ErrorBoundary
    │   └── ui.tsx                      # Shared UI primitives (Button with loading state, StatCard, Modal, ToastHost, etc.)
    ├── data/
    │   ├── mockData.ts                 # Illustrative seed datasets (SEED_*)
    │   ├── screenRegistry.ts           # Canonical SC-001..SC-060 metadata definitions
    │   └── screenRegistry.test.ts      # Node test suite verifying 60 screens & scope flags
    ├── domain/
    │   └── permissions.ts              # Role predicates, duty-separation checks, display labels, resolveActiveDistributor
    ├── features/
    │   ├── public/                     # HomePage.tsx, PublicPages.tsx, ScreenMapPage.tsx
    │   ├── commerce/                   # ShopPages.tsx, CheckoutPages.tsx
    │   ├── customer/                   # CustomerPages.tsx
    │   ├── distributor/                # DistributorPages.tsx (includes DistributorAuthPage & scoped partner views)
    │   ├── admin/                      # AdminOpsPages.tsx (AdminAuthPage, Triage Dashboard, Ops), AdminGovernancePages.tsx
    │   └── extensions/                 # ExtensionsPages.tsx (Segregated Optional X screens)
    ├── layouts/
    │   ├── PublicCommerceLayout.tsx    # Clean 3-zone storefront header, mobile drawer, footer
    │   └── PortalLayouts.tsx           # Shared customer/distributor/admin sidebar and modal drawer; separate extensions layout
    ├── services/
    │   ├── contracts.ts                # IAuthService, ICatalogService, IOrderService, IOnboardingService, ICashbackService, IGovernanceService
    │   ├── demoAuthService.ts          # DemoAuthAdapter (any non-empty credentials, persona switching, zero password persistence)
    │   ├── mockBusinessService.ts      # LocalStorageMockAdapter implementing async domain services + audit logging
    │   ├── storage.ts                  # Versioned nf.v2.* storage, key sanitization, corruption fallback, reset
    │   └── services.test.ts            # Unit tests for storage, DemoAuthAdapter, RBAC permissions & LocalStorageMockAdapter
    ├── styles/
    │   ├── tokens.json & tokens.ts     # Exportable color, radius & typography tokens
    ├── types/index.ts                  # TypeScript interfaces for domain entities, DemoSession, ActiveRole, Triage, Charts
    └── utils/
        ├── commerce.ts & commerce.test.ts  # Cart math, filter/sort, customer aggregation, distributor scoping, triage & trend helpers
        └── validation.ts               # Inline form validation functions
```

### 1.3 Verified System Boundaries

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                     UI SHELLS & EXPERIENCE BOUNDARIES                      │
│  ┌──────────────────────┐ ┌──────────────────┐ ┌────────────────────────┐  │
│  │ Public & Storefront  │ │ Customer Portal  │ │ Distributor & Admin    │  │
│  │ (3-Zone Top Bar)     │ │ (RoleGuard: cust)│ │ (Sidebar + Triage UI)  │  │
│  └──────────┬───────────┘ └────────┬─────────┘ └───────────┬────────────┘  │
└─────────────┼──────────────────────┼───────────────────────┼───────────────┘
              │                      │                       │
              ▼                      ▼                       ▼
┌────────────────────────────────────────────────────────────────────────────┐
│            DECLARATIVE ROUTE TABLE + ROLE GUARD + ERROR BOUNDARY           │
│   • Evaluates DemoSession against domain/permissions.ts predicates         │
│   • Renders DemoAuthCard or duty-separation block UI when unauthorized     │
│   • Renders NotFoundRecovery for unmatched :slug / :ref / :id params       │
└────────────────────────────────────┬───────────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│              APP STATE CONTEXT + SCOPED SELECTORS                          │
│  • Exposes isBusy, lastError, recoveredFromCorruption, storageStats        │
│  • Derives activeDistributor*, distinctCustomers, admin/distributor triage │
└──────────────────┬───────────────────────────────────┬─────────────────────┘
                   │                                   │
                   ▼                                   ▼
┌────────────────────────────────────┐ ┌─────────────────────────────────────┐
│     DEMO AUTHENTICATION LAYER      │ │    CENTRALISED SERVICE ADAPTER      │
│  IAuthService -> DemoAuthAdapter   │ │  LocalStorageMockAdapter implements │
│  • Non-empty Customer/Dist/Staff   │ │  ICatalogService, IOrderService,    │
│  • Quick Demo Persona & Role Swap  │ │  IOnboardingService, ICashbackSvc,  │
│  • Demo Logout & Guard Predicates  │ │  IGovernanceService                 │
└──────────────────┬─────────────────┘ └─────────────────┬───────────────────┘
                   │                                     │
                   ▼                                     ▼
┌────────────────────────────────────┐ ┌─────────────────────────────────────┐
│   nf.v2.demo_session (Sanitized)   │ │  nf.v2.business_state (v2 JSON)     │
│   Passwords/secrets stripped       │ │  Corruption fallback + Demo Reset   │
└────────────────────────────────────┘ └─────────────────────────────────────┘
```

1. **Isolated Demo Authentication (`ADR-001`)**: Implemented in `src/services/demoAuthService.ts` and `src/components/shared.tsx` (`DemoAuthCard` & `RoleGuard`). Discloses clearly in UI that it simulates UX navigation only.
2. **Centralised Mock Service & Persistence (`ADR-002`)**: Implemented in `src/services/contracts.ts`, `src/services/storage.ts`, and `src/services/mockBusinessService.ts`. Sensitive keys (`password`, `secret`, `apiKey`, `token`, `cardNumber`, `cvv`, `pin`, `rawDocumentFile`, `documentBase64`) are stripped before serialization.
3. **Exception-First Triage Dashboards & SVG Charts (`ADR-003`)**: Implemented via `TriageQueuePanel`, `SvgOrderChannelTrendChart`, and `SvgCashbackDistributionChart` (`SC-044`, `SC-030`, `SC-053`, `SC-056`) alongside mobile card views (`< md`).
4. **Optional Scope Segregation (`ADR-004`)**: Optional (`X`) screens stay strictly under `/extensions/*` inside `ExtensionsPages.tsx`.

---

### 1.4 Local Developer Mode

Connected Vite serve on loopback can open the existing route tree with a separate fixture-backed application state. The selected route initializes the preview persona; the launcher does not create a real session or grant API privileges. Fixture changes are namespaced in `sessionStorage`, separate from ordinary demo storage and real auth cookies. Connected API calls are blocked in the browser while this mode is active, and the real staff foundation workspace is not mounted. Exiting replaces the preview state with ordinary application state. The preview entry point is disabled in builds, including the Railway staging artifact.

## 2. Production Replacement Path (Target Backend Transition)

When backend APIs and identity infrastructure are introduced:
1. Swap `DemoAuthAdapter` in `AppStateContext` with an HTTP-only cookie / OIDC / server session adapter implementing `IAuthService`.
2. Swap `LocalStorageMockAdapter` with REST/GraphQL API clients implementing `ICatalogService`, `IOrderService`, `IOnboardingService`, `ICashbackService`, and `IGovernanceService`.
3. Move pricing calculation, inventory deduction, order state machine, cashback policy math, and KYC document authorization to server-authoritative handlers (`PROJECT_GOVERNANCE.md` §6.4).
4. Optional further code-splitting/decomposition of individual screen components into per-screen files can be performed without changing service contracts.

### 2.1 Implemented connected foundation increment (2026-11-24)

The Express backend runs on Node.js 24 with **PostgreSQL 18**, **Prisma 7**, **Better Auth**, **Zod**, a [REST/OpenAPI contract](./server/openapi.yaml), correlation IDs, an append-only audit trigger, a transactional outbox and worker, and an unused private storage boundary. Connected local and staging builds use the same-origin API; demo authority is separate.

Better Auth verifies credentials and issues the session; Express authorises each protected operation from that session's subject and the relevant access record. `StaffAccess` gates account-owned drafts and dashboard activity. `CustomerAccess` gates the account home and display-name reads and updates; it neither grants staff access nor links identities by email. Public registration, activation and recovery are not exposed. The local developer launcher only navigates routes and is excluded from production JavaScript. Catalogue, pricing, inventory, orders and cashback are not connected by these increments.

The recorded Windows verification used Node.js `24.16.0`, PostgreSQL `18.7` on `127.0.0.1:55432`, Prisma `7.10.1`, Better Auth `1.7.27` and Zod `4.6.7`, with separate development and test databases. The local Vite proxy routes foundation API requests to loopback Express; it is not a production hosting topology. See [local setup](./README.md#connected-development-slice) and the [API contract](./server/openapi.yaml).

Draft creation, its audit event and the linked outbox row commit in one transaction. The worker only acknowledges internal rows; provider delivery, retry and dead-letter behavior are not verified capabilities. The filesystem adapter is not mounted as an upload/download route. No production KYC vault, hosted deployment, or external integration is established by this slice.

---

## 3. Expanded Product Experience Target — Proposed, Not Implemented

`NATURE_FIELD_EXPANDED_PRODUCT_EXPERIENCE_SPECIFICATION.md` and its companion gap/journey registers define a reviewed target proposal. They do not alter the accepted client-side demo architecture, canonical PRD scope, or approval status of any business rule.

### 3.1 Production trust and service boundaries

The frontend remains an adapter consumer. Production services must be authoritative for identity and access, configuration activation, catalog/offers, inventory, order/payment/refund, distributor onboarding/KYC eligibility, referral/cashback/payout, support/private attachments, CMS, notifications, integrations, and audit. The browser may cache display data but must not authorize actions or determine financial/compliance outcomes. Enforce object-level authorization on each backend operation, not only in `RoleGuard`.

Keep vendor SDKs and credentials out of page components and client bundles. Secrets belong in managed server-side secret storage. KYC/media binaries belong in appropriate managed storage with server-authorized short-lived access. Use validated API contracts, stable IDs, optimistic concurrency/version tokens, idempotency keys, explicit error classes and correlation IDs for mutations.

### 3.2 Business configuration architecture

Proposed configuration records are typed, domain-scoped, versioned and effective-dated. Draft revisions are immutable after approval; activation creates a new active version and preserves prior history. The backend validates cross-domain dependencies and performs atomic activation against an expected version. High-impact settings use approved maker-checker rules; the maker cannot approve their own change. Rollback activates a prior valid snapshot as a newly audited event. Unconfigured values remain visibly unavailable and must not fall through to demo seed defaults in production.

Provider credentials are referenced, not displayed or stored in configuration payloads. Configuration events and approval outcomes are recorded in durable server audit storage. Existing `nf.v2.*` persistence does not provide production durability, authorization, immutable history or safe cross-service activation.

### 3.3 Domain separation

Model product information, commercial offers/pricing, and inventory movements as separate domains. Bind orders and financial entries to immutable snapshots of product, offer, policy and calculation versions. Keep application, account provisioning/invitation, KYC, and operational eligibility as separate state dimensions. Keep support messages' customer-visible and internal-only visibility explicit at the API boundary.

Likely future service contracts include `IBusinessConfigurationService`, product lifecycle/media, `IInventoryService`, payment/reconciliation, support operations, notification delivery and staff/session administration. Add these only after their approved use cases and backend ownership are established; do not expose storage implementation details or vendor APIs through UI contracts.

### 3.4 Decision and delivery boundary

The local core stack is approved; production hosting, provider integrations, identity operating policies and data governance remain open in [OPEN_DECISIONS.md](./OPEN_DECISIONS.md). The expanded requirements define necessary journey behavior as well as proposed enhancements; lack of a distinct screen ID is not an optional classification. Use the [requirements classifications](./docs/README.md#requirements-and-ownership) to distinguish necessary behavior, internal improvements and changes requiring approval. Optional `X` screens remain isolated.
