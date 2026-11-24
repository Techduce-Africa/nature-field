# ADR-004: Optional Scope (X) Segregation and Illustrative [TBC] Boundaries

- **ID:** ADR-004
- **Date:** 2026-11-23
- **Status:** Accepted (Active in Baseline)

## Context
Nature Field PRD v4.2 lists 60 screens (`SC-001`–`SC-060`), of which 7 (`SC-031`, `SC-032`, `SC-033`, `SC-041`, `SC-050`, `SC-051`, `SC-057`) are classified Optional Extensions (`X`), and multiple commercial rules (pricing, shipping, tax, commission percentages, KYC document standards, DuceCRM tier, legal copy) remain pending client sign-off (`OPEN_DECISIONS.md`).

## Decision
1. Isolate all 7 Optional (`X`) screens under `/extensions/*`, exclude them from baseline Distributor and Admin portal sidebars, and mark every `X` screen with explicit non-baseline governance notices.
2. Label all NGN pricing, shipping fees (`₦2,500` courier / `₦0` pickup), product descriptions/INCI notes, and policy drafts explicitly as illustrative `[TBC]` placeholders.
3. Enforce a 4-state cashback ledger (`Estimated`, `Pending`, `Approved`, `Reversed`) under `v0.1-DRAFT (TBC)` with zero invented percentage calculators or self-service withdrawal buttons.
4. Restrict KYC records in browser memory and storage to masked filename references (`nin_slip_****.pdf`) and metadata states only.

## Alternatives
- **Merge wholesale B2B (`SC-031`–`033`) into baseline shop/distributor flows or invent placeholder commission rates:** Rejected per `PROJECT_GOVERNANCE.md` §4 (strictly prohibits hardcoding unapproved commercial rules or promoting unapproved `X` scope).

## Consequences
- **Benefits:** Protects contractual scope boundaries and eliminates stakeholder confusion between approved baseline functionality and unapproved commercial proposals.
- **Costs / Migration:** Any future promotion of `X` screens or finalized commercial rules requires updating `OPEN_DECISIONS.md` and issuing a superseding ADR or rule update.

## Affected Modules and Screens
- `src/features/extensions/`, `src/data/screenRegistry.ts`, `OPEN_DECISIONS.md`, `SC-005`, `SC-011`–`SC-014`, `SC-017`, `SC-019`–`SC-020`, `SC-031`–`SC-033`, `SC-038`–`SC-041`, `SC-050`–`SC-051`, `SC-053`–`SC-057`.
