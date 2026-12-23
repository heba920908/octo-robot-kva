# Epic 4 Context: Project Portfolio

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Let a facilities manager evaluate kVA’s work through nine brochure Projects, filter by Service, inspect photos and available evidence without leaving the page, and start a quote for similar work. The launch portfolio shows real brochure Projects even where scope and outcome are not yet available; any placeholder must be unmistakably labeled.

## Stories

- Story 4.1: Project Grid with the Nine Brochure Projects
- Story 4.2: Filter Projects by Service
- Story 4.3: Project Detail View
- Story 4.4: Project Photo Carousel
- Story 4.5: Quote a Similar Project

## Requirements & Constraints

- Publish nine Projects and 20 photos from the brochure. A Project has a unique immutable `id` equal to its slug, title, typed `serviceId`, placeholder flag, and photos; optional fields are summary, scope, outcome, location, year, and standards. The client-name proof field, when present, references a permitted client group. The title may itself name an organization without that permission (e.g., Red Ambiental and Larousse); the brochure already publishes those titles. The Service mapping is a planning assumption awaiting kVA confirmation: seven Projects under Instalaciones, two under Puesta en marcha y Validaciones, none under the other two Services. Every `serviceId` must resolve; IDs must be unique.
- Every photo requires Spanish `alt` (≤125 characters, not the title), `source` (`Brochure kVA 2025` for brochure photos), and `license` (`supplied by kVA` until rights are confirmed). Missing metadata fails validation naming the Project and field. Optional fields render only when present, never as empty labels; a project with no remaining photo is unpublished. New or changed Projects must be a content-only change.
- The section and its header link disappear when there are no Projects. All Project titles appear in prerendered HTML. Filters require JavaScript and at least two Services with Projects; otherwise all Projects are visible and no filter renders. Filtering is instant, in memory, with no reload or network request. `Todos` is initially active; the active chip is inert to further presses. The visible polite live count reads `{n} proyectos: {servicio}` or `{n} proyectos en total`.
- Cards are static and readable without JavaScript; chips and detail interactions are not available. A placeholder shows `Ejemplo Ilustrativo` on the card and beside the detail title. Card photos use `alt=""`, are lazy, and hold a fixed 4:3 space if loading or failed; the title remains visible.
- WCAG 2.2 AA: targets ≥24 px (primary touch targets ≥44 px), visible focus, complete keyboard paths, polite live regions, 4.5:1 text contrast, and reduced motion. Reflow at 320 CSS px, 200% zoom and with text spacing must not clip or cause horizontal scroll. Images below the fold are lazy; card photos are budgeted at ≤120 KB at 2×. Preserve the production bundle/style budgets (1 MB / 8 kB) and mobile performance targets (LCP ≤2.5 s, CLS ≤0.1, TBT ≤200 ms).

## Technical Decisions

- `features/projects` owns Project UI; features never import other features. Components consume the content facade, not raw content, and contain no literal visible or accessibility strings. Markdown in `content/projects/<slug>.md` is editorial only: update matching executable content and `project.schema.json` together; Angular never reads Markdown. Validation uses Ajv 2020 and formats in unit tests only.
- Use Angular Material first and CDK only where Material lacks a suitable control; theme through supported APIs and project tokens, never private Material classes. Use standalone OnPush components, signals for feature state, and colocated tests. Prerender the single static route; the single `enhanced` signal gates JS-only affordances, which start hidden. Do not use `@defer` for search-visible content.
- The `project-filter`, `project-detail` and `project-carousel` behavior models, plus the existing `service-cta-prefill` model extended for the Project entry point, must precede implementation. They export finite state/event types, stable acceptance IDs, and a pure deterministic transition returning `{ state, effects }` or `null`; table tests call production transitions, and adapter tests verify ordered, once-only effects and none for `null`. Use the closed `core/effects` union; no duplicated transition logic.
- `core/layers` alone owns overlay opening/closing and serialized history; features request typed overlay IDs/inputs, never call `MatDialog` directly. Material dialogs use `closeOnNavigation: false`. Opening detail pushes one entry; Back closes it, and button/Esc/scrim closes consume that entry through guarded history. Project-to-composer replaces the detail entry, not stacks it, preserving the card as the final focus target; only Privacy-over-composer may stack. The composer’s Service selection comes from `serviceId`; reuse the Epic 3 composer and `core/contact` state rather than duplicating contact logic.
- Photos use the shared responsive-image component and self-hosted `public/media/` paths, with intrinsic sizing and AVIF/WebP plus JPEG fallback; project carousel photos are untinted and `contain`-fit. Preload adjacent carousel photos.

## UX & Interaction Patterns

- `#proyectos` starts with a `wiring-technician.jpg` title band plus overlay, `h2` “Proyectos” and corner rule bottom-left, white logo top-right; the grid is `paper-2`, 1/2/3 columns at mobile/tablet/desktop. Cards are `<article>` with a 4:3 photo, Service overline, sentence-case `<h3>` title button, and optional one-line summary. The button hit area spans the card, has `aria-haspopup="dialog"` and `aria-describedby` for Service/summary; its accessible name includes the placeholder badge when applicable. Hover/focus scales the photo and underlines the title; focus outlines the whole card.
- Filter chips wrap, never scroll; `Todos` plus one per populated Service. Use `<button aria-pressed>` in the labeled “Filtrar proyectos por servicio” group; active state has fill and check icon, not color alone. Keep focus on the chip.
- Detail is a paper dialog ≤1080 px (≤90vh, scrollable), full-screen below 1024 px. DOM order: Close, title block (Service overline, `h2 tabindex="-1"` title plus bar heading), photos, details, CTA. Focus opens on title; Cerrar, Esc, Back or scrim closes and returns focus to the originating card without changing the filter. The topmost modal traps focus, marks outside app-shell elements `inert`, locks body scroll, and uses `role="dialog"`, `aria-modal="true"` and a title label. Close is top-right on paper, in a paper top bar above photos below 1024. At ≥1024 the carousel is 7/12 and details 5/12. Proof fields are a definition list; the quote CTA is “Cotiza un proyecto similar”.
- Carousel: labeled region “Fotos de {title}”, `aria-roledescription="carrusel"`; arrows (labeled “Foto anterior”/“Foto siguiente”) precede slides, each `role="group"`, `aria-roledescription="foto"`, labeled `{i} de {n}`. Use an `ink-2` stage, a counter, and thumbnails ≥768 px with `aria-current`. Left/right keys work only while focus is in the region; arrows, thumbnails and swipes ≥40 px (`touch-action: pan-y`) must all work, with a button alternative to swiping. Wrap last to first; no autoplay. Announce “Foto {i} de {n}: {alt}” politely. A single photo has no arrows, counter, thumbnails or swipe. The stage retains its size and shows alt text in `small` paper when loading or failed.
- The Project quote CTA closes detail, opens the composer with that Project’s Service selected and focus on email, and closing the composer returns focus to the originating Project card.

## Cross-Story Dependencies

- Story 4.1 provides the grid and content contract for filtering, detail and quote; 4.2 depends on the card data and Service references; 4.3 provides the detail shell and layer integration for 4.4 and 4.5; 4.4 supplies its carousel; 4.5 extends Epic 3’s `service-cta-prefill`.
- Epic 1 supplies design tokens, shared responsive imagery, content facade/UI strings, section visibility/navigation and `core/layers`. Epic 2 supplies Services and stable IDs. Epic 3 supplies the Contact composer and cross-feature draft service; Epic 5’s client-group permission controls the optional Project client proof field, not the title. Epic 6 verifies no-JS fallbacks and search-visible prerendered content.
