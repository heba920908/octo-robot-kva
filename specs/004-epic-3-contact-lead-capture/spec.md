# Feature Specification: Epic 3 — Contact and Lead Capture

**Feature Branch**: `004-epic-3-contact-lead-capture`

**Created**: 2026-11-06

**Status**: US12, US13, US14 and US15 implemented; Story 3.5 pending story approval

**Input**: BMAD Epic 3 in [epics.md](../../_bmad-output/planning-artifacts/epics.md) and
[epic-3-context.md](../../_bmad-output/implementation-artifacts/epic-3-context.md).
Constitution v2.0.0 requires one spec-kit feature spec per epic.

## Epic Summary

A Visitor can start a quote request from any contact call to action. Story 3.1 opens a Contact
composer (email, Service, consent) from the Header, Hero and Contact-section CTAs. Story 3.2 adds
the Privacy notice dialog from the footer and from the composer consent link. Story 3.3 adds
client-side validation, the tagged Spanish `mailto:` hand-off, post-submit confirmation and copy
fallback, and in-memory draft restore. Later stories add Service CTA pre-fill (3.4) and the
optional WhatsApp CTA slot (3.5).

### Story readiness

| Spec story | BMAD story | Title                                          | Readiness   |
| ---------- | ---------- | ---------------------------------------------- | ----------- |
| US12       | 3.1        | Open the Contact composer from any contact CTA | Implemented |
| US13       | 3.2        | Privacy notice dialog                          | Implemented |
| US14       | 3.3        | Compose and hand off a tagged lead email       | Implemented |
| US15       | 3.4        | Service CTA pre-fills the Contact composer     | Implemented |

The BMAD story Given/When/Then criteria are authoritative. Behavior-bearing scenarios cite stable IDs
`3.1-AC-nn`, `3.2-AC-nn`, `3.3-AC-nn` and `3.4-AC-nn`; model `acceptance` metadata uses the same IDs. The
`contact-cta`, `privacy-notice`, `contact-composer` and `service-cta-prefill` behavior models and their
table-driven tests merged before their adapters and UI.

Governing definitions: tokens `--kva-component-scrim-background-color`, `--kva-spacing-panel-w`,
`--kva-component-privacy-notice-*`, `--kva-component-contact-composer-*`,
`--kva-component-composer-success-*`, `--kva-component-text-field-*`,
`--kva-component-text-field-error-*`, `--kva-component-select-*`, `--kva-component-checkbox-*`,
`--kva-component-button-primary-on-light-*`, `--kva-component-button-secondary-*`,
`--kva-component-button-text-*`, `--kva-component-copy-status-on-light-*` and `--kva-color-danger`
in `src/styles/_tokens.scss`, plus `src/app/core/schemas/privacy-notice.schema.json` and
`src/app/core/schemas/ui-strings.schema.json`.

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

### User Story 14 — Compose and hand off a tagged lead email (Priority: P1) — BMAD 3.3

A Visitor validates and submits their quote request from the composer, hands off to their own email
app with a tagged Spanish message, and gets a post-submit copy fallback without any data leaving the
browser or being persisted.

**Independent Test**: `contact-composer` model, `contact-links`, `core/effects`, `contact-composer`,
and real-provider `contact-composer-flow` specs, static-build checks and the browser matrix pass.

**Acceptance Scenarios**:

1. **Given** the `contact-composer` model, **Then** `pristine`, `editing`, `field-error`,
   `submitted`, `edit`, `blur`, `submit`, `edit-again`, `reopen` and `null` transitions are covered
   with JSONL flow logs archived at `.agents/workspace/bmad/2026-12-22/3-3/contact-composer.jsonl`;
   the composer adapter applies non-null results once in order and `null` none (3.3-AC-01).
2. **Given** invalid or missing fields, **When** a dirty field blurs, **Then** Spanish errors render
   with `aria-invalid="true"`, `aria-describedby` (hint then error ID only when present), danger
   outline and `error` icon without moving focus; blurring untouched fields does nothing; valid edits
   clear the error (3.3-AC-02).
3. **Given** one or more invalid fields on submit (`<form novalidate>`), **Then** all invalid fields
   are flagged, "Abrir mi correo" remains enabled, focus moves to the first invalid field, and a
   persistent polite `<p role="status" aria-atomic="true">` announces the singular or plural Spanish
   summary using `emailLabel`, `serviceLabel` and `footerPrivacy` (3.3-AC-03).
4. **Given** a valid trimmed email, known Service ID and accepted Privacy notice, **When** submitted,
   **Then** `buildComposerMailtoLink` builds the `%0D%0A`-encoded tagged `mailto:` for
   `proyectos1@kvainstalaciones.mx`, `EffectRunner.navigate` invokes the `mailto:` hook without
   pushing history, and zero network requests, cookies, `localStorage` or `sessionStorage` writes
   occur (3.3-AC-04).
5. **Given** post-submit state, **Then** the header stays while the form swaps for
   `<h3 id="composer-post-submit-heading" tabindex="-1">` described by the verbatim fallback text
   wrapping `site.contact.email` in `<span #fallbackEmail>`, focus lands on the `h3`, "Listo" closes
   via `ContactCta.close()`, "Editar datos" restores the filled form focusing `#composer-email`, and
   "Copiar correo" reuses `copy-address` with an independent `announce()` cancel handle so composer
   timers do not disturb `Contact` (3.3-AC-05).
6. **Given** reopen after edit or submit, **Then** the in-memory draft restores into the filled form
   in `pristine` state and never into post-submit (3.3-AC-06).

### User Story 15 — Service CTA pre-fills the Contact composer (Priority: P1) — BMAD 3.4

A Visitor reading `#servicios` activates a Service card's CTA and opens the Contact composer with that
Service pre-selected and focus on the email field, while no-JS still jumps to `#contacto`.

**Independent Test**: `service-cta-prefill` model, `core/layers` (`OVERLAY_INPUT`), `core/effects`
(`LayerEffect.input`), `ContactCta` adapter, `ContactComposer`, `Services` and real-provider
`contact-composer-flow` specs, static-build checks and the browser matrix pass.

**Acceptance Scenarios**:

1. **Given** the `service-cta-prefill` model and `ContactCta`, **Then** typed `serviceId` pre-fill,
   dismiss (`close-button`, `escape`, `scrim`), `back` and `null` transitions pass with JSONL flow logs
   at `.agents/workspace/bmad/2026-12-23/3-4/service-cta-prefill.jsonl`, and the adapter applies
   non-null results once in order and rolls back on refused layers (3.4-AC-01).
2. **Given** JS enabled after hydration, **When** activating any Service CTA, **Then** the composer
   opens with that Service selected and `#composer-email` focused, allows changing Service, and
   restores focus to `#service-cta-<originatingId>` on close (3.4-AC-02).
3. **Given** prior Service pre-fill, edit or submit, **When** reopened from Header/Hero/Contact CTA,
   **Then** the last Service is kept; from another Service CTA, that Service replaces `serviceId`
   in `pristine` state while keeping `email` and `consent` intact, and Privacy notice stacks cleanly
   with zero storage or network transmission (3.4-AC-03).
4. **Given** JS disabled or prerendered HTML, **Then** every Service CTA remains
   `<a class="service-cta" href="#contacto">` with no `id="service-cta-*"`, `data-contact-cta`,
   `data-service-id` or `aria-haspopup`; a content-only 5th Service works automatically (3.4-AC-04).

## Edge Cases

- Without JS the Header and Hero CTAs jump to `#contacto` and the Contact button stays a tagged `mailto:`.
- Modified clicks (Shift/Ctrl/Meta) keep native link behavior.
- Without JS the footer "Aviso de privacidad" link jumps to the in-flow `#aviso`.
- A native `<select>` popup swallows Esc keydown in some browsers; the layer also clears the open state on Esc
  keyup so the next Esc closes the panel.
- Clipboard denial in post-submit selects only the email address span inside the fallback paragraph
  and announces `copyFailure`.
- Returning via "Editar datos" keeps the delegated Privacy notice link working over the composer.

## Requirements

- **FR-031**: Contact composer opened from every contact CTA (PRD FR6; UX-DR23, UX-DR25; AD-1, AD-5..AD-9).
- **FR-032**: Privacy notice dialog opened from the footer and from the composer consent link (PRD FR14; UX-DR24; AD-1, AD-3, AD-5, AD-7, AD-8).
- **FR-033**: Contact composer validation, tagged Spanish `mailto:` hand-off, post-submit confirmation and copy fallback, and in-memory draft restore with zero persistence or transmission (PRD FR11–FR14, NFR4; UX-DR23; AD-1, AD-3, AD-5..AD-9).
- **FR-034**: Service card CTA pre-fills the Contact composer via typed `OVERLAY_INPUT` (`serviceId`) with post-hydration hooks and no-JS `#contacto` fallback (PRD FR6, NFR2/4/5; UX-DR13/23/25/30; AD-1, AD-3, AD-5..AD-8, AD-12).
- Out of scope: WhatsApp CTA slot (3.5).

## Key Entities

- **Contact draft**: in-memory `email`, `serviceId`, `consent` signals; never persisted.
- **Layer**: `core/layers` modal registered by ID through `OVERLAY_COMPONENTS`.
- **Contact link builder**: pure `core/contact/contact-links.ts` owning all `mailto:` and `tel:` URLs.

## Success Criteria

- Prerendered HTML has no composer or privacy-dialog markup, no `aria-haspopup`, no `data-contact-cta`
  or `data-privacy-cta`; CSP unchanged; no new dependency; the initial bundle stays below the 500 kB warning.

## Assumptions

- The composer keeps token-styled native controls and is not lazy-loaded while the initial bundle stays
  below 500 kB (measured 486.06 kB raw / 114.16 kB transfer after US15; +3.15 kB raw / +0.49 kB transfer vs. US14).
