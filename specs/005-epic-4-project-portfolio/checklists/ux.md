# UX Checklist: Project Portfolio

**Purpose**: Review the quality of accessibility and interaction requirements.
**Created**: 2026-12-23
**Feature**: [spec.md](../spec.md)

**Review Ownership**: This checklist is reviewer-owned. Mark an item `[x]` only when the reviewer
determines the requirements-quality criterion is satisfied; it does not mean implementation is complete.

## Requirement Completeness

- [ ] CHK001 Are all card, filter, detail and carousel interaction states described? [Completeness, Spec §US16–19]
- [ ] CHK002 Are missing content, loading and failure requirements defined for each image surface? [Coverage, Spec §Edge Cases]
- [ ] CHK003 Are no-JavaScript requirements explicit for cards, chips and detail controls? [Coverage, Spec §US16–18]

## Requirement Clarity

- [ ] CHK004 Are target size, focus order, responsive breakpoints and carousel swipe thresholds measurable? [Clarity, Spec §US18–19]
- [ ] CHK005 Is the filter live-count wording unambiguous for Todos and a selected Service? [Clarity, Spec §US17]
- [ ] CHK006 Are optional evidence fields and their omission clearly distinguished from required Project data? [Clarity, Spec §US18]

## Acceptance Criteria Quality

- [ ] CHK007 Are history replacement and originating focus restoration observable independently? [Measurability, Spec §US20]
- [ ] CHK008 Are zero-request filtering and no-autoplay carousel requirements objectively verifiable? [Measurability, Spec §SC-003]

## Dependencies & Assumptions

- [ ] CHK009 Is the provisional Service mapping clearly recorded as an assumption awaiting confirmation? [Assumption, Spec §Assumptions]
- [ ] CHK010 Is optional client permission separated from brochure title publication? [Consistency, Spec §Edge Cases]

## Notes

- Leave items unchecked until reviewer evaluation; `/speckit-implement` must not modify markers.
