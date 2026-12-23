# Implementation Plan: Epic 3 — Contact and Lead Capture

**Branch**: `004-epic-3-contact-lead-capture` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

## Summary

Deliver Epic 3 lead-capture overlays incrementally on top of `core/layers`: `contact-cta` and the
composer shell (US12 / 3.1), stacked `privacy-notice` dialog from footer and composer (US13 / 3.2),
`contact-composer` validation, tagged Spanish `mailto:` hand-off, post-submit fallback and
in-memory draft restore (US14 / 3.3), and `service-cta-prefill` typed overlay input pre-fill from
Service card CTAs (US15 / 3.4).

## Technical Context

Angular 22 standalone, zoneless, SCSS, Vitest via `npx ng test --watch=false`.
Pattern sources: `service-card-disclosure.behavior.ts` and `copy-address.behavior.ts` (models),
`core/layers/layers.ts` (layers), `features/contact/contact.ts` (enhanced + adapter + copy status).

## Structure

- US12: `behaviors/contact-cta.behavior.ts`, `core/layers/{overlay-components,layers}.ts`,
  `core/contact/{contact-draft,contact-cta}.ts`, `features/contact/contact-composer.*`,
  `features/{header,hero,contact}`, `app.config.ts`, `styles.scss`, `styles/_theme.scss`,
  `scripts/verify-static-build.mjs`.
- US13: `behaviors/privacy-notice.behavior.ts`, `core/layers/{overlay-components,layers}.ts` (frame stack),
  `core/contact/privacy-notice-cta.ts`, `features/privacy/privacy-dialog.*`, `features/footer`,
  `features/contact/contact-composer.*`, `app.config.ts`, `styles.scss`, `scripts/verify-static-build.mjs`.
- US14: `behaviors/contact-composer.behavior.ts`, `core/contact/contact-links.ts`
  (`isValidLeadEmail`, `buildComposerMailtoLink`), `core/effects/effects.ts` (`mailto:`
  `NavigateEffect` + `MAILTO_NAVIGATOR`, `announce()` cancel handle),
  `features/contact/contact-composer.{ts,html,scss,spec.ts}`,
  `features/contact/contact-composer-flow.spec.ts`.
- US15: `behaviors/service-cta-prefill.behavior.ts`, `core/layers/{overlay-components,layers}.ts`
  (`ContactComposerInput`, `OverlayInputs`, `OverlayInput`, `OVERLAY_INPUT`, child `Injector`),
  `core/effects/effects.ts` (`LayerEffect` open `input`), `core/contact/contact-cta.ts`,
  `features/contact/contact-composer.ts`, `features/services/services.{ts,html,spec.ts}`,
  `features/contact/contact-composer-flow.spec.ts`, `scripts/verify-static-build.mjs`.

## Execution order

For each story: behavior model and table-driven tests + JSONL flow log (Act gate), then core
primitives (`layers`, `contact-links`, `effects`), then feature UI and unit/flow specs, then
static checks and Playwright browser matrix.

## Constitution check

Layout governed by tokens and schemas; behavior models merged before Act; only `core/layers`
imports `MatDialog`; only `core/contact/contact-links.ts` builds `mailto:`/`tel:` URLs; zero
persistence or network transmission; no per-story specs; no new dependencies.
