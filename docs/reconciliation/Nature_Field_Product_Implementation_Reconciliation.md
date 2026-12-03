# Nature Field — Product & Implementation Reconciliation Pack

**Prepared:** 25 November 2026  
**Purpose:** Respond to CEO review of the Google AI Studio prototype by reconciling it to PRD v4.2, story/acceptance records, the expanded experience, the actual VS Code implementation and the verified local engineering foundation.  
**Audience:** Product, Engineering, Design, Project Management, QA and management.

**Integration note:** Use the [documentation index and requirements classifications](../README.md#requirements-and-ownership) with this dated review pack. Expanded journey requirements are part of the product definition, not inherently optional. This pack neither changes the original inventory nor grants commercial, implementation or release approval.

> **Position:** We are taking ownership of a coherent product experience and its technical delivery. We expand journeys where necessary to fulfil an approved requirement and avoid broken handoffs. We do not silently add commercial features, promote optional screens, or treat a planning baseline as a signed SOW.

---

## 1. Executive position

Nature Field is being developed as five connected experiences: public website, e-commerce storefront, customer portal, distributor centre and business administration console. The PRD v4.2 contains 60 planning screen types, while the current repository includes a React/Vite demo experience and a separate, opt-in connected local engineering slice.

The work completed to date is not just a set of prototype screens. It includes product requirements analysis, screen/story mapping, a functional gap register, end-to-end journeys, the Stage B implementation blueprint, the 20-section system architecture, and a verified local PostgreSQL/Express foundation. The Google AI Studio prototype is a product-experience reference to review; it is not the final engineered application.

The next control point is to reconcile every relevant user journey and screen across:

1. **PRD and acceptance criteria:** what the user needs and how acceptance is defined.
2. **Google AI Studio:** what the current prototype visibly represents.
3. **VS Code application:** what the actual frontend currently implements.
4. **Connected backend:** what is server-authoritative and verified locally.
5. **Evidence:** screenshots, code references, test runs and review outcomes.

## 2. Authority, scope and decision boundaries

### 2.1 Source hierarchy used

| Source | Use in this review | Authority limitation |
|---|---|---|
| Master Product Requirements / Screen Inventory PRD v4.2 | Planning requirements, 60 screen IDs, feature expectations and navigation baseline | Internal Stage 2 working baseline; not signed SOW or client acceptance |
| PM Stage / Client Strategy / Signoff and Evidence Tracker | 60 story records `NF-US-001`–`NF-US-060`, priorities, acceptance criteria, permission/data notes, QA outcome and client approval fields | Working draft; story QA is currently Not Run and client approval is Pending in the extracted tracker |
| [Expanded Product Experience Specification](../../NATURE_FIELD_EXPANDED_PRODUCT_EXPERIENCE_SPECIFICATION.md) | Expanded requirements, states, configuration and module relationships | Necessary journey behavior is not automatically optional; this does not authorise every extension |
| [Functional Gap Register](../../NATURE_FIELD_FUNCTIONAL_GAP_REGISTER.md) | Gap IDs G-01–G-26, observed current state, risks, priorities and prerequisites | P0/P1 does not by itself authorise scope or release |
| [End-to-End Journeys](../../NATURE_FIELD_END_TO_END_JOURNEYS.md) | Cross-screen lifecycle, handoffs, exceptions, recovery and audit expectations | Must respect approved business policies |
| [Stage B Implementation Blueprint](../../NATURE_FIELD_STAGE_B_IMPLEMENTATION_BLUEPRINT.md) | Workstreams, dependencies and acceptance gates | Planning baseline; not a blanket implementation authorisation |
| [Technical Architecture](../../ARCHITECTURE.md) and [Project State](../../PROJECT_STATE.md) | Existing code, status and recorded verification | Repository records; superseded only by a later evidenced change |
| VS Code implementation report dated 25 Nov | PostgreSQL 18.7 cutover, connected API verification, automated results | Local verification only; no hosted deployment or provider integrations |

### 2.2 60 planning screens are not automatically 60 contracted units

The PRD describes 60 screen types: 14 public, 7 e-commerce, 7 customer, 15 distributor and 17 administration. It identifies seven conditional optional screens: `SC-031`, `SC-032`, `SC-033`, `SC-041`, `SC-050`, `SC-051`, `SC-057`. The remaining 53 are non-conditional planning screens classed `E` or `B`.

The PRD itself says the 53 are not necessarily all contracted; each must be reconciled to the original customer source and signed agreement. Preserve this distinction in every presentation and delivery record.

### 2.3 Current customer/project stage gate (from the PM working tracker)

The PM tracker is a working internal control record and currently records these customer-stage conditions:

| Stage | Recorded status | Evidence implication |
|---|---|---|
| Request/commercial handoff | Blocked | Signed SOW, payment/source verification and written client approver authority are not verified in that tracker. |
| Discovery | In progress | Discovery source checklist and client inputs remain under reconciliation. |
| Business and digital strategy | In progress | Written strategy approval is a hard gate before formal UX/UI design sign-off. |
| UX/UI design | Not started | Figma/design approval is not confirmed as signed. |
| Content/data/architecture | Not started in the tracker | Verified business rules, content and API/data approvals remain to be completed. The local engineering foundation is a separate internal technical increment. |
| Custom code build | Not started in the tracker | No customer staging build was independently evidenced there. This does not erase the later locally verified staff/draft foundation; it means it is not a staging/client-accepted build. |
| QA and customer UAT | Not started | Formal independent QA and signed UAT remain outstanding. |
| Launch/activation | Not started | Production go-live is not authorised by the tracker. |
| Training/handover | Not started | Formal operational handover remains outstanding. |

This stage table is included to prevent a category error: local engineering progress can be demonstrated accurately while the formal customer approval, design, staging, UAT and release gates remain open. Do not represent the internal local foundation as a signed customer milestone or production delivery.

### 2.4 Experience expansion rule

We take ownership of journey completeness. This means adding required action states, validations, confirmation/error/recovery behaviour, role checks and handoff logic where needed to make an approved story work end to end.

- First preference: complete the journey using an existing canonical screen, shared component, modal or state pattern.
- If a new screen/route is truly necessary: record the user need, why existing screens cannot serve it, affected stories, downstream impacts, effort and approval requirement.
- If the idea is an optional commercial capability or new module: keep it outside baseline pending written approval.
- Never invent official product, pricing, tax, shipping, cashback, eligibility, KYC, legal, SLA or provider values.

This is how we own product quality without silently changing commercial scope.

## 3. Product experience and public navigation baseline

The PRD v4.2 proposed primary public navigation:

`Home | Shop | Haircare Needs | Distributors | About | Learn | Contact`

Header utilities: `Search`, `Account`, `Cart`.

`Haircare Needs` can reuse a filtered Shop/category pattern. It need not become a separate bespoke page unless UX research and approved requirements justify that. Mr. Shola's observation about missing Home and Haircare Needs should be logged as a prototype navigation mismatch and checked against the actual React route/menu implementation.

### Navigation reconciliation checks

| Item | Expected treatment | Review action |
|---|---|---|
| Home | Primary nav item; links to `SC-001` | Confirm visible on desktop and mobile; active state and logo/home behaviour consistent |
| Shop | Primary nav item; `SC-015` | Confirm category/product discovery entry |
| Haircare Needs | Primary nav item; can map to filtered Shop/category pattern | Confirm destination and filter/category logic; avoid duplicate page by default |
| Distributors | Primary nav item; `SC-005`–`SC-008` routes | Confirm opportunity, how-it-works, FAQ and application pathways |
| About | Primary nav item; `SC-002` | Confirm approved copy and page route |
| Learn | Primary nav item; `SC-009`–`SC-010` | Confirm blog listing/article routes and published content rules |
| Contact | Primary nav item; `SC-003` | Confirm valid enquiry route and success only after durable save in production |
| Search / Account / Cart | Header utilities | Confirm responsive placement, keyboard access and state badges/actions |

## 4. What is already built versus what is not

### 4.1 Current frontend — project-state evidence

| Screen range | Recorded UI state | Key limitation |
|---|---|---|
| `SC-001` | Verified desktop/mobile Home | Demo data and content still require approved final assets/copy |
| `SC-002`–`SC-008` | Implemented, functional and type-checked; spot browser checks recorded | Public application is demo/local; no production submission backend |
| `SC-009`–`SC-010` | Implemented; article route/not-found recovery | CMS publication remains demo/partial |
| `SC-011`–`SC-014` | Policy templates present | Legal and policy content remains TBC/client approval-dependent |
| `SC-015`–`SC-017` | Verified Shop, Category and Product Detail routes | Product data, pricing, stock and publication remain demo/partial |
| `SC-018` | Search implemented/type-checked | Search is not evidenced as server-backed |
| `SC-019`–`SC-021` | Cart, simulated checkout and persisted order confirmation verified | Payment explicitly simulated; no live PSP or server-authoritative totals |
| `SC-022`–`SC-023` | Demo auth and account overview verified | Demo authentication is not production identity/session management |
| `SC-024`–`SC-028` | Customer orders, details, profile, addresses and recovery implemented/type-checked | Production customer API, verification and recovery not connected |
| `SC-029` | Application status/correction flow implemented | Invitation, provisioning, activation and eligibility not authoritative |
| `SC-030` | Distributor overview verified with scoped demo persona | Demo scope only; no production eligibility or live cashback |
| `SC-031`–`SC-033` | Optional `X` routes | Excluded unless separately approved |
| `SC-034`–`SC-039` | Distributor orders, referrals and cashback demo views implemented | No authoritative order/referral/cashback/payout services |
| `SC-040` | KYC verification UI verified | No production private document vault or live compliance authority |
| `SC-041` | Optional `X` route | Excluded unless separately approved |
| `SC-042`–`SC-043` | Distributor profile/support forms implemented | Backend ticketing and CRM follow-up not connected |
| `SC-044`–`SC-045` | Admin dashboard and order view verified | Demo metrics and order/payment authority |
| `SC-046`–`SC-049` | Product, customer, application review and distributor account screens implemented/type-checked | Product lifecycle and authoritative records/permissions incomplete |
| `SC-050`–`SC-051` | Optional `X` routes | Excluded unless separately approved |
| `SC-052`–`SC-054` | Referral hierarchy, cashback ledger and approvals implemented/type-checked | Demo logic; no real calculation, ledger or payout settlement |
| `SC-055` | KYC Review verified in demo | Restricted live KYC document service not connected |
| `SC-056` | Sales report UI implemented | Demo figures; no verified financial reporting data source |
| `SC-057` | Optional `X` route | Excluded unless separately approved |
| `SC-058` | CMS content status/summary UI implemented | Not a complete versioned publishing service |
| `SC-059`–`SC-060` | Staff roles and audit/system health demo views verified | Frontend role controls and mock audit are not production authority |

**Important:** the PM tracker has `QA outcome = Not Run`, `Figma/design approval pending` and `Client approved = Pending` across the 60 story rows in the supplied working draft. This does not cancel internal UI/unit/browser verification recorded in `PROJECT_STATE.md`; it means formal story-level acceptance and client approval remain outstanding.

The [companion CSV](Nature_Field_60_Screen_Story_Reconciliation.csv) maps each `SC-###` to `NF-US-###`, its acceptance criteria, scope class, current UI state, backend limitation and tracker approval fields. The original PRD v4.2 inventory confirms `B` for `SC-044` and `SC-059`, matching [Screen Coverage](../../SCREEN_COVERAGE.md). The original Master Tracker's `03 PRD STORIES` sheet confirms the matching story IDs and their pending acceptance status; that sheet does not assign `E`/`B` screen classes. Only those two scope cells changed from the [incoming CSV](../incoming/Nature_Field_60_Screen_Story_Reconciliation.csv). See [source provenance](../README.md#foundational-source-materials) for the repository's unchanged PRD copy and the tracker reference.

### 4.2 Connected local engineering foundation — separately verified

The later VS Code report verifies the following local foundation:

- Node.js 24.16.0; Express modular API.
- PostgreSQL 18.7 local instance, bound to `127.0.0.1:55432`.
- Separate least-privilege `nf_dev` and `nf_test` roles/databases.
- Prisma 7.10.1; initial migration applied idempotently: 8 tables, 6 foreign keys, draft check constraints and append-only audit trigger.
- Better Auth 1.7.27: HttpOnly sign-in cookie; sign-out revokes session.
- Server-derived identity and staff status/role/resource ownership checks.
- Caller-supplied `actorId` rejected (400); cross-origin write blocked (403); viewer write blocked (403); unauthenticated request blocked (401).
- Correlated audit record and outbox row for draft changes; append-only trigger rejects deletes.
- Private filesystem storage adapter exists behind an interface and is not exposed through public routes.
- Backend integration: 2/2 pass; Playwright connected Chrome flow: 1 passed; existing unit tests: 17/17 pass; `tsc --noEmit`: 0 errors; build succeeds; `npm audit`: zero reported vulnerabilities.
- At the local verification checkpoint: two commits, clean tree, no remote configured and nothing pushed. This is historical, not the status of the reconciliation worktree.

**Verified scope of this connected slice:** staff sign-in and account-owned draft-label create/list operations. It is opt-in and separate from the default demo mode. The local worker acknowledges internal outbox rows; no live email, CRM or provider dispatch is implied.

### 4.3 Not currently evidenced as connected production workflows

Catalogue authoring/publication, price/tax/shipping quote, stock reservation/movement ledger, order/payment verification, refunds, distributor invitations and activation, private KYC review service, commercial eligibility, referral/cashback authority, payout, ticket operations, CMS publishing, notification provider, CRM, courier, reporting and full business-configuration lifecycle remain demo/partial, planned or provider/approval-dependent.

## 5. End-to-end journey ownership

| Journey | Canonical screen/story anchors | Required end-to-end continuity | Current truth / next gap |
|---|---|---|---|
| Public discovery and content | `SC-001`–`SC-014`; `NF-US-001`–`014` | Navigation → content/category/product/distributor CTA → useful next action | UI exists in demo; align nav/copy/media; approved legal/business content remains open |
| Product discovery | `SC-015`–`SC-018`; `NF-US-015`–`018` | Browse → category/filter → search → product detail → selected SKU/variant | Demo UI verified/implemented; live catalogue, search, price and stock remain backend work |
| Customer purchase | `SC-019`–`SC-021`; `NF-US-019`–`021` | Cart → server quote → checkout validation → payment attempt → verified outcome → persisted confirmation | Demo checkout tested with simulated payment; production quote/payment/order not connected |
| Customer account | `SC-022`–`SC-028`; `NF-US-022`–`028` | Registration/sign-in → verify/recover → profile/address → own orders/details → session/security | Demo UX exists; live customer identity/session, ownership APIs and recovery remain work |
| Distributor onboarding | `SC-005`–`SC-008`, `SC-029`, `SC-040`, `SC-048`, `SC-055`; related stories | Public opportunity → application → review/correction → approval → account invitation/provisioning → activation → KYC → action-specific eligibility | Some application/review/KYC screens are demo; invitation, provisioning, private vault and eligibility are not complete |
| Distributor operations | ; related stories | Eligible account → scoped orders, referral details, cashback history and support | Demo scoped persona and views exist; authoritative commercial state and provider workflows not connected |
| Product publication/inventory | `SC-046`; G-06–G-08 | Draft product/SKU/media → compliance/claim review → approved publication → inventory movement/reservation → storefront availability | Basic product/variant mutations exist; complete authoring, asset lifecycle, stock ledger and concurrency not implemented |
| Order operations | `SC-044`–`SC-045`; G-14–G-15 | Paid/allocated order → pick/pack → dispatch/tracking → return/inspection/refund/reversal | Admin state changes are demo; actual fulfillment, courier evidence, return/refund provider workflows absent |
| Finance/referral/cashback | `SC-036`–`SC-039`, `SC-052`–`SC-054`; G-03/G-16/G-17 | Attributed order → policy snapshot → pending/held/approved → reversal/dispute → payout/reconciliation | Demo hierarchy/ledger/approval screens; no authoritative ledger or payout execution |
| Support | `SC-003`, `SC-043`; G-12/G-13 | Enquiry/ticket → durable case → agent queue/assignment → public reply vs internal note → escalation/closure | Intake form/local ticket only; no complete staff casework workspace |
| Business configuration/readiness | Proposed Centre, G-01/G-24/G-25 | Unconfigured domain → draft → validation/impact → review → approval → activation/rollback → operational owner | Not implemented as a full service; connected draft-label foundation is not this Centre |

The expanded journeys are used to discover required transitions and exceptions between existing stories. They do not automatically create new canonical screens or commercial commitments.

## 6. Functional gap register — implementation control

| Gap | Capability | Register status | Core dependency / acceptance focus |
|---|---|---|---|
| G-01 | Shared configuration lifecycle and version records | Missing | OD-11/14/16; exact-revision review, failed activation preserves active version, safe rollback |
| G-02 | Offers and delivery tariffs; reproducible server quote | Partial/simulated | OD-03/10; versioned quote, missing rule blocks affected transaction |
| G-03 | Distributor programme/referral/cashback policy | Partial/simulated | OD-04; approved rules, independent review, policy version and effective boundaries |
| G-04 | Payment methods and authoritative reconciliation | Simulated/missing | OD-10/16/17; signed provider events, deduplication, auditable matching |
| G-05 | Tax configuration and versioned calculation | Missing | OD-03/11; approved cases and missing-rule block |
| G-06 | Versioned product information and compliance evidence | Partial | OD-02; publication blocked until required facts/evidence approved |
| G-07 | SKU/variant identity and managed media | Partial | OD-02/16; unique SKU, upload/retry/crop/association/history |
| G-08 | Stock movement ledger/reservations | Partial | G-07; concurrency, no oversell, idempotent stock movement |
| G-09 | Staff identity and Super Admin operations | Partial/demo | OD-09/16; invitation, MFA, scoped grants, recovery, session revocation |
| G-10 | KYC requirements and separation of approval/activation/eligibility | Partial/simulated | OD-05/09/13/16; private evidence, invitation and separate status gates |
| G-11 | Audited distributor suspension/reactivation | Partial | OD-04/05/09/14; server enforcement and access restoration rules |
| G-12 | Owned support conversations | Partial | OD-15/16; durable thread, ownership, public/internal visibility separation |
| G-13 | Agent ticket workspace and escalation | Missing | OD-09/14/15; queue, assignments, SLA and audited decisions |
| G-14 | Dispatch/tracking/exception outcomes | Partial/simulated | OD-03/17; payment/allocation gates and carrier evidence |
| G-15 | Cancellations/returns/exchanges/refunds | Partial/simulated | OD-07/12/17; policy, inspection, idempotent refund and linked compensation |
| G-16 | Referral disputes | Missing | OD-04/07/14; independent decision and preserved attribution history |
| G-17 | Authoritative cashback/payable/payout reconciliation | Partial/simulated | OD-04/11/17; policy-pinned ledger, holds, reversals and payout reconciliation |
| G-18 | Versioned CMS publishing/withdrawal | Partial | OD-07/11/14/16; approval, public revision and rollback |
| G-19 | Notification templates/triggers/delivery tracking | Missing | OD-14/17/18; consent, version, retries and deduplicated delivery |
| G-20 | Provider/integration administration | Simulated/approval-dependent | OD-06/16/17/18; separate configuration/health, secrets, test/reconnect/replay |
| G-21 | Scoped reports/exports and audit inspection | Partial/simulated | OD-09/14/16; permissioned, reproducible, redacted results |
| G-22 | Approved launch settings and effective legal content | Partial/approval-dependent | OD-01/07/14; no public placeholder or unapproved policy values |
| G-23 | Optional extension scope controls | Segregated demo routes | OD-08; keep all seven `X` screens isolated without written approval |
| G-24 | Permission-scoped readiness across A–M domains | Missing | OD-14/16/18; distinguish completeness, approval, activation and health |
| G-25 | Centre links to operational workspaces | Partial | OD-09/14; no duplicated editor/record ownership, role-aware links |
| G-26 | End-to-end customer lifecycle and account administration boundary | Gap register extension | Preserve separation of customer lifecycle from staff access administration; validate verification, recovery, preferences and privacy handling |

P0/P1 are sequencing indicators in the register, not commercial approval or fixed release dates. Use the latest gap register as the detailed acceptance source; the summary above is for management review.

## 7. UI and interaction-state reconciliation checklist

For every affected story/screen, assess the following where applicable:

- Default/initial state and clear primary action.
- Loading/pending state, including disabled/repeated submission protection.
- Empty state and first-use guidance.
- Client-side validation and server validation errors.
- Success state only after durable server confirmation where persistence is required.
- Failure/offline/timeout state that preserves user input and allows safe retry.
- Permission-denied, expired-session and restricted-account states.
- Not-found/stale-reference state with recovery path.
- Confirmation state for destructive/financial/high-impact actions.
- Responsive desktop, tablet and mobile layout; keyboard focus and accessible labels.
- Before/after evidence for each correction.
- Simulated, connected-local or live-provider behaviour clearly labelled.

## 8. Verification and evidence standard

| Evidence class | Acceptable evidence | What it does not prove |
|---|---|---|
| Design/prototype | Timestamped screenshot, prototype link, screen/story mapping | Backend functionality, persistent data or security |
| Frontend implementation | Exact route/component/commit reference; responsive and interaction-state screenshots | Production authority or provider integration |
| Unit test | Test name, command, test output and commit | End-to-end workflow across actual services |
| Integration test | Test against real local PostgreSQL/API; request/response and assertions | Production hosting or external provider readiness |
| Browser E2E | Playwright/Chrome trace or screenshots, environment and test identity | Formal client UAT unless client test is witnessed and recorded |
| Security test | Explicit denied-access, ownership, role, replay and upload checks | Full security certification or legal compliance by itself |
| Release/acceptance | Staging environment, independent QA, defects closed/accepted, client UAT and approval | Anything beyond the tested version and scope |

The VS Code local acceptance report is valuable engineering evidence. It must be described as local verification. The PRD/story tracker currently records 60 acceptance outcomes as Not Run and client approval as Pending; a new, formal reconciliation/QA pass must update those fields with links to fresh evidence.

## 9. Correction workflow and ownership

1. Reconcile each prototype observation to a requirement/story/screen ID.
2. Classify it: correct, incorrect, missing, partial, simulated, approval-dependent or out of scope.
3. Determine whether it can be corrected within an existing screen/story or requires an approved scope change.
4. Record proposed correction, impact, owner and acceptance test.
5. Update prototype and actual VS Code application separately; do not treat a Google AI Studio change as a codebase correction.
6. Capture before/after evidence and link exact source files/commits.
7. Run relevant unit, integration, browser, accessibility/responsive and security tests.
8. Update `PROJECT_STATE.md`, screen/story register, gap register and decision register.
9. Obtain independent QA and management/client approval at the applicable gate.

Suggested review roles follow the working source records: BA/Account validates original customer requests and SOW mapping; PM consolidates requirements and sign-off; Engineering validates architecture, API/security and implementation; Design validates hierarchy and responsive states; QA independently verifies criteria; client/authorised business owner approves business rules and design/scope decisions.

## 10. Immediate priorities for the prototype review

1. **Navigation:** restore/reconcile Home and Haircare Needs; verify the full PRD navigation hierarchy and utility actions.
2. **Homepage:** order of hero, category entry, product discovery, trust/brand proof, distributor CTA, learning and support; use approved copy/assets only.
3. **Catalog/search/product:** categories, filters, search, pagination, empty/no-results, variant/SKU, ingredients/claims, stock and price display.
4. **Cart/checkout/confirmation:** distinguish quote, order creation, payment pending/failed/verified, and persisted confirmation. Mark prototype payment simulation.
5. **Customer account:** sign-in/registration, recovery, own-order access, profile/address validation and privacy/consent states.
6. **Distributor lifecycle:** application, correction, approval, invitation/provisioning, activation, KYC and commercial eligibility must be separate states; don't imply application approval grants access.
7. **Distributor operations:** referrals, purchase history, estimated/pending/approved/reversed cashback and restricted-account states with scoped data.
8. **Admin workflows:** product publication, applications, KYC decisions, role separation, order operations, finance approvals and reports; distinguish demo controls from real authority.
9. **Global consistency:** buttons, forms, tables, modals, notices, mobile navigation, focus and error states.
10. **Optional scope:** keep seven `X` screens in their segregated area and out of baseline navigation unless approved.

## 11. Presentation narrative

A concise management narrative:

> Nature Field is being treated as a connected business platform, not a collection of 60 independent screens. We have already completed the requirements expansion, cross-portal journey analysis, functional gap assessment and system architecture. In VS Code, we have also established and locally verified the core connected engineering foundation with PostgreSQL 18, Prisma, Better Auth, server-side access checks, audit/outbox processing and automated tests. The Google AI Studio prototype is the visual reference currently being reconciled against the requirements. Our next work is to close the experience gaps within the approved baseline, clearly isolate any proposed scope extensions, and then implement and verify the corresponding workflows in the actual application.

### Demonstration order

1. **Obsidian:** show system context, five experiences, modular architecture, key lifecycle diagrams, data ownership and scope boundaries.
2. **VS Code:** show repository `ARCHITECTURE.md`, `PROJECT_STATE.md`, `OPEN_DECISIONS.md`; demonstrate local PostgreSQL and the connected staff/draft slice; show test/build evidence.
3. **Google AI Studio:** show product experience prototype; demonstrate navigation and selected user journeys; explain which interactions are simulated.
4. **Reconciliation:** show how a CEO observation becomes a screen/story finding, correction, implementation reference and test evidence.

## 12. Key open decisions and risks

- Signed SOW and contractual mapping of the 57 original customer requirements / PRD planning items require verified commercial records.
- Final brand logo, colours, approved product photography, SKU/ingredients/claims and legal copy.
- Prices, tax, shipping, cashback, payout, guest checkout and distributor channel rules.
- KYC document requirements, retention, privacy and cross-border processing.
- Staff/customer/distributor identity, MFA, invitation, recovery and exact permission matrix.
- DuceCRM tier/API/webhooks/field mapping and error SLAs.
- Payment and courier providers and merchant/operational procedures.
- Production hosting (DuceHost/Webuzo vs Railway), resource allocations, deployment/process management, backups and CI.
- Email provider (DuceHost mail vs Resend) and sending-domain verification.
- Production private storage provider, file scanning, recovery and access controls.

## 13. Presentation and engineering deliverables

- Standalone executive Mermaid file — referenced in the prepared pack but not supplied; use the system-context diagram in the product architecture for review.
- [Product System and Experience Architecture](../architecture/NATURE_FIELD_SYSTEM_AND_EXPERIENCE_ARCHITECTURE.md) — full 20-section architecture map with current/target/provider boundaries.
- [Technical Architecture](../../ARCHITECTURE.md) — canonical codebase architecture record.
- [60-Screen Story Reconciliation CSV](Nature_Field_60_Screen_Story_Reconciliation.csv) — planning map with acceptance, UI evidence, current limits and approval fields.
- [Presentation Run Sheet](../presentations/Nature_Field_Presentation_Run_Sheet.md) — presentation sequence and evidence boundaries.
- This document — management/product/engineering reconciliation and presentation brief.

---

**Closing principle:** Own the product experience. Complete approved journeys. Keep the client’s business decisions and commercial scope authoritative. Verify the actual system, not just the appearance of the prototype.
