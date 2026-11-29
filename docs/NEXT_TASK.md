# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Account, Notification & Activity Closure (`F-016` guest payment linkage, `F-081`–`F-082` payer/recipient notifications, `F-083`–`F-084` first-login sequential notices, `F-085` notification management with All/Unread/Type filters, `F-086` unified activity, and `F-087` corrections/reports integration) are fully implemented, verified, and passing all CI and browser gates.
- **Completed**:
  - `F-016`: Guest payment linkage (`claimWalkInTransactionDetailed`) with explicit owner verification, duplicate claim prevention, and reference preservation.
  - `F-081` & `F-082`: Payer notifications per completed payment with duplicate prevention; recipient notifications (`buildRecipientNotification`) using explicit recipient allocations, authorized amounts, tax heads, assessment years, and original references.
  - `F-083` & `F-084`: First-login unseen notice queue with sequential popups and persistent acknowledgement.
  - `F-085`: Notification management with All/Unread, event-type filtering, bulk mark-read, retry, empty/loading states, and target navigation.
  - `F-086` & `F-087`: Unified chronological activity and integration of corrections/unsolicited reports into notifications, activity, and dashboard follow-ups.
- **Verification**: Passed all unit/SSR tests across 4 timezones (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`), `npm run arch:check` (`0` violations, all files `<=200` implementation lines), `tsc --noEmit`, `lint_applet`, `compile_applet`, and Vite production build. Absolute SQL/API backend freeze maintained.

Next steps:
1. Keep `F-18` SQL/RPC/Office sync deferred until separate backend milestone.
