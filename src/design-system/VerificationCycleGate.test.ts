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

const SYNTHETIC_DIGEST = 'a'.repeat(64);
const SYNTHETIC_SHA = '1'.repeat(40);

const BROWSER_CONSUMER_PROOF_SCENARIO_BY_KEY: Record<string, string> = {
  'M16-all-tax-modal': 'B04-all-tax-walkin',
  'M16-travel-tax-modal': 'B03-travel-other-tax-walkin',
  'M16-gift-tax-modal': 'B02-gift-tax-walkin',
  'F-020-T03': 'B04-all-tax-walkin',
  'F-022-T03': 'B04-all-tax-walkin',
  'F-023-T03': 'B06-history-receipts',
  'F-031-T02': 'B04-all-tax-walkin',
  'F-031-T03': 'B06-history-receipts',
  'F-039-T03': 'B06-history-receipts',
  'F-178-T01-guest': 'B04-all-tax-walkin',
  'F-178-T01': 'B06-history-receipts',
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
