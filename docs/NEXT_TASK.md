# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Immediate Functional Implementation (`P0` User4/User1 TIN isolation & 30 unique demo accounts, `AUTH-D01`–`AUTH-D07` searchable bilingual `AppAutocomplete` + challenge-bound OTP timer/lock cancellation, original User1/User2 notice content, Beneficiaries `US-010`/`013`/`052`/`053`/`125` unified toolbar + Edit-modal delete + AllTax list filter + dormant `F-062`, `US-101`/`US-122` sign-out isolation, localized vertical `DashboardMetrics` cards, `AppDialog` bordered content top-padding fix, `ci-interactive-browser.cjs` pathname `waitForURL` & updated browser assertions, plus canonical register upgrades to `119` verified stories / `723` verified acceptance rows) is completed and verified in sandbox (`npm run arch:check` `382` TS / `363` impl `<= 200` lines / `0` violations, `tsc --noEmit` `0` errors, `compile_applet` & `lint_applet` `0` errors, 4-timezone `npm test` `101/101` × 4 = `404/404` passing, production subpath `pages-smoke.cjs` PASS, and `ci-interactive-browser.cjs` PASS).

- **Completed Current Batch**:
  - **Identity & Auth**: 30 unique accounts (`user4` `882349102404` != `user1` `882349102384`), grouped bilingual `AppAutocomplete`, single-flight challenge-bound OTP flow with timer cancellation across Back/Resend/edit/channel/account/SignOut/unmount.
  - **Notices, Beneficiaries, Sign-Out & Dashboard**: Original User1/User2 notice IDs and Tax Credit / isolation text; `BeneficiariesToolbar`, `BeneficiaryFormDialog` (`edit-beneficiary-delete-btn`), `alltax-beneficiary-list-filter`, synchronous sign-out isolation, and stacked `DashboardMetrics` cards with zero top-row modal label clipping.
  - **Sandbox Evidence**: `arch:check` (`0` violations), `tsc --noEmit` (`0` errors), `compile_applet` + `lint_applet` (`0` errors), 4-timezone `npm test` (`404/404`), `pages-smoke.cjs` (`PASS`), `ci-interactive-browser.cjs` (`PASS`).

Next steps (External to sandbox & independent audit — `.git` is absent in this container):
1. Commit these verified changes into the clean pre-release Git branch, restore/verify branch history, and push to `shihab-tech04/Nbr-taxpay-v2`.
2. Deploy controlled Vite build to GitHub Pages and verify the live hosted SHA (`version.txt`), subpath assets, and rendered UI.
3. Complete external backup (`H2-D016`) and independent verification (`H2-D019`).
