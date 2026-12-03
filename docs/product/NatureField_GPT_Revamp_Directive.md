# NATURE FIELD
## Cinematic Public Website & Storefront — Master Creative and Implementation Brief

**Status:** Authoritative corrective implementation brief  
**Purpose:** Replace the current underwhelming public website and storefront with a complete, premium, editorial, cinematic and commercially effective digital experience.  
**Acceptance principle:** A polished homepage alone is not delivery. The entire public website and the complete storefront journey must be transformed and verified.

---

# 1. THE ASSIGNMENT

The current public website is not accepted as the intended final experience. The recent revision changed some page layouts and product content, but it still feels like a conventional template: static sections, repeated cards, weak product storytelling, insufficient motion, limited visual drama and an inconsistent photography direction.

This is a **full creative and experience transformation**, not another round of small styling adjustments.

Build a distinctive digital flagship for **Nature Field**, a Nigerian botanical hair-care brand. The website must feel premium, confident, warm, sensory, editorial, modern and cinematic. It should make visitors feel the brand before asking them to shop.

The experience must combine:

- Premium beauty/editorial art direction.
- Immersive, emotionally relevant photography.
- Distinctive editorial typography.
- Natural botanical colour and material cues.
- Strong, accurate product presentation.
- A complete category-led shopping experience.
- Purposeful motion and transitions that connect one section to the next.
- Clear commercial journeys and genuinely working interactions.
- A consistent, deliberately designed mobile experience.

Do not produce another collection of interchangeable white cards on cream backgrounds. Do not treat the homepage as the whole assignment. Do not stop after writing a plan or reporting an audit. Implement the work.

# 2. NON-NEGOTIABLE BRAND PHOTOGRAPHY RULE

## Every human subject must be a Black woman

This is a strict art-direction requirement across the entire public website and storefront.

- Use **only Black women** in all human lifestyle, hair-care, beauty, routine, editorial, portrait, campaign and testimonial-style photography.
- Every model showing hair, scalp, a hair routine, protective styling, wash day, texture or finished hair must be a Black woman.
- Do not use white women, non-Black women, men, children or mixed-group lifestyle photographs as substitutes.
- Do not leave any existing image of a white or non-Black model in a page section, carousel, mobile crop, product story, article, banner or footer promotion.
- Do not use an image merely because it is labelled “beauty”, “hair”, “wellness” or “natural”. Inspect the actual subject and the hair being shown.
- Select diverse Black women with visibly different natural hair textures, lengths and styles, including natural curls, coils, locs, braids, twists, afros and protective styles where relevant.
- Hair must be a visible part of the composition. The photography should celebrate healthy-looking hair, texture, confidence, care and personal expression.
- Use authentic-looking, premium editorial photography. Avoid stereotypical, overly retouched, synthetic-looking or visibly AI-generated faces.

**This rule applies to every public route and every responsive crop.** It is not enough for the homepage hero to feature a Black woman while other sections still show non-Black models.

## Pexels and lifestyle imagery

Use Pexels as a primary source for suitable lifestyle and editorial photography. Search deliberately for Black women with natural textured hair and relevant hair-care contexts. Download and store selected assets locally in the project rather than relying on fragile remote hotlinks.

Inspect every asset at full size before using it. Check the mobile crop as well as desktop. Maintain an asset/source register in the project so each downloaded photograph can be traced to its source.

Pexels photography is for lifestyle and editorial storytelling only. It must never be presented as an actual Nature Field product, product pack shot, laboratory, factory, manufacturing process, employee, customer, certification or clinical result.

# 3. PRODUCT PHOTOGRAPHY AND CATALOGUE INTEGRITY

The product catalogue CSV is the authoritative source for the shop's products and its supplied product image references.

Use the product image values and image URLs/paths provided in the CSV to map the correct product image to the correct product record. Do not substitute a random photograph, a different Nature Field product, a generic bottle or a Pexels image for a product pack shot.

For every catalogue record:

1. Match the product using its actual identifier/name/slug and the CSV's image field.
2. Use the matching supplied product image for the product card, product detail page, featured-product presentation and cart thumbnail where appropriate.
3. Preserve the correct product-to-image association across search, category, product detail, cart and checkout.
4. Check that the image loads, is sharp enough, has a suitable crop and shows the correct package.
5. Use consistent image sizing and visual treatment without stretching or distorting packaging.

If an image value is missing, invalid or unavailable, do not invent a substitute. Use a deliberate branded missing-image treatment that does not falsely depict another product, and record the exact missing asset for resolution.

The CSV remains the source of truth for product names, descriptions, categories, variants, sizes, prices, SKUs, product images and any other fields it actually contains. Do not invent missing fields or silently resolve contradictory values. Do not represent catalogue stock quantities as live inventory unless a real inventory service verifies them.

Do not change pricing, availability or commerce calculations simply to make visual tests pass. If existing test fixtures require updating to match a valid catalogue change, update them deliberately and preserve the actual business rules.

# 4. CREATIVE ART DIRECTION

## Overall visual language

Create a high-end botanical beauty experience with editorial restraint and cinematic confidence. The site should feel like a carefully art-directed beauty campaign translated into a sophisticated digital experience.

The visual language should combine:

- Large, immersive photography with thoughtful subject placement.
- Confident editorial headlines and restrained supporting copy.
- Deliberate contrast between quiet, spacious sections and dramatic image-led moments.
- Full-width visual compositions and asymmetric layouts.
- Layered image/text relationships rather than uniform card grids.
- Tactile botanical references through photography, texture, subtle linework and restrained details.
- Product imagery treated like hero objects, not thumbnails in generic cards.
- Clear and consistent spacing, alignment, rhythm and hierarchy.

Use the existing Nature Field green, warm ivory/cream and botanical neutral direction as the foundation. Refine it into a disciplined system rather than adding unrelated colours. Suggested working tokens, subject to visual tuning within the existing brand identity:

- Deep forest: `#173D2B`
- Botanical green: `#285A3F`
- Warm ivory: `#F7F4EA`
- Soft sand: `#E9E1D0`
- Muted sage: `#A9B5A0`
- Deep ink: `#17231B`
- White: `#FFFFFF`

Use colour transitions intentionally. Avoid excessive gradients, neon accents, glossy effects, heavy shadows, glassmorphism, fake 3D packaging, floating blobs and generic AI visual treatments.

## Typography

The current all-sans-serif / generic modern typography treatment is not distinctive enough.

Use a clear editorial typographic pairing:

- **Display/headlines:** a characterful editorial serif such as Fraunces or Cormorant Garamond. Use generous scale, considered line breaks and expressive but readable weight/contrast.
- **Body, navigation and controls:** a clean, highly legible sans-serif such as DM Sans or Manrope.

Use the display serif for hero headlines, section titles, editorial quotes and selected product storytelling. Use the sans-serif for body text, labels, prices, navigation, forms and functional controls.

Do not use the serif indiscriminately for tiny labels or dense interface text. Do not fall back to a sans-serif-only design. Establish responsive type scales and ensure contrast and readability on mobile.

# 5. CINEMATIC MOTION AND SECTION-TO-SECTION FLOW

This is one of the most important requirements. The website must feel alive and connected as the visitor scrolls. Motion must be part of the art direction, not a decorative layer added after the layout is complete.

Create a coherent motion system with a small number of well-executed techniques:

### Opening and hero
- Animate the hero headline with a refined word/line reveal.
- Bring the supporting copy and calls to action in with intentional stagger and timing.
- Use an image reveal, mask or carefully controlled scale/position movement to introduce the hero photography.
- Let the hero transition naturally into the following section instead of ending abruptly.

### Scroll storytelling
- Use smooth, restrained scroll-linked reveals with varied choreography, not the same fade-up animation on every section.
- Use selected sticky or pinned editorial moments where the visual story benefits from them.
- Use controlled parallax on large photographs or background imagery where it enhances depth without harming performance.
- Use image masks, clip-path reveals, split-image transitions or layered entrances to create visual progression.
- Use staggered text and product entrances at meaningful moments.
- Create clear visual hand-offs between sections through overlapping image edges, changing backgrounds, scale/crop transitions, large typography or deliberate spacing.

### Navigation and interaction
- Make the header respond elegantly to scroll, with clear states for top-of-page and scrolled positions.
- Use refined menu and page-content transitions where appropriate.
- Product images, category tiles and editorial links should have purposeful hover/focus states.
- Use smooth, restrained transitions for accordions, tabs, filters, cart feedback and drawers.

### Motion quality rules
- Avoid constant movement, distracting looping effects and excessive parallax.
- Do not use motion that delays access to content or blocks interaction.
- Keep transitions performant and avoid layout shifts.
- Respect `prefers-reduced-motion`; provide a complete reduced-motion experience.
- Ensure all important content is visible and usable if animation fails or is disabled.
- Do not add a dependency for animation unless genuinely needed. Prefer the project's established motion tools and lightweight CSS/JS patterns.

The desired result is a fluid, cinematic journey from hero to brand story, product discovery, product selection, education and purchase. It must not feel like unrelated stacked panels.

# 6. HOMEPAGE — REBUILD THE EXPERIENCE

Recompose the homepage as a cinematic brand journey. Do not merely rearrange the current sections or keep the current static sequence with new animation classes.

The homepage should include the following narrative, with creative freedom in exact composition and order where it improves the story:

## A. Immersive brand hero
- Full-viewport or near-full-viewport campaign composition.
- A striking photograph of a Black woman whose natural/textured hair is clearly visible and beautifully presented.
- Premium art direction, intentional face/hair placement and readable text contrast.
- A strong, concise Nature Field headline and supporting copy based on the approved brand direction.
- Clear primary shopping action and a secondary brand/story action.
- Editorial typography and a cinematic entrance sequence.
- Do not use a generic stock background with text simply placed on top.

## B. Brand promise and emotional connection
- A visually distinct section that communicates what Nature Field stands for and the care it wants to make possible.
- Pair concise editorial copy with a strong image of a Black woman showcasing her hair.
- Use an asymmetric split layout or image-led composition, not a generic card.

## C. Hair needs / routines / benefits
- Help visitors recognise their hair needs and understand how the brand supports routines.
- Use a strong, visually organised composition with concise copy.
- Do not invent clinical benefits, guaranteed outcomes or ingredient claims.

## D. Product category discovery
- This must be a prominent, dedicated shopping moment.
- Display every valid category present in the catalogue taxonomy.
- Use a visually rich category composition, with distinct imagery and clear labels.
- Each category tile must navigate to the corresponding category listing.
- On desktop, use an editorial grid, staggered composition or refined horizontal gallery. On mobile, make it a usable swipe/stacked experience with clear affordances.
- Do not hide categories behind the main navigation or a text-only dropdown.

## E. Featured product campaign
- Give selected products a premium, campaign-level presentation.
- Use large, correct catalogue pack shots from the CSV.
- Introduce a deliberate asymmetric layout or one-product hero with supporting products rather than four small ordinary cards.
- Show accurate product name, relevant catalogue information and price where supplied.
- Make the product image visually dominant and preserve package proportions.
- Include a clear action to view or shop the product.

## F. Product routine / how to use
- Communicate a simple, helpful routine using only verified product and usage information.
- Use editorial photography of Black women with visible textured hair where a human subject is shown.
- Do not invent application instructions or imply a product is suitable for every hair condition unless verified.

## G. Brand / ingredient / quality story
- Tell the Nature Field story through refined text, botanical imagery and deliberate composition.
- Only use verified ingredient, sourcing, manufacturing, quality, safety or certification statements.
- If a fact is unverified, do not present it as established fact.

## H. Editorial / education teaser
- Lead visitors into the Learn experience with useful, relevant content.
- Use distinctive article imagery and strong editorial typography.
- Any human imagery must follow the Black-women-only rule.

## I. Trust and customer reassurance
- Present real, verified service and policy information clearly.
- Sample testimonials must remain labelled as samples and must not be presented as real customer endorsements.

## J. Final conversion moment and footer
- End with a visually memorable, well-composed shopping invitation.
- Use a strong botanical background or image-led treatment, clear CTA and carefully designed footer.
- Include verified contact details and meaningful navigation.

Avoid forcing every concept into its own uniform card-based section. Vary the layout, scale, alignment, section height and imagery to create a natural visual rhythm.

# 7. COMPLETE PUBLIC WEBSITE — TRANSFORM EVERY ROUTE

The assignment covers the entire existing public-facing route map, not just the homepage. Preserve current route identifiers and make each route feel like part of one coherent design system while giving each page a layout appropriate to its purpose.

At minimum, review and elevate the existing routes and route families:

- `/`
- `/shop`
- `/shop/category/:category`
- `/product/:slug`
- `/search`
- `/cart`
- `/checkout`
- `/about`
- `/contact`
- `/help`
- `/distributors`
- `/distributors/how-it-works`
- `/distributors/faq`
- `/distributors/apply`
- `/learn`
- Existing Learn article routes, including `/learn/moisture-retention-loc-guide`
- Shipping, returns, privacy and terms policy routes
- Existing customer, distributor and staff account-entry routes where they appear in the public navigation

If additional public routes exist in the live application, include them. Do not silently omit them because they are not listed above.

## Shop landing page

The Shop page must be a deliberate storefront experience, not a basic title followed by a grid.

Include:
- A compelling shop introduction and clear product discovery hierarchy.
- Prominent category navigation.
- Search and usable filters where supported.
- A curated featured-products moment.
- A well-designed product listing with consistent pack-shot treatment.
- Clear price and variant presentation based on the catalogue.
- Clear empty, loading and unavailable states.

## Category listing pages

Each category page must:
- Have a category-specific heading and concise description based on verified information.
- Show the correct products for that category only.
- Use the exact product images from the CSV.
- Support relevant sorting/filtering if the existing product model supports it.
- Provide a clear path back to all categories and the wider shop.
- Handle empty or unavailable categories honestly.

## Product detail pages

Build product detail pages as premium product experiences, not generic data forms.

Include:
- Large accurate pack-shot imagery and additional genuine product images where available.
- Clear product name, price and available variants.
- Accurate catalogue description and product facts.
- Clearly labelled size/variant selection.
- Quantity controls and a working add-to-cart action.
- Clear availability treatment based only on the actual available data source.
- A well-organised details/usage/ingredients area using verified information only.
- Related products only where category or catalogue relationships are grounded.
- Responsive image gallery and mobile purchase controls that do not obscure content.

## About page

Give the brand story an editorial presentation with a distinctive opening, clear brand narrative, selected Black-women lifestyle photography and appropriate botanical imagery. Avoid unsupported history, manufacturing claims or certifications.

## Contact page

Use the verified contact details in Section 11 of this brief. Make the page useful and complete, with clear contact actions, address presentation, an Instagram link and a working validated enquiry form only if the existing project supports a real or honestly simulated submission state.

## Distributors pages

Create a polished B2B/distributor information experience. Explain the distributor journey using verified information and clear steps. Make eligibility, benefits, requirements and application states explicit only where supported by the product data and existing workflows. Do not invent distributor margins, earnings, approval promises or commercial terms.

## Learn pages

Treat Learn as an editorial publication, not a plain article list. Use a strong landing page, carefully composed article cards, readable article typography, useful navigation and a considered reading experience. Any people in the photography must be Black women.

## Cart and checkout

Make cart and checkout visually consistent with the premium storefront. Ensure product images, names, variants, quantities, totals and controls remain accurate. Do not imply an order has been placed or payment completed when the process is simulated or unconnected.

## Policies, FAQs and support pages

Use clear editorial hierarchy, readable content widths, accessible accordions and useful navigation. Do not invent legal or policy language. Preserve approved wording where available in the application.

# 8. FEATURED PRODUCT AND PRODUCT CARD DESIGN STANDARD

Product presentation is a key commercial experience and must be elevated significantly.

- Treat product pack shots as the hero visual asset.
- Use the exact correct image for each product from the catalogue CSV.
- Use consistent but not cramped image frames with suitable neutral/background treatment.
- Do not make all product cards look like identical small ecommerce tiles.
- Introduce a strong featured-product composition, editorial campaign placement and curated product groupings.
- Product cards must show the product name clearly, relevant variant/size and accurate price where supplied.
- Make add-to-cart and view-product actions visually clear.
- Provide polished hover/focus feedback without unnecessary 3D tilt.
- Ensure mobile product images and controls remain large enough to use.
- Keep the product image, product identity and variant selection consistent across the entire shopping journey.

# 9. INTERACTION AND FUNCTIONAL QUALITY

The current UI has had visible button issues. Every visible control must be audited and must perform its advertised action.

Verify:

- Header navigation and all submenu items.
- Mobile menu open, close, focus and navigation behaviour.
- Search open, close, input and result navigation.
- Every category link.
- Every product card and product detail link.
- Variant selection.
- Quantity increase/decrease.
- Add to cart and cart feedback.
- Cart quantity updates and removal.
- Checkout form validation and honest submission state.
- Contact and distributor forms, where present.
- Accordions, tabs, filters, sort controls and article navigation.
- Newsletter controls, where present.
- Footer links and social links.
- Keyboard navigation, visible focus and accessible names.

No dead buttons, placeholder `href="#"` actions, decorative controls that appear interactive, broken dropdowns or success messages unsupported by actual behaviour.

Do not claim that payment, email, CRM, shipping, live inventory, customer identity or distributor approval is connected unless the corresponding real integration is implemented and tested. Maintain the distinction between UI, demo simulation and connected service.

# 10. RESPONSIVE DESIGN AND ACCESSIBILITY

Design and verify the complete experience at:

- Mobile: 390px wide.
- Tablet: 768px wide.
- Desktop: 1440px wide.

Do not simply scale down desktop. Recompose typography, imagery, layout, navigation, category galleries, product grids, motion and sticky elements for each breakpoint.

Requirements:
- No horizontal page overflow.
- No cropped or hidden primary content.
- No overlapping buttons or text.
- No tiny unreadable labels/body text.
- No mobile menu trapped behind other content.
- No sticky element covering product controls or page content.
- Adequate contrast and visible keyboard focus.
- Semantic headings, landmarks, links, buttons and form labels.
- Useful image alt text.
- Reduced-motion support.

# 11. VERIFIED CONTACT AND BRAND DETAILS

Use these exact details. Do not leave the previous generic or incomplete contact copy in place.

| Field | Approved value | Usage |
|---|---|---|
| Registered business name | New Nature Beauty Cosmetics Ltd | Legal references and footer copyright |
| Primary phone | +234 818 009 2300 | Header and contact page |
| Secondary phone | 0803 326 1542 | Footer and contact page |
| Email | info@naturefield.com.ng | Contact page and footer |
| Website | https://naturefield.com.ng | Canonical website |
| Physical address | 19, Wilson Ijiekhuemen Street, Off Oba Ayoka Road, Iba Town, Ojo LGA, Lagos State, Nigeria | Contact page and footer |
| Instagram | https://www.instagram.com/naturefieldproducts/ | Only currently verified social link |
| Footer copyright | © New Nature Beauty Cosmetics Ltd 2021 - 2026 \| All Rights Reserved | Footer |
| Site credit | Site by DuceHost | Link to https://ducehost.com |

Do not invent Facebook, X/Twitter, TikTok or WhatsApp Business links. They are not verified. Do not show empty social icons. A map may use the exact supplied physical address as a searchable map destination; do not invent latitude/longitude coordinates.

# 12. SEO, CONTENT AND PERFORMANCE

- Give every public route an accurate title and meta description.
- Use canonical URLs consistently with `https://naturefield.com.ng`.
- Keep sitemap and robots configuration accurate for the public routes.
- Add Open Graph/social metadata where appropriate.
- Use structured data only for facts actually present and verified in the catalogue or business information.
- Use semantic page structure and a logical heading hierarchy.
- Optimise images, loading priority and responsive image sizes.
- Lazy-load below-the-fold photography without delaying the hero image.
- Prevent layout shift by reserving image dimensions/aspect ratios.
- Avoid unnecessary libraries and expensive animation effects.
- Check browser console and failed network requests.

# 13. ENGINEERING GUARDRAILS

Preserve the existing application architecture and unrelated work.

- Keep current route identifiers and route compatibility.
- Preserve customer, distributor and business-admin portal boundaries.
- Do not rewrite authentication, backend services, database architecture or unrelated portal functionality.
- Do not alter accepted portal/dashboard work as part of this public-site assignment.
- Do not remove production/demo separation or security controls.
- Do not introduce unnecessary dependencies.
- Do not change database schemas or run migrations.
- Do not invent backend-connected states.
- Do not delete existing working commerce behaviour to make the redesign easier.
- Keep any existing test accounts and controlled development utilities intact.
- Preserve all unrelated worktree changes.
- Do not stage, commit, push, deploy or publish anything.

# 14. IMPLEMENTATION METHOD

Work directly from this brief. Do not ask the user to provide or re-explain the creative direction. Do not send the user back to other project documents for the design requirements. This brief is the consolidated creative and implementation authority.

The only source file that must be used for catalogue product data and product image mapping is the product catalogue CSV already supplied in the project. Use the verified contact values in Section 11 above.

Before coding, make a brief internal implementation checklist from this document and the actual routes/components in the application. Then implement the work. Do not stop after an audit, proposal, wireframe or checklist.

Replace weak existing compositions where necessary. Do not preserve a poor section just because it already exists. Use good judgement to make the complete website feel coherent and premium.

# 15. ACCEPTANCE AND PROOF OF COMPLETION

A successful build is necessary but not sufficient. A homepage screenshot is not sufficient. A report saying “all routes updated” is not sufficient without route-specific evidence.

Before handoff:

1. Run the project's lint command.
2. Run TypeScript checks.
3. Run the production build.
4. Run the complete unit test suite.
5. Run public Playwright tests across the full route set.
6. Test 390px, 768px and 1440px layouts.
7. Check every public route visually.
8. Verify the Black-women-only rule across all human photography, including mobile crops and article images.
9. Verify every product image against its actual CSV product record.
10. Verify categories display the correct products and navigate correctly.
11. Test all visible buttons, links, menus, forms, filters, accordions and cart controls.
12. Check images, console errors, failed network requests and horizontal overflow.
13. Test reduced-motion behaviour.
14. Capture route-specific desktop and mobile screenshots for Home, Shop, category, product detail, About, Contact, Distributors and Learn.
15. Record a meaningful walkthrough of the actual website, including the cinematic transitions and product-shopping journey. A short sequence that only changes routes is not sufficient evidence of the motion experience.

The final report must state:

- Which routes were genuinely redesigned and implemented.
- What changed on each route.
- Which motion and transition effects were implemented and where.
- How the Black-women-only photography rule was enforced.
- How product images were mapped from the CSV.
- Which product/category data remains incomplete or contradictory.
- Which contact details were placed on the site.
- Which interactions were tested.
- Exact test results, including failures.
- Screenshot and walkthrough file locations.
- Any features that remain simulated or unconnected.

Never claim a route, interaction, image, animation or test was completed unless it was actually checked.

---

# FINAL CREATIVE TEST

The final experience should make the visitor feel that Nature Field is a distinctive Nigerian hair-care brand with a premium visual identity and a confident point of view.

A Black woman with beautiful, expressive natural hair should be central to the brand's visual storytelling. The website should move fluidly from her story into the brand promise, hair-care routines, actual Nature Field products, product categories, education and a clear path to purchase.

The shop should make the real products desirable through their own accurate photography, not through unrelated stock images. Motion should connect the sections into one cinematic experience. Typography should feel editorial and recognisable. Every public page should look intentionally designed. Every visible control should work honestly.

**Do not deliver another static template refresh. Deliver the complete Nature Field digital brand and shopping experience.**
