# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — **Atomic Closure Master | 2 Dec 2026 — Batch A03 ONLY** (V2 Main baseline `6d4e55bbc32794a8ac58c9e771c85cbb892534a1`, Frozen V1 reference `bb26faf2d0d321a31cc978212431fb4d1afa093d`, Exact-head CI `46925393754` 3/3 `success`, Live hosted `version.txt` `6d4e55bbc32794a8ac58c9e771c85cbb892534a1` prior to sandbox fix) is complete and verified in the sandbox.

- **WHAT IS DONE (Atomic Batch A03 ONLY)**:
  - **A03.1–A03.8 Runtime Parity Verified**: Verified real inert Home2 backdrop (`home2-modal-backdrop`), shared embedded credentials (`LoginCredentialsPanel`), `Login`/`OR`/`Walk-in Payment` footer (`EN`/`BN`), shared OTP negative/resend/cooldown/cancel flows, `OtherTaxAccessDialog` -> `OtherTaxDialog` -> Travel/Gift transitions, owner-scope isolation (`user1` vs `user2`), responsive `320–1280`px geometry, keyboard focus/Escape, and all 6 signed-in & walk-in payment journeys.
  - **Compiled `PUBLIC_PREVIEW` Preview-Safe Back Fix**: Added `previewLockBody?: boolean` to `AppDialog` and `AppBottomSheet` (wired via `PUBLIC_PREVIEW` in `SharedPayTaxProgressiveModal` and `LoginView`, removing outer `previewView` `<fieldset disabled>` on ONLY `/login`, `/all-taxes`, `/travel-tax`, `/gift-tax` in `App.tsx`) so all modal form inputs and footer actions remain strictly disabled in `PUBLIC_PREVIEW` while header `Back to Other Tax`, `Back to Home`, `Close`, and `EN/বাংলা` remain interactive.
  - **Permanent Tests & Cleanup (`GEMINI.md` Rule 5)**: Added `previewLockBody` unit test (`paymentEntry.test.tsx`), compiled `PUBLIC_PREVIEW` preview-safe Back checks (`scripts/pages-smoke.cjs`), and `A03.1`–`A03.7` browser checks (`scripts/ci-interactive-browser.cjs`); deleted orphaned `src/components/CitizenModalBackdrop.tsx` (`0` `arch:check` violations; dormant `F-062` preserved).
  - **Strict Boundary Preserved**: Queued batches `B2 A10`, `B3 A01`, `B4 A02`, `B5 A06`, `B6 A11`, `B7 A13`, and `B8 A12` were intentionally NOT started in this invocation.

- **RESUME FROM HERE**:
  1. Sync verified Batch A03 sandbox changes to an external git checkout of `shihab-tech04/Nbr-taxpay-v2`, run protected PR CI (`bun install --frozen-lockfile`, `arch:check`, `typecheck`, `lint`, 4-timezone `bun run test`, `pages-smoke.cjs`, `ci-interactive-browser.cjs`), deploy updated GitHub Pages (`H2-D019`), and complete external backup/restore (`H2-D016`).
  2. Begin queued **Batch B2 (A10 — Font Stack Consolidation & `960px` Layout Verification)** next, followed in order by `B3 A01`, `B4 A02`, `B5 A06`, `B6 A11`, `B7 A13`, and `B8 A12`.
  3. Keep `independent_ui_acceptance: UNVERIFIED` (`813` rows) strictly separate from sandbox verification until independently confirmed.

