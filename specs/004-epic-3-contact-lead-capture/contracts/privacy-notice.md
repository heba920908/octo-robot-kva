# US13 Privacy Notice Contract

The approved Story 3.2 spec controls this contract (UX-DR24, AD-1, AD-5, AD-7; `3.2-AC-01`..`3.2-AC-03`).

## Behavior model (`src/app/behaviors/privacy-notice.behavior.ts`)

Id `privacy-notice`, actor Visitor, acceptance `['3.2-AC-01']`. State `{kind:'closed'}` | `{kind:'open', source}`;
sources `footer`, `composer`. Events `open{source}`, `close-button`, `escape`, `scrim`, `back`.

| State  | Event                             | Result                                             |
| ------ | --------------------------------- | -------------------------------------------------- |
| closed | `open{source}`                    | `{open, source}`, `[layer open privacy-notice]`    |
| open   | `close-button`, `escape`, `scrim` | closed, `[layer close, focus invoker]`             |
| open   | `back`                            | closed, `[focus invoker]` (entry already consumed) |

Invoker ids: `footer-privacy-link`, `composer-privacy-link`. Open-while-open, close-while-closed, unknown or
malformed input return `null`.

## Layers

`core/layers` keeps a stack of frames. The only permitted stack is `privacy-notice` over `contact-composer`; any
other second overlay is refused. Opening over the composer pushes one more history entry and marks the
composer's overlay elements `inert`. Back, Esc, scrim and Cerrar close only the topmost; keys and the select
guard act only for the topmost; `active()` returns the topmost.

## Adapter and UI

`PrivacyNoticeCta.listen(host)` delegates plain left clicks on `[data-privacy-cta]`. The Footer link gets `id`,
`data-privacy-cta="footer"` and `aria-haspopup="dialog"` only after `enhanced()` and keeps `href="#aviso"`. The
composer link `<a href="#aviso" id="composer-privacy-link" data-privacy-cta="composer">` follows the consent row.
`PrivacyDialog` (`features/privacy`) is registered under `privacy-notice` only in `app.config.ts`. Prerendered
HTML contains none of these hooks and no dialog markup.
