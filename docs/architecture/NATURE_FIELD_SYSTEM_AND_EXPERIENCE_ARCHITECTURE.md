# Nature Field — Complete System & Experience Architecture
**Architecture reference:** Master PRD v4.2, PM story/acceptance tracker, Expanded Product Experience Specification, Functional Gap Register, End-to-End Journeys, Stage B Blueprint and verified VS Code implementation report.
**Status:** Reconciled architecture separating current demo, verified connected local foundation and proposed target product domains. Production hosting, external providers, business policies and client scope approvals remain open.

> **Presentation rule:** Current demo and local verified paths are distinguished from target workflows. Dashed/provider alternatives are proposed or undecided. This is not proof that every module has been implemented or accepted. The 60-screen PRD is an internal planning baseline, not a signed SOW.

Read with the [requirements classifications](../README.md#requirements-and-ownership), [technical architecture record](../../ARCHITECTURE.md), [Stage B blueprint](../../NATURE_FIELD_STAGE_B_IMPLEMENTATION_BLUEPRINT.md) and [recorded QA evidence](../../QA_REPORT.md). Journey-completion requirements are part of the expanded product definition; they do not require new screen IDs by default.

## 1. System context — people and experiences

```mermaid
flowchart TB
    subgraph PEOPLE["People and operating roles"]
        VIS["Public visitor"]
        CUST["Customer"]
        APPLICANT["Distributor applicant"]
        DIST["Active distributor"]
        STAFF["Staff: support, operations, finance, compliance, content"]
        APPROVER["Authorised business approver"]
    end
    subgraph EXPERIENCE["Five connected Nature Field experiences"]
        PUBLIC["1. Public website"]
        SHOP["2. E-commerce storefront"]
        CUSTOMER["3. Customer portal"]
        DISTRIBUTOR["4. Distributor centre"]
        ADMINUI["5. Business administration console"]
    end
    VIS --> PUBLIC
    VIS --> SHOP
    CUST --> SHOP
    CUST --> CUSTOMER
    APPLICANT --> PUBLIC
    APPLICANT --> DISTRIBUTOR
    DIST --> SHOP
    DIST --> DISTRIBUTOR
    STAFF --> ADMINUI
    APPROVER --> ADMINUI
    subgraph CURRENT["Current UI and local implementation boundary"]
        FRONT["React 19 / TypeScript 7 / Vite 8"]
        DEMO["DemoAuthAdapter + LocalStorageMockAdapter\nUX simulation and nf.v2.* browser persistence"]
        CONNECTED["Separate opt-in connected admin surface\nstaff sign-in + account-owned draft labels"]
        API["Express / Better Auth / Zod / REST-OpenAPI"]
        DB[("PostgreSQL 18.7 + Prisma 7.10.1\nlocal only: 127.0.0.1:55432")]
        FRONT --> DEMO
        CONNECTED --> API --> DB
    end
    PUBLIC --> FRONT
    SHOP --> FRONT
    CUSTOMER --> FRONT
    DISTRIBUTOR --> FRONT
    ADMINUI --> FRONT
    FRONT -. "connected local increment is opt-in, not all screens" .-> CONNECTED
    subgraph TARGET["Target server-authoritative product architecture — incremental work"]
        DOMAIN["Catalogue / offers / inventory / checkout / orders"]
        DISTDOM["Distributor onboarding / KYC / eligibility / referrals"]
        OPS["Fulfilment / returns / support / CMS / reporting"]
        CONFIG["Business configuration / integrations / notifications"]
    end
    API -. "future approved service adapters" .-> DOMAIN
    API -.-> DISTDOM
    API -.-> OPS
    API -.-> CONFIG
    DOMAIN --> STORE["Approved production data and storage services"]
    DISTDOM --> STORE
    OPS --> STORE
    CONFIG --> STORE
```

## 2. Current local foundation and deployment alternatives

```mermaid
flowchart TB
    subgraph LOCAL["Local development — verified"]
        subgraph UI["Default React/Vite demo experience"]
            REACT["React 19 / TypeScript 7 / Vite 8"]
            ROUTER["Routes / RoleGuard"]
            STATE["AppStateContext / typed contracts"]
            DEMO["DemoAuthAdapter + LocalStorageMockAdapter"]
            LS[("nf.v2.* browser persistence")]
            REACT --> ROUTER --> STATE --> DEMO --> LS
        end
        subgraph API["Separate opt-in connected admin foundation"]
            NODE["Node.js 24.16.0 / Express"]
            BA["Better Auth 1.7.27"]
            ZOD["Zod 4.6.7"]
            CONTRACT["REST / OpenAPI"]
            PRISMA["Prisma 7.10.1"]
            PG[("PostgreSQL 18.7\n127.0.0.1:55432")]
            AUDIT["8 tables / 6 FKs / append-only audit trigger"]
            OUT["Transactional outbox"]
            WORKER["Local worker: internal acknowledgement only"]
            PRIVATE["Private filesystem adapter / PrivateStorage"]
            NODE --> BA
            NODE --> ZOD
            NODE --> CONTRACT
            NODE <--> PRISMA <--> PG
            PG --> AUDIT
            PG --> OUT --> WORKER
            NODE --> PRIVATE
        end
    end
    subgraph FUTURE["Production topology — not selected"]
        DEPLOY_CHOICE["Production hosting not selected"]
        DUCE["DuceHost + Webuzo\ncapabilities to verify"]
        RAIL["Railway\nmanaged hosting / DB / bucket options"]
        EMAIL1["DuceHost mail / SMTP"]
        EMAIL2["Resend API / SMTP"]
        OBJECT["Approved private object storage"]
        REMOTE["GitHub remote / CI\nnot configured; not pushed"]
    end
    NODE -. "deployment decision deferred" .-> DEPLOY_CHOICE
    DEPLOY_CHOICE --> DUCE
    DEPLOY_CHOICE --> RAIL
    NODE -. "email provider undecided" .-> EMAIL1
    NODE -. "email provider undecided" .-> EMAIL2
    PRIVATE -. "production provider to be selected" .-> OBJECT
    NODE -. "repo authorization / remote pending" .-> REMOTE
```

**Verified connected scope is narrow:** server-side staff sign-in and account-owned draft-label operations, with access checks, durable audit/outbox linkage and local persistence. The connected admin surface is opt-in and excluded from the default demo build. The rest of the 60-screen experience continues to use the demo/service adapter path until each domain is migrated and verified.

**Recorded local evidence:** 2/2 backend integration tests, 1 connected Chrome/Playwright flow, 17/17 existing unit tests, zero TypeScript errors, production build successful, `npm audit` reported zero vulnerabilities. At that checkpoint there were two local commits, a clean working tree and no GitHub remote or push. These checks do not prove hosted deployment or live third-party integrations.

**Provider choices remain open:** DuceHost/Webuzo and Railway are alternatives. User confirms Node.js and PostgreSQL are available on DuceHost; exact Webuzo application manager/process model, env-variable injection, resource limits, worker support, backups and production database configuration remain to be verified. Email provider is also open between DuceHost mail and Resend. The local private filesystem adapter is not a production object-storage selection.
## 3. Target application modular architecture — planned domain boundaries

> The following diagram is the target modular-monolith/domain boundary. It must not be read as evidence that every domain service or API adapter is already connected.

```mermaid
flowchart TB
    subgraph CLIENTS["Experience applications"]
        PUB["Public website"]
        STO["Storefront"]
        CUS["Customer portal"]
        DIS["Distributor centre"]
        ADM["Administration console"]
    end
    subgraph EDGE["Application boundary"]
        API["Express REST API"]
        AUTHN["Authentication / session middleware"]
        AUTHZ["Authorisation and resource-scope checks"]
        VALID["Request validation"]
        API --> AUTHN --> AUTHZ --> VALID
    end
    subgraph MODULES["Modular monolith — domain modules"]
        ID["Identity & access"]
        CFG["Business configuration"]
        CAT["Catalogue & media"]
        PRICE["Pricing, tax & promotions"]
        INV["Inventory"]
        CART["Cart, quote & checkout"]
        ORD["Orders"]
        PAY["Payments, refunds & reconciliation"]
        FUL["Fulfilment, delivery & returns"]
        CUSTDOM["Customer accounts"]
        DISTDOM["Distributor lifecycle & eligibility"]
        REF["Referral attribution & disputes"]
        FIN["Cashback & finance"]
        SUP["Support tickets"]
        CMS["CMS & legal content"]
        NOT["Notifications"]
        INT["Integration administration"]
        REP["Reporting, audit & exceptions"]
    end
    subgraph INFRA["Shared infrastructure"]
        DB[("PostgreSQL 18")]
        ORM["Prisma 7 data access"]
        OUT["Transactional outbox / inbox"]
        WORK["Background worker"]
        OBJ["Object storage adapter"]
        LOG["Structured logs / correlation IDs"]
    end
    PUB --> API
    STO --> API
    CUS --> API
    DIS --> API
    ADM --> API
    VALID --> ID
    VALID --> CFG
    VALID --> CAT
    VALID --> PRICE
    VALID --> INV
    VALID --> CART
    VALID --> ORD
    VALID --> PAY
    VALID --> FUL
    VALID --> CUSTDOM
    VALID --> DISTDOM
    VALID --> REF
    VALID --> FIN
    VALID --> SUP
    VALID --> CMS
    VALID --> NOT
    VALID --> INT
    VALID --> REP
    ID --> ORM
    CFG --> ORM
    CAT --> ORM
    PRICE --> ORM
    INV --> ORM
    CART --> ORM
    ORD --> ORM
    PAY --> ORM
    FUL --> ORM
    CUSTDOM --> ORM
    DISTDOM --> ORM
    REF --> ORM
    FIN --> ORM
    SUP --> ORM
    CMS --> ORM
    NOT --> ORM
    INT --> ORM
    REP --> ORM
    ORM <--> DB
    CAT --> OBJ
    DISTDOM --> OBJ
    SUP --> OBJ
    PAY --> OUT
    ORD --> OUT
    INV --> OUT
    CFG --> OUT
    OUT --> WORK
    WORK --> NOT
    WORK --> INT
    WORK --> REP
    API --> LOG
    WORK --> LOG
```


### 3.1 Current implementation versus target modules

| Layer | Current evidence | Not yet implied |
|---|---|---|
| Five React experience shells | Screens/routes, layouts, reusable controls and role-aware demo navigation | Complete production-connected user journeys |
| Demo services | Typed contracts, demo auth, localStorage mock business service and illustrative seed data | Server-authoritative records, durable cross-user state or production security |
| Connected local API | Staff sign-in and account-owned draft labels; PostgreSQL/Prisma persistence; audit/outbox | Product, inventory, pricing, checkout, payment, distributor/KYC, cashback or support APIs |
| File handling | Private local filesystem adapter behind `PrivateStorage`; no public route exposure | Production object-storage provider, scanning pipeline or client KYC vault |
| External services | No live provider integrations verified | Payment, courier, CRM, SMTP/Resend and hosted object storage |

The target domain modules below describe the product architecture to deliver incrementally. They must not be shown as completed modules merely because they appear in a target diagram.

## 4. Identity, authentication and permission model

```mermaid
flowchart TD
    REQUEST["Incoming request"] --> SESSION["Validate session / credential"]
    SESSION --> VALID{"Valid and active?"}
    VALID -- No --> DENY["401 unauthenticated"]
    VALID -- Yes --> SUBJECT["Server derives authenticated subject"]
    SUBJECT --> CONTEXT{"Identity context"}
    CONTEXT --> CUSTOMER["Customer identity"]
    CONTEXT --> DISTRIBUTOR["Distributor identity"]
    CONTEXT --> STAFF["Staff identity"]
    CUSTOMER --> OWN["Ownership and customer resource scope"]
    DISTRIBUTOR --> ELIG["Account, KYC and action-specific eligibility"]
    STAFF --> GRANT["Staff role and permission grants"]
    OWN --> CHECK["Check requested action and target resource"]
    ELIG --> CHECK
    GRANT --> CHECK
    CHECK --> ALLOW{"Authorised?"}
    ALLOW -- No --> FORBID["403 forbidden + security audit"]
    ALLOW -- Yes --> DOMAIN["Execute domain command / scoped query"]
    DOMAIN --> AUDIT["Record consequential audit event"]
    DOMAIN --> RESULT["Return permitted result"]
    BROWSER["Browser-supplied actor / role / permission"] -. "never trusted" .-> CHECK
```

**Security invariant:** the backend derives identity from a verified session. Frontend guards are navigation aids only. Every command, query, worker action, export and file download enforces server-side authorisation.

## 5. Business configuration centre — lifecycle and readiness

```mermaid
flowchart TD
    START["Authorised user creates configuration draft"] --> EDIT["Edit / clone / validate"]
    EDIT --> COMPLETE{"Required fields and dependencies complete?"}
    COMPLETE -- No --> INCOMPLETE["Show missing fields and blockers"]
    INCOMPLETE --> EDIT
    COMPLETE -- Yes --> IMPACT["Preview impact and affected workflows"]
    IMPACT --> SUBMIT["Submit immutable revision for review"]
    SUBMIT --> REVIEW["Independent reviewer"]
    REVIEW --> DECISION{"Approved?"}
    DECISION -- No --> REJECT["Reject with reason"]
    REJECT --> EDIT
    DECISION -- Yes --> SCHEDULE{"Schedule for later?"}
    SCHEDULE -- Yes --> QUEUED["Scheduled revision"]
    SCHEDULE -- No --> ACTIVATE["Recheck dependencies and expected version"]
    QUEUED --> ACTIVATE
    ACTIVATE --> CHECK{"Activation prerequisites pass?"}
    CHECK -- No --> BLOCK["Keep existing active version; report blocker"]
    CHECK -- Yes --> ACTIVE["Activate new effective version"]
    ACTIVE --> MONITOR["Audit, monitor and retain version history"]
    MONITOR --> CHANGE{"Later change / rollback?"}
    CHANGE -- Yes --> START
    CHANGE -- No --> KEEP["Continue using effective version"]
    subgraph STATUS["Readiness dimensions — independent"]
        C["Completeness"]
        A["Approval status"]
        E["Activation status"]
        H["Integration health"]
    end
    MONITOR -. "report separately" .-> STATUS
```

### Configuration domains

```mermaid
flowchart LR
    CENTRE["Business Configuration Centre"]
    CENTRE --> A["A. Product / pricing"]
    CENTRE --> B["B. Distributor programme"]
    CENTRE --> C["C. Referral / cashback"]
    CENTRE --> D["D. Delivery / fulfilment"]
    CENTRE --> E["E. Tax"]
    CENTRE --> F["F. Payment"]
    CENTRE --> G["G. KYC"]
    CENTRE --> H["H. CRM / integrations"]
    CENTRE --> I["I. Support"]
    CENTRE --> J["J. Notifications"]
    CENTRE --> K["K. Content / legal"]
    CENTRE --> L["L. Roles / security"]
    CENTRE --> M["M. General business"]
```

Configuration changes must preserve historical transaction snapshots. A rollback is a new audited change, not deletion or silent rewriting of history.

## 6. Commerce — browse to paid order

```mermaid
sequenceDiagram
    autonumber
    actor Buyer
    participant UI as Storefront
    participant API as Application API
    participant Price as Pricing / Tax
    participant Stock as Inventory
    participant Order as Order service
    participant Pay as Payment adapter
    participant DB as PostgreSQL
    Buyer->>UI: Browse catalogue and add items
    UI->>API: Read published products
    API->>DB: Read published catalogue projection
    DB-->>API: Published products
    API-->>UI: Product data
    Buyer->>UI: Request checkout quote
    UI->>API: Cart lines / delivery destination
    API->>Price: Calculate authoritative quote
    Price->>Stock: Check availability / reservation policy
    Stock-->>Price: Availability
    Price-->>API: Versioned quote with totals and expiry
    API-->>UI: Quote
    Buyer->>UI: Confirm checkout
    UI->>API: Submit quote reference + idempotency key
    API->>Order: Validate quote and create order
    Order->>DB: Persist order and immutable snapshots
    Order->>Pay: Create payment attempt
    Pay-->>Order: Payment action / pending state
    Order-->>API: Order reference and next action
    API-->>UI: Confirmation / payment next step
    Pay->>API: Verified provider event (when provider is approved)
    API->>Pay: Verify signature, amount, currency and reference
    Pay->>DB: Record verified payment and reconciliation evidence
    API-->>UI: Updated payment state
```

Browser redirects and client-submitted payment outcomes are not settlement evidence. Payment provider selection and live credentials remain approval dependencies.

## 7. Order fulfilment, delivery and returns

```mermaid
stateDiagram-v2
    [*] --> OrderReceived
    OrderReceived --> AwaitingPayment: Payment not yet verified
    AwaitingPayment --> Paid: Verified payment
    AwaitingPayment --> PaymentException: Failed / ambiguous outcome
    PaymentException --> AwaitingPayment: Reconcile / retry safely
    Paid --> StockAllocated
    StockAllocated --> Picking
    Picking --> Packing
    Picking --> FulfilmentException: Shortage / mismatch
    Packing --> DispatchApproved
    Packing --> FulfilmentException: Damage / packing issue
    DispatchApproved --> HandedToCarrier
    HandedToCarrier --> InTransit
    InTransit --> Delivered
    InTransit --> DeliveryException
    DeliveryException --> InTransit: Resolved with evidence
    Delivered --> ReturnRequested
    ReturnRequested --> ReturnReviewed
    ReturnReviewed --> RefundOrExchange
    RefundOrExchange --> Resolved
    Delivered --> [*]
    Resolved --> [*]
```

Every handoff records an owner, timestamp, evidence and source event. Carrier updates are evidence to evaluate, not unchecked authority to mutate canonical order state.

## 8. Distributor lifecycle — application to operational eligibility

```mermaid
flowchart TD
    APPLY["Applicant submits distributor application"] --> REVIEW["Application review"]
    REVIEW --> CORRECT{"More information required?"}
    CORRECT -- Yes --> REQUEST["Request correction"] --> APPLY
    CORRECT -- No --> DECIDE{"Application approved?"}
    DECIDE -- No --> DECLINE["Declined with recorded reason"]
    DECIDE -- Yes --> PROVISION["Provision separate distributor account"]
    PROVISION --> INVITE["Issue secure activation invitation"]
    INVITE --> SETUP["Applicant sets own password / activates account"]
    SETUP --> ACCOUNT["Account active"]
    ACCOUNT --> KYC["KYC verification process"]
    KYC --> KYCRESULT{"KYC decision"}
    KYCRESULT -- Pending / correction --> RESTRICTED["Restricted capabilities"]
    KYCRESULT -- Rejected / expired --> RESTRICTED
    KYCRESULT -- Verified --> ELIGIBILITY["Evaluate commercial eligibility"]
    ELIGIBILITY --> ELIGIBLE{"Eligible for requested action?"}
    ELIGIBLE -- No --> RESTRICTED
    ELIGIBLE -- Yes --> ACTIVE["Permitted distributor operations"]
    ACTIVE --> REVIEWAGAIN["Reverification / policy review / restriction"]
    REVIEWAGAIN --> KYC
```

Application approval, account provisioning, account activation, KYC verification and commercial eligibility are separate states. Each sensitive action rechecks current eligibility.

## 9. Customer account and portal lifecycle

```mermaid
flowchart LR
    REGISTER["Register / approved guest path"] --> VERIFY["Verify contact where required"]
    VERIFY --> SIGNIN["Authenticate"]
    SIGNIN --> PROFILE["Profile, addresses and preferences"]
    PROFILE --> SHOP["Browse / quote / order"]
    SHOP --> ORDERS["Owned order history and details"]
    ORDERS --> SUPPORT["Customer support tickets"]
    PROFILE --> PRIVACY["Privacy / data-rights request"]
    SIGNIN --> RECOVERY["Password recovery / session management"]
    RECOVERY --> SIGNIN
    ADMIN["Authorised customer administration"] --> RESTRICT["Restriction / recovery / account decision"]
    RESTRICT --> AUDIT["Audited outcome"]
```

Guest checkout and account-linking rules remain an open business decision. Customer account administration is separate from staff/Super Admin access administration.

## 10. Referral, cashback and finance

```mermaid
flowchart TD
    EVENT["Qualifying source event"] --> ATTR["Referral attribution validation"]
    ATTR --> POLICY["Apply pinned policy version"]
    POLICY --> EARN["Create provisional earning / ledger entry"]
    EARN --> HOLD{"Eligibility, return and dispute checks satisfied?"}
    HOLD -- No --> HELD["Hold / investigate / dispute"]
    HOLD -- Yes --> APPROVE["Authorised finance approval"]
    APPROVE --> PAYABLE["Payable balance"]
    PAYABLE --> PAYOUT["Payout instruction"]
    PAYOUT --> RECON["Reconcile payout outcome"]
    RECON --> SETTLED["Settled with evidence"]
    EVENT -. "refund / cancellation / correction" .-> REVERSAL["Linked reversal or adjustment"]
    REVERSAL --> LEDGER["Preserve original entry and compensating entry"]
    HELD --> REVIEW["Resolve dispute"]
    REVIEW --> POLICY
```

Financial entries are append-only or corrected through linked compensating entries. Deduplicate qualifying events and payouts. Exact cashback rates, eligibility rules and payout methods require approved business policy.

## 11. Support ticket lifecycle

```mermaid
stateDiagram-v2
    [*] --> Submitted
    Submitted --> Queued
    Queued --> Assigned
    Assigned --> InProgress
    InProgress --> WaitingForCustomer
    WaitingForCustomer --> InProgress
    InProgress --> Escalated
    Escalated --> InProgress
    InProgress --> Resolved
    Resolved --> Reopened
    Reopened --> Queued
    Resolved --> [*]
```

```mermaid
flowchart TB
    REQUESTER["Customer / distributor"] --> INTAKE["Ticket intake with category and reference"]
    INTAKE --> TICKET[("Durable ticket record")]
    TICKET --> QUEUE["Support queue"]
    QUEUE --> ASSIGN["Assignment, priority and escalation"]
    ASSIGN --> AGENT["Agent workspace"]
    AGENT --> PUBLICNOTE["Public reply"]
    AGENT --> INTERNAL["Internal note"]
    AGENT --> ATTACH["Private attachment"]
    PUBLICNOTE --> REQUESTER
    INTERNAL --> AUDIT["Restricted audit trail"]
    ATTACH --> PRIVATE["Private object storage"]
    AGENT --> RESOLVE["Resolution / reopen"]
    TICKET --> CRM["Optional CRM sync through outbox"]
```

Internal notes and private attachments must never be exposed to requesters. CRM availability must not prevent durable ticket intake.

## 12. Product, media, inventory and publication lifecycle

```mermaid
flowchart TD
    PRODUCT["Create product / variant / SKU"] --> CONTENT["Descriptions, ingredients, benefits, usage and claims"]
    CONTENT --> MEDIA["Upload and manage gallery assets"]
    MEDIA --> COMPLIANCE["Validate rights, safety and required product information"]
    COMPLIANCE --> REVIEW["Review / approval"]
    REVIEW --> PUBLISH{"Approved for publication?"}
    PUBLISH -- No --> EDIT["Return for correction"] --> CONTENT
    PUBLISH -- Yes --> VERSION["Create immutable publication revision"]
    VERSION --> LIVE["Publish catalogue projection"]
    LIVE --> STOCK["Inventory receipts / adjustments / reservations"]
    STOCK --> SHOP["Storefront availability"]
    LIVE --> HISTORY["Version history / archive"]
```

Product content, commercial pricing and stock are separate domains. Publication pins the approved content/media revision; inventory movements do not rewrite product content.

## 13. Integrations, notifications and background processing

```mermaid
flowchart TB
    DOMAIN["Authoritative domain transaction"] --> DB[("PostgreSQL transaction")]
    DB --> OUTBOX[("Outbox event committed with domain change")]
    OUTBOX --> WORKER["Background worker"]
    WORKER --> ROUTER{"Event destination"}
    ROUTER --> PAY["Payment provider adapter"]
    ROUTER --> COURIER["Courier / delivery adapter"]
    ROUTER --> CRM["CRM adapter"]
    ROUTER --> MSG["Email / SMS / messaging adapter"]
    ROUTER --> REPORT["Reporting projection"]
    PAY --> INBOX["Verified callback / inbox deduplication"]
    COURIER --> INBOX
    CRM --> INBOX
    MSG --> DELIVERY["Delivery receipt / retry state"]
    INBOX --> DOMAINHANDLER["Validate, deduplicate and invoke domain handler"]
    DOMAINHANDLER --> DB
    WORKER --> DEAD["Failed / dead-letter / operator review"]
```

Provider settings, credentials, environment, mapping, connection health and enablement are separate concerns. A configured form is not proof of a live connection. Secrets stay in backend secret storage.

## 14. Data ownership and persistence map

```mermaid
flowchart TB
    subgraph DB["PostgreSQL — authoritative records"]
        ID["Identity / sessions / grants"]
        C["Customer profiles / consent"]
        D["Distributor applications / accounts / eligibility"]
        K["KYC case metadata / decisions"]
        P["Products / variants / publication revisions"]
        PR["Offers / pricing / tax policy versions"]
        I["Inventory movements / reservations"]
        O["Orders / immutable line and total snapshots"]
        PM["Payment attempts / verified events / refunds"]
        F["Fulfilment / shipment / return records"]
        R["Referrals / disputes / cashback ledger"]
        S["Support tickets / messages / assignments"]
        CMS["CMS revisions / publication"]
        CFG["Configuration revisions / approvals"]
        A["Audit / exceptions / outbox / inbox"]
        REP["Reporting definitions / export jobs"]
    end
    subgraph OBJECTS["Object storage — not database blobs for private files"]
        PUBLICMEDIA["Approved public product and CMS media"]
        PRIVATEKYC["Private KYC evidence"]
        PRIVATEATT["Private support attachments"]
        EXPORTS["Time-limited report/export artifacts"]
    end
    P --> PUBLICMEDIA
    CMS --> PUBLICMEDIA
    K --> PRIVATEKYC
    S --> PRIVATEATT
    REP --> EXPORTS
```

The database stores metadata and controlled references for files. Private KYC and support documents require scoped access, short-lived delivery links, retention controls and audit.

## 15. Administration console information architecture

```mermaid
flowchart TB
    ADMIN["Business administration console"]
    ADMIN --> CONFIG["Business Configuration & Readiness"]
    ADMIN --> COMMERCE["Commerce"]
    ADMIN --> ORDERS["Order Operations"]
    ADMIN --> PEOPLE["People & Access"]
    ADMIN --> DISTOPS["Distributor Operations"]
    ADMIN --> FINANCE["Finance"]
    ADMIN --> SUPPORT["Customer Support"]
    ADMIN --> CONTENT["Content & Marketing"]
    ADMIN --> GOV["Governance"]
    CONFIG --> READY["Completeness / approval / activation / health"]
    COMMERCE --> CATALOGUE["Catalogue / media / pricing / stock"]
    ORDERS --> FULFIL["Pick / pack / dispatch / delivery / returns"]
    PEOPLE --> STAFF["Staff roles / grants / sessions"]
    PEOPLE --> CUSTOMER["Customer account administration"]
    DISTOPS --> ONBOARD["Applications / provisioning / KYC / eligibility"]
    FINANCE --> PAYMENTS["Payments / reconciliation / refunds"]
    FINANCE --> CASHBACK["Referral / cashback / payouts"]
    SUPPORT --> TICKETS["Queues / assignment / SLA / escalation"]
    CONTENT --> CMS["CMS / legal content / notifications"]
    GOV --> AUDIT["Audit / exceptions / approvals / exports"]
```

The Business Configuration Centre owns shared configuration lifecycle and readiness; operational modules own their domain records and actions.

## 16. End-to-end experience map

```mermaid
flowchart LR
    subgraph PUBLIC["Public and discovery"]
        P1["Discover brand / content"]
        P2["Browse catalogue"]
        P3["Distributor information"]
    end
    subgraph COMMERCE["Commerce"]
        C1["Product detail"]
        C2["Cart and quote"]
        C3["Checkout and payment"]
        C4["Order tracking"]
    end
    subgraph CUSTOMER["Customer experience"]
        U1["Account and profile"]
        U2["Orders"]
        U3["Support / returns"]
    end
    subgraph DISTRIBUTOR["Distributor experience"]
        D1["Apply"]
        D2["Activate account"]
        D3["KYC / eligibility"]
        D4["Workspace / referrals / earnings"]
    end
    subgraph ADMIN["Operations"]
        A1["Review and configure"]
        A2["Manage catalogue / stock"]
        A3["Process orders"]
        A4["Support / finance / governance"]
    end
    P1 --> P2 --> C1 --> C2 --> C3 --> C4
    C3 --> U1
    C4 --> U2 --> U3
    P3 --> D1 --> D2 --> D3 --> D4
    A1 --> P1
    A2 --> P2
    C3 --> A3 --> C4
    U3 --> A4
    D1 --> A4
    D4 --> A4
```

## 17. Scope boundary — canonical screens and ownership of experience completeness

The Master PRD v4.2 lists **60 planning screen types**: 14 public website, 7 e-commerce, 7 customer account, 15 distributor and 17 business administration. Seven are conditional `X`; 53 are non-conditional planning screens. `E` and `B` classifications do not prove a feature is included in a signed SOW; contractual source reconciliation remains necessary.

```mermaid
flowchart TB
    INVENTORY["PRD v4.2: 60 planning screen IDs"]
    INVENTORY --> BASE["53 non-conditional planning screens (E/B)"]
    INVENTORY --> OPTIONAL["7 optional X screens — excluded unless approved"]
    OPTIONAL --> X1["SC-031 Wholesale Shop"]
    OPTIONAL --> X2["SC-032 Wholesale Product"]
    OPTIONAL --> X3["SC-033 Bulk Cart"]
    OPTIONAL --> X4["SC-041 Resources"]
    OPTIONAL --> X5["SC-050 Wholesale Rules"]
    OPTIONAL --> X6["SC-051 Bulk Orders"]
    OPTIONAL --> X7["SC-057 Distributor Activity Reports"]
```

**Take ownership of completeness within the approved journey:** every relevant screen must have its user story, entry/exit, action, validation, loading/empty/success/error/denied/recovery states, permission rules and test evidence. Prefer complete interactions within existing canonical screens and reusable patterns. If a gap requires a genuinely new screen, module, policy or integration beyond the confirmed baseline, document it as a proposed scope change and obtain the required approval before promoting it to committed scope.

**PRD public navigation baseline:** `Home | Shop | Haircare Needs | Distributors | About | Learn | Contact`; header utilities are Search, Account and Cart. Haircare Needs may reuse filtered Shop/category patterns rather than become a distinct bespoke page. Review the Google AI Studio prototype and VS Code navigation against this proposed information hierarchy and record the correction evidence.
## 18. Implementation sequence and release gates

```mermaid
flowchart TD
    FOUNDATION["0–1. Local foundation — VERIFIED\nExpress / PostgreSQL / Prisma / Better Auth / tests"]
    RECON["Product reconciliation review gate\nPRD + 60 stories + prototype + actual UI"]
    IDENTITY["2. Identity and permissions"]
    CONFIG["3. Configuration and governance slice\napproved scope and acceptance criteria"]
    CATALOG["4. Catalogue, media, offers, tax and inventory"]
    CHECKOUT["5. Quote, checkout, payment and orders"]
    OPS["6. Fulfilment, delivery, returns and refunds"]
    ACCOUNTS["7–8. Customer and distributor lifecycles"]
    FINANCE["9. Referral, cashback and Finance"]
    SUPPORT["10. Support operations"]
    INT["11. CMS, notifications and integrations"]
    RELEASE["12. Reporting, independent QA, UAT and release readiness"]
    FOUNDATION --> IDENTITY --> CONFIG --> CATALOG --> CHECKOUT --> OPS --> RELEASE
    RECON -. "review and acceptance evidence, not a workstream" .-> CONFIG
    CONFIG --> ACCOUNTS --> FINANCE --> RELEASE
    CONFIG --> SUPPORT --> RELEASE
    CONFIG --> INT --> RELEASE
```

The local verification applies to the **limited connected slice**. The blueprint retains WS2 as Identity and Permissions; reconciliation is a separate product review and acceptance gate, not implementation authorisation. Each workstream requires written scope authority where needed, decision owners, backend contract, failure/recovery paths, test evidence and rollback boundary. A local test pass does not equal client UAT or production acceptance.
## 19. Architecture invariants — never violate

1. The backend is authoritative for identity, permissions, prices, tax, inventory, orders, payment state, distributor eligibility, cashback and approval decisions.
2. Never trust browser-supplied actor identities, roles, payment outcomes or whole-business-state snapshots.
3. Every sensitive operation enforces server-side object/account scope.
4. Financial and inventory effects must be transactional, idempotent and reconcilable.
5. Historical transactions retain their original pricing and policy snapshots.
6. Configuration completeness, approval, activation and integration health are independent states.
7. Rollback creates a new audited revision; it does not erase history.
8. Distributor application approval, account provisioning, activation, KYC and commercial eligibility remain separate.
9. Customer account administration is separate from staff/Super Admin administration.
10. Private KYC and support files never become public media.
11. Demo adapters and seed identities must not be mistaken for production capabilities.
12. Optional X screens remain outside baseline scope unless formally approved.
13. Provider credentials and secrets never enter source control or browser storage.
14. A successful route response or rendered screen is not proof of workflow completion.

## 20. Open decisions and explicit non-goals

The architecture does **not** select or invent:
- Payment, courier, CRM, email, SMS or messaging vendors.
- Production hosting provider or cloud topology.
- Official product facts, prices, tax rates, delivery tariffs or cashback percentages.
- Distributor qualifications, KYC rules, legal wording or support service levels.
- Final data-retention periods or regulatory interpretations.
- Guest checkout and account-linking policy.

These remain subject to the project’s open-decision and approval process. Provider-independent interfaces and unconfigured administration screens can be built before final values and credentials are supplied.


### 20.1 Current decisions still open (25 Nov 2026)

- **Hosting:** DuceHost + Webuzo versus Railway; no production deployment selected or verified.
- **Email:** DuceHost mail/SMTP versus Resend API/SMTP; no production delivery provider selected.
- **Storage:** private local filesystem adapter exists; production object-storage provider and KYC document vault remain unselected.
- **Git/CI:** no remote, push or hosted CI run was recorded at local verification.
- **External services:** DuceCRM entitlement/API details, payment provider, courier provider and notification provider remain unverified/unselected.
- **Business decisions:** OD-01–OD-19 remain governed by `OPEN_DECISIONS.md`; illustrative product data, prices, tax, shipping, cashback, legal copy, KYC and support rules are not approved production values.
- **Contract/scope:** PRD v4.2 is an internal Stage 2 working baseline. Signed SOW and screen-level contractual inclusion must be verified; the 53 non-conditional screens are planning scope, not automatic proof of contracted quantity.
