# US15 Service CTA Pre-Fill Contract

The approved Story 3.4 spec controls this contract (FR-034; PRD FR6, NFR2/4/5; UX-DR13/23/25/30; AD-1, AD-3, AD-5..AD-8, AD-12; `3.4-AC-01`..`3.4-AC-04`).

## Behavior model (`src/app/behaviors/service-cta-prefill.behavior.ts`)

Id `service-cta-prefill`, actor Visitor, acceptance `['3.4-AC-01']`. Exports `serviceCtaInvokerId(id)` → `` `service-cta-${id}` ``.
States: `{ kind: 'closed' }` | `{ kind: 'open', serviceId }`.
Events: `open-from-service { serviceId, knownServiceIds }`, `close-button`, `escape { selectOpen }`, `scrim`, `back`.
JSONL flow log: `.agents/workspace/bmad/2026-12-23/3-4/service-cta-prefill.jsonl`.

| State  | Event                                                   | Result                                                                            |
| ------ | ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| closed | `open-from-service { serviceId, knownServiceIds }`      | `{ open, serviceId }`, `[layer open contact-composer { input: { serviceId } }]`   |
| open   | `close-button`, `scrim`, `escape { selectOpen: false }` | `closed`, `[layer close, focus serviceCtaInvokerId(state.serviceId)]`             |
| open   | `back`                                                  | `closed`, `[focus serviceCtaInvokerId(state.serviceId)]` (entry already consumed) |

Requires non-empty `knownServiceIds` of valid slugs (`^[a-z0-9]+(?:-[a-z0-9]+)*$`) containing `serviceId` (AD-12).
`escape { selectOpen: true }`, open-while-open, close-while-closed, unknown/non-slug IDs, empty `knownServiceIds`, or malformed pairs return `null`.

## Overlay input (`src/app/core/layers/overlay-components.ts`, `layers.ts`, `core/effects/effects.ts`)

`overlay-components.ts` exports `ContactComposerInput` (`{ readonly serviceId?: string }`), `OverlayInputs`, `OverlayInput`, and `OVERLAY_INPUT` (`InjectionToken<OverlayInput>`).
`LayerController.open(overlay, input?)` creates a child `Injector` providing `OVERLAY_INPUT` only when `input !== undefined` (keeping `layers.ts` the sole `@angular/material/dialog` importer, AD-5, and isolating stacked dialogs).
`LayerEffect` open branch accepts `input?: OverlayInput` and `EffectRunner.layer` forwards it to `LayerController.open`.

## Adapter, Composer and Services UI

- `ContactCta` coordinates both `contact-cta` and `service-cta-prefill`: `[data-contact-cta="service"]` plain clicks read `cta.dataset['serviceId']`, close `MobileMenu` first if open, call `requestServicePrefill(serviceId)`, and roll back on refused layer; `close()`, `onBack`, and `onDismiss` route to whichever model is open.
- `ContactComposer` injects optional `OVERLAY_INPUT`; if `serviceId` is in `knownIds`, calls `draft.setServiceId(input.serviceId)` before creating `pristine` state (preserving `email`/`consent`, focusing `#composer-email`); absent or unknown input preserves `ContactDraft`.
- `Services` prerenders `<a class="service-cta" href="#contacto">{{ service.cta || quoteLabel }}</a>` with zero JS hooks. After `enhanced()`, each CTA binds `id="service-cta-<id>"`, `data-contact-cta="service"`, `data-service-id="<id>"`, `aria-haspopup="dialog"`, and `afterNextRender` registers `ContactCta.listen(host)` with destroy cleanup. Content-only 5th Service works automatically (NFR5). Zero network, cookies, or storage (NFR4).
- `scripts/verify-static-build.mjs` rejects prerendered `id="service-cta-"`, `data-contact-cta`, and `aria-haspopup`.
