# Nature Field — Changelog

All meaningful implementation, architectural, verification, and documentation changes are recorded here chronologically. Proposed future work is never logged as completed.

---

## [2026-12-02] — Desktop Homepage Hero

- Made the homepage slider respond to desktop viewport height as well as width, reduced copy padding on shorter screens, and adjusted desktop portrait focal points. Mobile sizing and carousel behavior are unchanged.
- Added Playwright coverage for the full hero, including both calls to action, at 1440 × 900, 1440 × 768, 1366 × 720, and 1920 × 1080.

---

## [2026-11-25] — Product and Implementation Reconciliation (Documentation Only)

- Integrated the reconciliation pack and story CSV, product system architecture and presentation run sheet; linked them from the documentation index while preserving all incoming sources and historical records.
- Compared the original Master PRD and working Master Tracker. Corrected the integrated CSV's `SC-044` and `SC-059` scope cells to `B`; all 60 original IDs and the 53 baseline / 7 optional split remain unchanged.
- Updated the root technical and operational records with evidence boundaries, open alternatives and traceability. Expanded journey requirements are distinct from optional enhancements; WS2 remains Identity and Permissions, with reconciliation as a separate review gate. No code, configuration, provider, deployment or commercial-scope changes.

---

## [2026-11-24] — Approved Core Stack and PostgreSQL Cutover

- Recorded the approved core stack, replaced the connected foundation's SQLite runtime path with PostgreSQL/Prisma and Better Auth code. No legacy SQLite artefact existed locally, so none was imported.
- Added development provisioning, the internal outbox worker, an unexposed local storage adapter, OpenAPI, PostgreSQL integration and browser test coverage, and a GitHub Actions workflow. No provider connection or feature beyond the foundation was enabled.
- **Installed and verified native PostgreSQL 18.7 locally** (EDB binary archive, user-level `pg_ctl` instance on loopback 55432 after a demonstrated 5432 conflict on this shared machine; separate least-privilege dev/test roles and databases). Applied the initial Prisma migration (tables, FKs, draft check constraints, append-only audit trigger) and confirmed idempotency. Verified backend startup and DB-backed readiness, Supertest integration (permissions, ownership, idempotent replay, key conflict, durable correlated audit, outbox linkage, append-only rejection, session revocation, persistence across reconnect), the Playwright connected Chrome flow, 17 unit tests, type check, production build and zero audit advisories.
- Initialised a local Git repository with a verified checkpoint commit; secrets excluded and untracked. No remote configured and nothing pushed. PostgreSQL acceptance gate passed; hosted CI, deployment, provider integration, recovery/invitation/MFA delivery and storage-provider selection remain pending.

---

## [2026-11-24] — Connected Local Foundation

- Added opt-in local Express/SQLite foundation, migration, health/readiness, explicit staff provisioning, scoped sessions, idempotent draft create/list and transactional audit. Connected the existing admin sign-in screen without changing demo navigation or canonical IDs.
- Verified existing tests, backend integration, type check and frontend build; headless Chrome exercised the connected sign-in/draft/sign-out flow. No production stack or provider was selected.

---

## [2026-11-24] — Stage B Implementation Blueprint (Documentation Only)

- Added the planning blueprint for target boundaries, provisional models/contracts, configuration governance, workstreams, release gates, screen/journey traceability, security and acceptance evidence.
- Updated project state and recorded OD-19 for unresolved platform topology choices. No implementation, dependency, route, migration, provider or scope change. Performed read-only traceability checks; no runtime tests or builds run.

---

## [2026-11-24] — End-to-End Journey Completion (Documentation Only)

- Expanded the existing journey sections for customer accounts, ongoing distributor operations, fulfilment handoffs, configuration impact, exception ownership and management reporting.
- Linked the journeys from the specification, recorded the customer lifecycle gap and decision questions, and updated project state. Cross-checked the screen register; canonical routes and optional scope were unchanged.
- No application source was changed and no runtime tests were run.

---

## [2026-11-24] — Functional Gap Register Refinement (Documentation Only)

- Preserved G-01 through G-25 and clarified ownership, dependencies, approval gates and measurable acceptance. Separated configuration administration from backend and live-provider acceptance, expanded readiness to all A–M domains, and defined a shared configuration lifecycle standard.
- Checked decision references against the open-decisions register. Aligned the specification, integration journey and project state; no decision, canonical screen, route or application source changed. No runtime checks were run for this documentation-only update.

---

## [2026-11-24] — Expanded Specification Refinement (Documentation Only)

- Refined the proposed configuration lifecycle and readiness dashboard, product media, integrations, staff administration and operational module boundaries. Added acceptance criteria requiring verification of underlying permissions, state changes, validation, audit and failure handling.
- Updated the functional gap register, end-to-end journeys, screen coverage, open decisions and project state. Existing classifications, optional-screen exclusions and the separate implementation approval gate are unchanged.
- No application source changes; no runtime tests or build run for this documentation-only refinement.

---

## [2026-11-24] — Expanded Product Experience Specification (Documentation Only)

### Completed
- Reworked `NATURE_FIELD_EXPANDED_PRODUCT_EXPERIENCE_SPECIFICATION.md`, `NATURE_FIELD_FUNCTIONAL_GAP_REGISTER.md`, and `NATURE_FIELD_END_TO_END_JOURNEYS.md` as evidence-based Stage A deliverables.
- Clarified implemented-demo, partial, simulated, missing, approval-dependent and backend/provider-dependent capabilities; specified configuration readiness, product lifecycle, user/security, distributor activation, support and operational workflows without inventing approved values.
- Updated `SCREEN_COVERAGE.md`, `OPEN_DECISIONS.md`, `PROJECT_STATE.md`, and `ARCHITECTURE.md` to identify proposed routes/extensions and preserve the separate review/implementation approval gate.

### Verification
- Documentation cross-checked against the current project state, QA record, governance, ADRs and relevant service contracts, types, permissions, mock adapter and route/page modules.
- No application source code changed. No build or test run was required for this documentation-only change; existing QA evidence was not rerun or represented as a new result.

---

## [2026-11-24] — Commercial Productisation & User-Facing Identifier Decommissioning

### Completed
- **User-Facing Identifier Removal**: Audited and replaced all visible technical development identifiers (`SC-001`–`SC-060`, `Scope A/B/E/X`, `Proposed Baseline / Proposed UI Prototype`) with natural commercial language across headers, breadcrumbs, buttons, forms, tooltips, policy pages, footers, and sidebars.
- **Header & Layout Polish**:
  - Cleaned `PageHeader` in `src/components/ui.tsx` to retain `data-screen-id` and `data-scope` as DOM data attributes for automated testing while rendering clean editorial typography for users.
  - Refined `PortalLayouts.tsx` sidebar navigation to present clean, professional section labels across Distributor Centre, Business Administration Console, and Extensions preview.
  - Updated `PublicCommerceLayout.tsx` footer with official copyright and clean policy links.
- **Traceability Retained**: Preserved canonical screen IDs in source code, TypeScript entity types, tests (`screenRegistry.test.ts`), `src/data/screenRegistry.ts`, and project governance documentation.

### Verification
- `npx tsx --test src/data/screenRegistry.test.ts src/utils/commerce.test.ts src/services/services.test.ts`: **17/17 passing**.
- `npm run lint` (`tsc --noEmit`): **0 errors**.
- `npm run build` (`vite build`): **Succeeded**.
- Verified local dev server listening and responding HTTP 200 on `http://localhost:3001/` and `http://localhost:3001/shop/category/Hair%20Cream`.

---

## [2026-11-23] — Stage 2 Product Elevation & Architecture Refactoring

### Added & Refactored
- **Domain & Service Layer**: Created `src/domain/permissions.ts`, `src/services/contracts.ts`, `src/services/storage.ts` (`nf.v2.business_state` & `nf.v2.demo_session` with key sanitization and corruption recovery), `src/services/demoAuthService.ts` (`DemoAuthAdapter`), and `src/services/mockBusinessService.ts` (`LocalStorageMockAdapter`).
- **Context & Derived Selectors**: Updated `src/app/AppStateContext.tsx` to execute async service calls with `isBusy`, `lastError`, `recoveredFromCorruption`, `simulateErrorNext`, `storageStats`, `resetDemoData()`, and derived selectors (`activeDistributor*`, `distinctCustomers`, `adminTriageItems`, `distributorTriageItems`, `orderChannelTrend`).
- **Shared Controls & Navigation Cleanup**: Added `src/components/shared.tsx` (`DemoAuthCard`, `RoleGuard`, `InlineErrorAlert`, `NotFoundRecovery`, `TriageQueuePanel`, `SvgOrderChannelTrendChart`, `SvgCashbackDistributionChart`, `ErrorBoundary`) and `src/components/DemoControlDrawer.tsx`; deleted unused `src/components/PortalSwitcherStrip.tsx`; refined `PublicCommerceLayout.tsx` & `PortalLayouts.tsx`.
- **Feature Elevations (`SC-001`–`SC-060`)**:
  - Exposed `/account/auth`, `/distributor/auth` (`DistributorAuthPage`), `/admin/auth` (`AdminAuthPage`), declarative routes & strict `RoleGuard` + staff duty-separation guards in `src/App.tsx`.
  - Fixed `NotFoundRecovery` across `SC-010`, `SC-017`, `SC-021`, `SC-025`, `SC-032`, `SC-035`, `SC-037`, and fixed `ScreenMapPage` category/product slugs.
  - Scoped Distributor Centre (`SC-030`, `SC-034`, `SC-036`, `SC-038`–`SC-040`, `SC-042`, `SC-043`) to `activeDistributor`; aligned persona labels (`Chidinma`, `Hauwa`, `Bolanle`) with `SEED_DISTRIBUTORS`.
  - Redesigned `SC-044` Admin Dashboard & `SC-030` Distributor Overview with exception-first triage queues & accessible SVG charts; added `distinctCustomers` aggregation in `SC-047`, audit reason validation in `SC-045`/`SC-048`/`SC-049`/`SC-054`/`SC-055`, responsive mobile card layouts (`< md`), and Storage Health diagnostics in `SC-060`.

### Verification
- `npx --yes tsx --test src/data/screenRegistry.test.ts src/utils/commerce.test.ts src/services/services.test.ts`: **17/17 passing**.
- `npm run lint` (`tsc --noEmit`): **0 errors**.
- `npm run build` (`vite build`): **Succeeded**.
- Headless Chromium Playwright E2E checks (`1440x900` desktop & `390x844` mobile): **ALL_PLAYWRIGHT_VERIFICATIONS_PASSED** (zero console/page errors, zero broken images, zero horizontal overflow, verified RoleGuards, duty separation, distributor Pending KYC scoping, checkout reload persistence, and `Reset Demo Data`).

---

## [2026-11-23] — Governance, Architecture & Project State Foundation (Documentation Only)

### Added
- `PROJECT_GOVERNANCE.md`: Placed mandatory engineering governance contract in repository root with verified Stage 1 repository facts populated in Section 5.2 and Stage 2 status in Section 5.3.
- `PROJECT_STATE.md`: Recorded verified screen statuses (`SC-001`–`SC-060`) using `PROJECT_GOVERNANCE.md` §7 taxonomy, workflow verification state, P0–P2 defect register, commercial `[TBC]` blockers, and Stage 2 execution queue.
- `ARCHITECTURE.md`: Documented verified Stage 1 structure/entry points/monoliths separately from the approved-in-principle Stage 2 target architecture (Demo Auth, centralised service contracts, versioned `localStorage` persistence, exception-first dashboards, and modular decomposition).
- `CHANGELOG.md`: Established project change log.
- `architecture/decisions/ADR-001-demo-authentication-and-role-guards.md`
- `architecture/decisions/ADR-002-centralised-mock-service-and-versioned-persistence.md`
- `architecture/decisions/ADR-003-exception-first-dashboards-and-svg-charts.md`
- `architecture/decisions/ADR-004-optional-scope-segregation-and-tbc-boundaries.md`

### Reconciled
- `OPEN_DECISIONS.md`: Preserved `OD-01`–`OD-08` intact; added `OD-09` (Authentication / RBAC / Multi-Persona Directory Rules) and `OD-10` (Checkout Channel Eligibility) to capture unresolved requirements identified during Phase 1 audit.
- `SCREEN_COVERAGE.md`: Preserved canonical 60-screen table intact; added reconciliation notes documenting Stage 1 verification status vs Stage 2 defects (`SC-010`, `SC-016`, `SC-017`, `SC-021`, `SC-025`, `SC-035`, `SC-037` `[0]` fallbacks and `/screen-map` broken demo slugs).

### Verification
- Verified against actual workspace files (`package.json`, `index.html`, `src/`, `QA_REPORT.md`). Zero application source files modified in this milestone.

---

## [2026-11-23] — Stage 2 Phase 1 Audit & Elevation Plan
- Completed full read-only audit of all 60 screen implementations (`SC-001`–`SC-060`), journeys, three portal dashboards, code modularity, and service/security gaps.
- Produced Phase 1 audit deliverables (`implementation_plan.md` artifact) and confirmed Stage 2 requirements via user clarification (Demo Auth Mode, centralised service layer with versioned `localStorage` & reset, exception-first dashboards with SVG trend charts).
- Verification: Read-only codebase inspection completed; zero application code changed.

---

## [Stage 1 Baseline] — Initial 60-Screen Frontend Implementation
- Built modular React 19 + TypeScript + Tailwind v4 SPA covering `SC-001`–`SC-060` across Public Website, Ecommerce Storefront, Customer Portal, Distributor Centre, Business Administration, and segregated `/extensions/*` Optional (`X`) concept views.
- Implemented canonical screen registry (`src/data/screenRegistry.ts`), illustrative datasets (`src/data/mockData.ts`), commerce & cycle-check helpers (`src/utils/commerce.ts`), validation (`src/utils/validation.ts`), `OPEN_DECISIONS.md`, `SCREEN_COVERAGE.md`, and `QA_REPORT.md`.
- Verification recorded in `QA_REPORT.md`: `tsx --test` `10/10` passing; `tsc --noEmit` `0` errors; `vite build` succeeded; Playwright Chromium Rounds 1 & 2 verified storefront checkout, customer/admin order sync, mobile layout overflow (`390x844`) on `/`, `/cart`, `/extensions/bulk-cart`, and 60-row `/screen-map`.
