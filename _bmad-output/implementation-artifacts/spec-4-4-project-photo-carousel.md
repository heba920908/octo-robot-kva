---
title: 'Story 4.4: Project Photo Carousel'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'oneshot'
story_key: '4-4-project-photo-carousel'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Project detail needs an accessible, finite photo carousel that allows visitors to inspect brochure photos without leaving the page.

**Approach:** Implement a standalone OnPush `app-project-carousel` and pure `project-carousel` model for next, previous, wrap, thumbnail selection and swipe (at least 40 px). Use facade strings/images, responsive contain-fit imagery, an ink-2 stage with alt fallback, adjacent preloads, and no autoplay. Render arrows and counter only for multiple photos; thumbnails are available at 768 px and up. Keyboard navigation only applies while focus is inside the region; buttons remain alternatives to touch. Single-photo and unsupported transitions produce no navigation effects. Keep focus on the originating control.

</frozen-after-approval>

## Implementation Notes

- Owned files: `src/app/behaviors/project-carousel.behavior.{ts,spec.ts}`, `src/app/features/projects/project-carousel.{ts,html,scss,spec.ts}`, and this artifact. Grid/detail/layers/facade remain untouched.
- The facade supplies `carousel*` UI strings and `images` keyed by photo ID; the shared responsive image component supplies AVIF/WebP/JPEG. The model owns index and wrap rules; the component owns input, events and DOM behavior.
- The parent explicitly approved full implementation; no checkpoint is required.
- Native delegated events are attached after render; CSS-only thumbnail visibility is gated at 768 px. The live status is initially set to the first photo and updates through the effect runner without moving focus.
- The standalone carousel is not mounted in grid/detail (outside owned scope); its DOM behavior is verified in jsdom and the existing page is checked in Chromium.

## Review Triage Log

- Self-review: no remaining finding. The carousel model bounds counts and indices, validates horizontal swipes, and emits no effect for unsupported events; native event handling and fallback behavior are covered by colocated tests.

## Verification

- `npx ng test --watch=false --include='src/app/behaviors/project-carousel.behavior.spec.ts' --include='src/app/features/projects/project-carousel.spec.ts' --include='src/styles/styles.spec.ts'` — targeted model/component/style guard passes.
- `npm run build:pages && npm run verify:static` — passes; initial bundle 486.06 kB raw / 114.16 kB transfer, with pre-existing header/composer style warnings.
- Chromium development and isolated Pages preview — title, `lang="es-MX"`, single `h1`, production SSG and `#ng-state`, and no console/network errors.
- The full default suite has two pre-existing 30-second image-generator timeout failures in `scripts/build-images.spec.ts` (oversized Hero/card); running with longer global timeouts does not override their explicit 30-second limit. The two-worker run also exposed the default 5-second timeout in two existing content/static tests; increasing the global timeout resolved those.
