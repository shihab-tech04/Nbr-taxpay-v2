# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Home2 Architecture Fix and Defect Tracking Matrix Initialization (H2-D001 & H2-D002 fixed by replacing native button in `HomeDesktopLayout.tsx` with architecture-approved `AppButton`, cumulative defect tracking matrix initialized at `docs/DEFECT_TRACKING_MATRIX.md`, verified via `arch:check`, TypeScript, lint, build, and home unit tests `10/10`) is completed.

- **Completed (Home2 Architecture Fix & Defect Matrix)**:
  - Architecture Fix (H2-D001, H2-D002): Replaced the native button in `src/features/home/components/HomeDesktopLayout.tsx` with the shared design-system `AppButton`, ensuring exact V1 floating Help button parity (white background, navy `#1c3d70` text, 44px height, 18px `MessageCircle` icon, 13.5px font size, label from `c.nav.help`, `z-30`).
  - Defect Tracking Matrix: Initialized cumulative defect tracking matrix at `docs/DEFECT_TRACKING_MATRIX.md` with all 20 specified records.
  - Verification: Passed `npm run arch:check` (`351` files, `332` implementation files all `<= 200` lines, `0` violations), `npm run typecheck`, `npm run lint`, `compile_applet`, `10/10` home unit tests, and live verification.

Next steps:
1. Proceed with remaining Home2 parity or approved roadmap items while maintaining zero architecture violations and strict test coverage.
2. Keep `F-18` SQL/RPC/API/Office sync deferred until a separate backend milestone.
