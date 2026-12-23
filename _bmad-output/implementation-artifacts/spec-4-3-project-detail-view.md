---
title: 'Story 4.3: Project Detail View'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
context: []
baseline_commit: 'f8a3f2c85ef511b3bed4716e0a2aaf82965d3501'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Facilities managers need to inspect a brochure Project without leaving the grid.

**Approach:** Implement a typed, accessible detail dialog that opens from an enhanced card, focuses its title, and returns to the originating card when dismissed. Keep filters unchanged; leave carousel interaction and quote handoff to Stories 4.4 and 4.5.

## Boundaries & Constraints

**Always:** Use the pure `project-detail` model, ordered effects, `core/layers`, Spanish facade strings, and existing design tokens. Optional fields render only when populated. Preserve immutable Project and invoker IDs.

**Never:** Do not modify facade, app config, project grid, carousel, contact, global styling, or the layer controller. Do not implement history replacement or carousel navigation in this story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open | Closed; card button for a valid slug | Open detail with typed project ID; focus title | Invalid/duplicate opens ignored |
| Close | Open; button, Esc, scrim | Close layer, then focus originating button | No effects if already closed |
| Back | Open; browser Back | Focus originating button, without closing history again | Other overlays ignored |
| Proof | Optional fields populated or absent | Definition list only when populated; badge beside title for placeholders | No empty labels |
| Quote | Open; quote CTA | Expose typed callback to Story 4.5; false without an adapter | No history replacement here |

</frozen-after-approval>

## Code Map

- `src/app/behaviors/behavior-model.ts`, `src/app/core/effects/effects.ts`: finite model and closed effects.
- `src/app/core/layers/overlay-components.ts`: modal definitions and typed inputs; `layers.ts` owns history.
- `src/app/features/projects/`: detail component and controller are owned by this story.
- `src/app/core/content/content-facade.ts` and `src/app/core/content/ui-strings.content.ts`: existing facade and strings; the future 4.1 Project export may be temporarily unavailable.
- `src/styles/_tokens.scss`: component tokens; global project panel CSS is parent-owned.

## Tasks & Acceptance

**Execution:**
- [x] `src/app/behaviors/project-detail.behavior.{ts,spec.ts}` — model and table tests.
- [x] `src/app/core/layers/overlay-components.ts` — typed input, title constant, and modal definition.
- [x] `src/app/features/projects/project-detail.{ts,html,scss,spec.ts}` — semantic detail shell and tests.
- [x] `src/app/features/projects/project-detail-controller.{ts,spec.ts}` — delegated activation, close routing, focus and quote seam.

**Acceptance Criteria:**
- Given an enhanced card, when activated, then detail opens and focuses its labeled title.
- Given an open detail, when closed by button, Esc, Back, or scrim, then the originating card regains focus without filtering.
- Given a placeholder or optional proof, when rendered, then badge and populated proof appear; empty labels never render.
- Given a quote callback, when invoked, then it receives project ID and service ID; without it, invocation returns false.

## Implementation Notes

- The facade does not yet expose `projects` in this isolated worktree; a local structural type supports the 4.1 resolved contract and parent integration without an architectural raw-content bypass.
- Added a typed `openQuote` seam and controller callback registration for 4.5; the static first photo is intentionally ready for 4.4 replacement.
- The layer controller currently ignores optional `width`/`maxHeight`; global panel CSS is parent-owned and must enforce 1080 px / 90vh plus the full-screen breakpoint, unless the controller forwards these fields.
- Focus on opening is delegated to the layer's `autoFocus` selector; the heading has `tabindex="-1"`. Ordered model effects restore focus after closing; Back only restores focus.
- Existing `layers.spec.ts` explicitly expects `project-detail` to have no definition; parent integration must update that obsolete assertion. It is outside the owned paths and was not modified.

## Spec Change Log

## Review Triage Log

- Direct self-review (nested reviewers unavailable): no local defects found; the obsolete layer assertion and integration dependencies above are parent-owned.

## Verification

- `npx ng test --watch=false --include='src/app/behaviors/project-detail.behavior.spec.ts' --include='src/app/features/projects/project-detail*.spec.ts' --include='src/styles/styles.spec.ts'` — 25 passed.
- `npx ng test --watch=false` — 992 passed, 7 failed in the initial run (old layer assertion, temporary dependency, style breakpoint, and existing image/static timeouts); after removing the temporary dependency and fixing the breakpoint, only the obsolete layer assertion remains in its targeted check. Separate rerun of image/static suites still had two 5s timeouts; their static verifier also passes directly.
- `npm run build:pages` and `npm run verify:static` — production prerender and static checks pass.
- Real Chromium checked dev and Pages output: title, `lang=es-MX`, one `h1`, development hydration log, production SSG/state, and no failed requests or console errors. `#proyectos` is absent in this isolated worktree; end-to-end dialog checks require parent grid/mapping integration.
