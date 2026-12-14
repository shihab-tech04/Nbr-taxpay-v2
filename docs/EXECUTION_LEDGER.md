

## Rev43 Exact V1 Parity Execution & Cleanup Report (Completed 2026-12-13)
- **Scope**: Executed Rev43 Exact V1 Parity batches B01–B06 against authoritative V1 reference (`shihab-tech04/nbr-taxpay` commit `e35e2490a9e7bd799afc1443bb39c12d516bcd3a`), closing all 98 discrepancy entries across Home2 (`H01–H18`), shell/navigation (`N01–N21`), login (`L01–L06`), shared tables & Activity/Ledger (`A01–A22`), beneficiaries (`B01–B08`), certificates (`C01–C04`), notifications (`Q01–Q02`), drafts (`D01–D02`), corrections (`R01–R03`), profile/settings/public routes (`P01–P10`), and payment journeys (`T01–T02`, Travel stage prefixes). Backend/SQL/API freeze (`GEMINI.md` Rule 1) and frozen `bun.lock` intact.
- **New V1 Parity Screens & Shared Primitives**:
  - `src/components/history/TaxpayerActivityTabsBar.tsx` (shared 5-tab Activity navigation across History, Corrections, and Certificates)
  - `src/features/profile/AccountSettingsView.tsx` (`/account-settings`)
  - `src/features/account/ManageAuthorizationView.tsx` (`/manage-authorization`)
  - `src/features/payments/PaymentServicesView.tsx` (`/services`)
  - `src/features/notifications/NotificationsRegisterList.tsx` (3-register V1 grouping)
  - `src/features/support/PaymentHeadCatalogueView.tsx` (`/head-catalogue`)
  - `src/features/support/PublicGlossaryView.tsx` (`/glossary`)
  - `src/features/support/PublicReportView.tsx` (`/report`)
  - `src/features/support/ReceiptLookupView.tsx` (`/verify`)
- **Mandatory Production Cleanup (`GEMINI.md` Rule 5)**:
  - Removed confirmed dead/unreachable files: `src/components/ContextualGuideLink.tsx` (zero callers after removing unmatched V2 header guide buttons `A11`/`B08`/`C01`/`D01`/`R01`), `src/features/history/HistoryTabsBar.tsx` (promoted to shared `src/components/history/TaxpayerActivityTabsBar.tsx`), and temporary upload directory `public/assets/aistudio/` (archived prompt to `docs/specs/historical/Taxpayer_V2_Rev43_Exact_V1_Parity_Master_Prompt_338d115e.txt`).
  - Consolidated `recordLookup` validation/service status into `src/shared/recordLookup.ts` (`evaluateRecordLookup`, `sanitizeReferenceQuery`, `getRecordVerificationServiceStatus`) and wired `ReceiptLookupView.tsx` (`/verify`) to fail-closed guest lookup rules, wired `TaxCreditCertificatesView.tsx` summary filter pills/readout, grouped `unsolicited` notifications under `NotificationsRegisterList` Correction register, and normalized direct underscored V1 routes (`/account_settings`, `/head_catalogue`, `/manage_authorization`, `/guestwh`, `/taxpayer_home`).
  - Removed unused icon imports (`FileText`, `BookOpen`, `Users`, `Award`, `Bell`, `HelpCircle`, `ArrowRight`, `UserCheck`, `Trash2`, `History`) across edited views.
- **External Constraints (Truthful Reporting)**:
  - No Git write tokens/`.git` push access, no live GitHub Pages deployment from this container, no live Supabase SQL/Office publisher credentials, and no independent human reviewer sign-off inside this sandbox.

## Rev45 Final Exact V1 Parity Execution & Cleanup Report (Completed 2026-12-14)
- **Scope**: Completed Rev45 Final continuous batches **B00–B17** against authoritative Taxpayer V1 Main (`shihab-tech04/nbr-taxpay` commit `971da213abf78e0cebfd5d0582261b2f4b959dde`), preserving `GEMINI.md` Rule 1 backend freeze and `bun.lock`.
- **Reconciled V1 Parity Modules & Shared Primitives**:
  - **Tokens & Responsive Breakpoints (B01–B02)**: Standardized `--taxpay-space-*` custom properties and responsive Bento breakpoints (`899px`, `599px`); reconciled Home2 desktop/mobile copy casing (`Pay income tax`), Slider2 hero layout, service cards, and lineArt parity.
  - **Routes & Account Consolidation (B03–B04)**: Removed unmatched V2 `/account-settings` route and deleted `src/features/profile/AccountSettingsView.tsx` (redirecting `/account-settings` -> `/profile`), and fixed wildcard `<Route path="*" element={<PublicNotFoundView />} />`.
  - **Drafts & Dark-Mode / 14px Surface Parity (B05–B06, B10–B11)**: Extracted `src/features/drafts/draftsFilterLogic.ts`, `src/features/drafts/DraftsToolbar.tsx`, and `src/features/drafts/DraftDetailDialogs.tsx`; upgraded `DraftsView.tsx` (`172` lines) to `<AppTable>` with Assessment Year, Service, search filters, and CSV export (`downloadCsvFile`); added `Download source heads CSV` to `PaymentHeadCatalogueView.tsx`; eliminated `text-xs` and hardcoded `bg-white` across feature and component surfaces (`NotificationsRegisterList.tsx`, `TaxCreditCertificatesView.tsx`, `DashboardCorrectionSummary.tsx`, `PaymentHeadCatalogueView.tsx`, `PaymentServicesView.tsx`, `BeneficiariesTable.tsx`, `PublicGuidesView.tsx`, `PublicGlossaryView.tsx`, `PublicReportView.tsx`, `ReceiptLookupView.tsx`).
  - **3-State TIN Lookup (`AppTinLookupField`) (B07)**: Extracted `src/design-system/forms/tinLookupState.ts` (`resolveTinSearchActionState`: `'disabled' | 'search' | 'clear'`) and wired `resultShown` + `onClear` (`data-testid="tin-lookup-clear-btn"`) across `AllTaxTinLookupCard.tsx`, `AllTaxGuestPayerTinBox.tsx`, `BeneficiaryForm.tsx`, and `GiftTaxPartiesStep.tsx` (donor & donee).
  - **Payment & Correction Lifecycle Timeline (B08–B09)**: Created `src/shared/paymentStatusLifecycle.ts`, `src/components/payments/PaymentStatusBadge.tsx`, `src/components/payments/StatusHistoryTimeline.tsx`, and `src/components/ReceiptLifecycleSection.tsx`; integrated status badge + audit timeline into `CorrectionDetailDialog.tsx` and `ReceiptModal.tsx` (`199` lines).
  - **Browser Verification Fixes (B16)**: Extracted `src/features/home/model/publicFooterLinks.ts` to eliminate `react-refresh/only-export-components` ESLint warnings (`HomeFooter.tsx`, `HomeMobileQuickLinks.tsx`); fixed signed-in mobile `HomeHeader.tsx` 390px logo/CTA overlap via `grid-cols-[auto_minmax(0,1fr)_auto] sm:grid-cols-[minmax(44px,1fr)_auto_minmax(44px,1fr)]`; switched `HomeMobileNavigation.tsx` dock tabs to `AppCardButton` with `50px` column geometry to prevent bottom label clipping.
- **Mandatory Production Cleanup (`GEMINI.md` Rule 5)**:
  - Removed `src/features/profile/AccountSettingsView.tsx` (replaced by `/profile` redirect matching V1) and updated stale `DS24` M19 matrix reference from deleted `ContextualGuideLink.tsx` to `src/components/payments/StatusHistoryTimeline.tsx`.
  - Audited `npm run arch:check` (`551` TS files, `0` violations, all implementation modules `<= 200` lines, `29/29` test files registered) and `eslint .` (`0` errors, `0` warnings).
- **Truthful External Status**:
  - Canonical `evidence-manifest.json` regenerated (`executedRunMetadata: null`, `0/813 UNVERIFIED` independent human review preserved honestly); remote git push, live GitHub Pages deployment, and live Supabase SQL/Office verification remain outside sandbox credentials.
