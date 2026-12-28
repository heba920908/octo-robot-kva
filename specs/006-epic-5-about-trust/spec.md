# Feature Specification: Epic 5 — About kVA and Trust

**Feature Branch**: `epic-5`

**Created**: 2026-12-28

**Status**: Implemented and verified

**Input**: BMAD [Epic 5](../../_bmad-output/planning-artifacts/epics.md) and
[Epic 5 context](../../_bmad-output/implementation-artifacts/epic-5-context.md).

## User Scenarios & Testing _(mandatory)_

### User Story 21 — Nosotros Section (Priority: P1) — BMAD 5.1

A Visitor shortlisting contractors reads kVA's philosophy, mission, vision and values to
understand how the company works before contacting it.

**Independent Test**: Validate editorial and executable copy and the six launch values; render
the static section, responsive layout and absence fixture.

**Acceptance Scenarios**:

1. **Given** reworded brochure copy and a content schema, **When** validated, **Then** philosophy,
   mission, vision and Excelencia, Seguridad, Integridad, Compromiso, Colaboración and
   Adaptabilidad each validate with name and description; unsupported superlatives and `KVA`
   fail validation (5.1-AC-01).
2. **Given** `#nosotros`, **When** prerendered, **Then** the photo/content split is 5/12–7/12
   at ≥1024 px, stacked below that; three paper bands use `h3` headings and a two-column `dl`
   at ≥768 px, corner brackets follow the design, and the section joins navigation (5.1-AC-02).
3. **Given** a content-only value addition or removal, **When** rebuilt, **Then** the values
   list changes without component changes (5.1-AC-03).
4. **Given** absent Nosotros content, **When** rendered, **Then** neither section nor header
   link is rendered (5.1-AC-04).

### User Story 22 — Confirmed Trust Items (Priority: P1) — BMAD 5.2

A risk-averse buyer sees only verifiable credibility claims to defend recommending kVA.

**Independent Test**: Validate three launch records and confirmation/evidence fixtures;
inspect static Trust output and Hero proof-point fallback.

**Acceptance Scenarios**:

1. **Given** 3+ años, Cobertura en todo México and NOM-001-SEDE-2012, **When** validated,
   **Then** each record has ID, claim, kind and confirmation; registration/certification
   without evidence fails (5.2-AC-01).
2. **Given** `#confianza`, **When** prerendered, **Then** only confirmed items render as a
   row (stacked below 768 px), with stat figures, muted captions and adjacent optional
   evidence; the section joins navigation (5.2-AC-02).
3. **Given** the Hero proof point, **When** validated, **Then** each segment references a
   confirmed Trust item or a site fact, or validation fails (5.2-AC-03).
4. **Given** no confirmed Trust items and no permitted client group, **When** rendered,
   **Then** Confianza and its header link are hidden and the Hero proof point remains (5.2-AC-04).

### User Story 23 — Clientes List with Permission (Priority: P1) — BMAD 5.3

A facilities manager sees only organizations kVA is permitted to name and can assess comparable
enterprise work.

**Independent Test**: Validate five brochure groups and permission fixtures; inspect static
markup and Project proof fields for disclosure and reference resolution.

**Acceptance Scenarios**:

1. **Given** five brochure client groups, **When** validated, **Then** each has ID, name,
   optional scope, items, order and one permission flag covering name, scope and items (5.3-AC-01).
2. **Given** permitted and unpermitted groups, **When** prerendered, **Then** only permitted
   groups appear in Content-doc order as text, with dividers and two item sub-columns;
   groups use two columns at ≥1024 px and the right column is right-aligned; unpermitted
   group names and items appear nowhere in served HTML or metadata (5.3-AC-02).
3. **Given** no permitted group, **When** rendered, **Then** Clientes is absent and Trust
   items are unaffected (5.3-AC-03).
4. **Given** a Project with `clientGroupId`, **When** detail renders, **Then** Cliente appears
   only for a permitted group; Project titles remain exempt, and every ID resolves (5.3-AC-04).

### Edge Cases

- Nosotros content absence hides only Nosotros and its link.
- Confianza is visible when either confirmed Trust items or permitted client groups exist.
- Missing registration/certification evidence or broken Project client references are failures.
- Existing brochure publication is not recorded permission; unpermitted data stays unpublished.
- The static page remains readable without JavaScript; no interaction is required for these stories.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-051**: Publish editable philosophy, mission, vision and six launch values; reject unsupported
  superlatives and incorrect brand casing (PRD FR18).
- **FR-052**: Render a responsive, semantic Nosotros section and omit absent content (FR18).
- **FR-053**: Validate and publish only confirmed Trust items with required evidence (FR10).
- **FR-054**: Validate Hero proof segments against confirmed Trust items or site facts (FR4).
- **FR-055**: Validate five client groups and publish only explicitly permitted names/scopes/items (FR19).
- **FR-056**: Guard Project client proof independently from Project titles and fail broken IDs (FR8/19).
- **FR-057**: Render all published content without JavaScript and preserve section navigation.

### Key Entities

- **Nosotros**: philosophy, mission, vision and ordered values with names and descriptions.
- **Trust item**: immutable ID, claim, kind, confirmation flag and optional evidence reference.
- **Client group**: immutable ID, name, optional scope, ordered items, order and permission.
- **Project client reference**: optional stable `clientGroupId` governed by that group's permission.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: All six launch values and all three Trust records validate; 100% of unconfirmed
  items and unpermitted client data stay out of served HTML and metadata.
- **SC-002**: All five brochure groups have unique stable IDs; 100% of Project client references
  resolve and unpermitted proof never displays.
- **SC-003**: The page remains readable without JavaScript and has no horizontal scroll at
  320 CSS px, 200% zoom or with expanded text spacing.
- **SC-004**: Content-only changes to values, Trust items or permission affect output without
  component, template or style changes.

## Assumptions

- No written client permission or registration evidence is invented; unconfirmed claims and
  unpermitted groups remain hidden unless explicitly recorded.
- The existing Hero proof can remain because its launch segments are already recorded site facts.
- Group-to-item assignment remains subject to kVA confirmation; brochure group/item associations
  are used only when available and do not establish permission.
