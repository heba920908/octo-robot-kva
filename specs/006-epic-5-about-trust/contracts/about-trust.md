# Contract: About kVA and Trust

## Public content

- `#nosotros`: one section with a `nosotros-title` heading, six values in a `dl` and
  `#nosotros` in navigation when content is present. The values are ordered by Content docs.
- `#confianza`: one section with a `confianza-title` heading; visible if at least one Trust
  item is confirmed or one Client group is permitted. Trust rows and the Clientes heading
  are independently omitted when empty.
- `#inicio`: Hero proof remains present even when Confianza is hidden. Each segment must equal
  an already recorded site fact or a confirmed Trust claim.

## Publication boundary

- The facade publishes only confirmed Trust items and permitted Client groups.
- The name, scope and items of an unpermitted Client group are not rendered anywhere, including
  in metadata or Project proof. Project titles are explicitly exempt.
- The optional Project `clientGroupId` and legacy `client` field are stable slugs; unknown
  references fail validation. A known unpermitted group hides only the Cliente proof.

## Static and accessibility baseline

- All published copy is prerendered and visible without JavaScript; no disclosure or interaction
  is required. Heading anchors support navigation focus; no empty headings are rendered.
- Nosotros uses 5/12 photo and 7/12 paper at ≥1024 px and a two-column values `dl` at ≥768 px.
- Trust items stack below 768 px. Client groups use two columns at ≥1024 px; items use two
  sub-columns; group names and dividers are typographic, never logos.
- Layout is governed by `src/app/core/schemas/design-tokens.json`; data is governed by the
  three Epic 5 schemas identified in [data-model.md](../data-model.md).
