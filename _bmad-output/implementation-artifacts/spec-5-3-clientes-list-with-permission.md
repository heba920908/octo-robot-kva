---
title: 'Story 5.3: Clientes List with Permission'
type: 'feature'
created: '2026-12-28'
status: 'done'
route: 'dispatch'
baseline_commit: '22aeb6dc38e41d5f60fb5a869239c60b4c2adc4a'
story_key: '5-3-clientes-list-with-permission'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Visitors need credible client evidence, but names and items may not be published without explicit permission.

**Approach:** Provide the five brochure p09 client groups as editable, validated content and a standalone static-first list that only exposes permitted groups. Resolve the optional Project client proof from the same permission. The parent integrates the shared facade, section and Project detail.

## Boundaries & Constraints

**Always:** Immutable unique slug IDs; a single permission flag covers group name, scope and items; defaults false without written evidence. Preserve Content-doc order and each group’s item order; omit unpermitted names/items everywhere rendered, including HTML and metadata. The optional input is `readonly ClientGroup[] | undefined` with default `undefined`; fallback uses only exported permitted groups. The list has a nested heading and no section ID. Project titles are exempt. All UI strings use the existing facade. No new interaction behavior is needed.

**Never:** Edit shared facade, app, header, Project detail, Hero, UI strings, sprint status, epic context or shared specs. Do not invent permissions or change Project content. Keep group assignments from planning evidence; do not silently treat brochure publication as permission.

## I/O & Edge-Case Matrix

| Scenario               | Input / State                                           | Expected Output / Behavior                              | Error Handling                                                       |
| ---------------------- | ------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------- |
| Default launch         | Five groups; no written permission                      | No client block or names in HTML                        | Keep typed/editorial data                                            |
| Permitted fixture      | Groups in mixed permission and order                    | Only permitted groups; sorted by order; items unchanged | Omitted names and items, including metadata                          |
| Explicit empty input   | `[]`                                                    | No heading or block                                     | Do not restore fallback                                              |
| Optional Project proof | Known ID with permission true/false; unknown ID         | Permitted group name only; otherwise undefined          | No separate Project flag; throw on unknown reference when validating |
| Invalid content        | Duplicate ID, blank item/name, invalid order/permission | Validation names item and field                         | Fail, never publish                                                  |

</frozen-after-approval>

## Code Map

- `content/clients/*.md`: five brochure groups; editorial frontmatter mirrors typed data; permission evidence must be explicitly recorded.
- `src/app/core/content/clients.content.ts`: group type, raw data, sorted permission filter and Project proof ID helper.
- `src/app/core/schemas/client.schema.json`: draft 2020-12 content contract; tests use Ajv2020 plus ajv-formats.
- `src/app/features/clients/*`: standalone OnPush `app-clients`, `h3` and group `h4`, no `#confianza`.
- `src/app/features/projects/project-detail.ts`: parent-owned; it currently has legacy `client?: string` and a non-validating optional `clientGroupId`; parent owns wiring and additions.
- `src/app/core/content/content-facade.ts`, `ui-strings.content.ts`: existing `clientsHeading` and format API; parent will expose permitted groups.
- Planning brochure p09 and `EXPERIENCE.md` confirm five groups; mockup supplies exact item spellings and assignments. p09 group-to-item assignment remains an assumption to confirm, not permission.

## Tasks & Acceptance

**Execution:**

- [x] `content/clients/*.md`, `src/app/core/content/clients.content.ts` — seed five groups; enforce data and permission boundaries.
- [x] `src/app/core/schemas/client.schema.json`, `src/app/core/content/clients.content.spec.ts` — validate content, IDs, order and permission with item/field diagnostics.
- [x] `src/app/features/clients/*` — build static grouped typography, responsive columns and omission semantics; test the optional input and no-JS-ready markup.
- [x] `src/app/core/content/clients.content.ts` — export the ID-to-permitted-name helper for parent integration without an extra feature-to-content import.
- [x] Run focused tests, format owned files, production build/static guard and commit with the required trailer.

**Acceptance Criteria:**

- Given brochure p09, when validating, then exactly five groups and their IDs/slugs/items resolve (5.3-AC-01).
- Given mixed permission, when rendering, then only permitted names/scopes/items are served and their order is stable (5.3-AC-02).
- Given no permitted groups, when rendering without JS, then no Clientes heading or list is served (5.3-AC-03).
- Given a Project ID, when resolving client proof, then only a known permitted group yields a display name; titles are exempt (5.3-AC-04).

## Implementation Notes

- Seeded all brochure groups with `permission: false`; the mockup supplies the exact item spellings and assignments, pending kVA confirmation.
- Exported raw `clientGroups`, filtered `permittedClients`, and `resolveClientGroups`; component fallback is exported permitted data only, and explicit empty inputs stay empty.
- Exported `resolveProjectClient`; legacy `ProjectContent.client` and parent-owned wiring remain untouched. Feature uses `ContentFacade.clients` (parent integrates exported `permittedClients`) and a safe empty fallback when isolated before that integration, preserving the content guard.
- Public component input is `groups`; parent passes `[groups]="content.clients"`.

## Spec Change Log

## Review Triage Log

| ID  | Verdict | Evidence / Disposition                                                                                                                                                                                                                 |
| --- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | low     | Runtime now rejects blank names/items, scope and invalid order/permission with group and field; typed data are also schema-validated.                                                                                                  |
| R2  | false   | The exported `ClientGroupId` is the known slug union for parent Project references; `ClientGroup.id` and lookup accept strings to support test groups and unknown references, as required.                                             |
| R3  | false   | No evidence field is required; the explicit contract has one boolean and defaults false without written permission. The editorial documents record that absence.                                                                       |
| R4  | false   | Equal order is stable in input order (modern ECMAScript sort); a test proves tied groups retain Content-doc order.                                                                                                                     |
| R5  | low     | Added `role="list"` because CSS removes markers and Safari can drop list semantics.                                                                                                                                                    |
| R6  | false   | The standalone component is static and emits no JS-dependent markup; focused tests assert output, and parent explicitly owns browser/prerender integration.                                                                            |
| R7  | false   | Parent owns Project-detail integration and its shared facade; this worktree does not contain the reviewer’s described facade implementation. The core helper is exported, and no feature-to-content runtime import bypasses the guard. |
| R8  | low     | Added a TestBed provider override for a populated fallback and contrasts omitted input with explicit empty input.                                                                                                                      |
| R9  | false   | Parent owns unknown-reference validation and Project detail; this story’s standalone unknown lookup returns undefined and separate reference validation throws.                                                                        |
| R10 | low     | Added selector-specific source assertions for both column counts and alignment; parent owns real-browser viewport checks.                                                                                                              |
| R11 | low     | The edge-case reviewer separately found blank permitted data could render; R1’s runtime field validation also addresses this independent finding.                                                                                      |
| R12 | false   | The edge-case reviewer separately noted TestBed is JavaScript; this component emits no enhancement-dependent markup, and parent explicitly owns real-browser/no-JS integration.                                                        |

## Verification

**Commands:**

- `npx ng test --watch=false --include='src/app/core/content/clients.content.spec.ts' --include='src/app/features/clients/*.spec.ts'`
- `npx prettier --write` on owned files.
- `npm run build:pages` and `npm run verify:static`; parent owns browser integration.
- Focused client and content-guard run: 122 passed. Production prerender/static verification passed; all owned files pass Prettier.
- Full suite: 1167 passed and one pre-existing image-generator test timed out at its explicit 30-second limit; the same test passed in isolation (27.82 seconds).
