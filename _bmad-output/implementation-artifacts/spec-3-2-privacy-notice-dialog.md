---
title: 'Story 3.2: Privacy Notice Dialog'
type: 'feature'
created: '2026-11-06'
status: 'done'
route: 'dispatch'
baseline_commit: '123dcdb32fe094fac89c97f7922f843670ba2e89'
story_key: '3-2-privacy-notice-dialog'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-3-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-agency-portfolio-2026-10-22/ARCHITECTURE-SPINE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The footer "Aviso de privacidad" link only jumps to the in-flow `#aviso`, the composer has no way to read the notice, and `core/layers` allows only one overlay at a time, so the notice cannot open over the composer.

**Approach:** Add a `privacy-notice` behavior model (tests first), let `core/layers` hold the one permitted stack (Privacy notice over Contact composer), add a `PrivacyDialog` component registered under `privacy-notice`, and open it from the footer link and from a new composer "Leer el Aviso de privacidad" link after hydration. Without JS the footer link keeps jumping to `#aviso`.

## Boundaries & Constraints

**Always:** Follow Story 3.2 ACs (3.2-AC-01..03), UX-DR24, AD-1, AD-5, AD-7. Model `src/app/behaviors/privacy-notice.behavior.ts`, id `privacy-notice`, acceptance `['3.2-AC-01']`; its table-driven tests merge before adapter/UI. State `{kind:'closed'}` | `{kind:'open', source}`; sources `footer`, `composer`. Events `open{source}`, `close-button`, `escape`, `scrim`, `back`. Open returns `[layer open privacy-notice]`; button/escape/scrim return `[layer close privacy-notice, focus <invoker id>]`; `back` returns `[focus <invoker id>]`; open-while-open, close-while-closed, unknown or malformed input return `null`. Invoker ids: `footer-privacy-link`, `composer-privacy-link`.
`core/layers` keeps a stack. The only permitted stack is `privacy-notice` over `contact-composer`; any other second overlay is refused. Opening over the composer pushes one more history entry and marks the composer's overlay elements `inert` (the page is already inert); the notice has its own scrim. Back, Esc, scrim and Cerrar close only the topmost, release only its inert, and leave the composer open with its draft intact. Esc and the select guard act only for the topmost. `active()` returns the topmost overlay. The menu path and the composer path behave as before.
`PrivacyDialog` (`features/privacy`) renders the privacy Content doc via `ContentFacade.privacy`: paper surface, an `h2` title, a body with `tabindex="0"` labeled by the title, and a sticky "Cerrar" bar (`overlayClose`, secondary button). Width ≤ `--kva-component-privacy-notice-width` at ≥ 768 px, full-screen below. Focus lands on the body on open. `OVERLAY_COMPONENTS` gains `privacy-notice`, still provided only in `app.config.ts`. The adapter is a root service in `core/contact`, delegating clicks on `[data-privacy-cta]` (plain left clicks only, no template `(click)` in prerendered components). The Footer link gets `id`, `data-privacy-cta="footer"` and `aria-haspopup="dialog"` only after hydration and keeps `href="#aviso"`. The composer link `<a href="#aviso" id="composer-privacy-link" data-privacy-cta="composer">` follows the consent row, outside its label. Strings come from `ContentFacade.format` (`consentLink`). Tokens only; no literal colors or private Material classes. Record the production bundle delta.

**Never:** Validation, submit, consent gating, `mailto:` (3.3); Service pre-fill (3.4); WhatsApp (3.5); features importing `MatDialog` or another feature; `pushState`/`replaceState`/`back`/`popstate` outside `core/layers`; new dependencies; any other overlay stack; changing the privacy Content doc; commit/push by the implementer.

## I/O & Edge-Case Matrix

| Scenario                  | Input / State                               | Expected Output / Behavior                                                                        | Error Handling             |
| ------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------- |
| Open from footer          | JS on, closed, plain click                  | Notice opens, one entry, page `inert`, focus on body                                              | Open while open: `null`    |
| Close from footer         | Open via footer                             | Cerrar, Esc, scrim consume the entry; Back does not call `back()`; focus on `footer-privacy-link` | Close while closed: `null` |
| Open over composer        | Composer open, click composer link          | Notice stacks above its own scrim, composer `inert`, second entry                                 | A third overlay is refused |
| Close over composer       | Notice over composer                        | Only the notice closes; focus on `composer-privacy-link`; email, Service and consent unchanged    | N/A                        |
| Back over composer        | Notice over composer                        | Notice closes, composer stays open, entry already consumed                                        | N/A                        |
| Esc with composer beneath | Notice open                                 | Closes only the notice                                                                            | N/A                        |
| Modified click / no JS    | Ctrl/Meta/Shift/middle, or before hydration | Native `#aviso` jump, no dialog                                                                   | N/A                        |
| Malformed                 | Unknown event, missing state, bad source    | `null`                                                                                            | No effects                 |

</frozen-after-approval>

## Code Map

- `src/app/core/layers/layers.ts` (+ spec) -- single-dialog fields (`dialogRef`, `inertElements`, `stopModalListeners`, `selectOpen`) become a stack of frames; `open`, `close`, `onPopState`, `lockPage`/`releasePage`, `trackModalKeys` and the `afterClosed` branch are per frame. The `data-kva-layer` lock follows the topmost. Keep the menu path and the history queue untouched.
- `src/app/core/layers/overlay-components.ts` -- add the `privacy-notice` definition plus `PRIVACY_TITLE_ID` and `PRIVACY_BODY_ID`; the definition gains optional `position` and `height` so the notice centers instead of sliding in.
- `src/app/core/contact/contact-cta.ts`, `behaviors/contact-cta.behavior.ts` -- adapter and model pattern to mirror; no change.
- `src/app/core/effects/effects.ts` -- `layer` and `focus` effects already cover this; no new kind.
- `src/app/features/footer/footer.{ts,html}` -- add `enhanced`, the listener, and the post-hydration attributes on the privacy link.
- `src/app/features/contact/contact-composer.{ts,html,scss}` -- add the privacy link and its listener; reuse `consentLink`.
- `src/app/features/privacy/privacy.{ts,html}` -- the in-flow `#aviso` section stays; add `privacy-dialog.*` beside it.
- `src/app/app.config.ts` (+ spec) -- register the component.
- `src/styles.scss` -- `.kva-privacy-panel` rules (overlay DOM is outside encapsulation); `src/styles/styles.spec.ts` guards literals.
- `scripts/verify-static-build.mjs`, `core/content/template-content.spec.ts` -- the prerendered HTML has no `data-privacy-cta`, privacy-dialog markup or `aria-haspopup`; `#aviso` and the footer link stay.
- `specs/004-epic-3-contact-lead-capture/*` -- add US13 / BMAD 3.2 and `contracts/privacy-notice.md`.

## Tasks & Acceptance

**Execution:**

- [ ] `behaviors/privacy-notice.behavior.ts` + spec -- tests first; open-from-footer, open-over-composer, close (button, Esc, scrim, Back), `null` cases; JSONL flow log to `.agents/workspace/bmad/2026-11-06/3-2/` (3.2-AC-01)
- [ ] `core/layers/overlay-components.ts`, `layers.ts` + spec -- tests first; stack frames, only stack allowed, per-frame inert and keys, close and Back on the topmost only (3.2-AC-03)
- [ ] `core/contact/privacy-notice-cta.ts` + spec -- adapter: delegated listener, model dispatch once, layer handlers, `null` applies nothing (3.2-AC-01..03)
- [ ] `features/privacy/privacy-dialog.{ts,html,scss,spec.ts}`, `app.config.ts` (+ spec), `styles.scss` -- dialog, token provider, panel styles (3.2-AC-02)
- [ ] `features/footer`, `features/contact/contact-composer` (ts, html, scss, specs) -- link wiring and attributes (3.2-AC-02, 3.2-AC-03)
- [ ] `verify-static-build.mjs`, `template-content.spec.ts`, `specs/004-*` docs, task ticks; full gates, browser matrix, review

**Acceptance Criteria:**

- Given the `privacy-notice` model, when its tests run, then open-from-footer, open-over-composer and close transitions are covered and the adapter applies each non-null result once and `null` none (3.2-AC-01).
- Given JS after hydration, when the Visitor activates the footer "Aviso de privacidad", then `core/layers` opens a paper dialog ≤ 720 px (full-screen < 768 px) with an `h2` title, a `tabindex="0"` body and a sticky "Cerrar" bar, and Cerrar, Esc or Back return focus to the footer link (3.2-AC-02).
- Given no JavaScript, when the Visitor activates the footer link, then it still jumps to `#aviso`, and prerendered HTML has no dialog markup or `aria-haspopup` (3.2-AC-02).
- Given the composer is open, when the Visitor activates "Leer el Aviso de privacidad", then the notice stacks above it with its own scrim, the composer is `inert`, no third overlay can open, and closing returns focus to the link with the draft intact (3.2-AC-03).

### Review Findings

*(Combined ad-hoc Code Review of Stories 3.1 & 3.2 on `epic-3`, 2026-12-21)*

- [x] [Review][Decision] Contact composer email input, checkbox, and close button use native HTML controls instead of Angular Material form controls — **rejected (user decision)**: keep lightweight native token-styled controls to stay under the 500 kB initial bundle budget.
- [x] [Review][Decision] Unrelated `"opengroup-gitlab"` MCP server entry added to `opencode.json` in commit `123dcdb` — **rejected (user decision)**: intentional local OpenCode config.
- [x] [Review][Patch] Native `<select>` Esc guard resets `selectOpen` on option-navigation keys (`ArrowDown`/`ArrowUp`/`Home`/`End`/typeahead), causing the next `Escape` to close the Contact composer (`3.1-AC-01`, `UX-DR25`) [src/app/core/layers/layers.ts:284-289]
- [x] [Review][Patch] Hero CTA listener-order test passes even when `SectionNavigation.listen` runs before `ContactCta.listen` because `#contacto-title` is absent from the test DOM (`3.1-AC-03`) [src/app/features/hero/hero.spec.ts:118-130]
- [x] [Review][Patch] `Escape` handler ignores `event.isComposing`, `event.repeat`, `event.defaultPrevented`, and modifier keys, closing dialogs prematurely during IME cancel or held `Escape` [src/app/core/layers/layers.ts:280-283]
- [x] [Review][Patch] Refused `layer` `close` desynchronizes `ContactCta` and `PrivacyNoticeCta` state machines (rolls back only `'open'`, still runs `focus`, and wedges the adapter) [src/app/core/contact/contact-cta.ts:67-89, src/app/core/contact/privacy-notice-cta.ts:55-76]
- [x] [Review][Patch] `LayerController.ngOnDestroy()` leaves `BACK_FALLBACK_MS` timer and queued history operations running after destruction [src/app/core/layers/layers.ts:129-137, 158-166]
- [x] [Review][Patch] `LayerController.canOpen` base-overlay check (`frames[0].overlay === 'contact-composer'`) is never verified with `'privacy-notice'` registered (`3.2-AC-03`, `AD-5`) [src/app/core/layers/layers.spec.ts:695-709]
- [x] [Review][Patch] Per-modal `position` and `height` forwarding from `MODAL_LAYERS` has no automated verification (`3.1-AC-03`, `3.2-AC-02`) [src/app/core/layers/layers.spec.ts:377-389, 657-671]
- [x] [Review][Patch] `ContactComposer.selectedService` is an unmemoized function instead of `computed()`, and `<select>` binds `[selected]` on `<option>` instead of `[value]` on `<select>`, risking sync drift on programmatic `draft.setServiceId(...)` updates [src/app/features/contact/contact-composer.ts:54-57, src/app/features/contact/contact-composer.html:30-43]
- [x] [Review][Patch] Direct `--mat-dialog-container-max-width: 100vw` overrides in `src/styles.scss` violate AD-4 and duplicate `mat.dialog-overrides` in `src/styles/_theme.scss` [src/styles.scss:212, 226]
- [x] [Review][Patch] Token drift in dialog theme (`--kva-component-contact-composer-*` instead of `--kva-color-paper`/`--kva-color-ink`), literal `border-radius: 0`, `<select>` styled with text-field tokens instead of `--kva-component-select-*`, and `.composer-close`/`.dialog-close` missing secondary-button height/line-height/letter-spacing tokens [src/styles/_theme.scss:106-113, src/app/features/contact/contact-composer.scss:39-80, src/app/features/privacy/privacy-dialog.scss:57-68]
- [x] [Review][Patch] Prerendered HTML guard for Story 3.1 omits post-hydration CTA IDs (`header-cta`, `hero-cta`, `contact-cta`) and composer selectors (`contact-composer`, `kva-composer-panel`), and `aria-haspopup` message cites only contact CTAs [scripts/verify-static-build.mjs:225-233, src/app/core/content/template-content.spec.ts]
- [x] [Review][Patch] Test teardown, stacked Esc/scrim/unstack flow assertions, and stale `contact-cta` precondition (`header.spec.ts` leaves overlay container/controller untorn-down; `privacy-flow.spec.ts` omits stacked Esc/scrim and closing underlying composer; `contact-cta.behavior.ts:42` says only one overlay at a time) [src/app/features/header/header.spec.ts:364-368, src/app/features/privacy/privacy-flow.spec.ts:91-143, src/app/behaviors/contact-cta.behavior.ts:42]
- [x] [Review][Defer] Spec-kit Epic 3 docs (`specs/004-epic-3-contact-lead-capture/{spec,plan}.md`) still list "consent link, Privacy dialog" as out of scope, omit privacy tokens/schema, and cite Story 3.1's `454.17 kB` bundle size [specs/004-epic-3-contact-lead-capture/spec.md:17-104, plan.md:7-29] — deferred: edits spec-kit documentation outside code scope; refresh alongside Story 3.3 spec-kit update.

#### Rejected

- `spec-3-2-privacy-notice-dialog.md:64-69` unchecked execution checkboxes — rejected per triage rule (fix edits the spec under review).
- `src/app/core/layers/layers.ts:103-106` (`MatDialog.open` throw rollback) — `low`, rejected: no reachable throw path shown for vetted registered components; rollback adds `try/catch` branching for an undemonstrated failure.
- `src/app/core/contact/contact-cta.ts:58-64` (`request()` closes menu before checking `contactCta.transition`) — `low`, rejected: `LayerController` forbids `mobile-menu` and `contact-composer` from ever being open simultaneously; fix adds a redundant guard.
- `src/app/core/layers/layers.ts:233-239` (lower composer destroyed externally under stacked notice) — `low`, rejected: teardown-only path already deferred in Story 3.2 triage; fix requires complex stale-history-entry tracking.
- `src/app/core/contact/contact-cta.ts:90-92` (focus lost if viewport widens >= 1024 px while composer opened from `header-sheet`) — `low`, rejected: rare mid-modal resize edge case already deferred in Story 3.1 triage; fix adds computed-style fallback logic outside the behavior model.
- `src/app/core/layers/layers.ts:329-336` (late-inserted `document.body` sibling not marked `inert`) — `low`, rejected: static CSP-locked SPA inserts no dynamic `document.body` children outside `.cdk-overlay-container`; adding a `MutationObserver` is unnecessary complexity.
- `src/styles.scss:235` (desktop privacy dialog `height: calc(100% - 2 * var(--kva-spacing-8))`) — `maybe-false` (`low` cosmetic if true), rejected: would need visual inspection at 1440×900 to check for empty whitespace, and changing `height` to `height: auto; max-height` risks internal-scroll regressions for at most a cosmetic gain.

## Implementation Notes

- Production bundle delta vs. baseline `123dcdb`: initial total 454.37 kB to 462.39 kB raw (+8.02 kB), 108.95 kB to 109.85 kB transfer (+0.90 kB). Main JS +7.74 kB raw, styles +0.27 kB raw.
- Browser matrix at 360, 767, 768 and 1440 plus no-JS passed (script and output in `.agents/workspace/bmad/2026-11-06/3-2/`): no console errors or failed requests; footer notice closes by Cerrar, Esc and Back with focus back on `footer-privacy-link`; stacked over the composer it closes by Cerrar, Esc, scrim (≥768) and Back with focus on `composer-privacy-link`, draft kept, no `inert` left; fullscreen below 768, 720 px panel from 768; no-JS shows no dialog or privacy hooks and keeps `#aviso`.

## Spec Change Log

## Review Triage Log

| Finding                                                                                                               | Verdict | Route  | Evidence                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------- | ------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Composer closed from outside under the notice leaves `ContactCta` state and history entry stale (blind, edge, gap)    | low     | defer  | Only reachable when the composer component is destroyed outside the controller (teardown); nothing in the app does that. The fix adds a stale-entry marker. |
| Focus lost if the composer vanishes under a composer-sourced notice (blind, edge)                                     | low     | reject | Same teardown-only precondition; fix adds fallback branching.                                                                                               |
| Scrim `preventDefault` runs for any mouse button (blind, edge)                                                        | low     | patch  | Real; fixed with `event.button === 0` plus tests.                                                                                                           |
| Mutation tests cover only 2 of 7 regex alternatives (gap)                                                             | medium  | patch  | Added one case per remaining alternative.                                                                                                                   |
| Footer/composer to layer to dialog to focus chain only tested in pieces (gap)                                         | medium  | patch  | Added `privacy-flow.spec.ts` on real providers.                                                                                                             |
| Adapter state stays open if the layer is closed elsewhere / close refused (edge)                                      | low     | reject | `LayerController.ngOnDestroy` is the only such path, and the adapter already forgets refused opens.                                                         |
| `popstate` swallowed while `pendingBack` is waiting (edge)                                                            | low     | defer  | Pre-existing queue behavior from Story 2.x, not changed here.                                                                                               |
| `lockPage` inerts every overlay-container node (edge)                                                                 | false   | reject | The select panel cannot be open under the notice (selectOpen blocks stacking), and the page's only other overlays are closed.                               |
| Stacking rule hardcoded in `canOpen`; source/ids duplicated (blind)                                                   | low     | reject | Developer-only duplication with no named divergence; the spec fixes exactly one allowed pair.                                                               |
| `role="region"` repeats the title label (blind)                                                                       | false   | reject | A labelled scrollable region is needed so the focusable body has a role; the dialog and region names are distinct landmarks.                                |
| Literal font fallback, uppercase, close-button duplicated from the composer (blind)                                   | low     | reject | Same pattern as `contact-composer.scss`; sharing it is a refactor beyond the story.                                                                         |
| Responsive sizing not unit-tested (blind)                                                                             | false   | reject | Covered by the browser matrix at 360/767/768/1440 in Verification.                                                                                          |
| Static check is a plain-string match (blind)                                                                          | false   | reject | Intended; the check covers ids and hooks, and prerender passes.                                                                                             |
| Test hygiene: JSONL written by the spec, cast to a protected signal, unclosed overlays, `componentRef` assert (blind) | low     | reject | JSONL log is required by the spec; the rest are cosmetic.                                                                                                   |
| Claim that composer behavior is unchanged (edge)                                                                      | low     | reject | Covered by the scrim `button === 0` patch and the unchanged composer specs.                                                                                 |
| Source-text style assertions in `privacy-dialog.spec.ts` (gap)                                                        | low     | reject | Style rules are checked in the browser matrix.                                                                                                              |

## Design Notes

Per-frame state keeps `core/layers` the sole owner of history and dialogs. Lower dialogs are made inert by marking the CDK overlay container's current children before opening the next dialog, so no feature reaches into another's DOM. Decisions: the composer link is added here, not in 3.3, so the stack is reachable and testable (human); focus lands on the scroll body so arrow keys scroll at once; the notice has no select, so its Esc has no `selectOpen` input.

## Verification

**Commands:**

- `npx prettier --check src scripts content specs` -- expected: clean
- `npx ng test --watch=false` -- expected: all pass (the known `images.content.spec.ts` timeout excepted)
- `npm run tokens:check && npm run build:pages && npm run verify:static` -- expected: pass; record bundle delta

**Manual checks:**

- Pages preview (free port, not 4300) at 360, 767, 768, 1440 and no-JS: footer open, Cerrar/Esc/scrim/Back and focus return, open over composer with draft intact, Back and Esc close only the notice, composer inert beneath, no console, CSP or hydration errors. Stop servers afterward.
