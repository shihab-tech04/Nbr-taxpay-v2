# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — **Rev48 Final Complete: Original CMS Authority Separation (V1 PR #1241) & Full V1 Parity** · Canonical `evidence-manifest.json` `sourceDigest`: `204796118ed669fbee03b21af4ce0e2e95a97bcb8098c4b051d8588e843a9835` · Synchronized with authoritative V2 Main (`a65d3e1baff0e64e6dd01d547962c07c329293a8`) and Taxpayer V1 (`faad16e8af05255a0a8efc3eb147a58028a934b9`, PR `#1241`). Preserves `.github/workflows/citizen-pages.yml` and `bun.lock` (`90,227` bytes, SHA-256 `38c726ecdac0be1fd827449530b2542be07e02bcf2b7e2d4df6e310c7555369c`) untouched, `GEMINI.md` Rule 1 backend freeze, Nadia exclusion, and immutable Master v4 denominators (`1,396` total = `813` UI [incl. `60` doc subset] + `363` SQL/API + `180` Office + `40` proposal; independent human review remains `0/813 UNVERIFIED`).

## RELEASE OWNER HANDOFF — EXACT `.github/workflows/citizen-pages.yml` ENV DIFF
Because `.github/workflows/citizen-pages.yml` is intentionally untouched by the Citizen frontend workspace, apply the following exact environment additions when integrating Rev48 onto GitHub `main`:
- Keep `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` pointing to the business backend (`https://gmuhitmaynfhipcvbvkh.supabase.co`).
- In **`Build Pages assets`**:
  ```yaml
  VITE_TAXPAY_CMS_SUPABASE_URL: 'https://eyqhoavnitkrajvyqvxn.supabase.co'
  VITE_TAXPAY_CMS_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_ZRyWCWCOWBmsg7b9qTseUg_CFlhl3Id'
  VITE_CMS_PUBLICATION_NOTICES: 'true'
  ```
- In **`Smoke test compiled application at Pages path`**:
  ```yaml
  EXPECTED_PUBLIC_CMS_SUPABASE_URL: 'https://eyqhoavnitkrajvyqvxn.supabase.co'
  EXPECTED_PUBLIC_CMS_SUPABASE_KEY: 'sb_publishable_ZRyWCWCOWBmsg7b9qTseUg_CFlhl3Id'
  ```

## FULL REV48 VERIFICATION (`sourceDigest`: `204796118ed669fbee03b21af4ce0e2e95a97bcb8098c4b051d8588e843a9835`)
- `npm run preflight`: PASS (`0` `arch:check` violations across `554` TS files `<= 200` lines, design tokens PASS, `evidence-manifest.json --check` PASS, `verify-cycle-progress.mjs --no-write` PASS, `0` type/lint errors or warnings).
- `reports/ci-verify/unit-test-evidence.tap` (`aa0e81d9809524c436a5c5373ee4a5d0f71cf1e2ea467f8409996a8a956e4ff7`): `4,288/4,288` PASS across 4 TZs (`1,072 × 4` in `UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`, `0` fail, `0` skip).
- `reports/ci-verify/browser-evidence.json` (`7123cf196debee7c48b901269fbedfc6fb1b6b75e657ff4671307e51fe4bae56`): `15/15` PASS, `33/33` `consumerProofs` PASS, `0` console errors.
- `reports/ci-verify/pdf-print-evidence.json` (`64dba0008d970dbd1f7a2d5836222c7e2bae7cf999ce850e3716a2a4752811cf`): `6/6` PASS (Ghostscript + Chromium).
- `reports/ci-verify/viewport-matrix-evidence.json` (`7d40aa1ba2b605cbdcbc9f4d79537c80a786f818529bc863cdccbe14609c5f21`): `14` viewports, `7/7` PASS, `0` overflow, `0` console errors.
- `reports/ci-verify/evidence-manifest-run.json` (`a3448ac7ea24c82627716efe4f5d9218ca270ec98f73243d1abf56d25876eaed`): `RELEASE_EVIDENCE_GATE: PASS` (`813/813` mapped UI, `810/810` direct, `0/813 UNVERIFIED` independent review).
- `reports/ci-verify/reconciliation-813-run.json` (`387ab2f4c386eea06a240919b1500f5252b70145f04c800b26ae9392c1071ae2`): `810 FRONTEND_PASS`, `0 FRONTEND_OPEN`, `3 EXTERNAL_ONLY`, `69` composite external, `60/60` doc subset, `c04RawBypasses: 0`.
- `reports/ci-verify/cycle-gate-report.json` (`205abdc8cb453166a00449634cb73abf95e7359aa08eaa83e5e328df9de2e25b`): `candidateEngineeringChecksPassed: true`, `perConsumerProofsPassed: true`, `20/21` `C0`, `["M15","M16","M17"]` closed, honest external blockers preserved.
- `reports/ci-verify/evidence-SHA256SUMS` (`47416d4c3f926c1192c84131e97c29ea3fdebf907d61697aa98d4f140543b846`): `sha256sum -c` `7/7 OK`.
- Connected production Pages build (`--base=/Nbr-taxpay-v2/`, `VITE_SUPABASE_DISABLED=false`, `VITE_TAXPAY_CMS_SUPABASE_URL=https://eyqhoavnitkrajvyqvxn.supabase.co`, `VITE_CMS_PUBLICATION_NOTICES=true`) + `scripts/pages-smoke.cjs` PASS: verified live Original CMS banner & logo GET responses on `https://eyqhoavnitkrajvyqvxn.supabase.co` with `0` business-DB CMS reads on `gmuhitmaynfhipcvbvkh.supabase.co`.
- Clean-source ZIP export (`scripts/export-clean-source-zip.mjs`): PASS (`0` junk leaks, `bun.lock` exact match, `7+sums` verified).

## GENUINE EXTERNAL CONSTRAINTS OUTSIDE SANDBOX CREDENTIALS / BACKEND FREEZE
1. **M18 `6/6` Live Office -> Original Supabase -> Citizen Publication (`C0-M18-06`, required by A12 for 4th closed milestone group)**: No Office/Supabase admin write credentials in sandbox and backend/Office mutations are frozen (`GEMINI.md` Rule 1).
2. **M19 Canonical `UC01–UC125` Catalogue & PO `T02` Sign-Off**: No Google Drive access in sandbox; both V2 & V1 repos contain `0/125` `UC01–UC125` definitions.
3. **Connected SQL/API (`363` + `69` Composite + `3` `F-003-T01..03`)**: Frozen under `GEMINI.md` Rule 1; no `supabase`/`psql` CLI or DB credentials in sandbox.
4. **Independent Human Functional Acceptance (`0/813 UNVERIFIED`)**: Must be certified by an independent human reviewer, not self-certified.
5. **GitHub Push/Merge, PR #20 Reconciliation, Off-GitHub Git Backup, Live Pages Deploy & Live URL Verification**: No `.git` repository, `GH_TOKEN`/`GITHUB_TOKEN`, or Google Drive credentials exist inside this sandbox; integrate via the verified clean-source ZIP export (`reports/clean-export/sohojkor-v2-clean-source.zip`).





