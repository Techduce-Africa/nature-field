# ADR-001: Demo Authentication Mode and Client-Side Role Guards

- **ID:** ADR-001
- **Date:** 2026-11-23
- **Status:** Accepted (Pending Stage 2 Implementation)

## Context
In the Stage 1 codebase, `AppStateContext` tracks `activeRole` and `customerSignedIn`, yet neither the routing logic in `src/App.tsx` nor `PortalSwitcherStrip` enforces them. Any unauthenticated visitor can open `/account`, `/distributor`, `/admin/kyc-review`, or `/admin/cashback-approvals`, while `SC-022` Login/Register lacks real credential gating or role differentiation for Customer, Distributor, and Staff personas. At the same time, no production auth server exists during this frontend development stage.

## Decision
Implement an isolated **Demo Authentication Mode** behind a typed `IAuthService` contract (`DemoAuthAdapter`):
1. Accept any non-empty username/email and any non-empty password for Customer (`/account/auth` `SC-022`), Distributor (`/distributor/auth`), and Staff/Admin (`/admin/auth`) login forms—without real email verification, OTP, or hardcoded secret credentials.
2. Wrap Customer, Distributor, and Admin routes in declarative client-side `RoleGuard` boundaries enforcing role-specific access (`customer`, `distributor_applicant`, `approved_distributor`, `ops_staff`, `finance_reviewer`, `kyc_reviewer`, `admin`).
3. Provide a clear demo logout function and interactive role/persona switcher for QA testing.
4. Keep Demo Auth session state (`nf.v2.demo_session`) strictly separated from business data persistence and never persist passwords or secrets.
5. Clearly label Demo Authentication Mode in the UI as **frontend UX demonstration only — not production security**.

## Alternatives
- **Permissive demo preview with warning banners only:** Rejected because unguarded routes hide broken transitions and fail to exercise login, logout, unauthorized recovery, and staff duty separation (`ops_staff` vs `kyc_reviewer` vs `finance_reviewer`).
- **Real credentials / backend JWT in frontend phase:** Deferred to backend integration phase per governance rules (`PROJECT_GOVERNANCE.md` §6.4).

## Consequences
- **Benefits:** Exercises full login, logout, role-switching, checkout identity binding, and duty-separated admin reviews while remaining cleanly swappable for server-issued sessions behind `IAuthService`.
- **Costs / Migration:** Requires adding explicit login routes (`/distributor/auth`, `/admin/auth`) as sub-entry UX guards without altering canonical PRD IDs (`SC-001`–`SC-060`). Production release must replace `DemoAuthAdapter` with server-enforced auth and RBAC middleware.

## Affected Modules and Screens
- Auth service & route guards (`src/app/`, `src/layouts/`)

## Approved connected runtime (OD-19)

The demo decision above remains valid for demo UX only. The connected application uses the existing React 19/TypeScript 7/Vite 8/Tailwind 4 frontend, Node.js 24 LTS and a modular Express monolith. PostgreSQL 18 and stable Prisma 7 (not Prisma 8 RC) are the persistence baseline. Better Auth uses the Prisma adapter; the server derives the actor from the session and checks explicit staff status, permission and resource ownership. Customer and distributor identity contexts do not inherit staff permissions. The connected slice does not offer public registration, invitation/recovery delivery or MFA.

Use REST/OpenAPI and Zod at the API boundary, private filesystem storage locally with an eventual S3-compatible adapter, and a transactional PostgreSQL outbox with a dedicated worker. Git/GitHub and GitHub Actions support existing tests, Supertest integration tests and Playwright. Keep domain boundaries in-process; no microservices, Redis or Kubernetes are introduced. Hosting, provider selection and production operational controls remain approval-dependent. Approval of this target does not certify its migration or production readiness.
- `SC-005`, `SC-020`, `SC-022`–`SC-028`, `SC-029`–`SC-043`, `SC-044`–`SC-060`
