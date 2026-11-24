# Nature Field — Stage B Implementation Blueprint

**Status:** Planning baseline for review, 2026-11-24. No implementation or release authorisation. All target models, contracts and sequencing below are provisional.  
**Scope authority:** PRD v4.2 is the working baseline, not a signed SOW. Formal approvals and [project governance](./PROJECT_GOVERNANCE.md) take precedence.  
**Inputs:** [Expanded specification](./NATURE_FIELD_EXPANDED_PRODUCT_EXPERIENCE_SPECIFICATION.md), [gap register](./NATURE_FIELD_FUNCTIONAL_GAP_REGISTER.md), [journeys](./NATURE_FIELD_END_TO_END_JOURNEYS.md), [open decisions](./OPEN_DECISIONS.md), [screen coverage](./SCREEN_COVERAGE.md), [project state](./PROJECT_STATE.md), [architecture](./ARCHITECTURE.md), [changelog](./CHANGELOG.md) and [recorded QA](./QA_REPORT.md).

## A. Executive implementation overview

Retain the five experience shells and move business authority to a trusted API, transactional store, private file service and durable background processing. Start with a narrow vertical slice: authenticate a scoped staff actor, write and independently approve a non-financial configuration revision, activate it with dependency checks, and read the effective version through an existing experience boundary. This proves the trust model, not commercial readiness. Follow with authoritative catalogue, stock, quote, order and payment; extend operations only when their business and technical prerequisites are satisfied.

| Position | Meaning for planning |
|---|---|
| Exists | SPA shells, canonical screens, reusable controls, route matching, scoped demo selectors and existing test suites. Retain behavior unless explicitly approved to change it. |
| Demo / partial | Authentication and duty separation, order outcomes, KYC metadata, cashback, support intake, staff and CMS actions, reports and browser audit. A rendered screen does not prove a workflow. |
| Missing / backend-dependent | Trusted identity and object permissions, durable policies and audit, concurrency-safe stock/quotes, payment reconciliation, private KYC, ticket operations and other gaps mapped in §G. |
| Provider- and approval-dependent | Live gateways, delivery, messaging, CRM, storage and official rules. Draft configuration UI and fixture contracts can be designed without credentials or final values; that does not enable anything. |
| Ready to specify, not authorised to build | Workstream 0 baseline and decision briefs; permission and API examples, unconfigured UX and test scenarios. Start implementation only after the affected slice, dependencies and acceptance gates are approved (§N). |

Biggest risks: replacing fixtures with equally permissive HTTP contracts, double financial/stock effects across retries, silent retroactive rule changes, demo exposure at launch and promotion of optional scope. This blueprint establishes work packages, ownership and evidence gates. It neither selects a stack nor approves new routes, vendors, business values or a date.

## B. Existing application architecture assessment

| Area | Inspected repository evidence | Retain / address |
|---|---|---|
| Tooling | [package.json](./package.json): React 19, Vite 8, TypeScript 7, Tailwind 4; `npm run lint` is `tsc --noEmit`. [tsconfig.json](./tsconfig.json) uses ES2022/bundler resolution and does not explicitly enable `strict`. [vite.config.ts](./vite.config.ts) wires React/Tailwind and copies unbundled source assets into the build. Installed application dependencies do not constitute a backend. | Keep build and asset behavior; review strictness and the public asset allowlist before release. |
| Routes and screens | [index.html](./index.html) → [main.tsx](./src/main.tsx) → [App.tsx](./src/App.tsx); custom History API matcher in [router.tsx](./src/app/router.tsx). [screenRegistry.ts](./src/data/screenRegistry.ts) defines canonical IDs; auth helpers and screen map do not create IDs. | Keep canonical routes and deep links; test production hosting fallback without confusing a SPA shell response with a verified screen. |
| UI | [features](./src/features) contains public, commerce, customer, distributor, admin and extensions modules; [layouts](./src/layouts) owns shells; [ui.tsx](./src/components/ui.tsx) and [shared.tsx](./src/components/shared.tsx) provide forms, feedback, guard, triage and charts. | Keep layouts, tokens and exception-first UX. Split feature controllers only as needed when replacing data sources. |
| State | [AppStateContext.tsx](./src/app/AppStateContext.tsx) constructs adapters, initialises persisted snapshot, orchestrates mutations and derives customer/distributor/dashboard views. Cart writes also operate on browser state. | Migrate one domain at a time to scoped queries and commands. Avoid a replacement API that loads or uploads the entire business state. |
| Auth | [demoAuthService.ts](./src/services/demoAuthService.ts) accepts non-empty demo credentials and supports personas; [permissions.ts](./src/domain/permissions.ts) and `RoleGuard` drive UI access. [DemoControlDrawer.tsx](./src/components/DemoControlDrawer.tsx) exposes demo controls. | UI guards remain navigation hints. Production identity derives actor and permissions on the server; exclude persona switching/reset and broad seed records from production. |
| Services and data | [contracts.ts](./src/services/contracts.ts) has typed async interfaces but commonly accepts `PersistedBusinessState`, an actor string or demo session. Checkout accepts a `paymentOutcome`; [mockBusinessService.ts](./src/services/mockBusinessService.ts) applies mock transitions and records local audit. [types](./src/types/index.ts) reflect demo models; [mockData.ts](./src/data/mockData.ts) supplies fixtures. | Keep adapter seams, not unsafe signatures. Split commands from queries and separate domain records from transport and persistence types. Validate real inputs at runtime. |
| Persistence | [storage.ts](./src/services/storage.ts) uses `nf.v2.business_state` / `nf.v2.demo_session`, memory fallback, selected key sanitisation and seed recovery. KYC saves masked metadata only. | No shared backend, secure vault, immutable audit or transactional isolation. Never import browser snapshots or demo identities as production data. |
| QA | `npm test` runs Node tests through `tsx`: [registry](./src/data/screenRegistry.test.ts), [commerce](./src/utils/commerce.test.ts), [services](./src/services/services.test.ts). Recorded QA reports 17 passing tests, type check, build and browser checks; §3's stated 58 probes does not reconcile with its enumerated examples. | Treat those runs as historical demo evidence, not proof of every route or production workflow. No runtime checks were rerun for Stage B. |

Preserve accepted [ADR-001](./architecture/decisions/ADR-001-demo-authentication-and-role-guards.md) and [ADR-002](./architecture/decisions/ADR-002-centralised-mock-service-and-versioned-persistence.md) for demo isolation, [ADR-003](./architecture/decisions/ADR-003-exception-first-dashboards-and-svg-charts.md) for triage UX and [ADR-004](./architecture/decisions/ADR-004-optional-scope-segregation-and-tbc-boundaries.md) for optional scope and illustrative boundaries. No new ADR is adopted here.

## C. Target architecture

| Boundary | Responsibility and ownership |
|---|---|
| Public website/storefront | Read published content and catalogue/offer projections; cart interaction requests server quotes. Public reads never include draft configuration or privileged customer records. |
| Customer portal | Own profile/address/preferences UX, owned orders and requester support views. Use identity and order/customer APIs; guest checkout/lookup remains OD-10. |
| Distributor centre | Own application and workspace UX; read separate account, KYC and eligibility outcomes. Commercial capabilities are checked per action; no implicit access to wholesale or bulk ordering. |
| Admin console | Scoped Commerce, Order Operations, People & Access, Distributor Operations, Finance, Support, Content & Marketing and Governance. The Centre aggregates readiness and runs shared review controls; owning modules maintain their own data. |
| Backend/API | Authenticate and authorise at command/query boundaries; use explicit state transitions and domain-owned storage. External updates enter via verified adapters, not directly into canonical records. |
| Database/transactions | Enforce unique business keys, version preconditions and transaction/event consistency. Commit the domain change and its outbox record together where downstream work is required. Deduplicate incoming events and reconcile cross-system outcomes. |
| Identity/permissions | Identity boundary owns verified subjects and sessions; authorisation service owns permission grants and resource checks. Separate customer, staff and distributor contexts. |
| File/media | Media library manages validated, versioned catalogue assets. Private KYC/support attachments stay in scoped stores with short-lived access and audit; publish only approved public media derivatives. |
| Notifications | Versioned templates and channel/consent rules create delivery intents; workers deliver and record receipts/retry. Delivery failure cannot undo an accepted business transaction. |
| Payments | Verified provider or approved manual evidence updates payment/refund ledgers; reconciliation handles ambiguity. Browser redirects are not settlement evidence. |
| Delivery | Inventory/operations own pick, pack, release and handover; carrier adapters supply evidence, not an unchecked final state. Provide owned exceptions for conflicting tracking. |
| CRM/integrations | Source ownership and approved mapping per field, separate environments and credential references, durable replayable work. CRM cannot determine payment or order truth. |
| Reporting/audit/observability | Read models from authoritative versioned sources; scoped exports; append-only material audit; operational signals with correlation IDs and controlled PII. |

**Options to evaluate, not selections (OD-16, OD-19):**

| Choice | Viable options and decision criteria |
|---|---|
| Backend/runtime | A modular application with an independently runnable worker keeps order/reservation/configuration transactions local and reduces operational overhead. Separate deployable services offer independent scaling but add distributed reconciliation; justify them with measured scale, isolation or team needs. Compare TypeScript/runtime reuse against established team capabilities in another supported stack; Vite/Express dependencies do not decide this. |
| Database | Relational transactional storage is the recommended starting point to evaluate for constraints, joins and atomic ledger/inventory writes. A transactional document store is viable only if multi-record invariants, reporting and operational recovery are demonstrated. No engine selected. |
| API/hosting | Compare resource/command HTTP APIs with schema-driven query APIs for scoped portal reads; prefer a single contract approach with explicit commands and provider callbacks. Compare managed application/worker hosting with self-managed infrastructure against residency, operations ownership, secrets, private storage and recovery. |
| Identity/providers | Compare managed identity with an approved operated identity service on MFA, revocation, audit, privacy and recovery. Evaluate payment/courier/messaging/CRM connectors on entitlement, supported events, reconciliation, sandbox and operational support; controlled manual processes only where approved. Storage choice depends on access isolation, retention and recovery. |

## D. Backend and data architecture

The following are logical records, not final tables. Each row's owner alone authorises the listed state changes; other domains query it or consume versioned events.

| Domain/purpose | Proposed records, relationships and states | Invariant and authoritative operation |
|---|---|---|
| Customers | Customer subject ↔ profile, addresses, consent/version, privacy requests; pending verification/active/restricted; request open/decided/fulfilled. | Customer/identity verifies ownership, records preferences, enforces suspension and retention; address updates never rewrite orders. |
| Staff | Staff subject ↔ invites, roles, grants, sessions and recovery; invited/active/suspended/deactivated; invite/session states separate. | Identity/access owns activation, revocation and scoped grants; protect last eligible administrator and prevent self-escalation. |
| Distributor onboarding | Application ↔ decision history, invite/account, approved terms reference; submitted/correction/approved/declined, with separate account provisioning/activation status. | Onboarding/identity handles duplicates and single-use activation. Approval does not provision access or confer eligibility. |
| KYC | Verification case ↔ requirements version, evidence objects and reviewer decisions; pending/correction/verified/rejected/expired where applicable. | Compliance owns restricted reads and decisions; private objects are never embedded in portal state. |
| Eligibility | Account ↔ action-specific eligibility evaluation/restriction with policy version and effective time. | Eligibility service rechecks current gates when executing sensitive actions; do not conflate account access with commercial permissions. |
| Catalogue and publication | Category, product, variant/SKU, asset/version and association; publication revision draft/review/approved/published/archived. | Catalogue validates uniqueness, claims/media and release prerequisites and pins asset versions. Stock/price mutations do not edit product information. |
| Pricing and promotions | Offer and promotion revisions by SKU/channel/effective interval, with tax/delivery policy references. | Pricing validates overlap and reproducible totals; exact currency/rounding rules require approval; no default rate. |
| Inventory | Location/SKU balance projection, reservation and signed movement; reserved/released/consumed. | Inventory atomically guards against oversell/double posting; balance reconciles to movements and reservations. |
| Cart, quote and checkout | Actor or approved guest context ↔ cart lines, time-bounded quote and idempotent checkout command. | Checkout validates scope, offer/stock and policy versions; re-quote on expiry or material change. |
| Orders | Order ↔ immutable lines/totals and snapshot references; separate payment, fulfilment and return projections. | Order service owns transitions and retains historical facts; browser cannot set status or totals. |
| Payments/refunds/reconciliation | Payment attempt, provider event, refund and settlement match/variance; pending/verified/failed, refund requested/confirmed/failed. | Finance verifies references, amount/currency, callback authenticity and refund balance; reconcile before retry when outcome is ambiguous. |
| Fulfilment | Pick/pack task, dispatch approval, shipment, handover and tracking evidence; queued/picked/packed/released/handed over/delivered/exception. | Operations records each handoff; no dispatch without approved payment, allocation and evidence prerequisites. |
| Return/cancel/exchange | Request ↔ order lines, policy snapshot, inspection/disposition and refund or replacement reference; requested/accepted/declined/resolved. | Operations and Finance own their transitions; link compensating movements/refunds, do not overwrite history. |
| Referrals/disputes | Referral/sponsor graph, attributed event and dispute case; proposed/attributed/disputed/corrected. | Attribution validates scope and cycles; corrections retain original lineage and require approved authority. |
| Cashback/payout | Earning ↔ order event and policy version, approval, reversal and payout allocation; provisional/held/payable/reversed/settled where applicable. | Finance owns versioned calculations and reconciled disbursement; reverse by linked event and deduplicate qualifying and payout events. |
| Support | Ticket ↔ requester, messages, attachment references, assignment/priority/SLA revisions; open/waiting/escalated/resolved/reopened. | Support owns transitions and requester/public vs internal access; SLA timers use approved policy. |
| CMS | Page/article/legal notice ↔ revisions, media, publication and acknowledgement references; draft/review/published/withdrawn. | Content publishes only approved revision/effective scope and retains prior terms. |
| Configuration | Domain/scope key ↔ candidate/effective revisions, approval, activation/impact history. | Configuration owns lifecycle, non-overlap and reference-safe history (§F). |
| Integrations | Provider/environment connection ↔ secret reference, mapping/subscriptions, health and sync attempts; configured/disabled/enabled, health independent. | Connector service controls test/reconnect/replay and redaction; no credentials in general settings. |
| Notifications | Template/trigger version ↔ intent, delivery/retry/receipt; queued/sent/failed/suppressed. | Messaging enforces consent and intent deduplication; distinguishes provider acknowledgement from delivery. |
| Audit and exceptions | Attributed audit event ↔ correlation/prior and result references; exception ↔ source record, accountable owner, escalation and evidence. | Audit capture is durable and access-controlled; domain owner resolves exceptions from source evidence, not from a dashboard status toggle. |
| Reporting/exports | Metric definition ↔ scoped projection/snapshot, export request/artifact and access log; queued/ready/failed/expired. | Reporting enforces access at query, job and download; reproducible as-of results, explicit stale/incomplete source and retention. |

## E. API and service contract strategy

Introduce resource-scoped queries and explicit commands behind experience-facing interfaces. Demo adapters implement the same observable result and failure shapes using fixtures, but production never accepts client-supplied actors, whole state, payment outcomes or eligibility flags. Replace selectors with permission-scoped read models as each slice moves. Use schema validation, correlation IDs, page/filter contracts, expected revision on conflicts and idempotency on retryable commands. Resolve actor and authorised tenant/account scope on the server.

| Service | Operations | Authorisation, validation, failure/audit and dependencies |
|---|---|---|
| Auth/session | Register/verify where applicable; sign in/out, recover, inspect current session, revoke. | Identity resolves subject; generic recovery responses, expiry/replay/rate controls; security audit, provider outage explicit. |
| Customer | Read/update owned profile, addresses and preferences; submit privacy request, authorised restriction/recovery. | Owner or specifically scoped agent; identity contact changes reverified, consent versioned; no arbitrary order linking; audit changes/decisions. |
| Staff/access | Invite/resend, grant/revoke, suspend/recover, list/end sessions. | Privileged and independently approved where required; reject escalation/last-admin conflict; audit target, reviewer and revocation result; identity dependency. |
| Distributor/KYC | Submit/review application, provision/invite, activate, attach evidence, review, evaluate eligibility. | Applicant ownership and reviewer separation; scoped private file access, invite replay denial and reasoned decisions; identity, storage and policy dependencies. |
| Catalogue/media | List published products; edit SKU/revisions, upload/crop/attach, publish/withdraw. | Public projection vs scoped edit/review; validate unique SKU, asset type/references/rights; reject unsafe purge or failed processing; audit revisions. |
| Pricing/configuration | Quote price/charges; list readiness/history; edit, submit, review, activate or roll back. | Scoped roles, independent checks and expected versions; validate rules and activation dependencies, report missing configuration and log decisions; catalogue/tax/delivery sources. |
| Inventory | Availability, reserve/release, receive/adjust, reconcile. | Restricted adjustments, valid locations/SKUs and quantity bounds; insufficient stock and replay explicit; movement ledger. |
| Cart/quote/checkout | Set lines, generate quote, submit checkout with quote and payment-method reference. | Owner/approved guest context; validate expiry, scope, stock and totals; return re-quote or pending as appropriate; order/payment/inventory dependencies. |
| Orders/fulfilment | List owned/scoped orders; pick, pack, approve dispatch, record handover/delivery, request and review return/cancellation. | Owner or scoped operator; validate prior state/evidence and line quantities; conflicted handoffs enter owned exceptions; audit source references. |
| Payments/refunds | Start attempt, verify events, reconcile, request/approve refund and confirm outcome. | Verified provider actor or scoped Finance; amount, currency, references, refund limits and replay controls; ambiguous outcomes held for reconciliation; audit without card data. |
| Referrals/cashback | Validate attribution, submit/decide dispute, calculate, approve/reverse, disburse/reconcile. | Enforce downline scope and reviewer separation; reject cycles/duplicates/missing policy; audit original and compensating entries. |
| Support | Submit/read/reply, attach, assign/escalate, resolve/reopen. | Authorised requester or queue agent; check links and message visibility; failed file/SLA/notification handled without losing the ticket; audit decisions. |
| CMS | Draft/preview, review, schedule, publish/withdraw. | Separate legal/editor permissions; validate assets and effective version; explicit publish conflicts and audit. |
| Notifications | Validate/preview templates, create intent, inspect delivery and retry. | Editor and operator scopes; consent, template variables and deduplication; redact delivery errors and link audit to originating event. |
| Integration administration | Configure environment/mapping, test, enable/disable, inspect and reconcile/retry. | Restricted operator and approver; validate permissions/configuration separately from health; secret references and redacted audit; adapter dependency. |
| Reporting/audit | Query defined snapshot, request export, download, inspect scoped audit. | Permission checks at every boundary; validate filter and field sets, show stale/failed jobs, audit export and sensitive reads. |

**Illustrative command contract only:** `submitCheckout(quoteId, paymentMethodId, idempotencyKey)` returns `{orderRef, paymentState, nextAction}` or a typed error such as `QUOTE_EXPIRED`, `INSUFFICIENT_STOCK` or `CONFIGURATION_UNAVAILABLE`, plus a correlation reference. Reusing a key for different input conflicts; replaying identical input must not create a second order. The server derives identity and totals. No API path or wire protocol is approved by this example.

## F. Business configuration architecture

Build shared lifecycle/authorisation under G-01, read-only readiness under G-24 and module ownership/navigation under G-25. Use scoped key, schema version, immutable submitted revision, typed candidate value, actor, approval, effective interval, dependency references and audit. Each applicable operation is tested per [gap register §3.3](./NATURE_FIELD_FUNCTIONAL_GAP_REGISTER.md#33-shared-configuration-lifecycle-acceptance-standard).

| Domain | Draftable record and activation consumer |
|---|---|
| A. Product/pricing | Catalogue publication and SKU/offer policies → catalogue/quote; keep media and inventory separate. |
| B. Distributor programme | Intake prerequisites, qualifications and restrictions → onboarding/eligibility. |
| C. Referral/cashback | Attribution, qualification, caps, reversals and settlement rules → attribution/finance. |
| D. Delivery/fulfilment | Zones, tariffs, service/pickup and handoff rules → quote/dispatch. |
| E. Tax | Applicability, exemptions/rates and rounding → tax calculation; never assume nil. |
| F. Payment | Scoped method, currency, instructions and reconciliation policy → checkout/Finance. |
| G. KYC | Requirements, review, expiry and retention → restricted verification. |
| H. CRM/integrations | Environment, mapping, subscriptions and secret references → connection administration, not provider truth. |
| I. Support | Categories, queue routing, SLA/escalation and reopen policy → ticket operations. |
| J. Notifications | Templates, consent/trigger and retry policy → notification intents/delivery. |
| K. Content/legal | Content revisions, terms and publication policy → public presentation/acknowledgement. |
| L. Roles/security | Approved permission templates and session policy → access service; no self-grants. |
| M. General business | Identity, contacts, branding, locale and channel settings → scoped portals/operations. |

Create/view/edit/clone drafts; validate completeness and impact; freeze a revision on submission; approve independently where required or reject with recorded reasons. Schedule or activate only the reviewed revision, recheck expected effective version and dependency health, and leave the effective version unchanged on failure. Deactivate under approved fallback/hold rules; rollback is a new approved, validated and audited transition. Archive without losing history. Controlled deletion only for authorised, unreferenced disposable drafts never submitted and not under retention/hold. Log actor, reviewer, reason, result and correlation; omit secrets. Keep completeness, approval, active version and integration health separate, with stale/unknown shown explicitly.

Every consequential change records scope and impact on **new transactions**, **existing open orders/quotes/returns and other in-flight work**, **existing customers/distributors and eligibility**, **historical records**, and **future scheduled operations**. Pin the policy/offer versions on commitments and scheduled work as applicable; existing records keep their snapshots. Document explicit authorised hold, transition, re-verification, cancellation or reapproval. Do not silently recalculate history; corrections create linked evidence. Re-evaluate a materially changed impact before activating ([journeys §8.2](./NATURE_FIELD_END_TO_END_JOURNEYS.md#82-consequential-change-impact-assessment)).

## G. Development workstreams

Each row describes a separately reviewable slice. Backend dependencies listed here refer to target services, not existing infrastructure. Tests are required future evidence, not completed runs.

| WS / objective and gaps | Retain → deliver | Backend, configuration and external prerequisites | Security/audit and acceptance tests |
|---|---|---|---|
| 0. Repository and decisions — G-23 | Retain screens, tests and ADRs; reconcile QA inventory, approved slice, environment and ownership. | Governance decision before implementation; no external dependency. | Trace every canonical ID and exclude X; capture actual demo baseline commands and scoped regression evidence before refactor. |
| 1. Backend/database/API foundation | Retain adapter boundary; add transport validation, transactional persistence, idempotency, audit/outbox and worker foundation. | WS0, OD-16/19; no provider needed for fixture slice; decide deployment and storage contracts. | Integration tests for stale writes, concurrent commands and rollback of partial writes; retry produces one effect; validate log redaction. |
| 2. Identity and permissions — G-09 | Retain guard UX; replace demo authority with server sessions, staff invite/recovery, role/grant and session admin. | WS1, OD-09/16; identity provider or approved operated identity, channel for invitations; role and MFA policy. | Object access matrix, expiry/replay, role revocation across active sessions, last-admin and step-up tests; actor/target audit. |
| 3. Configuration and governance — G-01, G-03 (policy), G-24, G-25 | Retain triage patterns; add shared lifecycle and readiness, not one editor for all operations. | WS1/2, OD-11/14; domain validators and WS11 health projections; no credentials needed for unconfigured drafts. | Test A–M status independently, self-approval denial, failed schedule preserves active version, rollback and deletion guards. |
| 4. Catalogue/pricing/inventory — G-02, G-05–G-08 | Retain shop/search/PDP and admin product interaction; add versioned product/SKU/media, offers/tax/tariff quote inputs, ledger and reservations. | WS1/2/3, OD-02/03/16; managed media storage, product and approved financial inputs before publication/checkout. | Test compliant publish, per-file failures, pinned media, price version and concurrent stock with immutable order references. |
| 5. Cart/checkout/payment/orders — G-04 | Retain cart/checkout/confirmation UX; replace totals and mock outcomes with quotes, idempotent order creation, payment attempts and reconciliation. | WS1/2/4; WS7/8 for authorised channels, WS11 connector, OD-03/10/17; approved methods and payment settings. | Amount/reference checks, failure/pending handling and deduplicated callbacks; prove no paid/fulfilment release for mismatched evidence. |
| 6. Fulfilment/delivery/returns/refunds — G-14, G-15 | Retain order detail/status UX; add owned pick/pack, dispatch/tracking and returns/inspection/refund handoffs. | WS4/5; WS11 courier where required, WS9 adjustments when enabled; OD-03/12/17 and operating procedure. | Test refused handover, shortage, damage, invalid refund and replay; carrier evidence and compensation traced through portals. |
| 7. Customer account — G-26 | Retain `SC-022`–`SC-028` and separate staff admin; add verified customer profile/access/recovery, consent and applicable data requests. | WS1/2, OD-07/09/10/16/17; messaging for approved channels; order and support reads as their services land. | Verify ownership, recovery replay denial, address snapshot retention and privacy holds; guest rules not assumed. |
| 8. Distributor lifecycle — G-10, G-11 | Retain intake, correction, dashboard and KYC UX; add provisioning/activation, private evidence and action-specific eligibility/reverification. | WS1/2/3, private storage/invite delivery via approved infrastructure; OD-04/05/09/13/16. | Approval alone never enables access; expiry, restricted evidence, eligibility loss during order/payout and recovery tests. |
| 9. Referral/cashback/finance — G-16, G-17 | Retain hierarchy and ledger views; add attribution, disputes, versioned earnings, approvals, reversals and reconciled payouts. | WS3/5/8, WS6 return events, WS11 approved payout connector; OD-04/11/17. WS6 publishes adjustment events without depending on payout completion. | Test cycles, privacy, duplicate earning/payout, held disputes and refund compensation; finance scope and ledger reconciliation. |
| 10. Support — G-12, G-13 | Retain intake and requester patterns; add owned threads, agents, assignment, attachments, SLA and escalation. | WS1/2/3, private storage; WS11 notification and optionally CRM, OD-15/16/18. CRM does not gate durable intake. | Prove private notes and attachments inaccessible to requesters, assignments/reopens audited, escalation idempotent and visible on delivery failure. |
| 11. CMS/notifications/integrations — G-18–G-20, G-22 | Retain policy/CMS and warning UI; add versioned publishing, templates, jobs and provider-independent settings, then approved adapters. | WS1/2/3, OD-01/06/07/16–18; provider entitlement, environment, secrets and mappings before real traffic. | Verify drafts stay nonpublic, legal versions are traceable, consent is enforced, failed delivery replay is safe, and connection success never auto-enables. |
| 12. Reporting/audit/release — G-21 | Retain dashboard/chart design; build scoped projections, export/audit inspection and release operations. Durable capture begins in WS1. | WS1/2 and authoritative source streams, OD-08/09/14/16/19; no implicit X reports. | Test reproducible as-of reporting, least-privilege export and audit access, stale sources, incident evidence and restore/release rehearsal. |

## H. Implementation sequencing and release gates

| Phase | Entry | Exit / evidence |
|---|---|---|
| Engineering foundation (WS0/1) | Approved slice, named owners, decision brief and existing regression baseline. | Agreed stack/contract record; isolated environments, validated command, atomic persistence/outbox, audit and recoverable deployment demonstrated. |
| Core platform (WS2/3 with CMS prerequisites) | Foundation and agreed identity/policy responsibilities. | Scoped sign-in/admin and one configuration lifecycle demonstrated; unconfigured state and blocked activation proved. |
| Commerce (WS4–6) | Catalogue/stock contracts and approved checkout scope. | Published offer → quote → verified payment → allocated fulfilment → tracking/return evidence; reconcile duplicates and ambiguous outcomes. Live acceptance needs approved values and provider/manual processes. |
| Customer/distributor (WS7/8/10) | Identity and private storage contracts; policy owners for verification and support. | Owned accounts/orders/tickets; distinct distributor activation/KYC/eligibility; restriction and correction tests. Required parts precede live checkout in those channels. |
| Finance/governance (WS9/12 and WS3 controls) | Verified upstream event contracts and approved financial rules. | Reconcile ledger, reversals/payouts and reports; prove approval, exception ownership and export scope. |
| Integrations (WS11, shared) | Provider-neutral interfaces can start with fixtures once approved; live entry needs entitlements, secret handling and operating procedures. | Each needed connector passes sandbox and separately authorised production readiness checks with failure/replay/disable evidence; optional connectors need not block independent lanes. |
| Production readiness (WS12 and all launch owners) | Applicable phases accepted, official values approved, no demo authority in live build. | Sign-offs, negative-path evidence, deployment/rollback and restore drill, monitoring/on-call, privacy clearance and reconciled pilot. |

Critical path: WS0 → WS1 → WS2 and initial WS3 → WS4 → WS5 with approved payment path → WS6 → launch gate. Identity is on the critical path for any enabled account channel; required terms and provider work run in parallel but must converge before launch. WS7/8/10 frontend contract fixtures, draft configuration and WS11 content/connector fixtures can proceed in parallel after slice approval. Finance consumes authoritative events; do not wait for reporting to design those events. No dates committed.

## I. Screen and workflow traceability

Ranges below are inclusive. Every listed screen exists in the working inventory; “extend” describes a proposed workflow change, not a new canonical ID. Use [screen coverage](./SCREEN_COVERAGE.md) for exact routes and modules.

| Canonical screens | Current view → proposed workflow coverage | Workstreams / services; journey |
|---|---|---|
| SC-001–SC-002, SC-004, SC-009–SC-014 | Public content/FAQs and illustrative legal text → approved publication and versioning. | WS11 CMS, WS3 policy; journeys §§5, 8 |
| SC-003 | Contact intake → owned support conversation. | WS10/11 support, messaging; §6 |
| SC-005–SC-008 | Distributor information and mock intake → approved programme and durable applications. | WS3/8 onboarding/CMS; §3 |
| SC-015–SC-018 | Demo catalogue, category, PDP, search → published data/offer reads. | WS4 catalogue/price/stock; §§2, 5 |
| SC-019–SC-021 | Cart, payment outcome simulation and receipt → authoritative checkout. | WS4/5 quote/order/payment; §2 |
| SC-022–SC-028 | Demo customer authentication, orders, profile/address and recovery → owned customer lifecycle. | WS2/5/6/7 identity/customer/order; §§2, 2.1, 2.2 |
| SC-029–SC-030, SC-040, SC-042 | Mock application and distributor views/KYC metadata → eligibility and ongoing activity. | WS2/8 identity/onboarding/KYC; §§3, 3.1 |
| SC-034–SC-035 | Demo distributor order history/detail → scoped order/fulfilment. | WS5/6/8 order/eligibility; §§2.2, 3.1 |
| SC-036–SC-039 | Demo referral and cashback views → scoped attribution/dispute and ledger history. | WS8/9 referrals/finance; §§3.1, 7 |
| SC-043 | Demo distributor support → requester history and messaging. | WS10 support; §6 |
| SC-044 | Demo exception triage → owned exceptions and readiness links. | WS3/12 and domain queues; §§8, 9.1 |
| SC-045–SC-046 | Demo order/product admin mutations → operational fulfilment and editor. | WS4/5/6 order, inventory, catalogue; §§2.2, 5 |
| SC-047–SC-049 | Demo customer directory and distributor review → scoped administration. | WS7/8 identity/onboarding; §§2.1, 3 |
| SC-052–SC-055 | Demo referral, cashback and KYC reviews → restricted decisions and settlement. | WS8/9 compliance/finance; §§3, 7 |
| SC-056, SC-058–SC-060 | Demo sales, CMS, staff and audit views → scoped reports, revision publishing and staff/security lifecycle. | WS2/11/12 identity/CMS/reporting/audit; §§4, 8.1, 9.2 |

**Seven optional X screens, retained as demo concepts only:** SC-031, SC-032, SC-033, SC-041, SC-050, SC-051 and SC-057. WS0 enforces OD-08; no baseline workstream assumes wholesale, bulk orders, distributor resources or optional distributor/cohort reports.

**Missing scope candidates:** Business Configuration Centre/readiness (WS3), richer catalogue media/compliance editor (WS4), provider reconciliation/fulfilment/returns workspaces (WS5/6), expanded customer and staff controls (WS7/2), distributor provisioning and activation (WS8), support operations (WS10) and integration administration/export tooling (WS11/12). Extend existing screens where approved; assign no speculative routes or canonical IDs. Journey §§8.1–8.2 map to WS3/11, §§9.1–9.2 to domain owners and WS12; journey §10 is the cross-portal evidence checklist.

## J. Security, privacy and operational controls

- Enforce capability plus object/account scope on every query, command, worker action and export/download; UI navigation is not authority. Independent approvals and escalation controls protect financial/security changes.
- Use an approved credential service with secure password hashing if locally managed, no shared or default credentials, generic recovery responses, expiring one-use invites, MFA readiness and immediate session re-evaluation/revocation. Protect session transport and state-changing requests; rate-limit auth, submissions, uploads and lookups.
- Use restricted private object access for KYC/support, validation/scanning and audited access, short-lived downloads, retention and authorised deletion. Never store passwords, raw KYC documents, provider secrets or card data in `localStorage`; exclude those values from URLs, logs, fixtures and browser bundles.
- Minimise payment exposure through approved provider flows; verify callbacks server-side and match amount, currency and references. Restrict credentials to backend secret storage by environment; rotate and record actions without exposing values.
- Enforce retention, holds and rights decisions for personal data; mask sensitive data in projections, traces and exports. Protect audit integrity and restrict access; a failed critical audit write must not appear as a successful sensitive change.
- Define backups and approved recovery objectives, test database/object restore and provider reconciliation after recovery. Monitor backlog, failed transitions, audit availability and stale connector health; alert responsible teams with safe correlation IDs and actionable errors.

## K. Testing and quality strategy

| Layer | Required acceptance evidence |
|---|---|
| Unit / component | Pure validation, state machine, policy evaluator, rounding rules once approved; forms, errors, permissions rendering, loading and unknown/unconfigured states. |
| Service/API / authorization | Valid and denied commands at API boundaries, resource isolation, approval and session changes, runtime schemas, repeat-safe commands and redacted errors. |
| Database/transactions | Concurrent last-unit claims, stale config activation, immutable snapshot checks, matching ledger totals, transaction rollback and outbox/inbox replay. |
| Browser and cross-portal | Run journeys with seeded approved test policies: customer order through admin fulfilment and refund; distributor approval through restricted eligibility; support reply not internal note; config rollback; finance and export permissions. Include deep links and existing 60-screen scope assertions. |
| Provider contracts / recovery | Sandbox test and failure evidence for signatures, duplicates, timeout, out-of-order events, reconnect, retry and dead-letter/reconciliation; separate callback received from business effect. |
| Security / accessibility | Verify negative permission cases, session revocation, secret/PII controls, private files, keyboard/focus and screen-reader cues, responsive tables/forms and usable errors. |
| Build/deploy | Applicable existing scripts plus future CI contract/transaction suites, production build excluding demo controls/seeds as applicable, deployment health, rollback and restore rehearsal. |

Record revision/environment, dataset and effective policy versions, commands, results and trace IDs or redacted screenshots. For a failed path capture safe final state and recovery, not just an error banner. HTTP 200 and mock passes never substitute for production workflow acceptance.

## L. Configuration and integration readiness

| Dependency | Can design/build once slice is approved | Blocks authoritative activation or launch | Decisions |
|---|---|---|---|
| Official business information | Product, offer, tariff, general settings and policy drafts/readiness. | Approved facts, claims, identifiers, prices, shipping and tax; authorised activation. | OD-01/02/03/14 |
| Business policy | Programme, cashback, checkout, support policy and approval models. | Approved qualifications, channels, payouts, exceptions/SLA and owners. | OD-04/10/11/14/15 |
| Legal/compliance | KYC and legal editors, consent and privacy request shapes. | Approved documents, terms, retention, visibility and regulatory review. | OD-05/07/09/16 |
| Provider data and credentials | CRM, payment, courier, notification and storage setup interfaces, disabled/incomplete state and fixtures. | Confirm provider/environment, entitlement, secret onboarding, mappings, sandbox and authorised production checks. | OD-06/16/17/18 |
| Technical infrastructure | Contract and data-model design, fixture harness and threat model. | Signed-off identity/runtime/storage/hosting and recovery design; infrastructure and operability evidence. | OD-09/16/19 |
| Operational procedures | Queues and handoff models, placeholders for evidence/roles and test playbooks. | Named owners, approved dispatch/returns and reconciliation procedures, escalation and export/retention controls. | OD-12/14/15/17/18 |

Report interface readiness, authoritative configuration and live connectivity independently. No credential or official information is required simply to define and exercise an unconfigured draft.

## M. Risks, assumptions and unresolved decisions

| Risk | Mitigation and release evidence |
|---|---|
| SPA contract and browser-state coupling | Replace per domain behind adapter; remove shared snapshots from API. Regression-check existing experience before and after each cutover. |
| Concurrency and financial integrity | Transactional holds, history snapshots, event uniqueness and reconciliation. Verify late payment, stock release, partial returns and replay. |
| Security and privacy | Separate identity scopes, file classes and environment credentials. Verify denied access and recovery; review retention/legal holds before migration. |
| Integration behavior or entitlement absent | Draft-only readiness, provider contract/sandbox checks and supported recovery. Do not infer API access from a brand name. |
| Scope and false readiness | Separate working PRD and signed approval, X exclusions and proposed controls. Explicitly approve each production channel and required capability. |
| Migration or rollback corrupts records | Load approved client-supplied data into validated staging; do not import demo state. Reconcile row counts/references and policy snapshots; rehearse rollback and data restore. |
| Operational queues or reports lack owners | Assign accountable teams, escalation authority and source definitions; drill unresolved reconciliation and stale connector/read model scenarios. |

No commercial or regulatory default, production topology, connector or retention value is implied. [Open decisions](./OPEN_DECISIONS.md) remains authoritative for OD-01–OD-18; OD-19 captures runtime, database, API/hosting topology and delivery operations selections not evidenced in the current SPA. Resolve choices at the narrowest applicable gate, not by guessing or blocking provider-independent planning.

## N. Definition of implementation readiness

**Before starting a workstream:** record scope approval and responsible owners; link gap IDs, journeys and existing screens; identify any proposed extension; obtain or explicitly defer relevant OD decisions with a safe unconfigured behavior; confirm required predecessor contracts and environment; agree model invariants, permission matrix, acceptance/failure scenarios and rollback boundary. Reconfirm implementation authorisation before package, route or infrastructure changes. Where client facts are absent, approve the draft-only slice independently; no live activation implied.

**Before considering it complete:** show traceable UI, authoritative API and persistent result evidence for the approved scope; include valid/denied operations, concurrency, failure recovery and cross-portal effects; verify audit, privacy and accessibility controls and absence of regressions in retained flows. Distinguish fixture/frontend completion, backend completion and provider/launch acceptance. Record real commands/results, decisions, remaining blockers and rollback evidence. A workstream can be ready for review while an affected production feature remains disabled.
