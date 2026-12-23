# Tasks: Epic 4 — Project Portfolio

**Input**: [spec.md](spec.md), [plan.md](plan.md), [data-model.md](data-model.md), and
[contracts/project-portfolio.md](contracts/project-portfolio.md).

## Phase 1: Setup

- [x] T001 Create isolated story worktrees and the epic integration branch (Git worktrees `story-4-1` through `story-4-5`).

## Phase 2: Foundational

- [x] T002 [US16] Define Project/photo entities and schema in `src/app/core/schemas/project.schema.json` and `src/app/core/content/projects.content.ts`.
- [x] T003 [US16] Resolve Projects and visible section in `src/app/core/content/content-facade.ts`.

## Phase 3: US16 / BMAD 4.1 — Grid and content (P1)

**Independent Test**: Nine static titles, 20 photo records, empty fixture, and responsive card layout.

- [x] T004 [P] [US16] Publish nine editorial records in `content/projects/` and validate 20 photos in `src/app/core/content/projects.content.spec.ts`.
- [x] T005 [US16] Render title band and responsive cards in `src/app/features/projects/projects.html` and `src/app/features/projects/projects.scss`.
- [x] T006 [US16] Register and hide the Projects section/header in `src/app/app.ts` and `src/app/app.html`.

## Phase 4: US17 / BMAD 4.2 — Filter (P1)

**Independent Test**: Populated Service chips, active-chip no-op, sparse fixture, live count and no-JS.

- [x] T007 [P] [US17] Add the pure model and transition tests in `src/app/behaviors/project-filter.behavior.ts` and `src/app/behaviors/project-filter.behavior.spec.ts`.
- [x] T008 [US17] Add chips, focus and live count in `src/app/features/projects/project-filter.ts` and `src/app/features/projects/project-filter.html`.
- [x] T009 [US17] Integrate selection and published-Service counts in `src/app/features/projects/projects.ts`.

## Phase 5: US18 / BMAD 4.3 — Detail (P1)

**Independent Test**: Open, dismiss and focus return; optional evidence and no-JS fallback.

- [x] T010 [P] [US18] Add pure model and tests in `src/app/behaviors/project-detail.behavior.ts` and `src/app/behaviors/project-detail.behavior.spec.ts`.
- [x] T011 [US18] Register typed Project dialog input in `src/app/core/layers/overlay-components.ts` and `src/app/app.config.ts`.
- [x] T012 [US18] Implement detail controller, title focus and evidence in `src/app/features/projects/project-detail-controller.ts` and `src/app/features/projects/project-detail.html`.

## Phase 6: US19 / BMAD 4.4 — Carousel (P1)

**Independent Test**: Arrow/keyboard/thumbnail/swipe transitions, one-photo and failed-image fixtures.

- [x] T013 [P] [US19] Add pure model and tests in `src/app/behaviors/project-carousel.behavior.ts` and `src/app/behaviors/project-carousel.behavior.spec.ts`.
- [x] T014 [US19] Add accessible carousel and image fallback in `src/app/features/projects/project-carousel.ts` and `src/app/features/projects/project-carousel.html`.
- [x] T015 [US19] Integrate carousel and responsive detail columns in `src/app/features/projects/project-detail.html` and `src/app/features/projects/project-detail.scss`.

## Phase 7: US20 / BMAD 4.5 — Quote (P1)

**Independent Test**: Project-to-composer history replacement, Service pre-fill and card focus restoration.

- [x] T016 [P] [US20] Extend Service pre-fill and tests in `src/app/behaviors/service-cta-prefill.behavior.ts` and `src/app/behaviors/service-cta-prefill.behavior.spec.ts`.
- [x] T017 [US20] Replace detail history and forward typed effects in `src/app/core/layers/layers.ts` and `src/app/core/effects/effects.ts`.
- [x] T018 [US20] Wire quote and originating focus in `src/app/core/contact/contact-cta.ts` and `src/app/features/projects/projects.ts`.

## Phase 8: Polish & Cross-Cutting

- [x] T019 Verify static output, tokens, and integrated flow in `scripts/verify-static-build.mjs` and `src/app/features/projects/projects-flow.spec.ts`.
- [x] T020 Record story and epic status in `_bmad-output/implementation-artifacts/sprint-status.yaml` and `specs/005-epic-4-project-portfolio/quickstart.md`.

## Dependencies & Execution Order

- US16 provides content/grid; US17 and US18 depend on it; US19 depends on detail; US20 depends on detail and existing composer.
- Story worktrees run in parallel for isolated models and components; integration merges in dependency order.
- MVP: US16; full Epic 4 includes US17–US20 and the integrated browser matrix.
