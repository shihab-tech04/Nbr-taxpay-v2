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
  FROZEN_EARLIEST_54_IDS,
  FROZEN_R_281_IDS,
  UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS,
} from '../../scripts/requirement-assertion-registry.mjs';
import {
  FROZEN_C0_CONSUMER_OBLIGATIONS,
  MILESTONE_GROUP_DEFINITIONS,
  evaluateCycleProgress,
  verifyChecksumsFile,
} from '../../scripts/verify-cycle-progress.mjs';

const SYNTHETIC_DIGEST = 'a'.repeat(64);
const SYNTHETIC_SHA = '1'.repeat(40);

function buildSyntheticExecutedManifest(overrides?: {
  directIds?: string[];
  directPassOverride?: Map<string, string>;
  assertionKeyOverride?: Map<string, string>;
  browserFailIds?: string[];
  viewportFailIds?: string[];
  pdfFailIds?: string[];
  sourceDigest?: string;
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

  return {
    schemaVersion: '2.2.0',
    summary: {
      sourceDigest: overrides?.sourceDigest ?? SYNTHETIC_DIGEST,
      allRequiredCheckpointsPassed: overrides?.allRequiredCheckpointsPassed ?? true,
      independentAcceptanceStatusLabel: '0/813 UNVERIFIED',
      executedRunMetadata: overrides?.includeRunMeta === false
        ? null
        : { sourceSha: SYNTHETIC_SHA, ciRunId: 'local-synthetic-run' },
    },
    executedCheckpoints: {
      browserScenarios: browserIds.map((id) => ({ scenarioId: id, status: browserFail.has(id) ? 'FAIL' : 'PASS' })),
      viewportMatrixChecks: viewportIds.map((id) => ({ checkId: id, status: viewportFail.has(id) ? 'FAIL' : 'PASS' })),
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
    const hash = crypto.createHash('sha256').update(content, 'utf8').digest('hex');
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

test('Rev6 §7A: Positive synthetic executed fixture satisfies all 3 gates, dirname-relative checksums, and real source diff', () => {
  const { dir, checksumsPath } = createTempChecksumsDir({
    'unit-test-evidence.tap': 'TAP version 13\nok 1 - pass\n1..1\n',
    'evidence-manifest-run.json': '{"ok":true}\n',
  });
  try {
    const manifest = buildSyntheticExecutedManifest();
    const report = evaluateCycleProgress({
      manifest,
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      baselineSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 100, sha256: '1'.repeat(64) }],
      currentSourceFiles: [{ path: 'src/features/home/hooks/usePublishedBanners.ts', bytes: 150, sha256: '2'.repeat(64) }],
    });
    assert.equal(report.passed, true);
    assert.equal(report.executedGatePassed, true);
    assert.equal(report.cycleGateStatus, 'MET_CI_EXECUTED');
    assert.equal(report.historicalBVerificationStatus, 'UNVERIFIED_EXTERNAL_ARTIFACT');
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

    // Explicit verified external #233 artifact flag updates status truthfully
    const verifiedHistReport = evaluateCycleProgress({
      manifest,
      requireExecuted: true,
      checksumsPath,
      expectedSourceDigest: SYNTHETIC_DIGEST,
      expectedSourceSha: SYNTHETIC_SHA,
      historicalBaselineArtifactVerified: true,
    });
    assert.equal(verifiedHistReport.historicalBVerificationStatus, 'VERIFIED_EXTERNAL_ARTIFACT');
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

    // Sanity check C0 and M11-M20 structure
    assert.ok(FROZEN_C0_CONSUMER_OBLIGATIONS.length >= 30);
    assert.equal(MILESTONE_GROUP_DEFINITIONS.length, 10);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
