# Nature Field — Digital Commerce & Distributor Management Platform (Frontend)

Complete, responsive, modular React + TypeScript frontend implementation for **New Nature Beauty Cosmetics Ltd**, reconciling:
- **Nature Field PRD v4.2** (60-screen canonical inventory `SC-001`–`SC-060` + `E`/`B`/`X`/`F` scope governance)
- **Screen ID Mismatch Register** (restoring canonical mapping for `SC-029`–`SC-043`, `SC-050`–`SC-054`, `SC-057`)
- **Chinaza's Figma Designs** (Homepage Option A editorial hierarchy, Shop filter layout, Product Detail purchase column, Cart, and Checkout)
- **Claude HTML Prototype** (operational screen patterns elevated into connected, maintainable React components)

---

Start with the [Nature Field documentation index](./docs/README.md) for foundational sources, expanded product requirements, reconciliation and operational records. The connected local foundation is not a hosted deployment or completion of the five product experiences.

## Architecture & Directory Structure

```
src/
├── app/
│   ├── router.tsx               # History-API SPA router & dynamic route matcher
│   └── AppStateContext.tsx      # Connected application state (cart, orders, applications, KYC, cashback, CMS, RBAC, audit)
├── components/
│   ├── BrandMark.tsx            # Provisional Nature Field emblem (marked draft pending final artwork)
│   ├── PortalSwitcherStrip.tsx  # Prototype experience switcher (Public, Customer, Distributor, Admin, Optional X, 60-Screen Map)
│   ├── ProductCard.tsx          # Storefront product card with illustrative price & quick-add
│   └── ui.tsx                   # Accessible shared primitives (Button, FormField, StatusBadge, StatCard, Modal, ToastHost)
├── data/
│   ├── screenRegistry.ts        # Canonical 60-screen inventory (SC-001 to SC-060)
│   ├── screenRegistry.test.ts   # Unit tests verifying 60 screens & scope flags
│   └── mockData.ts              # Governance-compliant illustrative datasets
├── features/
│   ├── public/                  # SC-001 to SC-014 + /screen-map explorer
│   ├── commerce/                # SC-015 to SC-021 (Shop, Category, Product Detail, Search, Cart, Checkout, Confirmation)
│   ├── customer/                # SC-022 to SC-028 (Auth, Overview, Orders, Order Detail, Profile, Addresses, Recovery)
│   ├── distributor/             # SC-029, SC-030, SC-034..SC-040, SC-042, SC-043
│   ├── admin/                   # SC-044..SC-049, SC-052..SC-056, SC-058..SC-060
│   └── extensions/              # Segregated Optional (X) screens: SC-031, SC-032, SC-033, SC-041, SC-050, SC-051, SC-057
├── layouts/
│   ├── PublicCommerceLayout.tsx # Storefront header, mobile drawer & botanical green footer
│   └── PortalLayouts.tsx        # Customer, Distributor, Admin & Optional (X) portal shells
├── styles/
│   ├── tokens.json              # Exportable design token source
│   └── tokens.ts                # TypeScript token palette & typography helpers
├── types/index.ts               # Full TypeScript domain models
└── utils/
    ├── commerce.ts              # Pure filtering, cart math, cashback ledger summary & sponsor cycle guard
    ├── commerce.test.ts         # Node test suite for pure commerce & hierarchy logic
    └── validation.ts            # Inline form validation rules
```

## Five Experiences & Scope Governance (demo unless otherwise noted)

- **Experience A — Public Website (`SC-001`–`SC-014`)**: Brand home with a three-image carousel and collection scroll cue, About with brand story and standards, Contact with a photographic hero and validated enquiry form, FAQs, distributor onboarding timeline and application, learning journal, and policy drafts. Motion respects reduced-motion preferences.
- **Experience B — Ecommerce (`SC-015`–`SC-021`)**: Illustrative catalogue filtering/sorting, category collections, product detail with SKU variants & tabs, global search, and a shopping bag with a floating mini-cart for editing quantities and reviewing the subtotal. The mini-cart opens the existing checkout and stays out of the checkout flow. Checkout uses simulated payment states (`Success`, `Pending`, `Failed`) and provides order confirmation receipts. Production builds block checkout and ordering.
- **Experience C — Customer Account (`SC-022`–`SC-028`)**: Connected mode supports sign-in and sign-out for provisioned customers, the account homepage, and persistence of the account holder's display name. Registration, verification, recovery, addresses and orders are not connected. Demo screens remain separate.
- **Experience D — Baseline Distributor Centre (`SC-029`, `SC-030`, `SC-034`–`SC-040`, `SC-042`, `SC-043`)**: Application status tracking & correction resubmission (`SC-029`), overview (`SC-030`), own purchases, privacy-masked referrals (`SC-036`/`SC-037`), 4-state cashback ledger (`Estimated`, `Pending`, `Approved`, `Reversed` — with no self-withdrawal button), metadata-only KYC upload (`SC-040`), business profile, and support ticketing (`SC-043`).
- Distributor application and status are local demos, not submissions or authoritative lookups, and are unavailable outside demo development. Distributor sign-in, invitation (`/distributor/auth?view=invite`), recovery and reset forms do not connect to identity or delivery services. Staff invitation (`/admin/auth?view=invite`) and recovery forms are likewise unconnected; provisioned staff sign-in requires the connected foundation.
- **Experience E — Business Administration (`SC-044`–`SC-049`, `SC-052`–`SC-056`, `SC-058`–`SC-060`)**: Connected staff access includes the dashboard at `/admin` and the configuration workspace at `/admin/foundation`. The dashboard only reports authorised, account-owned draft and audit activity. Other business modules still use demo workflows and are unavailable in connected builds.
- **Segregated Optional Extensions (`X`)**: `SC-031`, `SC-032`, `SC-033`, `SC-041`, `SC-050`, `SC-051`, `SC-057` are isolated under `/extensions/*` and excluded from baseline menus pending formal commercial sign-off.

## Running Locally (VS Code & Node.js)

`npm run dev` is an explicitly local development demo: the persona switcher, mock business
services and local demo state are not authentication or real transactions. Do not expose this
development server as a production service. `npm run dev:connected` disables demo authority and
uses the local staff foundation. The production build also disables demo controls and adapters,
ignores stored demo sessions, blocks simulated transactions and fails closed for unconnected
customer, distributor and administration routes. It can reach the existing staff foundation only
through its same-origin API; it does not make that foundation production-ready.

```bash
npm install
npm run dev       # Starts the demo server on port 3100
npm run lint      # TypeScript check (tsc --noEmit)
npm run build     # Production Vite bundle
npx playwright test -c e2e/production-separation.config.ts # Test the built bundle
npx --yes tsx --test src/data/screenRegistry.test.ts src/utils/commerce.test.ts
```

## Backend Integration Readiness Notes

### Connected development slice

Use Node.js 24 LTS and native Windows PostgreSQL 18; neither Docker nor a cloud database is needed locally.

The connected development server supports a local-only **Developer Mode**:

- Normal storefront: `http://127.0.0.1:3100/`.
- Developer navigation: `http://127.0.0.1:3100/?dev=1`. Open the floating code icon to switch experiences or search all 60 canonical screens and the supplementary access routes.
- Role switches open the actual customer, distributor and admin dashboards with fictional personas, not real accounts. Preview writes use tab-local storage and never call the connected API. Use the launcher to inspect status and dependencies or fail the next fixture write to test error handling. Use fictional inputs only.
- The wholesale cart supports adding variants and changing carton quantities across reloads. Pack sizes, tiers and totals are illustrative, not approved terms; wholesale submission is disabled. The real staff foundation workspace is not simulated. Exit Developer Mode or remove `dev=1` to restore ordinary access checks.
- In the dashboard previews, Customer prioritises deliveries and shopping, Distributor links directly to the wholesale catalogue and cart, and Admin pairs order activity with exception queues. The connected customer and staff dashboards keep their existing account-scoped sources; operational data without an authoritative service remains unavailable outside preview.
- Developer Mode is enabled only by Vite's local connected serve mode. It is not enabled in Vite preview, the Railway staging artifact, or any production build. Run `npm run test:developer` to verify the local mode without interrupting the main preview.

> **Installation options.** If you have administrator rights, use **Option A** (the EDB interactive installer, port 5432). If you do not have admin rights, or the installer is unavailable, use **Option B** (the EDB binary archive as a user-level instance) — this is the method currently provisioned on this machine, listening on **127.0.0.1:55432** because another process already uses 5432. Pick one; the role/database, env, migration and run steps (3–5) are identical apart from the port in `DATABASE_URL`.
>
> **Option B (no admin, user-level instance):**
> ```powershell
> # Download the official EDB binary archive and extract only what the server needs.
> $pg = "$env:USERPROFILE\pg-bin"
> # (download postgresql-18.x-windows-x64-binaries.zip from get.enterprisedb.com, then:)
> tar.exe -xf "$pg\pg18.zip" -C $pg            # extracts to $pg\pgsql
> $bin = "$pg\pgsql\bin"; $data = "$pg\data"
> & "$bin\initdb.exe" -D $data -U postgres -A scram-sha-256 --pwfile=<pwfile> -E UTF8 --locale=C
> Add-Content "$data\postgresql.conf" "`nlisten_addresses = '127.0.0.1'`nport = 55432`nlogging_collector = on`nlog_directory = 'log'`n"
> & "$bin\pg_ctl.exe" -D $data start          # stop later with: pg_ctl -D $data -m fast stop
> ```
> Then create the roles/databases with `psql` exactly as in Option A, connecting with `-p 55432`, and grant each role its schema: `ALTER SCHEMA public OWNER TO nf_dev;` (and `nf_test` in the test database).

1. Download the Windows x64 PostgreSQL **18** interactive installer from the [official Windows download page](https://www.postgresql.org/download/windows/), which links to EDB. Run it as administrator. Select **PostgreSQL Server** and **Command Line Tools** (pgAdmin is optional; Stack Builder is not needed). Use the default installation/data directories and port `5432` unless they conflict. Set and retain a strong `postgres` administrator password locally. Keep `listen_addresses` at `localhost`, do not add remote `pg_hba.conf` entries or open the firewall, and keep password authentication for loopback connections.
2. Open PowerShell and connect with the administrator password at the prompt:

   ```powershell
   Set-Location 'C:\Users\DELL\antigravity\Nature-Field'
   $pg = 'C:\Program Files\PostgreSQL\18\bin'
   & "$pg\psql.exe" -h 127.0.0.1 -p 5432 -U postgres -d postgres -W
   ```

   At the `psql` prompt, run the following, entering different generated passwords when `\password` prompts. These are local, non-superuser roles; do not reuse the administrator password.

   ```sql
   SHOW server_version;
   SHOW listen_addresses;
   CREATE ROLE nf_dev LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
   \password nf_dev
   CREATE DATABASE nature_field_dev OWNER nf_dev;
   CREATE ROLE nf_test LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
   \password nf_test
   CREATE DATABASE nature_field_test OWNER nf_test;
   \q
   ```

3. Copy `.env.example` to `.env` if it does not already exist. Set `DATABASE_URL` to the development role and database, percent-encoding special characters in the password, and populate `BETTER_AUTH_SECRET` with a local random value generated with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep both out of Git, chat and logs. Provision an explicitly disposable development identity:

   ```powershell
   npm.cmd ci
   npm.cmd run db:generate
   npm.cmd run db:check
   npm.cmd run db:migrate
   $env:NF_ALLOW_DEV_SEED = 'true'
   npm.cmd run db:seed -- staff@example.test admin
   Remove-Item Env:\NF_ALLOW_DEV_SEED
   ```

4. From the project directory in separate PowerShell terminals run `npm.cmd run backend:dev`, `npm.cmd run dev:connected`, and `npm.cmd run worker:dev`. Open `http://127.0.0.1:3100/admin/auth` and sign in with a provisioned staff account to reach `/admin/foundation`. `BETTER_AUTH_URL` must match the frontend origin you open (it is the trusted origin for sign-in); use `http://127.0.0.1:3100` for the default dev port. The API binds to `127.0.0.1:3101`; `/api/foundation/v1/health` checks liveness and `/api/foundation/v1/ready` checks database readiness. The connected session does not authorise other demo routes. A production build uses the same-origin foundation API only if one is configured separately; it otherwise reports the service unavailable.
5. For integration and browser tests, stop development servers, use a **separate** PowerShell terminal and set its process-local `DATABASE_URL` to the test role and `nature_field_test` (a gitignored `.env.test` is convenient). Set a separate `BETTER_AUTH_SECRET`. Run `npm.cmd run db:migrate`, `npm.cmd run test:backend`, and `npm.cmd run test:e2e` (the Playwright config uses the installed Chrome via `channel: 'chrome'`; set `NF_E2E_PORT` and a matching `BETTER_AUTH_URL` if 3100 is busy). Use only synthetic test records. Run `npm.cmd test`, `npm.cmd run lint`, and `npm.cmd run build` for demo regression and compilation.

The legacy SQLite file, if present, remains under `%LOCALAPPDATA%\NatureField\foundation.sqlite`. It is not read by the new backend, and no legacy or demo data is imported. Keep a private recovery copy until cutover is verified.

**Backup and restore:** Use an access-controlled directory outside the repository. Prompt for passwords rather than placing them on the command line. Restore into a new database owned by `nf_dev`; verify records and readiness there before redirecting any development process. Never restore over a working database.

```powershell
& "$pg\pg_dump.exe" -h 127.0.0.1 -U nf_dev -W -Fc -f 'C:\PrivateBackups\nature_field_dev.dump' nature_field_dev
& "$pg\createdb.exe" -h 127.0.0.1 -U postgres -W -O nf_dev nature_field_restore
& "$pg\pg_restore.exe" -h 127.0.0.1 -U nf_dev -W --no-owner --no-privileges --exit-on-error -d nature_field_restore 'C:\PrivateBackups\nature_field_dev.dump'
```

The [REST OpenAPI contract](./server/openapi.yaml) covers the connected foundation. The outbox worker acknowledges only internal audit markers; it does not deliver external events. Private filesystem storage is an unexposed adapter, not a KYC or media endpoint. Before production, deploy a same-origin API/frontend configuration over HTTPS, separate migration and runtime privileges, and approve identity recovery/invitation, MFA and storage operations.

For customer testing, use a disposable `@example.test` address and set the process-local
`NF_ALLOW_DEV_SEED=true` and `NF_DEV_CUSTOMER_PASSWORD` (20–128 characters), then run
`npm run db:seed -- customer@example.test customer`. Clear both environment variables
after provisioning. Sign in at `/account/auth`. The command never prints the customer
password and only runs against a dedicated loopback development/test database.

### Railway staging: connected workflows only

The staging service serves the production SPA and foundation API on the same
origin. It includes the connected staff dashboard and provisioned customer
account/profile workflow. It does not enable demo transactions, public registration,
distributor identity, checkout, wholesale ordering, or private uploads. Deploy only to an isolated
Railway **staging** environment with synthetic data.

| Setting | Web service |
| --- | --- |
| Builder | Railpack, with `RAILPACK_NODE_VERSION=24`, `RAILPACK_NO_SPA=true`, and `RAILPACK_PRUNE_DEPS=false` (`tsx` and Prisma CLI are required at runtime or pre-deploy). |
| Build command | `npm run build:staging` |
| Pre-deploy command | `npm run db:migrate` |
| Start command | `npm run start:staging` |
| Readiness path | `/api/foundation/v1/ready` (requires PostgreSQL 18 and readable identity, staff, draft, audit and outbox tables) |
| Runtime variables | `NODE_ENV=production`, `DATABASE_URL` referencing the private PostgreSQL 18 staging service, `BETTER_AUTH_URL` set to the exact public HTTPS origin (no trailing slash), and a unique secret `BETTER_AUTH_SECRET` (at least 32 characters). Railway supplies `PORT`. Do not set `NF_ALLOW_DEV_SEED`. |

Use a private worker service with the same source, Node/build settings and the
start command `npm run worker:dev`. Give it only the staging database connection;
start it after the web service applies migrations. It needs no public domain or
object-storage credentials. Configure restricted runtime database credentials
separately from schema-migration credentials before exposing the environment
beyond controlled testing. Keep host access restricted until the proxy
trust, identity provisioning and rate-limit policy are reviewed. `noindex` is
not access control.

For a local release smoke test, build with `npm run build:staging`, then run
`npm run test:staging` with the migrated **test** database and test auth secret
in the process environment. The production artifact and API share a separate
loopback port (3110 by default), so development services can stay up. On Railway,
verify `GET /api/foundation/v1/ready` returns 200, open `/admin/auth` directly
over HTTPS, and confirm `GET /api/foundation/v1/session` returns 401 before
sign-in. An authenticated smoke test requires separately authorized staging
staff provisioning; the development seed command is intentionally unavailable.

1. **Authoritative Pricing & Totals**: Cart and Checkout display explicit *illustrative* prices and delivery fee placeholders (`₦2,500`). Production checkout must recalculate prices, shipping zones, discounts, and taxes exclusively on the backend.
2. **Payment Verification**: Demo checkout simulates payment states (`Paid`, `Pending`, `Failed`) for QA testing; production checkout is unavailable and requires server-verified webhook reconciliation before fulfilling orders or accruing cashback.
3. **Authentication & RBAC**: Demo role switching is limited to local development/test. Connected staff and provisioned customer routes check server-issued sessions and their respective access records; public customer registration and distributor identity remain unconnected.
4. **KYC Private Storage**: KYC file fields submit metadata references only (`nin_slip_****.pdf`) to avoid exposing PII in client state. Production must upload to encrypted private object storage with signed time-limited reviewer URLs.
5. **DuceCRM Sync**: Demo support enquiries (`SC-003`, `SC-043`) persist locally with `Logged (CRM Unverified)`; production enquiry submission is unavailable until an authoritative service is connected.
