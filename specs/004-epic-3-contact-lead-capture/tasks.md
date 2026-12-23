# Tasks: Epic 3, US12 / BMAD Story 3.1, US13 / BMAD Story 3.2, US14 / BMAD Story 3.3 and US15 / BMAD Story 3.4

The story is authorized by its approved BMAD story spec. Test first.

## US12 - Contact Composer Opens from Any CTA

- [x] T301 [US12] Test first then add behaviors/contact-cta.behavior.ts/.spec.ts and JSONL flow log (AC2).
- [x] T302 [US12] Test first then add core/layers/overlay-components.ts and the MatDialog path in layers.ts/.spec.ts (AC1).
- [x] T303 [US12] Test first then add core/contact/contact-draft.ts and contact-cta.ts with specs (AC2, AC4).
- [x] T304 [US12] Add features/contact/contact-composer, provider in app.config.ts, panel/scrim styles (AC3).
- [x] T305 [US12] Wire Header, Hero and Contact CTAs and update their specs (AC3).
- [x] T306 [US12] Extend verify-static-build.mjs and template-content.spec.ts; full gates and browser matrix.

| Acceptance | Tasks      |
| ---------- | ---------- |
| AC1        | T302, T306 |
| AC2        | T301, T303 |
| AC3        | T304-T306  |
| AC4        | T303, T306 |

## US13 - Privacy Notice Dialog

- [x] T311 [US13] Test first then add behaviors/privacy-notice.behavior.ts/.spec.ts and JSONL flow log (AC1).
- [x] T312 [US13] Test first then turn core/layers/layers.ts into a frame stack (Privacy notice over Contact composer only) and add the privacy-notice definition to overlay-components.ts (AC3).
- [x] T313 [US13] Test first then add core/contact/privacy-notice-cta.ts with spec (AC1-AC3).
- [x] T314 [US13] Add features/privacy/privacy-dialog, register it in app.config.ts, add .kva-privacy-panel styles (AC2).
- [x] T315 [US13] Wire the Footer link and the composer "Leer el Aviso de privacidad" link and update their specs (AC2, AC3).
- [x] T316 [US13] Extend verify-static-build.mjs and template-content.spec.ts; full gates and browser matrix.

| Acceptance | Tasks      |
| ---------- | ---------- |
| AC1        | T311, T313 |
| AC2        | T314-T316  |
| AC3        | T312, T315 |

## US14 - Compose and Hand Off a Tagged Lead Email

- [x] T321 [US14] Test first then add behaviors/contact-composer.behavior.ts/.spec.ts and JSONL flow log (AC1).
- [x] T322 [US14] Extend core/contact/contact-links.ts/.spec.ts with `isValidLeadEmail` and `buildComposerMailtoLink` with `uiStrings` parity (AC4).
- [x] T323 [US14] Extend core/effects/effects.ts/.spec.ts with `mailto:` `NavigateEffect` (`MAILTO_NAVIGATOR`) and independent `announce()` cancel handle (AC4, AC5).
- [x] T324 [US14] Complete features/contact/contact-composer.{ts,html,scss,spec.ts} with `<form novalidate>`, validation, error summary, `mailto:` submit, post-submit actions and `copy-address` reuse (AC2-AC6).
- [x] T325 [US14] Add features/contact/contact-composer-flow.spec.ts on real `appConfig` providers with NFR4 zero-storage/network checks (AC2-AC6).
- [x] T326 [US14] Refresh spec-kit Epic 3 docs and contracts/contact-composer.md; full gates and browser matrix.

| Acceptance | Tasks      |
| ---------- | ---------- |
| AC1        | T321, T324 |
| AC2        | T324, T325 |
| AC3        | T324, T325 |
| AC4        | T322-T325  |
| AC5        | T323-T325  |
| AC6        | T324-T326  |

## US15 - Service CTA Pre-Fills the Contact Composer

- [x] T331 [US15] Test first then add behaviors/service-cta-prefill.behavior.ts/.spec.ts and JSONL flow log (AC1).
- [x] T332 [US15] Add `ContactComposerInput`, `OverlayInputs`, `OverlayInput`, `OVERLAY_INPUT` in core/layers/overlay-components.ts, child `Injector` in layers.ts/.spec.ts and `LayerEffect.input` forwarding in core/effects/effects.ts/.spec.ts (AC1).
- [x] T333 [US15] Coordinate `service-cta-prefill` + `contact-cta` in core/contact/contact-cta.ts/.spec.ts (AC1, AC2).
- [x] T334 [US15] Inject optional `OVERLAY_INPUT` in features/contact/contact-composer.ts/.spec.ts to apply valid `serviceId` before creating `pristine` state (AC2, AC3).
- [x] T335 [US15] Enhance features/services/services.{ts,html,spec.ts} with hydration-gated CTA attributes, `ContactCta.listen(host)` cleanup, 5th-service and no-JS tests (AC2, AC4).
- [x] T336 [US15] Extend features/contact/contact-composer-flow.spec.ts with end-to-end Service pre-fill, edit, Header reopen, Privacy stack, `mailto:` and NFR4 checks (AC2, AC3).
- [x] T337 [US15] Extend scripts/verify-static-build.mjs and template-content.spec.ts to reject prerendered `id="service-cta-"`; refresh Epic 3 docs and contracts/service-cta-prefill.md; full gates and browser matrix (AC4).

| Acceptance | Tasks      |
| ---------- | ---------- |
| AC1        | T331-T333  |
| AC2        | T333-T336  |
| AC3        | T334, T336 |
| AC4        | T335, T337 |
