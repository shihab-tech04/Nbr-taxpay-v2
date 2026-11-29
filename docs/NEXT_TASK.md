# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Home2 Exact 1:1 Parity (100% functional, visual, and UX parity with V1 homepage across desktop 1240px container, mobile 430px layout, Slider2 banner carousel, record search, help card & chat, bento service grid, and EN/BN copy) is completed and verified while preserving all six payment journeys, Travel Tax, Office, and `GEMINI.md` Rule 1 backend/SQL freeze.

- **Completed (Home2 Exact 1:1 Parity)**:
  - Layout & Responsiveness: Exact V1 desktop container (`1240px`), 960px breakpoint layout switching, and mobile `430px` container with fixed bottom navigation, preserving padding, spacing, cards, typography (Poppins / Noto Sans Bengali), and light/dark theme styling.
  - Slider2 Banner Carousel: Replicated V1 slide ordering, headings, descriptions, CTAs (`Pay Tax`, `Travel Tax`, `Gift Tax`), indicators, autoplay, pause/resume interactions, and published CMS banner health integration (`brandingCmsHealth.ts`).
  - Cards & Functional Parity: Wired record lookup, help chat modal, All Tax Payments, Payment History, Certificates, Corrections, Pay Again, and Drafts cards with honest unavailable/preview states where backend integration is deferred, ensuring zero dead links or broken routes.
- **Verification**:
  - Passed `npm run arch:check` (`351` files, `332` implementation files all `<= 200` lines, `0` violations), `npm run typecheck`, `npm run lint`, `compile_applet`, `10/10` home unit tests (`src/features/home/home.test.tsx`), `94/94` unit/SSR tests across all 4 timezones (`UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`), and live verification (`0` console errors).

Next steps:
1. From a git-connected clone of `shihab-tech04/Nbr-taxpay-v2` (since `.git` is absent inside `/app/applet`), commit and push the verified Home2 parity changes to `main`.
2. Keep `F-18` SQL/RPC/API/Office sync (`23` `SHARED_CONTRACT` rows) deferred until a separate backend milestone.
