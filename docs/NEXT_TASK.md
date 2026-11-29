# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Cycle 2 Closure (Priority A/B/C Shared Payment UX/UI, All Tax, Gift Tax V1 parity, and shared modal Escape/focus restoration across desktop dialogs & mobile bottom sheets) is implemented and verified on Citizen frontend while preserving Cycle 1 fidelity fixes, Travel Tax, Office, and `GEMINI.md` Rule 1 backend/SQL freeze.

- **Completed (Cycle 2 & Closure)**:
  - Priority A: Replaced universal `1040px` modal width with V1 `720px` chooser / `1160px` embedded / `760px` result / `1000px` legacy geometry, extracted `ModalHeaderBar` (`44x44` Back/X, plain subtitle without pill badge), restored docked V1 modal footer actions and `<=650px` mobile bottom sheet support, added 2-decimal `formatTakaAmount`, and fixed deterministic focus restoration (`useModalFocusRestore`) across transitioning, stacked/nested, and directly-unmounted modals/sheets.
  - Priority B: Restored signed-in All Tax entry cards (`Start new Tax payment` / `Continue from draft`) and header-Back draft navigation, flattened nested cards, and docked `AllTaxModalFooter` across Stages 1–3.
  - Priority C: Restored Gift Tax V1 Stage 1 Donor/Donee Edit/Cancel preservation and grouped relationships (`CLIENTS`, `FRIENDS & FAMILY MEMBERS`, `OTHERS`), Stage 2 4-field contract (`>= ৳0.01` to safe paisa, non-future Dhaka date, optional description `<= 500`, optional raw remarks `<= 4,000` UTF-16 units, no AY gate, paisa-exact `৳20,001 -> ৳0.05` & `৳520,001 -> ৳25,000.10`), Stage 3 synced remarks + `Close preview`, immutable submitted request & storage read-back verification, and `760px` result layout.
- **Verification**:
  - Passed `npm run arch:check` (`351` files, `332` implementation files all `<= 200` lines, `0` violations), `npm run typecheck`, `npm run lint`, `compile_applet`, `lint_applet`, `94/94` unit/SSR tests across all 4 timezones (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`), full `scripts/ci-interactive-browser.cjs`, `NODE_ENV=production` Pages build & `scripts/pages-smoke.cjs`, and `playwright-cli` live verification (`0` console errors).

Next steps:
1. From a git-connected clone of `shihab-tech04/Nbr-taxpay-v2` (since `.git` is absent inside `/app/applet`), commit and push the verified Cycle 2 & Closure changes to `main`.
2. Keep `F-18` SQL/RPC/API/Office sync (`23` `SHARED_CONTRACT` rows) deferred until a separate backend milestone.
