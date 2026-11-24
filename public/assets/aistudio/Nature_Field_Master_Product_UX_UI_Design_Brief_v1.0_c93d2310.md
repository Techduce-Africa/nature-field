# NATURE FIELD
# MASTER PRODUCT, UX/UI & DESIGN SYSTEM BRIEF
**Version:** 1.0 — Consolidated design preparation brief  
**Prepared:** 23 November 2026  
**Client / brand:** New Nature Beauty Cosmetics Ltd — Nature Field  
**Prepared for:** Claude Design, product/design review, and subsequent Figma consolidation  
**Status:** Internal working design brief. Not a signed SOW, client-approved scope, approved design, build authorization, or deployment authority.

---

## 0. HOW TO USE THIS DOCUMENT

This document consolidates the current Nature Field product requirements baseline, the 60-screen planning inventory, key BOQ controls, project governance constraints, and the agreed brand/visual direction into one design-oriented brief.

It is intended to help Claude Design understand the product before generating design concepts, design-system assets, prototypes, or screen layouts.

### Source authority and interpretation

Use the following hierarchy:

1. **Signed customer agreement, accepted SOW, verified customer decisions and Finance evidence** — final authority for contractual inclusion, quantities, pricing and commitments. These have not been fully reconciled in the supplied working materials.
2. **Nature Field PRD v4.2 (17 November 2026)** — current internal product-requirements and 60-screen planning baseline.
3. **Nature Field BOQ v5.0 (35 tabs)** — internal unit, scope, screen hierarchy, functional, workflow, architecture, QA, delivery-gate and commercial-control working model. It is not a signed quote or SOW.
4. **PM Stage, Client Strategy, Signoff and Evidence Tracker** — review, approval, owner and evidence tracking.
5. **CEO Commercial Scope Protection memo and TechDuce Commercial Digital Scope Standard** — internal governance and commercial controls.
6. **Existing public website** — migration and current-state reference, not necessarily the final design direction.
7. **External benchmark products** — inspiration and comparative UX evidence only; never customer requirements.

Do not silently resolve contradictions between sources. Record them as open decisions with an owner and evidence needed.

### Critical stage-gate notice

The source PRD records:
- Stage 1 discovery: in progress.
- Stage 2 strategy and technical scope: in progress, awaiting affirmative client approval.
- Stage 3 design: not approved / not started by gate evidence.
- Stage 5 build: not authorised / not started.

This brief supports internal analysis and design exploration only. It does not authorise a client-facing design sign-off, engineering build, production migration, purchase of services, new customer quote, or deployment. Formal stage and commercial approvals remain separate.

Claude Design may create **exploratory concepts and a proposed design system** for internal review. Mark these as proposed, not approved. Do not represent generated concepts as client-approved Figma or as authority to start implementation.

---

# PART I — PRODUCT CONTEXT AND SCOPE

## 1. PRODUCT OVERVIEW

Nature Field is a Nigerian beauty and haircare brand operated by New Nature Beauty Cosmetics Ltd. The planned digital product is a connected platform with three distinct experience areas:

1. Public brand website and content experience.
2. Customer-facing ecommerce and customer account experience.
3. Distributor business portal and internal administration/management experience.

The product should support brand discovery, product education, product browsing and purchasing, customer accounts, distributor recruitment and onboarding, distributor orders, referral attribution, cashback visibility, KYC review, operational management, content publishing and reporting — subject to verified scope and approved business rules.

### Product goals to validate with the client

The working product direction is to:
- Present Nature Field as a credible, premium Nigerian beauty and haircare brand.
- Make products easy to discover, understand and purchase.
- Provide clear customer account and order visibility.
- Provide a structured distributor application and account experience.
- Make referral and cashback activity understandable and auditable.
- Give authorised staff the tools to manage products, orders, customers, applications, KYC, rewards, content and reports.
- Provide a maintainable custom application with secure server-side ownership of business-critical data.
- Preserve appropriate legacy content, product information, URLs and permitted records through controlled migration.

These are product objectives, not proof that every feature is contractually included.

## 2. CURRENT PLATFORM AND MIGRATION CONTEXT

Existing public website: https://naturefield.com.ng/

The existing site is the controlled migration source and current-state reference. The earlier review of the site was partial and based on pages available to the crawler at that time. It is not a complete current technical audit. Re-inspect the live site and real mobile behaviour before finalising migration decisions.

Previously observed public experience included:
- Navigation for Home, About Us, Store, Blog and Contact Us.
- Store categories including Hair Cream, Hair Conditioner and Hair Shampoo.
- Product discovery with search, sorting, category/price/availability filters.
- Product cards and product detail interactions.
- Customer login, registration and password recovery.
- Cart and product options/variations.
- About, mission, vision and brand information.
- Contact information and enquiry form.
- Newsletter and social media presence.
- Product range including shampoos, conditioners, hair cream, styling gel, scalp spray, oils and Sulphur Plus.

Treat those observations as provisional until rechecked. Verify exact product names, SKU, prices, product variants, ingredient statements, images, availability, claims, shipping/returns policy, contact details and legal copy with the client. Do not invent or carry forward placeholder testimonials, generic names, unverified product claims or outdated information.

### Existing site audit still required

Before a final screen-by-screen redesign is approved, inspect:
- All current public routes and redirects.
- Every product detail and variation.
- Cart, checkout and payment journey.
- Login, registration and password recovery.
- Customer account and order views.
- Search, filters, sorting and pagination.
- Header, footer, newsletter and contact forms.
- Mobile navigation and all mobile layouts.
- Empty, error, validation and confirmation states.
- CMS/editor experience where accessible.
- Existing analytics, SEO metadata and indexed URLs where available.
- Current hosting, plugins, payment provider, shipping integrations and migration dependencies through the technical owners.

Do not claim the live site has been fully scraped or audited unless this inspection has actually been completed.

## 3. SCOPE CLASSIFICATION — PRESERVE EXACTLY

The PRD uses four planning scope flags:

| Flag | Meaning | Design handling |
|---|---|---|
| **E** | Capability present in legacy website or expected baseline; custom rebuild impact and contractual inclusion require reconciliation | Design as baseline candidate, but mark contract inclusion unverified |
| **B** | Original committed function or necessary distributor foundation, subject to signed contract reconciliation | Design as baseline candidate, but mark contract inclusion unverified |
| **X** | Additional / optional; not approved | Do not present as included by default; show only as clearly labelled concept if useful |
| **F** | Future; not authorised | Do not include in baseline designs or navigation without explicit approval |

**Important:** E and B are not the same as “contractually approved.” The 60 screens are planning screen types, not automatically 60 separately billable pages or signed deliverables. Seven screens are conditional: SC-031, SC-032, SC-033, SC-041, SC-050 and SC-051, SC-057. The PRD describes 53 non-conditional planning screens and 7 conditional/optional planning screens; even the 53 must be reconciled against signed customer sources.

Do not inflate counts by treating products, articles, records, repeated components, mobile variants, reusable states, modals or tabs as bespoke pages by default.

### Optional scope must remain separate

The PRD identifies optional expansion areas including:
- Private wholesale pricing.
- Bulk/carton ordering.
- Distributor credit/statements.
- Affiliate wallet/withdrawals.
- Advanced CRM/support.
- AI assistant.
- WhatsApp integration.
- Zoho accounting.
- Advanced analytics.
- Advanced inventory.
- Courier integration.
- Expanded SEO/content.
- QR authenticity.
- Enhanced security.
- Photography/copywriting.
- Distributor locator.
- Extended training.

The source materials do not establish all these as approved. Zoho accounting was separately recorded as excluded in internal decision context; do not add it to the baseline. Do not treat a WhatsApp bubble as the default chat integration. DuceCRM live chat was previously preferred as the primary website chat subject to verification of the actual embed, access, feature and plan limits; WhatsApp is only a possible fallback if requested or if the agreed CRM chat cannot meet the need.

---

# PART II — USERS, ROLES AND INFORMATION ARCHITECTURE

## 4. USER PERSONAS AND ROLE BOUNDARIES

Design distinct experiences for the following audiences. These are functional roles, not permission grants; exact permissions must be confirmed in the role/permission matrix.

### 4.1 Public visitor
- Discovers the brand and products.
- Reads company, education, FAQ and policy content.
- Searches and browses products.
- Contacts the company.
- Explores distributor opportunity information.
- Starts checkout or creates an account.

### 4.2 Customer
- Registers and signs in.
- Manages personal details and addresses.
- Places orders.
- Views only their own orders, payment and fulfilment status.
- Manages account access and password recovery.
- Contacts support through approved channels.

### 4.3 Distributor applicant
- Reads programme information and eligibility.
- Completes an application.
- Receives a durable application reference after successful server-side submission.
- Checks their own application status.
- Responds to correction requests.
- Completes KYC where required.

### 4.4 Approved distributor
- Accesses their own distributor dashboard.
- Views their own purchases and order details.
- Views referral link and permitted referral information.
- Views estimated, pending, approved and reversed cashback states.
- Reviews cashback history and qualifying activity where authorised.
- Manages permitted business profile information.
- Submits support enquiries.
- Completes or updates KYC subject to policy.

### 4.5 Operations / customer service staff
- Performs only assigned operational tasks.
- Views permitted customer, order and support information.
- Does not automatically receive finance, KYC or system-administration permissions.

### 4.6 Product / catalogue administrator
- Manages products, SKUs, categories, variants, approved product copy, images, price and stock according to assigned permission.
- Publishing and pricing changes should be auditable.

### 4.7 Distributor/application/KYC reviewer
- Reviews applications and KYC cases within assigned authority.
- Requests correction, approves or declines according to approved rules.
- Sensitive documents must be private and access-controlled.
- Separate duties where approval policy requires it.

### 4.8 Finance / cashback reviewer
- Reviews cashback records and adjustments under approved rules.
- Cannot invent rates, payout rules or qualifying bases.
- Adjustments, approvals and reversals must be traceable and auditable.

### 4.9 Administrator / privileged operator
- Manages staff access and assigned roles.
- Uses privileged controls with strong authentication and audit trails.
- Must not have unrestricted access by default merely because a user is an administrator.

### 4.10 System / integration process
- Executes payment verification, CRM synchronisation, retries, notifications and scheduled processes.
- Must expose operational status to authorised staff without leaking secrets or private customer data.

## 5. PROPOSED PUBLIC NAVIGATION

The PRD proposes:

**Home | Shop | Haircare Needs | Distributors | About | Learn | Contact**

Header utilities:
- Search
- Account
- Cart

Haircare Needs may reuse filtered shop/category patterns rather than becoming a wholly separate page. Confirm whether this is a category taxonomy, guided product finder, educational landing page or a combination before finalising interaction design.

Suggested footer groups should be derived from verified pages and approved policy/content, not invented.

### Portal navigation

Customer account: Overview, Orders, Profile, Addresses, Account/Security.

Distributor portal: Overview, Orders, Referrals, Cashback, Verification, Profile, Support. Only show wholesale catalogue/bulk ordering if the relevant optional scope is approved.

Administration: Dashboard, Orders, Products, Customers, Applications, Distributor Accounts, Referral Hierarchy, Cashback Ledger, Cashback Approvals, KYC Review, Sales Reports, Content, Users and Roles, Audit and System Health. Wholesale Rules, Bulk Orders and advanced distributor activity reports remain optional unless approved.

Navigation labels, routes and grouping are proposed until the sitemap and signed route list are reconciled.

---

# PART III — 60-SCREEN PLANNING INVENTORY

## 6. SCREEN REGISTER

Use the canonical SC identifiers below in designs, Figma pages, route mapping, user stories, review comments and later implementation handoff. Do not rename or renumber them.

### A. Public website — 14 screen types

| ID | Screen | Scope | Required content / behaviour |
|---|---|---:|---|
| SC-001 | Home | E | Hero, product categories, featured products, brand trust, distributor CTA, learning and support |
| SC-002 | About Us | E | Brand overview, story, mission, values, brand promise and contact |
| SC-003 | Contact | E | Verified contact channels/address, enquiry form and genuine submission confirmation |
| SC-004 | Help | E | FAQs covering ordering, payment, delivery and returns |
| SC-005 | Distributor Opportunity | B | Benefits, eligibility, programme terms, apply and sign in |
| SC-006 | Distributor How It Works | B | Application, review, verification, approval, purchases and approved referral/reward explanation |
| SC-007 | Distributor FAQ | B | Eligibility, application, KYC, referrals, rewards and support |
| SC-008 | Distributor Application | B | Identity, business, territory, eligibility, consent, save and durable reference |
| SC-009 | Blog | E | Categories, article listing, search and pagination |
| SC-010 | Article | E | Article body, media, related posts and approved CTAs |
| SC-011 | Shipping | E | Verified coverage, methods, delivery charges and exclusions |
| SC-012 | Returns | E | Verified eligibility, process, refund policy and support |
| SC-013 | Privacy | E | Data collection, lawful basis, rights, retention and contact |
| SC-014 | Terms | E | Website, purchase, account and programme terms |

### B. Ecommerce — 7 screen types

| ID | Screen | Scope | Required content / behaviour |
|---|---|---:|---|
| SC-015 | Shop | E | Published products, search, sorting, category filters and stock availability |
| SC-016 | Category | E | Category hierarchy, filters, results, reset and empty state |
| SC-017 | Product Detail | E | Images, SKU, variants, approved ingredients, stock, price and add to cart |
| SC-018 | Search | E | Query, results, filters, pagination and no-results state |
| SC-019 | Cart | E | Items, quantity, remove, discounts and server-calculated totals |
| SC-020 | Checkout | E | Contact, address, delivery, totals, payment initiation and verified payment result |
| SC-021 | Order Confirmation | E | Saved order reference, items, receipt and accurate payment result |

### C. Customer accounts — 7 screen types

| ID | Screen | Scope | Required content / behaviour |
|---|---|---:|---|
| SC-022 | Login / Register | E | Account creation, sign-in, required verification and session handling |
| SC-023 | Account Overview | E | Profile summary, recent orders, status and navigation |
| SC-024 | Orders | E | Customer's own orders, filters, payment and delivery status |
| SC-025 | Order Detail | E | Owned order, items, totals, payment, fulfilment and receipt |
| SC-026 | Profile | E | Personal/contact information and validated updates |
| SC-027 | Addresses | E | List, add, edit, delete and default address |
| SC-028 | Password Recovery | E | Request, expiring token, secure reset and confirmation |

### D. Distributor centre — 15 screen types

| ID | Screen | Scope | Required content / behaviour |
|---|---|---:|---|
| SC-029 | Application Status | B | Applicant's own application; pending, correction requested, approved or declined |
| SC-030 | Distributor Overview | B | Own purchases, referrals and estimated/pending/approved/reversed cashback |
| SC-031 | Wholesale Shop | X | Private catalogue and approved restricted price tiers; optional |
| SC-032 | Wholesale Product | X | Case packs, MOQ, tier pricing and eligible variants; optional |
| SC-033 | Bulk Cart | X | Carton quantities, minimum order, reorder and checkout; optional |
| SC-034 | Distributor Orders | B | Own distributor purchases, statuses and search |
| SC-035 | Distributor Order Detail | B | Owned purchase, delivery, payment and eligible cashback |
| SC-036 | Referrals | B | Referral link, direct referrals and permitted status summary |
| SC-037 | Referral Detail | B | Sponsor attribution and eligible activity with privacy-scoped information |
| SC-038 | Cashback | B | Estimates, approved, pending, reversed and period summaries |
| SC-039 | Cashback History | B | Auditable entries, qualifying orders, statuses and reversals |
| SC-040 | Verification / KYC | B | Secure KYC upload, requirements, review status and correction |
| SC-041 | Resources | X | Training and approved brand assets; optional |
| SC-042 | Distributor Profile | B | Own business details, territory and account settings |
| SC-043 | Support | B | Support enquiry and approved CRM follow-up where integration is verified |

### E. Business administration — 17 screen types

| ID | Screen | Scope | Required content / behaviour |
|---|---|---:|---|
| SC-044 | Admin Dashboard | B | Operations summary, orders, applications, alerts and exceptions |
| SC-045 | Admin Orders | E | List, detail, payment, fulfilment, refund and review |
| SC-046 | Admin Products | E | SKU, categories, variants, prices, images, stock and publish |
| SC-047 | Admin Customers | E | Permitted directory, customer detail and support reference |
| SC-048 | Admin Applications | B | Queue, case details, review, correction, approve and decline |
| SC-049 | Distributor Accounts | B | Directory, account state, suspension and history |
| SC-050 | Wholesale Rules | X | Tier prices, MOQ, assignment and version; optional |
| SC-051 | Bulk Orders | X | Queue, eligibility, fulfilment and exception handling; optional |
| SC-052 | Referral Hierarchy | B | Sponsor tree, attribution, cycles and review log |
| SC-053 | Cashback Ledger | B | Order link, policy version, value, status and reversal |
| SC-054 | Cashback Approvals | B | Review, approve, reject, adjust and separation of duties |
| SC-055 | KYC Review | B | Restricted documents, queue, decision and audit |
| SC-056 | Sales Reports | E | Verified orders, sales, refunds and period filters |
| SC-057 | Distributor Activity Reports | X | Advanced cohorts, geography and exports; optional |
| SC-058 | Content CMS | E | Pages, posts, images, legal copy and publishing controls |
| SC-059 | Users and Roles | B | Staff invites, roles, scopes, revocation and audit |
| SC-060 | Audit and System Health | B | Action logs, sync errors, API health and backup/restore status |

### Screen-design instruction

For each screen, Claude Design should document:
- SC ID and canonical name.
- Scope flag E/B/X/F.
- Primary persona and permissions.
- Parent area and proposed route (route must be marked proposed until signed).
- User goal and primary action.
- Content hierarchy and data displayed.
- Components used.
- Primary, alternative and failure states.
- Mobile layout and interaction.
- Accessibility considerations.
- Dependencies and unresolved business rules.
- Acceptance criteria.
- Whether the screen is a unique layout, reusable template or state of another screen.

Do not design 60 unrelated pages if several share templates. Build reusable page families and map each SC ID to the correct template and state.

---

# PART IV — MODULES, BUSINESS RULES AND WORKFLOWS

## 7. FOURTEEN BUSINESS MODULES

| Module | Name | Responsibility |
|---|---|---|
| M01 | Content / CMS | Company pages, articles, policies, publishing and SEO |
| M02 | Catalogue | Products, categories, variants, SKU, price and stock |
| M03 | Cart | Add/remove, quantity, discounts and server totals |
| M04 | Checkout / Payments | Shipping, payment initiation, verification, idempotency and refunds |
| M05 | Customer Accounts | Login, recovery, profile and addresses |
| M06 | Orders | History, detail, fulfilment and refund status |
| M07 | Distributor Onboarding | Applications, references, review, approval and activation |
| M08 | KYC | Secure upload, authorisation, review, correction and retention |
| M09 | Referral | Sponsor graph, referral attribution, anti-cycle and duplicate controls |
| M10 | Cashback | Approved three-level rules, policy versions, estimates, ledger and reversal |
| M11 | Management | Product, order, applications, roles, staff and actions |
| M12 | DuceCRM | Permitted contact, lead, follow-up, ticket and automation synchronisation only if API support is proven |
| M13 | Reporting | Baseline sales and operational summaries; advanced BI is optional |
| M14 | Security / Operations | Authentication, permissions, audit, monitoring and recoverability |

Share module logic across related screens. Do not create duplicate customer order systems, authentication systems or financial ledgers for each portal.

## 8. BUSINESS RULES — DO NOT INVENT

The design may show placeholders, configurable values or clearly labelled examples, but must not imply unapproved rules.

### 8.1 Catalogue and pricing
- Only published products and approved prices should be visible to the relevant audience.
- Product/SKU/variant/stock/price data must come from the authoritative catalogue.
- Exact catalogue structure, product attributes, ingredients, claims, variants and inventory rules require client verification.
- Do not invent product benefits, medical claims, ingredients, certifications, testimonials or customer ratings.

### 8.2 Cart and checkout
- Server recalculates totals; browser values are not authoritative.
- Validate price, stock, variant, discounts, delivery and tax rules using approved data.
- Payment initiation is not payment confirmation.
- Order confirmation must reflect durable saved order state and independently verified payment state.
- Pending, failed and successful payments must be visually distinct.
- Duplicate provider callbacks must not create duplicate orders or rewards.

### 8.3 Distributor onboarding and KYC
- Application submission must create a durable server-side record and genuine reference.
- The applicant sees only their own application.
- Correction requests, pending, approved and declined states must be explicit.
- KYC documents are private, access-controlled and never exposed through public URLs.
- KYC retention, lawful purpose, required documents, approval authority and deletion rules need client/legal confirmation.

### 8.4 Referral attribution
- Sponsor assignment, lock/correction rules, referral depth and anti-cycle controls are not fully specified.
- Prevent self-referral, circular relationships and duplicate attribution.
- Distributor views must expose only permitted information.
- Do not reveal another distributor's private personal data or financial information.

### 8.5 Three-level cashback
No percentage, payout formula, cap, qualifying base or payout timing may be invented.

The client Finance/business owner must confirm:
- Level 1, Level 2 and Level 3 rates, bases and caps.
- Sponsor attribution and correction policy.
- Eligible products, channels and order states.
- Gross/net product subtotal treatment.
- Shipping, tax and discounts treatment.
- Qualification trigger (e.g. paid, delivered or after return window).
- Participant eligibility, KYC and suspension effects.
- Manual/automatic approval and separation of duties.
- Full/partial refund and cancellation reversal rules.
- Meaning of estimated, pending, approved and reversed states.
- Payout method, threshold, statement period and withdrawal rights, if any.

The interface may display distinct ledger states only after their definitions are agreed. Do not label estimated cashback as withdrawable money. Do not create a wallet or withdrawal flow unless separately approved.

### 8.6 DuceCRM
- DuceCRM is not the owner of orders, payment verification or cashback.
- Potential CRM functions include consented lead/contact capture, follow-up, ticket and automation synchronisation only where the actual API/plan permits.
- API documentation, endpoints, authentication, permissions, limits, embed availability and pricing remain to be verified.
- CRM outage must not invalidate a valid order or payment.
- Do not expose private KYC documents to CRM.
- DuceCRM live chat was preferred in prior project discussion as the primary website chat, subject to embed and entitlement verification. WhatsApp is not automatically the primary integration.

## 9. FIFTEEN CORE WORKFLOWS

Each workflow requires a primary path, alternative path, failure/recovery path, role/permission checks, durable state changes and auditable evidence.

| ID | Workflow | Core path to represent |
|---|---|---|
| WF01 | Product discovery | Home/category/search → results → product detail |
| WF02 | Customer purchase | Product → cart → checkout → payment verification → order confirmation |
| WF03 | Customer registration | Register → validation/verification → account session |
| WF04 | Distributor application | Opportunity → application → server save/reference → status |
| WF05 | Application review | Staff queue → review → correction / approve / decline → applicant status |
| WF06 | KYC | Upload → secure storage → review → correction / accepted / rejected |
| WF07 | Distributor purchase | Approved distributor → eligible catalogue (if approved) → cart → checkout → own order |
| WF08 | Referral attribution | Approved sponsor relationship → qualifying referral activity → permitted visibility |
| WF09 | Cashback calculation | Verified qualifying transaction → policy version → ledger entry by eligible level |
| WF10 | Cashback reversal | Refund/cancellation → linked reversing ledger event → updated state |
| WF11 | Order fulfilment | Paid/verified order → processing → dispatch/delivery states → completion |
| WF12 | Support enquiry | Form/chat → durable case or CRM lead where proven → follow-up |
| WF13 | DuceCRM sync | Approved event → server adapter → retry/status/error without blocking core transaction |
| WF14 | Content publish | Draft → preview → authorised publish → public content |
| WF15 | Staff access control | Invite → role/scope assignment → access enforcement → revoke/audit |

### Required flow diagrams

Claude Design should produce flow diagrams for at least:
1. Customer browse-to-purchase.
2. Registration and account recovery.
3. Distributor application and approval.
4. KYC correction and approval.
5. Distributor referral and cashback visibility.
6. Cashback approval and refund reversal.
7. Order fulfilment and refund.
8. Support/CRM handoff.
9. Admin staff invitation and permission lifecycle.

Show alternate and failure paths, not only ideal paths.

---

# PART V — UI/UX DESIGN REQUIREMENTS

## 10. OVERALL EXPERIENCE PRINCIPLES

Create a premium, modern, distinctive and commercially credible Nigerian beauty experience. It should feel intentional, clear and trustworthy rather than like a generic ecommerce theme.

Prioritise:
- Clear information hierarchy.
- Strong product imagery and readable product information.
- Straightforward shopping and checkout.
- Trustworthy policy and contact information.
- Consistent navigation and interaction patterns.
- Accessible contrast and readable type.
- Useful feedback after every meaningful action.
- Calm, purposeful motion rather than decorative animation.
- Efficient distributor and admin workflows.
- Mobile usability as a first-class requirement.

Avoid:
- Overcrowded hero sections.
- Excessive gradients, glassmorphism or floating decoration.
- Tiny text and weak contrast.
- Overuse of pills, badges and rounded cards.
- Generic stock-photo layouts.
- Dashboard screens filled with meaningless charts.
- Decorative interactions that do not perform a real action.
- Fake testimonials, ratings, stock counts, savings or urgency.
- Unsupported product or health claims.

## 11. BRAND COLOUR DIRECTION — PROPOSED, NOT OFFICIAL

The supplied low-resolution Nature Field logo visibly uses a terracotta/coral red ring, botanical greens, muted olive/sage tones and white lettering. The following HEX values are **approximate proposed digital interpretations**, not confirmed official brand codes. Validate against a high-resolution original logo, brand guide or source artwork before approval.

| Token proposal | Approx. HEX | Intended role |
|---|---|---|
| Brand terracotta | `#C34740` | Restrained brand accent, selected highlights |
| Botanical green | `#285B3B` | Primary brand/interface colour |
| Olive green | `#6F734B` | Secondary accent |
| Sage green | `#A4B07C` | Soft botanical surface/accent |
| Natural cream | `#F5F1E5` | Warm background |
| Deep charcoal | `#282B24` | Main text and high-contrast elements |
| White | `#FFFFFF` | Clean surface and text where contrast supports it |
| Soft neutral | `#F7F7F3` | Secondary surface |
| Border neutral | `#E4E5DC` | Borders/dividers |

### Colour application guidance
- Use natural cream, white and soft neutral surfaces to create breathing room.
- Use botanical green as the primary interface/action colour after contrast validation.
- Use terracotta selectively to preserve brand recognition.
- Use olive and sage as supporting tones, not as competing primaries.
- Avoid filling every section with green or red.
- Use semantic success, warning, error and information colours distinct from brand colours.
- Define light/dark text variants and accessible hover/focus/disabled states.
- Check text/background contrast for WCAG 2.2 AA as a design target; the source BOQ lists accessibility targets as proposed, not contractually accepted SLAs.

Claude should propose a token matrix and show actual interface examples before the palette is treated as approved.

## 12. TYPOGRAPHY

Recommend a modern, highly legible type system with a subtle editorial/beauty character. Do not choose a decorative display font that harms readability.

Define:
- Display / hero.
- H1, H2, H3, H4.
- Body large, body, body small.
- Product title and product metadata.
- Price, sale price and unit labels.
- Navigation and utility labels.
- Form label, helper and error text.
- Table headings and data.
- Dashboard metrics and chart labels.

Specify font family options, weights, line heights, letter spacing and responsive scaling. Prefer a small, coherent family/weight set and robust fallback fonts.

## 13. SPACING, GRID AND COMPONENT FOUNDATIONS

Create a documented spacing scale, responsive container widths, grid rules, section spacing, card padding, border radii, shadows/elevation, icon sizing and motion durations.

Define reusable components with variants and states:
- Buttons: primary, secondary, tertiary, text, destructive; loading/disabled/focus.
- Links and navigation items.
- Text fields, password fields, search fields, textareas.
- Selects, checkboxes, radios and switches.
- Form groups, helper text and validation.
- Product cards, category cards and promotional cards.
- Product gallery, thumbnails and image zoom.
- Price blocks, stock labels and variation selectors.
- Search, filters, sorting and pagination.
- Cart line items, quantity controls and totals.
- Checkout progress and payment status.
- Tables, row actions, filters and bulk actions.
- Dashboard KPI cards, chart containers and activity feeds.
- Tabs, breadcrumbs, accordions and sidebars.
- Dialogues, drawers and confirmation modals.
- Toasts, alerts, banners and notifications.
- Skeletons, empty states, error states and offline states.
- File upload and secure document status components.
- Timeline/status-stepper components.
- Audit log and ledger row patterns.

Each component must have documented anatomy, variants, interaction behaviour, responsive behaviour and accessibility requirements.

## 14. RESPONSIVE DESIGN — MOBILE-FIRST, NOT MOBILE-ONLY

Every applicable screen must be designed and reviewed at mobile, tablet and desktop widths.

At minimum, demonstrate layouts around these viewport widths as design test points (not final browser-support commitments):
- Small mobile: 320–360 px.
- Standard mobile: 375–430 px.
- Tablet: 768–1024 px.
- Desktop: 1280–1440 px.
- Wide desktop: 1600 px and above.

Define responsive breakpoints based on content behaviour, not device names alone.

### Mobile requirements
- Touch-friendly controls and spacing.
- No horizontal page overflow.
- Navigation becomes a usable mobile menu or appropriate bottom/utility navigation.
- Product cards and filters adapt without losing key information.
- Product gallery, variant selection and add-to-cart remain easy to use.
- Checkout forms use appropriate mobile input types and clear error placement.
- Cart totals and primary action remain easy to find.
- Account and distributor navigation use a clear mobile pattern.
- Tables become carefully designed cards, labelled horizontal regions or another usable pattern; do not merely shrink tables.
- Charts remain readable and include textual summaries.
- Admin actions are not hidden behind inaccessible hover-only controls.
- File upload and KYC status are clear on mobile.
- Sticky actions must not cover content or keyboard focus.
- Dialogues should become mobile-friendly sheets/pages where appropriate.
- Respect reduced-motion preferences and safe-area insets.

### Responsive deliverable requirement
For each major template, produce desktop and mobile compositions plus notes explaining what changes, what remains fixed and how interactions adapt. Tablet layouts must be considered for complex dashboards and checkout.

## 15. ACCESSIBILITY AND USABILITY

Design toward WCAG 2.2 AA as a proposed target, subject to formal acceptance:
- Semantic headings and form labels.
- Keyboard navigation and visible focus.
- Logical focus order and modal focus management.
- Sufficient colour contrast.
- Error messages associated with inputs.
- Clear validation and recovery guidance.
- Touch target sizing.
- No colour-only status communication.
- Accessible chart summaries and table labels.
- Alt-text guidance for meaningful images.
- Reduced-motion support.
- Responsive zoom/reflow.

Do not claim conformance without testing.

---

# PART VI — PHOTOGRAPHY AND CONTENT DIRECTION

## 16. PEOPLE AND LIFESTYLE IMAGERY

Nature Field is a Nigerian brand. People-focused imagery should predominantly represent Nigerian and West African adults, especially Black adults, with authentic natural skin tones across dark brown, deep brown, medium brown and lighter brown shades.

Represent authentic African/Nigerian hair textures and styles:
- Natural curls and coils.
- Braids and protective hairstyles.
- Locs.
- Relaxed hair.
- Other authentic Nigerian hairstyles.

Use believable Nigerian settings: homes, salons, beauty routines, everyday environments and real-life product-use contexts.

Photography should be premium, natural, realistic and commercially credible:
- Natural lighting.
- Realistic skin texture.
- Natural colour grading.
- Believable hair texture and styling.
- Authentic expressions and poses.
- Contemporary Nigerian visual context.
- Inclusive representation without tokenistic stock-photo styling.

Avoid:
- Artificial skin lightening.
- Excessive orange/golden colour grading.
- Plastic skin retouching.
- Unrealistic hair transformations.
- Generic “African stock photo” clichés.
- Images that imply a medical or guaranteed hair-growth result without substantiation.

## 17. PRODUCT PHOTOGRAPHY

Use real Nature Field product photos and packaging wherever available. Preserve actual labels, colours, proportions and product identity. Do not invent brand packaging, product names, ingredient lists, badges, certifications, claims or before/after results.

For missing imagery, create clearly marked placeholders or image-production briefs. Generated lifestyle photography may support the design, but generated product packaging must not be mistaken for real product assets.

## 18. CONTENT GOVERNANCE

Do not fabricate:
- Customer testimonials or names.
- Ratings or review counts.
- Product ingredients or benefits.
- Clinical, dermatological or medical claims.
- Stock availability or scarcity.
- Prices, discounts, shipping charges or tax.
- Distributor earnings or cashback examples presented as real.
- Contact details, addresses or operating hours.
- Legal policy language.

Use explicit placeholders such as `[CLIENT TO PROVIDE APPROVED PRODUCT CLAIM]` where information is missing.

---

# PART VII — TECHNICAL AND DATA BOUNDARIES FOR DESIGN

## 19. ARCHITECTURE PRINCIPLES THAT THE UI MUST RESPECT

The PRD is business-facing and framework-neutral. The wider internal technical direction describes a custom application with a React/TypeScript UI, dedicated backend/database, TechDuce-controlled GitHub source and QA workflow. The PRD does not itself authorise a particular detailed implementation stack or prove service entitlements. Engineering must validate the architecture through a separate technical decision record.

The design must respect these non-negotiable boundaries:
- Server is authoritative for product totals, orders, payment verification, distributor eligibility, sponsor relationships, KYC and cashback records.
- Browser state is not proof of payment, order completion or reward entitlement.
- Payment callbacks must be validated, idempotent and auditable.
- KYC files must not be public.
- A distributor must never access another distributor's protected records.
- A customer must never access another customer's profile or orders.
- Role-based access must be enforced server-side, not only by hiding UI elements.
- CRM synchronisation must not block or corrupt a valid order.
- CRM does not own checkout, payment or cashback.
- Sensitive keys, private tokens and raw KYC data must never appear in design prompts, screenshots or public client-side code.
- Legacy migration requires mapping, staging parity checks, redirects, backups and rollback planning.
- Do not import raw passwords or KYC files into Claude Design or image-generation tools.

### Integration uncertainty
DuceCRM API documentation, endpoints, authentication, permissions, rate limits, embed capability, plan entitlement and test evidence remain unverified in the source requirements. Design only a generic, replaceable CRM/chat integration boundary until engineering confirms what is actually supported.

## 20. IMPORTANT UI STATE PATTERNS

Design reusable patterns for:
- Default.
- Loading.
- Empty.
- Success.
- Validation error.
- Save failure.
- Offline/network failure.
- Session expired.
- Permission denied.
- Payment pending.
- Payment failed.
- Application pending.
- Correction requested.
- Application declined.
- Account suspended.
- KYC pending / correction / approved / rejected.
- Cashback estimated / pending / approved / reversed.
- Integration sync pending / retrying / failed.
- System error.

The interface must not show success until the server confirms durable completion. A client-side button click or animation is not evidence that a record was saved.

---

# PART VIII — SCREEN FAMILY DESIGN OUTPUTS

## 21. REQUIRED DESIGN FAMILIES

Organise the 60 screen types into reusable layout families, then map every SC ID to the appropriate family. The PRD proposes 21 families:

1. Marketing landing.
2. Corporate content.
3. Legal/policy.
4. FAQ.
5. Article listing.
6. Article detail.
7. Programme landing.
8. Application.
9. Catalogue.
10. Product detail.
11. Cart.
12. Checkout.
13. Confirmation.
14. Authentication.
15. Customer dashboard.
16. List view.
17. Detail view.
18. Distributor dashboard.
19. Financial ledger.
20. Admin dashboard.
21. Management configuration.

Do not force every screen into the same generic card layout. Marketing, commerce, finance and administration require distinct information architectures while sharing the same brand foundation and component rules.

### 21.1 Public and marketing family
Explore:
- Editorial hero with authentic brand/product imagery.
- Clear value proposition and primary CTA.
- Product category discovery.
- Featured product presentation.
- Brand story and trust sections.
- Education/content previews.
- Distributor opportunity CTA.
- Clear footer and support access.

Do not overfill the homepage. Establish a strong content hierarchy and a deliberate mobile sequence.

### 21.2 Catalogue and product family
Explore:
- Clear category hierarchy.
- Search and filter access.
- Product grid/list behaviour.
- Useful product imagery.
- Readable product names and prices.
- Availability and variation signals.
- Product detail gallery.
- Product description and approved ingredient information.
- Quantity and variant controls.
- Add-to-cart feedback.
- Related products only where data supports them.

### 21.3 Cart and checkout family
Explore:
- Clear item and variation summary.
- Quantity and remove controls.
- Transparent subtotal, discount, shipping, tax and total breakdown where applicable.
- Address and delivery selection.
- Payment initiation and status.
- Validation and recovery.
- Mobile-friendly progress and summary.
- Accurate confirmation tied to saved order/payment state.

Do not invent payment providers, tax rates, shipping prices or delivery promises.

### 21.4 Customer account family
Explore:
- Calm account overview.
- Order history and status.
- Order details and receipt.
- Profile and address management.
- Security and password recovery.
- Clear empty and error states.
- Strong account privacy cues.

### 21.5 Distributor family
Explore a professional workspace with:
- Clear account/application state.
- Useful summary of own orders and approved referral/reward data.
- Distinction between estimated, pending, approved and reversed amounts.
- Referral link and permitted relationship information.
- Order history.
- KYC progress and correction requests.
- Profile and support.
- Helpful education/resources only if optional resources scope is approved.

Avoid presenting estimated cashback as a guaranteed payout or making earnings claims. Do not show unapproved withdrawal or wallet controls.

### 21.6 Administration family
Explore:
- Operational dashboard with meaningful KPIs only.
- Clear queues and exception handling.
- Product and order management.
- Application and distributor review.
- KYC review with restricted file access.
- Referral hierarchy and audit.
- Cashback ledger and approvals with separation of duties.
- Sales reports.
- CMS.
- Staff role/permission management.
- System health and integration status.

Use dense but readable data layouts. Prioritise filtering, search, bulk actions only where approved, traceability and safe destructive-action confirmations.

---

# PART IX — REQUIRED CLAUDE DESIGN WORK PLAN

## 22. DO NOT GENERATE ALL SCREENS IN ONE UNREVIEWED PASS

Work in controlled phases. First understand the brief and identify ambiguity. Then propose the system and obtain review before scaling screen production.

### Phase 0 — Requirements understanding and gap register
Deliver:
- Concise product summary.
- Three experience areas.
- Role/persona map.
- Scope classification understanding.
- 60-screen mapping.
- Open questions and missing source information.
- Conflicts and dependencies.
- Explicit list of assumptions Claude will not make.

Do not start visual design until this understanding is presented for review.

### Phase 1 — Brand foundation and design system
Deliver:
- Brand interpretation.
- Proposed palette and HEX token matrix.
- Typography system.
- Spacing, grid and responsive breakpoints.
- Component library with variants/states.
- Iconography and image treatment.
- Accessibility notes.
- Example component board.
- Desktop/mobile examples.

Use the logo and existing website as identity references. Proposed HEX values in this brief are approximate; do not call them official brand colours.

### Phase 2 — Experience architecture and user flows
Deliver:
- Proposed sitemap and route hierarchy.
- Customer, distributor and admin navigation.
- WF01–WF15 workflow maps.
- Primary, alternate, failure and recovery paths.
- Role/permission touchpoints.
- Data and business-rule dependencies.
- Screen-to-workflow traceability matrix.

### Phase 3 — Customer-facing website and ecommerce
Recommended sequence:
1. Home (SC-001).
2. Shop/category/search (SC-015, SC-016, SC-018).
3. Product detail (SC-017).
4. Cart and checkout (SC-019, SC-020).
5. Order confirmation (SC-021).
6. Login/register and account (SC-022–SC-028).
7. About/contact/help/policies/blog (SC-002–SC-014).

Produce responsive layouts and states for each template. Do not treat repeated category/product data as bespoke pages.

### Phase 4 — Distributor experience
Recommended sequence:
1. Opportunity, how it works, FAQ (SC-005–SC-007).
2. Application and application status (SC-008, SC-029).
3. Distributor overview (SC-030).
4. Orders and order detail (SC-034, SC-035).
5. Referrals and detail (SC-036, SC-037).
6. Cashback and history (SC-038, SC-039).
7. KYC (SC-040).
8. Profile and support (SC-042, SC-043).

Keep X screens SC-031–SC-033 and SC-041 out of the baseline unless approved.

### Phase 5 — Administration
Recommended sequence:
1. Admin dashboard (SC-044).
2. Orders/products/customers (SC-045–SC-047).
3. Applications/distributor accounts (SC-048, SC-049).
4. Referral hierarchy (SC-052).
5. Cashback ledger and approvals (SC-053, SC-054).
6. KYC review (SC-055).
7. Sales reports (SC-056).
8. CMS (SC-058).
9. Users and roles (SC-059).
10. Audit and system health (SC-060).

Keep SC-050, SC-051 and SC-057 optional unless approved.

### Phase 6 — Review and design consolidation
Deliver:
- Screen coverage report.
- Scope flag and traceability report.
- Mobile/desktop parity review.
- Accessibility and usability review.
- Component reuse report.
- Open decisions list.
- Comparison with Chinaza's Figma/Stitch designs.
- Consolidated revision recommendations.
- Proposed handoff pack for formal design approval.

### Phase 7 — Implementation handoff (not implementation)
Only after applicable formal approvals:
- Approved Figma/design-system source.
- Screen and route inventory.
- Component specification.
- Interaction/state specification.
- Responsive behaviour.
- Content and image asset manifest.
- API/data dependency list.
- Role/permission matrix.
- Acceptance criteria and QA traceability.
- Open technical decisions for Engineering.

Do not generate application code or claim build readiness from design concepts alone.

---

# PART X — ACCEPTANCE AND REVIEW

## 23. DESIGN QUALITY SCORECARD

Use this scorecard for internal review. It is a proposed evaluation tool, not a client-approved contractual acceptance model.

| Dimension | Weight | Review question |
|---|---:|---|
| UX and usability | 25% | Can the intended user complete the task clearly and efficiently? |
| Screen/feature coverage | 20% | Are required screen functions and states represented? |
| Visual quality and brand fit | 20% | Does it feel distinctive, premium and consistent with Nature Field? |
| Responsive quality | 15% | Are mobile, tablet and desktop layouts deliberately designed? |
| Component consistency | 10% | Are components reusable and behaviour consistent? |
| Business workflow alignment | 10% | Does the design reflect verified business rules and role boundaries? |
| **Total** | **100%** | |

A visually beautiful screen that omits a critical workflow is incomplete. A comprehensive screen that looks generic, inconsistent or difficult to use also needs revision.

## 24. SCREEN-LEVEL REVIEW TEMPLATE

For every finding, record:

`Screen / Requirement ID | Finding or missing requirement | Original source | Scope E/B/X/F | Risk | Proposed correction | Owner | Effort/schedule/cost impact | Evidence | Review status`

Do not mark a requirement accepted on behalf of the customer. Record exact approval source and date when approval is obtained.

## 25. ACCEPTANCE CRITERIA FOR CLAUDE DESIGN OUTPUT

A design phase is ready for internal review only when:
- All applicable SC IDs are mapped.
- Scope flags are preserved.
- No optional feature is silently included as baseline.
- Primary, alternate and failure paths are represented.
- Role-based visibility and access implications are annotated.
- Desktop and mobile layouts are included for major templates.
- Components and tokens are documented.
- Content requiring client confirmation is marked.
- Product imagery is authentic or clearly a placeholder.
- No unsupported business, product, financial or legal claim is introduced.
- Open questions and assumptions are explicit.
- Designs can be compared against Chinaza's Figma/Stitch work.
- No screen is labelled client-approved without evidence.

---

# PART XI — OPEN DECISIONS AND INFORMATION GAPS

## 26. MUST NOT BE ASSUMED

The following items remain open or require evidence in the supplied source materials:

1. Final signed SOW and exact customer-approved deliverable list.
2. Mapping of all 57 original customer requirements to current screen IDs and scope flags.
3. Final sitemap, route names and navigation approval.
4. Exact product catalogue, SKU, variants, prices, stock and approved product claims.
5. Approved product photography and high-resolution original brand logo/brand guidelines.
6. Final brand HEX values and typography, if a formal identity guide exists.
7. Final shipping coverage, delivery charges, fulfilment states and return policy.
8. Payment provider, gateway configuration and exact callback/verification requirements.
9. Tax treatment and any applicable tax display/receipt rules.
10. Distributor eligibility, territory rules and application approval policy.
11. KYC document list, privacy notice, lawful purpose, retention and deletion policy.
12. Referral sponsor assignment, correction, depth and anti-fraud rules.
13. All three cashback rates, bases, caps, triggers, approval and reversal rules.
14. Whether cashback is a ledger balance, statement only or payout entitlement; no wallet/withdrawal assumption.
15. DuceCRM API/plan entitlement, endpoints, authentication, embed/live chat and limits.
16. Whether any WhatsApp functionality is approved.
17. Exact hosting, backup, recovery, migration, DNS and infrastructure ownership.
18. Final browser/device support matrix and non-functional targets.
19. Exact role/permission matrix and separation-of-duties requirements.
20. Formal approval to proceed through Stage 3 design and later Stage 5 build.

## 27. DESIGN PLACEHOLDER RULES

When information is missing:
- Use a neutral placeholder and mark it `[CLIENT CONFIRMATION REQUIRED]`.
- Use sample data only when clearly labelled as illustrative.
- Never display an illustrative cashback rate or payout as actual.
- Never invent a product or package.
- Never fabricate reviews, testimonials, customer identities or business contact information.
- Never treat a design recommendation as a requirement.
- Never silently add optional features.

---

# PART XII — BENCHMARKING

## 28. BENCHMARK PURPOSE

Benchmark references are research inputs, not templates to copy and not proof of Nature Field requirements. Inspect the current products and specific flows before making claims about their features.

Suggested reference set to investigate:

### Beauty ecommerce and product discovery
- Sephora — https://www.sephora.com/
- Glossier — https://www.glossier.com/
- African Naturalistas — https://africanaturalistas.com/

Study:
- Navigation and category discovery.
- Search/filter experience.
- Product card information hierarchy.
- Product detail and gallery.
- Reviews and trust signals (only where genuine).
- Cart and checkout.
- Editorial content and product education.
- Mobile shopping.

### Distributor / direct-selling models
- Avon — https://www.avon.com/
- Mary Kay — https://www.marykay.com/

Study only after verifying current country-specific experiences and accessible representative journeys:
- Opportunity explanation.
- Application and onboarding.
- Representative/distributor workspace.
- Order and sales visibility.
- Referral and reward communication.
- Training and support.

### UX research reference
- Baymard Institute — https://baymard.com/research/health-and-beauty

Use research to inform usability reviews, not to claim that every recommendation is a contractual requirement.

### Benchmark output
For each reference, document:
- Exact page/flow inspected and date.
- Screenshot or link.
- Observed pattern.
- Why it works.
- Weakness or limitation.
- What Nature Field could adapt.
- What should not be copied.
- Mobile observation.
- Evidence source.

Do not make unsupported statements about a competitor's feature set.

---

# PART XIII — FINAL INSTRUCTIONS TO CLAUDE DESIGN

## 29. OPERATING INSTRUCTIONS

You are acting as a senior product designer and design-systems specialist supporting a complex Nigerian beauty ecommerce and distributor platform.

Your job is to interpret this brief faithfully, surface ambiguity, and produce high-quality, modern, mobile-responsive design work.

Follow these rules:

1. Read the entire brief before designing.
2. Start with a requirements-understanding and gap report; do not jump straight to a homepage mock-up.
3. Preserve SC identifiers, module identifiers, workflow identifiers and scope flags.
4. Distinguish source requirements, proposed improvements, assumptions and optional features.
5. Do not invent product, financial, legal, tax, CRM or operational rules.
6. Do not invent official brand colours. Treat supplied HEX values as provisional interpretations pending validation.
7. Preserve the supplied Nature Field logo.
8. Use authentic Nigerian/West African people imagery and natural Black skin tones for people-focused visuals.
9. Prioritise real product images and packaging; use placeholders where approved assets are missing.
10. Design mobile and desktop intentionally.
11. Use reusable components and templates, not 60 disconnected visual concepts.
12. Include realistic loading, empty, error, success, pending and permission states.
13. Never show a client-side success state for an action that requires server confirmation.
14. Keep customer, distributor, finance, KYC and admin data boundaries visible in the design annotations.
15. Do not add optional features to the baseline.
16. Do not write application code or initiate build work from this brief.
17. Do not describe any design as client-approved.
18. Maintain an open questions register and update it as design work exposes dependencies.
19. For every major screen, explain the user goal, hierarchy, primary action, states, responsive behaviour and accessibility.
20. Before moving from one phase to the next, present the output for review.

## 30. FIRST RESPONSE REQUIRED

After reading this document, do not generate screens yet.

Return the following:

A. Your understanding of the Nature Field product in no more than 500 words.

B. A scope map showing the three experience areas and the E/B/X/F distinctions.

C. A complete acknowledgement of the 60 SC screen IDs, grouped by area, identifying the seven conditional screens.

D. A persona and role summary.

E. A proposed mapping of the 21 layout families to the screen IDs.

F. A workflow coverage matrix for WF01–WF15.

G. A list of missing information, conflicts and assumptions that must not be made.

H. A proposed design-system development plan, including how you will validate the provisional palette and logo.

I. A clear statement that the current brief is internal and that client design approval/build authorisation remain separate gates.

Wait for review before proceeding to visual design.

---

# SOURCE REGISTER

The following supplied internal sources informed this brief. Use the originals when a detail needs verification; this brief is a design-oriented consolidation, not a replacement for the source records.

1. **Nature Field — Master Product Requirements (PRD) and 60 Screen Inventory, v4.2, Stage 2 Internal Review, 17 Nov 2026.** Primary internal requirements baseline; 60 screen types, scope classes, modules, workflows, architecture boundaries and stage-gate status.
2. **Nature Field — Custom Starter Business Enterprise, Unit BOQ, 35 Tabs, Acceptance and Pricing, v5.0, Internal.** Unit taxonomy, options, original evidence, sitemap, screens, modules, functional requirements, workflows, technical/NFR controls, QA, delivery gates, RACI, decisions, cashback questions, CRM scope, unit acceptance, package/quote controls and change-order registers.
3. **Nature Field — PM Stage, Client Strategy, Signoff and Evidence Tracker, Working Draft.** Review and approval tracker. Treat statuses as working evidence, not customer sign-off unless supported by an actual approval record.
4. **Nature Field — CEO Commercial Scope Protection, Profitability and Team Action Memo, 17 Nov 2026, Internal Review.** Internal commercial/governance context.
5. **TechDuce — Commercial Digital Scope, Billable Units and Requirements Standard, v1.0 CEO Review, 17 Nov 2026.** Internal unit and commercial-control standard.
6. **Nature Field live website:** https://naturefield.com.ng/ — current public reference and migration source; requires a fresh complete audit.
7. **Nature Field logo supplied in the conversation** — low-resolution visual identity reference only; exact brand colour values remain unverified.

**Canonical linked registers in the PRD:**
- PM Stage / story tracker: https://docs.google.com/spreadsheets/d/1khpNV7v7QHzhebZsCWNZ6YN0Zg08qLNrGaECLAC0zUQ/edit
- Screen control / sitemap: https://docs.google.com/spreadsheets/d/1_VrTcDUj_G-K5oy-9W1YxAh27-oOUPI9ya4K2Baz74U/edit
- Nature Field root folder: https://drive.google.com/drive/folders/1O667dS3kGPIZ1vI50vyBdiR49FvtCTwV
- Master PRD: https://docs.google.com/document/d/1nrxJDg-ccBsR6hZ1dcvNd7X9Mz8Qmz9-fLIkuLq7Fk8/edit

---

**END OF MASTER DESIGN BRIEF**
