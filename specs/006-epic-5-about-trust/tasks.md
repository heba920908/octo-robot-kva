# Tasks: Epic 5 — About kVA and Trust

**Input**: [spec.md](spec.md), [plan.md](plan.md), [data-model.md](data-model.md),
[contract](contracts/about-trust.md), BMAD Epic 5.

## Phase 1: Setup

- [x] T001 Create isolated story worktrees `story-5-1`, `story-5-2` and `story-5-3`.
- [x] T002 Compile Epic 5 context and clarify the single epic specification.

## Phase 2: Foundational

- [x] T003 [US21] Define and validate Nosotros data in `src/app/core/schemas/nosotros.schema.json`.
- [x] T004 [US22] Define Trust data and evidence in `src/app/core/schemas/trust-item.schema.json`.
- [x] T005 [US23] Define client permissions and groups in `src/app/core/schemas/client.schema.json`.

## Phase 3: US21 / BMAD 5.1 — Nosotros (P1)

- [x] T006 [US21] Publish editorial and executable Nosotros copy and six values.
- [x] T007 [US21] Render the responsive, static `#nosotros` and absence fixture.

## Phase 4: US22 / BMAD 5.2 — Confirmed Trust (P1)

- [x] T008 [US22] Validate and filter Trust claims and required evidence.
- [x] T009 [US22] Render confirmed stat rows and validate Hero proof segments against Trust/site facts.

## Phase 5: US23 / BMAD 5.3 — Clients and Permission (P1)

- [x] T010 [US23] Publish five editorial client groups and permission fixtures.
- [x] T011 [US23] Render permitted text-only groups and hide unpermitted names/items.
- [x] T012 [US23] Resolve Project client IDs and gate the Cliente field by permission.

## Phase 6: Integration and Verification

- [x] T013 Integrate shared facade, app shell and navigation, with independent absence rules.
- [x] T014 Run full tests, Pages build/static verification and real-browser checks.
- [x] T015 Record story and epic sprint status and merge the story branches into `epic-5`.
