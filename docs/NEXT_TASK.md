# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — **Rev49.1 Final Complete: TypeScript Recovery, V1 Parity Reconciliation & Fresh Executed Evidence Closure** · Canonical `evidence-manifest.json` `sourceDigest`: `ab858aa52b11ab3335fb655e650b24bd4f6bfd1ab68544045886f252568f8a8c` · Synchronized with authoritative V2 Main (`7ed70cc661a226124ece31e34465b66ab857adb0`, CI #290) and Taxpayer V1 (`f45559c44a8b22a3f07bccdb5116ee4df8dedc67`, incl. `7cd1fecb54` Suspense check). Preserves `.github/workflows/citizen-pages.yml` and `bun.lock` (`90,227` bytes, SHA-256 `38c726ecdac0be1fd827449530b2542be07e02bcf2b7e2d4df6e310c7555369c`) untouched, `GEMINI.md` Rule 1 backend freeze, Nadia exclusion, and immutable Master v4 denominators (`1,396` total = `813` UI [incl. `60` doc subset] + `363` SQL/API + `180` Office + `40` proposal; independent human review remains `0/813 UNVERIFIED`).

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

## FULL REV49.1 VERIFICATION (`sourceDigest`: `ab858aa52b11ab3335fb655e650b24bd4f6bfd1ab68544045886f252568f8a8c`)
- `npm run preflight`: PASS (`0` `arch:check` violations across `554` TS files `<= 200` lines, design tokens PASS, `evidence-manifest.json --check` PASS, `verify-cycle-progress.mjs --no-write` PASS, `0` type/lint errors or warnings).
- `reports/ci-verify/unit-test-evidence.tap` (`8442b91b6b6d28edca66561b26b1479294fbc6968bf6576c112d6aa83c6f63a5`): `4,292/4,292` PASS across 4 TZs (`1,073 × 4` in `UTC`, `Asia/Dhaka`, `America/Los_Angeles`, `America/New_York`, `0` fail, `0` skip).
- `reports/ci-verify/browser-evidence.json` (`9755760549f8185878b1f65bfa471fe2c60b3994629ed4d5f5e07bffe5a14afd`): `15/15` PASS, `33/33` `consumerProofs` PASS, `0` console errors.
- `reports/ci-verify/pdf-print-evidence.json` (`3cd3409c7c59382c13475340bd1110e68c4749f66b1e1e25e71ea14cfb0eea45`): `6/6` PASS (Ghostscript + Chromium).
- `reports/ci-verify/viewport-matrix-evidence.json` (`f2b7701510cbcd2ec65d8d64fb9a78f9f263b9c1d68bfd7ceed7a764da53c896`): `14` viewports, `7/7` PASS, `0` overflow, `0` console errors.
- `reports/ci-verify/evidence-manifest-run.json` (`06f9b8d63572e5f0976aaa01df576343e7923f4c4685c7b84e5da1b35a7a8db`): `RELEASE_EVIDENCE_GATE: PASS` (`813/813` mapped UI, `810/810` direct PASS, `0/813 UNVERIFIED` independent review).
- `reports/ci-verify/reconciliation-813-run.json` (`1be934fa8fe12a272ab030578edea49421290890d11fe6e094202691a83774c2`): `810 FRONTEND_PASS`, `0 FRONTEND_OPEN`, `3 EXTERNAL_ONLY`, `69` composite external, `60/60` doc subset, `c04RawBypasses: 0`.
- `reports/ci-verify/cycle-gate-report.json` (`048a1264c8f82333fa43e3a9fd1d55d02fda0eba581978a195522dad9d90f125`): `candidateEngineeringChecksPassed: true`, `perConsumerProofsPassed: true`, `20/21` `C0`, `["M15","M16","M17"]` closed, honest external blockers preserved.
- `reports/ci-verify/evidence-SHA256SUMS` (`7955fcbe48404f4ecd98f182becee193584d4225f5c7c079e6c0c641075dc88a`): `sha256sum -c` `7/7 OK`.
- Connected production Pages build (`--base=/Nbr-taxpay-v2/`, `VITE_SUPABASE_DISABLED=false`, `VITE_TAXPAY_CMS_SUPABASE_URL=https://eyqhoavnitkrajvyqvxn.supabase.co`, `VITE_CMS_PUBLICATION_NOTICES=true`) + `scripts/pages-smoke.cjs` PASS: verified live Original CMS banner & logo GET responses on `https://eyqhoavnitkrajvyqvxn.supabase.co` with `0` business-DB CMS reads on `gmuhitmaynfhipcvbvkh.supabase.co`.
- Clean-source ZIP export (`scripts/export-clean-source-zip.mjs`): PASS (`0` junk leaks, `bun.lock` exact match, `7+sums` verified).

## GENUINE EXTERNAL CONSTRAINTS OUTSIDE SANDBOX CREDENTIALS / BACKEND FREEZE
1. **M18 `6/6` Live Office -> Original Supabase -> Citizen Publication (`C0-M18-06`, required by A12 for 4th closed milestone group)**: No Office/Supabase admin write credentials in sandbox and backend/Office mutations are frozen (`GEMINI.md` Rule 1).
2. **M19 Canonical `UC01–UC125` Catalogue & PO `T02` Sign-Off**: No Google Drive access in sandbox; both V2 & V1 repos contain `0/125` `UC01–UC125` definitions.
3. **Connected SQL/API (`363` + `69` Composite + `3` `F-003-T01..03`)**: Frozen under `GEMINI.md` Rule 1; no `supabase`/`psql` CLI or DB credentials in sandbox.
4. **Independent Human Functional Acceptance (`0/813 UNVERIFIED`)**: Must be certified by an independent human reviewer, not self-certified.
5. **GitHub Push/Merge, PR Reconciliation, Off-GitHub Git Backup, Live Pages Deploy & Live URL Verification**: No `.git` repository, `GH_TOKEN`/`GITHUB_TOKEN`, or Google Drive credentials exist inside this sandbox; integrate via the verified clean-source ZIP export (`reports/clean-export/sohojkor-v2-clean-source.zip`).
