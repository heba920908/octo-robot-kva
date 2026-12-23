---
title: 'Story 3.3: Compose and Hand Off a Tagged Lead Email'
type: 'feature'
created: '2026-12-22'
status: 'done'
route: 'dispatch'
baseline_commit: 'be187305b7d406c5fd8580e7371312002838e48c'
story_key: '3-3-compose-and-hand-off-a-tagged-lead-email'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-3-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-agency-portfolio-2026-10-22/ARCHITECTURE-SPINE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The Contact composer shell from Stories 3.1–3.2 has no validation, `mailto:` hand-off, or post-submit fallback, so Visitors cannot send a tagged quote request.

**Approach:** Add the `contact-composer` behavior model (tests first), extend `core/contact/contact-links.ts` with the tagged Spanish composer `mailto:` builder and `core/effects/effects.ts` with `mailto:` navigation, and finish `ContactComposer` with `<form novalidate>` validation, error summary, `mailto:` hand-off, post-submit actions (`Listo`, `Editar datos`, `Copiar correo`), and draft restore on reopen.

## Boundaries & Constraints

**Always:** Follow `3.3-AC-01..06`, FR11–FR14, NFR4, UX-DR23, AD-1, AD-3, AD-5..AD-9.
- **Model (`src/app/behaviors/contact-composer.behavior.ts`):** Conforms to `BehaviorModel`, id `'contact-composer'`, acceptance `['3.3-AC-01']`, table-driven tests merged before UI (Act gate), JSONL log to `.agents/workspace/bmad/2026-12-22/3-3/contact-composer.jsonl`. States: `pristine`, `editing`, `field-error`, `submitted`; covers `edit`, `blur`, `submit`, `edit-again`, `reopen`. Email format: trimmed non-empty matching `^[^\s@]+@(?:[^\s@.]+\.)+[^\s@.]{2,}$`; Service in known IDs; consent `true`. Blur validates only edited (`dirty`) fields without moving focus. Invalid submit enters `field-error` and emits `[focus <first invalid id>, announce <summary>]`. Valid submit enters `submitted` and emits `[navigate { href: mailto }, focus 'composer-post-submit-heading']`. `edit-again` returns to `editing` with `[focus 'composer-email']`. `reopen` resets to `pristine` (never `submitted`) keeping draft values. Unsupported/malformed pairs return `null`.
- **Link builder (`src/app/core/contact/contact-links.ts`):** Sole `mailto:` owner (AD-9). Add `isValidLeadEmail` and `buildComposerMailtoLink({ to, service, email, subject?, body? })` producing `mailto:proyectos1@kvainstalaciones.mx` with subject `"[kvainstalaciones.mx] {servicio}"` and body `"Hola, kVA:\r\nMe interesa: {servicio}\r\nMi correo: {email}"`, normalizing `\r?\n` to `\r\n`, encoding with `encodeURIComponent` (`%0D%0A`).
- **Effects (`src/app/core/effects/effects.ts`):** Keep the closed 6-kind union. Extend `NavigateEffect` with `{ kind: 'navigate'; readonly href: string }` (`mailto:` only via testable hook, no history push). Return a cancel handle from `announce()` so composer live timers do not disturb `Contact`.
- **Form UI (`src/app/features/contact/contact-composer.{ts,html,scss}`):** Keep token-styled native controls (human decision; preserves < 500 kB bundle). Use `<form novalidate>`, `aria-required="true"`, never-disabled `"Abrir mi correo"` (`button-primary-on-light`). Errors set `aria-invalid="true"`, `aria-describedby` = hint then error ID only when present, `--kva-color-danger` outline, `--kva-component-text-field-error-*`, and `mat-icon svgIcon="error"`. Persistent polite `<p role="status" aria-atomic="true">` announces `errorSummarySingle` (`"Revisa 1 campo: {lista}."`) or `errorSummaryPlural` (`"Revisa {n} campos: {lista}."`) using `emailLabel`, `serviceLabel`, `footerPrivacy`. All copy via `ContentFacade.format`; zero template literals.
- **Post-submit UI:** Keep header (`h2` + `Cerrar`), swap form for `<h3 id="composer-post-submit-heading" tabindex="-1" aria-describedby="composer-post-submit-fallback">` + `check` icon (`--kva-component-composer-success-*`), verbatim `postSubmitFallback` wrapping `site.contact.email` in `<span #fallbackEmail>` (split in TS), and full-width actions: `Listo` (`button-primary-on-light`, calls `ContactCta.close()`), `Editar datos` (`button-secondary`, dispatches `edit-again`), and `Copiar correo` (`button-text`, `copy` icon, `aria-label="Copiar correo {address}"`, reuses `copy-address` + persistent `<span role="status" aria-atomic="true">` with `--kva-component-copy-status-on-light-*`).
- **Privacy (NFR4, AD-6):** Zero network requests, cookies, `localStorage`, or `sessionStorage`.

**Never:** Service CTA pre-fill / overlay inputs (3.4); WhatsApp (3.5); migrating fields to `MatFormField`/`MatCheckbox`; disabling submit; building `mailto:` outside `contact-links.ts`; persisting drafts; new dependencies; commit/push by implementer.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
| --- | --- | --- | --- |
| Pristine / reopen | Empty or filled draft | Filled form (never post-submit), no errors, focus `#composer-email` | Unknown `serviceId` shows empty option |
| Blur without edit | Focus + blur untouched field | No inline error | `null` transition |
| Blur after edit | Type `"ana@"`, blur email | Inline error, `aria-invalid="true"`, `aria-describedby="composer-email-hint composer-email-error"`, focus stays | Valid edit clears error |
| Invalid submit | 1–3 invalid fields | All invalid fields flagged; focus first invalid; polite singular/plural summary | Submit stays enabled |
| Valid submit | Valid trimmed email, known service, consent `true` | Navigates to encoded `mailto:` (`%0D%0A`), swaps to post-submit, focus `#composer-post-submit-heading` | Zero network/storage |
| Post-submit Listo | Click `Listo` | Closes via `ContactCta.close()`, restores invoker focus | Reopen shows filled form |
| Post-submit Editar | Click `Editar datos` | Restores filled form, focuses `#composer-email` | Privacy link works over composer |
| Post-submit Copy | Click `Copiar correo` | Clipboard ok: clear → `"Copiado"` (100 ms) → clear (2500 ms); fail: select `#fallbackEmail` + `copyFailure` | Selection fallback |
| Malformed model | Bad event/state/field | `transition()` returns `null` | Zero effects applied |

</frozen-after-approval>

## Code Map

- `src/app/behaviors/contact-composer.behavior.ts` (+ `.spec.ts`) -- NEW: pure model + table-driven tests + JSONL log.
- `src/app/behaviors/copy-address.behavior.ts` -- REUSE for post-submit copy.
- `src/app/core/contact/contact-links.ts` (+ `.spec.ts`) -- EXTEND with `isValidLeadEmail` and `buildComposerMailtoLink`.
- `src/app/core/effects/effects.ts` (+ `.spec.ts`) -- EXTEND `NavigateEffect` (`mailto:`) and `announce()` cancel handle.
- `src/app/features/contact/contact-composer.{ts,html,scss,spec.ts}` -- COMPLETE validation, submit, post-submit, copy, styles.
- `src/app/features/contact/contact-composer-flow.spec.ts` -- NEW: real-provider (`appConfig`) full-flow & NFR4 test.
- `src/app/core/content/ui-strings.content.ts`, `src/app/core/icons/icons.ts` -- REUSE existing strings & icons (`error`, `check`, `copy`, `close`).
- `specs/004-epic-3-contact-lead-capture/{spec,plan,tasks}.md` + `contracts/contact-composer.md` -- UPDATE for US14 / BMAD 3.3 + deferred Story 3.2 spec-kit cleanup.

## Tasks & Acceptance

**Execution:**

- [x] `src/app/behaviors/contact-composer.behavior.ts` + `.spec.ts` -- model, table-driven tests, JSONL flow log (Act gate, `3.3-AC-01`).
- [x] `src/app/core/contact/contact-links.ts` + `.spec.ts` -- `isValidLeadEmail`, `buildComposerMailtoLink`, parity with `uiStrings` (`3.3-AC-04`).
- [x] `src/app/core/effects/effects.ts` + `.spec.ts` -- `mailto:` `NavigateEffect` + `announce()` cancel handle (`3.3-AC-04`, `3.3-AC-05`).
- [x] `src/app/features/contact/contact-composer.{ts,html,scss,spec.ts}` -- form validation, summary, submit, post-submit, copy (`3.3-AC-02..06`).
- [x] `src/app/features/contact/contact-composer-flow.spec.ts` -- real-provider end-to-end flow + zero storage/network checks (`3.3-AC-02..06`, NFR4).
- [x] `specs/004-epic-3-contact-lead-capture/*` -- US14 docs + deferred Story 3.2 cleanup; full gates, browser matrix, bundle delta.

**Acceptance Criteria:**

- Given `contact-composer`, when tests run, then `pristine`, `editing`, `field-error`, `submitted`, `edit-again`, `reopen`, and `null` transitions pass and the adapter applies non-null results once and `null` none (`3.3-AC-01`).
- Given invalid/missing fields, when blurred after edit or submitted, then Spanish errors render with `aria-invalid`, `aria-describedby` (hint then error), danger border and `error` icon, submit stays enabled, focus moves to first invalid field, and polite summary announces (`3.3-AC-02`, `3.3-AC-03`).
- Given valid inputs, when submitted, then `buildComposerMailtoLink` builds the `%0D%0A`-encoded tagged `mailto:`, browser navigates to it, and nothing transmits or persists (`3.3-AC-04`).
- Given post-submit state, then focus lands on `<h3 id="composer-post-submit-heading" tabindex="-1">` described by fallback text; `Listo` closes; `Editar datos` restores form focusing `#composer-email`; `Copiar correo` copies or selects with live status (`3.3-AC-05`).
- Given reopen after edit or submit, then in-memory draft restores into the filled form, never post-submit (`3.3-AC-06`).

## Implementation Notes

- Production bundle delta vs. baseline `be18730` (`463.52 kB` raw / `110.08 kB` transfer): initial total **482.91 kB raw** (+19.39 kB) / **113.67 kB transfer** (+3.59 kB), staying below the 500 kB warning budget.
- Style budget justification (Constitution Principle VI): `contact-composer.scss` trimmed from 5.14 kB to **4.97 kB** (972 B above the 4.00 kB warning, well under the 8.00 kB error limit) because one component encapsulates both the full validated quote form and the post-submit confirmation + copy-status UI using descriptive `--kva-component-*` custom properties under Angular emulated view encapsulation.
- JSONL behavior-flow log written to `.agents/workspace/bmad/2026-12-22/3-3/contact-composer.jsonl`.
- Verification after review patches: `prettier --check` clean; 41/41 test files (**930/930 tests**) pass (`images.content.spec.ts` hit the known 5 s parallel timeout and passed 16/16 standalone in 3.95 s); `tokens:check`, `build:pages`, `verify:static` pass; Playwright matrix on `preview:pages` passed with zero console/CSP/hydration/network/storage issues. Preview server stopped.

## Spec Change Log

## Review Triage Log

| # | Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- | --- |
| 1 | `Contact` still calls global `clearAnnounceTimers()` and discards `EffectRunner.announce()` cancel handle (blind, edge, gap) | high | patch | `contact.ts:84,104,123` cancels all active `EffectRunner` announcements across components when `Contact` copies or destroys; fix to store/cancel its own handle + concurrent isolation test. |
| 2 | Dangling `aria-describedby="composer-intro"` on `role="dialog"` in post-submit state (blind, edge) | medium | patch | `contact-composer.html` placed `#composer-intro` inside `@if (!submitted())` while `MODAL_LAYERS['contact-composer']` references it; keep `#composer-intro` mounted with `[hidden]="submitted()"`. |
| 3 | Stale error summary remains visible while fixing a subset of invalid fields, and clearing on leaving `field-error` is untested (blind, edge, gap) | medium | patch | `dispatchComposer` cleared `errorSummary` only when `kind !== 'field-error'`, leaving `"Revisa 3 campos..."` visible after fixing 2 fields; also clear on `event.type === 'edit'` and assert clearing in specs. |
| 4 | Post-submit copy failure message renders in success green (blind) | medium | patch | `.composer-copy-status` always used `--kva-color-success`; add failure modifier class styled with `--kva-component-text-field-error-text-color` (`--kva-color-danger`). |
| 5 | Stale async clipboard copy promise after `Editar datos` + resubmit can corrupt new post-submit state (edge) | medium | patch | `runCopyEffect` checked only `this.destroyed || !this.submitted()`; add monotonic `copyToken` invalidated in `resetCopyStatus()` and on each new copy. |
| 6 | Dual draft sources (`ContactDraft` vs `state().draft`) diverge if `ContactDraft` updates while composer is open (blind) | medium | patch | Template bound to `ContactDraft` while `onBlur`/`onSubmit` validated `state().draft`; sync `state` when external `ContactDraft` changes and verify submit uses updated `serviceId`. |
| 7 | Overly permissive `isMailtoHref` (no `@`, allows control chars) and missing CR/LF / runtime-type guards in `buildComposerMailtoLink` (blind, edge) | medium | patch | Tighten `isMailtoHref` in `effects.ts` and `contact-composer.behavior.ts` (with parity test), reject `\r`/`\n` in `subject`, and guard non-string `subject`/`body` in `contact-links.ts`. |
| 8 | Default `MAILTO_NAVIGATOR` factory (browser `location.href` & SSR guard) has zero test coverage (blind, gap) | medium | patch | All tests overrode `MAILTO_NAVIGATOR`; add browser and server-platform tests in `effects.spec.ts`. |
| 9 | Dirty-field blur validation for `service` and `consent` unverified in `ContactComposer` (blind, gap) | medium | patch | Deleting `if (field === 'service')` in `onBlur` or `(blur)` bindings passed all tests; add component tests for dirty `service` and `consent` blur + clear-on-edit. |
| 10 | `ContactComposer` destroy cleanup and `Editar datos` -> re-submit copy-status reset unverified against active timers/promises (blind, gap) | medium | patch | Destroy test had no active timers and flow test never checked copy status after re-submit; add active-timer/deferred-copy destroy and re-submit tests. |
| 11 | Invalid consent checkbox loses danger outline on `:focus-visible` (blind) | low | patch | `.composer-check:focus-visible` replaced `.composer-check--invalid` outline; add `box-shadow` danger ring so both danger state and copper focus ring remain visible. |
| 12 | Empty `.composer-summary` / `.composer-copy-status` reserve dead flex gap (blind) | low | patch | Use conditional top margin when non-empty (keeping live regions mounted) and zero container gap. |
| 13 | `contact-composer.scss` at 5.14 kB exceeds 4 kB warning budget without trimming or justification (blind) | low | patch | Consolidate/trim redundant SCSS rules toward < 4 kB or record explicit justification in Implementation Notes per Constitution Principle VI. |
| 14 | Fragile `postSubmitFallback` split if email missing from string (blind, edge) | low | patch | Fallback to selecting `#composer-post-submit-fallback` if `fallbackAddress` is empty and assert `postSubmitFallback` contains `site.contact.email`. |
| 15 | Missing invariants in `contact-composer.behavior.ts`: `isKnownServiceIds` accepts `[]`; `isValidState` does not validate `submitted` draft (blind) | low | patch | Require `value.length > 0` in `isKnownServiceIds` and valid draft fields for `submitted` state. |
| 16 | Leaked `navigator.clipboard` descriptor in composer specs & email whitespace trimming test (blind) | low | patch | Restore original `navigator.clipboard` descriptor in `afterEach` and test `onSubmit` trimming from `ContactDraft`. |
| 17 | Corrupted Markdown list wrapping in `specs/004-epic-3-contact-lead-capture/contracts/contact-composer.md` (blind) | low | patch | Fix mid-sentence `- \`error\` icon` / `- \`check\` icon` breaks and reference `.agents/workspace/bmad/2026-12-22/3-3/contact-composer.jsonl` in `spec.md`. |
| 18 | `ContactComposer.onSubmit` duplicates validation branching outside behavior model (blind) | false | rejected | `<form>` is unmounted when `submitted()` is true, and `onSubmit` calls the model's own exported `validateComposerDraft` solely to format localized `ContentFacade` strings before `contactComposer.transition()` decides state and effects. |
| 19 | `ContactComposer.runComposerEffect` ignores `EffectRunner.navigate` returning `false` / `MAILTO_NAVIGATOR` SSR boolean return (blind, edge) | low | rejected | Composer is browser-only (`OVERLAY_COMPONENTS` opens post-hydration) and `buildComposerMailtoLink` + model `isMailtoHref` guarantee a valid `mailto:`; changing `MAILTO_NAVIGATOR`'s signature adds public surface and rollback branching for an undemonstrated failure. |
| 20 | Re-entrant `cancel()` inside `setLiveText` in `EffectRunner.announce()` could schedule orphaned `holdId` (edge) | low | rejected | `setLiveText` only calls `signal.set(text)` across all callers; unlikely in everyday use and fix adds a re-entrancy guard for an undemonstrated condition. |

## Design Notes

- `contact-composer.behavior.ts` stays dependency-free (only `BehaviorModel`) and mirrors `isValidLeadEmail` in `contact-links.ts`, verified identical in tests.
- `ContactComposer` splits `postSubmitFallback` around `site.contact.email` in TS to avoid template literals while letting `selectElementText` select only the address on copy failure.

## Verification

**Commands:**

- `npx prettier --check src scripts content specs` -- expected: clean
- `npx ng test --watch=false` -- expected: all tests pass
- `npm run tokens:check && npm run build:pages && npm run verify:static` -- expected: pass; initial bundle < 500 kB; record delta

**Manual checks:**

- Pages preview (Playwright, free port) at 360, 767, 768, 1440 + no-JS: pristine, blur-after-edit, invalid submit focus/summary, valid `mailto:` + post-submit (`Copiar correo`, `Editar datos`, `Listo`), reopen draft restore, stacked Privacy notice, zero console/CSP/hydration/network/storage issues. Stop server afterward.
