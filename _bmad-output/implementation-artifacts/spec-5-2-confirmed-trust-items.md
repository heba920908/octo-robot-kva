---
title: 'Story 5.2: Confirmed Trust Items'
type: 'feature'
created: '2026-12-28'
status: 'done'
route: 'dispatch'
baseline_commit: '22aeb6dc38e41d5f60fb5a869239c60b4c2adc4a'
story_key: '5-2-confirmed-trust-items'
review_loop_iteration: 0
context:
  - '{project-root}/../octo-robot-kva/_bmad-output/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Buyers need verifiable credibility claims, but confirmation and evidence are not interchangeable with brochure publication.

**Approach:** Seed the three launch Trust items, default unpublished unless already editorially recorded as a site fact, render only confirmed rows, and provide independently testable Hero proof validation. The shared facade, app and header are parent-owned; this component exposes rows only.

## Boundaries & Constraints

**Always:** Immutable slug IDs; validated claim, kind, `confirmed` and optional evidence; no registration/certification without evidence, including when unconfirmed. Published-only resolver; optional input for parent wiring, fallback to filtered launch data. Existing `3+ años` and `Cobertura en todo México` are recorded in `content/site.md` and `content/hero.md` as existing site facts, not new permission or independent evidence; both are confirmed for Trust, with no evidence fabricated. NOM remains unconfirmed without supplied evidence. Keep Hero visible when the section is hidden. Use standalone OnPush and tokens, no template literals for published strings, and no duplicate facade/section navigation.

**Never:** Edit shared facade, app, header, hero content, UI strings, sprint status, epic context or shared specs. No `#confianza` or section title in this component; parent wraps Trust and Clients. Do not silently substitute brochure publication for confirmation or written client permission.

## I/O & Edge-Case Matrix

| Scenario     | Input / State                                          | Expected Output / Behavior                                      | Error Handling                                                |
| ------------ | ------------------------------------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------- |
| Launch       | Three editorial/typed items                            | Two confirmed general items in content order; NOM hidden        | No invented evidence                                          |
| Registration | Kind registration/certification, absent/blank evidence | Schema and resolver fail, even if unconfirmed                   | Item ID and field named                                       |
| Visibility   | Empty or unconfirmed input                             | No rows or wrapper; component fallback only for `undefined`     | Explicit `[]` stays empty                                     |
| Proof        | Hero segments, confirmed items and typed site facts    | Every nonempty segment matches an exact confirmed claim or fact | Unknown, unconfirmed-only, empty or unsupported segment fails |
| IDs          | Duplicate slug, invalid ID or wrong item field         | Validation fails naming item/field                              | No publication of malformed data                              |

</frozen-after-approval>

## Code Map

- Worktree: `/home/arturo_hernandez/repos/github/octo-robot-kva-story-5-2`, branch `story-5-2`; use `git -C` or `cd` there for every repository command. Do not edit the parent worktree. Parent owns sprint-status and shared specs; do not modify them.
- `content/site.md`, `src/app/core/content/site.content.ts` and `content/hero.md` — existing editorial facts; unchanged. Brochure text extract has no numeric claim or NOM evidence.
- `src/app/core/schemas/service.schema.json` and `src/app/core/content/projects.content.spec.ts` — Ajv2020/typed/editorial parity patterns.
- `src/app/features/services/services.{ts,html,scss,spec.ts}` — standalone OnPush, semantic rendering and token patterns; not edited.
- `src/app/core/content/hero-proof.ts` — standalone helper; parent wires it to validation/tests without editing Hero content.
- `src/app/features/trust/*` — component only; parent owns the `#confianza` shell and shared `trustTitle`.

## Tasks & Acceptance

**Execution:**

- [x] `content/trust/*.md`, `src/app/core/content/trust.content.{ts,spec.ts}`, `src/app/core/schemas/trust-item.schema.json` — seed, validate and filter ordered data; test editorial parity and failure fields.
- [x] `src/app/core/content/hero-proof.{ts,spec.ts}` — validate each proof segment against confirmed Trust claims or typed site facts; test available data and failures.
- [x] `src/app/features/trust/*` — render rows only, with optional evidence beside the item, and test launch/fixture/empty inputs and token-based responsive layout.
- [x] `_bmad-output/implementation-artifacts/spec-5-2-confirmed-trust-items.md` — record verification and commit.

**Acceptance Criteria:**

- Given three seed documents and schema, when validation runs, then each ID, claim, kind and confirmed flag is validated; registration/certification without evidence fails (5.2-AC-01).
- Given confirmed and unconfirmed data, when prerendering, then only confirmed items appear in content order, with stat/caption and optional evidence; rows stack below 768 px (5.2-AC-02).
- Given Hero proof, when validation runs, then confirmed Trust claims or site facts are accepted and unsupported segments fail; Hero remains independent of Trust visibility (5.2-AC-03).
- Given empty or unconfirmed data, when rendering, then this component emits no rows or placeholders; parent can hide section/header only when clients are also absent (5.2-AC-04).

## Implementation Notes

- `trust.content.ts` exports raw `trustItems`, filtered `confirmedTrustItems`, and
  `resolveTrustItems(docs)`; the standalone component can fall back without importing the facade.
  `trust-items.ts` is the internal implementation; the repository's production content guard
  requires imports of raw `*.content` modules to go through the facade. The component and proof
  helper import this internal module instead; facade and section visibility remain parent-owned.
- NOM remains a general, unconfirmed entry because no evidence was supplied; promoting it to
  registration or certification requires evidence, even while unconfirmed.
- Optional editorial stat/caption parts preserve the exact claim in DOM order; invalidly
  mismatched display parts do not replace the published claim.

## Spec Change Log

## Review Triage Log

- Direct implementation review: no outstanding findings; matrix scenarios are covered by
  colocated tests. Shared facade, app, header and Hero content were not edited.
- Blind: parent facade/Hero adoption — out of scope: explicitly parent-owned wiring; independent
  helper and parent-importable exports are provided. The current facade does not yet import Trust.
- Blind/edge: whitespace in claims/facts — low, patched by trimming known values; delimiter in
  exact claims — low, patched by whole-claim precedence before segmentation.
- Edge: optional general evidence explicitly `undefined` — low, patched to match Ajv's absent
  semantics; registration/certification still require nonblank evidence.
- Blind: duplicate caption when no stat is supplied — low, patched by suppressing a suffix caption.
- Blind: reversed visual/DOM claim order — low, patched by removing CSS reordering.
- Blind: Safari list semantics — low, patched with `role="list"` and a unit assertion.
- Verification: Hero existing-test adoption — out of scope: `hero.content.spec.ts` explicitly
  parent-owned; helper tests use actual Hero/site data and parent can wire the helper.
- Verification: browser breakpoint assertion absent from normal suite — out of scope: parent
  performs browser; isolated Chromium manually covered 320/767/768/1024/1440 and source unit
  assertions cover token-based breakpoint wiring.

## Verification

- `npx ng test --watch=false` — focused and full suites.
- `npm run build:pages && npm run verify:static` — production and served HTML baseline.
- `npx prettier --check <owned files>` — owned-file formatting.
- Focused Trust/Hero/component/token tests passed. The full suite passed (56 files, 1,178
  tests) with `VIPS_CONCURRENCY=1 npx ng test --watch=false --runner-config
.agents/workspace/trust-vitest.config.mjs` (one worker and a 30-second default timeout).
  The default full-suite invocation had unrelated image-test timeouts; the same image tests
  passed with constrained libvips concurrency and the extended default timeout.
- The final focused run included the production content guard: 132 tests passed. The final
  full run again passed 1,178 tests; Pages build, static verification and Prettier passed.
- `npm run build:pages && npm run verify:static` passed; owned-file Prettier check passed.
- Chromium: development and Pages preview passed title, `lang="es-MX"`, single `h1`,
  Hero visibility, network/console and hydration/SSG checks. The isolated Trust fixture
  verified 320/767/768/1024/1440 px stacking/row layout; Trust is not mounted in this worktree
  because the shared parent owns wiring.
- Implementation commit: `6251e7f95d44b4b73950685633464319c9d09c79`.
