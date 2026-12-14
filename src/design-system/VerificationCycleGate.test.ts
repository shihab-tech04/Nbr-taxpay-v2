import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  EXPLICIT_DIRECT_REQUIREMENT_ENTRIES,
  EXPLICIT_DIRECT_REQUIREMENT_REGISTRY,
  FROZEN_B_280_IDS,
  FROZEN_BASELINE_SHA,
  FROZEN_BASELINE_SOURCE_DIGEST,
  FROZEN_EARLIEST_54_IDS,
  FROZEN_R_281_IDS,
  UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS,
} from '../../scripts/requirement-assertion-registry.mjs';
import {
  FROZEN_C0_CONSUMER_OBLIGATIONS,
  MILESTONE_GROUP_DEFINITIONS,
  evaluateCycleProgress,
  validateHistoricalBaselineArtifact,
  verifyChecksumsFile,
} from '../../scripts/verify-cycle-progress.mjs';
import {
  EXPECTED_CONSUMER_PROOF_SCENARIO_BY_KEY,
  REQUIRED_CONSUMER_PROOFS_BY_ID,
  REQUIRED_PDF_OBSERVED_CLAUSES,
  REQUIRED_SCENARIO_OBSERVED_ASSERTIONS,
  REQUIRED_TIMEZONES,
  buildReconciliation813Report,
  classifyClauseCondition,
} from '../../scripts/generate-reconciliation-813.mjs';

const SYNTHETIC_DIGEST = 'a'.repeat(64);
const SYNTHETIC_SHA = '1'.repeat(40);

const BROWSER_CONSUMER_PROOF_SCENARIO_BY_KEY: Record<string, string> = {
  ...EXPECTED_CONSUMER_PROOF_SCENARIO_BY_KEY,
  'M16-all-tax-modal': 'B04-all-tax-walkin',
  'M16-travel-tax-modal': 'B03-travel-other-tax-walkin',
  'M16-gift-tax-modal': 'B02-gift-tax-walkin',
  'T20': 'B02-gift-tax-walkin',
};

const ALL_TABLE_CONSUMER_PROOF_KEYS = [
  'T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12',
  'T13', 'T14', 'T15', 'T16', 'T17', 'T18', 'T19', 'T20', 'T21', 'T22', 'T23', 'T24', 'T25',
];

function buildSyntheticExecutedManifest(overrides?: {
  directIds?: string[];
  directPassOverride?: Map<string, string>;
  assertionKeyOverride?: Map<string, string>;
  browserFailIds?: string[];
  viewportFailIds?: string[];
  pdfFailIds?: string[];
  omitPerConsumerProofs?: boolean;
  browserProofOverride?: Record<string, { status: string; scenarioId?: string } | null>;
  omitTableKeys?: string[];
  sourceDigest?: string;
  sourceSha?: string;
  allRequiredCheckpointsPassed?: boolean;
  includeRunMeta?: boolean;
  extraDuplicateId?: string;
}) {
  const directSet = new Set(
    overrides?.directIds ?? EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.map((e) => e.acceptanceId)
  );
  const directEntryById = new Map(
    EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.map((e) => [e.acceptanceId, e])
  );

  // Build exactly 813 unique UI records (using real registry IDs + synthetic remaining UI IDs)
  const records: Array<Record<string, unknown>> = [];
  const usedIds = new Set<string>();

  for (const id of directSet) {
    usedIds.add(id);
    const reg = directEntryById.get(id);
    const assertionKey = overrides?.assertionKeyOverride?.get(id) ?? reg?.assertionKey ?? `${id}: Synthetic direct test`;
    const testFile = reg?.testFile ?? 'src/features/payments/payments.test.tsx';
    records.push({
      acceptanceId: id,
      evidenceResolutionMode: 'DIRECT_REQUIREMENT_ASSERTION',
      directRequirementAssertionStatus: overrides?.directPassOverride?.get(id) ?? 'PASS',
      mappedTests: {
        testSuites: [{ file: testFile, testNames: [assertionKey] }],
        browserScenarios: reg?.browserScenarios ?? ['B04-all-tax-walkin'],
      },
    });
  }

  let padIdx = 1;
  while (records.length < 813) {
    const padId = `SYN-PAD-${String(padIdx).padStart(3, '0')}`;
    padIdx += 1;
    if (usedIds.has(padId)) continue;
    usedIds.add(padId);
    records.push({
      acceptanceId: padId,
      evidenceResolutionMode: 'MAPPED_REGRESSION_SUITE',
      directRequirementAssertionStatus: 'UNVERIFIED',
      mappedTests: {
        testSuites: [{ file: 'src/features/home/home.test.tsx', testNames: ['mapped regression'] }],
        browserScenarios: ['A10-Home2-copy-A06'],
      },
    });
  }

  if (overrides?.extraDuplicateId) {
    records[records.length - 1] = {
      ...records[0],
      acceptanceId: overrides.extraDuplicateId,
    };
  }

  const browserFail = new Set(overrides?.browserFailIds ?? []);
  const viewportFail = new Set(overrides?.viewportFailIds ?? []);
  const pdfFail = new Set(overrides?.pdfFailIds ?? []);

  const browserIds = [
    'A01-tokens-contrast', 'A02-A06-inner-shell-320-1280', 'A10-Home2-copy-A06',
    'B01-forms-access-i18n-isolation', 'B02-gift-tax-walkin', 'B03-travel-other-tax-walkin',
    'B04-all-tax-walkin', 'B05-auth-otp-notices', 'B06-history-receipts',
    'B07-beneficiaries-drafts-corrections', 'B08-ledger-profile-certificates',
    'B09-account-isolation-notice-deferral', 'B10-home2-guidance-mobile-backdrop',
    'B11-a03-other-tax-otp-v1-delta', 'DS-phase1-tokens-tables-forms',
  ];
  const viewportIds = [
    'M01-home2-14-viewports-and-650-651-help-boundary',
    'M02-history-14-viewports-table-scroll-and-pagination',
    'M03-keyboard-focus-nested-dialogs-and-650-651-sheet-safe-area',
    'M04-en-bn-light-dark-200pct-zoom-and-reload-recovery',
    'M05-dashboard-profile-beneficiaries-matrix',
    'M06-payment-forms-previews-dropdowns-matrix',
    'M07-loading-error-empty-states-matrix',
  ];
  const pdfIds = [
    'P04-notification-restrictions', 'P01-en-multipage-pdf', 'P02-isolated-print-afterprint-focus',
    'P03-export-error-retry', 'P01-bn-multipage-glyphs-pdf', 'P05-rendered-pdf-raster-inspection',
  ];

  const defaultBrowserProofs: Record<string, { status: string; scenarioId?: string }> = Object.fromEntries(
    Object.entries(BROWSER_CONSUMER_PROOF_SCENARIO_BY_KEY).map(([k, scenarioId]) => [
      k,
      { status: 'PASS', scenarioId },
    ])
  );
  if (overrides?.browserProofOverride) {
    for (const [k, val] of Object.entries(overrides.browserProofOverride)) {
      if (val === null) delete defaultBrowserProofs[k];
      else defaultBrowserProofs[k] = val;
    }
  }
  const omitTables = new Set(overrides?.omitTableKeys ?? []);
  const defaultTableProofs = Object.fromEntries(
    ALL_TABLE_CONSUMER_PROOF_KEYS.filter((k) => !omitTables.has(k)).map((k) => [
      k,
      { status: k === 'T02' ? 'SSR_RECONCILED' : 'PASS' },
    ])
  );

  return {
    schemaVersion: '2.2.0',
    summary: {
      sourceDigest: overrides?.sourceDigest ?? SYNTHETIC_DIGEST,
      allRequiredCheckpointsPassed: overrides?.allRequiredCheckpointsPassed ?? true,
      independentAcceptanceStatusLabel: '0/813 UNVERIFIED',
      executedRunMetadata: overrides?.includeRunMeta === false
        ? null
        : { sourceSha: overrides?.sourceSha ?? SYNTHETIC_SHA, ciRunId: 'local-synthetic-run' },
    },
    executedCheckpoints: {
      browserScenarios: browserIds.map((id) => ({ scenarioId: id, status: browserFail.has(id) ? 'FAIL' : 'PASS' })),
      browserConsumerProofs: overrides?.omitPerConsumerProofs ? {} : defaultBrowserProofs,
      viewportMatrixChecks: viewportIds.map((id) => ({ checkId: id, status: viewportFail.has(id) ? 'FAIL' : 'PASS' })),
      tableConsumerResults: overrides?.omitPerConsumerProofs ? {} : defaultTableProofs,
      pdfPrintChecks: pdfIds.map((id) => ({ checkId: id, status: pdfFail.has(id) ? 'FAIL' : 'PASS' })),
    },
    uiAcceptanceRecords: records,
  };
}

function createTempChecksumsDir(files: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sohojkor-cycle-sum-'));
  const lines: string[] = [];
  for (const [name, content] of Object.entries(files)) {
    const abs = path.join(dir, name);
    fs.writeFileSync(abs, content, 'utf8');
    const hash = crypto.createHash('sha256').update(content).digest('hex');
    lines.push(`${hash}  ${name}`);
  }
  const checksumsPath = path.join(dir, 'evidence-SHA256SUMS');
  fs.writeFileSync(checksumsPath, `${lines.join('\n')}\n`, 'utf8');
  return { dir, checksumsPath };
}

test('Rev6 §1A/7A: Real immutable baseline R=281, EARLIEST_54=54, B=280, and zero mass-copied F-001-T01 attribution in registry', () => {
  assert.equal(FROZEN_R_281_IDS.length, 281);
  assert.equal(FROZEN_EARLIEST_54_IDS.length, 54);
  assert.equal(FROZEN_B_280_IDS.length, 280);
  assert.equal(FROZEN_R_281_IDS.includes('F-003-T02'), true);
  assert.equal(FROZEN_B_280_IDS.includes('F-003-T02'), false);

  // Every valid B ID must be registered and EVERY entry must reference its own acceptanceId in assertionKey
  for (const id of FROZEN_B_280_IDS) {
    assert.equal(EXPLICIT_DIRECT_REQUIREMENT_REGISTRY.has(id), true, `Missing baseline B ID ${id} in registry`);
  }
  for (const entry of EXPLICIT_DIRECT_REQUIREMENT_ENTRIES) {
    assert.equal(
      entry.assertionKey.includes(entry.acceptanceId),
      true,
      `Mass-copied or unrelated assertionKey detected for ${entry.acceptanceId}: ${entry.assertionKey}`
    );
  }
  for (const conflict of UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS) {
    assert.equal(EXPLICIT_DIRECT_REQUIREMENT_REGISTRY.has(conflict.acceptanceId), false);
  }
  const f001KeyUsage = EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.filter((e) =>
    e.assertionKey.startsWith('F-001-T01:')
  );
  assert.equal(f001KeyUsage.length, 1, 'Only F-001-T01 may map to the F-001-T01 homepage test');
});

test('Rev6 §7A: Static mode reports UNVERIFIED_STATIC_ONLY and never claims MET; --require-executed rejects static manifest', () => {
  const staticManifest = buildSyntheticExecutedManifest({
    includeRunMeta: false,
    allRequiredCheckpointsPassed: false,
    directPassOverride: new Map(EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.map((e) => [e.acceptanceId, 'UNVERIFIED'])),
  });
  const staticReport = evaluateCycleProgress({
    manifest: staticManifest,
    expectedSourceDigest: SYNTHETIC_DIGEST,
    requireExecuted: false,
  });
  assert.equal(staticReport.cycleGateStatus, 'UNVERIFIED_STATIC_ONLY');
  assert.equal(staticReport.historicalBVerificationStatus, 'UNVERIFIED_EXTERNAL_ARTIFACT');
  assert.equal(staticReport.setArithmetic.historicalBVerificationStatus, 'UNVERIFIED_EXTERNAL_ARTIFACT');
  assert.equal(staticReport.executedProofPresent, false);
  assert.equal(staticReport.executedGatePassed, false);
  assert.equal(staticReport.staticRegistrationPassed, true);

  const rejectedExec = evaluateCycleProgress({
    manifest: staticManifest,
    expectedSourceDigest: SYNTHETIC_DIGEST,
    requireExecuted: true,
  });
  assert.equal(rejectedExec.cycleGateStatus, 'NOT_MET');
  assert.equal(rejectedExec.passed, false);
});

test('Rev9/Rev10 §F: Positive synthetic executed fixture satisfies all gates when historical #233 artifact, baseline diff, per-consumer proofs, and external publisher are verified', () => {
  const { dir, checksumsPath } = createTempChecksumsDir({
    'unit-test-evidence.tap': 'TAP version 13\nok 1 - pass\n1..1\n',
    'evidence-manifest-run.json': '{"ok":true}\n',
  });
  try {
    const manifest = buildSyntheticExecutedManifest();
    const validHistoricalArtifact = buildSyntheticExecutedManifest({
      directIds: [...FROZEN_B_280_IDS],
      sourceDigest: FROZEN_BASELINE_SOURCE_DIGEST,
      sourceSha: FROZEN_BASELINE_SHA,
    });
    assert.equal(validateHistoricalBaselineArtifact(validHistoricalArtifact), true);

    const invalidHistoricalWrongSha = buildSyntheticExecutedManifest({
      directIds: [...FROZEN_B_280_IDS],
      sourceDigest: FROZEN_BASELINE_SOURCE_DIGEST,
      sourceSha: '9'.repeat(40),
    });
    assert.equal(validateHistoricalBaselineArtifact(invalidHistoricalWrongSha), false, 'Wrong historical #233 sourceSha must be rejected');

    const invalidHistoricalMissingB = buildSyntheticExecutedManifest({
      directIds: FROZEN_B_280_IDS.slice(1),
      sourceDigest: FROZEN_BASELINE_SOURCE_DIGEST,
      sourceSha: FROZEN_BASELINE_SHA,
    });
    assert.equal(validateHistoricalBaselineArtifact(invalidHistoricalMissingB), false);

    const rejectedHistoricalReport = evaluateCycleProgress({
      manifest,
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      baselineSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 100, sha256: '1'.repeat(64) }],
      currentSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 150, sha256: '2'.repeat(64) }],
      historicalBaselineArtifactVerified: validateHistoricalBaselineArtifact(invalidHistoricalWrongSha),
      externalPublisherVerified: true,
    });
    assert.equal(rejectedHistoricalReport.passed, false);
    assert.equal(rejectedHistoricalReport.cycleGateStatus, 'UNVERIFIED_MISSING_HISTORICAL_BASELINE');

    // Rev10 negative checks: missing T02 or T20 fails M17; misattributed F-178-T01 scenarioId fails M16
    const missingT20Report = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest({ omitTableKeys: ['T20'] }),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      baselineSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 100, sha256: '1'.repeat(64) }],
      currentSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 150, sha256: '2'.repeat(64) }],
      historicalBaselineArtifactVerified: true,
      externalPublisherVerified: true,
    });
    assert.equal(missingT20Report.passed, false);
    assert.equal(missingT20Report.milestoneGroups.newlyClosedIds.includes('M17'), false, 'Missing T20 must keep M17 open');

    const missingT02Report = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest({ omitTableKeys: ['T02'] }),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      baselineSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 100, sha256: '1'.repeat(64) }],
      currentSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 150, sha256: '2'.repeat(64) }],
      historicalBaselineArtifactVerified: true,
      externalPublisherVerified: true,
    });
    assert.equal(missingT02Report.passed, false);
    assert.equal(missingT02Report.milestoneGroups.newlyClosedIds.includes('M17'), false, 'Missing T02 must keep M17 open');

    const misattributedScenarioReport = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest({
        browserProofOverride: { 'F-178-T01': { status: 'PASS', scenarioId: 'B04-all-tax-walkin' } },
      }),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      baselineSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 100, sha256: '1'.repeat(64) }],
      currentSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 150, sha256: '2'.repeat(64) }],
      historicalBaselineArtifactVerified: true,
      externalPublisherVerified: true,
    });
    assert.equal(misattributedScenarioReport.passed, false);
    assert.equal(misattributedScenarioReport.milestoneGroups.newlyClosedIds.includes('M16'), false, 'Mismatched scenarioId on F-178-T01 must fail M16');

    const report = evaluateCycleProgress({
      manifest,
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      baselineSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 100, sha256: '1'.repeat(64) }],
      currentSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 150, sha256: '2'.repeat(64) }],
      historicalBaselineArtifactVerified: validateHistoricalBaselineArtifact(validHistoricalArtifact),
      externalPublisherVerified: true,
    });
    assert.equal(report.passed, true);
    assert.equal(report.executedGatePassed, true);
    assert.equal(report.candidateEngineeringChecksPassed, true);
    assert.equal(report.perConsumerProofsPassed, true);
    assert.equal(report.cycleGateStatus, 'MET_CI_EXECUTED');
    assert.equal(report.historicalBVerificationStatus, 'VERIFIED_EXTERNAL_ARTIFACT');
    assert.equal(report.sourceDiffStatus, 'VERIFIED_IMPLEMENTATION_DIFF');
    assert.equal(report.externalPublisherStatus, 'VERIFIED_EXTERNAL_PUBLISHER');
    assert.equal(report.setArithmetic.lostFromBCount, 0);
    assert.ok(report.setArithmetic.netNewOverBCount >= 163);
    assert.deepEqual(report.milestoneGroups.newlyClosedIds, ['M15', 'M16', 'M17', 'M18']);
    assert.equal(report.consumerInventory.regressedPassCount, 0);
    assert.equal(report.consumerInventory.closedOpenCount, report.consumerInventory.baselineOpenO0Count);
    // M19 and M20 remain honestly OPEN due to canonical UC catalogue / independent review blockers
    const m19 = report.milestoneGroups.groups.find((g) => g.id === 'M19');
    const m20 = report.milestoneGroups.groups.find((g) => g.id === 'M20');
    assert.equal(m19?.currentStatus, 'OPEN');
    assert.equal(m20?.currentStatus, 'OPEN');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Rev9 §F: Four mandatory negative cases — absent #233 artifact despite green candidate, generic composite proof, missing baseline source diff, and open external CMS publisher', () => {
  const { dir, checksumsPath } = createTempChecksumsDir({
    'unit-test-evidence.tap': 'TAP version 13\nok 1 - pass\n1..1\n',
    'evidence-manifest-run.json': '{"ok":true}\n',
  });
  try {
    const manifest = buildSyntheticExecutedManifest();

    // Case 1: Absent historical #233 artifact despite completely green candidate engineering checks
    const missingHistorical = evaluateCycleProgress({
      manifest,
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      baselineSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 100, sha256: '1'.repeat(64) }],
      currentSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 150, sha256: '2'.repeat(64) }],
      historicalBaselineArtifactVerified: false,
      externalPublisherVerified: true,
    });
    assert.equal(missingHistorical.candidateEngineeringChecksPassed, true);
    assert.equal(missingHistorical.executedGatePassed, false);
    assert.equal(missingHistorical.passed, false);
    assert.equal(missingHistorical.cycleGateStatus, 'UNVERIFIED_MISSING_HISTORICAL_BASELINE');
    assert.equal(missingHistorical.historicalBVerificationStatus, 'UNVERIFIED_EXTERNAL_ARTIFACT');

    // Case 2: Generic composite scenario/checkpoint PASS without per-consumer proof keys is rejected
    const genericOnly = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest({ omitPerConsumerProofs: true }),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      baselineSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 100, sha256: '1'.repeat(64) }],
      currentSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 150, sha256: '2'.repeat(64) }],
      historicalBaselineArtifactVerified: true,
      externalPublisherVerified: true,
    });
    assert.equal(genericOnly.passed, false);
    assert.equal(genericOnly.perConsumerProofsPassed, false);
    assert.equal(genericOnly.candidateEngineeringChecksPassed, false);
    assert.equal(genericOnly.cycleGateStatus, 'NOT_MET');
    const cM16 = genericOnly.consumerInventory.obligations.find((o) => o.consumerKey === 'C0-M16-01');
    const cM17 = genericOnly.consumerInventory.obligations.find((o) => o.consumerKey === 'C0-M17-01');
    assert.equal(cM16?.currentStatus, 'UNVERIFIED_GENERIC_CHECKPOINT_ONLY');
    assert.equal(cM17?.currentStatus, 'UNVERIFIED_GENERIC_CHECKPOINT_ONLY');

    // Case 3: Missing baseline source inventory diff in strict executed mode
    const missingDiff = evaluateCycleProgress({
      manifest,
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      historicalBaselineArtifactVerified: true,
      externalPublisherVerified: true,
    });
    assert.equal(missingDiff.candidateEngineeringChecksPassed, true);
    assert.equal(missingDiff.executedGatePassed, false);
    assert.equal(missingDiff.passed, false);
    assert.equal(missingDiff.sourceDiffStatus, 'UNVERIFIED_MISSING_BASELINE_INVENTORY');
    assert.equal(missingDiff.cycleGateStatus, 'UNVERIFIED_MISSING_BASELINE_INVENTORY');

    // Case 4: Open external CMS publisher blocker keeps M18 honestly OPEN (UNVERIFIED_EXTERNAL_PUBLISHER)
    const openPublisher = evaluateCycleProgress({
      manifest,
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      baselineSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 100, sha256: '1'.repeat(64) }],
      currentSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 150, sha256: '2'.repeat(64) }],
      historicalBaselineArtifactVerified: true,
      externalPublisherVerified: false,
    });
    assert.equal(openPublisher.candidateEngineeringChecksPassed, true);
    assert.equal(openPublisher.executedGatePassed, false);
    assert.equal(openPublisher.passed, false);
    assert.equal(openPublisher.externalPublisherStatus, 'UNVERIFIED_EXTERNAL_PUBLISHER');
    assert.equal(openPublisher.cycleGateStatus, 'UNVERIFIED_EXTERNAL_PUBLISHER');
    const m18 = openPublisher.milestoneGroups.groups.find((g) => g.id === 'M18');
    const cM18Cross = openPublisher.consumerInventory.obligations.find((o) => o.consumerKey === 'C0-M18-06');
    assert.equal(m18?.currentStatus, 'OPEN');
    assert.equal(cM18Cross?.currentStatus, 'UNVERIFIED_EXTERNAL_PUBLISHER');
    assert.deepEqual(openPublisher.milestoneGroups.newlyClosedIds, ['M15', 'M16', 'M17']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Rev6 §7A: Negative synthetic fixtures reject lost B, mass-copied homepage test, scope conflict, <163 net-new, duplicate IDs, false consumer PASS, stale digest, bad checksums, and docs-only diff', () => {
  const { dir, checksumsPath } = createTempChecksumsDir({
    'artifact.json': '{"ok":true}\n',
  });
  try {
    // 1. Lost baseline B ID (even with same total count!)
    const lostBIds = EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.map((e) => e.acceptanceId).filter((id) => id !== 'F-099-T01');
    const lostBReport = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest({ directIds: [...lostBIds, 'F-002-T01'] }),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
    });
    assert.equal(lostBReport.passed, false);
    assert.equal(lostBReport.setArithmetic.lostFromBCount, 1);

    // 2. Same homepage test applied to unrelated clause (mass-copied attribution)
    const massCopiedOverride = new Map<string, string>([
      ['US-001-T01', 'F-001-T01: Public Home 2 desktop and mobile EN/BN renders guest Pay Tax'],
    ]);
    const massCopiedReport = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest({ assertionKeyOverride: massCopiedOverride }),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
    });
    assert.equal(massCopiedReport.passed, false);
    assert.ok(massCopiedReport.staticFailures.some((f) => /does not explicitly reference US-001-T01/.test(f)));

    // 3. Cross-system scope conflict promoted into E_final
    const conflictReport = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest({
        directIds: [...EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.map((e) => e.acceptanceId), 'F-003-T02'],
      }),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
    });
    assert.equal(conflictReport.passed, false);
    assert.ok(conflictReport.staticFailures.some((f) => /scope conflicts illegally present/.test(f)));

    // 4. Net-new below 163 floor
    const belowFloorIds = [...FROZEN_B_280_IDS, ...EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.map((e) => e.acceptanceId).filter((id) => !FROZEN_B_280_IDS.includes(id)).slice(0, 100)];
    const belowFloorReport = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest({ directIds: belowFloorIds }),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
    });
    assert.equal(belowFloorReport.passed, false);
    assert.ok(belowFloorReport.executedFailures.some((f) => /below required floor 163/.test(f)));

    // 5. Duplicate acceptanceId in manifest
    const dupReport = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest({ extraDuplicateId: 'F-001-T01' }),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
    });
    assert.equal(dupReport.passed, false);
    assert.ok(dupReport.staticFailures.some((f) => /Duplicate acceptanceIds/.test(f)));

    // 6. False consumer / group PASS when viewport check fails (breaks M17 & M18 closure!)
    const failedVpReport = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest({
        viewportFailIds: ['M02-history-14-viewports-table-scroll-and-pagination'],
      }),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
    });
    assert.equal(failedVpReport.passed, false);
    assert.equal(failedVpReport.milestoneGroups.newlyClosedIds.includes('M17'), false);

    // 7. Stale sourceDigest rejected
    const staleDigestReport = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest({ sourceDigest: 'b'.repeat(64) }),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
    });
    assert.equal(staleDigestReport.passed, false);
    assert.ok(staleDigestReport.staticFailures.some((f) => /sourceDigest mismatch/.test(f)));

    // 8. Checksum tamper, missing artifact, and path traversal rejected
    const badDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sohojkor-cycle-badsum-'));
    try {
      const badSum = path.join(badDir, 'evidence-SHA256SUMS');
      fs.writeFileSync(badSum, `${'0'.repeat(64)}  missing.json\n${'0'.repeat(64)}  ../escape.txt\n`, 'utf8');
      const sumRes = verifyChecksumsFile(badSum);
      assert.equal(sumRes.ok, false);
      assert.ok(sumRes.failures.some((f) => /missing/.test(f)));
      assert.ok(sumRes.failures.some((f) => /Path traversal blocked/.test(f)));
    } finally {
      fs.rmSync(badDir, { recursive: true, force: true });
    }

    // 9. Docs-only diff rejected
    const docsOnlyReport = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest(),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      baselineSourceFiles: [{ path: 'docs/NEXT_TASK.md', bytes: 10, sha256: '1'.repeat(64) }],
      currentSourceFiles: [{ path: 'docs/NEXT_TASK.md', bytes: 20, sha256: '2'.repeat(64) }],
    });
    assert.equal(docsOnlyReport.passed, false);
    assert.ok(docsOnlyReport.executedFailures.some((f) => /zero production implementation changes/.test(f)));

    // 10. Rev13-UI §F: Unresolved scope conflicts must NOT be subtracted from remainingUniverseOutsideE or create exhaustion
    const reportCheckExhaustion = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest(),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      baselineSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 100, sha256: '1'.repeat(64) }],
      currentSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 150, sha256: '2'.repeat(64) }],
      historicalBaselineArtifactVerified: true,
      externalPublisherVerified: true,
    });
    assert.equal(reportCheckExhaustion.setArithmetic.exhaustionVerified, false);
    assert.equal(
      reportCheckExhaustion.setArithmetic.remainingUniverseOutsideE,
      813 - EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.length,
      'remainingUniverseOutsideE must not subtract UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS'
    );

    // Even if 813 - unresolvedConflicts direct IDs are supplied, unresolved conflicts must keep exhaustionVerified === false
    const nearFullIds = [...EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.map((e) => e.acceptanceId)];
    for (let i = 1; nearFullIds.length < 813 - UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS.length; i += 1) {
      nearFullIds.push(`SYN-EXH-${String(i).padStart(3, '0')}`);
    }
    const nearFullReport = evaluateCycleProgress({
      manifest: buildSyntheticExecutedManifest({ directIds: nearFullIds }),
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      baselineSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 100, sha256: '1'.repeat(64) }],
      currentSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 150, sha256: '2'.repeat(64) }],
      historicalBaselineArtifactVerified: true,
      externalPublisherVerified: true,
    });
    assert.equal(nearFullReport.setArithmetic.remainingUniverseOutsideE, UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS.length);
    assert.equal(nearFullReport.setArithmetic.exhaustionVerified, false, 'Unresolved scope conflicts must never trigger exhaustionVerified');

    // Sanity check C0 and M11-M20 structure
    assert.ok(FROZEN_C0_CONSUMER_OBLIGATIONS.length >= 30);
    assert.equal(MILESTONE_GROUP_DEFINITIONS.length, 10);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

function buildSyntheticM20Inputs() {
  const root = process.cwd();
  const acceptanceCsvText = fs.readFileSync(path.join(root, 'docs/requirements/acceptance.csv'), 'utf8');
  const receiptRec = JSON.parse(fs.readFileSync(path.join(root, 'docs/requirements/receipt-reconciliation.json'), 'utf8'));
  const independentReview = JSON.parse(fs.readFileSync(path.join(root, 'docs/requirements/independent-review.json'), 'utf8'));
  const journeysCsvText = fs.readFileSync(path.join(root, 'docs/requirements/journeys.csv'), 'utf8');
  const staticManifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/requirements/evidence-manifest.json'), 'utf8'));
  const conflictIds = new Set(UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS.map((c) => c.acceptanceId));

  const uiAcceptanceRecords = staticManifest.uiAcceptanceRecords.map((rec: Record<string, unknown>) => {
    const id = String(rec.acceptanceId);
    const isConflict = conflictIds.has(id);
    return {
      ...rec,
      evidenceResolutionMode: isConflict ? 'EXTERNAL_SCOPE_CONFLICT' : 'DIRECT_REQUIREMENT_ASSERTION',
      directRequirementAssertionStatus: isConflict ? 'UNVERIFIED' : 'PASS',
    };
  });

  const manifest = {
    ...staticManifest,
    summary: { ...staticManifest.summary, sourceDigest: SYNTHETIC_DIGEST },
    uiAcceptanceRecords,
  };

  const scenarioIds = new Set<string>();
  const tapLines: string[] = [
    'TAP version 13',
    `# sourceSha: ${SYNTHETIC_SHA}`,
    `# sourceDigest: ${SYNTHETIC_DIGEST}`,
  ];
  const testsByFile = new Map<string, Set<string>>();
  for (const rec of uiAcceptanceRecords) {
    const mt = rec.mappedTests as {
      testSuites?: Array<{ file?: string; testNames?: string[] }>;
      browserScenarios?: string[];
    } | undefined;
    for (const s of mt?.browserScenarios || []) scenarioIds.add(s);
    const suite = mt?.testSuites?.[0];
    if (suite?.file && suite.testNames?.[0]) {
      if (!testsByFile.has(suite.file)) testsByFile.set(suite.file, new Set());
      testsByFile.get(suite.file)!.add(suite.testNames[0]);
    }
  }
  for (const tz of REQUIRED_TIMEZONES) {
    tapLines.push(`# timezone: ${tz}`);
    for (const [file, names] of testsByFile.entries()) {
      tapLines.push(`# testFile: ${file}`);
      let idx = 1;
      for (const name of names) {
        tapLines.push(`ok ${idx} - ${name}`);
        idx += 1;
      }
    }
  }

  const syntheticVerifiedClausesByKey: Record<string, string[]> = {
    'F-178-T03': [
      'back_edit_review',
      'save_draft_resume',
      'pre_write_interrupt_retry_no_duplicate',
      'post_write_cleanup_recovery_no_duplicate',
      'pay_again_copy_only_original_immutable',
    ],
    'F-140-T03': [
      'guest_faq_no_match_search_empty_state',
      'guest_faq_reset_restores_full_catalogue',
      'guest_faq_recovered_item_expand_collapse',
      'guest_faq_service_link_navigation',
    ],
    'Rev33-draft-ab-recovery-safety': [
      'draft_b_unmarked_and_retained_while_draft_a_cleanup_pending',
      'draft_a_recovery_reconciles_once_and_deletes_only_draft_a',
    ],
    'US-140-T03': [
      'invalid_guide_notice_recovery_preserves_published_version_and_date',
      'guide_navigation_retains_published_metadata_2026_11_29_v2026_11_r1',
    ],
    'F-023-T03': [
      'back_to_recipient_choice_keeps_original_selected',
      'same_onetime_tin_reentered_cleanly',
      'original_completed_payment_reopened_immutable',
    ],
    'US-001-T01': [
      'public_home_to_guest_return_confirmation',
      'original_certificate_verified_on_confirmation',
      'verified_matching_account_login_and_same_history_record',
      'verified_account_opens_exact_original_certificate',
    ],
    'F-178-T01-guest': [
      'guest_return_multiline_en_bn_gt20_review_submit_reopen',
      'guest_return_optional_blank_omitted',
      'guest_other_tax_multiline_en_bn_gt20_review_submit_reopen',
      'no_20char_error_or_silent_truncation',
    ],
    'F-178-T01': [
      'signed_in_return_multiline_en_bn_gt20_review_submit_reopen',
      'signed_in_return_optional_blank_omitted',
      'signed_in_other_tax_multiline_en_bn_gt20_review_submit_reopen',
      'no_20char_error_or_silent_truncation',
    ],
    'F-020-T03': [
      'transient_lookup_single_alert',
      'input_preserved_on_failure',
      'no_phantom_profile_or_autosaved_contact',
      'retry_recovers_lookup_cleanly',
    ],
    'F-022-T03': [
      'back_to_heads_preserves_allocations_and_remarks',
      'forward_to_preview_preserves_recipient_and_selection_context',
      'confirmed_guest_payer_and_contact_retained',
    ],
    'F-031-T02': [
      'second_ay_blocked_before_submit',
      'second_head_rejected_before_submit',
      'select_all_matching_blocked_for_return_taxpayer',
      'no_premature_financial_submission',
    ],
    'F-031-T03': [
      'post_confirmation_reload_no_duplicate',
      'wrong_mobile_rejected_fail_closed',
      'reopened_by_saved_reference_and_verified_mobile',
      'verified_signin_claim_single_immutable_history_row',
    ],
    'Rev23-draft-isolation': [
      'save_two_distinct_drafts_and_cancel_delete_preserves_count',
      'delete_draft_a_persists_across_reload_and_sibling_draft_b_resumes_4400',
    ],
    'F-039-T03': [
      'manage_beneficiary_roundtrip_retains_saved_recipients',
      'new_lookup_failure_and_retry_isolated',
      'cancelled_lookup_preserves_existing_lines_and_total',
    ],
    'F-153-T02': [
      'remove_third_passenger_leaves_two_confirmed_intact',
      'live_recalc_total_2500_to_2000_no_stale_total',
    ],
    'F-153-T03': [
      'remove_passenger_cancel_retains_confirmed_list',
      'edit_passenger_cancel_restores_prior_fields_intact',
    ],
    'US-008-T01': [
      'correction_validation_error_and_evidence_backed_submit',
      'linked_correction_detail_dialog_and_reload_persistence',
      'original_history_row_and_receipt_modal_exact_immutable',
      'ticket_notification_status_transition_submitted_to_under_review',
    ],
    'US-029-T01': [
      'broken_v17_404_fallback_svg_decoded_header_footer',
      'live_broadcast_recovery_v18_jpeg_and_v19_svg_without_remount',
      'zero_banner_refetches_and_duplicate_stale_dedup',
      'desktop_mobile_en_bn_and_reload_decoded_logos',
    ],
    'US-034-T02': [
      'decoded_cover_banners_and_zero_range_controls_1280_320_en_bn',
      'active_slide_switch_with_stationary_left_copy',
      'both_hero_ctas_ge44px_and_real_navigation',
      'prefers_reduced_motion_disables_slide_transitions',
    ],
    'US-146-T01': [
      'foreign_passport_digit_and_dob_age_validation',
      'foreign_nationality_excludes_bangladesh',
      'foreign_passenger_retained_across_stage1_stage2',
    ],
    'US-146-T03': [
      'back_stage2_to_stage1_edits_foreign_nationality_and_passport',
      'updated_foreign_canada_ca445566_carried_to_stage3_preview',
    ],
    'US-150-T03': [
      'edit_confirmed_passenger_cancel_discards_unsaved_name',
      'confirmed_passenger_original_name_mask_nationality_preserved',
    ],
    'US-152-T03': [
      'back_from_channel_preserves_individual_confirmations',
      'back_from_channel_preserves_mobile_destination_port_and_2000_total',
    ],
    'US-153-T03': [
      'medical_guidance_return_button_restores_focus_and_inputs',
      'medical_guidance_escape_restores_focus_and_inputs',
    ],
    'US-156-T03': [
      'stage1_stage2_add_child_recalculates_2000_to_2500',
      'stage1_stage2_remove_child_recalculates_2500_to_2000',
    ],
    'US-169-T03': [
      'connected_503_error_renders_zero_fallback_rows',
      'retry_rejects_foreign_user2_record_fail_closed',
      'retry_recovers_authorized_user1_record_and_receipt',
    ],
    'US-173-T03': [
      'history_reload_row_count_unchanged_no_duplicates',
      'reloaded_receipt_modal_matches_cert_challan_and_25000_amount',
    ],
  };

  const allProofKeys = new Set<string>(Object.keys(BROWSER_CONSUMER_PROOF_SCENARIO_BY_KEY));
  for (const keys of Object.values(REQUIRED_CONSUMER_PROOFS_BY_ID)) {
    for (const k of keys) allProofKeys.add(k);
  }
  const consumerProofs = Object.fromEntries(
    Array.from(allProofKeys).map((k) => [
      k,
      {
        status: 'PASS',
        scenarioId: BROWSER_CONSUMER_PROOF_SCENARIO_BY_KEY[k] || 'B06-history-receipts',
        verifiedClauses: syntheticVerifiedClausesByKey[k] ?? ['synthetic_verified_clause'],
        detail: k === 'F-178-T03'
          ? 'Verified Back/Edit/Review remarks, Save Draft & owner-scoped Resume recovery, pre-write & post-write cleanup retry (0 duplicates), and Pay Again copy-only remarks leaving original immutable'
          : `Verified live consumer proof for ${k}`,
      },
    ])
  );
  const browser = {
    sourceSha: SYNTHETIC_SHA,
    sourceDigest: SYNTHETIC_DIGEST,
    scenarios: Array.from(scenarioIds).map((id) => ({
      id,
      status: 'PASS',
      consoleErrors: 0,
      observedAssertions: [
        ...((REQUIRED_SCENARIO_OBSERVED_ASSERTIONS as Record<string, string[]>)[id] ?? [`synthetic_observed_${id}`]),
      ],
    })),
    consumerProofs,
  };
  const pdf = {
    sourceSha: SYNTHETIC_SHA,
    sourceDigest: SYNTHETIC_DIGEST,
    checks: [
      'P04-notification-restrictions',
      'P01-en-multipage-pdf',
      'P02-isolated-print-afterprint-focus',
      'P03-export-error-retry',
      'P01-bn-multipage-glyphs-pdf',
      'P05-rendered-pdf-raster-inspection',
    ].map((id) => ({
      id,
      status: 'PASS',
      observedClauses: [
        ...((REQUIRED_PDF_OBSERVED_CLAUSES as Record<string, string[]>)[id] ?? [`synthetic_pdf_clause_${id}`]),
      ],
    })),
  };
  const viewport = {
    sourceSha: SYNTHETIC_SHA,
    sourceDigest: SYNTHETIC_DIGEST,
    checks: [
      'M01-home2-14-viewports-and-650-651-help-boundary',
      'M02-history-14-viewports-table-scroll-and-pagination',
      'M03-keyboard-focus-nested-dialogs-and-650-651-sheet-safe-area',
      'M04-en-bn-light-dark-200pct-zoom-and-reload-recovery',
      'M05-dashboard-profile-beneficiaries-matrix',
      'M06-payment-forms-previews-dropdowns-matrix',
      'M07-loading-error-empty-states-matrix',
    ].map((id) => ({ id, status: 'PASS' })),
    tableConsumerResults: Object.fromEntries(
      ALL_TABLE_CONSUMER_PROOF_KEYS.map((k) => [k, { status: k === 'T02' ? 'SSR_RECONCILED' : 'PASS' }])
    ),
  };

  return {
    actualDigest: SYNTHETIC_DIGEST,
    acceptanceCsvText,
    manifest,
    browser,
    pdf,
    viewport,
    tapText: `${tapLines.join('\n')}\n`,
    receiptRec,
    independentReview,
    journeysCsvText,
    fileExists: (rel: string) => fs.existsSync(path.join(root, rel)),
  };
}

test('Rev27 M20 reconciliation helper: enforces set equality, real paths, curated external clauses, zero Nadia attribution, and rejects false PASS / missing proofs / skipped or stale evidence', () => {
  // Baseline positive sanity against frozen acceptance.csv + real workspace files
  const base = buildSyntheticM20Inputs();
  const okReport = buildReconciliation813Report(base);
  assert.equal(okReport.summary.totalCitizenUiIds, 813);
  assert.equal(okReport.summary.acceptanceCsvSetEqualityVerified, true);
  assert.equal(okReport.summary.nonexistentCallerPaths, 0);
  assert.equal(okReport.summary.nonexistentScreenPaths, 0);
  assert.equal(okReport.summary.emptyCallerLists, 0);
  assert.equal(okReport.summary.dispositions.FRONTEND_PASS, 810);
  assert.equal(okReport.summary.dispositions.FRONTEND_OPEN, 0);
  assert.equal(okReport.summary.dispositions.EXTERNAL_ONLY, 3);
  assert.equal(/nadia/i.test(JSON.stringify(okReport)), false, 'Reconciliation output must contain zero excluded-actor (Nadia) attribution');

  // 1. Generic scenario PASS alone without direct requirement assertion must NOT produce FRONTEND_PASS
  const genericInput = buildSyntheticM20Inputs();
  const targetGeneric = genericInput.manifest.uiAcceptanceRecords.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-001-T01');
  targetGeneric.evidenceResolutionMode = 'MAPPED_REGRESSION_SUITE';
  targetGeneric.directRequirementAssertionStatus = 'UNVERIFIED';
  const genericReport = buildReconciliation813Report(genericInput);
  const f001Generic = genericReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-001-T01');
  assert.ok(f001Generic);
  assert.equal(f001Generic.disposition, 'FRONTEND_OPEN');
  assert.match(f001Generic.openReason ?? '', /direct_assertion=MAPPED_REGRESSION_SUITE:UNVERIFIED/);

  // 2. Missing required named consumer proof (e.g. F-031-T03) must force FRONTEND_OPEN, never vacuous PASS
  const missingProofInput = buildSyntheticM20Inputs();
  delete missingProofInput.browser.consumerProofs['F-031-T03'];
  const missingProofReport = buildReconciliation813Report(missingProofInput);
  const f031 = missingProofReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-031-T03');
  assert.ok(f031);
  assert.equal(f031.disposition, 'FRONTEND_OPEN');
  assert.match(f031.openReason ?? '', /required_consumer_proof_not_pass\(F-031-T03:MISSING\)/);

  // 3. Nonexistent caller path must throw fail-closed
  const missingCallerInput = buildSyntheticM20Inputs();
  missingCallerInput.fileExists = (rel: string) => rel !== 'src/features/home/HomePage.tsx' && fs.existsSync(path.join(process.cwd(), rel));
  assert.throws(
    () => buildReconciliation813Report(missingCallerInput),
    /Nonexistent (crosswalk|per-ID caller\/test) (file )?path/i
  );

  // 4. Same-count wrong IDs (813 length preserved, 1 ID swapped) must throw ID set mismatch
  const wrongIdInput = buildSyntheticM20Inputs();
  wrongIdInput.manifest.uiAcceptanceRecords[0] = {
    ...wrongIdInput.manifest.uiAcceptanceRecords[0],
    acceptanceId: 'F-999-T99',
  };
  assert.throws(
    () => buildReconciliation813Report(wrongIdInput),
    /ID set mismatch between acceptance\.csv/
  );

  // 5. Keyword-only external assignment rejected: pure UI row mentioning bank/settlement stays non-external,
  // while curated composite US-008-T01 records explicit externalPortion + UNVERIFIED_EXTERNAL_PENDING
  const f151 = okReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-151-T01');
  assert.ok(f151);
  assert.equal(f151.externalPortion, null, 'Pure UI disclosure row F-151-T01 must not be flagged external by keyword matching');
  assert.equal(f151.fullCompositeStatus, 'LOCAL_FRONTEND_PASS_INDEPENDENT_UNVERIFIED');
  const us008 = okReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'US-008-T01');
  assert.ok(us008);
  assert.ok(us008.externalPortion, 'Curated composite row US-008-T01 must expose explicit externalPortion');
  assert.equal(us008.fullCompositeStatus, 'UNVERIFIED_EXTERNAL_PENDING');

  // 6a. Skipped TAP test forces FRONTEND_OPEN
  const skippedTapInput = buildSyntheticM20Inputs();
  const f001TestName = skippedTapInput.manifest.uiAcceptanceRecords.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-001-T01').mappedTests.testSuites[0].testNames[0];
  skippedTapInput.tapText = skippedTapInput.tapText.replace(` - ${f001TestName}`, ` - ${f001TestName} # SKIP`);
  const skippedReport = buildReconciliation813Report(skippedTapInput);
  const f001Skipped = skippedReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-001-T01');
  assert.ok(f001Skipped);
  assert.equal(f001Skipped.disposition, 'FRONTEND_OPEN');
  assert.match(f001Skipped.openReason ?? '', /unit_test_skipped_in_tap/);

  // 6b. Failed TAP test forces FRONTEND_OPEN
  const failedTapInput = buildSyntheticM20Inputs();
  const escapedF001 = f001TestName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  failedTapInput.tapText = failedTapInput.tapText.replace(new RegExp(`ok (\\d+) - ${escapedF001}`), `not ok $1 - ${f001TestName}`);
  const failedReport = buildReconciliation813Report(failedTapInput);
  const f001Failed = failedReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-001-T01');
  assert.ok(f001Failed);
  assert.equal(f001Failed.disposition, 'FRONTEND_OPEN');
  assert.match(f001Failed.openReason ?? '', /unit_test_failed_in_tap/);

  // 6c. Stale TAP and browser digests throw fail-closed
  const staleTapInput = buildSyntheticM20Inputs();
  staleTapInput.tapText = staleTapInput.tapText.replace(`# sourceDigest: ${SYNTHETIC_DIGEST}`, `# sourceDigest: ${'b'.repeat(64)}`);
  assert.throws(
    () => buildReconciliation813Report(staleTapInput),
    /Digest mismatch for tap/
  );
  const staleBrowserInput = buildSyntheticM20Inputs();
  staleBrowserInput.browser.sourceDigest = 'c'.repeat(64);
  assert.throws(
    () => buildReconciliation813Report(staleBrowserInput),
    /Digest mismatch for browser/
  );

  // 7. Rev28 negative checks: generic PASS cannot be inferred when F-178-T03 proof is missing, misattributed, missing literal clause observations, or when routeOrState is empty
  const missingF178T03Proof = buildSyntheticM20Inputs();
  delete missingF178T03Proof.browser.consumerProofs['F-178-T03'];
  const missingF178T03Report = buildReconciliation813Report(missingF178T03Proof);
  const f178Missing = missingF178T03Report.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-178-T03');
  assert.ok(f178Missing);
  assert.equal(f178Missing.disposition, 'FRONTEND_OPEN');
  assert.match(f178Missing.openReason ?? '', /required_consumer_proof_not_pass\(F-178-T03:MISSING\)/);

  const genericF178T03Proof = buildSyntheticM20Inputs();
  genericF178T03Proof.browser.consumerProofs['F-178-T03'] = {
    status: 'PASS',
    scenarioId: 'B04-all-tax-walkin',
    verifiedClauses: [],
    detail: 'generic payment submission flow only',
  };
  const genericF178T03Report = buildReconciliation813Report(genericF178T03Proof);
  const f178Generic = genericF178T03Report.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-178-T03');
  assert.ok(f178Generic);
  assert.equal(f178Generic.disposition, 'FRONTEND_OPEN');
  assert.match(f178Generic.openReason ?? '', /required_consumer_proof_scenario_mismatch\(F-178-T03:expected=B06-history-receipts,got=B04-all-tax-walkin\)/);
  assert.match(f178Generic.openReason ?? '', /missing_clause_observation\(.*back_edit_review.*save_draft_resume/);

  const missingRouteInput = buildSyntheticM20Inputs();
  const targetRoute = missingRouteInput.manifest.uiAcceptanceRecords.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-178-T03');
  targetRoute.routeOrState = '  ';
  const missingRouteReport = buildReconciliation813Report(missingRouteInput);
  const f178MissingRoute = missingRouteReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-178-T03');
  assert.ok(f178MissingRoute);
  assert.equal(f178MissingRoute.disposition, 'FRONTEND_OPEN');
  assert.match(f178MissingRoute.openReason ?? '', /missing_route_or_state/);

  // 8. Rev29 negative checks:
  // (a) Absent executed observedAssertions / observedClauses despite all broad status=PASS forces FRONTEND_OPEN
  const emptyObsInput = buildSyntheticM20Inputs();
  emptyObsInput.browser.scenarios = emptyObsInput.browser.scenarios.map((s) => ({
    ...s,
    observedAssertions: s.id === 'B04-all-tax-walkin' ? [] : s.observedAssertions,
  }));
  emptyObsInput.pdf.checks = emptyObsInput.pdf.checks.map((c) => ({
    ...c,
    observedClauses: c.id === 'P01-en-multipage-pdf' ? [] : c.observedClauses,
  }));
  const emptyObsReport = buildReconciliation813Report(emptyObsInput);
  const b04MountedRow = emptyObsReport.records.find(
    (r: { clauseClassification: string; localEvidence: { browserScenarios: Array<{ scenarioId: string }> } }) =>
      r.clauseClassification === 'MOUNTED_INTERACTIVE_UI' &&
      r.localEvidence.browserScenarios.some((s) => s.scenarioId === 'B04-all-tax-walkin')
  );
  assert.ok(b04MountedRow);
  assert.equal(b04MountedRow.disposition, 'FRONTEND_OPEN');
  assert.match(b04MountedRow.openReason ?? '', /missing_browser_observed_assertions\(B04-all-tax-walkin\)/);
  const docRowMissingPdfObs = emptyObsReport.records.find(
    (r: { clauseClassification: string }) => r.clauseClassification === 'DOCUMENT_INTERACTIVE'
  );
  assert.ok(docRowMissingPdfObs);
  assert.equal(docRowMissingPdfObs.disposition, 'FRONTEND_OPEN');
  assert.match(docRowMissingPdfObs.openReason ?? '', /missing_pdf_observed_clauses\(P01-en-multipage-pdf\)/);

  // (b) Narrative prose in consumerProofs.detail without structured verifiedClauses forces FRONTEND_OPEN
  const proseOnlyInput = buildSyntheticM20Inputs();
  proseOnlyInput.browser.consumerProofs['F-178-T03'] = {
    status: 'PASS',
    scenarioId: 'B06-history-receipts',
    verifiedClauses: [],
    detail: 'Verified Back/Edit/Review remarks, Save Draft & Resume, retry with 0 duplicates, and Pay Again immutable original',
  };
  const proseOnlyReport = buildReconciliation813Report(proseOnlyInput);
  const f178ProseOnly = proseOnlyReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-178-T03');
  assert.ok(f178ProseOnly);
  assert.equal(f178ProseOnly.disposition, 'FRONTEND_OPEN');
  assert.match(f178ProseOnly.openReason ?? '', /missing_clause_observation\(.*post_write_cleanup_recovery_no_duplicate/);

  // 9. Rev31 negative checks:
  // (a) Unrelated non-empty observedAssertions on a browser scenario or observedClauses on a PDF check must force FRONTEND_OPEN (never pass on non-empty array length alone)
  const unrelatedObsInput = buildSyntheticM20Inputs();
  unrelatedObsInput.browser.scenarios = unrelatedObsInput.browser.scenarios.map((s) => ({
    ...s,
    observedAssertions: s.id === 'B04-all-tax-walkin' ? ['unrelated_non_empty_browser_token'] : s.observedAssertions,
  }));
  unrelatedObsInput.pdf.checks = unrelatedObsInput.pdf.checks.map((c) => ({
    ...c,
    observedClauses: c.id === 'P01-en-multipage-pdf' ? ['unrelated_non_empty_pdf_clause'] : c.observedClauses,
  }));
  const unrelatedObsReport = buildReconciliation813Report(unrelatedObsInput);
  const b04UnrelatedRow = unrelatedObsReport.records.find(
    (r: { clauseClassification: string; localEvidence: { browserScenarios: Array<{ scenarioId: string }> } }) =>
      r.clauseClassification === 'MOUNTED_INTERACTIVE_UI' &&
      r.localEvidence.browserScenarios.some((s) => s.scenarioId === 'B04-all-tax-walkin')
  );
  assert.ok(b04UnrelatedRow);
  assert.equal(b04UnrelatedRow.disposition, 'FRONTEND_OPEN');
  assert.match(b04UnrelatedRow.openReason ?? '', /unmatched_browser_observed_assertions\(B04-all-tax-walkin:missing=.*alltax_tin_lookup_retry/);

  const docRowUnrelatedPdfObs = unrelatedObsReport.records.find(
    (r: { clauseClassification: string }) => r.clauseClassification === 'DOCUMENT_INTERACTIVE'
  );
  assert.ok(docRowUnrelatedPdfObs);
  assert.equal(docRowUnrelatedPdfObs.disposition, 'FRONTEND_OPEN');
  assert.match(docRowUnrelatedPdfObs.openReason ?? '', /unmatched_pdf_observed_clauses\(P01-en-multipage-pdf:missing=.*en_multipage_a4_pdf_pages_gt_1/);

  // (b) Unit test title that does not match the exact acceptanceId clause forces FRONTEND_OPEN
  const mismatchedUnitInput = buildSyntheticM20Inputs();
  const targetMismatchedUnit = mismatchedUnitInput.manifest.uiAcceptanceRecords.find(
    (r: { acceptanceId: string }) => r.acceptanceId === 'F-020-T03'
  );
  const validPassingTestName = mismatchedUnitInput.manifest.uiAcceptanceRecords.find(
    (r: { acceptanceId: string }) => r.acceptanceId === 'F-001-T01'
  ).mappedTests.testSuites[0].testNames[0];
  targetMismatchedUnit.mappedTests = {
    ...targetMismatchedUnit.mappedTests,
    testSuites: [
      {
        file: 'src/features/home/home.test.tsx',
        testNames: [validPassingTestName],
      },
    ],
  };
  const mismatchedUnitReport = buildReconciliation813Report(mismatchedUnitInput);
  const f020Mismatched = mismatchedUnitReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-020-T03');
  assert.ok(f020Mismatched);
  assert.equal(f020Mismatched.disposition, 'FRONTEND_OPEN');
  assert.match(f020Mismatched.openReason ?? '', /unit_observation_clause_mismatch\(F-020-T03\)/);
  assert.match(f020Mismatched.openReason ?? '', /assertion_key_clause_mismatch\(F-020-T03\)/);

  // 10. Rev33 negative checks:
  // (a) classifyClauseCondition reserves DOMAIN_ONLY strictly for pure calculation/schema/storage when no UI/route/state clause exists
  assert.equal(
    classifyClauseCondition({
      isDocRow: false,
      hasRequiredProof: false,
      type: 'POSITIVE',
      condition: 'Calculate statutory slab tax amount from numeric base',
      expectedResult: 'Pure calculation returns exact tax amount',
      routeOrState: 'pure_calculation',
    }),
    'DOMAIN_ONLY'
  );
  assert.equal(
    classifyClauseCondition({
      isDocRow: false,
      hasRequiredProof: false,
      type: 'POSITIVE',
      condition: 'Calculate statutory slab tax amount from numeric base',
      expectedResult: 'Pure calculation returns exact tax amount',
      routeOrState: '/gift-tax',
    }),
    'MOUNTED_INTERACTIVE_UI',
    'Concrete UI route /gift-tax must classify as MOUNTED_INTERACTIVE_UI, not DOMAIN_ONLY'
  );
  assert.equal(
    classifyClauseCondition({
      isDocRow: false,
      hasRequiredProof: false,
      type: 'NEGATIVE',
      condition: 'Submitting form with invalid TIN',
      expectedResult: 'Error alert banner is displayed on screen',
      routeOrState: 'validation',
    }),
    'MOUNTED_INTERACTIVE_UI',
    'UI error/form/screen clause must classify as MOUNTED_INTERACTIVE_UI, not DOMAIN_ONLY'
  );

  // (b) Unrelated non-empty observedAssertions on a browser scenario also forces DOCUMENT_INTERACTIVE rows to FRONTEND_OPEN even when PDF checks pass
  const docBrowserUnrelatedInput = buildSyntheticM20Inputs();
  docBrowserUnrelatedInput.browser.scenarios = docBrowserUnrelatedInput.browser.scenarios.map((s) => ({
    ...s,
    observedAssertions: s.id === 'B06-history-receipts' ? ['unrelated_non_empty_token'] : s.observedAssertions,
  }));
  const docBrowserUnrelatedReport = buildReconciliation813Report(docBrowserUnrelatedInput);
  const docRowWithB06 = docBrowserUnrelatedReport.records.find(
    (r: { clauseClassification: string; localEvidence: { browserScenarios: Array<{ scenarioId: string }> } }) =>
      r.clauseClassification === 'DOCUMENT_INTERACTIVE' &&
      r.localEvidence.browserScenarios.some((s) => s.scenarioId === 'B06-history-receipts')
  );
  assert.ok(docRowWithB06, 'Expected DOCUMENT_INTERACTIVE row mapped to B06-history-receipts');
  assert.equal(docRowWithB06.disposition, 'FRONTEND_OPEN');
  assert.match(docRowWithB06.openReason ?? '', /unmatched_browser_observed_assertions\(B06-history-receipts:missing=/);

  // (c) Missing matchedBehavior, mismatched assertionKey/executed unitTestResults, or truncated rationale/specificAssertion forces FRONTEND_OPEN despite passing unit/browser/PDF/viewport suites
  const missingMetaInput = buildSyntheticM20Inputs();
  const targetMissingMeta = missingMetaInput.manifest.uiAcceptanceRecords.find(
    (r: { acceptanceId: string }) => r.acceptanceId === 'F-002-T01'
  );
  targetMissingMeta.matchedBehavior = '   ';
  targetMissingMeta.specificAssertion = 'unrelated';
  targetMissingMeta.assertion = {
    ...targetMissingMeta.assertion,
    assertionKey: 'unrelated-assertion-key',
    rationale: 'too short',
  };
  const missingMetaReport = buildReconciliation813Report(missingMetaInput);
  const f002MissingMeta = missingMetaReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-002-T01');
  assert.ok(f002MissingMeta);
  assert.equal(f002MissingMeta.disposition, 'FRONTEND_OPEN');
  assert.match(f002MissingMeta.openReason ?? '', /missing_matched_behavior/);
  assert.match(f002MissingMeta.openReason ?? '', /assertion_key_clause_mismatch\(F-002-T01\)/);
  assert.match(f002MissingMeta.openReason ?? '', /missing_clause_rationale/);

  // (d) Missing Rev33-draft-ab-recovery-safety proof forces F-075-T01 to FRONTEND_OPEN
  const missingRev33DraftProofInput = buildSyntheticM20Inputs();
  delete missingRev33DraftProofInput.browser.consumerProofs['Rev33-draft-ab-recovery-safety'];
  const missingRev33DraftReport = buildReconciliation813Report(missingRev33DraftProofInput);
  const f075MissingRev33 = missingRev33DraftReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-075-T01');
  assert.ok(f075MissingRev33);
  assert.equal(f075MissingRev33.disposition, 'FRONTEND_OPEN');
  assert.match(f075MissingRev33.openReason ?? '', /required_consumer_proof_not_pass\(Rev33-draft-ab-recovery-safety:MISSING\)/);

  // (e) Prose-only Rev33-draft-ab-recovery-safety proof without structured verifiedClauses forces F-075-T01 to FRONTEND_OPEN
  const proseRev33Input = buildSyntheticM20Inputs();
  proseRev33Input.browser.consumerProofs['Rev33-draft-ab-recovery-safety'] = {
    status: 'PASS',
    scenarioId: 'B07-beneficiaries-drafts-corrections',
    verifiedClauses: [],
    detail: 'Verified Draft A post-commit cleanup never deletes Draft B',
  };
  const proseRev33Report = buildReconciliation813Report(proseRev33Input);
  const f075ProseRev33 = proseRev33Report.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-075-T01');
  assert.ok(f075ProseRev33);
  assert.equal(f075ProseRev33.disposition, 'FRONTEND_OPEN');
  assert.match(f075ProseRev33.openReason ?? '', /missing_clause_observation\(.*draft_b_unmarked_and_retained_while_draft_a_cleanup_pending/);

  // 11. Rev35-UI negative check: F-023-T03 missing structured clause observation forces FRONTEND_OPEN
  const missingF023ClauseInput = buildSyntheticM20Inputs();
  missingF023ClauseInput.browser.consumerProofs['F-023-T03'] = {
    status: 'PASS',
    scenarioId: 'B06-history-receipts',
    verifiedClauses: ['back_to_recipient_choice_keeps_original_selected', 'original_completed_payment_reopened_immutable'],
    detail: 'Pay Again cloned payment without re-entering removed one-time TIN cleanly',
  };
  const missingF023ClauseReport = buildReconciliation813Report(missingF023ClauseInput);
  const f023MissingClause = missingF023ClauseReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-023-T03');
  assert.ok(f023MissingClause);
  assert.equal(f023MissingClause.disposition, 'FRONTEND_OPEN');
  assert.match(f023MissingClause.openReason ?? '', /missing_clause_observation\(same_onetime_tin_reentered_cleanly\)/);

  // 12. Rev37-UI semantic closure negative checks:
  // (a) US-001-T01 separates mounted local journey (FRONTEND_PASS) from hosted server OTP/claim persistence (UNVERIFIED_EXTERNAL_PENDING)
  const us001Ok = okReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'US-001-T01');
  assert.ok(us001Ok);
  assert.equal(us001Ok.disposition, 'FRONTEND_PASS');
  assert.equal(us001Ok.fullCompositeStatus, 'UNVERIFIED_EXTERNAL_PENDING');
  assert.ok(us001Ok.externalPortion?.owner);

  // (b) US-001-T01 missing mounted history-certificate clause forces FRONTEND_OPEN
  const missingUs001Input = buildSyntheticM20Inputs();
  missingUs001Input.browser.consumerProofs['US-001-T01'] = {
    status: 'PASS',
    scenarioId: 'B06-history-receipts',
    verifiedClauses: ['public_home_to_guest_return_confirmation', 'original_certificate_verified_on_confirmation'],
    detail: 'Incomplete guest journey without verified account history certificate reopen',
  };
  const missingUs001Report = buildReconciliation813Report(missingUs001Input);
  const us001Incomplete = missingUs001Report.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'US-001-T01');
  assert.ok(us001Incomplete);
  assert.equal(us001Incomplete.disposition, 'FRONTEND_OPEN');
  assert.match(us001Incomplete.openReason ?? '', /missing_clause_observation\(.*verified_matching_account_login_and_same_history_record/);

  // (c) F-178-T01 missing Guest Other Tax reopen quadrant forces FRONTEND_OPEN
  const missingF178QuadrantInput = buildSyntheticM20Inputs();
  missingF178QuadrantInput.browser.consumerProofs['F-178-T01-guest'] = {
    status: 'PASS',
    scenarioId: 'B04-all-tax-walkin',
    verifiedClauses: ['guest_return_multiline_en_bn_gt20_review_submit_reopen', 'guest_return_optional_blank_omitted', 'no_20char_error_or_silent_truncation'],
    detail: 'Missing Guest Other Tax multiline reopen proof',
  };
  const missingF178QuadrantReport = buildReconciliation813Report(missingF178QuadrantInput);
  const f178Incomplete = missingF178QuadrantReport.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'F-178-T01');
  assert.ok(f178Incomplete);
  assert.equal(f178Incomplete.disposition, 'FRONTEND_OPEN');
  assert.match(f178Incomplete.openReason ?? '', /missing_clause_observation\(guest_other_tax_multiline_en_bn_gt20_review_submit_reopen\)/);

  // 13. Rev38-UI A2/C02/C04 full 1,396-row reconciliation & 25/25 structured consumer clause enforcement
  assert.equal(okReport.summary.fullRegister1396.totalAcceptanceIds, 1396);
  assert.equal(okReport.summary.fullRegister1396.fullCsvSetEqualityVerified, true);
  assert.equal(okReport.summary.fullRegister1396.citizenUi813, 813);
  assert.equal(okReport.summary.fullRegister1396.deferredSqlApi363, 363);
  assert.equal(okReport.summary.fullRegister1396.excludedOfficeOnly180, 180);
  assert.equal(okReport.summary.fullRegister1396.deferredProposal40, 40);
  assert.equal(okReport.summary.fullRegister1396.sqlApiConnectedUnverified, 363);
  assert.equal(okReport.summary.fullRegister1396.structuredClauseRuleRows, 25);
  assert.equal(okReport.summary.fullRegister1396.requiredConsumerProofRows, 25);
  assert.equal(okReport.nonUiAcceptanceQueue.deferredSqlApi363.length, 363);
  assert.equal(okReport.nonUiAcceptanceQueue.excludedOfficeOnly180.length, 180);
  assert.equal(okReport.nonUiAcceptanceQueue.deferredProposal40.length, 40);
  assert.equal(okReport.crosswalks.consumerCrosswalkC04.rawHtmlButtonInputSelectTextareaBypassesOutsideDs, 0);

  // (a) Missing structured clause on newly hardened proof US-169-T03 forces FRONTEND_OPEN
  const missingUs169ClauseInput = buildSyntheticM20Inputs();
  missingUs169ClauseInput.browser.consumerProofs['US-169-T03'] = {
    status: 'PASS',
    scenarioId: 'B07-beneficiaries-drafts-corrections',
    verifiedClauses: ['connected_503_error_renders_zero_fallback_rows', 'retry_recovers_authorized_user1_record_and_receipt'],
    detail: 'Missing foreign user2 fail-closed rejection clause',
  };
  const missingUs169Report = buildReconciliation813Report(missingUs169ClauseInput);
  const us169Incomplete = missingUs169Report.records.find((r: { acceptanceId: string }) => r.acceptanceId === 'US-169-T03');
  assert.ok(us169Incomplete);
  assert.equal(us169Incomplete.disposition, 'FRONTEND_OPEN');
  assert.match(us169Incomplete.openReason ?? '', /missing_clause_observation\(retry_rejects_foreign_user2_record_fail_closed\)/);

  // (b) Dropping a DEFERRED_SQL_API_ONLY row from acceptance.csv fails closed on 1,396-row denominator check
  const droppedSqlRowInput = buildSyntheticM20Inputs();
  const csvLines = droppedSqlRowInput.acceptanceCsvText.split('\n');
  const firstSqlIdx = csvLines.findIndex((l) => l.includes('DEFERRED_SQL_API_ONLY'));
  assert.ok(firstSqlIdx > 0);
  csvLines.splice(firstSqlIdx, 1);
  droppedSqlRowInput.acceptanceCsvText = csvLines.join('\n');
  assert.throws(
    () => buildReconciliation813Report(droppedSqlRowInput),
    /Frozen acceptance\.csv denominator mismatch/
  );

  // 14. Rev42 B01: citizen-pages.yml Step 20 must use gh api for #233 artifact redirect, serialize plain 566-entry array to BASELINE_INVENTORY, and never fabricate --external-publisher-verified
  const workflowText = fs.readFileSync(path.join(process.cwd(), '.github/workflows/citizen-pages.yml'), 'utf8');
  const gateIdx = workflowText.indexOf('Enforce mandatory exact-head A12 release evidence gate');
  assert.ok(gateIdx > 0);
  const gateBlock = workflowText.slice(gateIdx, workflowText.indexOf('Upload GitHub Pages deployment artifact', gateIdx));
  assert.match(gateBlock, /gh api "repos\/\$\{GITHUB_REPOSITORY\}\/actions\/artifacts\/16000400853\/zip"/);
  assert.doesNotMatch(gateBlock, /curl[^\n]*actions\/artifacts\/16000400853\/zip/);
  assert.match(gateBlock, /80611107a337a1d0ee9a12390e261bbf0967b8a17d236c52e807560f82d1865e/);
  assert.match(gateBlock, /47678061795/);
  assert.match(gateBlock, /ef11268096b522700f6b161fd0fb106f15db07c3/);
  assert.match(gateBlock, /historical\.sourceDigestInventory\.length !== 566/);
  assert.match(gateBlock, /JSON\.stringify\(historical\.sourceDigestInventory,\s*null,\s*2\)/);
  assert.doesNotMatch(gateBlock, /--external-publisher-verified/);
});
