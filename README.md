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
- **Experience B — Ecommerce (`SC-015`–`SC-021`)**: Connected catalogue, product detail and search use persistent products/SKUs. Customer carts and checkout use server-authoritative prices, stock and configured delivery/payment methods. Bank-transfer and pay-on-delivery receipts are recorded by staff only after actual receipt; no online gateway is simulated. Legacy fixture commerce remains isolated.
- **Experience C — Customer Account (`SC-022`–`SC-028`)**: Connected registration, sign-in/out, dashboard, profile, addresses, cart/checkout, order history/tracking, notifications and support. Customer and distributor portals use a responsive left sidebar. Email verification and password recovery still require an email integration; no delivery is claimed.
- **Experience D — Distributor Centre**: Connected application/approval/activation, sign-in, dashboard, wholesale catalogue and multi-product cart, own purchases/fulfilment tracking, scoped referrals, configured cashback/referral earnings, profile, notifications and support. The portal uses the shared responsive left sidebar. Legacy cashback URLs open the connected earnings ledger; KYC and referral-detail fixture routes remain unconnected and are not production capabilities.
- In connected builds, applicants submit at `/distributors/apply` with a KYC category, upload the required private documents and track their status using their reference and application email. A reviewer at `/admin/applications` accepts documents or requests corrections and marks identity checks verified; approval is blocked until required checks pass, and an active wholesale tier can be assigned on approval. The administrator verifies the recipient and shares the activation link privately; it expires after 72 hours and can be replaced before use. The recipient sets their password and signs in to the distributor centre. Existing accounts are not reset by this process. Automated invitation delivery and password recovery are not connected.
- **Experience E — Business Administration (`SC-044`–`SC-049`, `SC-052`–`SC-056`, `SC-058`–`SC-060`)**: Connected catalogue (with CSV import/export of products, SKUs, prices, stock and low-stock alerts), inventory, distributor applications/KYC/accounts, wholesale and retail orders, customer accounts, CMS, media, activity, support desk and finance/rewards. `/admin/settings` holds the business profile, KYC rules, delivery zones, tax, payment-gateway choice and staff; `/admin/store-settings` controls retail ordering/payment methods; `/admin/finance` controls reward rates and audited ledger records. Staff roles (Super Administrator, Operations, Catalogue, Fulfilment, Finance, Content, Support, KYC Reviewer, Viewer) are enforced by the API.
- **Legacy Optional Extensions (`X`)**: The historical `/extensions/*` fixtures remain isolated. Approved wholesale functionality is implemented at `/distributor/wholesale`, `/distributor/cart` and `/distributor/orders`, with staff configuration/processing at `/admin/wholesale` and `/admin/orders`; it is not deferred to these fixture screens.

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

In the connected Admin Console, open **Settings** to save the internal business profile and access the existing retail checkout, wholesale, finance, content and audit controls. The profile starts blank, is editable only by administrators, and saving it records an audit event. It does not update public site copy, currency or payment and shipping rules. Run `npm run db:migrate` against the local development database before starting the updated API.

Use Node.js 24 LTS and native Windows PostgreSQL 18; neither Docker nor a cloud database is needed locally.

The connected development server supports a local-only **Developer Mode**:

- Normal storefront: `http://127.0.0.1:3100/`.
- Developer navigation: `http://127.0.0.1:3100/?dev=1`. Open the floating code icon to switch experiences or search all 60 canonical screens and the supplementary access routes.
- Screens marked **Connected screen** use the real local API, database and access checks. Run `npm run dev:accounts` when setting up a fresh local database, then restart Vite to prefill the disposable accounts. Use a separate browser context to test applying and activating a new distributor.
- Connected wholesale catalogue, cart, ordering and fulfilment use persisted tiers, offers and inventory. `npm run dev:sample` adds explicitly labelled local sample data; its commercial values are not approved terms. Older fixture-only routes remain isolated from the API.
- `dev:sample` also imports the supplied catalogue photos into the real media library and links missing product galleries through the authenticated APIs. It preserves existing photos, product edits and stock, and is safe to repeat. Nine catalogue products have supplied photos (16 gallery assets); Shea Butter & Honey Shampoo still needs a supplied pack shot. It no longer inserts orders directly: use `dev:scenarios` for real stock-reserving order workflows.
- The connected public shop and product details retain the original editorial hero, filter sidebar, sorting, pagination, galleries and purchase layout. Their data and shopping-bag counts come from the real APIs, not the legacy browser fixtures.
- With the connected services running and existing local credentials, run `npm.cmd run dev:scenarios`. It uses the real HTTP APIs to create **LOCAL QA** retail orders awaiting payment, processing, shipped, delivered and cancelled; wholesale orders submitted, approved, fulfilled and cancelled; a support conversation; and a local credit/payout record. It verifies stock consistency and is repeatable without resetting existing records. It refuses hosted/non-development databases and occupied carts.
- Local scenarios enable pay-on-delivery and use zero delivery only if the local fee was unset. These are **local QA placeholders**, not production policy. No real payment is sent. Configure business-approved delivery/payment rules and reward rates before release. Do not rerun `dev:accounts` on an established database: that old setup command recreates identities and can conflict with order history.
- Customer entry: `http://127.0.0.1:3100/account?dev=1`; distributor: `/distributor?dev=1`; staff: `/admin?dev=1`. Use separate browser contexts per role. Distributor earnings/referrals/profile and customer support/notifications are connected to their own records.
- Distributor account scenarios: after `dev:scenarios` and a Vite restart, open `http://127.0.0.1:3100/distributor/auth?dev=1`. The local-only selector prefills the original distributor, a newly activated account, an active account without a wholesale tier, a suspended account, and a referred salon with submitted/fulfilled orders, support and a scheduled payout record. All sign-ins use real credentials and server grants; the suspended account must be denied and the no-tier account cannot order wholesale.
- The staff application queue also includes **LOCAL QA** awaiting approval, rejected and approved-awaiting-activation applications. The referred salon is attached to the original distributor's actual referral code. Passwords are generated into the ignored local credentials file; existing accounts, decisions, stock and order history are never reset. QA credits and payouts are sample ledger records, not money transfers; reward rates are not invented or changed.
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

1. **Authoritative Pricing & Totals**: Connected retail/wholesale checkout recalculates prices, quantities, delivery and eligibility on the backend. Unconfigured commercial terms block checkout. Local sample prices are not production-approved prices.
2. **Payment Verification**: Connected manual bank-transfer/pay-on-delivery receipts and refunds must reflect actual money movement. No online payment gateway or automatic payouts are configured. Reward rates are explicit settings; fulfilled wholesale orders accrue pending rewards for staff approval.
3. **Authentication & RBAC**: Connected customer registration and distributor activation create real Better Auth credentials and enforce server-side grants. Development persona fixtures are not authority. Email delivery/recovery, staff role management and MFA remain release work.
4. **KYC Private Storage**: KYC file fields submit metadata references only (`nin_slip_****.pdf`) to avoid exposing PII in client state. Production must upload to encrypted private object storage with signed time-limited reviewer URLs.
5. **DuceCRM Sync**: Demo support enquiries (`SC-003`, `SC-043`) persist locally with `Logged (CRM Unverified)`; production enquiry submission is unavailable until an authoritative service is connected.
