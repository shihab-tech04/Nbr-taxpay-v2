import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  EXPLICIT_DIRECT_REQUIREMENT_ENTRIES,
  FROZEN_B_276_IDS,
  FROZEN_BASELINE_SHA,
  FROZEN_BASELINE_SOURCE_DIGEST,
  FROZEN_R_281_IDS,
  REPAIRED_EXISTING_R_IDS,
  UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS,
} from '../../scripts/requirement-assertion-registry.mjs';
import {
  FROZEN_C0_CONSUMER_OBLIGATIONS,
  MILESTONE_GROUPS_STATE,
  evaluateCycleProgress,
} from '../../scripts/verify-cycle-progress.mjs';

test('VerificationCycleGate: positive cycle evaluation passes all Rev 5 floors and accounting invariants', () => {
  const report = evaluateCycleProgress();
  assert.equal(report.passed, true, `Cycle progress gate failed: ${report.failures.join('; ')}`);
  assert.equal(report.baseline.baselineSha, FROZEN_BASELINE_SHA);
  assert.equal(report.baseline.baselineSourceDigest, FROZEN_BASELINE_SOURCE_DIGEST);
  assert.notEqual(report.baseline.currentSourceDigest, FROZEN_BASELINE_SOURCE_DIGEST);
  assert.equal(report.baseline.nonEmptyImplementationDiff, true);
  assert.ok(report.baseline.changedProductionFiles.length >= 7);

  // Milestone groups: M15, M16, M17, M18 newly closed (>= 4)
  assert.equal(report.milestoneGroups.newlyClosedCount, 4);
  assert.deepEqual(report.milestoneGroups.newlyClosedGroupIds, ['M15', 'M16', 'M17', 'M18']);

  // Semantic Direct Executed UI Acceptance Accounting
  assert.equal(report.directAcceptanceAccounting.frozenRCount, 281);
  assert.equal(report.directAcceptanceAccounting.frozenBCount, 276);
  assert.equal(report.directAcceptanceAccounting.repairedExistingRCount, 7);
  assert.equal(report.directAcceptanceAccounting.eFinalCount, 448);
  assert.equal(report.directAcceptanceAccounting.newOutsideRCount, 168);
  assert.equal(report.directAcceptanceAccounting.netNewOverBCount, 172);
  assert.equal(report.directAcceptanceAccounting.netDeltaOverB, 172);
  assert.equal(report.directAcceptanceAccounting.lostFromBCount, 0);
  assert.ok(report.directAcceptanceAccounting.eFinalCount >= 444);
  assert.ok(report.directAcceptanceAccounting.newOutsideRCount >= 163);
  assert.ok(report.directAcceptanceAccounting.netNewOverBCount >= 163);

  // Consumer obligations: 100% of O0 closed (>= ceil(0.20 * O0)), 0 lost from P0
  assert.equal(report.consumerObligationAccounting.lostFromP0Count, 0);
  assert.equal(
    report.consumerObligationAccounting.closedFromO0Count,
    report.consumerObligationAccounting.o0BaselineOpenCount
  );
  assert.ok(
    report.consumerObligationAccounting.closedFromO0Count >=
      report.consumerObligationAccounting.requiredO0ClosureFloor
  );
  assert.ok(report.consumerObligationAccounting.fixedConsumerBugCount >= 8);
  assert.ok(report.consumerObligationAccounting.newlyVerifiedConsumerCount >= 25);
});

test('VerificationCycleGate: rejects unchanged ZIP digest and evidence-only change with zero production diffs', () => {
  const sameDigestReport = evaluateCycleProgress({
    currentSourceDigest: FROZEN_BASELINE_SOURCE_DIGEST,
  });
  assert.equal(sameDigestReport.passed, false);
  assert.ok(sameDigestReport.failures.some((f: string) => /Unchanged sourceDigest/.test(f)));

  const evidenceOnlyReport = evaluateCycleProgress({
    baselineFileHashes: {},
  });
  assert.equal(evidenceOnlyReport.passed, false);
  assert.ok(evidenceOnlyReport.failures.some((f: string) => /Evidence-only change rejected/.test(f)));
});

test('VerificationCycleGate: rejects fabricated milestone group closure and below-floor group count', () => {
  const belowFloorGroups = MILESTONE_GROUPS_STATE.map((g) =>
    g.id === 'M18' ? { ...g, currentStatus: 'OPEN', newlyClosedInCycle: false } : g
  );
  const belowFloorReport = evaluateCycleProgress({ milestoneGroups: belowFloorGroups });
  assert.equal(belowFloorReport.passed, false);
  assert.ok(belowFloorReport.failures.some((f: string) => /Newly closed baseline-open milestone groups \(3\) is below mandatory floor 4/.test(f)));

  const openConsumerInClosedGroup = FROZEN_C0_CONSUMER_OBLIGATIONS.map((c) =>
    c.id === 'C-M17-T04' ? { ...c, currentStatus: 'OPEN' } : c
  );
  const fabricatedClosureReport = evaluateCycleProgress({
    consumerObligations: openConsumerInClosedGroup,
  });
  assert.equal(fabricatedClosureReport.passed, false);
  assert.ok(fabricatedClosureReport.failures.some((f: string) => /Newly closed milestone group 'M17' still has 1 non-PASS consumer obligation/.test(f)));
});

test('VerificationCycleGate: rejects cross-system Office clause F-003-T02 in E_final, lost prior ID from B, or net-new delta < 163', () => {
  const withIllegalF003 = [
    ...EXPLICIT_DIRECT_REQUIREMENT_ENTRIES,
    {
      ...EXPLICIT_DIRECT_REQUIREMENT_ENTRIES[0],
      acceptanceId: 'F-003-T02',
    },
  ];
  const illegalConflictReport = evaluateCycleProgress({
    registryEntries: withIllegalF003,
  });
  assert.equal(illegalConflictReport.passed, false);
  assert.ok(
    illegalConflictReport.failures.some((f: string) =>
      /Cross-system\/Office-only scope conflict 'F-003-T02'|Office CMS banner administration clause 'F-003-T02'/.test(f)
    )
  );

  // Drop one frozen B ID (e.g., F-001-T01)
  const droppedBEntries = EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.filter((e) => e.acceptanceId !== 'F-001-T01');
  const lostBReport = evaluateCycleProgress({
    registryEntries: droppedBEntries,
  });
  assert.equal(lostBReport.passed, false);
  assert.ok(lostBReport.failures.some((f: string) => /Lost 1 valid frozen baseline ID\(s\) from B: F-001-T01/.test(f)));

  // Truncate newOutsideR so net-new delta is below 163
  const truncatedEntries = EXPLICIT_DIRECT_REQUIREMENT_ENTRIES.slice(0, 280 + 160);
  const belowDeltaReport = evaluateCycleProgress({
    registryEntries: truncatedEntries,
  });
  assert.equal(belowDeltaReport.passed, false);
  assert.ok(belowDeltaReport.failures.some((f: string) => /below mandatory floor 163/.test(f)));
});

test('VerificationCycleGate: rejects lost P0 consumer, below-20% O0 closure, stale manifest digest, and mismatched checksums', () => {
  const lostP0List = FROZEN_C0_CONSUMER_OBLIGATIONS.map((c, idx) =>
    idx === 0 ? { ...c, currentStatus: 'FAIL' } : c
  );
  const lostP0Report = evaluateCycleProgress({ consumerObligations: lostP0List });
  assert.equal(lostP0Report.passed, false);
  assert.ok(lostP0Report.failures.some((f: string) => /Lost 1 baseline-passing consumer obligation/.test(f)));

  const lowO0List = FROZEN_C0_CONSUMER_OBLIGATIONS.map((c) =>
    c.baselineStatus === 'OPEN' ? { ...c, currentStatus: 'OPEN' } : c
  );
  const lowO0Report = evaluateCycleProgress({ consumerObligations: lowO0List });
  assert.equal(lowO0Report.passed, false);
  assert.ok(lowO0Report.failures.some((f: string) => /below mandatory 20% floor/.test(f)));

  const staleManifestReport = evaluateCycleProgress({
    evidenceManifest: {
      summary: {
        sourceDigest: '0'.repeat(64),
        directRequirementAssertionCounts: { directMappedRows: 448 },
        independentAcceptanceStatusLabel: '0/813 UNVERIFIED',
      },
    },
  });
  assert.equal(staleManifestReport.passed, false);
  assert.ok(staleManifestReport.failures.some((f: string) => /Manifest sourceDigest .* does not match current sourceDigest/.test(f)));

  // Checksums verification
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sohojkor-cycle-gate-'));
  try {
    const sampleFile = path.join(tmpDir, 'sample.json');
    fs.writeFileSync(sampleFile, '{"ok":true}\n', 'utf8');
    const validHash = crypto.createHash('sha256').update(fs.readFileSync(sampleFile)).digest('hex');
    const goodSums = path.join(tmpDir, 'good.sha256');
    fs.writeFileSync(goodSums, `${validHash}  ${sampleFile}\n`, 'utf8');
    const goodCheck = evaluateCycleProgress({ checksumsPath: goodSums });
    assert.equal(goodCheck.passed, true);

    const badSums = path.join(tmpDir, 'bad.sha256');
    fs.writeFileSync(badSums, `${'f'.repeat(64)}  ${sampleFile}\n`, 'utf8');
    const badCheck = evaluateCycleProgress({ checksumsPath: badSums });
    assert.equal(badCheck.passed, false);
    assert.ok(badCheck.failures.some((f: string) => /Checksum mismatch/.test(f)));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('VerificationCycleGate: runtime gate rejects incomplete executed evidence or failed browser/PDF/viewport checkpoints', () => {
  const incompleteRuntimeReport = evaluateCycleProgress({
    requireExecutedRuntimeGate: true,
    evidenceManifest: {
      summary: {
        sourceDigest: evaluateCycleProgress().baseline.currentSourceDigest,
        directRequirementAssertionCounts: {
          directMappedRows: 448,
          directPass: 447,
          directFail: 0,
          directUnverified: 1,
        },
        executedEvidenceCounts: { pass: 812, fail: 0, unverified: 1 },
        browserCheckpointCounts: { pass: 14, fail: 1, unverified: 0 },
        pdfPrintCheckpointCounts: { pass: 6, fail: 0, unverified: 0 },
        viewportMatrixCheckpointCounts: { passChecks: 7, viewportsVerified: 14 },
        independentAcceptanceStatusLabel: '0/813 UNVERIFIED',
        allRequiredCheckpointsPassed: false,
      },
    },
  });
  assert.equal(incompleteRuntimeReport.passed, false);
  assert.ok(incompleteRuntimeReport.failures.some((f: string) => /Runtime gate requires 813\/813 executed PASS/.test(f)));
  assert.ok(incompleteRuntimeReport.failures.some((f: string) => /Runtime gate requires 448\/448 directPass/.test(f)));
  assert.ok(incompleteRuntimeReport.failures.some((f: string) => /Runtime gate requires 15\/15 browser checkpoints PASS/.test(f)));

  // Ensure frozen sets are exported and consistent
  assert.equal(FROZEN_R_281_IDS.length, 281);
  assert.equal(FROZEN_B_276_IDS.length, 276);
  assert.equal(REPAIRED_EXISTING_R_IDS.length, 7);
  assert.equal(UNRESOLVED_CROSS_SYSTEM_SCOPE_CONFLICTS.length, 5);
});
