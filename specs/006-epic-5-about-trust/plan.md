# Implementation Plan: Epic 5 — About kVA and Trust

**Branch**: `epic-5` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md) |
**Data model**: [data-model.md](data-model.md)

## Summary

Implement the three independently testable stories in separate worktrees. Integrate their content
through the shared facade and page shell, preserve cross-story Trust/Clientes visibility, and guard
Project client proof fields centrally.

## Technical Context

- Angular 22 standalone OnPush components, strict TypeScript, SCSS tokens and Vitest.
- `src/app/core/content/` owns typed executable content; Markdown in `content/` is editorial.
- `src/app/core/schemas/{nosotros,trust-item,client}.schema.json` govern data; design tokens
  govern layouts. `src/app/core/schemas/design-tokens.json` is mirrored from SCSS tokens.
- Shared responsive images and section navigation are reused; no new behavior model is required
  because the three stories are static, with no new interaction.
- Verification archives: `.agents/workspace/spec-kit/baselines/epic-5@2026-12-28.json` and
  `.agents/workspace/spec-kit/layout-cases/epic-5/`.

## Constitution Check

The feature spec is one per epic, includes all three stories and was clarified against planning
and existing content. Content must be executable and schemas validated in tests only. No
unpermitted data may appear in HTML or metadata; absent content must not leave empty labels.

## Structure

- `src/app/features/nosotros/`, `src/app/features/trust/`, `src/app/features/clients/`: static UI.
- `src/app/core/content/`: typed data and facade publication filters.
- `src/app/app.{ts,html}`: sections and visible navigation integration.
- `src/app/features/projects/project-detail.ts`: permission-gated client proof.

## Verification

Run focused and full Angular tests, Pages build and static verification. Inspect development and
production browser output, including no-JS, 320/768/1024 widths, section visibility and absence
of unpermitted client names.
