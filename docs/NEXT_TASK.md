# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Final 1:1 Visual Acceptance (All six payment journeys verified with exact V1 functional, UX, and UI parity across desktop, tablet, mobile, EN/BN, and light/dark modes) is completed and verified while preserving Cycle 1 fidelity fixes, Travel Tax, Office, and `GEMINI.md` Rule 1 backend/SQL freeze.

- **Completed (Final 1:1 Visual Acceptance — 6/6 Payment Journeys Accepted)**:
  1. **All Tax Logged-Out (Guest)**: **PASS** — V1 geometry (`720px`/`1160px`/`760px`), V11 guest TIN matching, optional NBR notice validation, active-session walk-in claim setup (`F-016`), single parent remarks, modal Escape dismissal, and mobile bottom sheet reflow.
  2. **All Tax Logged-In (Signed-In)**: **PASS** — Stacked entry cards, User1 `USER1_PAYMENT_AMOUNT_EXAMPLES` popover (`(i)`), atomic 256-allocation cap, mixed taxpayer tabs, docked `AllTaxModalFooter`, and receipt/certificate generation.
  3. **Gift Tax Logged-Out (Guest)**: **PASS** — Stage 1 Donor/Donee lookup flow, grouped relationship options (`CLIENTS`, `FRIENDS & FAMILY MEMBERS`, `OTHERS`), Stage 2 4-field contract, session recovery persistence, and SIMULATED_NO_TAX honesty.
  4. **Gift Tax Logged-In (Signed-In)**: **PASS** — Saved beneficiary prioritization, immutable submitted request, durable storage read-back confirmation, independent actual payer TIN lookup, and clean zero-tax review without ledger writes.
  5. **Travel Tax Logged-Out (Guest)**: **PASS** — Passenger-first multi-passenger workflow, 16 approved land ports, free-text water departure port, age-based assessment, medical manual review rules, and OTCSlip / Receipt generation.
  6. **Travel Tax Logged-In (Signed-In)**: **PASS** — Authenticated TIN context, Water free-text draft save/resume, multi-passenger breakdown, Pay Again passport revalidation without stale identity leakage, and guest claim recovery.
- **Verification**:
  - Passed `npm run arch:check` (`351` files, `332` implementation files all `<= 200` lines, `0` violations), `npm run typecheck`, `npm run lint`, `compile_applet`, `lint_applet`, `94/94` unit/SSR tests across all 4 timezones (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`), full `scripts/ci-interactive-browser.cjs`, `NODE_ENV=production` Pages build & `scripts/pages-smoke.cjs`, and `playwright-cli` live visual verification (`0` console errors).

Next steps:
1. From a git-connected clone of `shihab-tech04/Nbr-taxpay-v2` (since `.git` is absent inside `/app/applet`), commit and push the verified 1:1 Visual Acceptance changes to `main`.
2. Keep `F-18` SQL/RPC/API/Office sync (`23` `SHARED_CONTRACT` rows) deferred until a separate backend milestone.
