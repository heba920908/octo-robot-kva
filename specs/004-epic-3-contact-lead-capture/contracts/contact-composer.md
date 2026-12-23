# US14 Contact Composer Contract

The approved Story 3.3 spec controls this contract (FR-033; PRD FR11–FR14, NFR4; UX-DR23; AD-1, AD-3, AD-5..AD-9; `3.3-AC-01`..`3.3-AC-06`).

## Behavior model (`src/app/behaviors/contact-composer.behavior.ts`)

Id `contact-composer`, actor Visitor, acceptance `['3.3-AC-01']`. Dependency-free (imports only
`BehaviorModel`). States: `pristine`, `editing`, `field-error`, `submitted` (each carrying `draft`,
`dirty`, `errors`). Events: `edit`, `blur`, `submit`, `edit-again`, `reopen`.

| State                              | Event                | Result                                                                            |
| ---------------------------------- | -------------------- | --------------------------------------------------------------------------------- |
| `pristine`/`editing`/`field-error` | `edit`               | `editing` or `field-error` (marks `dirty`, re-validates if field had error), `[]` |
| `editing`/`field-error`            | `blur` (dirty field) | `editing` or `field-error` (validates field only), `[]` (never moves focus)       |
| any non-`submitted`                | `blur` (untouched)   | `null`                                                                            |
| `pristine`/`editing`/`field-error` | `submit` (invalid)   | `field-error`, `[focus <first invalid id>, announce <summary>]`                   |
| `pristine`/`editing`/`field-error` | `submit` (valid)     | `submitted`, `[navigate { href: mailto }, focus 'composer-post-submit-heading']`  |
| `submitted`                        | `edit-again`         | `editing`, `[focus 'composer-email']`                                             |
| any valid state                    | `reopen`             | `pristine` (keeping draft values, clearing dirty/errors), `[]`                    |

Email pattern: trimmed non-empty matching `^[^\s@]+@(?:[^\s@.]+\.)+[^\s@.]{2,}$` (mirrored by
`isValidLeadEmail` in `contact-links.ts` and verified identical in unit tests). Service must be in
`knownServiceIds`; consent must be `true`. Unsupported or malformed pairs return `null`.

## Link builder (`src/app/core/contact/contact-links.ts`)

Sole `mailto:` owner (AD-9). `isValidLeadEmail(email)` and
`buildComposerMailtoLink({ to, service, email, subject?, body? })` produce
`mailto:proyectos1@kvainstalaciones.mx` with subject `"[kvainstalaciones.mx] {servicio}"` and body
`"Hola, kVA:\r\nMe interesa: {servicio}\r\nMi correo: {email}"`, normalizing `\r\n`/`\r`/`\n` to
`\r\n` and encoding with `encodeURIComponent` (`%0D%0A`).

## Effects (`src/app/core/effects/effects.ts`)

Closed 6-kind `Effect` union preserved. `NavigateEffect` adds `{ kind: 'navigate'; readonly href: string }`
accepting `mailto:` URIs only via injectable `MAILTO_NAVIGATOR` hook without pushing history.
`EffectRunner.announce()` tracks each announcement independently and returns a `() => void` cancel
handle so composer live timers never disturb `Contact`.

## Composer UI (`src/app/features/contact/contact-composer.*`)

Token-styled native controls inside `<form novalidate>`, `aria-required="true"`, never-disabled
"Abrir mi correo" (`button-primary-on-light`), danger outline, `--kva-component-text-field-error-*`,
and `error` icon on invalid fields, `aria-describedby` = hint then error ID only when present, and a
persistent polite `<p role="status" aria-atomic="true">` error summary. Post-submit keeps the header
(`h2` + `Cerrar`) and hidden `#composer-intro`, swaps the form for
`<h3 id="composer-post-submit-heading" tabindex="-1" aria-describedby="composer-post-submit-fallback">`
with `check` icon (`--kva-component-composer-success-*`), verbatim `postSubmitFallback` wrapping
`site.contact.email` in `<span #fallbackEmail>`, and full-width `Listo`, `Editar datos`, and
`Copiar correo` (reusing `copy-address` and persistent `<span role="status" aria-atomic="true">` with
`--kva-component-copy-status-on-light-*`). Zero network transmission, cookies, `localStorage`, or
`sessionStorage`.
