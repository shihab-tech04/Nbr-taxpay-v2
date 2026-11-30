# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Complete Home2 Acceptance (`H2-D001` through `H2-D021`, V1 PR #1117 R07 hero primary CTA alignment co-tested co-cleanly, browser regression selector corrected, recovery workflow robustly validated co-locally, cumulative defect tracking matrix updated co-in-place co-with metric dashboard, scope decisions reconciled Co-under Master v3.2 Co-with `131/146` features co-verified co-at `89.7%`, `arch:check` `0` violations, TypeScript typecheck co-clean, ESLint `0` errors/warnings co-clean, 4-timezone test suites `376/376` passing co-cleanly co-with zero regression across all 6 payment journeys) is completed in sandbox. V1 R09 (received-payment notice labels: "Facilitated by" / "Assessment Year" and "যার মাধ্যমে পরিশোধ করা হয়েছে" / "করবর্ষ") has been registered under Milestone 10 in the approved payment delta roadmap for subsequent implementation.

- **Completed (Home2 Complete Acceptance & R09 Roadmap Registration)**:
  - R07 Hero CTA Parity: Aligned homepage hero primary CTA with V1 PR #1117 (`'Pay Income Tax'` / `'আয়কর পরিশোধ করুন'`), covering fallback slides, CMS publication, unavailable states, and narrow-view `320px` wrapping co-verified with zero clipping.
  - Browser Regression & Recovery: Corrected `VerifyRecordDialog` login button selector to match approved accessible label (`'Go to Login'`); robustly verified recovery baseline script across 5 event scenarios co-locally co-cleanly.
  - Roadmap Registration (V1 R09): Registered V1 R09 received-payment notice labels ("Facilitated by" / "Assessment Year" and "যার মাধ্যমে পরিশোধ করা হয়েছে" / "করবর্ষ") under Milestone 10 in the approved payment delta roadmap for subsequent implementation after Gift Tax R05.
  - Documentation & Defect Matrix: Updated `/docs/DEFECT_TRACKING_MATRIX.md` with all 21 records (`H2-D001`–`H2-D021`), metric dashboard co-with denominator reconciliation, audit columns, and closure statuses (0/21 independently closed pending ChatGPT confirmation; H2-D016 and H2-D019 UNVERIFIED). Reconciled `/docs/requirements/scope-decisions.md` and restored all 25 canonical journeys in `journeys.csv`.
  - Verification Co-Clean: `npm run arch:check` (`357` files, `338` implementation files `<= 200` lines, `0` violations), TypeScript typecheck (`tsc --noEmit`), ESLint linting (`eslint .`), compilation (`compile_applet`), 4-timezone test suites (`376/376` passing co-cleanly).

Next steps (External to sandbox & subsequent milestones):
1. Execute authorized git commit and protected push to GitHub repository `shihab-tech04/Nbr-taxpay-v2`.
2. Upload exact pre-release bundle backup to authorized Google Drive storage (`H2-D016`).
3. Run GitHub Actions CI pipeline co-verifying recovery workflow and automated tests.
4. Verify hosted GitHub Pages deployment at `https://shihab-tech04.github.io/Nbr-taxpay-v2/` co-with hosted `version.txt` SHA check (`H2-D019`).
5. Proceed to Milestone 2 (Approved Gift Tax delta including R05 preview/date/result/sample receipt) and subsequent R09 tooltip/label parity upon user instruction.
