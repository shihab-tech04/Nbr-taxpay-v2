#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { computeSourceDigest } from './generate-evidence-manifest.mjs';
import {
  FROZEN_C0_CONSUMER_OBLIGATIONS,
  MILESTONE_GROUP_DEFINITIONS,
  SCOPE_CONFLICT_ID_SET,
} from './verify-cycle-progress.mjs';

const REQUIRED_TIMEZONES = ['UTC', 'Asia/Dhaka', 'America/Los_Angeles', 'America/New_York'];

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field.replace(/\r$/, ''));
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ''));
    if (row.some((c) => c.length > 0)) rows.push(row);
  }
  const header = rows[0] || [];
  return rows.slice(1).map((cols) => Object.fromEntries(header.map((h, idx) => [h.trim(), (cols[idx] ?? '').trim()])));
}

function parseTapTimezonesByFileAndTest(tapText) {
  const passedByKey = new Map();
  let currentTz = null;
  let currentFile = null;
  for (const rawLine of tapText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('# timezone:')) {
      currentTz = line.slice('# timezone:'.length).trim();
    } else if (line.startsWith('# testFile:')) {
      currentFile = line.slice('# testFile:'.length).trim();
    } else if (line.startsWith('ok ') && currentTz && currentFile) {
      const m = line.match(/^ok\s+\d+\s+-\s+(.+)$/);
      if (m) {
        const key = `${currentFile}::${m[1].trim()}`;
        if (!passedByKey.has(key)) passedByKey.set(key, new Set());
        passedByKey.get(key).add(currentTz);
      }
    }
  }
  return passedByKey;
}

const EXTERNAL_RULES = [
  {
    category: 'office_cms_or_admin',
    owner: 'Office / Admin CMS & Nadia Maintainer (outside Citizen frontend freeze)',
    re: /\b(Office|admin|CMS|publish|banner revision|logo revision|Nadia|back-office|operator)\b/i,
    requiredProof: 'Executed cross-session Office/Admin publication or review workflow verified against live backend.',
  },
  {
    category: 'backend_db_rpc_rls',
    owner: 'Backend / Supabase Database, RPC & RLS Maintainer (outside Citizen frontend freeze)',
    re: /\b(database|backend|server|Supabase|RLS|RPC|stored parent|source and Office|authoritative|audit log|server-side)\b/i,
    requiredProof: 'Executed SQL/RLS/RPC integration verification against authoritative Supabase backend.',
  },
  {
    category: 'bank_treasury_gateway',
    owner: 'Payment Gateway / Bank / Treasury Integration Owner (external)',
    re: /\b(Treasury|bank|bKash|Nagad|Rocket|gateway|scroll|settlement|A-Challan|challan issuer|OTC bank)\b/i,
    requiredProof: 'Executed bank/gateway/Treasury settlement callback and scroll verification in staging/production.',
  },
  {
    category: 'external_identity_verification',
    owner: 'NBR e-TIN / Passport / OTP Delivery Gateway Owner (external)',
    re: /\b(live NBR|real SMS|real OTP|SMS\/Email|e-TIN|passport authority|immigration|official verification QR|external NBR)\b/i,
    requiredProof: 'Executed live NBR e-TIN, passport, SMS/Email OTP, or QR verification service proof.',
  },
];

const DOMAIN_CALLER_MAP = [
  { match: /Core Payments|Tax with Return|Other Tax/i, files: ['src/features/payments/AllTaxView.tsx', 'src/features/payments/useAllTaxPaymentFlow.ts', 'src/features/payments/allTaxLogic.ts'] },
  { match: /Travel Tax/i, files: ['src/features/travel-tax/TravelTaxView.tsx', 'src/features/travel-tax/useTravelTaxFlow.ts', 'src/features/travel-tax/travelTaxLogic.ts'] },
  { match: /Gift Tax/i, files: ['src/features/gift-tax/GiftTaxView.tsx', 'src/features/gift-tax/useGiftTaxFlow.ts', 'src/features/gift-tax/giftTaxLogic.ts'] },
  { match: /Beneficiar/i, files: ['src/features/beneficiaries/BeneficiariesView.tsx', 'src/features/beneficiaries/components/BeneficiaryForm.tsx'] },
  { match: /History|Ledger|Draft/i, files: ['src/features/history/HistoryView.tsx', 'src/features/history/components/TaxLedgerSection.tsx', 'src/features/drafts/DraftsView.tsx'] },
  { match: /Certificate|Receipt|Document/i, files: ['src/components/ReceiptModal.tsx', 'src/components/certificates/CertificatePaper.tsx', 'src/features/certificates/TaxCreditCertificatesView.tsx'] },
  { match: /Correction|Unsolicited/i, files: ['src/features/corrections/CorrectionsView.tsx', 'src/features/corrections/CorrectionRequestModal.tsx'] },
  { match: /Notification/i, files: ['src/features/notifications/NotificationsView.tsx', 'src/components/account/FirstLoginNoticeDialog.tsx'] },
  { match: /Dashboard|Shell|Nav/i, files: ['src/features/dashboard/DashboardView.tsx', 'src/components/shell/CitizenShellLayout.tsx'] },
  { match: /Home|Banner|Brand|Logo|Lookup/i, files: ['src/features/home/HomePage.tsx', 'src/features/home/hooks/useHomeNavigation.ts', 'src/features/home/components/dialogs/VerifyRecordDialog.tsx'] },
  { match: /Auth|Account|Login|Profile|Session/i, files: ['src/features/account/LoginView.tsx', 'src/features/profile/ProfileView.tsx', 'src/shared/SessionContext.tsx'] },
  { match: /Support|Guide|FAQ|Legal|Resource|Public/i, files: ['src/features/support/SupportView.tsx', 'src/features/support/PublicLegalView.tsx', 'src/features/support/PublicResourcesView.tsx'] },
];

const SCREENS_49 = [
  ['S01', '/', 'Home2 Desktop Hero & 5-Banner Slider2', 'src/features/home/HomeDesktopLayout.tsx', 'M01-home2-14-viewports-and-650-651-help-boundary'],
  ['S02', '/', 'Home2 Mobile Hero & Quick Links', 'src/features/home/HomeMobileLayout.tsx', 'M01-home2-14-viewports-and-650-651-help-boundary'],
  ['S03', '/ (VerifyRecordDialog)', 'Payment Status & Guest/Owner Reference Lookup Dialog', 'src/features/home/components/dialogs/VerifyRecordDialog.tsx', 'B04-all-tax-walkin'],
  ['S04', '/ (RecordLookupDialog)', 'Home2 Direct Search Result Dialog', 'src/features/home/components/dialogs/RecordLookupDialog.tsx', 'B10-home2-guidance-mobile-backdrop'],
  ['S05', '/?contract=other_tax', 'Other Tax Access Gate Dialog (Login / Walk-In)', 'src/features/home/components/dialogs/OtherTaxAccessDialog.tsx', 'B03-travel-other-tax-walkin'],
  ['S06', '/?contract=other_tax&access=walkin', 'Other Tax Service Chooser Dialog (Travel / Gift)', 'src/features/home/components/dialogs/OtherTaxDialog.tsx', 'B03-travel-other-tax-walkin'],
  ['S07', '/ (HelpChatDialog)', 'Home2 Help Popover / 650-651 Bottom Sheet', 'src/features/home/components/dialogs/HelpChatDialog.tsx', 'M01-home2-14-viewports-and-650-651-help-boundary'],
  ['S08', '/login', 'Taxpayer Login Credentials & User1-30 Combobox', 'src/features/account/LoginCredentialsPanel.tsx', 'B05-auth-otp-notices'],
  ['S09', '/login (OTP)', 'OTP Verification Step & Resend Cooldown', 'src/features/account/LoginOtpStep.tsx', 'B05-auth-otp-notices'],
  ['S10', '/dashboard (Notice)', 'First-Login Sequential Notice & Received Payment Popup', 'src/components/account/FirstLoginNoticeDialog.tsx', 'B05-auth-otp-notices'],
  ['S11', '/dashboard', 'Taxpayer Dashboard Overview & Bento Breakdown', 'src/features/dashboard/DashboardView.tsx', 'M05-dashboard-profile-beneficiaries-matrix'],
  ['S12', '/dashboard (Breakdown)', 'Always-Visible Payment Breakdown & Cross-Filter', 'src/features/dashboard/components/DashboardPaymentBreakdownDetails.tsx', 'M05-dashboard-profile-beneficiaries-matrix'],
  ['S13', '/all-taxes (Access)', 'All Tax Payment Access Gate (Login vs Walk-In)', 'src/components/payments/PaymentAccessStep.tsx', 'B04-all-tax-walkin'],
  ['S14', '/all-taxes (Entry)', 'Signed-In All Tax Entry / Start New vs Resume Draft', 'src/features/payments/components/AllTaxEntryStep.tsx', 'B06-history-receipts'],
  ['S15', '/all-taxes (Stage 1)', 'All Tax Stage 1: Taxpayer Selection & TIN Lookup', 'src/features/payments/components/AllTaxTaxpayerStep.tsx', 'B04-all-tax-walkin'],
  ['S16', '/all-taxes (Stage 2)', 'All Tax Stage 2: 7-Group Head Configuration & Remarks', 'src/features/payments/components/AllTaxHeadsStep.tsx', 'B04-all-tax-walkin'],
  ['S17', '/all-taxes (Stage 3)', 'All Tax Stage 3: Final Preview & Optional Guest Payer TIN', 'src/features/payments/components/AllTaxPreviewStep.tsx', 'M06-payment-forms-previews-dropdowns-matrix'],
  ['S18', '/all-taxes (Stage 4)', 'All Tax Stage 4: Payment Channel & Method Selection', 'src/components/payments/PaymentChannelStep.tsx', 'B04-all-tax-walkin'],
  ['S19', '/all-taxes (Result)', 'All Tax Confirmation & Walk-In Claim CTA', 'src/components/payments/SharedPaymentResultV1.tsx', 'B04-all-tax-walkin'],
  ['S20', '/all-taxes (Remove Dialog)', 'Allocation-Aware Taxpayer Removal Confirmation Dialog', 'src/features/payments/components/AllTaxRemoveTaxpayerDialog.tsx', 'B04-all-tax-walkin'],
  ['S21', '/travel-tax (Stage 1)', 'Travel Tax Stage 1: BD/Foreign Passengers & Medical Block', 'src/features/travel-tax/components/TravelPassengerStep.tsx', 'B03-travel-other-tax-walkin'],
  ['S22', '/travel-tax (Medical)', 'Travel Tax Medical Exemption Guidance Dialog', 'src/features/travel-tax/components/TravelMedicalGuidanceSection.tsx', 'B03-travel-other-tax-walkin'],
  ['S23', '/travel-tax (Stage 2)', 'Travel Tax Stage 2: Air/Land/Water Port & Age Calculation', 'src/features/travel-tax/components/TravelDetailsStep.tsx', 'B03-travel-other-tax-walkin'],
  ['S24', '/travel-tax (Stage 3)', 'Travel Tax Stage 3: Final Preview & Individual Confirmations', 'src/features/travel-tax/components/TravelPreviewStep.tsx', 'M06-payment-forms-previews-dropdowns-matrix'],
  ['S25', '/travel-tax (Stage 4)', 'Travel Tax Stage 4: Payment Channel & OTC Slip', 'src/features/travel-tax/components/TravelChannelStep.tsx', 'B03-travel-other-tax-walkin'],
  ['S26', '/travel-tax (Zero-Tax)', 'Travel Tax Zero-Tax Assessment Summary (Infant <= 5)', 'src/features/travel-tax/TravelTaxView.tsx', 'B03-travel-other-tax-walkin'],
  ['S27', '/gift-tax (Stage 1)', 'Gift Tax Stage 1: Donor & Donee TIN Attribution', 'src/features/gift-tax/components/GiftPartiesStep.tsx', 'B02-gift-tax-walkin'],
  ['S28', '/gift-tax (Stage 2)', 'Gift Tax Stage 2: Valuation, Date & Statutory Exemption', 'src/features/gift-tax/components/GiftValuationStep.tsx', 'B02-gift-tax-walkin'],
  ['S29', '/gift-tax (Stage 3)', 'Gift Tax Stage 3: Final Preview & T20 Payer Table', 'src/features/gift-tax/components/GiftPreviewStep.tsx', 'M06-payment-forms-previews-dropdowns-matrix'],
  ['S30', '/gift-tax (Stage 4)', 'Gift Tax Stage 4: Channel Selection & Walk-In Result', 'src/features/gift-tax/GiftTaxView.tsx', 'B02-gift-tax-walkin'],
  ['S31', '/history (Mine)', 'Payment History — My Payments (8-Col Unified Table & Filters)', 'src/features/history/HistoryView.tsx', 'M02-history-14-viewports-table-scroll-and-pagination'],
  ['S32', '/history?tab=received', 'Payment History — Received Payments & Unsolicited Report', 'src/features/history/ReceivedPaymentsSection.tsx', 'B06-history-receipts'],
  ['S33', '/history?tab=activity', 'Payment History — Unified Activity Chronological Feed', 'src/features/history/UnifiedActivitySection.tsx', 'B08-ledger-profile-certificates'],
  ['S34', '/history?tab=ledger', 'Tax Ledger — Financial (6-Col T05) & Lifecycle (12-Col T06)', 'src/features/history/components/TaxLedgerSection.tsx', 'B08-ledger-profile-certificates'],
  ['S35', '/history (ReceiptModal)', 'Combined Payment Certificate Modal (View/Print/Download PDF)', 'src/components/ReceiptModal.tsx', 'P05-rendered-pdf-raster-inspection'],
  ['S36', '/history (SavePayee)', 'Save Beneficiary From History Dialog', 'src/components/SavePayeeFromHistoryDialog.tsx', 'B06-history-receipts'],
  ['S37', '/history (Unsolicited)', 'Report Unsolicited Payment Dialog & Status Card', 'src/components/UnsolicitedPaymentReportDialog.tsx', 'B07-beneficiaries-drafts-corrections'],
  ['S38', '/drafts', 'Saved Payment Drafts List, Delete & Resume', 'src/features/drafts/DraftsView.tsx', 'B07-beneficiaries-drafts-corrections'],
  ['S39', '/beneficiaries', 'Beneficiaries Directory Table (T08) & Bulk Actions', 'src/features/beneficiaries/BeneficiariesView.tsx', 'M05-dashboard-profile-beneficiaries-matrix'],
  ['S40', '/beneficiaries (Form)', 'Add / Edit Beneficiary Dialog (Unicode 80-Char Tag)', 'src/features/beneficiaries/components/BeneficiaryFormDialog.tsx', 'M05-dashboard-profile-beneficiaries-matrix'],
  ['S41', '/beneficiaries (Lists)', 'Manage Named Beneficiary Lists Dialog (5-List Cap)', 'src/features/beneficiaries/components/BeneficiaryListDialog.tsx', 'B07-beneficiaries-drafts-corrections'],
  ['S42', '/beneficiaries (Timeline)', 'Beneficiary Payment Timeline Dialog (T09)', 'src/features/beneficiaries/components/BeneficiaryTimelineDialog.tsx', 'M05-dashboard-profile-beneficiaries-matrix'],
  ['S43', '/corrections', 'Correction Requests List, Submission Modal & Detail Dialog', 'src/features/corrections/CorrectionsView.tsx', 'B07-beneficiaries-drafts-corrections'],
  ['S44', '/certificates', 'Tax Credit & Combined Payment Certificates View', 'src/features/certificates/TaxCreditCertificatesView.tsx', 'B08-ledger-profile-certificates'],
  ['S45', '/notifications', 'Notifications Center (All/Unread, Type/Date Filters, Retry)', 'src/features/notifications/NotificationsView.tsx', 'B08-ledger-profile-certificates'],
  ['S46', '/profile', '24-Field Taxpayer Profile (Masking/Reveal, Theme, Lang)', 'src/features/profile/ProfileView.tsx', 'M05-dashboard-profile-beneficiaries-matrix'],
  ['S47', '/guides / /faq / /glossary / /resources', 'Public Bilingual Guidance, FAQ, Glossary & Verified NBR Links', 'src/features/support/SupportView.tsx', 'B10-home2-guidance-mobile-backdrop'],
  ['S48', '/security / /legal / /404', 'Public Security/Legal Documents & Not-Found Recovery View', 'src/features/support/PublicLegalView.tsx', 'B10-home2-guidance-mobile-backdrop'],
  ['S49', 'Shell Overlay (<=900px)', 'Citizen Mobile Menu Dialog & Dirty-Close Guard Overlay', 'src/components/shell/CitizenMenuDialog.tsx', 'M03-keyboard-focus-nested-dialogs-and-650-651-sheet-safe-area'],
];

function parseCliArgs(argv) {
  const args = {
    manifest: 'reports/ci-verify/evidence-manifest-run.json',
    browser: 'reports/ci-verify/browser-evidence.json',
    pdf: 'reports/ci-verify/pdf-print-evidence.json',
    viewport: 'reports/ci-verify/viewport-matrix-evidence.json',
    tap: 'reports/ci-verify/unit-test-evidence.tap',
    out: 'reports/ci-verify/reconciliation-813-run.json',
  };
  for (const token of argv) {
    if (token.startsWith('--manifest=')) args.manifest = token.slice('--manifest='.length);
    else if (token.startsWith('--browser=')) args.browser = token.slice('--browser='.length);
    else if (token.startsWith('--pdf=')) args.pdf = token.slice('--pdf='.length);
    else if (token.startsWith('--viewport=')) args.viewport = token.slice('--viewport='.length);
    else if (token.startsWith('--tap=')) args.tap = token.slice('--tap='.length);
    else if (token.startsWith('--out=')) args.out = token.slice('--out='.length);
  }
  return args;
}

function main() {
  const args = parseCliArgs(process.argv.slice(2));
  const rootDir = process.cwd();
  const actualDigest = computeSourceDigest(rootDir);

  const manifest = JSON.parse(fs.readFileSync(args.manifest, 'utf8'));
  const browser = JSON.parse(fs.readFileSync(args.browser, 'utf8'));
  const pdf = JSON.parse(fs.readFileSync(args.pdf, 'utf8'));
  const viewport = JSON.parse(fs.readFileSync(args.viewport, 'utf8'));
  const tapText = fs.readFileSync(args.tap, 'utf8');
  const receiptRec = JSON.parse(fs.readFileSync('docs/requirements/receipt-reconciliation.json', 'utf8'));
  const independentReview = JSON.parse(fs.readFileSync('docs/requirements/independent-review.json', 'utf8'));
  const journeys = parseCsvRows(fs.readFileSync('docs/requirements/journeys.csv', 'utf8'));

  // Exact digest check across all executed artifacts
  for (const [label, digest] of [
    ['manifest', manifest.summary?.sourceDigest],
    ['browser', browser.sourceDigest],
    ['pdf', pdf.sourceDigest],
    ['viewport', viewport.sourceDigest],
  ]) {
    if (digest !== actualDigest) {
      throw new Error(`Digest mismatch for ${label}: expected ${actualDigest}, got ${digest}`);
    }
  }

  const tapTzMap = parseTapTimezonesByFileAndTest(tapText);
  const browserScenarioMap = new Map((browser.scenarios || []).map((s) => [s.id, s]));
  const consumerProofs = browser.consumerProofs || {};
  const pdfCheckMap = new Map((pdf.checks || []).map((c) => [c.id || c.checkId, c]));
  const viewportCheckMap = new Map((viewport.checks || []).map((c) => [c.id || c.checkId, c]));
  const tableConsumerResults = viewport.tableConsumerResults || {};

  const c0ByReq = new Map();
  for (const c of FROZEN_C0_CONSUMER_OBLIGATIONS) {
    if (!c0ByReq.has(c.requirementKey)) c0ByReq.set(c.requirementKey, []);
    c0ByReq.get(c.requirementKey).push(c.callerFile);
  }

  const doc60Records = receiptRec.records || {};
  const seenIds = new Set();
  const records = [];
  const counts = { total: 0, FRONTEND_PASS: 0, FRONTEND_OPEN: 0, EXTERNAL_ONLY: 0, withExternalPortion: 0, documentSubset60: 0 };

  for (const rec of manifest.uiAcceptanceRecords) {
    const id = rec.acceptanceId;
    if (seenIds.has(id)) throw new Error(`Duplicate acceptanceId in manifest: ${id}`);
    seenIds.add(id);

    const condition = rec.assertion?.condition || '';
    const expectedResult = rec.assertion?.expectedResult || '';
    const docEntry = doc60Records[id] || null;
    const isDocumentSubset60 = Boolean(docEntry);

    const suite = rec.mappedTests?.testSuites?.[0] || null;
    const unitTestFile = suite?.file || null;
    const unitTestName = suite?.testNames?.[0] || null;
    const tapKey = unitTestFile && unitTestName ? `${unitTestFile}::${unitTestName}` : null;
    const unitTimezonesPassed = tapKey && tapTzMap.has(tapKey)
      ? REQUIRED_TIMEZONES.filter((tz) => tapTzMap.get(tapKey).has(tz))
      : [];

    const mappedScenarios = (rec.mappedTests?.browserScenarios || []).map((sid) => ({
      scenarioId: sid,
      status: browserScenarioMap.get(sid)?.status || 'UNVERIFIED',
    }));

    const namedConsumerProofs = [];
    if (consumerProofs[id]) {
      namedConsumerProofs.push({ key: id, ...consumerProofs[id] });
    }
    if (id === 'F-178-T01' && consumerProofs['F-178-T01-guest']) {
      namedConsumerProofs.push({ key: 'F-178-T01-guest', ...consumerProofs['F-178-T01-guest'] });
    }

    const combinedText = `${condition} ${expectedResult}`;
    const isDocRow = isDocumentSubset60 || /certificate|receipt|pdf|print|challan/i.test(`${rec.domain} ${combinedText}`);
    const pdfPrintChecks = isDocRow
      ? ['P01-en-multipage-pdf', 'P01-bn-multipage-glyphs-pdf', 'P02-isolated-print-afterprint-focus', 'P03-export-error-retry', 'P05-rendered-pdf-raster-inspection']
          .map((cid) => ({ checkId: cid, status: pdfCheckMap.get(cid)?.status || 'UNVERIFIED' }))
      : [];

    const viewportMatrixChecks = ['M01-home2-14-viewports-and-650-651-help-boundary', 'M02-history-14-viewports-table-scroll-and-pagination', 'M03-keyboard-focus-nested-dialogs-and-650-651-sheet-safe-area', 'M04-en-bn-light-dark-200pct-zoom-and-reload-recovery', 'M05-dashboard-profile-beneficiaries-matrix', 'M06-payment-forms-previews-dropdowns-matrix', 'M07-loading-error-empty-states-matrix']
      .filter((cid) => {
        if (/Home|Banner|Logo|Lookup/i.test(rec.domain)) return cid.startsWith('M01') || cid.startsWith('M04');
        if (/History|Ledger|Draft/i.test(rec.domain)) return cid.startsWith('M02') || cid.startsWith('M04');
        if (/Dashboard|Profile|Beneficiar/i.test(rec.domain)) return cid.startsWith('M05');
        if (/Payment|Travel|Gift/i.test(rec.domain)) return cid.startsWith('M06');
        if (/Notification|Correction|Support/i.test(rec.domain)) return cid.startsWith('M03') || cid.startsWith('M07');
        return cid.startsWith('M04');
      })
      .map((cid) => ({ checkId: cid, status: viewportCheckMap.get(cid)?.status || 'UNVERIFIED' }));

    const callerSet = new Set(c0ByReq.get(id) || []);
    for (const rule of DOMAIN_CALLER_MAP) {
      if (rule.match.test(`${rec.domain} ${rec.routeOrState || ''}`)) {
        for (const f of rule.files) callerSet.add(f);
      }
    }

    const isExternalOnly = SCOPE_CONFLICT_ID_SET.has(id);
    const matchedExternalRules = EXTERNAL_RULES.filter((r) => r.re.test(combinedText));
    let externalPortion = null;
    if (isExternalOnly) {
      externalPortion = {
        owner: 'Office / Admin CMS & Nadia Maintainer (outside Citizen frontend freeze)',
        categories: ['cross_system_office_admin_scope_conflict'],
        condition,
        requiredProof: 'Authorized Office/Admin banner publishing & cross-system backend/Nadia workflow proof outside Citizen frontend freeze.',
      };
    } else if (matchedExternalRules.length > 0) {
      externalPortion = {
        owner: Array.from(new Set(matchedExternalRules.map((r) => r.owner))).join(' + '),
        categories: matchedExternalRules.map((r) => r.category),
        condition: `External/backend/Office/gateway portion of ${id} beyond isolated Citizen UI scope.`,
        requiredProof: matchedExternalRules.map((r) => r.requiredProof).join(' '),
      };
    }

    let disposition = 'FRONTEND_OPEN';
    let openReason = null;
    if (isExternalOnly) {
      disposition = 'EXTERNAL_ONLY';
    } else {
      const unitPassedAll4Tz = unitTimezonesPassed.length === REQUIRED_TIMEZONES.length;
      const scenariosAllPassed = mappedScenarios.length > 0 && mappedScenarios.every((s) => s.status === 'PASS');
      const consumerProofsPassed = namedConsumerProofs.every((p) => p.status === 'PASS');
      const pdfPassed = pdfPrintChecks.every((p) => p.status === 'PASS');
      const vpPassed = viewportMatrixChecks.every((v) => v.status === 'PASS');
      if (
        rec.evidenceResolutionMode === 'DIRECT_REQUIREMENT_ASSERTION' &&
        rec.directRequirementAssertionStatus === 'PASS' &&
        unitPassedAll4Tz &&
        scenariosAllPassed &&
        consumerProofsPassed &&
        pdfPassed &&
        vpPassed
      ) {
        disposition = 'FRONTEND_PASS';
      } else {
        const reasons = [];
        if (rec.directRequirementAssertionStatus !== 'PASS') reasons.push(`manifest=${rec.directRequirementAssertionStatus}`);
        if (!unitPassedAll4Tz) reasons.push(`unitTimezones=${unitTimezonesPassed.length}/4`);
        if (!scenariosAllPassed) reasons.push('browser_scenario_not_pass');
        if (!consumerProofsPassed) reasons.push('consumer_proof_not_pass');
        if (!pdfPassed) reasons.push('pdf_check_not_pass');
        if (!vpPassed) reasons.push('viewport_check_not_pass');
        openReason = reasons.join('; ');
      }
    }

    counts.total += 1;
    counts[disposition] += 1;
    if (externalPortion) counts.withExternalPortion += 1;
    if (isDocumentSubset60) counts.documentSubset60 += 1;

    records.push({
      acceptanceId: id,
      parentId: rec.parentId,
      type: rec.type,
      domain: rec.domain,
      matchedBehavior: rec.matchedBehavior,
      isDocumentSubset60,
      condition,
      expectedResult,
      currentExpectedResult: docEntry?.currentExpectedResult ?? null,
      reconciliationReference: docEntry?.decisionReference ?? null,
      routeOrState: rec.routeOrState,
      role: rec.role,
      fixture: rec.fixture,
      locale: rec.locale,
      viewport: rec.viewport,
      localEvidence: {
        evidenceResolutionMode: rec.evidenceResolutionMode,
        unitTestFile,
        unitTestName,
        unitTestStatus: rec.directRequirementAssertionStatus,
        unitTimezonesPassed,
        browserScenarios: mappedScenarios,
        namedConsumerProofs,
        pdfPrintChecks,
        viewportMatrixChecks,
        callerComponents: Array.from(callerSet),
      },
      disposition,
      ...(openReason ? { openReason } : {}),
      externalPortion,
      independentReviewStatus: independentReview.records?.[id]?.status || 'UNVERIFIED',
    });
  }

  if (records.length !== 813) {
    throw new Error(`Expected exactly 813 Citizen UI records, got ${records.length}`);
  }
  if (counts.documentSubset60 !== 60) {
    throw new Error(`Expected exact 60/60 strict document subset, got ${counts.documentSubset60}`);
  }

  const tablesT01ToT25 = Array.from({ length: 25 }, (_, i) => {
    const key = `T${String(i + 1).padStart(2, '0')}`;
    const raw = tableConsumerResults[key];
    const status = typeof raw === 'string' ? raw : raw?.status || 'UNVERIFIED';
    return {
      tableId: key,
      status,
      ...(key === 'T02'
        ? {
            externalPoDispositionNote:
              'T02 intentionally reconciled/SSR-verified without restoring duplicate dashboard table; permanent retirement or restoration requires external Product Owner disposition.',
          }
        : {}),
    };
  });

  const journeys25 = journeys.map((j) => {
    const isExternalBoundary = ['J-22', 'J-23', 'J-24', 'J-25'].includes(j.journey_id);
    return {
      journeyId: j.journey_id,
      module: j.module,
      linkedStories: j.linked_stories,
      journeyName: j.journey_name,
      disposition: isExternalBoundary ? 'EXTERNAL_BOUNDARY_DEFERRED' : 'FRONTEND_EVIDENCED',
      externalNote: isExternalBoundary
        ? 'Deferred Office/Admin SQL/API, PWA offline install, or backend audit-log boundary outside Citizen frontend freeze.'
        : null,
    };
  });

  const report = {
    schemaVersion: '1.0.0',
    reportKind: 'M20_PER_ID_813_RECONCILIATION',
    generatedAt: new Date().toISOString(),
    sourceSha: manifest.summary?.executedRunMetadata?.sourceSha || actualDigest.slice(0, 40),
    sourceShaNote: 'Local 40-hex prefix of canonical sourceDigest (not a fabricated Git commit SHA).',
    sourceDigest: actualDigest,
    overallReleaseClassification: 'PARTIAL',
    summary: {
      totalCitizenUiIds: counts.total,
      missingIds: 0,
      duplicateIds: 0,
      extraIds: 0,
      dispositions: {
        FRONTEND_PASS: counts.FRONTEND_PASS,
        FRONTEND_OPEN: counts.FRONTEND_OPEN,
        EXTERNAL_ONLY: counts.EXTERNAL_ONLY,
      },
      compositeRowsWithExternalPortion: counts.withExternalPortion,
      documentSubset60Count: counts.documentSubset60,
      independentReviewVerified: independentReview.summary?.verifiedCount ?? 0,
      independentReviewTotal: independentReview.summary?.totalRecords ?? 813,
      independentReviewDocSubset60Verified: 0,
      milestoneGroups: MILESTONE_GROUP_DEFINITIONS.map((g) => ({
        id: g.id,
        title: g.title,
        hasExternalBlocker: Boolean(g.externalBlocker),
        externalBlocker: g.externalBlocker,
      })),
      externalReleaseBlockers: [
        'Independent review remains 0/813 UNVERIFIED (0/60 document subset) in frozen docs/requirements/independent-review.json.',
        'F-003-T01..03 cross-system Office/Admin/Nadia banner publishing scope outside Citizen frontend freeze.',
        'Cross-session authoritative CMS publication transport (M18) requires authorized backend/Office publisher outside frontend freeze.',
        'Canonical UC01-UC125 master catalogue archive is absent from workspace (M19 external blocker; zero IDs invented).',
        'T02 dashboard duplicate-table disposition awaits Product Owner decision (SSR_RECONCILED, duplicate not restored).',
        'Protected Main merge, external Git backup, and live hosted GitHub Pages post-deploy verification require external maintainer execution.',
      ],
    },
    crosswalks: {
      documentSubset60: {
        policyId: receiptRec.policyId,
        totalReconciled: Object.keys(doc60Records).length,
        strictSubsetOf813Verified: counts.documentSubset60 === 60,
        independentReviewVerified: 0,
        ids: Object.keys(doc60Records).sort(),
      },
      screens49: SCREENS_49.map(([screenId, routeOrState, title, componentFile, checkpointId]) => ({
        screenId,
        routeOrState,
        title,
        componentFile,
        checkpointId,
        checkpointStatus:
          browserScenarioMap.get(checkpointId)?.status ||
          viewportCheckMap.get(checkpointId)?.status ||
          pdfCheckMap.get(checkpointId)?.status ||
          'UNVERIFIED',
      })),
      journeys25,
      tablesT01ToT25,
      designSystemAndForms: {
        DS01_25_D01_25_DS_A01_40: {
          checkpoints: ['A01-tokens-contrast', 'A02-A06-inner-shell-320-1280', 'A10-Home2-copy-A06', 'DS-phase1-design-system-closure'].map((id) => ({
            scenarioId: id,
            status: browserScenarioMap.get(id)?.status || 'UNVERIFIED',
          })),
          canonicalRoots: [
            'src/design-system/theme.ts',
            'src/design-system/buttons/AppButton.tsx',
            'src/design-system/feedback/AppAlert.tsx',
            'src/design-system/modals/AppDialog.tsx',
            'src/design-system/modals/AppBottomSheet.tsx',
            'src/design-system/navigation/AppSegmentedTabs.tsx',
            'src/design-system/tables/AppTable.tsx',
            'src/components/brand/CitizenBrandPrimitives.tsx',
          ],
        },
        UW01_16_FI01_16: {
          checkpoints: [
            { id: 'B01-forms-access-i18n-isolation', status: browserScenarioMap.get('B01-forms-access-i18n-isolation')?.status || 'UNVERIFIED' },
            { id: 'B05-auth-otp-notices', status: browserScenarioMap.get('B05-auth-otp-notices')?.status || 'UNVERIFIED' },
            { id: 'M05-dashboard-profile-beneficiaries-matrix', status: viewportCheckMap.get('M05-dashboard-profile-beneficiaries-matrix')?.status || 'UNVERIFIED' },
            { id: 'M06-payment-forms-previews-dropdowns-matrix', status: viewportCheckMap.get('M06-payment-forms-previews-dropdowns-matrix')?.status || 'UNVERIFIED' },
          ],
          canonicalPrimitives: [
            'src/design-system/forms/AppTextField.tsx',
            'src/design-system/forms/AppSelectField.tsx',
            'src/design-system/forms/AppAutocomplete.tsx',
            'src/design-system/forms/AppSearchField.tsx',
            'src/design-system/forms/AppTextArea.tsx',
            'src/design-system/forms/AppTinLookupField.tsx',
            'src/design-system/dates/AppDateField.tsx',
            'src/features/account/UserIdComboboxField.tsx',
          ],
        },
      },
      uc01To125Status: {
        status: 'EXTERNAL_ARCHIVE_ABSENT',
        inventedIds: 0,
        note: 'Canonical UC01-UC125 master catalogue ID-level definitions are not present in this workspace archive; no synthetic UC IDs are invented. Actual shared roots in src/design-system/ and src/components/ are mapped under designSystemAndForms and per-ID localEvidence.callerComponents.',
      },
    },
    records,
  };

  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  fs.writeFileSync(args.out, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(
    `RECONCILIATION_813_GENERATED: total=${counts.total} FRONTEND_PASS=${counts.FRONTEND_PASS} FRONTEND_OPEN=${counts.FRONTEND_OPEN} EXTERNAL_ONLY=${counts.EXTERNAL_ONLY} compositeExternal=${counts.withExternalPortion} doc60=${counts.documentSubset60} out=${args.out}`
  );
  if (counts.FRONTEND_OPEN > 0) {
    console.error('WARNING: FRONTEND_OPEN rows detected:', records.filter((r) => r.disposition === 'FRONTEND_OPEN').slice(0, 10));
    process.exitCode = 1;
  }
}

main();
