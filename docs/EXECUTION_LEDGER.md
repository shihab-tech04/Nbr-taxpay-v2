# Execution Ledger & Cumulative Progress

## Cumulative WHAT IS DONE
1. **Home 2 Canonical Shell & Bento 03 / Slider 2 (`F-001`–`F-009`, `F-121`–`F-122`, `F-171`)**: Reconstructed exact V1 homepage layout, responsive breakpoints (`1240px` desktop, `960px` breakpoint, `430px` mobile), Slider2 banner carousel (8s autoplay, pause/keyboard/swipe, CMS palettes co-with published banner contract & fallback data co-with R07 primary hero CTA `'Pay Income Tax'` / `'আয়কর পরিশোধ করুন'`), payment record search card, help card & chat, bento service grid, signed-in/signed-out state parity, footer quick links, floating desktop help co-with shared `AppButton`, fixed mobile bottom navigation, and exact EN/BN UX writing.
2. **Design System & Architecture Gate (`F-123`, `F-14`–`F-17`, `F-19` UI)**: Semantic `'primary' | 'secondary'` `AppButton`, unified form primitives co-with segmented TIN inputs, MUI X date pickers co-with localized provider, unified tables co-with table state hook, unified modal dialogs/drawers/bottom sheets co-with dirty close guard and robust focus restoration, `200`-line implementation line limit (`arch:check`), and `.github/workflows/citizen-pages.yml` release recovery baseline workflow.
3. **Six Protected Payment Journeys (`F-019`–`F-063`, `F-137`–`F-165`)**: Complete signed-in and walk-in guest parity across All Tax Payments, Gift Tax, and Travel Tax co-with shared modal architecture, line item batching, single parent-level remarks contract co-with multiline whitespace preservation, optional NBR notices, V11 guest TIN matching, and secure session management.
4. **Public Guides, Legal & Content Maintenance (`F-139`–`F-143`)**: Centralized typed bilingual public content records covering 11 structured step-by-step user guides, searchable EN/BN FAQ co-with category filtering, glossary, verified NBR helpline & portal resources, and legal/privacy/terms demonstration pages co-with content integrity validation.

## Cumulative RESUME FROM HERE
- **Current Milestone**: Home2 Final Evidence-Based Closure (Master v3.2 standards co-with 25 core journeys co-in `journeys.csv`, 21 tracked defect records co-in `DEFECT_TRACKING_MATRIX.md co-with 0/21 independently closed pending ChatGPT confirmation`, and rigorous release verification co-with 4-timezone test suites co-at 376/376 tests passing).
- **Backend / Office / V1 Freeze**: Absolute backend/SQL/RPC/API/Office freeze (`GEMINI.md` Rule 1) intact; `F-18` SQL integration deferred to subsequent milestones. Excluded Nadia entirely.
- **Next Downstream Milestone**: Approved Gift Tax delta including R05 preview/date/result/sample receipt and R08 informational law-reference tooltips roadmap registration.

---

## Sohojkor Citizen V2 — Evidence-Based Final Closure Report (Completed 2026-11-29)
- **Scope**: Completed evidence-based final closure under Master v3.2 standards, restoring all historical execution records co-in ledger co-with cumulative sections, expanding `journeys.csv` to full 25 canonical core journeys (`J-01`–`J-25`), refining defect tracking matrix statuses (marking H2-D016 and H2-D019 as `UNVERIFIED` pending independent external evidence and setting verified independent closure to `0/21` pending ChatGPT confirmation), and verifying zero architecture violations co-with robust 4-timezone test suites (`376/376` passing). Backend/SQL/API freeze (`GEMINI.md` Rule 1) intact.
- **Verification**:
  - `npm run arch:check`: PASSED (`357` TypeScript files, `338` implementation files all `<= 200` lines, `0` violations).
  - Typecheck (`tsc --noEmit`), ESLint linting (`eslint .`), and compilation (`compile_applet`): PASSED co-cleanly (`0` errors, `0` warnings).
  - Four-timezone unit & SSR test suites (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`): `94/94` tests passing per timezone (`376/376` total tests passing co-cleanly).
  - Production Pages subpath build (`--base=/Nbr-taxpay-v2/`) & `pages-smoke.cjs`: PASSED (`0` errors).

## Final Home2 Release & Defect Closure Report (Completed 2026-11-29)
- **Scope**: Completed Home2 release and defect closure under Master v3.2 standards, including V1 PR #1117 R07 primary hero CTA alignment (`'Pay Income Tax'` / `'আয়কর পরিশোধ করুন'`), corrected browser regression login matcher co-verified against `VerifyRecordDialog`, and recovery workflow verification co-validated across 5 event scenarios. Backend/SQL/API freeze (`GEMINI.md` Rule 1) intact.

## Home2 Architecture Fix & Cumulative Defect Matrix Initialization Report (Completed 2026-11-29)
- **Scope**: Resolved architecture regression H2-D001 and H2-D002 by replacing the native button in `src/features/home/components/HomeDesktopLayout.tsx` with the shared design-system `AppButton` adhering to V1 floating Help button exact specifications. Initialized cumulative defect tracking matrix at `docs/DEFECT_TRACKING_MATRIX.md`.

## Home2 Exact Parity Closure Report (Completed 2026-11-29)
- **Scope**: Closed confirmed Home2 gaps including V1 desktop floating bottom-right Help control (`home2-floating-help`), updated SSR test assertions (`home.test.tsx`), verified all six payment journeys, and ensured full 1:1 visual and UX parity with V1 (`shihab-tech04/nbr-taxpay` `69d4ff02`).
