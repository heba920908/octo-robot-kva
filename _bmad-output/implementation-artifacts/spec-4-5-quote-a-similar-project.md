---
title: 'Story 4.5: Quote a Similar Project'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
baseline_commit: 'f8a3f2c85ef511b3bed4716e0a2aaf82965d3501'
story_key: '4-5-quote-a-similar-project'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A Visitor inspecting a Project cannot yet start a quote for similar work from that Project’s detail overlay.

**Approach:** Extend Epic 3’s `service-cta-prefill` model and `ContactCta` adapter; replace the current detail layer with the composer, select the Project’s Service, preserve the draft, and return focus to the originating Project button.

## Boundaries & Constraints

**Always:** Honor 4.5-AC-01 and preserve 3.4 Service behavior. Use `projectCtaInvokerId(id) = 'project-card-' + id`; keep the Project ID as model state, not composer overlay input. The current detail-to-composer transition must replace the existing history entry, never push or traverse Back. Release the old frame and close its dialog, open composer and focus email. Close button, Esc (unless a native select is open), scrim and Back return focus to the originating Project button. Privacy may still stack above the composer. Use typed effects and preserve contact state/draft. In an isolated worktree, test with an existing stub or overlay map; do not import the 4.3 component.

**Never:** Change grid, detail UI, carousel, overlay-components or app config. Do not duplicate the composer or alter ordinary Service CTA behavior.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
| --- | --- | --- | --- |
| Quote | `open-from-project`, valid Project/Service IDs, active detail | Replace with composer `{serviceId}`, focus email | Invalid IDs, inactive detail, or stacked overlay: no effects |
| Dismiss | Close, Esc without native select, scrim | Close then focus Project card | Esc with open select: no effect |
| Browser Back | Composer open from detail | Focus Project card, do not traverse again | No active model: no effect |
| Privacy | Privacy over composer | Stack allowed; composer selection/draft remain | Closing composer while Privacy is active: refused |
| Service parity | Existing Service entry point | Ordinary open and focus return remain unchanged | Unsupported events: no effects |

</frozen-after-approval>

## Code Map

- `src/app/behaviors/service-cta-prefill.behavior.{ts,spec.ts}` — extend the pure model and preserve Service state/effects.
- `src/app/core/contact/contact-cta.{ts,spec.ts}` — public `requestProjectPrefill(projectId, serviceId)`, routing and rollback.
- `src/app/core/effects/effects.{ts,spec.ts}` — typed replace effect and forwarding.
- `src/app/core/layers/layers.{ts,spec.ts}` — replace current detail frame/history, preserve stack rules and ownership.
- `src/app/features/contact/contact-composer.ts` — existing `OVERLAY_INPUT.serviceId` applies pre-fill and existing draft; no edit required.
- `src/app/core/layers/overlay-components.ts` — unchanged; current composer input suffices and 4.3 owns the detail definition/map.

## Tasks & Acceptance

**Execution:**

- [x] `src/app/behaviors/service-cta-prefill.behavior.{ts,spec.ts}` — add Project state/event and matrix including invalid IDs and all dismissals.
- [x] `src/app/core/{contact,layers,effects}/*` — coordinate and serialize replacement, preserve rollback and Privacy stack.
- [x] `_bmad-output/implementation-artifacts/spec-4-5-quote-a-similar-project.md` — record implementation and verification.

**Acceptance Criteria:**

- Given an active Project detail, when `requestProjectPrefill` is invoked with a known Service, then it replaces one history entry with the composer, selects that Service, focuses email and leaves existing email/consent intact (4.5-AC-01).
- Given the composer originated from a Project, when it closes by button, Esc, scrim or Back, then focus returns to `project-card-<id>`; ordinary Service and generic contact behavior remains intact (4.5-AC-01).

## Implementation Notes

- Project IDs stay in model state only; composer input remains `{ serviceId }`.
- `LayerController.replace` accepts only a current, owned Project detail and replaces its history entry; old dialogs close without Back notifications. The replacement also explicitly focuses email after rendering, and preserves optional 4.3 dialog sizing without importing its component.
- Real composer integration seeds email/consent, verifies pre-fill and Privacy stacking, and restores Project focus. Layer tests use an existing dialog as a stand-in for the independently owned 4.3 component.
- Focused tests: 202/202 passed before final explicit focus addition; layer/contact 113/113 passed afterward. Formatting passed. Pages build/static verification passed (existing Header and composer style-budget warnings).
- Default full suite: 1019/1023 passed; four pre-existing image/static-verifier tests timed out under default concurrency. The image content and static verifier passed separately (113/113), and the script generator passed separately (26/26). A serial full rerun passed 1023/1024, with a pre-existing history-length assertion affected by cross-file traversal; focused suites pass.
- Browser: isolated dev and production preview both passed title, `lang=es-MX`, one `h1`, Service pre-fill, email focus and Service focus return; production SSG and `#ng-state` confirmed. The isolated worktree does not include the 4.3 Project UI, so Project browser interaction remains for parent integration.
- Parent integration: real Chromium at 360, 768 and 1440 px passed Project detail → composer with selected Service and email focus, then focus returned to the originating card; no-JS and production SSG/state passed. Full suite passed 1142/1142 with two workers; default concurrency retains the two documented pre-existing image timeouts.

## Spec Change Log

## Review Triage Log

| Reviewer / finding | Verdict | Evidence and route |
| --- | --- | --- |
| Self-review: explicit focus | low | Material autofocus alone did not reliably focus the real composer immediately in the isolated integration; explicitly focus after rendering, guarded by the active frame. Patched. |
| Self-review: current overlay registration | false | The adapter checks active `project-detail`; the controller guards its current owned entry and only replaces with composer. The 4.3 component remains independently owned. |

## Verification

- `npx ng test --watch=false` — targeted and full unit tests.
- `npm run build:pages && npm run verify:static` — Angular production and static output.
- `npx prettier --check <owned TypeScript paths>` — formatting.
