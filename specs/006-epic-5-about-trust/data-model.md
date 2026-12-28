# Data Model: Epic 5 — About kVA and Trust

## Entities

| Entity                   | Identity                                | Publication rule                                                                          |
| ------------------------ | --------------------------------------- | ----------------------------------------------------------------------------------------- |
| Nosotros                 | Singleton `nosotros`                    | Omit section and link when absent; values remain in Content doc order.                    |
| Trust item               | Immutable slug `id`                     | `confirmed` controls visibility; `registration`/`certification` requires evidence.        |
| Client group             | Immutable slug `id`                     | `permission` covers name, scope and every item; `order` controls group order.             |
| Project client reference | `clientGroupId` (legacy `client` alias) | The ID must resolve, and the group must be permitted before its name can appear as proof. |

## Relationships

- Nosotros and Confianza are independent visible sections. Confianza remains visible if either
  confirmed Trust items or permitted Client groups exist.
- Hero proof segments may reference either a confirmed Trust claim or an already recorded site fact.
- Project titles are editorial and exempt from Client permission; only the Cliente proof field
  consults the Client group. No unpermitted Client name, scope or item appears in static markup.

## Validation

The source-of-truth schemas are `src/app/core/schemas/nosotros.schema.json`,
`src/app/core/schemas/trust-item.schema.json` and `src/app/core/schemas/client.schema.json`.
Unit tests check typed content against each schema, editorial parity, duplicate IDs and
cross-references. Layout uses `src/app/core/schemas/design-tokens.json`.
