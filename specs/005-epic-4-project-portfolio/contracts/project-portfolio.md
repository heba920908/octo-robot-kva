# Contract: Project Portfolio

## Published content

- The grid is present only when at least one Project exists.
- The section heading and all Project title strings appear in served HTML.
- Cards are `<article>` with 4:3 lazy images (`alt=""`), Service overline, `<h3>` title and optional summary.
- JavaScript-only hooks do not appear in prerendered HTML; controls are absent without JavaScript.

## Interaction

- Filter group is labeled `Filtrar proyectos por servicio`; buttons expose `aria-pressed`.
- Detail is labeled by its title, traps focus, and supports Cerrar, Esc, Back and scrim.
- Carousel is labeled `Fotos de {title}`, uses `aria-roledescription="carrusel"`, slides `role="group"`,
  and announces `Foto {i} de {n}: {alt}` politely. Arrows, thumbnails and keyboard work without swiping.
- Quote closes detail and opens composer with the same Project Service and originating card focus.

## Governing definitions

- `src/app/core/schemas/project.schema.json` governs Project and photo fields.
- `src/app/core/schemas/design-tokens.json` governs layout, typography, spacing, colors and motion.
- See [data-model.md](../data-model.md) and [quickstart.md](../quickstart.md).
