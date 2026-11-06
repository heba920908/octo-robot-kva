# US12 Contact CTA Contract

The approved Story 3.1 spec controls this contract (FR-031; BMAD UX-DR23, UX-DR25, AD-7; `3.1-AC-01`..`3.1-AC-04`).

## Behavior model (`src/app/behaviors/contact-cta.behavior.ts`)

Id `contact-cta`, actor Visitor, acceptance `['3.1-AC-02']`. State `{kind:'closed'}` | `{kind:'open', source}`;
sources `header`, `header-sheet`, `hero`, `contact-section`. Events `open{source}`, `close-button`,
`escape{selectOpen}`, `scrim`, `back`.

| State  | Event                                               | Result                                             |
| ------ | --------------------------------------------------- | -------------------------------------------------- |
| closed | `open{source}`                                      | `{open, source}`, `[layer open contact-composer]`  |
| open   | `close-button`, `scrim`, `escape{selectOpen:false}` | closed, `[layer close, focus invoker]`             |
| open   | `back`                                              | closed, `[focus invoker]` (entry already consumed) |

Invoker ids: `header-cta`, `menu-toggle` (for `header-sheet`), `hero-cta`, `contact-cta`.
`escape{selectOpen:true}`, open-while-open, close-while-closed, unknown or malformed input return `null`.

## Layers

Only `core/layers` calls `MatDialog` (`disableClose`, `closeOnNavigation:false`, `restoreFocus:false`).
Everything but `.cdk-overlay-container` is `inert`; one history entry; Esc/scrim reported through `onDismiss`.

## Adapter and UI

`ContactCta.request(source)` closes the Mobile menu first. `ContactCta.listen(host)` is registered before
`SectionNavigation.listen`. CTAs get `id`, `data-contact-cta`, `aria-haspopup="dialog"` only after `enhanced()`.
Prerendered HTML contains none of these and no composer markup.
