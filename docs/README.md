# Nature Field documentation

## Requirements and ownership

The Nature Field team owns product analysis, experience definition, system architecture and engineering direction. The six expanded deliverables listed below are the primary working reference for the product definition and implementation planning. The Master PRD and Master Tracker establish baseline traceability, not a ceiling on the product. The expanded deliverables define the journeys, states, permissions, handoffs, operational dependencies and recovery behavior needed to make the product work. A missing screen ID does not make a requirement optional, and an additional state or workflow does not automatically require a new screen. Use the operational records for verified implementation evidence and approval status.

| Classification | How to trace and govern it |
|---|---|
| Original baseline requirements | Trace to Master PRD screen/requirement and Master Tracker story where applicable. The original inventory remains 53 baseline (`29 E`, `24 B`) and seven optional `X`; planning classifications do not establish signed contractual inclusion. |
| Requirements needed to complete a journey | Trace to the intended outcome, applicable original story/screens, expanded specification, journey and acceptance criteria. Track new states, handoffs and system behavior independently of the 60-screen count. |
| Internal UX and technical improvements | Trace to the affected experience, rationale, implementation plan and verification; do not describe these as new commercial commitments. |
| Optional enhancements | Keep separate from baseline; original `X` screens and other optional enhancements are not promoted by appearing in analysis or architecture. |
| Commercial or management approval required | Record the decision owner, dependency and approval evidence before committing or activating affected scope. A journey requirement can be necessary and still depend on an unresolved policy, provider or approval. |

Preserve the chain: **source requirement/story → expanded requirement and journey → gap/workstream → implementation and test evidence → approval where applicable**. Reconciliation is a separate product review and acceptance gate, not a replacement for WS2 (Identity and Permissions).

## Foundational source materials

The [Master Product Requirements (PRD) and 60 Screen Inventory, v4.2](<baseline/NATURE FIELD _ Master Product Requirements (PRD) and 60 Screen Inventory _ v4.2 _ Stage 2 Internal Review.docx>) is an unchanged baseline reference. The original **PM Stage, Client Strategy, Signoff and Evidence Tracker, Working Draft** (`.xlsx`, worksheet `03 PRD STORIES`) was consulted during reconciliation. The [integrated story CSV](reconciliation/Nature_Field_60_Screen_Story_Reconciliation.csv) records the resulting screen/story trace, including the resolved `SC-044` and `SC-059` classifications. Implementation planning does not depend on obtaining another copy of the tracker.

The [Claude prototype](../public/assets/aistudio/Nature_Field_Complete_Product_UI__1__a3431905.html), [prototype audit](../public/assets/aistudio/Nature_Field_Claude_Prototype_Audit_v1_c4a3b12f.md) and [UX/UI design brief](../public/assets/aistudio/Nature_Field_Master_Product_UX_UI_Design_Brief_v1.0_c93d2310.md) remain in the original input pack as product-analysis references, not proof of implementation.

## Expanded product definition and reconciliation

- [Expanded Product Experience Specification](../NATURE_FIELD_EXPANDED_PRODUCT_EXPERIENCE_SPECIFICATION.md) — product requirements, states and module boundaries.
- [End-to-End Journeys](../NATURE_FIELD_END_TO_END_JOURNEYS.md) — cross-screen behavior, handoffs and exceptions.
- [Functional Gap Register](../NATURE_FIELD_FUNCTIONAL_GAP_REGISTER.md) — capability evidence, dependencies and acceptance criteria.
- [Stage B Implementation Blueprint](../NATURE_FIELD_STAGE_B_IMPLEMENTATION_BLUEPRINT.md) — workstream IDs, sequencing and release gates.
- [Product System and Experience Architecture](architecture/NATURE_FIELD_SYSTEM_AND_EXPERIENCE_ARCHITECTURE.md) — broader product system map; target diagrams do not certify implementation.
- [Product Implementation Reconciliation](reconciliation/Nature_Field_Product_Implementation_Reconciliation.md) and [60-Screen Story Reconciliation CSV](reconciliation/Nature_Field_60_Screen_Story_Reconciliation.csv) — review findings, story trace and source corrections. [Incoming source copies](incoming/) remain unchanged.
- [Presentation Run Sheet](presentations/Nature_Field_Presentation_Run_Sheet.md) — dated presentation aid, not an acceptance record.

## Technical and operational records

- [Technical Architecture](../ARCHITECTURE.md) and [ADRs](../architecture/decisions/) — implemented technical boundaries and architectural decisions.
- [Project Governance](../PROJECT_GOVERNANCE.md), [Project State](../PROJECT_STATE.md) and [Open Decisions](../OPEN_DECISIONS.md) — working rules, delivery status and approvals.
- [Screen Coverage](../SCREEN_COVERAGE.md), [QA Report](../QA_REPORT.md) and [Changelog](../CHANGELOG.md) — canonical implementation mapping, recorded evidence and history.
