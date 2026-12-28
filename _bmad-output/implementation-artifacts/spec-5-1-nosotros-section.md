---
title: 'Story 5.1: Nosotros Section'
type: 'feature'
created: '2026-12-28'
status: 'done'
route: 'dispatch'
baseline_commit: '22aeb6dc38e41d5f60fb5a869239c60b4c2adc4a'
story_key: '5-1-nosotros-section'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Visitors need to evaluate kVA’s philosophy, mission, vision and values before contacting it; unsupported brochure copy must not be published.

**Approach:** Provide Spanish editorial and typed executable Nosotros content, validate it, and implement a static-first Angular section with responsive photo, paper panel and content-driven values.

## Boundaries & Constraints

**Always:** Use `kVA` casing and the six launch values: Excelencia, Seguridad, Integridad, Compromiso, Colaboración, Adaptabilidad. No unsupported superlatives. Semantic h2/h3, definition list, decorative frames, 320 px reflow and no-JS HTML. Input supports explicit `null` for absence. Existing shared UI title key and image metadata are reusable. Content additions/removals require no component edit.

**Never:** Edit sprint status, epic context, app wiring, shared facade, shared specs or parent worktree. Do not fabricate copy approval or claims. No new interaction model or dependencies; no browser work (parent integration owns it).

## I/O & Edge-Case Matrix

| Scenario     | Input / State             | Expected Output / Behavior                                         | Error Handling                           |
| ------------ | ------------------------- | ------------------------------------------------------------------ | ---------------------------------------- |
| Launch       | Content with six values   | Philosophy, essence, mission, vision and all values in served HTML | Validation names item and field          |
| Fixture      | Optional content supplied | Renders supplied title and values                                  | No default merge for explicit input      |
| Absence      | Explicit `null`           | No section; parent hides header link                               | No placeholder                           |
| Content-only | Add or remove a value     | Definition list changes without component edits                    | Invalid/duplicate values fail validation |

</frozen-after-approval>

## Code Map

- `content/nosotros.md`: editorial source; `src/app/core/content/nosotros.content.ts`: typed contract and public export; `src/app/core/schemas/nosotros.schema.json`: draft 2020-12 content shape.
- `src/app/features/nosotros/*`: standalone OnPush component, static template, styles and tests; the parent integration re-exports the canonical resolver and type through the facade and removes the temporary feature-local symlink.
- `src/app/core/content/content-facade.ts` and `src/app/core/content/ui-strings.content.ts`: parent-owned integration; existing `aboutTitle`/`navAbout` and image metadata are read-only dependencies.
- `src/app/shared/responsive-image/*`: responsive AVIF/WebP/JPEG, intrinsic size and lazy photo; `src/styles/_tokens.scss`: colors, spacing and typography.
- `epic-5-context.md`: planning constraints (read from parent only).

## Tasks & Acceptance

**Execution:**

- [x] Add editorial copy, typed content and schema; validate every field and published language.
- [x] Add responsive split, bands, corner frames and values list; accept an optional input and explicit null.
- [x] Add content/component tests, format owned files, run focused tests and build; commit only owned paths.

**Acceptance Criteria:**

- Given launch content, when validated, then philosophy, mission, vision and six named/described values pass, while superlatives and `KVA` fail.
- Given prerender, when viewed, then photo is 5/12 at ≥1024, paper 7/12, photo band above below; bands and semantic values are present; bottom-left title frame is always present and top-right content frame is desktop-only.
- Given content-only value changes, when rebuilt, then the definition list reflects those changes without component edits.
- Given explicit null, when rendered, then no section or placeholder appears; facade and header integration is parent-owned.

## Implementation Notes

- The core content module owns and publicly exports `nosotros`, `NosotrosContent` and `resolveNosotros`. The parent facade re-exports the resolver/type, so the integrated component consumes only the facade and has no feature-local symlink.
- The section defaults to launch data only when its optional signal is undefined; explicit `null` suppresses the section. The parent will pass facade data to `content`.
- The isolated default title used `navAbout`; parent integration uses the equivalent `aboutTitle` facade key. The image uses existing `electrical-panel-technician` metadata and the shared responsive component.

## Spec Change Log

## Review Triage Log

| ID  | Verdict | Evidence / Disposition                                                                                                                                                      |
| --- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | medium  | Component bypassed resolver; patched to validate supplied/default content before publication.                                                                               |
| B2  | medium  | Ajv accepted unsupported copy; patched schema and tests. Identical values are unique by schema; semantically duplicate names are rejected by resolver.                      |
| B3  | medium  | Alternate incorrect brand casing passed; patched exact `kVA` comparison and schema.                                                                                         |
| B4  | false   | The user explicitly selected `navAbout` when suitable; it is the existing heading and navigation label. `aboutTitle` is identical but not required.                         |
| B5  | medium  | Empty fields/values were accepted; patched with field-specific resolver errors and tests.                                                                                   |
| B6  | low     | Unicode-equivalent duplicate names could bypass tracking; patched NFC normalization.                                                                                        |
| B7  | false   | The component content-only fixture and editorial/typed parity prove list changes without component edits; parent owns app wiring and production integration/browser checks. |
| E1  | medium  | `kVa`, `KvA` and `KVa` passed; patched casing comparison.                                                                                                                   |
| E2  | medium  | `las mejores` and `el más alto estándar` passed; patched schema and resolver.                                                                                               |
| E3  | medium  | Blank required strings and empty values passed; patched field-specific validation.                                                                                          |
| E4  | low     | Decomposed accents could produce duplicate names; patched NFC normalization.                                                                                                |
| E5  | medium  | The component bypassed resolver; patched and covered with invalid-fixture tests.                                                                                            |
| V1  | medium  | Integration gap: invalid fixture could render; patched component and test.                                                                                                  |
| V2  | false   | Browser viewport checks are explicitly parent-owned; isolated source verification now asserts the desktop frame and direction of each sub-head rule.                        |

## Verification

- `npx ng test --watch=false --include='src/app/core/content/nosotros.content.spec.ts' --include='src/app/features/nosotros/nosotros.spec.ts'`
- `npm run build:pages`
- `npm run verify:static`

- Focused content, component, layer and production content-guard tests: 191 passed.
- Full suite: 1,162 passed using two workers and an ignored 60-second fixture timeout configuration.
- Production Pages build and isolated static verification passed; parent integration owns browser checks.
