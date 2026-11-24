# Nature Field — Claude Prototype Audit & Remediation Plan

**Review date:** 23 November 2026  
**Artifact reviewed:** `Nature_Field_Complete_Product_UI (1).html` and `Nature_Field_Deliverable.zip`  
**Review type:** Static source inspection plus visual review of the supplied Figma screenshot. This is not a production security review or a complete browser/device QA sign-off.

## Executive assessment

Claude has produced a substantial, self-contained prototype foundation. It is not yet ready to be treated as the approved master UX/UI, and its screen inventory is not faithfully aligned to the agreed PRD screen IDs. The most important problem is not simply missing imagery: a number of screens are assigned to the wrong IDs, so the prototype can appear to cover all 60 IDs while actually representing several different functions from the approved inventory.

**Recommendation:** retain the useful visual foundation and the six Figma compositions as a design reference, but do not approve the current HTML as the master product prototype. Correct the screen-to-PRD mapping first, then refine imagery, flows, responsive behaviour and interaction coverage.

## What was verified

| Check | Finding |
|---|---|
| HTML size | 974,613 characters of readable HTML source (file metadata: 974,806 bytes) |
| Screen containers | 60 `.screen-content` containers |
| Screen IDs | SC-001 through SC-060 are present |
| Embedded images | 26 `<img>` elements; all 26 use embedded `data:` image sources |
| CSS / JS | One embedded `<style>` block and one embedded `<script>` block |
| External CSS/JS | No external stylesheet or script file references found |
| External URLs | Only SVG namespace and two referral sample URL strings found in source scan |
| Controls | 248 buttons, 420 anchors, 6 forms; 501 elements have inline `onclick` handlers |
| Duplicate HTML IDs | None found in the 88 elements with an `id` attribute |
| Responsive CSS | Media queries include 768px, 480px, 1024px and desktop rules |
| Accessibility support | Reduced-motion rule exists; full keyboard/contrast/touch-target audit not performed |

The supplied Figma screenshot shows six key compositions: two homepage directions, Shop, Product Detail, Cart and Checkout. The screenshot is a useful visual reference but does not demonstrate completion of all required screens or responsive states.

## Critical issue 1 — PRD screen IDs have been remapped incorrectly

All 60 identifiers exist, but multiple IDs refer to the wrong function compared with the agreed 60-screen inventory. This is a release-blocking documentation and navigation defect because stakeholders may approve the wrong scope by relying on the IDs.

| PRD ID | Required meaning | Current HTML meaning / issue |
|---|---|---|
| SC-029 | Distributor Application Status | Distributor landing page |
| SC-030 | Distributor Overview | Distributor application wizard |
| SC-031 (X) | Wholesale Shop | Tiered Pricing |
| SC-032 (X) | Wholesale Product | Downline Network |
| SC-033 (X) | Bulk Cart | Performance Analytics |
| SC-034 | Distributor Orders | Distributor Dashboard |
| SC-035 | Distributor Order Detail | Wholesale Orders list |
| SC-036 | Referrals | Referral Programme |
| SC-037 | Referral Detail | Cashback Wallet |
| SC-038 | Cashback | KYC Verification |
| SC-039 | Cashback History | Marketing Resources |
| SC-040 | Verification / KYC | Distributor Profile |
| SC-041 (X) | Resources | Social Sharing Tools |
| SC-042 | Distributor Profile | Support |
| SC-043 | Support | Notifications |
| SC-050 (X) | Wholesale Rules | Tier Configuration |
| SC-051 (X) | Bulk Orders | Downline Network Admin |
| SC-052 | Referral Hierarchy | Wholesale administration |
| SC-053 | Cashback Ledger | Referral administration |
| SC-054 | Cashback Approvals | Cashback Administration (broadly related; validate exact approval workflow) |
| SC-057 (X) | Distributor Activity Reports | CRM Integration Settings |

**Required correction:** restore the exact PRD ID-to-screen mapping. Do not solve this by changing the PRD. Move existing useful layouts/content into the correct IDs where appropriate, then rebuild the missing required screens. Ensure the screen selector labels, HTML comments, screen IDs, page titles, navigation links and coverage register all agree.

## Critical issue 2 — imagery is not yet adequate for a complete brand experience

The HTML contains 26 embedded images, but multiple visible areas still contain explicit placeholders such as `[HERO IMAGE PLACEHOLDER]`, `[CATEGORY IMAGE]`, `[ARTICLE HERO IMAGE]`, `[PRODUCT IMAGE]`, or `REPLACE BEFORE PRODUCTION`. The repeated image alt text and repeated embedded data also suggest limited image variety in parts of the prototype.

Prioritise imagery for:
1. Homepage hero and the selected homepage direction.
2. Category tiles and product cards.
3. Product detail gallery, usage/context imagery and related products.
4. Brand/about story and values sections.
5. Haircare education/blog listing and article hero/body.
6. Distributor opportunity and programme storytelling.
7. Marketing resources where an asset preview is useful.
8. Empty states only where a small illustration genuinely improves comprehension.

Do **not** add decorative photos to admin tables, financial ledgers, KYC queues, user permissions, audit logs or dense management screens merely to increase image count. These should remain clean, data-led interfaces.

Use Nigerian/West African Black adults with natural, realistic skin tones and authentic hair textures for lifestyle imagery. Avoid orange/golden grading, artificial skin lightening, excessive retouching and generic stock styling. All generated people are fictional. Do not present them as actual customers, employees or distributors.

All generated product packs, labels, logos, formulations, ingredients and claims remain concepts. Use authentic approved product packshots as soon as available. Never invent a product SKU, ingredient list, price, benefit, testimonial, rating or product outcome.

## Critical issue 3 — prototype interactions are mostly demonstration-level

The source contains many clickable controls, but the principal JavaScript functions found are area/screen switching and toast notifications. No dedicated `addToCart`, `updateCart`, `filterProducts`, `sortProducts`, `searchProducts`, checkout or referral-copy functions were found by the static scan. Several forms explicitly display messages such as “prototype action” and return without performing the underlying workflow.

This is acceptable only if clearly labelled as a navigation/visual prototype. It must not be described as a functional ecommerce or distributor system. The following interactions should be made coherent in the prototype where safe and supported by confirmed rules:
- Product card to product detail; gallery selection; variant selection only where actual variants exist.
- Search, sort and category filtering using clearly illustrative product data.
- Add/remove/update cart quantities and recalculated illustrative totals.
- Checkout validation and step progression using sample-only data; no real payment processing.
- Customer account navigation, order detail and profile form feedback.
- Distributor application step navigation and validation using sample-only data.
- Referral link copy using a clearly labelled sample URL; no invented reward terms.
- Admin navigation and safe mock review states; no real customer/KYC data.

Every control should either work in the prototype, be visibly disabled with a reason, or be removed. No dead buttons that look operational.

## Critical issue 4 — placeholders and unsupported claims need systematic control

The source scan found at least:
- 152 occurrences of `[TBC]`
- 98 occurrences of `[SAMPLE]`
- 51 occurrences of `CLIENT CONFIRMATION REQUIRED`
- 45 occurrences of `ILLUSTRATIVE`
- 19 occurrences of `REPLACE BEFORE PRODUCTION`

These markers are useful safeguards, but they are unevenly distributed and can make customer-facing pages look unfinished. Separate internal review annotations from the actual page presentation. For design review, use neutral labelled placeholder content and a separate issue register. Do not turn unconfirmed information into polished-looking factual copy.

Do not invent shipping fees/timelines, returns terms, tax/VAT rates, payment provider behaviour, product prices, cashback rates, withdrawal entitlements, distributor tiers, referral rewards, eligibility/KYC rules, CRM capabilities, testimonials or legal policies.

## Critical issue 5 — design-system export is incomplete

The ZIP contains:
- `tokens.json` (8,307 bytes)
- `Design_System_README.md` (4,681 bytes)
- `design-system.json` (919 bytes)
- the HTML prototype (974,806 bytes)

The `design-system.json` has empty `libraries`, empty `sections`, and an empty `blobs` object. Its only asset group is Logo. This does not substantiate a claim that a complete component library or design-system asset library has been exported. The README describes components and tokens, but the machine-readable design-system export is essentially a shell. Inspect `tokens.json` and populate/validate the component and asset exports before claiming the design system is complete.

The colour palette is explicitly provisional and must remain so until confirmed against approved brand guidelines/high-resolution logo. Do not treat the current HEX values as official.

## Visual direction — Figma snapshot

The screenshot supplied from Figma shows a stronger, more considered ecommerce visual direction than the HTML placeholder sections: two homepage variants, product cards, category presentation, product detail, cart and checkout. The photography/product presentation is a good direction to carry forward, subject to authentic approved product assets and brand approval.

Use one homepage direction as the lead concept after comparing the two on brand fit, clarity, responsive behaviour and conversion flow. Do not combine both indiscriminately. The screenshot alone does not prove mobile/tablet layouts, interactive prototypes, or the remaining screen families are complete.

## Remediation sequence — do this in order

### P0 — correct product structure before visual polishing
- Reconcile all SC-001–SC-060 IDs against the approved PRD inventory.
- Preserve all seven X screens as clearly optional extensions and outside baseline journeys.
- Rebuild missing baseline screen types, especially distributor order detail, referral detail, cashback history, KYC, distributor profile/support and referral hierarchy/cashback ledger/admin approval screens.
- Ensure navigation and coverage report point to the correct IDs.

### P1 — resolve the visual and imagery gaps
- Adopt one lead homepage direction.
- Replace all visible placeholder image blocks with context-appropriate concept imagery or clearly styled neutral placeholders.
- Add distinct imagery for relevant editorial, brand-story, product and distributor sections.
- Use real product packshots only when supplied and approved.
- Keep administrative/data-heavy screens clean and information-led.

### P2 — complete interaction and responsive behaviour
- Define expected prototype behaviour for every visible control.
- Implement local, illustrative state only; no real payment, KYC upload, CRM integration or financial calculation.
- Check layouts at 320–360, 375–430, 768–1024, 1280–1440 and 1600+ widths.
- Check overflow, menus, tables, forms, focus, keyboard navigation and touch targets.

### P3 — design-system and package integrity
- Populate the component library/export rather than leaving empty sections.
- Verify tokens.json values and link them to the actual CSS variables.
- Include source files, asset manifest, screen-to-PRD mapping, known limitations and test evidence in the ZIP.
- Keep the offline HTML self-contained and test it from `file://` with network disabled.

## Acceptance gates

The next version is ready for design review only when:
- All 60 IDs map exactly to the PRD; X screens are visibly segregated.
- Every baseline screen has a meaningful layout, not merely a title, duplicate template or empty placeholder.
- The six Figma reference compositions are carried forward or improved with a documented rationale.
- Relevant visual sections have appropriate imagery; irrelevant data-heavy sections are not decorated.
- Every visible control works, is disabled with explanation, or is removed.
- No unapproved business rules, product facts, prices, tax rates, testimonials or legal claims are presented as real.
- Mobile/tablet/desktop layouts are reviewed at the breakpoints above.
- Offline operation is verified with network disabled, not merely inferred from embedded assets.
- The ZIP includes a real, non-empty design-system/component export and a complete coverage register.

**Governance note:** this is an internal design exploration and prototype audit. It does not constitute client approval of Stage 3 design or authorization for Stage 5 implementation.
