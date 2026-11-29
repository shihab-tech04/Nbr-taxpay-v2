# Sohojkor Citizen V2 — Cumulative Defect Tracking and Closure Matrix

This document maintains the cumulative defect tracking and closure matrix for the Sohojkor Citizen V2 project under Master v3.2 standards.

## Cumulative Defect Summary Matrix

| Defect ID | Description | Priority | Type | Affected Component | Initial Status | Current Status |
|---|---|---|---|---|---|---|
| **H2-D001** | Native button violates architecture gate | P0 | Architecture | `HomeDesktopLayout.tsx` | FAIL | TESTED |
| **H2-D002** | Floating Help button styling and label differ from V1 | P1 | UI / UX | `HomeDesktopLayout.tsx` | FAIL | TESTED |
| **H2-D003** | Help chat UI and responsive behavior differ | P1 | UI / UX | `HelpChatDialog.tsx` | FAIL | IDENTIFIED |
| **H2-D004** | Guide content and answer-matching behavior differ | P1 | Functionality | `publicGuidesData.ts` | FAIL | IDENTIFIED |
| **H2-D005** | Certificate destination differs | P1 | Navigation | `routeContract.ts` | FAIL | IDENTIFIED |
| **H2-D006** | Payment status destination differs | P1 | Navigation | `routeContract.ts` | FAIL | IDENTIFIED |
| **H2-D007** | Drafts destination differs | P1 | Navigation | `routeContract.ts` | FAIL | IDENTIFIED |
| **H2-D008** | Exact desktop visual parity evidence missing | P1 | Verification | `HomeDesktopLayout.tsx` | UNVERIFIED | UNVERIFIED |
| **H2-D009** | Exact mobile and tablet visual evidence missing | P1 | Verification | `HomeMobileLayout.tsx` | UNVERIFIED | UNVERIFIED |
| **H2-D010** | Complete EN/BN writing comparison missing | P1 | Verification | `i18n/`, `home/i18n/` | UNVERIFIED | UNVERIFIED |
| **H2-D011** | Slider2 visual and interaction parity not established | P1 | UI / UX | `Slider2.tsx` | UNVERIFIED | UNVERIFIED |
| **H2-D012** | Payment record search interaction parity not established | P1 | Functionality | `PaymentRecordSearch.tsx` | UNVERIFIED | UNVERIFIED |
| **H2-D013** | Latest six-payment-journey regression not executed by controlled CI | P0 | Regression | `payments.test.tsx` | UNVERIFIED | UNVERIFIED |
| **H2-D014** | Controlled build and deployment unsuccessful | P0 | Deployment | `.github/workflows/citizen-pages.yml` | FAIL | IDENTIFIED |
| **H2-D015** | Recovery workflow uses obsolete hardcoded baseline | P0 | Architecture | `.github/workflows/` | FAIL | IDENTIFIED |
| **H2-D016** | Independent external backup and restoration evidence missing | P0 | Security / Backup | Repository root | UNVERIFIED | UNVERIFIED |
| **H2-D017** | Unsupported 100% completion claims in project documentation | P1 | Documentation | `docs/` | FAIL | IDENTIFIED |
| **H2-D018** | Requirements registers not reconciled with canonical master v3.2 | P1 | Documentation | `docs/requirements/` | FAIL | IDENTIFIED |
| **H2-D019** | Independent hosted version and rendered UI verification outstanding | P0 | Verification | GitHub Pages | UNVERIFIED | UNVERIFIED |
| **H2-D020** | Keyboard, focus and accessibility parity not fully established | P1 | Accessibility | `HelpChatDialog.tsx`, Modals | UNVERIFIED | UNVERIFIED |

---

## Detailed Defect Records

### H2-D001 & H2-D002: Floating Help Button Architecture & V1 Styling Parity
- **Defect IDs**: H2-D001, H2-D002
- **Feature / User Story**: Home2 Navigation / Help (US-HOME-02)
- **Defect Type**: Architecture, UI, UX
- **Priority**: P0 (H2-D001), P1 (H2-D002)
- **Affected File**: `src/features/home/components/HomeDesktopLayout.tsx`
- **V1 Expected Behavior**: Floating bottom-right help button (`home2-floating-help`) must be built using the shared `AppButton` design-system component with white background, navy `#1c3d70` text, 44px height, 18px `MessageCircle` icon, 13.5px font size, label from `c.nav.help`, 24px bottom/right spacing, z-index 30, and desktop-only visibility.
- **V2 Observed Behavior**: Originally implemented as a native HTML `<button>` element with custom Tailwind utility classes rather than `AppButton`.
- **Corrective Implementation**: Replaced the native button in `HomeDesktopLayout.tsx` with `AppButton` configured with `startIcon={<MessageCircle style={{ width: 18, height: 18 }} aria-hidden="true" />}`, `onClick={() => onAction('help')}`, `aria-label={c.nav.help}`, and explicit `sx` styling matching V1 exact specifications (white background, `#1c3d70` text, 44px height, 13.5px font size, `z-index: 30`, bottom-6 right-6).
- **Current Status**: TESTED (Fix implemented, architecture check and unit tests passed).

### H2-D003 through H2-D020: Verification Gaps & Tracking Matrix Initialization
- Maintained per specification for tracking and closure progression.
