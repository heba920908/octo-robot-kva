---
title: 'Production Budget Warning Thresholds'
type: 'chore'
created: '2026-12-23'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Epic 4's production build warns at 532.47 kB initial and 5.71/4.97 kB for existing header/composer styles; the PRD's 1 MB / 8 kB error budgets remain satisfied.

**Approach:** Keep the hard limits unchanged; set measured warning thresholds to 600 kB initial and 6 kB per component, document the reason and headroom, and add a regression guard. No runtime or styling change is necessary for this budget configuration.

</frozen-after-approval>

## Implementation Notes

- Baseline `a1557314f059eee737abcab1e67d6fad8f2b845d` measured 532.47 kB raw / 122.28 kB transfer; header 5.71 kB, composer 4.97 kB. The 600 kB / 6 kB warnings retain 67.53 kB / 0.29 kB headroom; hard errors stay 1 MB / 8 kB.
- The initial bundle includes global CSS; warning thresholds are not transfer limits. No runtime or styling code changes. The prior 500 kB / 4 kB warnings are historical measurements, not PRD hard gates.
- Added a failing regression test before changing `angular.json`; documented the measured rationale in `README.md`.
- Review: matching budget types and rejecting duplicates prevents unrelated budgets from breaking the guard; component sizes can be reproduced from Angular's `--stats-json` output. Build warnings already surface in the existing CI build logs; no workflow change needed.
- Verification: 1,143/1,143 tests passed serially; Pages build emitted zero warnings and static verification passed. The 2-worker run hit the known image encoder timeout, but the exact test passed in isolation and the serial full run passed.

## Review Triage Log

- Low, patched: whole-array assertion was order-sensitive; match each known type and reject duplicates.
- Low, patched: component sizes are no longer printed by default; document the reproducible Angular stats command.
- False: CI already prints `ng build` warnings in the build step; separate annotations were not requested.
