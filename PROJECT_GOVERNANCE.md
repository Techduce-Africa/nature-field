# Nature Field — Project Governance & Engineering Control

> **Purpose:** This document is the persistent operating contract for AI-assisted and human development in this repository. It keeps project state, architecture, scope, decisions and verification aligned across development sessions.
>
> **Status:** Active governance baseline (Stage 2 foundation established). Repository inspected and baseline facts verified.
>
> **Last reviewed:** 2026-11-23  
> **Authority:** Nature Field PRD v4.2 and formally approved project decisions take precedence over assumptions in this document.

---

## 1. How this document must be used

Read this document before making project changes. Treat it as a living source of project context, not as permission to make unapproved product or commercial decisions.

At the beginning of each substantial development session:

1. Read this file.
2. Inspect the current repository state rather than relying on remembered descriptions.
3. Read the current project state and architecture records, if present (`PROJECT_STATE.md`, `ARCHITECTURE.md`, `architecture/decisions/`).
4. Check recent changes (`CHANGELOG.md`) and unresolved decisions (`OPEN_DECISIONS.md`).
5. Identify the relevant requirements and screens (`SCREEN_COVERAGE.md`) before editing.

At the end of each substantial development session:

1. Update the project state with what actually changed.
2. Record architecture or product decisions and their rationale.
3. Update the change log.
4. Record tests that were actually run and their results.
5. List known defects, risks, blockers and next actions.
6. Ensure the documentation matches the code that now exists.

**Never claim that a screen, workflow, test, integration or architecture feature is complete unless it has been inspected or verified.** Distinguish implemented, partially implemented, simulated, planned and unverified work.

Do not rewrite this document casually. Preserve its governance rules and update only the relevant project-specific facts.

---

## 2. Project identity and objective

**Product:** Nature Field  
**Business:** New Nature Beauty Cosmetics Ltd  
**Product type:** Beauty and haircare commerce platform with customer, distributor and business-administration experiences.

The intended platform comprises five related experiences:

1. Public website.
2. E-commerce storefront.
3. Customer portal.
4. Distributor centre.
5. Business administration console.

The objective is to build a coherent, maintainable application—not merely a collection of visually complete screens.

The frontend should be structured so that prototype services can later be replaced by secure production backend services without rewriting every screen.

---

## 3. Source-of-truth hierarchy

When sources conflict, do not silently choose one. Identify the conflict and request a decision where necessary.

Use this order:

1. **Signed agreements and formally approved change requests** — authority for contractual commitments and commercial scope.
2. **Approved product requirements and policies** — authority for product behaviour and business rules.
3. **Nature Field PRD v4.2** — current working requirements baseline, subject to formal approval and reconciliation with signed scope.
4. **Approved design decisions and supplied Figma references** — authority for approved visual direction and interaction design.
5. **Architecture decisions recorded in this repository** — authority for technical implementation choices, provided they do not conflict with higher-level requirements.
6. **Current source code** — evidence of what is implemented, not proof that the implementation is correct or approved.
7. **AI-generated suggestions and assumptions** — proposals only until reviewed and accepted.

The PRD and design references must not be silently altered to match existing code.

---

## 4. Scope and approval controls

The PRD contains a 60-screen inventory. A screen appearing in that inventory does not, by itself, establish contractual approval or implementation authorisation.

Seven screens are marked optional (X) in the current working inventory:

- SC-031 Wholesale Shop
- SC-032 Wholesale Product
- SC-033 Bulk Cart
- SC-041 Resources
- SC-050 Wholesale Rules
- SC-051 Bulk Orders
- SC-057 Distributor Activity Reports

Keep optional screens outside baseline journeys unless they are explicitly approved.

Do not invent or hardcode unapproved commercial or policy rules, including:

- Product prices, ingredients, product claims or SKU details.
- Tax, shipping, delivery or payment rules.
- Distributor eligibility, commission or qualification rules.
- Referral attribution or cashback rates and entitlements.
- KYC requirements or acceptance criteria.
- Legal policies, testimonials or customer endorsements.

Use clearly labelled illustrative data for prototype demonstrations. Do not present simulated values as live business data.

---

## 5. Current project state

This section reflects verified repository inspection completed on `2026-11-23`. Detailed screen statuses, workflows, and defects are maintained in `PROJECT_STATE.md`.

### 5.1 Known direction

- Stage 1 established a 60-screen React/TypeScript frontend (`SC-001`–`SC-060`) incorporating Chinaza's Figma direction for customer-facing screens, the Screen ID Mismatch Register reconciliations, and Nature Field's forest green / warm neutral / editorial serif visual system.
- Phase 1 audit for Stage 2 has been completed (`implementation_plan.md` artifact) covering all 60 screens, cross-portal journeys, dashboard UX, technical architecture gaps, and P0–P3 remediation items.
- User-confirmed Stage 2 technical direction: isolated **Demo Authentication Mode** behind typed auth interfaces, **centralised mock service layer with versioned `localStorage` persistence and reset**, and **exception-first triage dashboards with SVG trend charts** (captured in `architecture/decisions/ADR-001` through `ADR-004`).
- The application remains a client-side prototype with simulated data and workflows and is **not yet production-secured or backend-integrated**.

### 5.2 Verified repository facts

| Item | Current verified value |
|---|---|
| Framework and version | React `^19.0.1` (`react-dom` `^19.0.1`) |
| Language and version | TypeScript `^7.0.2` (strict bundler resolution, ES2022 target) |
| Build tool | Vite `^8.3.0` (`@vitejs/plugin-react` `^6.1.1`) |
| Package manager | `npm` (`package.json`; `bun.lock` also present in root) |
| Application entry point | `index.html` → `/src/main.tsx` → `src/App.tsx` |
| Routing library and route definitions | Custom History-API router (`src/app/router.tsx`) + declarative route tables & `RoleGuard` (`src/App.tsx`); canonical inventory in `src/data/screenRegistry.ts` |
| State management | Centralised React Context (`src/app/AppStateContext.tsx`) delegating async operations to service adapters and exposing derived selectors (`activeDistributor*`, `distinctCustomers`, triage queues) |
| Styling system | Tailwind CSS v4 (`@tailwindcss/vite` `^4.3.3`, `@import "tailwindcss";` in `src/index.css`) + `src/styles/tokens.json` & `src/styles/tokens.ts` |
| Test framework | Node built-in test runner (`node:test`) via `tsx --test` (`src/data/screenRegistry.test.ts`, `src/utils/commerce.test.ts`, `src/services/services.test.ts`: 17/17 passing) + headless Chromium Playwright E2E checks |
| Data/service layer | Typed service interfaces (`src/services/contracts.ts`), isolated `DemoAuthAdapter` (`src/services/demoAuthService.ts`), `LocalStorageMockAdapter` (`src/services/mockBusinessService.ts`), versioned `nf.v2.*` storage with corruption recovery & key sanitization (`src/services/storage.ts`), and RBAC helpers (`src/domain/permissions.ts`) |
| Backend/API status | Client-only SPA in runtime (`express` `^4.21.2` & `@google/genai` `^2.4.0` exist as template dependencies in `package.json` but are not wired) |
| Deployment status | Not deployed to production; Vite production build (`npm run build`) and TypeScript check (`tsc --noEmit`) verified locally |

### 5.3 Current delivery stage

**Stage 2 Completed (Frontend UX Simulation):** Isolated Demo Authentication Mode (`DemoAuthCard`, `RoleGuard`, `DemoControlDrawer`), versioned `localStorage` service adapters (`nf.v2.*`), distributor persona scoping, exception-first triage dashboards with SVG charts (`SC-044`, `SC-030`), `NotFoundRecovery`, and responsive mobile cards are implemented and verified.

All business data, payment simulations, CRM logs, and Demo Authentication guards remain **frontend UX demonstrations only — not production security or backend integration**. Commercial `[TBC]` items in `OPEN_DECISIONS.md` remain open pending client sign-off.

---

## 6. Target architecture principles

The following are target principles. They are not claims that the repository already implements them.

### 6.1 Frontend structure

Prefer clear separation between:

- Application bootstrap and configuration.
- Route definitions and route guards.
- Experience-specific layouts.
- Reusable UI components and design tokens.
- Feature modules.
- Typed domain models.
- Client-side state.
- Form schemas and validation.
- Mock data and mock service implementations.
- API contracts and production service adapters.
- Tests and test fixtures.

Avoid a monolithic application file, duplicated business logic, circular dependencies and screen components that directly own unrelated business rules.

### 6.2 Suggested conceptual structure

Adapt this structure to the actual framework and existing repository. Do not force a folder structure without inspecting the current code.

```text
src/
  app/
    routes/
    providers/
    config/
  components/
    ui/
    shared/
  features/
    storefront/
    customer/
    distributor/
    admin/
    content/
  layouts/
  domain/
    models/
    schemas/
    permissions/
  services/
    contracts/
    mock/
    adapters/
  state/
  styles/
  assets/
  test/
```

Use feature boundaries that reflect the product's real domains. Avoid creating abstractions that add complexity without improving maintainability.

### 6.3 Service boundary

Screens and UI components should depend on typed service interfaces, not directly on hardcoded mock arrays or future vendor SDKs.

The prototype may use mock implementations. Production implementations should be replaceable behind the same well-defined service contracts where appropriate.

### 6.4 Server authority

The production server—not browser code—must be authoritative for:

- Authentication and authorisation.
- Product price and order totals.
- Payment verification and payment status.
- Order creation and order state transitions.
- Distributor eligibility and sponsor relationships.
- Referral attribution.
- Cashback calculations and entitlements.
- KYC decisions and access to verification documents.

Payment callbacks must be independently verified, idempotent and auditable. CRM availability must not determine whether a valid order or payment exists.

### 6.5 Security and privacy

- Never place secrets, private keys or privileged credentials in frontend code.
- Enforce permissions on the server, not only by hiding frontend navigation.
- Isolate customer and distributor data by authorised ownership and role.
- Restrict KYC documents to authorised reviewers.
- Log sensitive administrative actions.
- Avoid exposing private records in browser logs, test fixtures or public assets.

---

## 7. Screen and workflow governance

Every screen must map to a defined requirement and user journey.

For each screen, record:

- Screen ID and canonical name.
- Experience and user role.
- Route.
- Entry points and exit paths.
- Main user tasks.
- Data displayed and changed.
- Permission requirements.
- Loading, empty, error, success and restricted states.
- Related tests.
- Implementation status.

Use only these status values:

- **Not started**
- **In progress**
- **Implemented — unverified**
- **Verified**
- **Blocked**
- **Deferred**
- **Out of scope**

A screen is not **Verified** merely because it renders. Its relevant navigation, interactions, states, permissions and responsive behaviour must be tested.

A workflow is complete only when its end-to-end transitions and expected state changes have been verified.

---

## 8. Design system governance

Maintain one coherent design system across the five experiences while allowing role-specific layouts and information density.

Document and reuse:

- Colour tokens.
- Typography scale.
- Spacing scale.
- Grid and responsive breakpoints.
- Radius, borders and elevation.
- Buttons and interaction states.
- Form controls and validation feedback.
- Tables, cards, dialogs and notifications.
- Icon style and sizing.
- Accessibility and contrast rules.

Preserve the established Nature Field visual identity unless a deliberate, documented design decision changes it.

Do not introduce arbitrary visual styles on individual screens. Shared components should be the default where patterns are genuinely shared.

---

## 9. Architecture decision records

Any significant architectural change must be recorded before or alongside implementation.

Create a short decision record containing:

- **ID:** ADR-001, ADR-002, etc.
- **Date**
- **Status:** Proposed, Accepted, Rejected or Superseded.
- **Context:** The problem or constraint.
- **Decision:** What was chosen.
- **Alternatives:** What else was considered.
- **Consequences:** Benefits, costs and migration implications.
- **Affected modules and screens**

Do not silently change an accepted architecture decision. Record a superseding decision and explain why.

---

## 10. Quality gates

Before merging or treating a substantial change as complete, run the checks supported by the repository.

At minimum, assess:

1. Dependency installation and build.
2. Type checking.
3. Linting and formatting, if configured.
4. Unit tests for affected logic.
5. Component or integration tests where appropriate.
6. Critical end-to-end workflow tests.
7. Responsive checks at representative viewport sizes.
8. Keyboard navigation and basic accessibility.
9. Browser console and network errors.
10. Regression checks for affected screens.

Record the exact commands and outcomes. If a check could not be run, state that explicitly.

Do not claim production readiness based only on a successful frontend build.

---

## 11. Change log

Append concise entries for meaningful changes.

| Date | Change | Files/modules affected | Verification | Notes |
|---|---|---|---|---|
| 2026-11-23 | Governance baseline created | `PROJECT_GOVERNANCE.md` | Inspected repository | Updated Section 5.2 with verified Stage 1 codebase facts |
| 2026-11-23 | Documentation & ADR foundation established | `PROJECT_STATE.md`, `ARCHITECTURE.md`, `CHANGELOG.md`, `architecture/decisions/*`, `OPEN_DECISIONS.md`, `SCREEN_COVERAGE.md` | Cross-checked against `src/`, `package.json`, `QA_REPORT.md` | Strict documentation-only milestone; no application code altered |
| 2026-11-23 | Stage 2 product elevation & architecture refactor completed | `src/services/*`, `src/domain/permissions.ts`, `src/app/AppStateContext.tsx`, `src/App.tsx`, `src/components/*`, `src/layouts/*`, `src/features/*` | `tsx --test` 17/17 pass; `tsc --noEmit` 0 errors; `vite build` pass; headless Chromium desktop/mobile E2E pass | Removed unused `PortalSwitcherStrip.tsx`; synced `PROJECT_STATE.md`, `ARCHITECTURE.md`, `CHANGELOG.md` |

Do not record proposed work as completed work.

---

## 12. Session handover template

At the end of each substantial development session, update this section or maintain a separate `PROJECT_STATE.md` using this format:

```markdown
## Session update — YYYY-MM-DD

### Completed
- Only work actually implemented.

### Changed
- Relevant files, modules, routes and components.

### Verification
- Commands/tests executed and their actual results.

### Current state
- What works.
- What remains simulated.
- What is incomplete or unverified.

### Known issues and risks
- Defects, regressions, architectural concerns and blockers.

### Decisions made
- Link to relevant ADRs.

### Next actions
1. Highest-priority next task.
2. Following task.
3. Outstanding validation.
```

---

## 13. Mandatory instructions for AI coding agents

When working in this repository:

1. Read this document before substantial work.
2. Inspect the real files; do not rely on assumptions from previous conversations.
3. Respect the source-of-truth hierarchy and scope controls.
4. Do not remove or rewrite working features without documenting the reason and replacement.
5. Do not silently change screen IDs, route meanings, user permissions or business rules.
6. Keep mock data and production service boundaries explicit.
7. Prefer small, reviewable changes over uncontrolled rewrites.
8. Update the project state, architecture records and change log after substantial work.
9. Run relevant tests and report their actual results.
10. Identify uncertainty rather than inventing missing requirements.
11. Ask for a decision when requirements conflict or a change would affect scope, commercial rules, security or architecture materially.
12. Never describe the prototype as production-ready unless the full production requirements have been implemented and independently verified.

**The governing principle: the code, requirements, architecture documentation and reported project state must remain consistent.**
