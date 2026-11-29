# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — `F-22` Travel Tax Post-Payment Closure (`F-043`, `F-160`–`F-165`) & `F-23` Beneficiaries/History/Drafts/Unsolicited Closure (`F-065`, `F-074`, `F-076`, `F-078`, `F-094`, `F-134`, `F-136`) are verified, cleaned, and passing all CI and browser gates.
- **Completed**: Portaled viewport-safe BD Passport Number combobox (`TravelPassportSuggestionsPopper`), immutable `transactionRef` + scope-bound completed Travel Tax reload recovery (`writeCompletedTravelRecovery` / `readTravelRecovery`) preventing duplicate submissions, `noValidate` + post-submit focus preservation in `UnsolicitedReportDialog`, guest recovery cleanup on empty/discarded state, and live E2E browser coverage for 7-facet History filters (`F-065`), CSV count parity (`F-074`), Pay Again second completion (`F-163`), and guest Gift/All-Tax recovery (`F-078`).
- **Verification**: Passed `83/83` unit & SSR tests across 4 timezones (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`), `npm run arch:check` (`0` violations across `278` files), `tsc --noEmit`, `lint_applet`, `compile_applet`, Vite production build, `pages-smoke.cjs`, and `ci-interactive-browser.cjs`. Absolute SQL/API backend freeze maintained.

Next steps:
1. Complete `F-24` (Notifications persistence/filters & static EN/BN user guides/FAQ/glossary/legal pages: `F-081`–`F-087`, `F-139`–`F-143`) and `F-016` guest-to-signed-in linkage parity.
2. Keep `F-18` SQL/RPC/Office sync deferred until separate backend milestone.
