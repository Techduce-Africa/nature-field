# ADR-002: Centralised Mock Service Layer and Versioned Persistence

- **ID:** ADR-002
- **Date:** 2026-11-23
- **Status:** Accepted (Pending Stage 2 Implementation)

## Context
Stage 1 manages all 17+ domain arrays directly inside a single 660-line React Context (`src/app/AppStateContext.tsx`) using in-memory `useState`. Mutations are synchronous, zero loading/error recovery states exist, and all cart, checkout, application, and admin changes vanish on browser reload.

## Decision
Introduce a centralised, typed async service layer separating UI state from storage:
1. Define domain-specific TypeScript service contracts (`ICatalogService`, `IOrderService`, `IOnboardingService`, `ICashbackService`, `IGovernanceService`) consumed through React hooks/context rather than direct `localStorage` calls inside screen components.
2. Implement `LocalStorageMockAdapter` using namespaced, versioned storage (`nf.v2.business_state`, `version: 2`) persisting cart contents, orders, customer profile/addresses, distributor applications, KYC status metadata, referrals, cashback ledger entries, support tickets, CMS edits, and audit logs.
3. Validate parsed JSON against the expected schema version on startup; gracefully fall back to `SEED_*` defaults if missing, outdated, or corrupted.
4. Provide a developer-accessible **Reset Demo Data** action that restores original seed datasets cleanly.
5. Strictly exclude passwords, authentication secrets, real payment card/bank details, and raw KYC files from `localStorage`.
6. Include simulated async latency and controllable loading, empty, success, and error states across workflows.

## Alternatives
- **Per-screen `localStorage` reads/writes:** Rejected because cross-portal data sync (checkout -> customer orders -> admin orders -> cashback) would diverge and create tight coupling to browser storage.
- **In-memory state only:** Rejected because multi-screen QA journeys fail across page refreshes.

## Consequences
- **Benefits:** Enables interconnected multi-session testing, safe corruption recovery, resilient async UX states, and drop-in replacement by REST/GraphQL backend adapters in a subsequent phase.
- **Costs / Migration:** Increases initial abstraction code cleanly; schema changes require incrementing the version constant cleanly (`v2` -> `v3`).

## Affected Modules and Screens
- Centralised service contracts & adapter layer, state provider, Developer Utility Drawer, `SC-060` Audit & System Health, and all interactive Storefront/Portal workflows.
