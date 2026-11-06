# Epic 3 Context: Contact kVA (Lead Capture)

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Make contacting kVA one step away from anywhere on the page. Any "Cotiza" CTA opens a Contact composer where a Visitor enters an email and picks a Service, then hands off to their own email app with a tagged, pre-filled message to kVA. The site sends and stores nothing. The epic also delivers the Privacy notice dialog, a Service CTA that pre-fills the composer, and a WhatsApp CTA that stays hidden until kVA adds a number. It turns the Epic 1 and 2 anchor-based CTAs into JS-enhanced overlays while keeping them working without JS.

## Stories

- Story 3.1: Open the Contact Composer from Any Contact CTA
- Story 3.2: Privacy Notice Dialog
- Story 3.3: Compose and Hand Off a Tagged Lead Email
- Story 3.4: Service CTA Pre-Fills the Contact Composer
- Story 3.5: WhatsApp CTA Slot

## Requirements & Constraints

- Header CTA, Hero primary CTA, Contact section button, and Service CTAs open the composer when JS is on. Header, Hero, and Contact section CTAs open it with no Service pre-selected. A Service CTA opens it with that Service selected and focus on the email field. The Visitor can change the Service, and an earlier choice is kept on reopen.
- Composer fields: email (required, valid format), Service (required, one option per Service in content order), and Privacy notice consent (required). Submit is never disabled. Errors show on blur-after-edit and on submit, with `aria-invalid`, `aria-describedby` (hint, then error), a danger outline and icon, focus on the first invalid field on submit, and a polite error summary.
- Valid submit navigates to a `mailto:` for proyectos1@kvainstalaciones.mx. The subject is the Lead tag `[kvainstalaciones.mx]` plus the Service name. The body is Spanish and lists the Service and the email. The URL is encoded with `encodeURIComponent` and `%0D%0A` line breaks.
- Nothing is transmitted or persisted: no network call, cookies, local storage, or session storage. The draft lives in memory only and survives close and reopen, and reopening shows the filled form, not the post-submit state.
- Post-submit state moves focus to an `h3` "Abrimos tu app de correo" with `tabindex="-1"`. It shows the copy-address fallback sentence and the actions Listo, Editar datos, and Copiar correo (with a Copy status live region: "Copiado", or a failure message with the address selected). "Listo" closes the panel. "Editar datos" restores the form and focuses the email field.
- Privacy notice: opens from the footer link or from the composer's "Leer el Aviso de privacidad" link, and its text comes from the privacy Content doc. Closing returns focus to the invoker with composer values intact. Without JS, the footer link jumps to the in-flow `#aviso`.
- WhatsApp CTA: not rendered, and leaves no gap, when site content has no number. A valid E.164 `+52…` number renders "Escríbenos por WhatsApp" as a ghost-on-dark button with a chat icon. It links to `https://wa.me/<digits>?text=` with the Lead-tagged Spanish prefill and opens in a new tab. Content validation fails for an invalid number, naming the field. It also fails if a number is set but the privacy-notice content has no WhatsApp paragraph.
- All strings (labels, hints, errors, summary, CTA text, aria labels) come from validated UI strings and content, with `{n}`, `{lista}`, `{servicio}`, `{email}` placeholders formatted by the facade. No literal template text.
- WCAG 2.2 AA applies: targets ≥ 24 px (44 px for primary touch targets), visible focus, full keyboard operation. Motion is instant under `prefers-reduced-motion`. No-JS: contact CTAs stay plain `<a href="#contacto">`, and the Contact section button stays a tagged `mailto:` link. CTAs gain `aria-haspopup="dialog"` only after hydration.

## Technical Decisions

- `core/layers` alone opens and closes overlays. It is the only code that calls `history.pushState`, `replaceState`, or `back`, and the only `popstate` listener. History operations are serialized. Story 3.1 extends the existing layers (from Stories 1.8 and 1.9) with modal overlays opened through `MatDialog` with `closeOnNavigation: false`. Features never call `MatDialog` directly. They request overlays by ID with typed inputs.
- Only the app shell provides the `OVERLAY_COMPONENTS` token, which maps overlay IDs to feature components. Core defines the overlay IDs, input types, and token, and never imports features. Features never import other features. Composer and privacy components live in `features/contact` and `features/privacy`.
- Overlay behavior: `role="dialog"` with `aria-modal`, everything outside the topmost overlay `inert`, focus trap on the topmost only, body scroll lock, focus returns to the invoker. Opening pushes one history entry. Back closes the topmost. Close button, Esc, and scrim close it and consume the entry with a guarded `history.back()`. Esc is ignored while a native `<select>` is open.
- The only permitted stack is Privacy notice over Contact composer, with its own scrim and the composer `inert`. Project detail to composer (Epic 4) replaces the history entry and keeps the card as the final focus target, so the layer API must support replace semantics.
- `core/contact` owns the in-memory Contact draft (cross-feature state in a named core service, signals) and the one pure contact-link builder. The builder produces every `mailto:`, `tel:`, and WhatsApp URL, owns the Lead tag, Spanish body template, and encoding, and converts E.164 to `tel:` and `wa.me` forms. Composer, Contact section, footer, and WhatsApp all use it. Nothing builds URLs by hand.
- Behavior models are required before implementation, each in `src/app/behaviors/<id>.behavior.ts`. They export finite `State` and `Event` types, conform to `BehaviorModel<State, Event>`, declare stable acceptance IDs, and expose a pure `transition(state, event)` returning `{ state, effects }` or `null`. Effects use the closed `core/effects` union (`focus`, `layer`, `navigate`, `copy`, `announce`, `scroll`). Table-driven tests call the production function. Interaction tests verify the adapter applies results once, in order, and never for `null`. Models for this epic: `contact-cta`, `privacy-notice`, `contact-composer`, `service-cta-prefill`, `whatsapp-cta`. The `copy-address` and `direct-contact-links` models come from Epic 1.
- Services are referenced by typed `serviceId` (immutable, equal to the content slug), never by display name. The overlay input for pre-fill carries `serviceId`, and tests prove references resolve.
- Content: the WhatsApp number is an optional field on the `site` content and schema, E.164 `+52…`, validated with Ajv in unit tests only. The privacy-notice content and schema are validated, and missing or invalid content fails tests. Content PRs update the Content doc and the executable content together.
- Use Angular Material and CDK for dialog, form field, select, and checkbox, themed from tokens, with no private Material class styling. The `enhanced` signal gates JS-only behavior, and there is no platform-branched markup. Strict-typed, standalone, OnPush components with colocated tests.

## UX & Interaction Patterns

- Composer panel: a right slide-in of 440 px at ≥ 768 px, a full-screen sheet below that, over a scrim with the overlay shadow. Title "Cotiza tu proyecto", with an intro and a required-fields note. Focus lands on the email field on open. Email uses `type="email" autocomplete="email" inputmode="email"`. The Service select uses the empty option "Elige un servicio". The consent checkbox is separate from its "Leer el Aviso de privacidad" link.
- Field errors and the submit button use the primary action treatment. Danger and success colors appear only on light surfaces, and copper is for actions and focus. Focus ring is 2 px with a 2 px offset.
- Privacy notice dialog: paper surface, up to 720 px wide, full-screen below 768 px. Title is an `h2`, the body scrolls (`tabindex="0"`), and a sticky "Cerrar" bar sits at the bottom.
- Copy status: a persistent empty `role="status"` beside each copy button. Clear it, then set "Copiado" about 100 ms later and hold 2500 ms. Use the Async Clipboard API with a selection fallback.
- Contact section: the photo background with the contact name, email, phone, composer button, and the WhatsApp ghost-on-dark slot, which collapses cleanly when absent.

## Cross-Story Dependencies

- Story 3.1 comes first: the overlay infrastructure in `core/layers` and the composer shell are needed by Stories 3.2, 3.3, and 3.4. Story 3.2's stacking over the composer needs the 3.1 layer primitives. Story 3.3 needs both the 3.1 shell and the 3.2 dialog for the consent link, and it fills in the validation, submit, and post-submit states. Story 3.4 needs the composer and the Epic 2 Service CTA, which exposes the Service `id`. Story 3.5 is independent of the composer and only needs the Epic 1 Contact section and the link builder.
- Depends on Epic 1: the sticky Header and Hero CTAs, the Contact section with its copy-address control and tagged `mailto:`, the footer and its `#aviso` link, the content facade and UI strings, and the existing `core/layers` and `enhanced` signal. Epic 2 supplies the Service cards and their CTAs.
- Epic 4 reuses the overlay system for the Project detail view and the "Cotiza un proyecto similar" composer pre-fill, which uses the replace-history rule. Epic 6 verifies the no-JS fallbacks.
