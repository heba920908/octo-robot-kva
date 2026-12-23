# Feature Specification: Epic 4 — Project Portfolio

**Feature Branch**: `epic-4`

**Created**: 2026-12-23

**Status**: Implemented and verified

**Input**: BMAD [Epic 4](../../_bmad-output/planning-artifacts/epics.md) and
[Epic 4 context](../../_bmad-output/implementation-artifacts/epic-4-context.md).

## User Scenarios & Testing _(mandatory)_

### User Story 16 — Project grid (Priority: P1) — BMAD 4.1

A facilities manager evaluates nine brochure Projects through readable cards and photographs.

**Independent Test**: Validate all nine content records and 20 photographs; inspect prerendered HTML, card accessibility and missing-content fixtures.

**Acceptance Scenarios**:

1. **Given** nine brochure Projects and 20 photographs, **When** content is validated, **Then** each slug is a unique immutable ID, each Service ID resolves, and each photo has Spanish alt (≤125 characters, not the title), source `Brochure kVA 2025` and license `supplied by kVA` (4.1-AC-01).
2. **Given** the Projects section, **When** prerendered, **Then** it contains the title band, all titles, and 1/2/3-column cards with lazy 4:3 photos and optional one-line summaries; it joins the visible-section list (4.1-AC-02).
3. **Given** a placeholder, **When** its card renders, **Then** it displays `Ejemplo Ilustrativo` (4.1-AC-03).
4. **Given** no Projects, **When** rendered, **Then** neither the section nor its header link appears (4.1-AC-04).
5. **Given** loading or failed imagery, **Then** space is retained and the title remains readable (4.1-AC-05).

### User Story 17 — Filter Projects (Priority: P1) — BMAD 4.2

A facilities manager filters Projects by Service without leaving the page.

**Independent Test**: Exercise pure transitions and rendered chips at populated and sparse fixtures, with and without JavaScript.

**Acceptance Scenarios**:

1. **Given** the filter model, **Then** select-service, select-all and active-chip-press are covered (4.2-AC-01).
2. **Given** JavaScript and two populated Services, **Then** `Todos` plus populated Service chips render in a labeled group; the active chip has fill, a check and `aria-pressed` (4.2-AC-02).
3. **Given** a Service selection, **Then** matching cards render immediately without requests or reload, focus remains on the chip, and a visible polite live count announces the result (4.2-AC-03).
4. **Given** fewer than two populated Services or no JavaScript, **Then** no filter appears and all cards remain (4.2-AC-04/05).

### User Story 18 — Project detail (Priority: P1) — BMAD 4.3

A facilities manager opens a Project without leaving the page and can return to the same card.

**Independent Test**: Exercise open/close and focus return; inspect the paper dialog, optional fields and no-JS rendering.

**Acceptance Scenarios**:

1. **Given** the detail model, **Then** open, Cerrar, Esc, Back, scrim and focus-return are covered (4.3-AC-01).
2. **Given** JavaScript and a title button activated by click, tap, Enter or Space, **Then** a labeled paper dialog ≤1080 px opens (full-screen below 1024 px), focus lands on the title, and DOM order is Close, title, photo area, details (4.3-AC-02).
3. **Given** optional scope, outcome, location, year or standards, **Then** only present fields render; proof fields use a definition list and placeholders are marked beside the title (4.3-AC-03).
4. **Given** closing through Cerrar, Esc or Back, **Then** focus returns to the originating card and the active filter is unchanged (4.3-AC-04).
5. **Given** no JavaScript, **Then** cards remain readable and noninteractive (4.3-AC-05).

### User Story 19 — Photo carousel (Priority: P1) — BMAD 4.4

A visitor inspects each Project photo at their own pace on any device.

**Independent Test**: Exercise pure transitions plus rendered keyboard, arrow, thumbnail and swipe paths.

**Acceptance Scenarios**:

1. **Given** the carousel model, **Then** next, previous, wrap, thumbnail selection and swipe are covered (4.4-AC-01).
2. **Given** two or more photos, **Then** labeled region and slides, arrows, counter and thumbnails at ≥768 px render; at ≥1024 px the carousel occupies 7/12 and details 5/12 (4.4-AC-02).
3. **Given** focus inside the carousel, **When** arrows, keys or a swipe ≥40 px are used, **Then** the photo changes, adjacent photos preload, the polite announcement includes alt, and there is no autoplay (4.4-AC-03).
4. **Given** one photo, **Then** no arrows, counter, thumbnails or swipe are present (4.4-AC-04).
5. **Given** loading or failed imagery, **Then** the stage retains size and shows the alt in paper `small` text (4.4-AC-05).

### User Story 20 — Quote similar Project (Priority: P1) — BMAD 4.5

A facilities manager starts a quote for work like the Project being inspected.

**Independent Test**: Exercise the project entry point and the actual composer/dialog stack, including Back and focus return.

**Acceptance Scenarios**:

1. **Given** the extended Service CTA pre-fill model, **Then** the project-to-composer transition is covered (4.5-AC-01).
2. **Given** an open detail, **When** `Cotiza un proyecto similar` is activated, **Then** detail closes and composer opens with the Project Service selected and email focused; history is replaced, not stacked (4.5-AC-02).
3. **Given** a composer opened from a Project, **When** it closes, **Then** focus returns to the originating Project card (4.5-AC-03).

### Edge Cases

- Missing photo metadata fails naming the Project and field; an unpublished Project has no remaining photos.
- Without JavaScript, all cards remain readable and the filter and detail controls remain hidden.
- The active filter chip is inert; an empty filter is not offered when fewer than two Services have Projects.
- A single image has no carousel controls, and loading or failed imagery must not shift layout.
- A Project title may identify a brochure organization; optional client proof requires permission independently.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-041**: Publish nine unique brochure Projects and 20 photographs with required editorial and provenance data (PRD FR8/9).
- **FR-042**: Render a responsive Project grid with static readable cards and hide it with its header link when empty (FR7/9).
- **FR-043**: Filter in memory by populated Service, preserve focus, and announce a count without network traffic (FR7).
- **FR-044**: Open and close an accessible detail dialog while preserving the current filter and focus origin (FR8).
- **FR-045**: Offer accessible manual photo navigation, loading fallback and optional thumbnails (FR8).
- **FR-046**: Replace detail history with the composer and pre-fill the matching Service (FR8).

### Key Entities

- **Project**: immutable slug, title, Service reference, placeholder flag, photos and optional evidence.
- **Photo**: image ID, Spanish alternative text, source and license.
- **Service**: stable reference and label used to group and filter Projects.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: All 9 launch titles and 20 photo records validate; a missing metadata field fails naming Project and field.
- **SC-002**: 100% of Projects remain readable without JavaScript and 100% of filter/detail controls have a keyboard path.
- **SC-003**: Filtering performs zero network requests and retains focus; a detail-to-composer transition adds zero history entries.
- **SC-004**: No horizontal scrolling at 320 CSS px; ≥44 px primary targets; no auto-rotation or layout shift from image failure.

## Assumptions

- Service mapping is the planning assumption from EXPERIENCE.md; seven Projects map to Instalaciones and two to Puesta en marcha y Validaciones, pending kVA confirmation.
- The existing self-hosted responsive photos and contact composer are reused; optional client proof does not disclose unpermitted names.
