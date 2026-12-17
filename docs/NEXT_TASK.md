# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — **Rev50 Final Complete: V1 Home2 Banner & Slider2 CMS Contract Parity, Lazy Dialogs & Fresh Executed Evidence Closure** · Canonical `evidence-manifest.json` `sourceDigest`: `e2a14d57b43912c03e013db0663b1ba5859b973cebde440722bbb4336759a187` · Synchronized with authoritative V2 Main (`d9bbed5f13a1cc84b1e32035a55b8fb1e76da5e6`, CI #291) and Taxpayer V1 (`7827ba63bf49445035f21481b9fd015d42b437a3`, Home2 Banner CMS Contract). Preserves `.github/workflows/citizen-pages.yml` and `bun.lock` (`90,227` bytes, SHA-256 `38c726ecdac0be1fd827449530b2542be07e02bcf2b7e2d4df6e310c7555369c`) untouched, `GEMINI.md` Rule 1 backend freeze, Nadia exclusion, and immutable Master v4 denominators (`1,396` total = `813` UI [incl. `60` doc subset] + `363` SQL/API + `180` Office + `40` proposal; independent human review remains `0/813 UNVERIFIED`).

## RELEASE OWNER HANDOFF — EXACT `.github/workflows/citizen-pages.yml` ENV DIFF
Because `.github/workflows/citizen-pages.yml` is intentionally untouched by the Citizen frontend workspace, apply the following exact environment additions when integrating onto GitHub `main` (if not already applied):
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

## FULL REV50 VERIFICATION (`sourceDigest`: `e2a14d57b43912c03e013db0663b1ba5859b973cebde440722bbb4336759a187`)
- `npm run preflight`: PASS (`0` `arch:check` violations across `555` TS files `<= 200` lines, design tokens PASS, `evidence-manifest.json --check` PASS, `verify-cycle-progress.mjs --no-write` PASS, `0` type/lint errors or warnings).
- `reports/ci-verify/unit-test-evidence.tap` (`39048ce3e21a3e7ac2d391c66f1f161b9b908a53a436c0826ffa2b69271f9b24`): `4,296/4,296` PASS across 4 TZs (`1,074 × 4` in `UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`, `0` fail, `0` skip).
- `reports/ci-verify/browser-evidence.json` (`5fedb1e9d59387a7159f315d48d53898ecd4b270677f8c6127d31f48888eeb34`): `15/15` PASS, `33/33` `consumerProofs` PASS, `0` console errors.
- `reports/ci-verify/pdf-print-evidence.json` (`9cf19de198d04f87832a1d42f705849385652842b23547ec0c1efba168500d12`): `6/6` PASS (Ghostscript + Chromium).
- `reports/ci-verify/viewport-matrix-evidence.json` (`23ad1888e055c68f7a00d8c3e27068fa2d6018455474b7b3218298cb77a45193`): `14` viewports, `7/7` PASS, `0` overflow, `0` console errors.
- `reports/ci-verify/evidence-manifest-run.json` (`93cc3b2ada43bbb2ffc428db8064f296cb401115e7b92bf698e6d307d35244d7`): `RELEASE_EVIDENCE_GATE: PASS` (`813/813` mapped UI, `810/810` direct PASS, `0/813 UNVERIFIED` independent review).
- `reports/ci-verify/reconciliation-813-run.json` (`77dc5a947c74c91441fecbe338463f90126f2fb6d41414f7f3ec90b620bd0822`): `810 FRONTEND_PASS`, `0 FRONTEND_OPEN`, `3 EXTERNAL_ONLY`, `69` composite external, `60/60` doc subset, `c04RawBypasses: 0`.
- `reports/ci-verify/cycle-gate-report.json` (`4b67a5030f5102ff5e8cf44414ccc03c02dbf999517f92d9e321b7554d5cb3b0`): `candidateEngineeringChecksPassed: true`, `perConsumerProofsPassed: true`, `20/21` `C0`, `["M15","M16","M17"]` closed, honest external blockers preserved.
- `reports/ci-verify/evidence-SHA256SUMS` (`50b95a7aeabb479ec044b9618b9f2b052c0e0080d655aa865f1daa7515750e7e`): `sha256sum -c` `7/7 OK`.
- Connected production Pages build (`--base=/Nbr-taxpay-v2/`, `VITE_SUPABASE_DISABLED=false`) + `scripts/pages-smoke.cjs` PASS.
- Clean-source ZIP export (`scripts/export-clean-source-zip.mjs`): PASS (`0` junk leaks, `bun.lock` exact match, `7+sums` verified).

## GENUINE EXTERNAL CONSTRAINTS OUTSIDE SANDBOX CREDENTIALS / BACKEND FREEZE
1. **M18 `6/6` Live Office -> Original Supabase -> Citizen Publication (`C0-M18-06`, required by A12 for 4th closed milestone group)**: No Office/Supabase admin write credentials in sandbox and backend/Office mutations are frozen (`GEMINI.md` Rule 1).
2. **M19 Canonical `UC01–UC125` Catalogue & PO `T02` Sign-Off**: No Google Drive access in sandbox; both V2 & V1 repos contain `0/125` `UC01–UC125` definitions.
3. **Connected SQL/API (`363` + `69` Composite + `3` `F-003-T01..03`)**: Frozen under `GEMINI.md` Rule 1; no `supabase`/`psql` CLI or DB credentials in sandbox.
4. **Independent Human Functional Acceptance (`0/813 UNVERIFIED`)**: Must be certified by an independent human reviewer, not self-certified.
5. **GitHub Push/Merge, PR Reconciliation, Off-GitHub Git Backup, Live Pages Deploy & Live URL Verification**: No `.git` repository, `GH_TOKEN`/`GITHUB_TOKEN`, or Google Drive credentials exist inside this sandbox; integrate via the verified clean-source ZIP export (`reports/clean-export/sohojkor-v2-clean-source.zip`).
