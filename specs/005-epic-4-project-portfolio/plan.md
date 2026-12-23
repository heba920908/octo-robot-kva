# Implementation Plan: Epic 4 — Project Portfolio

**Branch**: `epic-4` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

## Summary

Implement and integrate all five Project Portfolio stories in separate story worktrees. The grid
and content contract are foundational; filters and detail share the grid; carousel is embedded in
detail; quote reuses Epic 3's composer and replaces detail history.

## Technical Context

- Angular 22 standalone OnPush components, strict TypeScript, signals, Material/CDK and SCSS tokens.
- `src/app/core/content/projects.content.ts` is the typed content; Markdown docs in `content/projects/`.
- `src/app/core/schemas/project.schema.json` and `src/app/core/schemas/design-tokens.json` govern data/layout.
- `src/app/core/layers` is the sole modal/history owner; `src/app/core/effects` executes typed effects.
- Existing `src/app/core/contact` and composer own the draft and Service selection.
- Verification archives: `.agents/workspace/spec-kit/baselines/project@2026-12-23.json` and
  `.agents/workspace/spec-kit/layout-cases/projects/`.

## Constitution Check

All work follows the behavior-model-before-Act rule, colocated tests and one spec per epic. New
content-only Project changes do not alter components. The Project grid uses the token definition
and photo schema; all data is validated using Ajv in tests only.

## Structure

- `src/app/behaviors/`: `project-filter`, `project-detail`, `project-carousel`; extend `service-cta-prefill`.
- `src/app/features/projects/`: grid, filter, detail, carousel and detail controller.
- `src/app/core/content/`: Projects and facade; `src/app/core/layers/`: registration and replacement.
- `specs/005-epic-4-project-portfolio/`: feature contract and traceable tasks.

## Verification

Run Angular tests, Pages build and static verification; browser-check dev and production, no-JS,
keyboard focus/history, filter requests, carousel and quote at 360/768/1440 CSS px.
