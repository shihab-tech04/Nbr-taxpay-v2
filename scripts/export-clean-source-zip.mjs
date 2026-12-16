import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { computeSourceDigest } from './generate-evidence-manifest.mjs';

const ROOT = process.cwd();
const DEFAULT_OUT_ZIP = path.join(ROOT, 'reports/clean-export/sohojkor-v2-clean-source.zip');
const DEFAULT_OUT_REPORT = path.join(ROOT, 'reports/clean-export/export-verification.json');

const EXPECTED_BUN_LOCK_SHA256 = '38c726ecdac0be1fd827449530b2542be07e02bcf2b7e2d4df6e310c7555369c';
const EXPECTED_BUN_LOCK_BYTES = 90227;
const REQUIRED_EVIDENCE_FILES = [
  'reports/ci-verify/unit-test-evidence.tap',
  'reports/ci-verify/browser-evidence.json',
  'reports/ci-verify/pdf-print-evidence.json',
  'reports/ci-verify/viewport-matrix-evidence.json',
  'reports/ci-verify/evidence-manifest-run.json',
  'reports/ci-verify/cycle-gate-report.json',
  'reports/ci-verify/reconciliation-813-run.json',
  'reports/ci-verify/evidence-SHA256SUMS',
];

const EXCLUDED_TOP_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.git',
  '.playwright-cli',
  '.aistudio',
  '.aistudio-verify',
]);

const EXCLUDED_PREFIXES = [
  'public/assets/aistudio/',
  'public/assets/',
  'reports/browser-failures/',
  'reports/clean-export/',
];

const EXCLUDED_FILE_PATTERN = /(?:^|\/)(?:\.DS_Store|\.env(?!\.example$).*|package-lock\.json|.*\.(?:log|tmp|bak|orig|swp|zip))$/i;

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha256File(absPath) {
  return sha256Buffer(fs.readFileSync(absPath));
}

function collectCleanTreeFiles(rootDir = ROOT) {
  const files = [];
  const walk = (dirPath) => {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        if (EXCLUDED_TOP_DIRS.has(entry.name)) continue;
        if (EXCLUDED_PREFIXES.some((prefix) => `${relPath}/`.startsWith(prefix))) continue;
        walk(fullPath);
      } else if (entry.isFile()) {
        if (EXCLUDED_PREFIXES.some((prefix) => relPath.startsWith(prefix))) continue;
        if (EXCLUDED_FILE_PATTERN.test(relPath)) continue;
        files.push(relPath);
      }
    }
  };
  walk(rootDir);
  return files;
}

function buildZipViaPython(rootDir, outZipPath, relFiles) {
  fs.mkdirSync(path.dirname(outZipPath), { recursive: true });
  if (fs.existsSync(outZipPath)) fs.unlinkSync(outZipPath);
  const manifestInput = JSON.stringify({ rootDir, outZipPath, relFiles });
  const pyCode = `
import json, os, sys, zipfile
payload = json.loads(sys.stdin.read())
root = payload['rootDir']
out_zip = payload['outZipPath']
with zipfile.ZipFile(out_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for rel in payload['relFiles']:
        zf.write(os.path.join(root, rel), arcname=rel)
`;
  execFileSync('python3', ['-c', pyCode], { input: manifestInput, stdio: ['pipe', 'inherit', 'inherit'] });
}

function verifyReopenedZipViaPython(outZipPath) {
  const pyCode = `
import hashlib, json, sys, zipfile
out_zip = sys.argv[1]
entries = []
with zipfile.ZipFile(out_zip, 'r') as zf:
    bad = zf.testzip()
    if bad is not None:
        raise RuntimeError(f'CRC failure in zip entry: {bad}')
    for info in zf.infolist():
        if info.is_dir():
            continue
        data = zf.read(info.filename)
        entries.append({
            'path': info.filename,
            'bytes': len(data),
            'sha256': hashlib.sha256(data).hexdigest(),
        })
print(json.dumps(entries))
`;
  const raw = execFileSync('python3', ['-c', pyCode, outZipPath], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return JSON.parse(raw);
}

function parseChecksumFile(content) {
  const map = new Map();
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = line.match(/^([a-f0-9]{64})\s+\*?(.+)$/);
    if (!match) throw new Error(`Invalid checksum line in evidence-SHA256SUMS: ${line}`);
    map.set(match[2].trim(), match[1]);
  }
  return map;
}

function main() {
  const relFiles = collectCleanTreeFiles(ROOT);
  const workspaceDigest = computeSourceDigest(ROOT);

  // Guard workspace public/ before archiving
  const workspacePublicPromptLeaks = relFiles.filter(
    (p) => p.startsWith('public/assets/aistudio/') || (p.startsWith('public/') && /\.txt$/i.test(p))
  );
  if (workspacePublicPromptLeaks.length > 0) {
    throw new Error(`Workspace public/ still contains prompt leaks: ${workspacePublicPromptLeaks.join(', ')}`);
  }

  buildZipViaPython(ROOT, DEFAULT_OUT_ZIP, relFiles);
  const reopenedEntries = verifyReopenedZipViaPython(DEFAULT_OUT_ZIP);
  const entryMap = new Map(reopenedEntries.map((e) => [e.path, e]));

  // 1. Inspect EVERY public/ entry in reopened ZIP
  const publicEntries = reopenedEntries.filter((e) => e.path.startsWith('public/'));
  const leakedPublicEntries = publicEntries.filter(
    (e) =>
      e.path.startsWith('public/assets/aistudio/') ||
      /\.txt$/i.test(e.path) ||
      /Master_Rev\d+/i.test(e.path)
  );
  if (leakedPublicEntries.length > 0) {
    throw new Error(`Reopened ZIP contains forbidden public/ entries: ${leakedPublicEntries.map((e) => e.path).join(', ')}`);
  }

  // 2. Verify zero credentials/build/workspace junk anywhere in reopened ZIP
  const junkEntries = reopenedEntries.filter(
    (e) =>
      e.path.startsWith('dist/') ||
      e.path.startsWith('node_modules/') ||
      e.path.startsWith('.playwright-cli/') ||
      e.path.startsWith('.aistudio/') ||
      e.path.startsWith('.aistudio-verify/') ||
      e.path.startsWith('reports/browser-failures/') ||
      /(?:^|\/)\.env(?!\.example$)/.test(e.path) ||
      /(?:^|\/)package-lock\.json$/i.test(e.path) ||
      /\.zip$/i.test(e.path) ||
      /public\/assets\/aistudio\//.test(e.path)
  );
  if (junkEntries.length > 0) {
    throw new Error(`Reopened ZIP contains forbidden build/workspace/secret entries: ${junkEntries.map((e) => e.path).join(', ')}`);
  }

  // 3. Verify exact bun.lock bytes & SHA-256 inside reopened ZIP
  const bunLockEntry = entryMap.get('bun.lock');
  if (!bunLockEntry || bunLockEntry.bytes !== EXPECTED_BUN_LOCK_BYTES || bunLockEntry.sha256 !== EXPECTED_BUN_LOCK_SHA256) {
    throw new Error(`Reopened ZIP bun.lock mismatch: ${JSON.stringify(bunLockEntry)}`);
  }

  // 4. Verify all 7 raw evidence files + evidence-SHA256SUMS inside reopened ZIP match checksums & workspace
  for (const evPath of REQUIRED_EVIDENCE_FILES) {
    const zEntry = entryMap.get(evPath);
    if (!zEntry) throw new Error(`Reopened ZIP missing required evidence artifact: ${evPath}`);
    const wsHash = sha256File(path.join(ROOT, evPath));
    if (zEntry.sha256 !== wsHash) {
      throw new Error(`Reopened ZIP evidence hash mismatch for ${evPath}: zip=${zEntry.sha256} ws=${wsHash}`);
    }
  }
  const sumsText = fs.readFileSync(path.join(ROOT, 'reports/ci-verify/evidence-SHA256SUMS'), 'utf8');
  const sumsMap = parseChecksumFile(sumsText);
  if (sumsMap.size !== 7) {
    throw new Error(`Expected 7 entries in evidence-SHA256SUMS, got ${sumsMap.size}`);
  }
  for (const [fileName, expectedHash] of sumsMap.entries()) {
    const zEntry = entryMap.get(`reports/ci-verify/${fileName}`);
    if (!zEntry || zEntry.sha256 !== expectedHash) {
      throw new Error(`Reopened ZIP evidence-SHA256SUMS mismatch for ${fileName}`);
    }
  }

  // 5. Verify exact 1:1 file membership & hashes against clean workspace tree
  if (reopenedEntries.length !== relFiles.length) {
    throw new Error(`Reopened ZIP count mismatch: zip=${reopenedEntries.length} tree=${relFiles.length}`);
  }
  for (const rel of relFiles) {
    const zEntry = entryMap.get(rel);
    const wsHash = sha256File(path.join(ROOT, rel));
    if (!zEntry || zEntry.sha256 !== wsHash) {
      throw new Error(`Reopened ZIP content mismatch for ${rel}`);
    }
  }

  const zipStat = fs.statSync(DEFAULT_OUT_ZIP);
  const zipSha256 = sha256File(DEFAULT_OUT_ZIP);
  const report = {
    schemaVersion: '1.0.0',
    generatedAt: new Date().toISOString(),
    sourceDigest: workspaceDigest,
    archivePath: path.relative(ROOT, DEFAULT_OUT_ZIP).replace(/\\/g, '/'),
    archiveBytes: zipStat.size,
    archiveSha256: zipSha256,
    crcCheckPassed: true,
    totalArchivedFiles: reopenedEntries.length,
    publicEntriesCount: publicEntries.length,
    publicEntries: publicEntries.map((e) => e.path),
    forbiddenPublicLeaks: 0,
    forbiddenWorkspaceOrSecretLeaks: 0,
    bunLockVerified: true,
    bunLockBytes: bunLockEntry.bytes,
    bunLockSha256: bunLockEntry.sha256,
    evidenceArtifactsVerified: Object.fromEntries(
      REQUIRED_EVIDENCE_FILES.map((p) => [p, { bytes: entryMap.get(p).bytes, sha256: entryMap.get(p).sha256 }])
    ),
  };

  fs.writeFileSync(DEFAULT_OUT_REPORT, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(
    `CLEAN_SOURCE_ZIP_VERIFIED: files=${report.totalArchivedFiles} publicEntries=${report.publicEntriesCount} leaks=0 evidence=7+sums sha256=${zipSha256}`
  );
}

main();
