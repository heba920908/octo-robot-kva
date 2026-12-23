# Data Model: Project Portfolio

## Project

| Field                                                          | Constraint                                                      |
| -------------------------------------------------------------- | --------------------------------------------------------------- |
| `id`                                                           | Immutable slug; unique and equal to editorial filename          |
| `title`                                                        | Nonempty; may name an organization as published in the brochure |
| `serviceId`                                                    | Must resolve to a Service ID                                    |
| `placeholder`                                                  | Boolean; true displays `Ejemplo Ilustrativo`                    |
| `photos`                                                       | One or more image IDs with Spanish alt, source and license      |
| `summary`, `scope`, `outcome`, `location`, `year`, `standards` | Optional; omitted when absent                                   |
| `client`                                                       | Optional proof reference only when permission exists            |

## Photo

| Field     | Constraint                                                   |
| --------- | ------------------------------------------------------------ |
| `id`      | Must exist in the self-hosted responsive image metadata      |
| `alt`     | Spanish, ≤125 characters, not identical to the Project title |
| `source`  | `Brochure kVA 2025` for launch photos                        |
| `license` | `supplied by kVA` until rights are confirmed                 |

## State

- Filter: `Todos` (null) or one known Service ID; active-chip presses are inert.
- Detail: closed or open for one Project; close restores originating card focus without altering filter.
- Carousel: index in one Project's photo list; previous/next wrap, thumbnails select, swipe ≥40 px.
- Quote: Project detail is replaced by composer; Service is pre-selected and focus origin is retained.
