# Next task — Nbr-taxpay-v2

## WS04 controlling independent checkpoint — 2026-11-30 (Asia/Dhaka)

### WHAT IS DONE
- Main advanced independently to `187982e55ceae27c51a0b7488c9bb5bb8531798b` while PR #7 was under test; prior baseline `0e3239bb947a4bd3f2d849f9b52eff449ea5f778`. Latest Main contains simulation-ledger statutory section cleanup, owner/mode reset, updated report reason, responsive modal header and EN/BN copy. Preserve these exact changes; inspect affected regressions.
- Candidate `b5b35b5386b9bb51f91c96b2f6de8dbcd4e6cc41`: run 46420241300 job 141854121871 locked installation, architecture, typecheck, lint, 112/112 × four timezones = 448/448 (zero skips/fails), production build, compiled Pages smoke PASS. Internal recovery PASS. Interactive progressed beyond previous 12px Login failure; failed at line 1186: descendant role locator cannot match the MUI checkbox input that carries the test ID.
- Corrected all seven checkbox locators to match test ID AND checkbox role on the same input (`803e6a47`). All original checked/unchecked/count/flow assertions retained; no selector-only UI wrapper required. Integrated WS01 viewport-settling and diagnostics from `511a630a` (`5c52a97b`), no overflow assertion removed.
- Reconcile against latest Main: keep WS03 V1-aligned header wrapping and original brand size instead of conflicting unverified compact/shrunk alternatives; keep input test-ID contract instead of Main's test-only wrapper workaround; retain shared 14px helper typography, certificate integer-paisa reconciliation and tests, added visual assertions, and Main's current report reason. Preserve other latest Main files, including modal/ledger/translations; combined regression required. Prior candidate commits preserved in history. No release certification.
- External backup for previous Main `0e3239bb` restored again: Drive archive https://drive.google.com/file/d/1fCtl28FrspD7DdPkiOWOC3flWXICg4Pi/view, SHA256 5bd5679757a8bf6268480fa1d5d776ea9f0bb9c1384fe8bc3d79064142ab703d, internal checksum, exact SHA, 104 reachable commits, strict fsck PASS. Preserve it. Exact latest Main `187982e5` needs a NEW independent external archive and restoration before merge.
- Latest Main labels all 146/125 UI projections and 813 historical acceptance rows VERIFIED_UI_PROTOTYPE. These are unverified implementation labels, not independent acceptance. Keep all 146 features, 125 stories, 25 journeys, 49 screens, 1,396 historical and 252 delta definitions; retain original conditions and statuses. Independent acceptance remains UNVERIFIED until per-item evidence. Prior label counts 131/117 are historical only.
- GitHub branches/main reports protected=false at inspection; no protected merge or protection bypass authorized. Verify any applicable rulesets/approval and enforce required gate. Main/Pages version not yet verified. V1, Office, SQL/API, production cutover and Nadia remain untouched.

### RESUME FROM HERE
- Run exact rebased combined tree through full mandatory CI and affected visual/functional/security gates, fix failures without weakening checks. Capture independent external backup of exact current Main and strict restoration. Merge only through authorized protected workflow, deploy controlled restricted Pages, verify exact hosted SHA/render and report evidence. Reconcile superseded #4/#5/#6 only when required changes preserved and verified; coordinate WS02 functional and WS03 visual work against stable baseline.
- Complete all remaining individually evidenced UI projections, historical/delta cases, six protected payment journeys, 25 canonical journeys, 49 paired screens and zero unresolved defects. Never conflate sandbox label changes with acceptance. Same canonical Library document update still pending safe version identification.

---

Sohojkor Citizen V2 — Master v4.0 Frontend Completion & Register Reconciliation (`M4` lint cleanup in `SupportView.tsx`, removal of unsupported inferred `dhara` statutory sections from `user1SimulationLedger.ts` with strengthened `history.test.tsx`, `HistoryLedgerSection` owner/mode reset key in `HistoryView.tsx`, and exact `146/146` UI feature + `125/125` UI story reconciliation across `features.csv`, `stories.csv`, `acceptance.csv`, `scope-decisions.md`, and `DEFECT_TRACKING_MATRIX.md`) is completed and verified in sandbox (`npm run arch:check`, `tsc --noEmit`, `compile_applet`, `lint_applet`, 4-timezone `npm test` `111/111` × 4 = `444/444` executions, `/Nbr-taxpay-v2/` production subpath build, and headless Chromium `playwright-cli` interactive & responsive visual verification).

- **Completed Resumed Batch**:
  - **Code & Ledger Parity**: Zero ESLint errors (`SupportView.tsx`), zero inferred statutory sections in `user1SimulationLedger.ts` (`'Not supplied'` / `'উৎসে নেই'` in simulation UI), and deterministic filter/dialog reset on owner/mode switches in `HistoryView.tsx`.
  - **Requirements Registers (`146/146` UI Features, `125/125` UI Stories)**: Aligned `F-121`, `US-078`/`US-092`, and all remaining `PARTIAL_UI_ONLY` / Citizen UI assertions (`813` UI-applicable verified rows, `0 PARTIAL_UI_ONLY`, `363 DEFERRED_SQL_API_ONLY` backend/SQL boundaries, `180 EXCLUDED_OFFICE_ONLY`, `40 DEFERRED_PROPOSAL` = `1,396`).
  - **Backend / Office / V1 Freeze**: Strict backend/SQL/RPC/API/Office freeze (`GEMINI.md` Rule 1) preserved; Nadia excluded completely.

Next steps (External to container sandbox — `.git` is absent in `/app/applet`):
1. Commit these verified workspace changes in an external git-connected checkout, generate checksummed pre-release external backup (`H2-D016`), and push to `shihab-tech04/Nbr-taxpay-v2`.
2. Trigger and verify the controlled GitHub Pages deployment workflow (`H2-D019` live `version.txt`, `/Nbr-taxpay-v2/` assets, and rendered UI).
3. Submit evidence bundle for independent ChatGPT acceptance review (`0/21` independent closure pending review).
