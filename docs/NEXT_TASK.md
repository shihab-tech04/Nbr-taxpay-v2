# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Home2 Exact Parity Closure (V1 desktop floating bottom-right Help control restored, SSR test assertions updated, all six payment journeys and full 1:1 visual/UX parity with V1 verified) is completed and verified while preserving all payment journeys, Travel Tax, Office, and `GEMINI.md` Rule 1 backend/SQL freeze.

- **Completed (Home2 Exact Parity Closure)**:
  - Floating Help Control: Restored the V1 desktop floating bottom-right Help button (`home2-floating-help`) opening the interactive help chat dialog (`HelpChatDialog`) on desktop viewports while preserving SSR markup alignment.
  - Verification Suite: Passed static architecture checks (`arch:check`), TypeScript typecheck, ESLint linting, compilation, home unit tests (`10/10`), and four-timezone test suites (`94/94` tests passing across `UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`).
- **Verification**:
  - Passed `npm run arch:check` (`351` files, `332` implementation files all `<= 200` lines, `0` violations), `npm run typecheck`, `npm run lint`, `compile_applet`, `10/10` home unit tests (`src/features/home/home.test.tsx`), `94/94` unit/SSR tests across all 4 timezones (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`), and live verification (`0` console errors).

Next steps:
1. From a git-connected clone of `shihab-tech04/Nbr-taxpay-v2` (since `.git` is absent inside `/app/applet`), commit and push the verified Home2 Parity Closure changes to `main`.
2. Keep `F-18` SQL/RPC/API/Office sync (`23` `SHARED_CONTRACT` rows) deferred until a separate backend milestone.
