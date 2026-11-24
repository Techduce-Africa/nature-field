# ADR-003: Exception-First Triage Dashboards and Inline SVG Charts

- **ID:** ADR-003
- **Date:** 2026-11-23
- **Status:** Accepted (Pending Stage 2 Implementation)

## Context
Phase 1 Dashboard UX Audit found that `AdminDashboardPage` (`SC-044`), `DistributorOverviewPage` (`SC-030`), and `CustomerOverviewPage` (`SC-023`) rely on flat summary counts and raw sliced lists (`orders.slice(0, 4)`). Urgent operational exceptions (unverified CRM tickets, KYC corrections, pending payment verifications, suspended distributor accounts) lack priority visibility, there are zero visual trend charts, and admin/distributor tables overflow horizontally on 390px viewports.

## Decision
Adopt an **Exception-First Triage Hierarchy + Inline SVG Charts** design across portal dashboards:
1. **Business Admin (`SC-044`):** Surface an actionable Exception Triage Queue at the top (Pending Payment Orders, Pending/Correction KYC Reviews, Unverified CRM Tickets, Pending Distributor Applications) with direct 1-click links to the resolving screen, paired with KPI cards (`tabular-nums`), lightweight accessible inline SVG trend charts (7-day order channel split & cashback liability state breakdown), and a live audit activity snippet.
2. **Distributor Centre (`SC-030`):** Dynamically bind all metrics, orders, referrals, and cashback to the active distributor persona (`Active`, `Pending KYC`, `Suspended`), surface state-specific action checklists when onboarding/KYC requires attention, and render an inline SVG order & cashback activity chart.
3. **Customer Portal (`SC-023`):** Elevate active order delivery progress, 1-click reorder actions, and customer-submitted support enquiries alongside recent orders and saved default address.
4. **Responsive Tables & Zero-Pill Hygiene:** Pair high-density desktop tables with structured mobile cards below `md`, and use unboxed typographic metadata rather than static pill clusters.

## Alternatives
- **Install heavy third-party charting libraries:** Rejected to avoid bundle bloat and brittle responsive SVG wrappers when two bespoke accessible SVG charts satisfy current needs cleanly.
- **Keep flat 4-card overview grid:** Rejected because urgent operational blockers remain buried behind navigation menus.

## Consequences
- **Benefits:** Improves immediate decision-making clarity for operations, finance, KYC, and distributor users while maintaining strict bundle discipline and mobile usability.
- **Costs / Migration:** Requires clean pure helper calculations tested via unit tests so SVG chart data matches tabular ledger totals deterministically.

## Affected Modules and Screens
- Shared chart & responsive table primitives (`src/components/`)
- `SC-023`, `SC-030`, `SC-044`, `SC-045`–`SC-049`, `SC-053`–`SC-056`, `SC-060`
