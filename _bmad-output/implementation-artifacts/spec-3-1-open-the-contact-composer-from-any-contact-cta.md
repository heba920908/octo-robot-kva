---
title: 'Story 3.1: Open the Contact Composer from Any Contact CTA'
type: 'feature'
created: '2026-11-05'
status: 'done'
route: 'dispatch'
baseline_commit: 'f300b781c8e66ee27eb2ebd212e2149777397fcb'
story_key: '3-1-open-the-contact-composer-from-any-contact-cta'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-3-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-agency-portfolio-2026-10-22/ARCHITECTURE-SPINE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Every "Cotiza" CTA is an anchor to `#contacto` (the Contact section button is a bare `mailto:`), so a Visitor leaves the place they are reading to contact kVA, and `core/layers` can only host the Mobile menu, not a modal.

**Approach:** Add a `contact-cta` behavior model (tests first), extend `core/layers` with MatDialog-backed modal overlays resolved through an app-shell-provided `OVERLAY_COMPONENTS` token, and add the Contact composer shell (title, intro, required note, email, Service, consent markup; no validation, submit or consent link) that the Header, Hero and Contact section CTAs open after hydration. Without JS every CTA keeps its current behavior.

## Boundaries & Constraints

**Always:** Follow Story 3.1 ACs (3.1-AC-01..04), UX-DR23, UX-DR25, AD-1, AD-5, AD-6, AD-7, AD-9. Model `src/app/behaviors/contact-cta.behavior.ts` conforming to `BehaviorModel`, id `contact-cta`, acceptance `['3.1-AC-02']`; its table-driven tests merge before adapter/UI (Act gate). State `{kind:'closed'}` | `{kind:'open', source}`; sources `header`, `header-sheet`, `hero`, `contact-section`. Events `open{source}`, `close-button`, `escape{selectOpen}`, `scrim`, `back`. Open returns `[layer open contact-composer]`; button/escape/scrim return `[layer close, focus <invoker id>]`; `back` returns `[focus <invoker id>]` (the traversal already consumed the entry); `escape` while `selectOpen`, open-while-open, close-while-closed, unknown or malformed input return `null`. Adapters apply a non-null result once (state, then effects via `EffectRunner`) and nothing for `null`.
`core/layers` alone calls `MatDialog` (`closeOnNavigation: false`, `disableClose: true` so Esc and scrim go through the layer controller, `restoreFocus: false`, `autoFocus` on the email field id), marks every `document.body` child except `.cdk-overlay-container` `inert`, keeps the CDK focus trap on the dialog, locks body scroll through `data-kva-layer`, pushes one history entry, and serializes history through the existing queue. Back closes the dialog; button, Esc and scrim close it and consume the entry with the guarded `history.back()`. Esc is ignored while a native `<select>` is open (tracked in layers: select mousedown or Space/Enter/F4/Alt+Arrow opens; change, blur or Escape clears). Layers notify registered handlers of back and dismissals (`onBack` exists; add `onDismiss(overlay, reason, selectOpen)`).
`OVERLAY_COMPONENTS` (token and `ModalLayerId` types) lives in `core/layers`, is provided only in `app.config.ts`, and core never imports features. The `contact-cta` adapter is a root service in `core/contact` (delegated `click` on `[data-contact-cta]`, plain left clicks only; no template `(click)`), registered before `SectionNavigation.listen` on the same host. The in-memory Contact draft is a named `core/contact` service (signals: email, serviceId, consent); the composer binds to it, never to storage, cookies or network.
Composer: Material dialog panel, 440 px right slide-in at ≥ 768 px and full-screen sheet below, token-themed, scrim `--kva-component-scrim-background-color`, overlay elevation, instant under `prefers-reduced-motion`; `role="dialog"` `aria-modal="true"`, labeled by the `composerTitle` heading and described by the `composerIntro` paragraph; a "Cerrar" button; native `<select>` of Services in content order (value = Service `id`) with "Elige un servicio"; email `type="email" autocomplete="email" inputmode="email"` with hint; consent checkbox with its label; all strings from `ContentFacade.format`. Header, Hero and Contact-section CTAs get `id`s, `data-contact-cta`, and `aria-haspopup="dialog"` only after their component's `enhanced` signal flips; the Contact section button keeps its tagged `mailto:` `href` and switches to opening the composer after hydration. Header and Hero keep `href="#contacto"`.
**Decision (human, Mobile menu):** the bar CTA and the CTA repeated at the bottom of the menu sheet both open the composer. With the menu open, the `contact-cta` adapter first dispatches `close` to `mobile-menu`, then opens the composer (serialized through the layer queue). On composer close, focus returns to the invoker; for `header-sheet` (sheet gone) it returns to `menu-toggle`. The sheet CTA gets `data-contact-cta` and no longer relies on `data-section-target`.
Opened from any of the three CTAs the composer pre-selects no Service and leaves the draft's earlier Service untouched. Preserve CSP, SSG, hydration, a11y (target ≥ 44 px primary, focus ring), component style budget; record the production bundle delta in the spec.

**Never:** Validation, error summary, submit, `mailto:` hand-off, Copiar/Listo/Editar actions, the consent "Leer el Aviso de privacidad" link, `aria-describedby` error wiring (Story 3.3); Privacy notice or any stacked overlay (3.2); Service CTA pre-fill or an overlay `input` payload (3.4); WhatsApp (3.5); features importing `MatDialog` or another feature; new dependencies; persistence of the draft; `pushState`/`replaceState`/`back` or `popstate` outside `core/layers`; commit/push by the implementer.

## I/O & Edge-Case Matrix

| Scenario                | Input / State                               | Expected Output / Behavior                                                                                 | Error Handling                    |
| ----------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Open from CTA           | JS on, closed, activate header/hero/section | Panel opens, focus on email, one history entry, page `inert`, scroll locked                                | Open while open: `null`           |
| Close button / scrim    | Open                                        | Dialog closes, entry consumed by guarded `history.back()`, focus on invoker                                | Close while closed: `null`        |
| Esc, no select open     | Open                                        | Same as close button                                                                                       | N/A                               |
| Esc, native select open | Open, select popup open                     | Ignored; popup closes; next Esc closes the panel                                                           | `escape{selectOpen:true}`: `null` |
| Browser Back            | Open                                        | Dialog closes, focus on invoker, no extra `history.back()`                                                 | N/A                               |
| Plain click, no JS      | Before hydration                            | Header/Hero jump to `#contacto`; Contact button follows tagged `mailto:`                                   | N/A                               |
| Modified click          | Ctrl/Meta/Shift/middle on a CTA             | Native anchor behavior, no composer                                                                        | N/A                               |
| Menu open, CTA          | Menu open, activate bar or sheet CTA        | Menu closes first, then composer opens; close returns focus to bar CTA, or `menu-toggle` for the sheet CTA | Menu close fails: no composer     |
| Reopen from header      | Earlier Service chosen                      | Service select shows the earlier choice; nothing pre-selected when none                                    | Unknown stored id: shows empty    |
| Malformed               | Unknown event, missing state, bad source    | `null`                                                                                                     | No effects                        |

</frozen-after-approval>

## Code Map

- `src/app/core/layers/layers.ts` (+ spec) -- `LayerController`: queue, `open`/`close`, `onBack`, `lockPage`/`releasePage` (inert `main, footer` for the menu), `LayerId` already has `contact-composer`. Extend for modals; keep the menu path unchanged.
- `src/app/core/effects/effects.ts` -- `layer`/`focus` effects and `EffectRunner.layer` already route to `LayerController`; no new effect kind.
- `src/app/core/navigation/mobile-menu.ts`, `behaviors/mobile-menu.behavior.ts` -- adapter and model pattern to mirror (`listen(host)`, `dispatch`, `onBack`); `choose-link` closes the menu.
- `src/app/core/navigation/section-navigation.ts` -- `isPlainClick` skips `defaultPrevented`, so the CTA listener must register first.
- `src/app/features/header/header.{ts,html}`, `features/hero/hero.{ts,html}`, `features/contact/contact.{ts,html}` -- the three CTAs (`header-cta` x2, `hero-cta--primary`, `.contact-cta` with `emailHref`); Hero has no `enhanced` signal yet.
- `src/app/app.config.ts` -- app shell providers; add `OVERLAY_COMPONENTS`. `app.html` unchanged.
- `src/app/core/content/ui-strings.content.ts` -- `composerTitle`, `composerIntro`, `requiredNote`, `emailLabel`, `emailHint`, `serviceLabel`, `serviceEmpty`, `consentLabel`, `overlayClose` exist; `content.services` gives Service ids and names.
- `src/app/core/contact/contact-links.ts` -- unchanged; `emailHref` stays the no-JS target.
- `src/styles.scss`, `src/styles/_tokens.scss` -- `html[data-kva-layer]` scroll lock exists; panel (`--kva-spacing-panel-w`), scrim, elevation, text-field, select and checkbox tokens exist; add dialog theme overrides and `.kva-composer-panel` rules there (overlay DOM is outside component encapsulation).
- `scripts/verify-static-build.mjs`, `core/content/template-content.spec.ts` -- extend: prerendered HTML has no composer markup and no `aria-haspopup` on CTAs; the Contact button is still the tagged `mailto:`.
- `specs/003-epic-2-services-catalogue/*` -- format to mirror for the new `specs/004-epic-3-contact-lead-capture/`.

## Tasks & Acceptance

**Execution:**

- [x] `behaviors/contact-cta.behavior.ts` + spec -- tests first; table-driven open-from-header/hero/contact-section, close (button, escape, scrim, back), select-open guard, `null` cases; JSONL flow log to `.agents/workspace/bmad/2026-11-05/3-1/` (3.1-AC-02)
- [x] `core/layers/overlay-components.ts`, `layers.ts` + spec -- tests first; `OVERLAY_COMPONENTS`, modal open/close through `MatDialog`, inert, scroll lock, one history entry, Back/dismiss handling, select guard, source scan proving only `core/layers` imports `MatDialog` (3.1-AC-01)
- [x] `core/contact/contact-draft.ts` + spec -- in-memory email/serviceId/consent signals, no storage (3.1-AC-04)
- [x] `core/contact/contact-cta.ts` + spec -- adapter: delegated listener, model dispatch once, layer handler wiring, `null` applies nothing (3.1-AC-02, 3.1-AC-03)
- [x] `features/contact/contact-composer.{ts,html,scss,spec.ts}`, `app.config.ts`, `styles.scss` -- composer shell, token provider, panel and sheet styles (3.1-AC-03)
- [x] `features/header`, `features/hero`, `features/contact` (ts, html, specs) -- ids, `data-contact-cta`, post-hydration `aria-haspopup`, listener order, Contact button switch (3.1-AC-03)
- [x] `scripts/verify-static-build.mjs`, `template-content.spec.ts`; `specs/004-epic-3-contact-lead-capture/{spec,plan,tasks}.md` + `contracts/contact-cta.md`; ticks; full gates, browser matrix, review

**Acceptance Criteria:**

- Given `core/layers` and the token, when a feature requests a modal by ID, then only `core/layers` opens it through `MatDialog` (`closeOnNavigation: false`), everything outside is `inert`, focus is trapped, body scroll is locked and one history entry is pushed; Back closes it, and button, Esc and scrim close it and consume the entry with a guarded `history.back()`, Esc is ignored while a native `<select>` is open, and focus returns to the invoker (3.1-AC-01).
- Given the `contact-cta` model, when its tests run, then open-from-header, open-from-hero, open-from-contact-section and the close transitions are covered and the adapter applies each non-null result once and `null` none (3.1-AC-02).
- Given JS after hydration, when the Visitor activates the Header, Hero or Contact-section CTA, then the composer opens as a 440 px right panel ≥ 768 px or a full-screen sheet below, labeled by "Cotiza tu proyecto", described by its intro, with email, Service and consent markup and focus on the email field; the CTAs carry `aria-haspopup="dialog"` only after hydration (3.1-AC-03).
- Given the composer opened from the header, when it opens, then no Service is pre-selected and any earlier choice is kept (3.1-AC-04).
- Given the Mobile menu is open, when the Visitor activates the Header bar CTA or the sheet CTA, then the menu closes and the composer opens, and closing it returns focus to the bar CTA or to the "Menú" button respectively (3.1-AC-03).

## Implementation Notes

- Model `contact-cta` (table-driven tests first); JSONL flow log in `.agents/workspace/bmad/2026-11-05/3-1/contact-cta.jsonl`.
- `core/layers/overlay-components.ts` holds `OVERLAY_COMPONENTS`, `ModalLayerId` and static dialog config; the token is provided only in `app.config.ts`. `LayerController.open` returns false for a modal with no registered component. Only `core/layers` imports `MatDialog` (source-scan test).
- Modal lock sets `inert` on every `document.body` child except `.cdk-overlay-container`; the menu path still inerts `main, footer`.
- `ContactCta.request(source)` closes the Mobile menu first and opens nothing if the menu layer is still active. `ContactCta.listen` is registered before `SectionNavigation.listen` in Header, Hero and Contact.
- CTA `id`, `data-contact-cta` and `aria-haspopup` are set only when `enhanced()` is true; the sheet CTA lost `data-section-target`; Hero gained an `enhanced` signal.
- Select guard: besides mousedown/keys/change/focusout, an Esc `keyup` also clears the open state, because headless Chromium (and some browsers) deliver only the keyup when the popup consumes Esc; found in the browser matrix and covered by a layers test.
- Spec-kit: `specs/004-epic-3-contact-lead-capture/{spec,plan,tasks}.md` and `contracts/contact-cta.md`.
- **Bundle delta** (`npm run build:pages`): initial raw 346.60 kB -> 454.37 kB (+107.77 kB); transfer 85.79 kB -> 108.95 kB. Below the 500 kB warning, so the composer is not lazy-loaded. `header.scss` 5.71 kB over its 4 kB budget is a pre-existing warning at baseline.
- Verification: prettier clean; after review patches `ng test` 719 passed, 1 failed (the known 5 s timeout in `images.content.spec.ts`, passes alone; already in deferred-work.md); `tokens:check`, `build:pages`, `verify:static` pass. Browser matrix (headless Chromium via playwright-core, ports 4377/4412) at 360/767/768/1440 and no-JS: all checks pass, no console/CSP/hydration/network problems. Servers stopped.

## Spec Change Log

## Review Triage Log

| #   | Finding                                                                                                                                                                                                                                                      | Verdict          | Route            | Evidence                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `dispatch()`/`request()` true and `preventDefault` after layer refused open (blind, edge, gap)                                                                                                                                                               | medium           | patch            | `run()` reset state but `dispatch()` still returned true; click swallowed with no fallback. Fixed + test.                                       |
| 2   | `open()` locks page before `openDialog` bails on missing `MODAL_LAYERS` definition (blind, edge)                                                                                                                                                             | low              | patch            | Reachable only by registering a component for a modal without a definition; fix is a one-line precheck. Fixed + test.                           |
| 3   | External dialog close leaves `ContactCta` state `open` (blind, edge, gap)                                                                                                                                                                                    | medium           | patch            | `afterClosed` branch closed the layer without notifying back handlers. Fixed + tests.                                                           |
| 4   | Close/Back tests never assert panel removed (gap)                                                                                                                                                                                                            | low              | patch            | Assertions added.                                                                                                                               |
| 5   | Nothing verifies `appConfig` registers `ContactComposer` (gap)                                                                                                                                                                                               | low              | patch            | `app.config.spec.ts` added.                                                                                                                     |
| 6   | Sheet CTA lost `data-section-target`, no scroll fallback when `request()` is false                                                                                                                                                                           | false            | rejected         | Spec decision (Option A); `request()` false only when menu close fails, and then the native `href="#contacto"` still navigates.                 |
| 7   | Consent persists across reopen (blind)                                                                                                                                                                                                                       | false            | rejected         | Spec: draft is in-memory and kept while the page lives (3.1-AC-04).                                                                             |
| 8   | Select-open heuristic may need a second Esc (blind, edge)                                                                                                                                                                                                    | maybe-false, low | rejected         | Esc `keyup` resets state; matrix confirmed. Residual risk is cosmetic.                                                                          |
| 9   | Prerendered ids/`aria-haspopup` guards missing (blind)                                                                                                                                                                                                       | false            | rejected         | `verify-static-build.mjs` already forbids `aria-haspopup`, `data-contact-cta`, `id="composer-`; ids are enhanced-only.                          |
| 10  | Hard-coded dated log dir; private-member casts; tokens for 768/100vw; aria-required/form; SOURCES drift; late-body-children inert; late menu popstate; focus fallback when invoker hidden; ngOnDestroy handlers; select-guard branch tests; MutationObserver | low              | rejected / defer | No demonstrated user harm in everyday use; fixes add complexity or edit scope owned by 3.3 (form semantics). Logged below where worth tracking. |

## Design Notes

Select-open tracking lives in layers because it owns the dialog DOM; it hands `selectOpen` to the adapter so the pure model decides. Dialogs use `disableClose: true` so no close path bypasses the serialized queue and the history guard. The composer is never prerendered, so its form directives do not touch SSG; the shell still keeps delegated listeners for CTAs. Lazy-loading the composer is deferred unless the initial bundle exceeds the 500 kB warning.

## Verification

**Commands:**

- `npx prettier --check src scripts content specs` -- expected: clean
- `npx ng test --watch=false` -- expected: all tests pass
- `npm run tokens:check && npm run build:pages && npm run verify:static` -- expected: pass; record bundle delta

**Manual checks:**

- Pages preview (free port, not 4300) at 360, 767, 768, 1440 and no-JS: each CTA opens the panel, focus on email, Esc/scrim/close/Back, select Esc, focus return, menu interplay, no console, CSP or hydration errors. Stop servers afterward.
