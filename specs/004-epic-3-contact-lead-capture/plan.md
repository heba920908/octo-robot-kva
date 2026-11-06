# Implementation Plan: Epic 3 — Contact and Lead Capture

**Branch**: `004-epic-3-contact-lead-capture` | **Date**: 2026-11-06 | **Spec**: [spec.md](spec.md)

## Summary

Add the `contact-cta` behavior model, extend `core/layers` with a MatDialog modal path
(`OVERLAY_COMPONENTS`), a `ContactCta` adapter and `ContactDraft`, render `features/contact/contact-composer`,
and wire Header, Hero and Contact CTAs.

## Technical Context

Angular 22 standalone, zoneless, SCSS, Vitest via `npx ng test --watch=false`.
Pattern sources: `service-card-disclosure.behavior.ts` (model), `core/layers/layers.ts` (layers),
`features/contact/contact.ts` (enhanced + adapter).

## Structure

- US12: `behaviors/contact-cta.behavior.ts`, `core/layers/{overlay-components,layers}.ts`,
  `core/contact/{contact-draft,contact-cta}.ts`, `features/contact/contact-composer.*`,
  `features/{header,hero,contact}`, `app.config.ts`, `styles.scss`, `styles/_theme.scss`,
  `scripts/verify-static-build.mjs`.
- US13: `behaviors/privacy-notice.behavior.ts`, `core/layers/{overlay-components,layers}.ts` (frame stack),
  `core/contact/privacy-notice-cta.ts`, `features/privacy/privacy-dialog.*`, `features/footer`,
  `features/contact/contact-composer.*`, `app.config.ts`, `styles.scss`, `scripts/verify-static-build.mjs`.

## Execution order

Model and tests, then layers, then draft and adapter, then composer shell, then CTA wiring, then static checks.

## Constitution check

Layout governed by tokens; behavior model merged before Act; only `core/layers` imports `MatDialog`;
no per-story specs; no new dependencies.
