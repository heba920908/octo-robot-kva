# Feature Specification: Epic 3 — Contact and Lead Capture

**Feature Branch**: `004-epic-3-contact-lead-capture`

**Created**: 2026-11-06

**Status**: US12 and US13 implemented; later Epic 3 stories pending story approval

**Input**: BMAD Epic 3 in [epics.md](../../_bmad-output/planning-artifacts/epics.md) and
[epic-3-context.md](../../_bmad-output/implementation-artifacts/epic-3-context.md).
Constitution v2.0.0 requires one spec-kit feature spec per epic.

## Epic Summary

A Visitor can start a quote request from any contact call to action. Story 3.1 opens a Contact
composer (email, Service, consent) from the Header, Hero and Contact-section CTAs. Later stories add
validation, the mailto hand-off and the consent link.

### Story readiness

| Spec story | BMAD story | Title                                          | Readiness   |
| ---------- | ---------- | ---------------------------------------------- | ----------- |
| US12       | 3.1        | Open the Contact composer from any contact CTA | Implemented |
| US13       | 3.2        | Privacy notice dialog                          | Implemented |

The BMAD story Given/When/Then criteria are authoritative. Behavior-bearing scenarios cite stable IDs
`3.1-AC-nn`; model `acceptance` metadata uses the same IDs. The `contact-cta` behavior model and its
table-driven tests merged before the adapter and UI.

Governing definitions: tokens `--kva-component-scrim-background-color`, `--kva-spacing-panel-w`, dialog,
text-field, select and checkbox tokens in `src/styles/_tokens.scss`.

## User Scenarios & Testing

### User Story 12 — Open the composer from any contact CTA (Priority: P1) — BMAD 3.1

A plant engineer activates a contact CTA and gets a focused form instead of leaving the page.

**Independent Test**: Layer, model, adapter, composer and header/hero/contact specs, static-build checks and
the browser matrix pass.

**Acceptance Scenarios**:

1. **Given** `core/layers` and the `OVERLAY_COMPONENTS` token, **When** a feature requests a modal by ID,
   **Then** only `core/layers` opens it through `MatDialog` (`closeOnNavigation: false`), everything outside
   is `inert`, focus is trapped, body scroll is locked and one history entry is pushed; Back closes it, button,
   Esc and scrim close it and consume the entry with a guarded `history.back()`; Esc is ignored while a native
   `<select>` is open; focus returns to the invoker (3.1-AC-01).
2. **Given** the `contact-cta` model, **Then** open-from-header/hero/contact-section and close transitions are
   covered; the adapter applies each non-null result once and `null` none (3.1-AC-02).
3. **Given** JS after hydration, **When** the Visitor activates a CTA, **Then** the composer opens as a 440 px
   right panel at ≥768 px or a full-screen sheet below, labeled "Cotiza tu proyecto", described by its intro,
   with email, Service and consent markup, focus on email; CTAs carry `aria-haspopup="dialog"` only after
   hydration; with the Mobile menu open the menu closes first and focus returns to the bar CTA or "Menú"
   (3.1-AC-03).
4. **Given** the composer opened from the header, **Then** no Service is pre-selected and any earlier in-memory
   choice is kept (3.1-AC-04).

### User Story 13 — Privacy notice dialog (Priority: P1) — BMAD 3.2

A Visitor reads the Privacy notice from the footer or from the composer without losing their draft.

**Independent Test**: Model, layer, adapter, dialog, footer and composer specs, static-build checks and the
browser matrix pass.

**Acceptance Scenarios**:

1. **Given** the `privacy-notice` model, **Then** open-from-footer, open-over-composer and close transitions are
   covered; the adapter applies each non-null result once and `null` none (3.2-AC-01).
2. **Given** JS after hydration, **When** the Visitor activates the footer "Aviso de privacidad", **Then**
   `core/layers` opens a paper dialog ≤ 720 px (full-screen < 768 px) with an `h2` title, a `tabindex="0"`
   body and a sticky "Cerrar" bar; Cerrar, Esc, the scrim or Back return focus to the footer link. Without JS
   the link still jumps to `#aviso` and the prerendered HTML has no dialog markup or `aria-haspopup`
   (3.2-AC-02).
3. **Given** the composer is open, **When** the Visitor activates "Leer el Aviso de privacidad", **Then** the
   notice stacks above it with its own scrim, the composer is `inert`, no third overlay can open, and closing
   returns focus to the link with the draft intact (3.2-AC-03).

## Edge Cases

- Without JS the Header and Hero CTAs jump to `#contacto` and the Contact button stays a tagged `mailto:`.
- Modified clicks (Shift/Ctrl/Meta) keep native link behavior.
- Without JS the footer "Aviso de privacidad" link jumps to the in-flow `#aviso`.
- A native `<select>` popup swallows Esc keydown in some browsers; the layer also clears the open state on Esc
  keyup so the next Esc closes the panel.

## Requirements

- **FR-031**: Contact composer opened from every contact CTA (PRD FR6; UX-DR23, UX-DR25; AD-1, AD-5..AD-9).
- Out of scope: validation, submit, mailto hand-off, consent link, Privacy dialog, Service pre-fill, WhatsApp.

## Key Entities

- **Contact draft**: in-memory `email`, `serviceId`, `consent` signals; never persisted.
- **Layer**: `core/layers` modal registered by ID through `OVERLAY_COMPONENTS`.

## Success Criteria

- Prerendered HTML has no composer markup, no `aria-haspopup`, no `data-contact-cta`; CSP unchanged; no new
  dependency; the initial bundle stays below the 500 kB warning.

## Assumptions

- The composer is not lazy-loaded while the initial bundle stays below 500 kB (measured 454.17 kB raw).
