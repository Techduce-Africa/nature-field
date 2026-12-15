# Nature Field — Quality Assurance & Release-Candidate Verification Report

> **Current implementation (2026-12-14, local only):** Customer/distributor left sidebars, customer registration/dashboard/addresses/retail checkout/tracking, staff retail processing/customer management/support/finance, distributor profile/referrals/earnings and in-app notifications are connected. Final connected browser suite **10/10**, PostgreSQL integration **8/8**, unit tests **23/23**, Developer Mode **11/11** and production-isolation tests **10/10** pass. TypeScript and the production build pass. No production release approval is implied; historical results below predate these additions.

The original editorial shop and product-detail layouts now use connected catalogue, cart and checkout APIs. All ten original products and 21 variants remain; 16 supplied gallery images were imported through media APIs across nine products without replacing existing image assignments or stock. Shea Butter & Honey Shampoo has no supplied pack shot and retains an explicit placeholder.

Repeatable local scenarios exercise real APIs and persistent data: five retail order states; submitted, approved, fulfilled and cancelled wholesale orders; support replies; credit, scheduled payout and recorded payout records. Seven distributor applications cover submitted (one), approved (five) and rejected (one), including approval awaiting activation. Four additional credentialed accounts cover newly activated/empty history, active without a tier, suspended access, and a referred salon with orders/support/payout history. Existing accounts and credentials are preserved. The local distributor sign-in scenario selector prefills the ignored local credentials; production excludes them.

Repeated scenario loading passed without duplication. The dedicated QA product has 173 units on hand and 39 reserved; reservations exactly match its open retail and wholesale order lines. No real funds moved or production commercial rates were invented. The final browser run verifies complete retail checkout/staff fulfilment/support and distributor application/activation/bulk order/fulfilment/CMS publishing, not only route loading.

Resolved regressions include the encoded authentication return assertion and mobile table overflow. A subsequent staff sign-in failure was explicitly HTTP 429 from Better Auth's shared per-path test bucket; the browser test now waits for the actual rate-limit response and retries once after the cooldown. Authentication protections remain enabled. The complete connected suite subsequently passed in one run.

Current release gaps: email verification/recovery and automated invitation delivery; approved production commercial rules (delivery fees, tax rate, KYC documents per category); durable hosted storage configuration; online payment gateway credentials if required; promotions/reviews (extra scope). Staff roles, manual KYC, settings and catalogue CSV import are now connected (see §17). Historical sections below are not evidence those modules are complete.

## Slice 2 access review — 2026-11-25

The historical report below predates the standalone access changes. Slice 2 is **not yet at its requested completion gate**: customer/distributor identity, real invitation and delivery, verified verification/reset outcomes, and a complete browser walkthrough remain unavailable or unverified.

| Area | Implemented and tested | Connected / remaining |
|---|---|---|
| Customer sign-in, registration, recovery and reset | Forms, field validation, visibility controls, optional marketing choice, unavailable feedback and navigation tested. | No customer identity service, session, authoritative redirect, duplicate-account response, delivery or token validation. Marketing choice is not saved. |
| Customer verification | Six inputs, advance/backspace/paste, masked query destination and unavailable resend tested. | No delivery, actual cooldown, verification pending/invalid/expired/success or verified email destination. Query email is not server-verified. |
| Customer exceptions | Expired/ended-session notice, unavailable service and input errors tested. | Revocation, restriction, duplicate submissions against a service, network errors, server sign-out and authenticated return are not connected or tested. |
| Distributor application | Local demo submission-to-status reference handoff and approved-state separation tested; correction interface remains demo-only. | No authoritative application lookup, provisioning, invitation, activation, KYC or eligibility services. |
| Distributor and staff invitation | Separate credential and acknowledgement forms, validation and explicit unavailable/unknown-token feedback tested. | No invitation delivery, approved invitation terms, token verification, expiry/revocation decision or activation confirmation. |
| Distributor sign-in/recovery/reset | Forms, sign-in and recovery unavailable feedback, and responsive rendering tested. | No distributor identity or recovery service; eligibility and KYC outcomes cannot be established. Reset submission and correction/KYC state transitions were not fully exercised in this run. |
| Staff sign-in | Connected sign-in, invalid credentials, session restoration/expiry, sign-out, suspended access, viewer denial and protected drafts tested. | Better Auth is connected only to the local foundation. Staff recovery, invitation, MFA, remote revocation management and other admin screens are not connected. |
| Layout and accessibility | Access routes checked for zero overflow at 390, 768 and 1440px; verification keyboard focus/paste and password visibility tested. Slice 1 navigation and customer overflow regressions pass. | No full assistive-technology audit or exhaustive keyboard testing of every control. |

Evidence: frontend Playwright **21 passed**, connected Playwright **5 passed**, PostgreSQL integration **2 passed**, unit tests **17 passed**, `npm.cmd run lint` and `npm.cmd run build` passed; `git diff --check` passed. The build reports existing Vite `__dirname` and large-chunk warnings. Better Auth reports a shared rate-limit bucket because a trusted client IP is not configured.

An attempted new video walkthrough was blocked because the integrated browser reported the page as hidden even after requesting visibility. Screenshots were captured by Playwright; no new walkthrough is claimed. Typed customer/distributor identity adapter contracts and server-authoritative workflow states remain to be designed against supported services.

> **Last updated:** 2026-11-24  
> **Milestone:** Release Candidate Audit & Verification  
> **Status:** All tests passing (17/17), TypeScript clean (0 errors), production build verified, all 58 routes operational (HTTP 200).

---

## 1. Automated Test Suite Verification

### Configured Test Command & Execution
```cmd
npm test
```
**Mapped script:** `tsx --test src/data/screenRegistry.test.ts src/utils/commerce.test.ts src/services/services.test.ts`

### Test Outcome: 17 Passed / 0 Failed (100% Pass Rate)
```text
✔ SCREEN_REGISTRY contains exactly 60 unique sequential canonical SC IDs (2.24ms)
✔ Baseline (53) vs Optional Extension X (7) counts match PRD v4.2 strictly (1.90ms)
✔ Previously mismatched PRD screens are accurately remapped (0.38ms)
✔ Experience portal screen totals match PRD breakdown (14, 7, 7, 15, 17) (0.44ms)
✔ storage persists v2 state, recovers from corruption/version mismatch, and strips sensitive keys (11.27ms)
✔ DemoAuthAdapter supports any non-empty demo login, rejects blanks, switches personas, and omits passwords (4.01ms)
✔ permissions enforce duty separation between ops_staff, kyc_reviewer, finance_reviewer, and admin (0.44ms)
✔ LocalStorageMockAdapter handles checkout outcomes, refund cashback auto-reversal, validation, and simulated write errors (7.10ms)
✔ formatNgn formats Nigerian Naira cleanly without decimals (59.74ms)
✔ filterAndSortProducts filters by category, search query, stock, and price sorting (1.26ms)
✔ Cart operations add, increment, update, remove, and compute pickup vs courier delivery totals (1.01ms)
✔ summarizeCashbackByStatus keeps Estimated, Pending, Approved, and Reversed distinct (0.34ms)
✔ validateSponsorAssignment rejects self-referral and circular chains (1.04ms)
✔ Form validations catch missing/malformed inputs and pass clean payloads (1.30ms)
✔ aggregateDistinctCustomers merges retail checkout orders with registered profile (0.64ms)
✔ Distributor scoping isolates own purchases, cashback ledger, and downline referrals (0.86ms)
✔ Triage queue builders surface pending operations, KYC compliance, and finance exceptions (0.96ms)

ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

### Explanation of Prior Exit Code 1 Incidents
1. **Missing `"test"` Script**: An earlier run of `cmd /c "npm test"` failed with `npm error Missing script: "test"`. The project was initially bootstrapped from a starter template that defined only `"dev"`, `"build"`, `"preview"`, `"clean"`, and `"lint"`. This was resolved by adding `"test": "tsx --test src/data/screenRegistry.test.ts src/utils/commerce.test.ts src/services/services.test.ts"` directly into `package.json`.
2. **Windows PowerShell Execution Policy Restrictions**: Direct execution of `npx` from Windows PowerShell emitted `PSSecurityException (UnauthorizedAccess)`. Running standard scripts through `cmd /c` bypassed the local execution policy hurdle cleanly.
3. **PowerShell Inline Quote Parsing**: Ad-hoc node inline one-liners with complex double-quote regexes failed PowerShell's AST parser before reaching Node.js. Dedicated test files and scripts executed through `npm test` execute deterministically.

---

## 2. TypeScript Quality & Production Build

### TypeScript Verification
```cmd
npm run lint
```
**Outcome:** `tsc --noEmit` exited with **0 errors**.

### Production Vite Build
```cmd
npm run build
```
**Outcome:** Production client environment built in 3.31s with zero bundle errors:
- `dist/index.html` (1.49 kB)
- `dist/assets/index-_kIcW659.css` (44.23 kB)
- `dist/assets/index-BpIjhlbc.js` (589.55 kB)

---

## 3. Screen Inventory & Route Probe (58 Routes Audited)

Direct automated HTTP probing verified all 58 canonical routes return **HTTP 200** with zero 404s:
- **Public Experience (14 Baseline screens)**: `/`, `/about`, `/contact`, `/help`, `/distributors`, `/distributors/how-it-works`, `/distributors/faq`, `/distributors/apply`, `/learn`, `/learn/protective-styling-essentials`, `/policies/shipping`, `/policies/returns`, `/policies/privacy`, `/policies/terms`.
- **E-Commerce Storefront (7 Baseline screens)**: `/shop`, `/shop/category/Hair%20Shampoo`, `/product/hair-revitalizing-shampoo`, `/search`, `/cart`, `/checkout`, `/checkout/confirmation/NF-ORD-2026-1054`.
- **Customer Account Portal (7 Baseline screens)**: `/account/auth`, `/account`, `/account/orders`, `/account/orders/NF-ORD-2026-1054`, `/account/profile`, `/account/addresses`, `/account/recover-password`.
- **Distributor Centre (11 Baseline screens)**: `/distributor/auth`, `/distributor`, `/distributor/application-status`, `/distributor/orders`, `/distributor/orders/NF-ORD-2026-1002`, `/distributor/referrals`, `/distributor/referrals/ref-01`, `/distributor/cashback`, `/distributor/cashback/history`, `/distributor/kyc`, `/distributor/profile`, `/distributor/support`.
- **Business Administration Console (14 Baseline screens)**: `/admin/auth`, `/admin`, `/admin/orders`, `/admin/products`, `/admin/customers`, `/admin/applications`, `/admin/distributors`, `/admin/referrals`, `/admin/cashback-ledger`, `/admin/cashback-approvals`, `/admin/kyc-review`, `/admin/reports`, `/admin/cms`, `/admin/users-roles`, `/admin/audit`.
- **Segregated Commercial Extensions (7 Optional `X` screens)**: `/extensions/wholesale-shop`, `/extensions/wholesale-product/nf-prod-01`, `/extensions/bulk-cart`, `/extensions/resources`, `/extensions/wholesale-rules`, `/extensions/bulk-orders`, `/extensions/distributor-reports`.

---

## 4. User Journey Verification

### A. Customer Journey
- **Browse & Search**: Category filtering (`Hair Shampoo`, `Hair Oil`, `Hair Butter`, `Leave-In Conditioner`), price range slider, in-stock toggle, and text search operational.
- **Product Detail**: Multi-variant selector (250ml vs 500ml) updates unit price, stock availability badge, and SKU indicator; image gallery toggles smoothly.
- **Cart & Checkout**: Adding to bag increments persisted cart count; quantity steppers calculate illustrative subtotal; checkout form enforces email, recipient name, phone, and delivery address validation; payment simulation supports Paid, Pending Verification, and Declined branches.
- **Account & Order History**: Verified orders persist to `/account/orders` with live stage tracker (`Pending Verification` -> `Processing` -> `Dispatched` -> `Delivered`); address book allows creating and deleting non-default Nigerian delivery addresses.
- **Gate 1 customer responsiveness (SC-023–SC-027)**: Run `npm.cmd run test:e2e -- --config e2e\customer-responsive.config.ts` for the frontend-only Chrome regression at 390px and 1440px. It checks page width and the placement of the Logout and Back to Shop buttons on all five screens. No database or connected backend is required.
- **Portal navigation**: The same frontend-only suite covers customer, distributor and administration navigation at 390px, 768px and 1440px, including mobile drawer focus and dismissal, the persistent desktop sidebar, and role-filtered links alongside the existing route guards.

### B. Distributor Journey
- **Acquisition & Application**: Explored opportunity (`/distributors`) and walkthrough (`/distributors/how-it-works`); submitted application form (`/distributors/apply`) validating sponsor code against active distributor roster; generated unique application tracking reference.
- **Status & KYC**: Tracked status (`/distributor/application-status`); inspected reviewer notes; submitted simulated KYC document metadata (`Government ID`, `CAC Registration`, `Utility Bill`).
- **Partner Operations**: Scoped overview (`/distributor`) dynamically updates between Active (`Chidinma`), Pending KYC (`Hauwa`), and Suspended (`Bolanle`) personas; downline referral tree isolates Level 1–3 attribution; cashback ledger categorizes Estimated, Pending, Approved, and Reversed entries without unapproved withdrawal actions.

### C. Administrator Journey
- **Triage & Operations**: Priority Exception Triage Queue on `/admin` surfaces urgent tasks (Pending orders, pending KYC submissions, correction applications, unverified CRM tickets); order cancellation requires mandatory audit reason (minimum 4 characters) and automatically reverses linked cashback.
- **Catalogue & Governance**: Products table allows toggling publication status and editing base price with immediate storefront reflection; Staff Users table enforces duty separation (Ops vs KYC Reviewer vs Finance Reviewer vs Super Admin) preventing unauthorized cross-domain reviews.

---

## 5. Security & Commercial Integrity Verifications

- **Zero Credentials in Code or Storage**: No passwords, secret keys, card numbers, CVVs, or live auth tokens exist in source files or localStorage.
- **Sanitized Persistence**: `src/services/storage.ts` explicitly strips sensitive keys prior to writing to `nf.v2.business_state` and `nf.v2.demo_session`.
- **Demo Mode Isolation**: Authentication is clearly isolated behind `IAuthService` and labeled as simulated demonstration.
- **Commercial Accuracy Safeguards**: Unapproved pricing, tax rates, delivery fees, cashback percentages, and KYC approval rules are transparently flagged with illustrative notices and documented in `OPEN_DECISIONS.md`.

---

## 6. Core Stack Foundation Acceptance — PostgreSQL 18 / Prisma 7 / Better Auth (2026-11-24)

Executed against a native, user-level **PostgreSQL 18.7** instance (loopback `127.0.0.1:55432`; separate `nf_dev`/`nf_test` roles and databases). Credentials are confined to gitignored `.env`/`.env.test`.

| # | Acceptance criterion | Result | Evidence |
|---|----------------------|--------|----------|
| 1 | PostgreSQL 18 installed and reachable | PASS | `select version()` → PostgreSQL 18.7; `npm run db:check` → "Connected to PostgreSQL 18.7" |
| 2 | Prisma migrations apply | PASS | `prisma migrate deploy` applied `20261124000000_foundation`; re-run → "No pending migrations" (exit 0) |
| 3 | Express backend starts on PostgreSQL | PASS | `/health` 200, DB-backed `/ready` 200 with correlation IDs logged |
| 4 | Better Auth sign-in and sign-out | PASS | Supertest sign-in issues HttpOnly session cookie; sign-out → subsequent request 401; Playwright sign in/out |
| 5 | Protected routes enforce server-side authz | PASS | Unauth `/drafts` 401; viewer create 403; cross-origin write 403; caller-supplied `actorId` rejected 400; non-owner sees empty list |
| 6 | Records persist across restart | PASS | Draft read back after a new Prisma client/app instance (Supertest) and after Playwright page reload |
| 7 | Audit and outbox operations | PASS | One correlated audit row per draft, matching `X-Correlation-Id`; one linked outbox row; append-only trigger rejects delete |
| 8 | Database-backed automated tests pass | PASS | `npm run test:backend` → 2/2 (incl. idempotent replay 200 and `409` key conflict) |
| 9 | Playwright verifies real browser flow | PASS | `npm run test:e2e` → 1 passed (sign in → create draft → reload/persist → sign out) in Chrome |
| 10 | Frontend production build succeeds | PASS | `npm run build` → built; `npm test` → 17/17; `tsc --noEmit` → 0 errors |
| 11 | Git baseline established safely | PARTIAL | Local repo + verified checkpoint commit; secrets ignored/untracked. No remote configured; push and repository identity need user authorization |
| 12 | Documentation reflects verified state | PASS | PROJECT_STATE §10, CHANGELOG, OPEN_DECISIONS OD-19, ADR-001 and README updated |

**Not live / pending decisions:** hosted deployment and CI run, migration-vs-runtime privilege separation, identity recovery/invitation/MFA delivery, S3-compatible storage provider, and a trusted-proxy IP configuration for Better Auth rate limiting (currently a harmless loopback warning). No external provider integration is enabled.

## 7. Reconciliation evidence boundaries (2026-11-25)

- The [story reconciliation extract](./docs/reconciliation/Nature_Field_60_Screen_Story_Reconciliation.csv) records all 60 story QA outcomes as `Not Run`, with design approval pending and client approval `Pending`. This is distinct from the recorded engineering tests in §§1–6; no customer UAT or release approval is inferred.
- The historical route-probe summary in §3 reports 58 routes, while the lists contain 62 path examples. Both the original count and lists are preserved. Do not recast the examples as 62 verified probes or interpret HTTP 200 as workflow acceptance.
- The foundation evidence records draft readback with a new Prisma client/app instance and after browser reload, and verifies audit/outbox row linkage. It does not document a full process-restart test or a worker retry/dead-letter run. No application tests were rerun for the documentation integration.

## 8. Local staging foundation — 2026-12-09

- PostgreSQL 18.7 answered readiness on development and the isolated test database; both migration checks reported no pending migrations.
- Prisma generation, production build and TypeScript check passed. Unit and PostgreSQL integration tests: **23 passed**.
- Same-origin production artifact and API on loopback: **7 browser tests passed**, including staff sign-in, draft persistence, session revocation, permission denial, direct navigation, and unavailable identity boundaries at 390/768/1440 px. The deployment smoke test also checks that API/asset misses stay 404 and internal source documents are not served.
- Production separation: **5 browser tests passed** at 390/768/1440 px and verified that forged demo roles cannot enable protected routes or simulated transactions.
- Better Auth reported that local rate limiting falls back to a shared per-path bucket. Hosted proxy trust, HTTPS cookies, Railway deployment, and provider-backed journeys were not verified.

## 9. Local Developer Mode — 2026-12-09

- `npm run test:developer`: **5 passed**. Covered all registered screen IDs, search, experience filtering, direct dashboard links, refresh, internal navigation, exit, protected shell isolation, keyboard toggle and layout at 390/768/1440 px. Also inspected the live directory in the integrated browser.
- `npm run lint`, `npm test` (**21 passed**) and `npm run build:staging` passed. The production-separation suite passed **6 tests**, including `?dev=1` remaining inert and absence of inspector content from the production JavaScript.
- Isolated PostgreSQL migration check passed; the foundation integration suite passed **2 tests**. The live connected API returned HTTP 401 for an unauthenticated session request even with `dev=1`.

## 10. Local staging readiness follow-up — 2026-12-09

- Startup and readiness now check all foundation tables, not just staff and outbox. The PostgreSQL integration suite passed **3 tests**, including a transaction-local partial schema that the old two-table probe would have accepted.
- `npm run lint` and `npm run build:staging` passed. The rebuilt same-origin artifact passed **7 staging browser tests** and **6 production-separation tests**. The local outbox worker was observed polling the development database.
- No authenticated Railway staging target was available. Railway deployment, hosted HTTPS, proxy behavior and hosted smoke tests remain unverified.

## 11. Floating navigation and connected journeys — 2026-12-09

- `npm run test:developer`: **5 passed** at 390, 768, and 1440 px. The floating control preserved the real page, all 60 screen IDs remained searchable, and customer/distributor/staff switches followed the actual access routes. Verified the same flow and disabled wholesale route in the live integrated browser.
- TypeScript, the staging build, and **21 unit tests** passed. Applied the additive customer access migration to the dedicated local development and test databases. **4 PostgreSQL integration tests** passed, including subject-scoped customer profile edits, denial after deactivation, staff/customer separation, and owner-scoped staff dashboard counts.
- Seven staging browser tests passed in the suite run. The eighth (staff journey) initially raced the dashboard-to-workspace reload; it passed in a focused rerun after waiting for the workspace to finish loading before revoking the session. Customer sign-in, profile persistence after reload, and sign-out passed. All **6 production-separation tests** passed.
- The local customer provisioning command created a disposable test account without printing its password. No Railway deployment was performed.

## 12. Multi-role Developer Mode simulation

- In the integrated browser, opened the actual public homepage, switched into all three fixture-backed dashboards without using credentials, searched for the wholesale product screen, staged cartons and refreshed the cart. Verified that wholesale submission stayed disabled.
- Injected a customer profile write error, retried successfully, and verified the sample edit after reload. Exiting from the profile returned to normal customer sign-in and removed the launcher.
- The developer browser suite passed **12 tests** covering all 60 canonical screen targets and three supplementary routes, including the intentionally excluded connected staff workspace. No client errors or connected API requests were observed while traversing the directory. Responsive checks passed at 390, 768 and 1440 px.
- TypeScript, **21 unit tests**, the staging build, **8 connected staging browser tests** against isolated PostgreSQL, and **6 production-separation browser tests** passed. This is local evidence; no Railway deployment was performed.

## 13. Dashboard elevation

- Inspected the customer, distributor and admin dashboards in the shared Chrome preview. The dedicated browser check verifies no horizontal page overflow at 390, 768, 1024 and 1440 px, keyboard operation of period filters and chart points, and at least 4.5:1 text contrast on the tested dashboard actions at rest and on hover.
- The distributor shortcuts lead to the existing catalogue and tab-local cart. Their values remain fixture-only: live wholesale still depends on approved terms, connected distributor identity, and authoritative catalogue, stock and order services.
- Connected profile editing, staff configuration, and staff audit counts retain their existing API contracts and authorization. Unconnected business sections remain explicitly unavailable.
- Passed TypeScript, **21 unit tests**, **13 Developer Mode browser tests** (all registered routes), **8 connected staging browser tests** and **6 production-separation tests**. The final production build passed.

## 14. Product catalogue, inventory, and responsive product editor — 2026-12-09

- The admin product screen now combines product records, category/visibility filters, SKU variants, preview-only content editing, recorded quantities, movement history and related sample order lines. Product-ID order matches take precedence over SKU matches; order references do not imply reservations, deductions or stock-to-order allocation.
- The Edit Product interface uses a spacious editor on desktop and a full-height responsive modal at 768px and 390px. It has a sticky header and close control, sticky Save Changes/Cancel footer, independently scrollable content, background scroll lock, touch-sized section tabs and the requested Basic Information, Media, Categories, Attributes & Variants, SKU, Pricing, Inventory and Publishing sections. Required product fields, unique changed SKUs and the existing illustrative-price floor receive inline validation. Unsaved changes require explicit discard confirmation.
- Browser verification exercised product text and SKU editing, validation errors, saving and success feedback, close protection, product draft/SKU creation, quantity adjustment and movement history, search/filtering, order cross-links, reload persistence, role/preview isolation and responsive page bounds. Product editor screenshots: [390px](./artifacts/experience-research/responsive/admin-product-editor-390.png), [768px](./artifacts/experience-research/responsive/admin-product-editor-768.png), [1440px](./artifacts/experience-research/responsive/admin-product-editor-1440.png). Catalogue page captures: [390px](./artifacts/experience-research/responsive/admin-products-after-390.png), [768px](./artifacts/experience-research/responsive/admin-products-after-768.png), [1440px](./artifacts/experience-research/responsive/admin-products-after-1440.png).
- `npm.cmd run lint`: **PASS** (`tsc --noEmit`). `npm.cmd test`: **PASS, 22/22**. `npm.cmd run build`: **PASS**; Vite reports the existing `__dirname` config-loader advisory and a JavaScript chunk over 500 kB.
- `npx.cmd playwright test --config playwright.dashboard.config.ts e2e/dashboard-experience.spec.ts --grep "all portal dashboard screens render"`: **PASS, 3/3** at 390/768/1440. `npx.cmd playwright test --config e2e/developer-preview.config.ts --grep "admin product and inventory edits"`: **PASS, 1/1**, exercising the editor at 1440/768/390 and the full catalogue/inventory preview flow. `npm.cmd run test:developer`: **PASS, 14/14**, covering all registered screens, role switching, wholesale preview, responsive controller and product/inventory changes. `npx.cmd playwright test --config e2e/production-separation.config.ts`: **PASS, 6/6**, including the inert production `?dev=1` route, production bundle exclusion, protected routes and disabled transactions.
- Full browser suites were rerun sequentially after initial concurrent runs timed out under CPU contention; the isolated dashboard and distributor checks and sequential reruns passed. Production separation emits expected connection-refused proxy logs for the unavailable optional local foundation API; all assertions passed and no preview API writes were observed.
- Preview edits remain browser-tab-local and cannot create production transactions. Media upload/rights processing, compliance approval, authoritative inventory locations/reservations/thresholds, offers, publishing, live checkout, distributor prices and fulfillment workflows are not connected. No Railway deployment or commercial approval is inferred.

## 15. Public client experience readiness audit

### Route and journey review

- Reviewed the public storefront, company/help pages, distributor information and application entry, journal/article pages, policies, catalogue/category/product/search pages, cart/checkout entry points, and customer/distributor/staff authentication entry points.
- Production Playwright exercised **31 registered/public entry routes at 1440px**, plus **15 representative public and commerce routes at 768px and 390px**. The development-mode public regression suite also exercised its route list at 390px, 768px and 1440px.
- Contact is now available in production with the existing phone/email links. The disconnected online form is not shown and is not represented as submitted.
- Distributor application entry now explains that online applications are unavailable and provides a direct enquiry email; the local-only application form stays within the development preview.
- Product catalogue/detail/search surfaces no longer offer production add-to-cart controls. Product detail gives an email enquiry action; the production shopping-bag controls are disabled and direct cart/checkout routes clearly state that no order or payment can be made.
- Help content now accurately states that ordering, payment, delivery estimates and return terms are not active. Registration continues to validate fields but clearly reports that no account is created.
- The mobile navigation now traps keyboard focus, closes with Escape, restores focus, and locks background scrolling while open.

### Performance and responsive work

- Route feature modules are lazy-loaded behind an accessible loading status. The production entry JavaScript decreased from the pre-change baseline of **794.16 kB / 212.43 kB gzip** to **316.20 kB / 93.22 kB gzip** (60.2% smaller raw, 56.1% smaller gzip). The largest deferred route module is `PublicPages` at 157.15 kB / 49.00 kB gzip; Vite no longer reports the prior >500 kB chunk warning.
- Removed the duplicate homepage Inter stylesheet request, added Inter 300 to the shared font request, and preconnected to Google Fonts.
- Browser route checks reported no JavaScript page errors, failed requests after fonts were allowed to load, broken image responses, or horizontal overflow in the tested viewports. The anonymous foundation-session probe intentionally returns HTTP 401; its browser resource message is expected for an unauthenticated visitor.
- Lighthouse was not run. No hosted performance, API latency, or real-device measurements are claimed.

### Verified results and evidence

- `npm.cmd run lint`: **PASS** (`tsc --noEmit`).
- `npm.cmd test`: **PASS, 22/22**.
- `npm.cmd run build`: **PASS**. The existing Vite `__dirname` config-loader advisory remains; no chunk-size warning remains.
- `npx.cmd playwright test --config e2e/production-separation.config.ts`: **PASS, 9/9**, including production `?dev=1` separation, anonymous/forged-role boundaries, all public routes, contact and registration feedback, and no production cart/order mutations.
- `npx.cmd playwright test --config playwright.public-revamp.config.ts`: **PASS, 19/19**, including responsive navigation, contact presentation, search, product/cart demo interaction, image loads, reduced motion and responsive overflow.
- `npx.cmd playwright test --config playwright.public-walkthrough.config.ts`: **PASS, 1/1**. The walkthrough's old text locator was corrected to target the split hero heading by role.
- Production screenshots were saved in the ignored local evidence archive at `artifacts/production-readiness/`: `home`, `contact`, `shop`, `product`, `registration` and `help`, each at **1440px, 768px and 390px**. The screenshot test waits for the real route heading, fonts and images before capture.

### Remaining launch blockers

| Severity | Finding | Status |
|---|---|---|
| High | Online checkout, payment, order submission, fulfillment and delivery are not connected. Catalogue prices and availability remain illustrative. | No real purchase can be completed; do not present this as a live shop. |
| High | Shipping, returns, privacy and terms pages explicitly remain drafts pending legal/operational approval. | Publish only after approved policy content is supplied. |
| High | Customer registration, email verification, password recovery/reset, distributor authentication, distributor application/status and enquiry-form submission are not connected. | Existing pages report unavailable states; connected identity and notification workflows still require integration and end-to-end verification. |
| Medium | Displayed contact channels, product facts/media/claims and response expectations have not been independently reconfirmed in this audit. | Obtain business-owner sign-off before public promotion. |
| Medium | Hosted API behavior, production hosting, real-user authentication, external font availability under constrained networks and Lighthouse/Core Web Vitals were not tested. | Requires the approved staging environment and a separate authorized deployment/browser run. |
| Low | Vite reports the existing `__dirname` config-loader advisory. | Non-blocking for this successful build; address in a separately scoped tooling update. |

**Readiness decision:** suitable for internal UI review and public product discovery only with the existing illustrative/unavailable notices. **Not ready for a public online-commerce launch.** This work remains local to `production-readiness`; no push to `main`, Railway environment change, staging deployment or production deployment was performed.

## 16. Connected platform, restored storefront and distributor scenarios — 2026-12-14

Run locally against `nature_field_dev` (scenario population) and `nature_field_test` (automated suites). Nothing was pushed or deployed.

| Check | Result |
|---|---|
| `npm run lint` (TypeScript) | Passed |
| `npm test` (unit) | 23 passed, 0 failed, including the new rule that unpriced options are not treated as free |
| `npm run test:backend` with `.env.test` | 8 passed, 0 failed (staff permissions, retail/engagement, wholesale rules, upload validation, platform persistence) |
| `npm run build` then `npm run test:staging` | 10 passed: staff auth, customer profile, retail checkout to fulfilment and support, distributor application to bulk order and fulfilment, CMS publishing, and responsive access at 390, 768 and 1440 px |
| `npm run test:developer` | 11 passed |
| Production-separation suite | 10 passed |

Live local API check of the distributor scenario accounts (counts read from the running application):

| Account | Result |
|---|---|
| Original distributor | Tier assigned; 11 wholesale products, 8 orders, 2 earnings entries, 1 referral |
| Newly activated distributor | Tier assigned; 11 wholesale products; no orders, earnings or referrals |
| Active distributor without a wholesale tier | No tier, so the wholesale catalogue is empty (0 products) |
| Suspended distributor | Sign-in succeeds, but every distributor and support endpoint returns 403 |
| Referred salon | 2 wholesale orders, 2 earnings entries, 1 support ticket with a staff answer |

All prices, tiers, credits and payouts are local QA placeholders, not approved commercial rules. Catalogue photos are linked for 9 products. *Nature Field Shea Butter & Honey Shampoo* still needs a supplied product photo.

The launch blockers in section 15 are superseded where the connected checkout and authentication journeys above now pass locally. The following are still outstanding:

- Email delivery for verification and recovery.
- Approved commercial rules.
- An online payment gateway, if required.
- Durable hosted media storage credentials.
- Promotions, reviews and KYC.
- Approved legal policy content.

## 17. Platform controls, manual KYC and catalogue import — 2026-12-15

Builds on the connected platform above, including Claude's homepage redesign (Claude's commit `911011f`). Two layout faults on top of that redesign were corrected: the product grids overflowed at 768 px tablet width, and the cookie banner covered the Developer Mode launcher.

- **Settings centre** (`/admin/settings`, tabbed): business profile; KYC rules per distributor category; delivery zones with fees and delivery-time text; tax recording; payment-gateway choice; staff invitations and roles. Each section is filtered by role, version-checked (a stale save returns 409) and audited.
- **Delivery zones**: the customer cart and checkout quote delivery for the selected address. An address outside every active zone, or in a zone with no fee set, cannot check out.
- **Staff roles (RBAC)**: Super Administrator, Operations, Catalogue, Fulfilment, Finance, Content, Support, KYC Reviewer and Viewer. Invitations use single-use activation links. Suspending a staff member ends their sessions. The last active Super Administrator cannot be removed.
- **Manual KYC**: applicants choose a category; individual resellers also give an ID type and ID number (only the last 4 digits are stored) and upload private documents. Reviewers accept documents or request corrections, then mark checks verified. Approval is blocked until all required checks pass. Only staff with the `kyc.review` permission can open documents, and every view is audited.
- **Catalogue CSV import/export** (`/admin/products` → Import / export):
  - Export the full catalogue, edit it in a spreadsheet, preview the changes, then apply.
  - Rows are matched by SKU (ignoring case) and products by slug.
  - A column left out of the file leaves that field unchanged; a blank cell in an included column clears it.
  - Changes to `stock_on_hand` require a reason, are recorded as stock movements (reference `csv-import`), and cannot drop below stock reserved for open orders.
  - Formula-like cells are neutralised in exports.
  - Nothing is ever deleted.
- **Shop readiness banner** on Products: counts active products without a photo, SKUs without a retail price and SKUs out of stock.

| Check | Result |
|---|---|
| `npm run lint` | Passed |
| `npm test` | 23 passed |
| Backend (`foundation`, `platform`, `journeys`, `controls`) | 9 passed. `controls` covers settings, delivery zones, staff RBAC, KYC end to end and catalogue CSV import |
| `npm run build` then connected E2E | 10 passed (KYC upload/verify/approve in browser, Settings tabs) |
| `npm run test:developer` | 11 passed |
| Production-separation suite | 10 passed |

Client must still supply or confirm: the KYC documents required for each category; delivery fees and zones; the tax rate; payment gateway credentials; the email provider; hosted (S3-compatible) storage; real stock quantities, which can be loaded with the CSV import; and a photo for Shea Butter & Honey Shampoo. Promotions and product reviews are outside the agreed scope and have not been built.
