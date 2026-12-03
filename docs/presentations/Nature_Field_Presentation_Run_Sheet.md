# Nature Field — Morning Presentation Run Sheet

**Date:** 25 November 2026  
**Purpose:** Demonstrate system understanding, existing engineering progress and a controlled response to the prototype review.

## Core message

Nature Field is a connected business platform, not 60 disconnected screens. The team has analysed the required experiences, mapped their end-to-end journeys, identified gaps and established a locally verified technical foundation. The Google AI Studio prototype is a visual/product-experience reference, not the final production system.

## Presentation sequence

### 1. Obsidian — explain the system (5–8 minutes)

Open the [Product System and Experience Architecture](../architecture/NATURE_FIELD_SYSTEM_AND_EXPERIENCE_ARCHITECTURE.md) and present:

1. System context: five connected experiences and the users they serve.
2. Current local architecture vs target production architecture.
3. Business-domain modular architecture.
4. Identity, permissions and resource ownership.
5. Customer browse-to-order journey.
6. Distributor application → review → invitation → activation → KYC → eligibility.
7. Admin configuration and operational domain boundaries.
8. Scope: 53 non-conditional planning screens + 7 optional `X` screens; PRD planning baseline is not a signed SOW.

The standalone executive Mermaid file was not supplied. Use the system-context diagram in the linked architecture for this review.

### 2. VS Code — prove what has been engineered (5–8 minutes)

Show the actual repository documents:

- [Technical Architecture](../../ARCHITECTURE.md)
- [Project State](../../PROJECT_STATE.md)
- [Open Decisions](../../OPEN_DECISIONS.md)

Then demonstrate only what is verified:

- PostgreSQL 18.7 running locally on loopback port 55432.
- Prisma migration applied: 8 tables, 6 foreign keys, draft constraints and append-only audit trigger.
- Better Auth sign-in cookie and sign-out/session revocation.
- Server-derived staff identity, role and ownership checks.
- Draft creation/listing with persistence, audit correlation and outbox linkage.
- Test summary: 2/2 backend integration, 1 Playwright connected Chrome flow, 17/17 unit tests, TypeScript zero errors, build success, npm audit zero vulnerabilities.

State clearly: this connected slice covers staff sign-in and account-owned draft labels. It does not connect the complete 60-screen business application. No hosted deployment or live third-party integration is being claimed.

### 3. Google AI Studio — discuss the interface (5–8 minutes)

Present the current prototype, with focus on the items below. The repository's [Claude prototype reference](../../public/assets/aistudio/Nature_Field_Complete_Product_UI__1__a3431905.html) is a separate historical input, not evidence of the current AI Studio state.

- Public navigation: Home, Shop, Haircare Needs, Distributors, About, Learn, Contact.
- Search, Account and Cart utilities.
- Product discovery, product details, cart and checkout.
- Customer and distributor journeys.
- Administrative operations and action states.
- Mobile/tablet/desktop behaviour.

Where the prototype simulates payment, authentication, KYC, inventory or persistence, say so explicitly.

### 4. Reconciliation approach (2–3 minutes)

Explain how every observation will be mapped to:

`Screen ID → User Story → Acceptance Criteria → Prototype State → VS Code Implementation → Gap/Correction → Test Evidence → Approval Status`

Corrections within the approved journey will be owned and implemented. New commercial modules, optional screens, provider decisions and unapproved business rules remain subject to approval.

## Suggested opening

“Thank you for the review. I agree that a professional product cannot be measured by the number of screens alone. The experience must be connected across the customer, distributor and admin journeys, and every action needs a defined outcome. We have already done the broader system analysis and journey mapping, and we have established a locally verified engineering foundation. I will show how these pieces connect, then demonstrate the prototype and the method we are using to reconcile each screen and action against the approved requirements.”

## Suggested response if asked why the experience was expanded

“We expanded the journey analysis because a screen inventory alone does not define what happens before and after an action. For example, distributor application, application approval, account provisioning, invitation, activation, KYC and commercial eligibility are distinct states. We documented those dependencies to prevent broken journeys and unsafe assumptions. We have kept the seven optional screens separate and marked new modules or commercial policies as proposed until approved.”

## Suggested response if asked whether the prototype is the final system

“No. It demonstrates the proposed interface and interaction model. The actual React/Express application and backend are being developed and verified separately. Some prototype interactions are simulated. We label those clearly and only claim production functionality when the real service, permissions, persistence, integration and acceptance checks have passed.”

## Important facts not to overclaim

- No production hosting chosen: DuceHost/Webuzo and Railway remain open.
- No production email provider chosen: DuceHost mail and Resend remain options.
- No production object storage/KYC vault provider selected.
- No GitHub remote configured; local commits only.
- No payment, courier or DuceCRM integration is verified live.
- PM tracker story QA remains Not Run and design/client approval fields remain pending in the supplied working draft.
- PRD v4.2 is an internal working baseline, not a signed SOW.

## Meeting close

“The next step is a controlled reconciliation. We will correct the current prototype and actual application against the approved stories, identify the gaps and dependencies, preserve the baseline/optional scope boundary, and provide traceable before-and-after evidence and test results. That allows us to own product quality without inventing business decisions or promising unapproved scope.”
