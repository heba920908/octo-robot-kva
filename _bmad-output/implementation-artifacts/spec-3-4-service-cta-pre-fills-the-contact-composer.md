---
title: 'Story 3.4: Service CTA Pre-Fills the Contact Composer'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
baseline_commit: '62102ab5abeb1fb15fab17ac1fe5ed0d1132a8e3'
story_key: '3-4-service-cta-pre-fills-the-contact-composer'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-3-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-agency-portfolio-2026-10-22/ARCHITECTURE-SPINE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Service card CTAs in `#servicios` still act only as `#contacto` jump links when JS is enabled, so Visitors cannot open the Contact composer with that Service pre-selected.

**Approach:** Add the `service-cta-prefill` behavior model (tests first), add typed `OVERLAY_INPUT` / `ContactComposerInput` plumbing to `core/layers` and `core/effects`, coordinate Service pre-fill in `ContactCta`, apply it on `ContactComposer` init, and enhance `Services` CTAs post-hydration while preserving the no-JS `#contacto` fallback.

## Boundaries & Constraints

**Always:** Honor `3.4-AC-01..04`, FR6, NFR2/4/5, UX-DR13/23/25/30, AD-1/3/5–8/12.
- **Model (`service-cta-prefill`):** Pure `BehaviorModel`, acceptance `['3.4-AC-01']`, tests merged before UI (Act gate), JSONL log at `.agents/workspace/bmad/2026-12-23/3-4/service-cta-prefill.jsonl`. Export `serviceCtaInvokerId(id)` → `` `service-cta-${id}` ``. States: `closed` | `open` (`serviceId`). Events: `open-from-service` (`serviceId`, `knownServiceIds`), `close-button`, `escape` (`selectOpen`), `scrim`, `back`. Require non-empty `knownServiceIds` containing `serviceId` (slug, AD-12). Open emits `[layer open 'contact-composer' { input: { serviceId } }]`; close/scrim/escape (`selectOpen: false`) emit `[layer close, focus serviceCtaInvokerId(state.serviceId)]`; `back` emits `[focus ...]`; invalid/unsupported pairs return `null`.
- **Overlay input:** Define `ContactComposerInput` (`{ readonly serviceId?: string }`), `OverlayInputs`, `OverlayInput`, and `OVERLAY_INPUT` in `overlay-components.ts` (AD-1). Keep `layers.ts` the sole `@angular/material/dialog` importer (AD-5). `LayerController.open(overlay, input?)` passes a child `Injector` providing `OVERLAY_INPUT` when `input !== undefined`. Extend `LayerEffect` open branch with `input?: OverlayInput` and forward in `EffectRunner.layer`.
- **Adapter & Composer:** `ContactCta` coordinates both `contact-cta` and `service-cta-prefill`: `[data-contact-cta="service"]` plain clicks read `cta.dataset['serviceId']`, close `MobileMenu` first if open, call `requestServicePrefill(serviceId)`, and roll back on refused layer; `close()`, `onBack`, `onDismiss` route to whichever model is open. `ContactComposer` injects optional `OVERLAY_INPUT`; if `serviceId` is known, calls `draft.setServiceId(input.serviceId)` before creating `pristine` state (keeping `email`/`consent`, focusing `#composer-email`); absent/unknown input preserves `ContactDraft`.
- **Services CTA & Privacy:** Prerender `<a class="service-cta" href="#contacto">{{ service.cta || quoteLabel }}</a>` with zero JS hooks. After `enhanced()`, bind `id="service-cta-<id>"`, `data-contact-cta="service"`, `data-service-id="<id>"`, `aria-haspopup="dialog"`, and register `ContactCta.listen(host)` with destroy cleanup. Content-only 5th Service works automatically (NFR5). Zero network, cookies, or storage (NFR4).

**Never:** Project detail / replace-history pre-fill (Story 4.5); WhatsApp (Story 3.5); `@angular/material/dialog` outside `layers.ts`; cross-feature imports; hardcoded Service IDs; `(click)` bindings; prerendering `aria-haspopup`, `data-contact-cta`, or `id="service-cta-*"`; new dependencies; commit/push by implementer.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Outcome | Error Handling |
| --- | --- | --- | --- |
| Service CTA click | Plain click on Service A CTA | Opens composer with `{ serviceId: A }`, A selected, focus `#composer-email` | Unknown/missing ID → `null`, native `#contacto` |
| Change + Header reopen | Pre-filled A → pick B → close → Header CTA | Reopens with B selected; close focuses `#header-cta` | N/A |
| Existing draft / post-submit | Draft (`email`, `consent`, A) or post-submit → Service B CTA | Opens `pristine` filled form (never post-submit) with B, `email`/`consent` intact | N/A |
| Close / dismiss | `Cerrar`, `Listo`, Esc (`selectOpen: false`), scrim, Back | Closes composer; focus returns to `#service-cta-<originatingId>` | Esc `selectOpen: true` → `null` |
| Privacy stack | Privacy notice open/close over pre-filled composer | Draft & Service intact; composer close focuses `#service-cta-<originatingId>` | N/A |
| Modified / no-JS | Modifier/middle click or JS off | Native `#contacto` jump; prerender has no dialog hooks | N/A |
| Refused / Mobile menu | Open while overlay active or Mobile menu open | Menu closes first; refused layer rolls back state, draft untouched | Zero stale state |
| Malformed model | Unknown ID, empty `knownServiceIds`, invalid state/event | `transition()` returns `null` | Zero effects applied |

</frozen-after-approval>

## Code Map

- `src/app/behaviors/service-cta-prefill.behavior.{ts,spec.ts}` -- NEW: pure model, `serviceCtaInvokerId`, matrix tests, JSONL log.
- `src/app/core/layers/overlay-components.ts` -- EXTEND: `ContactComposerInput`, `OverlayInputs`, `OverlayInput`, `OVERLAY_INPUT`; reuse `MODAL_LAYERS['contact-composer'].autoFocus` (`#composer-email`).
- `src/app/core/layers/layers.{ts,spec.ts}` -- EXTEND: `open(overlay, input?)` child `Injector`; keep AD-5 boundary spec (`layers.spec.ts:648`).
- `src/app/core/effects/effects.{ts,spec.ts}` -- EXTEND: `LayerEffect` open `input?: OverlayInput` forwarded in `EffectRunner.layer`.
- `src/app/core/contact/contact-cta.{ts,spec.ts}` -- EXTEND: coordinate `service-cta-prefill` + `contact-cta` (`listen`, `requestServicePrefill`, `close`, `onBack`, `onDismiss`); reuse `isPlainClick`, `MobileMenu`, `ContentFacade`.
- `src/app/features/contact/contact-composer.{ts,spec.ts}` + `contact-composer-flow.spec.ts` -- EXTEND: optional `OVERLAY_INPUT` init pre-fill + real-provider flow tests; reuse `ContactDraft` & `knownIds`.
- `src/app/features/services/services.{ts,html,spec.ts}` -- EXTEND: hydration-gated CTA attrs + `ContactCta.listen(host)` in `afterNextRender`; preserve mobile toggles & zero `(click)` check (`services.spec.ts:432`).
- `scripts/verify-static-build.mjs` (`L229`) + `src/app/core/content/template-content.spec.ts` -- EXTEND: reject prerendered `id="service-cta-"`.
- `specs/004-epic-3-contact-lead-capture/{spec,plan,tasks}.md` + `contracts/service-cta-prefill.md` -- UPDATE: US15 / BMAD 3.4.

## Tasks & Acceptance

**Execution:**

- [x] `src/app/behaviors/service-cta-prefill.behavior.{ts,spec.ts}` -- implement model, matrix tests, JSONL log (Act gate, `3.4-AC-01`).
- [x] `src/app/core/layers/{overlay-components.ts,layers.ts,layers.spec.ts}` + `src/app/core/effects/effects.{ts,spec.ts}` -- add `OVERLAY_INPUT` & `LayerEffect.input` (`3.4-AC-01`).
- [x] `src/app/core/contact/contact-cta.{ts,spec.ts}` -- wire `service-cta-prefill` adapter & interaction tests (`3.4-AC-01`, `3.4-AC-02`).
- [x] `src/app/features/contact/contact-composer.{ts,spec.ts}` -- apply valid `OVERLAY_INPUT.serviceId` on init (`3.4-AC-02`, `3.4-AC-03`).
- [x] `src/app/features/services/services.{ts,html,spec.ts}` -- hydration-gated CTA attrs, `ContactCta.listen(host)`, 5th-service & no-JS tests (`3.4-AC-02`, `3.4-AC-04`).
- [x] `src/app/features/contact/contact-composer-flow.spec.ts` -- end-to-end pre-fill, edit, Header reopen, Privacy stack, `mailto:` & NFR4 tests (`3.4-AC-02`, `3.4-AC-03`).
- [x] `scripts/verify-static-build.mjs`, `template-content.spec.ts`, `specs/004-epic-3-contact-lead-capture/*` -- anchor-scoped static guard for Service CTA hooks, US15 docs & full gates (`3.4-AC-04`).

**Acceptance Criteria:**

- Given `service-cta-prefill` and `ContactCta`, when tests run, then typed `serviceId` pre-fill, dismiss/back, and `null` transitions pass and the adapter applies non-null results once (`3.4-AC-01`).
- Given JS enabled, when activating any Service CTA, then the composer opens with that Service selected and `#composer-email` focused, allows changing Service, and restores focus to that CTA on close (`3.4-AC-02`).
- Given prior Service pre-fill/edit/submit, when reopened from Header/Hero/Contact CTA, then the last Service is kept; from another Service CTA, that Service replaces `serviceId` keeping `email`/`consent` (`3.4-AC-03`).
- Given JS disabled or prerendered HTML, then every Service CTA remains `<a class="service-cta" href="#contacto">` with no dialog hooks (`3.4-AC-04`).

## Implementation Notes

- Production bundle delta vs. baseline `62102ab` (`482.91 kB` raw / `113.67 kB` transfer): initial total **486.06 kB raw** (+3.15 kB) / **114.16 kB transfer** (+0.49 kB), staying below the 500 kB warning budget.
- JSONL behavior-flow log written to `.agents/workspace/bmad/2026-12-23/3-4/service-cta-prefill.jsonl`.
- Verification: `npx prettier --check src scripts content specs` clean; `npx ng test --watch=false` hit two image-test timeouts under default concurrency, and all 42 test files (**999/999 tests**) passed with `--runner-config .agents/workspace/playwright/story-3-4-vitest.config.mjs` (two workers); `tokens:check`, `build:pages`, `verify:static` pass; Playwright matrix on development and `preview:pages` at 360, 768, 1440 + no-JS passed with zero console/CSP/hydration/network/storage issues. Both servers stopped.
- Spec-kit Epic 3 analysis: four requirements mapped to 25 tasks; no critical issues or constitution conflicts. The Epic summary still describes implemented 3.4 as a later story (minor wording only).

## Spec Change Log

## Review Triage Log

| Reviewer / finding | Verdict | Evidence and route |
| --- | --- | --- |
| Blind / Edge: invalid Service closes Mobile menu | false | `requestServicePrefill` closes the menu before the model, as explicitly required for Service CTA requests; an invalid ID still leaves the native anchor unprevented and never opens/mutates the composer. No reachable launch Service is invalid. |
| Blind / Edge / Verification: static `data-service-id` gap | medium | The service article legitimately has `data-service-id`; the existing global regex does not detect the same hook on a Service CTA anchor. Patch an anchor-scoped guard and contamination test. |
| Blind: generic overlay input typing | false | The approved `open(overlay, input?)` interface takes `OverlayInput`; callers with no input are unchanged and no current caller passes composer input to a different overlay. No reachable bad outcome. |
| Blind: fabricated Service anchors in flow | low | The existing flow tests manually create Service anchors; an actual Services component is covered separately but their combined integration is not. Group with fifth-Service gap; add a real-provider rendered-Services flow. |
| Blind: Hero/Contact reopen lacks direct flow | low | Existing adapter tests cover all sources and composer state is shared, but the Story 3.4 matrix explicitly names those sources and no real flow currently verifies preserved selection for them. Patch focused flow assertions. |
| Blind / Verification: fifth Service mocked | medium | The Services test mocks `requestServicePrefill`; if content-driven known IDs regress to launch-only IDs, that test still passes. Group with fabricated-anchor finding and patch a real fifth-Service CTA flow. |
| Blind: real Esc/scrim focus tests | low | Existing adapter tests assert both effects but mock `EffectRunner`; real Back is tested. Add focused real-provider Esc/scrim checks for the matrix. |
| Blind: sprint status mismatch | false | Story 3.4 was `in-progress` while implementation ran; the workflow's presentation step syncs it to `review` after review, matching the spec's `in-review` state. |
| Blind: default suite timing | medium | The default full run failed in pre-existing image content/generator suites under contention; all 995 pass with two workers. `images.content.spec.ts` already has a deferred entry; append a separate note for the generator's 30 s timeout. Defer, not a Story 3.4 regression. |
| Blind: AGENTS browser example only logs | low | The pre-existing unstaged agent-instruction example reports failures without assertions; the instruction says agent-context changes are deferred, so append an entry without editing it. |

## Design Notes

- Applying `OVERLAY_INPUT.serviceId` inside `ContactComposer` init guarantees a refused open never mutates `ContactDraft` and keeps `layers.ts` the sole `@angular/material/dialog` importer (AD-1, AD-5, AD-12).
- `open-from-service` keeps `service-cta-prefill` extensible for Story 4.5 (`open-from-project`).

## Verification

**Commands:**

- `npx prettier --check src scripts content specs` -- expected: clean
- `npx ng test --watch=false` -- expected: all tests pass
- `npm run tokens:check && npm run build:pages && npm run verify:static` -- expected: pass; initial bundle < 500 kB; record delta

**Manual checks:**

- Pages preview (Playwright) at 360, 768, 1440 + no-JS: Service 1 CTA pre-fills & focuses `#composer-email` → change to Service 2 → close focuses Service 1 CTA → Header CTA keeps Service 2 → Service 3 CTA replaces selection keeping draft → Privacy stack → submit tagged `mailto:` → no-JS jumps to `#contacto`. Zero console/CSP/hydration/network/storage issues. Stop server afterward.
