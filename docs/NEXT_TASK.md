# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Account, Notification & Activity Closure (`F-016` guest payment linkage, `F-081`–`F-082` payer/recipient notifications, `F-083`–`F-084` first-login sequential notices, `F-085` notification management with All/Unread/Type/Date filters, `F-086` unified activity, and `F-087` corrections/reports integration) are implemented and verified (`126 / 154` applicable features and `123 / 128` citizen-only features `VERIFIED_UI_PROTOTYPE`).
- **Completed**:
  - `F-016`: Guest payment linkage (`listEligibleWalkInTransactions` / `claimWalkInTransactionWithResult`) with explicit claim confirmation, owner verification, duplicate claim prevention, and original reference preservation.
  - `F-081` & `F-082`: Idempotent payer notifications per completed payment and allocation-scoped recipient notifications (`reconcileScopedNotifications` / `buildRecipientNotification`) using explicit tax heads, assessment years, amounts, and original references.
  - `F-083` & `F-084`: First-login unseen notice queue (`FirstLoginNoticeDialog`) with sequential single-popup advancement, wrapped titles, and persistent acknowledgement across reload and re-login.
  - `F-085`: Notification management (`NotificationsView`) with All/Unread, event-type & MUI X date-range filters, individual & bulk mark-read, retry recovery, empty/loading/error states, and `View Details` navigation.
  - `F-086` & `F-087`: Chronological Unified Activity (`UnifiedActivitySection` with item-level taxpayer allocation classification) and integration of corrections, unsolicited reports, and verified events (`EXT-2026-11042`) into Notifications, Unified Activity, and Dashboard Follow-ups (`Continue`).
- **Verification**: Passed `86/86` unit/SSR tests across 4 timezones (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`), `npm run arch:check` (`287` TS files, `269` implementation files `<=200` lines, `0` circular deps), `npm run typecheck`, `lint_applet`, `compile_applet`, `scripts/ci-interactive-browser.cjs`, production Pages build (`--base=/Nbr-taxpay-v2/`), and `scripts/pages-smoke.cjs`. Absolute SQL/API/Office backend freeze maintained.

Next steps:
1. Commit and push verified Cycle 24 workspace changes from a git-connected environment and verify the updated `main` SHA and GitHub Actions CI workflow.
2. Complete remaining static public bilingual guides, FAQ, glossary, legal/privacy pages, and last-updated dates (`F-139`–`F-143`) when scoped.
3. Keep `F-18` SQL/RPC/Office sync deferred until a separate backend milestone.
