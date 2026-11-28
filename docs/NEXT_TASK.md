# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Travel Tax Completion (`F-041`, `F-042`, `F-044`, `F-144`–`F-159`) is verified, cleaned, and passing all CI and browser gates.
- **Completed (`F-041`, `F-042`, `F-044`, `F-144`–`F-159`)**: 16 land ports & free-text water ports, age-on-travel-date & `<130` guard, multi-passenger edits/duplicate prevention, explicit individual passenger confirmations with invalidation on dependent changes, individual medical referral guidance without auto-exemption, required BD receipt mobile without email, unselected Pay Now/OTC + method channel selection with mandatory acknowledgement & submission lock, complete Final Preview, and honest Zero-Tax flow.
- **Verification**: Passed `77/77` unit & SSR tests across 4 timezones, `npm run arch:check` (`0` violations across `268` files), `tsc --noEmit`, `lint_applet`, `compile_applet`, Vite production build, `pages-smoke.cjs`, `ci-interactive-browser.cjs`, and desktop/mobile EN/BN light/dark Chromium visual checks. Absolute SQL/API backend freeze maintained.

Next steps:
1. Complete `F-22` remaining post-payment audit (`F-043`, `F-160`–`F-165`: receipt/certificate/history/drafts/Pay-Again/recipient/mobile closure matrix).
2. Complete `F-23` (Beneficiaries UX polish, safe draft close `F-076`, guest draft guard `F-078`, history export `F-074`, unsolicited report `F-094`) and `F-24` (Notifications & static EN/BN user guides/FAQ/legal pages `F-081`–`F-087`, `F-139`–`F-143`).
3. Keep `F-18` SQL/RPC/Office sync deferred until separate backend milestone.
