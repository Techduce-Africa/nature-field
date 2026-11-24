# Nature Field — Project Governance & Engineering Control

> **Purpose:** This document is the persistent operating contract for AI-assisted and human development in this repository. It keeps project state, architecture, scope, decisions and verification aligned across development sessions.
>
> **Status:** Initial governance baseline. The repository must be inspected before any implementation facts are marked as verified.
>
> **Last reviewed:** 2026-11-23  
> **Authority:** Nature Field PRD v4.2 and formally approved project decisions take precedence over assumptions in this document.

---

## 1. How this document must be used

Read this document before making project changes. Treat it as a living source of project context, not as permission to make unapproved product or commercial decisions.

At the beginning of each substantial development session:

1. Read this file.
2. Inspect the current repository state rather than relying on remembered descriptions.
3. Read the current project state and architecture records, if present.
4. Check recent changes and unresolved decisions.
5. Identify the relevant requirements and screens before editing.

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

This section must be refreshed after repository inspection. The following is the **last known planning context**, not a verified statement about the current repository.

### 5.1 Known direction

- A Google AI Studio-generated React/TypeScript frontend is being developed.
- Existing HTML prototype work and design references are intended to inform the application.
- Chinaza's Figma work is an important visual reference, especially for customer-facing screens.
- The current Nature Field visual direction uses forest green, warm neutrals and editorial typography.
- The next planned stage is a complete screen, workflow, UX and architecture audit before major refactoring.
- The application is currently treated as a frontend prototype with simulated data and workflows unless repository inspection proves otherwise.

### 5.2 Verified repository facts

Update this table only after inspecting the actual codebase.

| Item | Current verified value |
|---|---|
| Framework and version | Not yet verified |
| Language and version | Not yet verified |
| Build tool | Not yet verified |
| Package manager | Not yet verified |
| Application entry point | Not yet verified |
| Routing library and route definitions | Not yet verified |
| State management | Not yet verified |
| Styling system | Not yet verified |
| Test framework | Not yet verified |
| Data/service layer | Not yet verified |
| Backend/API status | Not yet verified |
| Deployment status | Not yet verified |

### 5.3 Current delivery stage

**Planning baseline:** Product experience audit and frontend architecture assessment.

Do not assume that the audit, refactor, backend, security implementation or production deployment has been completed. Update this stage only when evidence exists in the repository and test records.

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
| 2026-11-23 | Governance baseline created | Project documentation | Not applicable | Initial documentation baseline; repository facts still require inspection |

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
