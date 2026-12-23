---
title: 'Story 4.2: Filter Projects by Service'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
baseline_commit: 'f8a3f2c85ef511b3bed4716e0a2aaf82965d3501'
story_key: '4-2-filter-projects-by-service'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Visitors need to narrow the brochure Projects to a Service without leaving the page or issuing a request; without JavaScript all Projects remain readable.

**Approach:** Provide a pure finite filter model and a standalone, signal-driven Angular filter component; the parent grid owns project data, filtering and the active selection.

## Boundaries & Constraints

**Always:** Honor `4.2-AC-01`, WCAG 2.2 AA and the Epic 4 token/JS gates. The initial selection is `null` (Todos); service chips list only populated Services; fewer than two populated Services or enhancement disabled means no filter. Keep focus on the activated chip; use `aria-pressed`, a visible check plus active fill, a labeled group and a visible polite live count. Use the existing facade strings `projectFilter`, `filterAll`, `filterCount` and `filterTotal`. Do not issue requests or reload. The parent receives `selected: string | null` only when selection changes.

**Never:** Edit the grid, facade or UI strings in this worktree; implement detail, carousel, sorting or project data here; introduce dependencies or hardcoded visible text. The same selection is an explicit successful no-effect transition, not `null`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Outcome | Error Handling |
| --- | --- | --- | --- |
| Initial / select all | `active: null` / `select-all` | Todos active; total count | Same selection is a no-effect result |
| Service selection | `select-service` with a nonblank service ID | Active state changes; parent receives the ID once | Unsupported IDs/invalid event return `null` |
| Active chip press | `active-chip-press` matching current selection | Same state and no effects; no output | Mismatched chip returns `null` |
| No JS / sparse data | `enhanced: false` or fewer than two populated Services | No rendered controls or live region | Parent retains all Projects |
| Count changes | Active ID and `count` change | `filterCount` names selected Service; `filterTotal` for Todos | Unknown active ID falls back to total text |

</frozen-after-approval>

## Code Map

- `src/app/behaviors/behavior-model.ts` -- shared finite state/event contract and pure transition result.
- `src/app/behaviors/project-filter.behavior.{ts,spec.ts}` -- new model and colocated transition/behavior-flow tests; selection state is `{ active: string | null }`.
- `src/app/features/projects/project-filter.{ts,html,scss,spec.ts}` -- new standalone OnPush signal adapter, rendered controls/status and component token styles/tests.
- `src/app/core/content/content-facade.ts`, `src/app/core/content/ui-strings.content.ts` -- existing facade and Spanish filter labels; read only.
- `src/app/core/icons/icons.ts`, `src/styles/_tokens.scss` -- existing `check` icon and filter/focus tokens; read only.
- Parent-owned grid integration is outside scope and is not a prerequisite for isolated component tests.

## Tasks & Acceptance

**Execution:**
- [x] `src/app/behaviors/project-filter.behavior.{ts,spec.ts}` -- test finite selection, no-op, malformed input and purity before UI.
- [x] `src/app/features/projects/project-filter.{ts,html,scss,spec.ts}` -- implement and test enhanced gating, populated chips, selection output, accessible status and tokens.

**Acceptance Criteria:**
- Given the pure model and component, when each filter event is exercised, then `4.2-AC-01` passes: only actual changes emit once, all Projects remain visible without JS or sufficient Services, and there is no reload or network request.

## Implementation Notes

- The model accepts optional `chipId` on changed selections to emit one focus effect; without it no effect is emitted. Pressing an already-active chip returns the same state and empty effects, and emits no component output. The parent controls `active`.
- The component accepts `services`, `active`, `enhanced`, and `count`; `selected` emits only a changed selection. Inline Material icon SVG avoids a request for the check asset.
- The targeted run passed 33 tests. Formatting and token checks passed; GitHub Pages build/static verification passed with existing header and contact style budget warnings.
- Browser dev and Pages previews passed title, `lang="es-MX"`, a single `h1`, hydration and absence of console/network errors; production had SSG and `#ng-state`. The parent grid is outside this worktree's scope and is not mounted, so an in-page filter interaction is pending grid integration; the isolated component tests exercise the controls.
- The full suite reported 1029/1032 passing with two workers; the remaining static-template test passed in isolation (97/97), while two pre-existing image-generator oversized AVIF tests still timeout at 30 seconds when rerun in isolation (24/26 passed).

## Spec Change Log

## Review Triage Log

| Reviewer / finding | Verdict | Evidence and route |
| --- | --- | --- |
| Self-review: active chip focus and network | false | The model returns empty effects for a same selection; an inline SVG avoids icon requests, and component tests assert no HTTP requests. |
| Self-review: isolated filter absent in page | false | Parent-owned grid integration is explicitly excluded from this worktree; isolated component and model tests exercise the interactions. |

## Verification

**Commands:**
- `npx ng test --watch=false --include=src/app/behaviors/project-filter.behavior.spec.ts --include=src/app/features/projects/project-filter.spec.ts` -- expected: targeted tests pass.
- `npx prettier --check <owned TypeScript/HTML/SCSS paths>` -- expected: clean.
- `npm run build:pages && npm run verify:static` -- expected: build and static checks pass when parent grid is integrated.
