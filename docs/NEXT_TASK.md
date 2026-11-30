# Next task — Nbr-taxpay-v2

## WS04 independent integration checkpoint — 2026-11-30 (Asia/Dhaka)

### WHAT IS DONE
- Authoritative Main `0e3239bb947a4bd3f2d849f9b52eff449ea5f778`; PR #4 head `996db01043dd694d0b69c9f835c7622da166124b`, PR #5 head `0d06493e1aed1dfce4a43db524d74da9fd49feb4`, PR #6 head `161ffb966bdd2823fbfb8e93316318cb49c72002`. All three were zero commits behind Main at inspection.
- Run 46417793516 job 141844824032 (earlier PR #4 head c157a51a): frozen install, architecture, TypeScript, lint, 111/111 tests in each UTC, Asia/Dhaka, America/Los_Angeles, America/New_York (444/444 executions, zero skips/fails), production build PASS. Smoke FAIL: home overflowX at 320px (scripts/pages-smoke.cjs:21, :51). Interactive browser skipped. No release certification.
- Exact pre-release Main backup independently downloaded from GitHub artifact 15377287716, uploaded to private Drive file https://drive.google.com/file/d/1fCtl28FrspD7DdPkiOWOC3flWXICg4Pi/view and downloaded again: 19,846,994 bytes; archive SHA256 5bd5679757a8bf6268480fa1d5d776ea9f0bb9c1384fe8bc3d79064142ab703d; bundle SHA256 43479ae6a6d32fb3bd1525620a8b7c4784eaeb719c01d2c7ab3a40ea16925346; exact restored Main, 104 reachable commits, strict fsck PASS. H2-D016 exact baseline recovery PASS. Re-backup if Main advances.
- Master v4 explicit scope: 127 direct + 19 shared UI features = 146; 115 direct + 10 shared UI stories = 125. Exact ID intersection: 131 feature labels VERIFIED_UI_PROTOTYPE; 117 story labels VERIFIED_UI_PROTOTYPE (not 119); US-078/092 labels belong outside the UI denominator. 15 shared feature rows and four shared story rows (US-034/071/073/134) are SQL-only labeled although their Citizen projections are in scope; US-023/067/133/181 PARTIAL_UI_ONLY. Preserve historical labels, separately identify independent UI acceptance. 1,396 historical acceptance rows unchanged: 723 prototype, 39 partial, 406 SQL/API deferred, 188 Office excluded, 40 proposal deferred; all applicable clauses and 252 delta definitions still require individual proof. 25 journey IDs and 49 master screen entries retained.
- Integration decision: use PR #4 SupportView lint fix, PR #5 certificate model/tests, PR #6 HomeHeader wrapping and added visual assertions. PR #4's competing mobile HomeHeader/HomeBrand resize proposal is not included in the candidate tree because no independent parity acceptance has established it; retain original brand geometry and WS03 reference-aligned wrap. Preserve full parent history and all unmodified base blobs; combined CI must validate this decision. No source assertion weakened. 
- PR #5 run 46418068519 cancelled; PR #6 run 46418193073 failed on known PUBLIC_PREVIEW unused import in SupportView (dependency on WS01). PR #4 follow-up run 46418557086 was in progress at inspection. These are not PASS for the combined candidate. 
- V1, Office, SQL/API, hosted restricted preview policy and production replacement/cutover frozen. No Nadia changes.

### RESUME FROM HERE
- Review exact combined candidate, run full CI plus independent visual/functional/security gates; fix actual overflow and other failures without reducing assertions. Complete paired 49-screen/25-journey evidence, all 146/125 applicable UI projections and applicable historical/delta assertions. H2-D019 hosted version and rendered behavior UNVERIFIED; no hosted SHA obtained. Reconcile parallel PR heads before merge; preserve newer changes, require exact-base recovery and protected approval. No merge or deployment until eligible. Then verify restricted V2 Pages version.txt and rendered behavior; no V1 cutover. 

---
Historical checkpoint below, superseded where conflicting.

Sohojkor Citizen V2 — Immediate Functional Implementation (`P0` User4/User1 TIN isolation & 30 unique demo accounts, `AUTH-D01`–`AUTH-D07` searchable bilingual `AppAutocomplete` + challenge-bound OTP timer/lock cancellation, original User1/User2 notice content, Beneficiaries `US-010`/`013`/`052`/`053`/`125` unified toolbar + Edit-modal delete + AllTax list filter + dormant `F-062`, `US-101`/`US-122` sign-out isolation, localized vertical `DashboardMetrics` cards, `AppDialog` bordered content top-padding fix, `ci-interactive-browser.cjs` pathname `waitForURL` & updated browser assertions, plus canonical register upgrades to `119` verified stories / `723` verified acceptance rows) is completed and verified in sandbox (`npm run arch:check` `382` TS / `363` impl `<= 200` lines / `0` violations, `tsc --noEmit` `0` errors, `compile_applet` & `lint_applet` `0` errors, 4-timezone `npm test` `101/101` × 4 = `404/404` passing, production subpath `pages-smoke.cjs` PASS, and `ci-interactive-browser.cjs` PASS).

- **Completed Current Batch**:
  - **Identity & Auth**: 30 unique accounts (`user4` `882349102404` != `user1` `882349102384`), grouped bilingual `AppAutocomplete`, single-flight challenge-bound OTP flow with timer cancellation across Back/Resend/edit/channel/account/SignOut/unmount.
  - **Notices, Beneficiaries, Sign-Out & Dashboard**: Original User1/User2 notice IDs and Tax Credit / isolation text; `BeneficiariesToolbar`, `BeneficiaryFormDialog` (`edit-beneficiary-delete-btn`), `alltax-beneficiary-list-filter`, synchronous sign-out isolation, and stacked `DashboardMetrics` cards with zero top-row modal label clipping.
  - **Sandbox Evidence**: `arch:check` (`0` violations), `tsc --noEmit` (`0` errors), `compile_applet` + `lint_applet` (`0` errors), 4-timezone `npm test` (`404/404`), `pages-smoke.cjs` (`PASS`), `ci-interactive-browser.cjs` (`PASS`).

Next steps (External to sandbox & independent audit — `.git` is absent in this container):
1. Commit these verified changes into the clean pre-release Git branch, restore/verify branch history, and push to `shihab-tech04/Nbr-taxpay-v2`.
2. Deploy controlled Vite build to GitHub Pages and verify the live hosted SHA (`version.txt`), subpath assets, and rendered UI.
3. Complete external backup (`H2-D016`) and independent verification (`H2-D019`).
