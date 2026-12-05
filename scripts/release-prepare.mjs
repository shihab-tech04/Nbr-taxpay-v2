import { execFile as execFileCb, execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFileCb);
import {
  EXPECTED_TIMEZONES,
  computeSourceDigestDetails,
  diffSourceDigestInventories,
  formatDigestInventoryDiff,
  parseTapOrJsonTestReport,
} from './generate-evidence-manifest.mjs';

const ROOT = process.cwd();
const LOCAL_CANDIDATE_FALLBACK_SHA = '0000000000000000000000000000000000000000';

const REQUIRED_CLEAN_CHECKOUT_EXTRA_FILES = [
  'docs/requirements/evidence-manifest.json',
  'docs/requirements/independent-review.json',
];

function walkTestFiles(dir, rootDir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkTestFiles(full, rootDir, acc);
    } else if (/\.test\.(?:ts|tsx)$/.test(entry.name)) {
      acc.push(path.relative(rootDir, full).replace(/\\/g, '/'));
    }
  }
  return acc.sort();
}

export function checkTestRegistration(rootDir = ROOT) {
  const pkgPath = path.join(rootDir, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    throw new Error(`Missing package.json at ${rootDir}`);
  }
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const registered = String(pkg.scripts?.test || '')
    .replace(/^tsx\s+--test\s+/, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const registeredSet = new Set(registered);
  const discovered = walkTestFiles(path.join(rootDir, 'src'), rootDir);
  const discoveredSet = new Set(discovered);

  const missingFromScript = discovered.filter((f) => !registeredSet.has(f));
  if (missingFromScript.length > 0) {
    throw new Error(`Unregistered test file(s) missing from package.json scripts.test: ${missingFromScript.join(', ')}`);
  }
  const missingOnDisk = [...registeredSet].filter((f) => !discoveredSet.has(f));
  if (missingOnDisk.length > 0) {
    throw new Error(`Registered test file(s) in package.json scripts.test missing on disk: ${missingOnDisk.join(', ')}`);
  }
  if (registered.length !== registeredSet.size) {
    throw new Error('Duplicate test file registration detected in package.json scripts.test.');
  }
  return discovered;
}

function extractGitHeadTree(rootDir, destDir) {
  const tarBuf = execFileSync('git', ['-C', rootDir, 'archive', '--format=tar', 'HEAD'], {
    maxBuffer: 128 * 1024 * 1024,
  });
  const tarRes = spawnSync('tar', ['-xf', '-', '-C', destDir], { input: tarBuf, encoding: 'utf8' });
  if (tarRes.status === 0) return;

  const listRaw = execFileSync('git', ['-C', rootDir, 'ls-tree', '-r', '-z', '--name-only', 'HEAD'], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  for (const relPath of listRaw.split('\0').filter(Boolean)) {
    const content = execFileSync('git', ['-C', rootDir, 'show', `HEAD:${relPath}`], {
      maxBuffer: 32 * 1024 * 1024,
    });
    const outAbs = path.join(destDir, relPath);
    fs.mkdirSync(path.dirname(outAbs), { recursive: true });
    fs.writeFileSync(outAbs, content);
  }
}

export function verifyCleanCheckoutEquivalence(
  rootDir = ROOT,
  { checkGitTracked = true, allowUncommitted = false } = {}
) {
  const requiredCritical = [
    'bun.lock',
    'scripts/requirement-assertion-registry.mjs',
    'scripts/generate-evidence-manifest.mjs',
    'docs/requirements/evidence-manifest.json',
    '.github/workflows/citizen-pages.yml',
  ];
  for (const rel of requiredCritical) {
    if (!fs.existsSync(path.join(rootDir, rel))) {
      throw new Error(`Required release file missing on disk: ${rel}`);
    }
  }

  const digestDetails = computeSourceDigestDetails(rootDir);
  const digestFiles = digestDetails.files.map((f) => f.path);

  const manifestPath = path.join(rootDir, 'docs/requirements/evidence-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest?.summary?.sourceDigest !== digestDetails.sourceDigest) {
    const invDiff = Array.isArray(manifest?.sourceDigestInventory)
      ? formatDigestInventoryDiff(diffSourceDigestInventories(manifest.sourceDigestInventory, digestDetails.files))
      : 'unavailable';
    throw new Error(
      `Static manifest sourceDigest mismatch before clean checkout check: manifest=${manifest?.summary?.sourceDigest}, actual=${digestDetails.sourceDigest}, diff=${invDiff}`
    );
  }
  if (Array.isArray(manifest?.sourceDigestInventory)) {
    const invDiff = diffSourceDigestInventories(manifest.sourceDigestInventory, digestDetails.files);
    if (!invDiff.identical) {
      throw new Error(`Static manifest sourceDigestInventory mismatch: ${formatDigestInventoryDiff(invDiff)}`);
    }
  }
  if (manifest?.summary?.executedRunMetadata !== null) {
    throw new Error('Static committed docs/requirements/evidence-manifest.json must keep executedRunMetadata=null.');
  }

  let gitTrackedSet = null;
  let stagedVerified = false;
  let headVerified = false;
  const hasGitDir = checkGitTracked && fs.existsSync(path.join(rootDir, '.git'));
  const tempDirsToClean = [];

  try {
    if (hasGitDir) {
      const lsRaw = execFileSync('git', ['-C', rootDir, 'ls-files'], { encoding: 'utf8' });
      gitTrackedSet = new Set(lsRaw.split(/\r?\n/).filter(Boolean));
      const untrackedDigestFiles = digestFiles.filter((f) => !gitTrackedSet.has(f));
      if (untrackedDigestFiles.length > 0) {
        throw new Error(`Untracked digest-bearing file(s) omitted from git index: ${untrackedDigestFiles.join(', ')}`);
      }
      if (!gitTrackedSet.has('docs/requirements/evidence-manifest.json')) {
        throw new Error('Generated docs/requirements/evidence-manifest.json is not tracked by git.');
      }

      const stagedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sohojkor-git-staged-'));
      tempDirsToClean.push(stagedDir);
      execFileSync('git', ['-C', rootDir, 'checkout-index', '--all', '--force', `--prefix=${stagedDir}${path.sep}`]);
      const stagedDetails = computeSourceDigestDetails(stagedDir);
      const stagedDiff = diffSourceDigestInventories(digestDetails.files, stagedDetails.files);
      if (!stagedDiff.identical && !allowUncommitted) {
        throw new Error(
          `Git staged index differs from working tree source digest (${stagedDetails.sourceDigest} != ${digestDetails.sourceDigest}): ${formatDigestInventoryDiff(stagedDiff)}`
        );
      }
      if (fs.existsSync(path.join(stagedDir, 'docs/requirements/acceptance.csv'))) {
        execFileSync(process.execPath, ['scripts/generate-evidence-manifest.mjs', '--check'], {
          cwd: stagedDir,
          stdio: 'pipe',
        });
      } else {
        const stagedManifest = JSON.parse(
          fs.readFileSync(path.join(stagedDir, 'docs/requirements/evidence-manifest.json'), 'utf8')
        );
        if (stagedManifest?.summary?.sourceDigest !== stagedDetails.sourceDigest) {
          throw new Error(
            `Git staged index manifest is stale (manifest=${stagedManifest?.summary?.sourceDigest}, staged=${stagedDetails.sourceDigest})`
          );
        }
      }
      stagedVerified = true;

      let hasHead = false;
      try {
        execFileSync('git', ['-C', rootDir, 'rev-parse', '--verify', 'HEAD^{tree}'], { stdio: 'ignore' });
        hasHead = true;
      } catch {
        hasHead = false;
      }
      if (hasHead) {
        const headDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sohojkor-git-head-'));
        tempDirsToClean.push(headDir);
        extractGitHeadTree(rootDir, headDir);
        const headDetails = computeSourceDigestDetails(headDir);
        const headDiff = diffSourceDigestInventories(digestDetails.files, headDetails.files);
        if (!headDiff.identical && !allowUncommitted) {
          throw new Error(
            `Git committed HEAD differs from working tree source digest (${headDetails.sourceDigest} != ${digestDetails.sourceDigest}): ${formatDigestInventoryDiff(headDiff)}`
          );
        }
        if (fs.existsSync(path.join(headDir, 'docs/requirements/acceptance.csv'))) {
          execFileSync(process.execPath, ['scripts/generate-evidence-manifest.mjs', '--check'], {
            cwd: headDir,
            stdio: 'pipe',
          });
        } else {
          const headManifest = JSON.parse(
            fs.readFileSync(path.join(headDir, 'docs/requirements/evidence-manifest.json'), 'utf8')
          );
          if (headManifest?.summary?.sourceDigest !== headDetails.sourceDigest) {
            throw new Error(
              `Git committed HEAD manifest is stale (manifest=${headManifest?.summary?.sourceDigest}, head=${headDetails.sourceDigest})`
            );
          }
        }
        headVerified = true;
      }
    }

    const cleanDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sohojkor-clean-checkout-verify-'));
    tempDirsToClean.push(cleanDir);
    const filesToStage = [...new Set([...digestFiles, ...REQUIRED_CLEAN_CHECKOUT_EXTRA_FILES])];
    for (const relPath of filesToStage) {
      const srcAbs = path.join(rootDir, relPath);
      if (!fs.existsSync(srcAbs)) {
        throw new Error(`Required file missing during clean-checkout staging: ${relPath}`);
      }
      const destAbs = path.join(cleanDir, relPath);
      fs.mkdirSync(path.dirname(destAbs), { recursive: true });
      fs.copyFileSync(srcAbs, destAbs);
    }

    const cleanDetails = computeSourceDigestDetails(cleanDir);
    if (cleanDetails.sourceDigest !== digestDetails.sourceDigest) {
      const cleanDiff = formatDigestInventoryDiff(
        diffSourceDigestInventories(digestDetails.files, cleanDetails.files)
      );
      throw new Error(
        `Clean-checkout sourceDigest mismatch: source=${digestDetails.sourceDigest}, clean=${cleanDetails.sourceDigest}, diff=${cleanDiff}`
      );
    }
    execFileSync(process.execPath, ['scripts/generate-evidence-manifest.mjs', '--check'], {
      cwd: cleanDir,
      stdio: 'pipe',
    });

    return {
      ok: true,
      sourceDigest: digestDetails.sourceDigest,
      digestFileCount: digestDetails.fileCount,
      gitChecked: Boolean(gitTrackedSet),
      stagedVerified,
      headVerified,
    };
  } finally {
    for (const dir of tempDirsToClean) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
}

function runCommand(cmd, args, { cwd = ROOT, env = process.env, capture = false } = {}) {
  return execFileSync(cmd, args, {
    cwd,
    env,
    encoding: 'utf8',
    stdio: capture ? 'pipe' : 'inherit',
  });
}

function parseCliArgs(argv) {
  const opts = {
    verifyOnly: false,
    runBrowser: false,
    skipCleanCheckout: false,
    allowUncommitted: false,
    sourceSha: process.env.GITHUB_SHA || process.env.SOURCE_SHA || LOCAL_CANDIDATE_FALLBACK_SHA,
  };
  for (const arg of argv) {
    if (arg === '--verify-only') opts.verifyOnly = true;
    else if (arg === '--run-browser') opts.runBrowser = true;
    else if (arg === '--skip-clean-checkout') opts.skipCleanCheckout = true;
    else if (arg === '--allow-uncommitted') opts.allowUncommitted = true;
    else if (arg.startsWith('--source-sha=')) opts.sourceSha = arg.slice('--source-sha='.length) || opts.sourceSha;
    else throw new Error(`Unknown CLI option for release:prepare: ${arg}`);
  }
  return opts;
}

async function runAllTests4Timezones(rootDir, testFiles, sourceSha, sourceDigest, tapOutPath) {
  const tsxBin = path.join(rootDir, 'node_modules/.bin/tsx');
  if (!fs.existsSync(tsxBin)) {
    throw new Error('Missing node_modules/.bin/tsx; run bun install --frozen-lockfile first.');
  }
  const tzOutputs = await Promise.all(
    EXPECTED_TIMEZONES.map(async (tz) => {
      const tzChunks = [`# timezone: ${tz}\n`];
      for (const tf of testFiles) {
        tzChunks.push(`# testFile: ${tf}\n`);
        const { stdout } = await execFileAsync(tsxBin, ['--test', '--test-reporter=tap', tf], {
          cwd: rootDir,
          env: { ...process.env, TZ: tz },
          maxBuffer: 32 * 1024 * 1024,
        });
        tzChunks.push(stdout.endsWith('\n') ? stdout : `${stdout}\n`);
      }
      return tzChunks.join('');
    })
  );
  const combined = [`# sourceSha: ${sourceSha}\n`, `# sourceDigest: ${sourceDigest}\n`, ...tzOutputs].join('');
  fs.writeFileSync(tapOutPath, combined, 'utf8');
  const parsed = parseTapOrJsonTestReport(combined);
  if (parsed.hasSkippedOrTodo) throw new Error('Release test suite contains skipped or TODO tests.');
  if (parsed.hasDuplicateTestTitles) throw new Error('Release test suite contains duplicate test titles in a timezone.');
  if (parsed.hasIncompleteTapPlan) throw new Error(`Incomplete TAP plan detected: ${parsed.incompletePlans.join('; ')}`);
  if (parsed.hasBailOut) throw new Error('TAP Bail out! detected during test run.');
  if (parsed.hasNestedFailures) throw new Error('Nested subtest failure detected in TAP output.');
  return { totalQualifiedTests: parsed.byQualifiedTest.size, tapOutPath };
}

function buildAndVerifyPagesDist(rootDir, sourceSha) {
  const viteBin = path.join(rootDir, 'node_modules/.bin/vite');
  runCommand(viteBin, ['build', '--base=/Nbr-taxpay-v2/'], {
    cwd: rootDir,
    env: { ...process.env, NODE_ENV: 'production' },
  });
  const distDir = path.join(rootDir, 'dist');
  fs.rmSync(path.join(distDir, 'assets/aistudio'), { recursive: true, force: true });
  fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');
  fs.writeFileSync(path.join(distDir, 'version.txt'), `${sourceSha}\n`, 'utf8');
  const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  if (!indexHtml.includes('/Nbr-taxpay-v2/assets/') || indexHtml.includes('/src/main.tsx')) {
    throw new Error('Compiled dist/index.html failed base-path production asset verification.');
  }
  if (fs.existsSync(path.join(distDir, 'scripts/ci-harness.html'))) {
    throw new Error('Test harness leaked into dist/scripts/ci-harness.html.');
  }
}

async function runBrowserAndRuntimeGate(rootDir, sourceSha, sourceDigest, existingTapPath = null) {
  const runDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sohojkor-release-run-'));
  const webRoot = path.join(runDir, 'web');
  const subDir = path.join(webRoot, 'Nbr-taxpay-v2');
  fs.mkdirSync(subDir, { recursive: true });
  fs.cpSync(path.join(rootDir, 'dist'), subDir, { recursive: true });

  const { spawn } = await import('node:child_process');
  const httpServer = spawn('python3', ['-m', 'http.server', '4173', '--bind', '127.0.0.1', '--directory', webRoot], {
    stdio: 'ignore',
  });
  try {
    for (let i = 0; i < 20; i += 1) {
      try {
        const res = await fetch('http://127.0.0.1:4173/Nbr-taxpay-v2/');
        if (res.ok) break;
      } catch {
        // Wait for server startup
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    runCommand(process.execPath, ['scripts/pages-smoke.cjs'], { cwd: rootDir });
  } finally {
    httpServer.kill('SIGTERM');
  }

  const tapPath = path.join(runDir, 'unit-test-evidence.tap');
  const browserJson = path.join(runDir, 'browser-evidence.json');
  const pdfJson = path.join(runDir, 'pdf-print-evidence.json');
  const viewportJson = path.join(runDir, 'viewport-matrix-evidence.json');
  const runtimeManifest = path.join(runDir, 'evidence-manifest-run.json');
  const testFiles = checkTestRegistration(rootDir);

  if (existingTapPath && fs.existsSync(existingTapPath)) {
    fs.copyFileSync(existingTapPath, tapPath);
  } else {
    await runAllTests4Timezones(rootDir, testFiles, sourceSha, sourceDigest, tapPath);
  }
  runCommand(process.execPath, [
    'scripts/ci-interactive-browser.cjs',
    `--source-sha=${sourceSha}`,
    `--source-digest=${sourceDigest}`,
    `--json-out=${browserJson}`,
  ], { cwd: rootDir });
  runCommand(process.execPath, [
    'scripts/ci-pdf-print-verification.cjs',
    `--source-sha=${sourceSha}`,
    `--source-digest=${sourceDigest}`,
    `--json-out=${pdfJson}`,
  ], { cwd: rootDir });
  runCommand(process.execPath, [
    'scripts/ci-viewport-matrix.cjs',
    `--source-sha=${sourceSha}`,
    `--source-digest=${sourceDigest}`,
    `--json-out=${viewportJson}`,
  ], { cwd: rootDir });

  runCommand(process.execPath, [
    'scripts/generate-evidence-manifest.mjs',
    `--test-report=${tapPath}`,
    `--browser-report=${browserJson}`,
    `--pdf-print-report=${pdfJson}`,
    `--viewport-report=${viewportJson}`,
    `--source-sha=${sourceSha}`,
    `--source-digest=${sourceDigest}`,
    '--ci-run=local-release-prepare',
    '--ci-job=release-prepare',
    `--out=${runtimeManifest}`,
  ], { cwd: rootDir });

  runCommand(process.execPath, [
    'scripts/generate-evidence-manifest.mjs',
    `--verify-release-gate=${runtimeManifest}`,
    `--source-sha=${sourceSha}`,
    `--source-digest=${sourceDigest}`,
  ], { cwd: rootDir });

  return runDir;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  console.log('1/7 Verifying architecture, token drift, and test registration...');
  const testFiles = checkTestRegistration(ROOT);
  runCommand(process.execPath, ['scripts/arch-check.mjs']);
  runCommand(process.execPath, ['scripts/sync-design-tokens.mjs', '--check']);

  if (!opts.verifyOnly) {
    console.log('2/7 Regenerating deterministic static evidence manifest BEFORE checks/tests...');
    runCommand(process.execPath, ['scripts/generate-evidence-manifest.mjs']);
  } else {
    console.log('2/7 Skipping static manifest regeneration (--verify-only)...');
  }

  console.log('3/7 Verifying committed static evidence manifest freshness (--check)...');
  runCommand(process.execPath, ['scripts/generate-evidence-manifest.mjs', '--check']);

  const digestDetails = computeSourceDigestDetails(ROOT);
  if (!opts.skipCleanCheckout) {
    console.log('4/7 Verifying clean-checkout equivalence (omitted/untracked, staged & committed git tree)...');
    const cleanCheck = verifyCleanCheckoutEquivalence(ROOT, { allowUncommitted: opts.allowUncommitted });
    console.log(
      `Clean-checkout equivalence PASS (${cleanCheck.digestFileCount} digest files, staged=${cleanCheck.stagedVerified}, head=${cleanCheck.headVerified}, digest=${cleanCheck.sourceDigest.slice(0, 12)}...)`
    );
  }

  console.log('5/7 Running TypeScript typecheck and ESLint...');
  runCommand(path.join(ROOT, 'node_modules/.bin/tsc'), ['--noEmit']);
  runCommand(path.join(ROOT, 'node_modules/.bin/eslint'), ['.']);

  console.log(`6/7 Running ${testFiles.length} registered test files across ${EXPECTED_TIMEZONES.length} timezones...`);
  const tmpTap = path.join(os.tmpdir(), `sohojkor-unit-${Date.now()}.tap`);
  try {
    const tapSummary = await runAllTests4Timezones(ROOT, testFiles, opts.sourceSha, digestDetails.sourceDigest, tmpTap);
    console.log(`4-TZ unit suite PASS (${tapSummary.totalQualifiedTests} unique qualified tests, 0 skips, 0 nested/plan errors)`);

    console.log('7/7 Building and verifying production Pages bundle...');
    buildAndVerifyPagesDist(ROOT, opts.sourceSha);

    if (opts.runBrowser) {
      console.log('Running browser smoke, interactive checkpoints, PDF/Print raster, 14-viewport matrix & runtime release gate...');
      const runDir = await runBrowserAndRuntimeGate(ROOT, opts.sourceSha, digestDetails.sourceDigest, tmpTap);
      console.log(`Runtime SHA-bound evidence gate PASS (artifacts preserved in ${runDir})`);
    }
  } finally {
    fs.rmSync(tmpTap, { force: true });
  }

  console.log(
    JSON.stringify({
      status: 'RELEASE_PREPARE_PASS',
      staticManifest: 'docs/requirements/evidence-manifest.json (executedRunMetadata=null)',
      sourceDigest: digestDetails.sourceDigest,
      digestFileCount: digestDetails.fileCount,
      runtimeBrowserGateExecuted: opts.runBrowser,
      note: 'Local preparation complete. Remote GitHub Actions CI requires pushing committed tree including docs/requirements/evidence-manifest.json.',
    })
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
