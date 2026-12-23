---
title: 'Story 4.1: Project Grid with the Nine Brochure Projects'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
baseline_commit: 'f8a3f2c85ef511b3bed4716e0a2aaf82965d3501'
story_key: '4-1-project-grid-with-the-nine-brochure-projects'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Facilities managers cannot evaluate kVA’s actual brochure Projects without a readable portfolio.

**Approach:** Implement nine Spanish brochure Projects and their 20 photos as typed, validated content and a static-first, token-driven project grid. Support optional editorial evidence and placeholders without fabricating claims. Keep filtering, detail and app wiring separate.

## Boundaries & Constraints

**Always:** Immutable unique slug IDs; known Service IDs; photo alt in Spanish (≤125 characters, not title), exact source `Brochure kVA 2025` and license `supplied by kVA`. The titles and photo order come from the brochure. Cards are readable without JS; card photos are decorative, lazy, and retain 4:3 space. Section disappears when empty. The title band uses wiring-technician, overlay and white logo; the grid is 1/2/3 columns. Use facade for UI/services/images and local projects export until parent integrates it.

**Never:** Edit core facade/app wiring, filters, detail, carousel, contact or sprint status; add dependencies or invent project evidence. Do not include the untracked epic context in this story’s commit.

## I/O & Edge-Case Matrix

| Scenario    | Input / State                     | Expected Output / Behavior                                | Error Handling                          |
| ----------- | --------------------------------- | --------------------------------------------------------- | --------------------------------------- |
| Launch      | Nine brochure Projects, 20 photos | All titles in served HTML; known Services; 7/2 allocation | Invalid content names Project and field |
| No Projects | Empty fixture                     | No section                                                | Header visibility is parent-owned       |
| No photo    | Project has no remaining photo    | Unpublished                                               | Filter out before rendering             |
| Placeholder | Fixture flag true                 | `Ejemplo Ilustrativo` on photo and in enhanced title name | Optional evidence not fabricated        |
| No JS       | Initial prerender                 | Static headings and all cards; no detail affordance       | No dead button                          |

</frozen-after-approval>

## Code Map

- `content/projects/<slug>.md` and `src/app/core/content/projects.content.ts`: editorial/typed data; IDs and photo counts from `EXPERIENCE.md` and existing `images.content.ts`.
- `src/app/core/schemas/project.schema.json` and `projects.content.spec.ts`: Ajv 2020 and Markdown parity.
- `src/app/features/projects/projects.{ts,html,scss,spec.ts}`: grid and integration seams for filter/detail.
- `src/app/core/content/content-facade.ts`: existing UI, Services and images; parent wires Projects into facade.
- `src/app/shared/responsive-image/*`: responsive AVIF/WebP/JPEG, intrinsic dimensions and lazy loading.

## Tasks & Acceptance

**Execution:**

- [x] Add nine Markdown docs and typed Projects with photo metadata and `resolveProjects`.
- [x] Add and test a draft-2020-12 schema, IDs, Services, photo metadata and editorial parity.
- [x] Add the grid, title band, static fallback and conditional enhanced button seam; cover rendering and failure states.
- [x] Verify targeted tests, formatting and production build; report browser checks and commit only owned paths.

**Acceptance Criteria:**

- Given launch content, when validated, then IDs equal docs, nine Projects have 20 unique photos and Service mapping resolves (4.1-AC-01).
- Given prerender, when viewed, then the title band, all titles, static headings and decorative lazy 4:3 photos appear (4.1-AC-02).
- Given a placeholder fixture, when rendered, then the photo badge is visible and included in enhanced title naming (4.1-AC-03).
- Given no Projects, when rendered, then the section is absent (4.1-AC-04); parent wires header visibility.
- Given loading/failed photos, when rendered, then 4:3 space and title remain (4.1-AC-05).

## Implementation Notes

- Added nine editorial/typed Projects and 20 photos; `resolveProjects` validates duplicate IDs and Service resolution and omits Projects with no remaining photos.
- The grid consumes facade Services/UI/images and facade Projects when available; isolated rendering accepts an explicit Projects input. Parent integration adds `ContentFacade.projects`; app wiring, filters and detail remain separate.
- Static and enhanced markup share a stable `project-card-<id>` target; `projectOpen` emits `{projectId, invokerId}` for parent wiring.
- Browser validation uses an ignored standalone Angular host because app wiring belongs to the parent.

## Spec Change Log

## Review Triage Log

| ID  | Verdict | Evidence / Disposition                                                                                                                                                           |
| --- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | low     | Mobile corner-rule decoration could extend 12 px outside 320 CSS px; clipped to its title band without clipping content.                                                         |
| R2  | low     | The isolated standalone host exposed an Angular lazy-LCP warning when it put Projects first; the real page has its existing prioritized Hero and Project cards must remain lazy. |

## Design Notes

Static headings are replaced by title buttons only after enhancement; project and filter integration is parent-owned. `data-project-id` and `aria-haspopup` are only added to enhanced title buttons.

## Verification

**Commands:**

- `npx ng test --watch=false --include='src/app/core/content/projects.content.spec.ts' --include='src/app/features/projects/projects.spec.ts'`
- `npm run build:pages`
- `npm run verify:static`

- Focused project/style tests: 31 passed; production content guard: passed; production build/static verification: passed.
- Chromium standalone: 9 static titles and no buttons with JS disabled; SSG/state present; 320/768/1024 responsive columns and no horizontal page scroll. The real production preview retained SSG/state and one h1.
- An initial full-suite run hit existing image/fixture timeouts under parallel load; focused reruns passed.
