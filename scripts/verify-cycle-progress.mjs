#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  computeSourceDigest,
  computeSourceDigestDetails,
  diffSourceDigestInventories,
} from './generate-evidence-manifest.mjs';
import {
  BASELINE_R_DISPOSITIONS,
  EXPLICIT_DIRECT_REQUIREMENT_ENTRIES,
  EXPLICIT_DIRECT_REQUIREMENT_REGISTRY,
  FROZEN_B_280_IDS,
  FROZEN_BASELINE_SHA,
  FROZEN_BASELINE_SOURCE_DIGEST,
  FROZEN_EARLIEST_54_IDS,
  FROZEN_R_281_IDS,
  INTENTIONALLY_BROAD_REGRESSION_IDS,
  REPAIRED_EXISTING_R_IDS,
  UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS,
} from './requirement-assertion-registry.mjs';

export const REQUIRED_NET_NEW_DIRECT_PASS_FLOOR = 163;
export const REQUIRED_NEWLY_CLOSED_GROUPS_FLOOR = 4;
export const REQUIRED_OPEN_CONSUMER_REDUCTION_RATIO = 0.2;
export const MAX_IDS_PER_SHARED_ASSERTION_KEY = 9;
export const TOTAL_UI_ACCEPTANCE_UNIVERSE = 813;

export const SCOPE_CONFLICT_ID_SET = new Set(
  UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS.map((item) => item.acceptanceId)
);

/**
 * Real frozen baseline consumer inventory (C0) derived from active V2 citizen routes/components.
 * Status is NEVER hardcoded to PASS; each obligation is evaluated dynamically against executed evidence
 * in the supplied manifest (directRequirementAssertionStatus / browser / viewport / pdf checkpoints).
 */
export const FROZEN_C0_CONSUMER_OBLIGATIONS = [
  // M11: Lookups, TIN & Reference Search (baseline PASS)
  { consumerKey: 'C0-M11-01', milestoneGroup: 'M11', requirementKey: 'F-001-T01', callerFile: 'src/features/home/HomeView.tsx', routeOrState: '/ (Home2 reference lookup)', behavior: 'Public reference lookup & validation', primitive: 'AppSearchField', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-001-T01' } },
  { consumerKey: 'C0-M11-02', milestoneGroup: 'M11', requirementKey: 'F-019-T01', callerFile: 'src/design-system/forms/AppTinLookupField.tsx', routeOrState: '/all-taxes & /beneficiaries', behavior: 'Saved-first TIN lookup & fallback confirmation', primitive: 'AppTinLookupField', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-019-T01' } },
  { consumerKey: 'C0-M11-03', milestoneGroup: 'M11', requirementKey: 'F-020-T03', callerFile: 'src/design-system/forms/AppTinLookupField.tsx', routeOrState: '/all-taxes (one-time TIN lookup retry)', behavior: 'Failed lookup retry avoids phantom beneficiary creation', primitive: 'AppTinLookupField', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-020-T03' } },
  { consumerKey: 'C0-M11-04', milestoneGroup: 'M11', requirementKey: 'F-136-T01', callerFile: 'src/shared/taxpayerDirectory.ts', routeOrState: '/all-taxes (TIN suggestions)', behavior: 'Saved beneficiaries prioritized before 30 suggested TINs', primitive: 'AppTinSuggestionsPopper', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-136-T01' } },

  // M12: Filters, Analytics & Breakdown (baseline PASS)
  { consumerKey: 'C0-M12-01', milestoneGroup: 'M12', requirementKey: 'F-065-T01', callerFile: 'src/components/payments/PaymentFiltersBar.tsx', routeOrState: '/history (date & criteria filters)', behavior: 'Inclusive date range and multi-criteria filtering', primitive: 'AppDateRangeFilter', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-065-T01' } },
  { consumerKey: 'C0-M12-02', milestoneGroup: 'M12', requirementKey: 'F-074-T01', callerFile: 'src/features/history/HistoryView.tsx', routeOrState: '/history (filtered CSV export)', behavior: 'Export all filtered rows with CSV formula sanitization', primitive: 'AppButton', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-074-T01' } },
  { consumerKey: 'C0-M12-03', milestoneGroup: 'M12', requirementKey: 'F-101-T01', callerFile: 'src/features/dashboard/components/DashboardPaymentBreakdownDetails.tsx', routeOrState: '/dashboard (always-visible breakdown)', behavior: 'Payer-owned service & relationship breakdown without duplication', primitive: 'DashboardPaymentBreakdownDetails', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-101-T01' } },
  { consumerKey: 'C0-M12-04', milestoneGroup: 'M12', requirementKey: 'US-054-T01', callerFile: 'src/features/dashboard/components/TaxpayerOverviewBento.tsx', routeOrState: '/dashboard (top 5 & relationship filter)', behavior: 'Unknown vs self isolation and immutable service cross-filter', primitive: 'TaxpayerOverviewBento', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'US-054-T01' } },

  // M13: Beneficiaries, Lists & Taxpayer Selection (baseline PASS)
  { consumerKey: 'C0-M13-01', milestoneGroup: 'M13', requirementKey: 'F-055-T01', callerFile: 'src/features/beneficiaries/BeneficiariesView.tsx', routeOrState: '/beneficiaries (list CRUD & cap 5)', behavior: 'Named beneficiary lists with 5-list cap and ownership isolation', primitive: 'BeneficiariesView', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-055-T01' } },
  { consumerKey: 'C0-M13-02', milestoneGroup: 'M13', requirementKey: 'F-059-T01', callerFile: 'src/features/beneficiaries/components/BeneficiaryForm.tsx', routeOrState: '/beneficiaries (Add/Edit Beneficiary)', behavior: 'Mandatory tag and 1-80 char Unicode Others validation', primitive: 'BeneficiaryForm', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-059-T01' } },
  { consumerKey: 'C0-M13-03', milestoneGroup: 'M13', requirementKey: 'F-062-T01', callerFile: 'src/features/beneficiaries/BeneficiariesView.tsx', routeOrState: '/beneficiaries (dormant F-062 guard)', behavior: 'Hidden beneficiary import remains dormant and safe', primitive: 'BeneficiariesView', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-062-T01' } },
  { consumerKey: 'C0-M13-04', milestoneGroup: 'M13', requirementKey: 'F-022-T03', callerFile: 'src/features/payments/components/AllTaxEntryStep.tsx', routeOrState: '/all-taxes (taxpayer selection & Back)', behavior: 'Back from review preserves selected recipients & amounts', primitive: 'AllTaxEntryStep', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-022-T03' } },

  // M14: Payment Configuration & Calculation (baseline PASS)
  { consumerKey: 'C0-M14-01', milestoneGroup: 'M14', requirementKey: 'US-002-T01', callerFile: 'src/features/payments/allTaxLogic.ts', routeOrState: '/all-taxes (combined allocations)', behavior: 'Eligible head catalogue, multi-head allocations and sum accuracy', primitive: 'AllTaxHeadsStep', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'US-002-T01' } },
  { consumerKey: 'C0-M14-02', milestoneGroup: 'M14', requirementKey: 'F-031-T02', callerFile: 'src/features/payments/allTaxLogic.ts', routeOrState: '/all-taxes (Tax with Return exclusivity)', behavior: 'Rejects invalid multi-AY or mixed Return+Other before issuance', primitive: 'AllTaxHeadsStep', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-031-T02' } },
  { consumerKey: 'C0-M14-03', milestoneGroup: 'M14', requirementKey: 'F-178-T01', callerFile: 'src/components/payments/PaymentRemarksField.tsx', routeOrState: '/all-taxes (EN/BN multiline remarks)', behavior: 'Blank and multiline EN/BN remarks without 20-char limit', primitive: 'PaymentRemarksField', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'F-178-T01' } },
  { consumerKey: 'C0-M14-04', milestoneGroup: 'M14', requirementKey: 'US-168-T01', callerFile: 'src/features/payments/components/AllTaxGuestPayerTinBox.tsx', routeOrState: '/all-taxes (walk-in optional payer TIN)', behavior: 'Optional payer TIN separated from recipient and claimed on verified sign-in', primitive: 'AllTaxGuestPayerTinBox', baselineStatus: 'PASS', proofRef: { kind: 'direct_id', id: 'US-168-T01' } },

  // M15: Unified MUI Forms & Validation FI01-FI16 (baseline OPEN -> closed by executed evidence)
  { consumerKey: 'C0-M15-01', milestoneGroup: 'M15', requirementKey: 'FI01-FI04', callerFile: 'src/design-system/forms/AppTextField.tsx', routeOrState: 'All citizen forms', behavior: 'MUI native Outlined Medium 56px height, 8px radius, floating labels', primitive: 'AppTextField', baselineStatus: 'OPEN', proofRef: { kind: 'browser_scenario', id: 'B01-forms-access-i18n-isolation' } },
  { consumerKey: 'C0-M15-02', milestoneGroup: 'M15', requirementKey: 'L01-L08', callerFile: 'src/features/account/components/UserIdComboboxField.tsx', routeOrState: '/login (User ID combobox)', behavior: 'Single anchored User1-User30 combobox with 56px/12px login exception & zero reflow', primitive: 'UserIdComboboxField', baselineStatus: 'OPEN', proofRef: { kind: 'browser_scenario', id: 'B05-auth-otp-notices' } },
  { consumerKey: 'C0-M15-03', milestoneGroup: 'M15', requirementKey: 'FI08-Unicode80', callerFile: 'src/features/beneficiaries/components/BeneficiaryForm.tsx', routeOrState: '/beneficiaries (Add/Edit Beneficiary & inline list)', behavior: 'Unified 80-char trimmed Unicode code-point counter & validation across form and list', primitive: 'BeneficiaryForm', baselineStatus: 'OPEN', proofRef: { kind: 'viewport_check', id: 'M05-dashboard-profile-beneficiaries-matrix' } },
  { consumerKey: 'C0-M15-04', milestoneGroup: 'M15', requirementKey: 'FI10-Travel', callerFile: 'src/features/travel-tax/components/TravelPassengerStep.tsx', routeOrState: '/travel-tax (BD/Foreign passport & nationality)', behavior: 'Passport autocomplete listbox bounds, age-on-travel-date & medical referral form states', primitive: 'AppAutocomplete', baselineStatus: 'OPEN', proofRef: { kind: 'viewport_check', id: 'M06-payment-forms-previews-dropdowns-matrix' } },
  { consumerKey: 'C0-M15-05', milestoneGroup: 'M15', requirementKey: 'FI13-Remarks', callerFile: 'src/components/payments/PaymentRemarksField.tsx', routeOrState: '/all-taxes (Stage 2 & 3 remarks)', behavior: 'Multiline EN/BN remarks wrapping and XSS escaping on preview', primitive: 'AppTextArea', baselineStatus: 'OPEN', proofRef: { kind: 'direct_id', id: 'F-178-T02' } },

  // M16: Payment Modal Journeys & Recovery (baseline OPEN -> closed by executed per-consumer browser proofs)
  {
    consumerKey: 'C0-M16-01',
    milestoneGroup: 'M16',
    requirementKey: 'US-001-T01',
    callerFile: 'src/features/payments/AllTaxView.tsx',
    routeOrState: '/all-taxes (walk-in & signed-in progressive modal)',
    behavior: 'End-to-end Tax with Return & Other Tax progressive stages, lookup retry, Back/Forward, preview, channel & claim',
    primitive: 'SharedPayTaxProgressiveModal',
    baselineStatus: 'OPEN',
    proofRef: {
      kind: 'browser_consumer_proof',
      scenarioId: 'B04-all-tax-walkin',
      requiredProofKeys: ['M16-all-tax-modal', 'F-020-T03', 'F-022-T03', 'F-023-T03', 'F-031-T02', 'F-031-T03', 'F-039-T03', 'F-178-T01-guest', 'F-178-T01'],
      expectedScenarioByProofKey: {
        'M16-all-tax-modal': 'B04-all-tax-walkin',
        'F-020-T03': 'B04-all-tax-walkin',
        'F-022-T03': 'B04-all-tax-walkin',
        'F-031-T02': 'B04-all-tax-walkin',
        'F-178-T01-guest': 'B04-all-tax-walkin',
        'F-023-T03': 'B06-history-receipts',
        'F-031-T03': 'B06-history-receipts',
        'F-039-T03': 'B06-history-receipts',
        'F-178-T01': 'B06-history-receipts',
      },
    },
  },
  { consumerKey: 'C0-M16-02', milestoneGroup: 'M16', requirementKey: 'US-116-T01', callerFile: 'src/features/travel-tax/TravelTaxView.tsx', routeOrState: '/travel-tax (Air/Land/Water multi-passenger)', behavior: 'Travel Tax BD/Foreign multi-passenger, land 16 ports, water free-text & zero-tax honesty', primitive: 'SharedPayTaxProgressiveModal', baselineStatus: 'OPEN', proofRef: { kind: 'browser_consumer_proof', scenarioId: 'B03-travel-other-tax-walkin', requiredProofKeys: ['M16-travel-tax-modal'] } },
  { consumerKey: 'C0-M16-03', milestoneGroup: 'M16', requirementKey: 'Gift-Walkin', callerFile: 'src/features/gift-tax/GiftTaxView.tsx', routeOrState: '/gift-tax (Donor/Donee & valuation)', behavior: 'Gift Tax donor/donee attribution, statutory exemption, walk-in T20 payer table & recovery', primitive: 'SharedPayTaxProgressiveModal', baselineStatus: 'OPEN', proofRef: { kind: 'browser_consumer_proof', scenarioId: 'B02-gift-tax-walkin', requiredProofKeys: ['M16-gift-tax-modal', 'T20'] } },
  { consumerKey: 'C0-M16-04', milestoneGroup: 'M16', requirementKey: 'F-031-T03', callerFile: 'src/features/payments/AllTaxView.tsx', routeOrState: '/all-taxes (interrupted recovery & draft conflict)', behavior: 'Interrupted guest recovery, session rotation isolation & Pay Again immutability', primitive: 'DraftConflictBanner', baselineStatus: 'OPEN', proofRef: { kind: 'direct_id', id: 'F-031-T03' } },
  { consumerKey: 'C0-M16-05', milestoneGroup: 'M16', requirementKey: 'US-117-T01', callerFile: 'src/features/travel-tax/travelTaxLogic.ts', routeOrState: '/travel-tax (passenger rules & validation)', behavior: 'Direct executed Travel Tax passenger/route/receipt assertions', primitive: 'TravelTaxView', baselineStatus: 'OPEN', proofRef: { kind: 'direct_id', id: 'US-117-T01' } },

  // M17: Tables T01-T25 & Certificates/Documents (baseline OPEN -> closed by per-table computed CSS proofs across 24 live browser tables + 1 reconciled SSR/component table T02)
  { consumerKey: 'C0-M17-01', milestoneGroup: 'M17', requirementKey: 'T01-T02-T03-T04-T07-T10-T11-T12', callerFile: 'src/components/payments/UnifiedPaymentTable.tsx', routeOrState: '/dashboard, /history, /drafts, /corrections, /certificates (record tables)', behavior: '4px cell padding/radius, 2px gaps, 14/400 header, 16/400 body, zero desktop overflow & pagination across T01, T02 (reconciled SSR), T03, T04, T07, T10, T11, T12', primitive: 'AppTable', baselineStatus: 'OPEN', proofRef: { kind: 'table_consumer_proof', checkpointKind: 'viewport', checkpointId: 'M02-history-14-viewports-table-scroll-and-pagination', requiredTableKeys: ['T01', 'T02', 'T03', 'T04', 'T07', 'T10', 'T11', 'T12'], reconciledTableKeys: ['T02'] } },
  { consumerKey: 'C0-M17-02', milestoneGroup: 'M17', requirementKey: 'T05-T06-Ledger', callerFile: 'src/features/history/components/TaxLedgerSection.tsx', routeOrState: '/ledger (12-col lifecycle T06 & 6-col financial T05)', behavior: 'Desktop fit without horizontal overflow across 901..1920 breakpoints for T05 & T06', primitive: 'AppLedgerTableShell', baselineStatus: 'OPEN', proofRef: { kind: 'table_consumer_proof', checkpointKind: 'browser', checkpointId: 'B08-ledger-profile-certificates', requiredTableKeys: ['T05', 'T06'] } },
  { consumerKey: 'C0-M17-03', milestoneGroup: 'M17', requirementKey: 'T08-T09-Beneficiaries', callerFile: 'src/features/beneficiaries/components/BeneficiariesTable.tsx', routeOrState: '/beneficiaries (T08 directory & T09 timeline dialog)', behavior: 'Beneficiary directory T08 & timeline dialog T09 computed cell geometry across breakpoints', primitive: 'AppTable', baselineStatus: 'OPEN', proofRef: { kind: 'table_consumer_proof', checkpointKind: 'viewport', checkpointId: 'M05-dashboard-profile-beneficiaries-matrix', requiredTableKeys: ['T08', 'T09'] } },
  { consumerKey: 'C0-M17-04', milestoneGroup: 'M17', requirementKey: 'T13-T25-Previews-Docs', callerFile: 'src/components/certificates/CertificatePaper.tsx', routeOrState: '/all-taxes, /travel-tax, /gift-tax, /legal, /certificates & ReceiptModal (T13-T25 + PDF)', behavior: 'Preview & document tables T13-T25 geometry, multipage EN/BN PDF, raster inspection, print afterprint focus & export retry', primitive: 'CertificatePaper', baselineStatus: 'OPEN', proofRef: { kind: 'table_consumer_proof', checkpointKind: 'pdf', checkpointId: 'P05-rendered-pdf-raster-inspection', requiredTableKeys: ['T13', 'T14', 'T15', 'T16', 'T17', 'T18', 'T19', 'T20', 'T21', 'T22', 'T23', 'T24', 'T25'] } },
  { consumerKey: 'C0-M17-05', milestoneGroup: 'M17', requirementKey: 'F-047-T01', callerFile: 'src/components/ReceiptModal.tsx', routeOrState: '/history & /certificates (60-row document subset)', behavior: 'Reconciled receipt & Combined Payment Certificate isolation without duplication', primitive: 'ReceiptModal', baselineStatus: 'OPEN', proofRef: { kind: 'direct_id', id: 'F-047-T01' } },

  // M18: Shell, Overlays, Buttons/Tabs, CMS & Copy (local consumers verified; cross-session CMS publisher externally blocked)
  { consumerKey: 'C0-M18-01', milestoneGroup: 'M18', requirementKey: 'NAV-01-Shell', callerFile: 'src/components/shell/CitizenShellLayout.tsx', routeOrState: '/dashboard, /history, /profile (desktop rail >=901 & mobile <=900)', behavior: 'Single active <main>, rail widths 180..250, mobile header/dock & zero overflow', primitive: 'CitizenShellLayout', baselineStatus: 'OPEN', proofRef: { kind: 'browser_scenario', id: 'A02-A06-inner-shell-320-1280' } },
  { consumerKey: 'C0-M18-02', milestoneGroup: 'M18', requirementKey: 'MD-LIFO-Sheet', callerFile: 'src/design-system/modals/AppBottomSheet.tsx', routeOrState: '390/650/651/1280 stacked dialogs', behavior: 'Nested modal LIFO Escape, Tab trap, focus restore & 650/651 bottom sheet safe area', primitive: 'AppBottomSheet', baselineStatus: 'OPEN', proofRef: { kind: 'viewport_check', id: 'M03-keyboard-focus-nested-dialogs-and-650-651-sheet-safe-area' } },
  { consumerKey: 'C0-M18-03', milestoneGroup: 'M18', requirementKey: 'Home2-CMS-Pub', callerFile: 'src/features/home/hooks/usePublishedBanners.ts', routeOrState: '/ (Home2 desktop & mobile 14 viewports + local CMS publication sync)', behavior: '14 viewports 0 overflow, 650/651 Help boundary & zero idle/focus CMS polling', primitive: 'HomeView', baselineStatus: 'OPEN', proofRef: { kind: 'viewport_check', id: 'M01-home2-14-viewports-and-650-651-help-boundary' } },
  { consumerKey: 'C0-M18-04', milestoneGroup: 'M18', requirementKey: 'B01-B18-EN-BN', callerFile: 'src/design-system/buttons/AppButton.tsx', routeOrState: '/, /dashboard, /history (EN/BN Light/Dark + 200% zoom)', behavior: 'Unified action styles, EN/BN Light/Dark parity, 200% zoom reflow & reload recovery', primitive: 'AppButton', baselineStatus: 'OPEN', proofRef: { kind: 'viewport_check', id: 'M04-en-bn-light-dark-200pct-zoom-and-reload-recovery' } },
  { consumerKey: 'C0-M18-05', milestoneGroup: 'M18', requirementKey: 'F-082-T01', callerFile: 'src/components/account/FirstLoginNoticeDialog.tsx', routeOrState: '/notifications & first-login sequential queue', behavior: 'Sequential received-payment notice queue, read/unread isolation & account boundaries', primitive: 'FirstLoginNoticeDialog', baselineStatus: 'OPEN', proofRef: { kind: 'direct_id', id: 'F-082-T01' } },
  { consumerKey: 'C0-M18-06', milestoneGroup: 'M18', requirementKey: 'Home2-CMS-CrossSession', callerFile: 'src/features/home/services/cmsPublicationEvents.ts', routeOrState: '/ (cross-session authoritative CMS publication)', behavior: 'Authoritative cross-device/session CMS publication push without polling (external publisher dependency)', primitive: 'cmsPublicationEvents', baselineStatus: 'OPEN', proofRef: { kind: 'external_publisher_blocker', id: 'CMS-CROSS-SESSION-PUBLISHER' } },
];

/**
 * Canonical Rev6 §5 milestone execution work breakdown (M11-M20).
 * Group closure is NEVER hardcoded: each group is CLOSED only when 100% of its linked C0 consumers
 * AND 100% of its requiredDirectIds pass in executed evidence, and no external/master blocker remains.
 */
export const MILESTONE_GROUP_DEFINITIONS = [
  {
    id: 'M11',
    title: 'Lookups, TIN Resolution & Reference Search',
    baselineStatus: 'PASS',
    requiredDirectIds: ['F-001-T01', 'F-019-T01', 'F-020-T03', 'F-136-T01'],
    externalBlocker: null,
  },
  {
    id: 'M12',
    title: 'Filters, Analytics & Always-Visible Breakdown',
    baselineStatus: 'PASS',
    requiredDirectIds: ['F-065-T01', 'F-074-T01', 'F-101-T01', 'US-054-T01'],
    externalBlocker: null,
  },
  {
    id: 'M13',
    title: 'Beneficiaries, Lists & Taxpayer Selection',
    baselineStatus: 'PASS',
    requiredDirectIds: ['F-055-T01', 'F-059-T01', 'F-062-T01', 'F-022-T03'],
    externalBlocker: null,
  },
  {
    id: 'M14',
    title: 'Payment Configuration, Return Rules & Calculation',
    baselineStatus: 'PASS',
    requiredDirectIds: ['US-002-T01', 'F-031-T02', 'F-178-T01', 'US-168-T01'],
    externalBlocker: null,
  },
  {
    id: 'M15',
    title: 'Unified MUI Forms, Unicode Policy & Input Validation (FI01-FI16)',
    baselineStatus: 'OPEN',
    requiredDirectIds: ['F-178-T02', 'F-059-T01', 'US-043-T01', 'US-116-T01'],
    externalBlocker: null,
  },
  {
    id: 'M16',
    title: 'Payment Modal Journeys, Draft Recovery & Travel/Gift Branches',
    baselineStatus: 'OPEN',
    requiredDirectIds: ['US-001-T01', 'F-031-T03', 'US-117-T01', 'US-117-T02', 'US-117-T03'],
    externalBlocker: null,
  },
  {
    id: 'M17',
    title: 'Tables T01-T25 Geometry, Pagination & Certificates/PDF Documents',
    baselineStatus: 'OPEN',
    requiredDirectIds: ['F-047-T01', 'F-048-T01', 'F-050-T01', 'F-125-T01', 'US-109-T01'],
    externalBlocker: null,
  },
  {
    id: 'M18',
    title: 'Shell, Overlays, Buttons/Tabs, CMS Publication Sync & Citizen Copy',
    baselineStatus: 'OPEN',
    requiredDirectIds: ['F-082-T01', 'F-139-T01', 'F-140-T01', 'F-142-T01', 'US-044-T01'],
    externalBlocker: 'Authoritative server/V1 CMS publication transport unavailable across independent devices/sessions (local same-origin BroadcastChannel/storage verified; cross-session publisher requires authorized backend/ChatGPT handoff).',
  },
  {
    id: 'M19',
    title: 'Reusable Component Catalogue (UC01-UC125) & DS01-25 Crosswalk',
    baselineStatus: 'OPEN',
    requiredDirectIds: [],
    externalBlocker: 'Canonical UC01-UC125 master catalogue ID-level definitions not yet recovered from external master archive.',
  },
  {
    id: 'M20',
    title: 'Final 813-Clause Closure, Independent Review & Hosted Pages Release',
    baselineStatus: 'OPEN',
    requiredDirectIds: [],
    externalBlocker: 'Independent review remains 0/813 UNVERIFIED and protected Main merge / external Git backup / hosted Pages verification require external maintainer execution.',
  },
];

function parseCliArgs(argv) {
  const args = {
    manifestPath: null,
    checksumsPath: null,
    browserReportPath: null,
    viewportReportPath: null,
    pdfReportPath: null,
    outPath: 'docs/requirements/cycle-progress-report.json',
    noWrite: false,
    requireExecuted: false,
    baselineInventoryPath: null,
    historicalBaselineArtifactPath: null,
    expectedSourceDigest: null,
    expectedSourceSha: null,
    externalPublisherVerified: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--no-write') args.noWrite = true;
    else if (token === '--require-executed') args.requireExecuted = true;
    else if (token === '--external-publisher-verified') args.externalPublisherVerified = true;
    else if (token.startsWith('--manifest=')) args.manifestPath = token.slice('--manifest='.length);
    else if (token.startsWith('--evidence-manifest=')) args.manifestPath = token.slice('--evidence-manifest='.length);
    else if (token.startsWith('--checksums=')) args.checksumsPath = token.slice('--checksums='.length);
    else if (token.startsWith('--browser-report=')) args.browserReportPath = token.slice('--browser-report='.length);
    else if (token.startsWith('--viewport-report=')) args.viewportReportPath = token.slice('--viewport-report='.length);
    else if (token.startsWith('--pdf-report=')) args.pdfReportPath = token.slice('--pdf-report='.length);
    else if (token.startsWith('--out=')) args.outPath = token.slice('--out='.length);
    else if (token.startsWith('--json-out=')) args.outPath = token.slice('--json-out='.length);
    else if (token.startsWith('--baseline-inventory=')) args.baselineInventoryPath = token.slice('--baseline-inventory='.length);
    else if (token.startsWith('--historical-b-artifact=')) args.historicalBaselineArtifactPath = token.slice('--historical-b-artifact='.length);
    else if (token.startsWith('--source-digest=')) args.expectedSourceDigest = token.slice('--source-digest='.length);
    else if (token.startsWith('--source-sha=')) args.expectedSourceSha = token.slice('--source-sha='.length);
  }
  return args;
}

export function validateHistoricalBaselineArtifact(parsedHist, requiredBIds = FROZEN_B_280_IDS) {
  if (!parsedHist || typeof parsedHist !== 'object') return false;
  if (parsedHist?.summary?.sourceDigest !== FROZEN_BASELINE_SOURCE_DIGEST) return false;
  const histSha = parsedHist?.summary?.executedRunMetadata?.sourceSha || parsedHist?.sourceSha || null;
  if (histSha !== FROZEN_BASELINE_SHA) return false;
  if (parsedHist?.summary?.allRequiredCheckpointsPassed !== true) return false;
  if (!Array.isArray(parsedHist.uiAcceptanceRecords) || parsedHist.uiAcceptanceRecords.length !== TOTAL_UI_ACCEPTANCE_UNIVERSE) {
    return false;
  }
  const executedPassSet = new Set();
  for (const rec of parsedHist.uiAcceptanceRecords) {
    if (rec?.evidenceResolutionMode === 'DIRECT_REQUIREMENT_ASSERTION' && rec?.directRequirementAssertionStatus === 'PASS') {
      executedPassSet.add(rec.acceptanceId);
    }
  }
  return requiredBIds.every((id) => executedPassSet.has(id));
}

/**
 * Verifies a sha256sum manifest file, resolving every relative file reference strictly
 * against path.dirname(checksumsPath) (NOT repo root) and blocking directory traversal.
 */
export function verifyChecksumsFile(checksumsPath) {
  const absChecksums = path.resolve(checksumsPath);
  if (!fs.existsSync(absChecksums) || !fs.statSync(absChecksums).isFile()) {
    return {
      ok: false,
      checksumsPath: absChecksums,
      baseDir: path.dirname(absChecksums),
      verifiedFiles: [],
      failures: [`Checksums file does not exist: ${absChecksums}`],
    };
  }
  const baseDir = path.dirname(absChecksums);
  const rawLines = fs
    .readFileSync(absChecksums, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (rawLines.length === 0) {
    return {
      ok: false,
      checksumsPath: absChecksums,
      baseDir,
      verifiedFiles: [],
      failures: [`Checksums file is empty: ${absChecksums}`],
    };
  }

  const failures = [];
  const verifiedFiles = [];
  for (const line of rawLines) {
    const match = line.match(/^([0-9a-fA-F]{64})\s+\*?(.+)$/);
    if (!match) {
      failures.push(`Malformed checksum line: '${line}'`);
      continue;
    }
    const expectedHash = match[1].toLowerCase();
    const relRef = match[2].trim();
    if (path.isAbsolute(relRef)) {
      failures.push(`Absolute path not permitted in checksums file: '${relRef}'`);
      continue;
    }
    const resolvedTarget = path.resolve(baseDir, relRef);
    const relativeBack = path.relative(baseDir, resolvedTarget);
    if (relativeBack.startsWith('..') || path.isAbsolute(relativeBack)) {
      failures.push(`Path traversal blocked in checksums file: '${relRef}'`);
      continue;
    }
    if (!fs.existsSync(resolvedTarget) || !fs.statSync(resolvedTarget).isFile()) {
      failures.push(`Artifact listed in checksums file is missing from ${baseDir}: '${relRef}'`);
      continue;
    }
    const actualHash = crypto.createHash('sha256').update(fs.readFileSync(resolvedTarget)).digest('hex');
    if (actualHash !== expectedHash) {
      failures.push(`SHA-256 mismatch for '${relRef}' (expected ${expectedHash}, actual ${actualHash})`);
      continue;
    }
    verifiedFiles.push({ file: relRef, resolvedPath: resolvedTarget, sha256: actualHash });
  }

  return {
    ok: failures.length === 0 && verifiedFiles.length > 0,
    checksumsPath: absChecksums,
    baseDir,
    verifiedFiles,
    failures,
  };
}

function classifyChangedPath(relPath) {
  if (relPath.startsWith('docs/')) return 'docs';
  if (/\.test\.[cm]?[jt]sx?$/.test(relPath) || relPath.startsWith('scripts/ci-')) return 'test';
  if (relPath.startsWith('src/') || relPath.startsWith('public/') || relPath === 'index.html') return 'implementation';
  return 'tooling';
}

function readDigestBoundReportFile(fullPath, expectedDigest) {
  if (!fullPath || !fs.existsSync(fullPath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    if (expectedDigest && parsed?.sourceDigest && parsed.sourceDigest !== expectedDigest) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function readDigestBoundSiblingReport(baseDir, fileName, expectedDigest) {
  if (!baseDir) return null;
  return readDigestBoundReportFile(path.resolve(baseDir, fileName), expectedDigest);
}

function resolveCheckpointStatusMaps(
  manifest,
  checksumsPath = null,
  expectedDigest = null,
  explicitReportPaths = {}
) {
  const siblingDir = checksumsPath ? path.dirname(path.resolve(checksumsPath)) : null;
  const browserStatus = new Map();
  const browserConsumerProofs = new Map();
  const browserArr = manifest?.executedCheckpoints?.browserScenarios || manifest?.browserScenarioResults || [];
  for (const item of browserArr) {
    const id = item?.scenarioId || item?.id;
    if (id) browserStatus.set(id, item.status);
  }
  for (const [k, v] of Object.entries(manifest?.executedCheckpoints?.browserConsumerProofs || {})) {
    browserConsumerProofs.set(k, {
      status: typeof v === 'string' ? v : v?.status || 'UNVERIFIED',
      scenarioId: typeof v === 'object' && v !== null ? v.scenarioId || null : null,
    });
  }
  for (const rec of manifest?.uiAcceptanceRecords || []) {
    for (const item of rec?.executedEvidence?.browserResults || []) {
      const id = item?.scenarioId || item?.id;
      if (id && !browserStatus.has(id)) browserStatus.set(id, item.status);
    }
  }
  const siblingBrowser =
    readDigestBoundReportFile(explicitReportPaths.browserReportPath, expectedDigest) ||
    readDigestBoundSiblingReport(siblingDir, 'browser-evidence.json', expectedDigest);
  for (const item of siblingBrowser?.scenarios || []) {
    const id = item?.scenarioId || item?.id;
    if (id) browserStatus.set(id, item.status);
  }
  for (const [k, v] of Object.entries(siblingBrowser?.consumerProofs || {})) {
    browserConsumerProofs.set(k, {
      status: typeof v === 'string' ? v : v?.status || 'UNVERIFIED',
      scenarioId: typeof v === 'object' && v !== null ? v.scenarioId || null : null,
    });
  }

  const viewportStatus = new Map();
  const tableConsumerStatus = new Map();
  const vpArr = manifest?.executedCheckpoints?.viewportMatrixChecks || manifest?.viewportMatrixResults?.checks || [];
  for (const item of vpArr) {
    const id = item?.checkId || item?.id;
    if (id) viewportStatus.set(id, item.status);
  }
  for (const [k, v] of Object.entries(manifest?.executedCheckpoints?.tableConsumerResults || {})) {
    tableConsumerStatus.set(k, typeof v === 'string' ? v : v?.status || 'UNVERIFIED');
  }
  const siblingViewport =
    readDigestBoundReportFile(explicitReportPaths.viewportReportPath, expectedDigest) ||
    readDigestBoundSiblingReport(siblingDir, 'viewport-matrix-evidence.json', expectedDigest);
  for (const item of siblingViewport?.checks || []) {
    const id = item?.checkId || item?.id;
    if (id) viewportStatus.set(id, item.status);
  }
  for (const [k, v] of Object.entries(siblingViewport?.tableConsumerResults || {})) {
    tableConsumerStatus.set(k, typeof v === 'string' ? v : v?.status || 'UNVERIFIED');
  }

  const pdfStatus = new Map();
  const pdfArr = manifest?.executedCheckpoints?.pdfPrintChecks || manifest?.pdfPrintResults?.checks || [];
  for (const item of pdfArr) {
    const id = item?.checkId || item?.id;
    if (id) pdfStatus.set(id, item.status);
  }
  const siblingPdf =
    readDigestBoundReportFile(explicitReportPaths.pdfReportPath, expectedDigest) ||
    readDigestBoundSiblingReport(siblingDir, 'pdf-print-evidence.json', expectedDigest);
  for (const item of siblingPdf?.checks || []) {
    const id = item?.checkId || item?.id;
    if (id) pdfStatus.set(id, item.status);
  }
  return { browserStatus, browserConsumerProofs, viewportStatus, tableConsumerStatus, pdfStatus };
}

function evaluateConsumerProof(
  consumer,
  directPassSet,
  checkpointMaps,
  executedProofPresent,
  externalPublisherVerified = false
) {
  const ref = consumer.proofRef;
  if (ref.kind === 'external_publisher_blocker') {
    const ok = Boolean(executedProofPresent && externalPublisherVerified);
    return {
      ...consumer,
      currentStatus: ok ? 'PASS' : 'UNVERIFIED_EXTERNAL_PUBLISHER',
      proofVerified: ok,
      proofReason: ok
        ? `External cross-session publisher ${ref.id} verified.`
        : `Authoritative cross-session CMS publisher (${ref.id}) unavailable in V2 frontend scope; requires authorized backend/ChatGPT handoff.`,
    };
  }
  if (!executedProofPresent) {
    return {
      ...consumer,
      currentStatus: 'UNVERIFIED_STATIC_ONLY',
      proofVerified: false,
      proofReason: 'Static manifest only; executed runtime proof not supplied.',
    };
  }
  if (ref.kind === 'direct_id') {
    const ok = directPassSet.has(ref.id);
    return {
      ...consumer,
      currentStatus: ok ? 'PASS' : 'FAIL',
      proofVerified: ok,
      proofReason: ok
        ? `Executed direct assertion ${ref.id} passed across all required checkpoints.`
        : `Executed direct assertion ${ref.id} is missing or did not PASS in manifest.`,
    };
  }
  if (ref.kind === 'browser_scenario') {
    const st = checkpointMaps.browserStatus.get(ref.id) || 'UNVERIFIED';
    const ok = st === 'PASS';
    return {
      ...consumer,
      currentStatus: ok ? 'PASS' : st,
      proofVerified: ok,
      proofReason: `Browser scenario ${ref.id} status=${st}.`,
    };
  }
  if (ref.kind === 'browser_consumer_proof') {
    const scenarioStatus = checkpointMaps.browserStatus.get(ref.scenarioId) || 'UNVERIFIED';
    const missingOrFailed = (ref.requiredProofKeys || []).filter((key) => {
      const expectedScenario = ref.expectedScenarioByProofKey?.[key] || ref.scenarioId;
      const expectedScenarioStatus = checkpointMaps.browserStatus.get(expectedScenario) || 'UNVERIFIED';
      const proofObj = checkpointMaps.browserConsumerProofs.get(key);
      if (!proofObj || proofObj.status !== 'PASS') return true;
      if (expectedScenarioStatus !== 'PASS') return true;
      if (proofObj.scenarioId !== expectedScenario) return true;
      return false;
    });
    const ok = scenarioStatus === 'PASS' && missingOrFailed.length === 0;
    const status = ok
      ? 'PASS'
      : scenarioStatus === 'PASS'
        ? 'UNVERIFIED_GENERIC_CHECKPOINT_ONLY'
        : scenarioStatus;
    return {
      ...consumer,
      currentStatus: status,
      proofVerified: ok,
      proofReason: ok
        ? `Browser scenario ${ref.scenarioId} and per-consumer proofs [${ref.requiredProofKeys.join(', ')}] passed with exact scenario attribution.`
        : `Browser scenario ${ref.scenarioId} status=${scenarioStatus}; missing/failed/misattributed per-consumer proofs: [${missingOrFailed.join(', ')}].`,
    };
  }
  if (ref.kind === 'table_consumer_proof') {
    const mapForKind =
      ref.checkpointKind === 'browser'
        ? checkpointMaps.browserStatus
        : ref.checkpointKind === 'pdf'
          ? checkpointMaps.pdfStatus
          : checkpointMaps.viewportStatus;
    const cpStatus = mapForKind.get(ref.checkpointId) || 'UNVERIFIED';
    const reconciledSet = new Set(ref.reconciledTableKeys || []);
    const missingTables = (ref.requiredTableKeys || []).filter((key) => {
      const st = checkpointMaps.tableConsumerStatus.get(key) || 'UNVERIFIED';
      if (st === 'PASS') return false;
      if (reconciledSet.has(key) && st === 'SSR_RECONCILED') return false;
      return true;
    });
    const ok = cpStatus === 'PASS' && missingTables.length === 0;
    const status = ok
      ? 'PASS'
      : cpStatus === 'PASS'
        ? 'UNVERIFIED_GENERIC_CHECKPOINT_ONLY'
        : cpStatus;
    return {
      ...consumer,
      currentStatus: status,
      proofVerified: ok,
      proofReason: ok
        ? `Checkpoint ${ref.checkpointId} and per-table computed CSS proofs [${ref.requiredTableKeys.join(', ')}] passed.`
        : `Checkpoint ${ref.checkpointId} status=${cpStatus}; missing/failed per-table proofs: [${missingTables.join(', ')}].`,
    };
  }
  if (ref.kind === 'viewport_check') {
    const st = checkpointMaps.viewportStatus.get(ref.id) || 'UNVERIFIED';
    const ok = st === 'PASS';
    return {
      ...consumer,
      currentStatus: ok ? 'PASS' : st,
      proofVerified: ok,
      proofReason: `Viewport matrix check ${ref.id} status=${st}.`,
    };
  }
  if (ref.kind === 'pdf_check') {
    const st = checkpointMaps.pdfStatus.get(ref.id) || 'UNVERIFIED';
    const ok = st === 'PASS';
    return {
      ...consumer,
      currentStatus: ok ? 'PASS' : st,
      proofVerified: ok,
      proofReason: `PDF/print check ${ref.id} status=${st}.`,
    };
  }
  return {
    ...consumer,
    currentStatus: 'UNVERIFIED',
    proofVerified: false,
    proofReason: `Unknown proofRef kind '${String(ref?.kind)}'.`,
  };
}

/**
 * Pure, fixture-testable cycle progress evaluator.
 * Supports both static registration hygiene checking (never claims MET) and strict
 * executed-artifact verification (--require-executed).
 * @param {object} [options]
 * @param {any} [options.manifest]
 * @param {string} [options.rootDir]
 * @param {boolean} [options.requireExecuted]
 * @param {string | null} [options.checksumsPath]
 * @param {string | null} [options.browserReportPath]
 * @param {string | null} [options.viewportReportPath]
 * @param {string | null} [options.pdfReportPath]
 * @param {string | null} [options.expectedSourceDigest]
 * @param {string | null} [options.expectedSourceSha]
 * @param {readonly string[]} [options.frozenRIds]
 * @param {readonly string[]} [options.frozenBIds]
 * @param {readonly string[]} [options.frozenEarliest54Ids]
 * @param {readonly any[]} [options.consumerObligations]
 * @param {readonly any[]} [options.milestoneGroups]
 * @param {readonly { path: string; bytes: number; sha256: string }[] | null} [options.baselineSourceFiles]
 * @param {readonly { path: string; bytes: number; sha256: string }[] | null} [options.currentSourceFiles]
 * @param {boolean} [options.historicalBaselineArtifactVerified]
 * @param {boolean} [options.externalPublisherVerified]
 */
export function evaluateCycleProgress({
  manifest,
  rootDir = process.cwd(),
  requireExecuted = false,
  checksumsPath = null,
  browserReportPath = null,
  viewportReportPath = null,
  pdfReportPath = null,
  expectedSourceDigest = null,
  expectedSourceSha = null,
  frozenRIds = FROZEN_R_281_IDS,
  frozenBIds = FROZEN_B_280_IDS,
  frozenEarliest54Ids = FROZEN_EARLIEST_54_IDS,
  consumerObligations = FROZEN_C0_CONSUMER_OBLIGATIONS,
  milestoneGroups = MILESTONE_GROUP_DEFINITIONS,
  baselineSourceFiles = null,
  currentSourceFiles = null,
  historicalBaselineArtifactVerified = false,
  externalPublisherVerified = false,
} = {}) {
  const staticFailures = [];
  const executedFailures = [];
  const candidateEngineeringFailures = [];
  const historicalAndExternalBlockers = [];

  if (!manifest || typeof manifest !== 'object' || !Array.isArray(manifest.uiAcceptanceRecords)) {
    throw new Error('Manifest must contain uiAcceptanceRecords array.');
  }

  const rSet = new Set(frozenRIds);
  const bSet = new Set(frozenBIds);
  const earliest54Set = new Set(frozenEarliest54Ids);

  // Verify immutable baseline set integrity (B must be subset of R, no scope conflicts in B)
  for (const bId of bSet) {
    if (!rSet.has(bId)) {
      staticFailures.push(`Frozen baseline B contains ID '${bId}' outside immutable R_ACTUAL_233_281.`);
    }
    if (SCOPE_CONFLICT_ID_SET.has(bId)) {
      staticFailures.push(`Frozen baseline B illegally contains scope conflict '${bId}'.`);
    }
  }
  for (const e54Id of earliest54Set) {
    if (!rSet.has(e54Id)) {
      staticFailures.push(`EARLIEST_54 ID '${e54Id}' missing from R_ACTUAL_233_281.`);
    }
  }

  // Scan manifest uiAcceptanceRecords for duplicates, unknown universe size, mass-copied assertionKeys, and scope conflicts
  const seenManifestIds = new Set();
  const duplicateManifestIds = [];
  const registeredDirectIds = [];
  const executedDirectPassIds = [];
  const scopeConflictsInDirect = [];
  const semanticAttributionViolations = [];
  const assertionKeyFanout = new Map();

  if (manifest.uiAcceptanceRecords.length !== TOTAL_UI_ACCEPTANCE_UNIVERSE) {
    staticFailures.push(
      `Expected uiAcceptanceRecords length=${TOTAL_UI_ACCEPTANCE_UNIVERSE}, got ${manifest.uiAcceptanceRecords.length}.`
    );
  }

  for (const rec of manifest.uiAcceptanceRecords) {
    const id = rec?.acceptanceId;
    if (!id || typeof id !== 'string') {
      staticFailures.push('Encountered uiAcceptanceRecord without valid acceptanceId.');
      continue;
    }
    if (seenManifestIds.has(id)) {
      duplicateManifestIds.push(id);
      continue;
    }
    seenManifestIds.add(id);

    if (rec.evidenceResolutionMode === 'DIRECT_REQUIREMENT_ASSERTION') {
      registeredDirectIds.push(id);
      if (SCOPE_CONFLICT_ID_SET.has(id)) {
        scopeConflictsInDirect.push(id);
      }
      const firstSuite = rec.mappedTests?.testSuites?.[0];
      const testFile = firstSuite?.file || '';
      const assertionKey = firstSuite?.testNames?.[0] || '';
      if (!testFile || !assertionKey) {
        semanticAttributionViolations.push(`${id}: missing mappedTests.testSuites[0] file/assertionKey`);
      } else {
        if (!assertionKey.includes(id)) {
          semanticAttributionViolations.push(
            `${id}: assertionKey '${assertionKey}' does not explicitly reference ${id} (suspected mass-copied or unrelated attribution)`
          );
        }
        const qualified = `${testFile}::${assertionKey}`;
        const list = assertionKeyFanout.get(qualified) || [];
        list.push(id);
        assertionKeyFanout.set(qualified, list);
      }
      if (rec.directRequirementAssertionStatus === 'PASS') {
        executedDirectPassIds.push(id);
      }
    } else if (rec.directRequirementAssertionStatus === 'PASS') {
      executedFailures.push(`${id}: MAPPED_REGRESSION_SUITE record illegally claimed directRequirementAssertionStatus=PASS.`);
    }
  }

  if (duplicateManifestIds.length > 0) {
    staticFailures.push(`Duplicate acceptanceIds in manifest: ${duplicateManifestIds.join(', ')}`);
  }
  if (scopeConflictsInDirect.length > 0) {
    staticFailures.push(`Cross-system scope conflicts illegally present in direct assertions: ${scopeConflictsInDirect.join(', ')}`);
  }
  if (semanticAttributionViolations.length > 0) {
    staticFailures.push(
      `Semantic attribution violations (${semanticAttributionViolations.length}): ${semanticAttributionViolations.slice(0, 5).join('; ')}`
    );
  }
  for (const [qualified, ids] of assertionKeyFanout.entries()) {
    if (ids.length > MAX_IDS_PER_SHARED_ASSERTION_KEY) {
      staticFailures.push(
        `Mass-copied assertionKey detected (${ids.length} IDs > max ${MAX_IDS_PER_SHARED_ASSERTION_KEY}): ${qualified}`
      );
    }
  }

  const registeredDirectSet = new Set(registeredDirectIds);
  const executedDirectPassSet = new Set(executedDirectPassIds);

  // Check whether executed proof is genuinely present
  const runMeta = manifest.summary?.executedRunMetadata || null;
  const executedProofPresent = Boolean(
    runMeta &&
      typeof runMeta === 'object' &&
      executedDirectPassSet.size > 0 &&
      manifest.summary?.allRequiredCheckpointsPassed === true
  );

  // Source digest & SHA verification
  const computedDigest = expectedSourceDigest || computeSourceDigest(rootDir);
  const manifestDigest = manifest.summary?.sourceDigest || null;
  const digestMatches = Boolean(manifestDigest && manifestDigest === computedDigest);
  if (!digestMatches) {
    staticFailures.push(`Manifest sourceDigest mismatch (manifest=${manifestDigest}, expected=${computedDigest}).`);
  }
  if (expectedSourceSha && runMeta?.sourceSha !== expectedSourceSha) {
    executedFailures.push(`Manifest sourceSha mismatch (manifest=${runMeta?.sourceSha || 'null'}, expected=${expectedSourceSha}).`);
  }

  // Checksums verification (mandatory in requireExecuted mode, optional in static mode if passed)
  let checksumVerification = null;
  if (checksumsPath) {
    checksumVerification = verifyChecksumsFile(checksumsPath);
    if (!checksumVerification.ok) {
      executedFailures.push(...checksumVerification.failures);
      candidateEngineeringFailures.push(...checksumVerification.failures);
    }
  } else if (requireExecuted) {
    const msg = 'Executed cycle verification (--require-executed) requires --checksums=<evidence-SHA256SUMS>.';
    executedFailures.push(msg);
    candidateEngineeringFailures.push(msg);
  }

  if (requireExecuted && !executedProofPresent) {
    const msg =
      'Static or incomplete manifest cannot satisfy --require-executed (requires executedRunMetadata, allRequiredCheckpointsPassed=true, and executed direct PASS rows).';
    executedFailures.push(msg);
    candidateEngineeringFailures.push(msg);
  }

  // Source diff audit (mandatory in requireExecuted mode; rejects unchanged or docs/test-only deliveries)
  let sourceDiffSummary = null;
  let sourceDiffStatus = 'UNVERIFIED_STATIC_ONLY';
  if (Array.isArray(baselineSourceFiles)) {
    const actualFiles = Array.isArray(currentSourceFiles)
      ? currentSourceFiles
      : computeSourceDigestDetails(rootDir).files;
    const diff = diffSourceDigestInventories(baselineSourceFiles, actualFiles);
    const allTouched = [
      ...diff.missing,
      ...diff.extra,
      ...diff.changed.map((c) => c.path),
    ].sort();
    const byCategory = { implementation: [], test: [], docs: [], tooling: [] };
    for (const p of allTouched) {
      byCategory[classifyChangedPath(p)].push(p);
    }
    sourceDiffSummary = {
      identicalToBaseline: diff.identical,
      totalChangedPaths: allTouched.length,
      implementationChanges: byCategory.implementation,
      testChanges: byCategory.test,
      docsChanges: byCategory.docs,
      toolingChanges: byCategory.tooling,
    };
    if (diff.identical) {
      sourceDiffStatus = 'FAIL_IDENTICAL';
      const msg = 'Candidate source inventory is byte-identical to baseline (zero changes).';
      executedFailures.push(msg);
      candidateEngineeringFailures.push(msg);
    } else if (byCategory.implementation.length === 0) {
      sourceDiffStatus = 'FAIL_NO_IMPLEMENTATION_CHANGES';
      const msg = 'Candidate source diff contains zero production implementation changes (docs/test-only delivery rejected).';
      executedFailures.push(msg);
      candidateEngineeringFailures.push(msg);
    } else {
      sourceDiffStatus = 'VERIFIED_IMPLEMENTATION_DIFF';
    }
  } else if (requireExecuted) {
    sourceDiffStatus = 'UNVERIFIED_MISSING_BASELINE_INVENTORY';
    const msg = 'Baseline source inventory (--baseline-inventory=<json>) is required in --require-executed mode to prove real implementation diff against #233.';
    executedFailures.push(msg);
    historicalAndExternalBlockers.push(msg);
  }

  if (requireExecuted && !historicalBaselineArtifactVerified) {
    const msg = 'Historical Workflow #233 executed artifact (--historical-b-artifact=<json>) was not supplied and verified; cycle delta over B remains UNVERIFIED_MISSING_HISTORICAL_BASELINE.';
    executedFailures.push(msg);
    historicalAndExternalBlockers.push(msg);
  }

  // Active comparison set: in executed mode use E_final (executed PASS only); in static mode inspect registration separately
  const activeSet = executedProofPresent ? executedDirectPassSet : registeredDirectSet;
  const lostFromB = [...bSet].filter((id) => !activeSet.has(id)).sort();
  const droppedFromR = [...rSet].filter((id) => !activeSet.has(id)).sort();
  const netNewOverB = [...activeSet].filter((id) => !bSet.has(id)).sort();
  const netNewOutsideR = [...activeSet].filter((id) => !rSet.has(id)).sort();
  const netDeltaOverB = activeSet.size - bSet.size;

  const remainingUniverseOutsideE = TOTAL_UI_ACCEPTANCE_UNIVERSE - activeSet.size;
  const exhaustionVerified = remainingUniverseOutsideE <= 0 && UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS.length === 0;

  if (lostFromB.length > 0) {
    const msg = `Lost ${lostFromB.length} valid baseline B ID(s) (${lostFromB.slice(0, 8).join(', ')}).`;
    if (executedProofPresent) {
      executedFailures.push(msg);
      candidateEngineeringFailures.push(msg);
    } else staticFailures.push(msg);
  }
  if (!exhaustionVerified && netNewOverB.length < REQUIRED_NET_NEW_DIRECT_PASS_FLOOR) {
    const msg = `Net-new direct assertions over B (${netNewOverB.length}) below required floor ${REQUIRED_NET_NEW_DIRECT_PASS_FLOOR}.`;
    if (executedProofPresent) {
      executedFailures.push(msg);
      candidateEngineeringFailures.push(msg);
    } else staticFailures.push(msg);
  }
  if (!exhaustionVerified && netDeltaOverB < REQUIRED_NET_NEW_DIRECT_PASS_FLOOR) {
    const msg = `Net delta |E|-|B| (${netDeltaOverB}) below required floor ${REQUIRED_NET_NEW_DIRECT_PASS_FLOOR}.`;
    if (executedProofPresent) {
      executedFailures.push(msg);
      candidateEngineeringFailures.push(msg);
    } else staticFailures.push(msg);
  }

  // Consumer inventory C0 evaluation strictly from executed per-consumer proofs
  const checkpointMaps = resolveCheckpointStatusMaps(manifest, checksumsPath, computedDigest, {
    browserReportPath,
    viewportReportPath,
    pdfReportPath,
  });
  const evaluatedConsumers = consumerObligations.map((c) =>
    evaluateConsumerProof(c, executedDirectPassSet, checkpointMaps, executedProofPresent, externalPublisherVerified)
  );
  const baselinePassConsumers = evaluatedConsumers.filter((c) => c.baselineStatus === 'PASS');
  const baselineOpenConsumers = evaluatedConsumers.filter((c) => c.baselineStatus === 'OPEN');
  const regressedPassConsumers = executedProofPresent
    ? baselinePassConsumers.filter((c) => !c.proofVerified)
    : [];
  const closedOpenConsumers = executedProofPresent
    ? baselineOpenConsumers.filter((c) => c.proofVerified)
    : [];
  const requiredClosedOpenConsumers = Math.ceil(baselineOpenConsumers.length * REQUIRED_OPEN_CONSUMER_REDUCTION_RATIO);

  const localConsumersFailed = executedProofPresent
    ? evaluatedConsumers.filter(
        (c) => c.proofRef.kind !== 'external_publisher_blocker' && !c.proofVerified
      )
    : [];
  const perConsumerProofsPassed = Boolean(executedProofPresent && localConsumersFailed.length === 0);

  if (executedProofPresent) {
    if (regressedPassConsumers.length > 0) {
      const msg = `Baseline PASS consumer regression (${regressedPassConsumers.length}): ${regressedPassConsumers.map((c) => c.consumerKey).join(', ')}`;
      executedFailures.push(msg);
      candidateEngineeringFailures.push(msg);
    }
    if (localConsumersFailed.length > 0) {
      const msg = `Per-consumer executed proofs incomplete/failed (${localConsumersFailed.length}): ${localConsumersFailed.map((c) => `${c.consumerKey}:${c.currentStatus}`).join(', ')}`;
      executedFailures.push(msg);
      candidateEngineeringFailures.push(msg);
    }
    if (closedOpenConsumers.length < requiredClosedOpenConsumers) {
      const msg = `Closed baseline-open consumers (${closedOpenConsumers.length}/${baselineOpenConsumers.length}) below required floor ${requiredClosedOpenConsumers}.`;
      executedFailures.push(msg);
      candidateEngineeringFailures.push(msg);
    }
  }

  // Group closure evaluation strictly from linked consumer proofs + requiredDirectIds + external blockers
  const evaluatedGroups = milestoneGroups.map((group) => {
    const effectiveBlocker =
      group.id === 'M18' && externalPublisherVerified ? null : group.externalBlocker;
    const groupConsumers = evaluatedConsumers.filter((c) => c.milestoneGroup === group.id);
    const allConsumersPass = groupConsumers.length > 0 && groupConsumers.every((c) => c.proofVerified);
    const missingDirectIds = group.requiredDirectIds.filter((id) => !executedDirectPassSet.has(id));
    const allDirectIdsPass = missingDirectIds.length === 0;
    const isClosed = Boolean(
      executedProofPresent &&
        !effectiveBlocker &&
        allConsumersPass &&
        allDirectIdsPass
    );
    const currentStatus = !executedProofPresent
      ? (effectiveBlocker ? 'OPEN' : 'UNVERIFIED_STATIC_ONLY')
      : isClosed
        ? 'DEVELOPER_PASS'
        : 'OPEN';
    return {
      id: group.id,
      title: group.title,
      baselineStatus: group.baselineStatus,
      currentStatus,
      newlyClosed: group.baselineStatus === 'OPEN' && isClosed,
      consumerTotal: groupConsumers.length,
      consumerPassed: groupConsumers.filter((c) => c.proofVerified).length,
      requiredDirectIds: group.requiredDirectIds,
      missingDirectIds: executedProofPresent ? missingDirectIds : group.requiredDirectIds,
      externalBlocker: effectiveBlocker,
    };
  });

  const newlyClosedGroups = evaluatedGroups.filter((g) => g.newlyClosed);
  if (executedProofPresent && newlyClosedGroups.length < REQUIRED_NEWLY_CLOSED_GROUPS_FLOOR) {
    const msg = `Newly closed baseline-open milestone groups (${newlyClosedGroups.length}) below required floor ${REQUIRED_NEWLY_CLOSED_GROUPS_FLOOR}.`;
    executedFailures.push(msg);
    if (!externalPublisherVerified) {
      historicalAndExternalBlockers.push(msg);
    } else {
      candidateEngineeringFailures.push(msg);
    }
  }

  const staticRegistrationPassed = staticFailures.length === 0;
  const candidateEngineeringChecksPassed = Boolean(
    executedProofPresent &&
      staticFailures.length === 0 &&
      candidateEngineeringFailures.length === 0
  );
  const executedGatePassed = Boolean(
    executedProofPresent &&
      staticFailures.length === 0 &&
      executedFailures.length === 0
  );

  let cycleGateStatus = 'UNVERIFIED_STATIC_ONLY';
  if (requireExecuted) {
    if (executedGatePassed) {
      cycleGateStatus = runMeta?.ciRunId ? 'MET_CI_EXECUTED' : 'MET_LOCAL_EXECUTED';
    } else if (candidateEngineeringChecksPassed && !historicalBaselineArtifactVerified) {
      cycleGateStatus = 'UNVERIFIED_MISSING_HISTORICAL_BASELINE';
    } else if (candidateEngineeringChecksPassed && !Array.isArray(baselineSourceFiles)) {
      cycleGateStatus = 'UNVERIFIED_MISSING_BASELINE_INVENTORY';
    } else if (candidateEngineeringChecksPassed && !externalPublisherVerified) {
      cycleGateStatus = 'UNVERIFIED_EXTERNAL_PUBLISHER';
    } else {
      cycleGateStatus = 'NOT_MET';
    }
  } else if (executedProofPresent) {
    cycleGateStatus = executedGatePassed
      ? (runMeta?.ciRunId ? 'MET_CI_EXECUTED' : 'MET_LOCAL_EXECUTED')
      : candidateEngineeringChecksPassed && !historicalBaselineArtifactVerified
        ? 'UNVERIFIED_MISSING_HISTORICAL_BASELINE'
        : 'NOT_MET';
  } else if (!staticRegistrationPassed) {
    cycleGateStatus = 'STATIC_REGISTRATION_FAILED';
  }

  const historicalBVerificationStatus = historicalBaselineArtifactVerified
    ? 'VERIFIED_EXTERNAL_ARTIFACT'
    : 'UNVERIFIED_EXTERNAL_ARTIFACT';
  const historicalBVerificationNote = historicalBaselineArtifactVerified
    ? 'Original external historical baseline artifact (#233) supplied and verified against FROZEN_BASELINE_SOURCE_DIGEST and executed direct PASS rows.'
    : 'FROZEN_B_280_IDS (280 non-conflict IDs derived from immutable R=281 minus F-003-T02) is enforced as the static continuity floor; original external Workflow #233 executed artifact is not bundled in-repo and remains UNVERIFIED_EXTERNAL_ARTIFACT (blocking MET cycle status in --require-executed mode).';

  return {
    schemaVersion: '3.2.0',
    generatedAt: new Date().toISOString(),
    mode: requireExecuted ? 'EXECUTED_GATE' : 'STATIC_REGISTRATION_CHECK',
    cycleGateStatus,
    executedProofPresent,
    staticRegistrationPassed,
    candidateEngineeringChecksPassed,
    perConsumerProofsPassed,
    passed: requireExecuted ? executedGatePassed : staticRegistrationPassed,
    executedGatePassed,
    historicalBVerificationStatus,
    historicalBVerificationNote,
    sourceDiffStatus,
    externalPublisherStatus: externalPublisherVerified
      ? 'VERIFIED_EXTERNAL_PUBLISHER'
      : 'UNVERIFIED_EXTERNAL_PUBLISHER',
    sourceMetadata: {
      baselineSha: FROZEN_BASELINE_SHA,
      baselineSourceDigest: FROZEN_BASELINE_SOURCE_DIGEST,
      historicalBVerificationStatus,
      candidateSourceDigest: manifestDigest,
      expectedSourceDigest: computedDigest,
      digestMatches,
      candidateSourceSha: runMeta?.sourceSha || null,
      ciRunId: runMeta?.ciRunId || null,
    },
    setArithmetic: {
      universeU: TOTAL_UI_ACCEPTANCE_UNIVERSE,
      actualR233Count: rSet.size,
      earliest54Count: earliest54Set.size,
      validBaselineBCount: bSet.size,
      historicalBVerificationStatus,
      registeredDirectCount: registeredDirectSet.size,
      executedDirectPassCount: executedDirectPassSet.size,
      lostFromBCount: lostFromB.length,
      lostFromB,
      droppedFromRCount: droppedFromR.length,
      droppedFromR,
      netNewOverBCount: netNewOverB.length,
      netNewOutsideRCount: netNewOutsideR.length,
      netDeltaOverB,
      requiredNetNewFloor: REQUIRED_NET_NEW_DIRECT_PASS_FLOOR,
      remainingUniverseOutsideE,
      exhaustionVerified,
      repairedExistingRIds: REPAIRED_EXISTING_R_IDS,
      unresolvedCrossSystemScopeConflicts: UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS,
      intentionallyBroadRegressionIds: INTENTIONALLY_BROAD_REGRESSION_IDS,
    },
    baselineRDispositions: BASELINE_R_DISPOSITIONS,
    consumerInventory: {
      totalC0: evaluatedConsumers.length,
      baselinePassCount: baselinePassConsumers.length,
      baselineOpenO0Count: baselineOpenConsumers.length,
      requiredOpenClosures: requiredClosedOpenConsumers,
      closedOpenCount: closedOpenConsumers.length,
      regressedPassCount: regressedPassConsumers.length,
      obligations: evaluatedConsumers,
    },
    milestoneGroups: {
      requiredNewlyClosedFloor: REQUIRED_NEWLY_CLOSED_GROUPS_FLOOR,
      newlyClosedCount: newlyClosedGroups.length,
      newlyClosedIds: newlyClosedGroups.map((g) => g.id),
      groups: evaluatedGroups,
    },
    checksumVerification,
    sourceDiffSummary,
    independentReviewStatus: manifest.summary?.independentAcceptanceStatusLabel || '0/813 UNVERIFIED',
    staticFailures,
    candidateEngineeringFailures,
    historicalAndExternalBlockers,
    executedFailures,
  };
}

export function runCli(argv = process.argv.slice(2), rootDir = process.cwd()) {
  const args = parseCliArgs(argv);
  const defaultManifestPath = path.resolve(rootDir, 'docs/requirements/evidence-manifest.json');
  const targetManifestPath = args.manifestPath ? path.resolve(rootDir, args.manifestPath) : defaultManifestPath;
  if (!fs.existsSync(targetManifestPath)) {
    console.error(`Manifest file not found: ${targetManifestPath}`);
    process.exit(1);
  }
  const manifest = JSON.parse(fs.readFileSync(targetManifestPath, 'utf8'));
  let baselineSourceFiles = null;
  if (args.baselineInventoryPath) {
    const absInv = path.resolve(rootDir, args.baselineInventoryPath);
    baselineSourceFiles = JSON.parse(fs.readFileSync(absInv, 'utf8'));
  }

  let historicalBaselineArtifactVerified = false;
  if (args.historicalBaselineArtifactPath) {
    const absHist = path.resolve(rootDir, args.historicalBaselineArtifactPath);
    if (fs.existsSync(absHist) && fs.statSync(absHist).isFile()) {
      const parsedHist = JSON.parse(fs.readFileSync(absHist, 'utf8'));
      historicalBaselineArtifactVerified = validateHistoricalBaselineArtifact(parsedHist);
    }
  }

  const report = evaluateCycleProgress({
    manifest,
    rootDir,
    requireExecuted: args.requireExecuted,
    checksumsPath: args.checksumsPath ? path.resolve(rootDir, args.checksumsPath) : null,
    browserReportPath: args.browserReportPath ? path.resolve(rootDir, args.browserReportPath) : null,
    viewportReportPath: args.viewportReportPath ? path.resolve(rootDir, args.viewportReportPath) : null,
    pdfReportPath: args.pdfReportPath ? path.resolve(rootDir, args.pdfReportPath) : null,
    expectedSourceDigest: args.expectedSourceDigest,
    expectedSourceSha: args.expectedSourceSha,
    baselineSourceFiles,
    historicalBaselineArtifactVerified,
    externalPublisherVerified: args.externalPublisherVerified,
  });

  if (!args.noWrite) {
    const absOut = path.resolve(rootDir, args.outPath);
    fs.mkdirSync(path.dirname(absOut), { recursive: true });
    fs.writeFileSync(absOut, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  }

  const summaryLine = {
    mode: report.mode,
    cycleGateStatus: report.cycleGateStatus,
    historicalBVerificationStatus: report.historicalBVerificationStatus,
    sourceDiffStatus: report.sourceDiffStatus,
    externalPublisherStatus: report.externalPublisherStatus,
    executedProofPresent: report.executedProofPresent,
    staticRegistrationPassed: report.staticRegistrationPassed,
    candidateEngineeringChecksPassed: report.candidateEngineeringChecksPassed,
    perConsumerProofsPassed: report.perConsumerProofsPassed,
    executedGatePassed: report.executedGatePassed,
    B: report.setArithmetic.validBaselineBCount,
    registeredDirect: report.setArithmetic.registeredDirectCount,
    executedDirectPass: report.setArithmetic.executedDirectPassCount,
    lostFromB: report.setArithmetic.lostFromBCount,
    netNewOverB: report.setArithmetic.netNewOverBCount,
    newlyClosedGroups: report.milestoneGroups.newlyClosedIds,
    closedOpenConsumers: `${report.consumerInventory.closedOpenCount}/${report.consumerInventory.baselineOpenO0Count}`,
    staticFailures: report.staticFailures,
    candidateEngineeringFailures: report.candidateEngineeringFailures,
    historicalAndExternalBlockers: report.historicalAndExternalBlockers,
    executedFailures: report.executedFailures,
  };
  console.log(JSON.stringify(summaryLine, null, 2));

  if (!report.passed) {
    process.exit(1);
  }
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runCli();
}
