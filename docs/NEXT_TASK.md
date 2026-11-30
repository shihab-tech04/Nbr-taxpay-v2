# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Master v4.0 Frontend Completion & Register Reconciliation (`M4` lint cleanup in `SupportView.tsx`, removal of unsupported inferred `dhara` statutory sections from `user1SimulationLedger.ts` with strengthened `history.test.tsx`, `HistoryLedgerSection` owner/mode reset key in `HistoryView.tsx`, and exact `146/146` UI feature + `125/125` UI story reconciliation across `features.csv`, `stories.csv`, `acceptance.csv`, `scope-decisions.md`, and `DEFECT_TRACKING_MATRIX.md`) is completed and verified in sandbox (`npm run arch:check`, `tsc --noEmit`, `compile_applet`, `lint_applet`, 4-timezone `npm test` `111/111` × 4 = `444/444` executions, `/Nbr-taxpay-v2/` production subpath build, and headless Chromium `playwright-cli` interactive & responsive visual verification).

- **Completed Resumed Batch**:
  - **Code & Ledger Parity**: Zero ESLint errors (`SupportView.tsx`), zero inferred statutory sections in `user1SimulationLedger.ts` (`'Not supplied'` / `'উৎসে নেই'` in simulation UI), and deterministic filter/dialog reset on owner/mode switches in `HistoryView.tsx`.
  - **Requirements Registers (`146/146` UI Features, `125/125` UI Stories)**: Aligned `F-121`, `US-078`/`US-092`, and all remaining `PARTIAL_UI_ONLY` / Citizen UI assertions (`813` UI-applicable verified rows, `0 PARTIAL_UI_ONLY`, `363 DEFERRED_SQL_API_ONLY` backend/SQL boundaries, `180 EXCLUDED_OFFICE_ONLY`, `40 DEFERRED_PROPOSAL` = `1,396`).
  - **Backend / Office / V1 Freeze**: Strict backend/SQL/RPC/API/Office freeze (`GEMINI.md` Rule 1) preserved; Nadia excluded completely.

Next steps (External to container sandbox — `.git` is absent in `/app/applet`):
1. Commit these verified workspace changes in an external git-connected checkout, generate checksummed pre-release external backup (`H2-D016`), and push to `shihab-tech04/Nbr-taxpay-v2`.
2. Trigger and verify the controlled GitHub Pages deployment workflow (`H2-D019` live `version.txt`, `/Nbr-taxpay-v2/` assets, and rendered UI).
3. Submit evidence bundle for independent ChatGPT acceptance review (`0/21` independent closure pending review).
