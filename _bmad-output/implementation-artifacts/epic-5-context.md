# Epic 5 Context: About kVA and Trust

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Help Visitors evaluate kVA before contacting it: explain how the company works through its philosophy, mission, vision and values; show only confirmed credibility claims and client groups kVA permits it to name. The content should be credible for a risk-averse buyer, with evidence where required and no unsupported superlatives.

## Stories

- Story 5.1: Nosotros Section
- Story 5.2: Confirmed Trust Items
- Story 5.3: Clientes List with Permission

## Requirements & Constraints

- Nosotros publishes philosophy, mission, vision and six launch values: Excelencia, Seguridad, Integridad, Compromiso, Colaboración and Adaptabilidad. Each value has a name and description; additions and removals are Content-only. Reword brochure copy; do not publish “los mejores”, “líderes”, “los más altos estándares” or “superar expectativas”; use “kVA”, not “KVA”, and spell “Compromiso” correctly. If content is absent, omit both section and header link.
- Launch Trust items are 3+ años, Cobertura en todo México and NOM-001-SEDE-2012; their confirmation is an assumption pending kVA, not permission to publish unconfirmed claims. Each item has an immutable `id`, claim, kind (general or registration/certification), confirmed flag and optional evidence reference. Registrations/certifications without evidence fail validation; unconfirmed items never render. An evidence reference appears beside its item when provided.
- The Hero proof point must reference a confirmed Trust item or a site fact; validation fails otherwise. It remains visible when Confianza is hidden. Confianza and its header link disappear only when there are no confirmed Trust items **and** no permitted client groups; otherwise omit only the empty part. If no clients are permitted, Trust items remain unaffected.
- Seed five client groups from brochure p09: Oficinas Gubernamentales, Grupo Accionario Attie, Clientes Varios, Inmobiliaria Goytia and CHR Construcciones. The group-to-item assignment remains to be confirmed. Each group has an immutable `id`, name, optional scope line, items, order and one permission flag covering name, scope and all items. An unpermitted group appears nowhere as a Client, including served HTML, metadata and Project client-name fields; Project titles naming an organization are explicitly exempt. Only permitted groups render, as text in Content-doc order; items retain their own order. Group additions, removals and permission changes are Content-only.
- All published content and UI strings must be in validated executable content, not template literals. Nosotros, Trust and Clientes must be in prerendered HTML and readable without JavaScript. No empty labels or placeholders for absent data; do not fabricate evidence or permission. Use WCAG 2.2 AA: semantic headings, 4.5:1 text contrast, visible focus, 320 px reflow, 200% zoom and text-spacing without clipping/horizontal scroll; targets ≥24 px where controls exist. Respect `prefers-reduced-motion`.

## Technical Decisions

- Features own their rendering; they must not import other features. The single `core/content` facade owns published-visibility filters, client permissions, cross-reference resolution, ordering and the visible-section list consumed by navigation. Components bind to the facade and contain no literal visible or accessibility strings. Markdown is editorial only: update `content/nosotros.md`, `content/trust/<slug>.md` or `content/clients/<slug>.md` together with matching readonly typed executable content; Angular never reads Markdown.
- Provide `nosotros.schema.json`, `trust-item.schema.json` and `client.schema.json` as JSON Schema draft 2020-12; validate executable content with `Ajv2020` plus `ajv-formats` in unit tests only. Failures must identify item and field. IDs equal content slugs; `clientGroupId` references use typed IDs, never names; prove IDs are unique and every reference resolves. A Project’s optional client-name proof field must consult the referenced group’s permission, not a separate Project flag.
- Use standalone OnPush Angular components and colocated tests; use project tokens for styling and Angular Material only through supported theme APIs where relevant. The single static prerendered route is the no-JS baseline. These sections are static and need no new behavior models; section navigation is supplied by Epic 1. Use the shared responsive-image component and self-hosted `public/media/` for the Nosotros photo; below-fold images are lazy. The existing content facade and section visibility integration should be extended rather than duplicated.

## UX & Interaction Patterns

- `#nosotros`: at ≥1024 px, split 5/12 darkened `electrical-panel-technician.jpg` photo with overlay and title bottom-left | 7/12 paper content; below 1024, photo is a band above content, with title in normal flow at its bottom. The paper panel has three divider-separated bands: Nuestra filosofía (`h3`); “Esencia corporativa” over Misión and Visión (`h3`, with corner sub-head rules); then Nuestros valores as a `<dl>` of run-in “NAME: description”, two columns ≥768 px. Decorative corner-bracket frames: bottom-left around the photo title always; top-right on the content panel ≥1024. Use `h2` for the section and `h3` for blocks; heading anchors use `tabindex="-1"` and scroll offset.
- `#confianza`: paper surface, with a corner rule under the section title. Trust items form a row, stacking below 768 px; each uses a `stat` figure, muted `small` caption and an optional evidence reference beside it. Below, “Clientes que inspiran nuestro trabajo” introduces a grouped typographic list, not logos: group names over dividers to the column edge; optional scope line; items in two sub-columns. Groups use two columns ≥1024 px, with the right column right-aligned. No interaction is required for static content.

## Cross-Story Dependencies

- Story 5.1 uses Epic 1’s header/section visibility and shared image pipeline. Story 5.2’s confirmed Trust items feed the Hero proof point from Epic 1; its section visibility must account for Story 5.3’s permitted client groups. Story 5.3’s permission also governs the optional “Cliente” proof field in Epic 4’s Project detail, but not Project titles. Epic 6 consumes the prerendered content and verifies search metadata and no-JS behavior.
- kVA still needs to confirm Trust items and brochure group-to-item assignment, record written client-group permissions and approve Nosotros copy. These are non-blocking: default reworded copy may ship, unconfirmed claims stay hidden, and if no group is permitted the Clientes list is omitted. Do not silently substitute brochure publication for written permission.
- The existing site content already records `3+ años` and `Cobertura en todo México` as published site facts for the Hero; these can be treated as confirmed general Trust items without inventing registration evidence. The NOM claim remains unconfirmed unless actual evidence is supplied.

## Integration Verification

- Stories 5.1, 5.2 and 5.3 were implemented in separate `story-5-1`, `story-5-2` and
  `story-5-3` worktrees and merged back into `epic-5`.
- The full Angular suite passed (1,230 tests) with two Vitest workers and a 60-second timeout
  for the existing image fixture; `VIPS_CONCURRENCY=1` bounded libvips. The default concurrent
  invocation exposed the existing image timeout, so the bounded full run is the verification.
- GitHub Pages build and static verification passed; the single prerendered route retained
  SSG and hydration state. Chromium verified development hydration (27 components), production
  and no-JS visibility, 320/768/1024/1440 px layouts, mobile/desktop keyboard navigation, and
  no failed network requests, console errors or CSP violations.
- All five Client groups remain unpermitted; their names/items and the unconfirmed NOM claim
  are absent from the served HTML. The two already-published general site facts render as
  confirmed Trust items; the Hero proof remains visible.
