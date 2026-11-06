# Tasks: Epic 3, US12 / BMAD Story 3.1 and US13 / BMAD Story 3.2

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
