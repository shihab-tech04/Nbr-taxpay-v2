# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — **Final 100% Closure** (incorporating V1 PR `#1171` canonical Homepage 2 navigation across all header/footer dual logos and inner Navbar/Footer brand links in signed-in and signed-out states, error boundary and 404 fallback recovery to Homepage 2, PR `#1170` cross-tab reactive domain state sync, PR `#1172` payer-history allocation and dashboard readback verification, and CI Playwright context fix) is fully implemented and verified co-cleanly in the sandbox.

- **WHAT IS DONE (Final 100% Closure)**:
  - **V1 PR #1171 & #1170 Synchronization**: Reconciled canonical Homepage 2 dual-logo header (`HomeLogo` / `MobileHeaderBrand`) and footer branding links (`Home2BrandLink`) pointing to `/` (`${BASE_URL}#/`), inner Navbar (`navbar-brand-link`) and Footer (`footer-brand-link`) brand links, bilingual `AppErrorBoundary` recovery view, `PublicNotFoundView` Go Back fallback, and cross-tab reactive `subscribeScopedDomainSync`.
  - **CI Playwright Context Fix**: Resolved `page.context().newPage()` error in `scripts/ci-interactive-browser.cjs` by utilizing `browser.newContext()` on the active browser instance.
  - **Comprehensive Quality Gates**: Architecture check (`arch:check` 0 violations), TypeScript typecheck (`tsc --noEmit`), build compilation (`compile_applet`), ESLint (`lint_applet`), 4-timezone test suites (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York` — `132/132` × 4 = `528/528` tests passing co-cleanly), production Pages subpath build + smoke test (`scripts/pages-smoke.cjs`), and full interactive browser regression (`scripts/ci-interactive-browser.cjs`) all PASSED successfully.
  - **Governance & Traceability**: `GEMINI.md` Rules 1 & 5 enforced; documentation registers (`EXECUTION_LEDGER.md`, `DEFECT_TRACKING_MATRIX.md`, `NEXT_TASK.md`) and requirements CSVs (`146` UI features, `125` UI stories, `25` journeys, `49` screens, `813` UI acceptance rows) fully updated.

- **RESUME FROM HERE (External release workflow)**:
  - Sync verified repository state into external git-connected repository (`shihab-tech04/Nbr-taxpay-v2`, Latest Main `a350d786`), push and merge via authorized protected PR workflow, verify GitHub Actions Pages publishing (`version.txt` + `/Nbr-taxpay-v2/` assets), and complete independent ChatGPT review (`independent_ui_acceptance` remains `UNVERIFIED` until individually confirmed).

