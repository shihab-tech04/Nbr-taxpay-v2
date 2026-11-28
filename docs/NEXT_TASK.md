# Next task — Nbr-taxpay-v2

Sohokjor Citizen V2 — Travel Tax Entry Closure is fully verified, cleaned, and tested.
- **Travel Tax Entry Closure (`F-041`, `F-042`, `F-044`, `F-144`–`F-149`)**: Fully validated taxpayer/passenger selection, passport/route/passenger validation, responsive progressive form using shared modal, guest and signed-in entry journeys, land/water selection (default land, no air), 16 land ports & free-text water ports, destination and valid travel date, BD synthetic passport lookup with safe fallback, and foreign passport validation.
- **Acceptance**: Passed 73/73 test suites (`2,500+` assertions), architecture checks (`0` violations), TypeScript typecheck (`0` errors), linting (`0` errors), multi-timezone test runs, and Vite production build. Absolute SQL/API backend freeze maintained.

Next steps:
1. Continue iterative enhancements per Master v1.3 production standards.
2. Maintain zero-warning / zero-error build and test compliance.
