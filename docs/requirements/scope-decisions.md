# Scope Decisions & Architecture Register

## Controlling Master v4.0 reconciliation — 2026-11-30

This section supersedes the historical denominator and label totals below, without changing original wording or approving deferred SQL/API or Office work. The exact IDs are in the Master v4 execution edition scope index. The new `master_v4_ui_scope` and `independent_ui_acceptance` CSV columns are independent of the existing historical `status` column. No prototype label is a PASS.

| Scope | Direct | Shared UI | Total | Prototype-labelled within scope |
|---|---:|---:|---:|---:|
| Features | 127 | 19 | 146 | 131 |
| Stories | 115 | 10 | 125 | 117 |

- Shared UI features with SQL-only legacy labels: F-003 F-006 F-079 F-080 F-088 F-092 F-095 F-096 F-097 F-117 F-118 F-119 F-124 F-126 F-135. Their frontend projections must be evidenced separately; backend remains frozen.
- Shared UI stories with SQL-only legacy labels: US-034 US-071 US-073 US-134. Partial UI stories: US-023 US-067 US-133 US-181. US-078 and US-092 are outside the UI denominator despite legacy prototype labels. F-121 is a shared UI projection per Master v4.
- All 25 journey IDs, 49 logical screens, 1,396 historical acceptance rows and applicable delta definitions remain in the evidence queue. No independent item PASS is assigned without individual exact-source/test evidence.
- Preserve clause-specific backend/Office exclusions; never use an exclusion to omit an applicable Citizen UI projection.


Historical sandbox section follows.

## Scope Boundaries (Master v3.2 — Immediate Functional Implementation Closure)
- **IN SCOPE (Citizen Frontend — 128 Citizen + 18 Shared Citizen-Consumer = 146 Applicable Approved Features co-evidenced under Master v3.2)**: React 19, Material UI v9, Tailwind CSS v4, Home 2 (`Bento 03` + `Slider 2`) public landing (`F-001`–`F-009`, `F-121`–`F-122`, `F-171`), strict per-account `DomainStateContext` isolation (`acct_<tin>` vs `'walkin'`), fail-closed TIN/OTP/recovery simulation (`F-011`–`F-018`, `F-025`, `AUTH-D01`–`AUTH-D07` searchable bilingual 30-account `AppAutocomplete` with unique `882349102404` User4 TIN, challenge-bound single-flight OTP lock, and 750ms continuation/timer cleanup), explicit Guest Walk-in Claim ownership linkage (`F-016`), Taxpayer Dashboard & Follow-ups (`F-087`, `F-098`–`F-103`, `F-131`, localized vertical metric cards), exact 24-field Profile parity (`F-166`), All Tax Payments (`F-019`–`F-039`, `F-045`, `F-137`, `F-167`, `F-178` remarks, separated `Preview -> Channel -> Result` steps, list-filtered saved beneficiaries, and Walk-in Claim), Combined Payment Certificates (`F-047`–`F-054`, `F-168`, `F-172`, separate `TaxCreditCertificatesView` `F-132`, & wrapped Unicode/Bengali multipage PDF export), Travel Tax (`F-041`–`F-044`, `F-144`–`F-165`), Gift Tax V1-parity 3-stage + separated channel flow with typed `giftDate`, Beneficiaries (`F-055`–`F-063`, `F-134`, `F-136`, unified toolbar, Edit dialog Delete action, max-5 lists, hidden `F-062` Excel import), Payment History & Unified Chronological Activity (`F-065`–`F-074`, `F-086`–`F-087`, `F-138`), Saved Drafts (`F-075`–`F-080`), In-App & First-Login Sequential Notifications (`F-081`–`F-085`), Corrections & Unsolicited Reports (`F-087`, `F-090`–`F-094`), and Public Guides, FAQ, Glossary, Verified Resources, Privacy/Terms/Legal Pages, & Content Maintenance (`F-139`–`F-143`, plus R07 `H2-D021` hero primary CTA `'Pay Income Tax'` / `'আয়কর পরিশোধ করুন'`).
- **RECOVERED CANONICAL REGISTER PROGRESS (Master v3.2 Full Traceability co-evidenced in `features.csv` / `stories.csv` / `acceptance.csv`)**:
  - **Original Inventory Recovered**: `172` features (`F-001`–`F-178`), `177` stories (`US-001`–`US-177`), `25` canonical core journeys (`J-01`–`J-25`), and `1,396` acceptance rows (`723 VERIFIED_UI_PROTOTYPE`, `39 PARTIAL_UI_ONLY`, `406 DEFERRED_SQL_API_ONLY`, `188 EXCLUDED_OFFICE_ONLY`, `40 DEFERRED_PROPOSAL`).
  - **Evidenced Citizen Progress (`131 / 146` applicable approved features = `89.7%`; `119 / 123` UI-applicable stories = `96.7%` including `113 / 115` Citizen-only stories = `98.3%`; `128 / 128` Citizen-only features = `100%`)**: Upgraded `US-010`, `US-013`, `US-052`, `US-053`, `US-101`, `US-122`, `US-125` and `F-055`–`F-063` UI acceptance rows (+48 rows: `675 -> 723`) with passing 4-timezone unit, SSR, subpath smoke, and Playwright browser evidence.
- **REMAINING PENDING UI BACKLOG (`2` Citizen stories remaining in `PARTIAL_UI_ONLY`)**: All `128` Citizen-only features are `VERIFIED_UI_PROTOTYPE`; remaining `PARTIAL_UI_ONLY` UI story rows (`US-023`, `US-067`, `US-133`, `US-181`) await full SQL/shared or extended batch closure.
- **DEFERRED (ONLY SQL/API INTEGRATION — `F-18`, `23` `SHARED_CONTRACT` rows) & EXCLUDED (`F-12`, `14` `OFFICE_ONLY` + `4` `DEFERRED_PROPOSAL`)**: ONLY live Supabase SQL/RPC/Edge/Auth integration and server-backed official settlement/ledger sync (`F-18`) is deferred under `GEMINI.md` absolute backend freeze; Office Management (`F-12`: `F-010`, `F-064`, `F-089`, `F-104`–`F-112`, `F-170`, `F-177`) and unapproved proposals (`F-173`–`F-176`) remain excluded.

## Master v3.2 & Recent Approved UI/UX Traceability
1. **Home 2 Canonical Shell (`F-001`–`F-009`, `F-121`–`F-122`, `F-171`, `H2-D001`–`H2-D021`, PR #1117 R07)**: Reconstructed Bento 03 + Slider 2 (`8s` rotation, pause/keyboard/swipe, CMS palettes & 5 assets, no Home 1/Home 3 switcher, public record search co-fail-closed when CMS/verify unavailable, hero primary CTA co-aligned to `'Pay Income Tax'` / `'আয়কর পরিশোধ করুন'`).
2. **Design System & Architecture Gate (`F-123`, `F-14`–`F-17`, `F-19` UI)**: Semantic `'primary' | 'secondary'` `AppButton`, unified `AppCheckbox`/`AppRadioGroup`/`AppRadioCard`/`AppSwitch`, MUI v9 form primitives, `AppAutocomplete`, segmented `AppTinInput`/`AppTinLookupField`/`AppTinResultCard`, MUI X `AppDateField`/`AppDatePicker`/`AppDateRangeFilter` under single root `AppDateLocalizationProvider`, unified `AppTable` + `useTableState`, unified `AppDialog`/`AppDrawer`/`AppBottomSheet`/`AppConfirmDialog` (dirty close guard without `window.confirm`, focus restore, `onBack`, mobile bottom sheet safe area), `useAppNavigation` + `AppSkeleton`/`AppStateView`/`AppToast`, `200`-line implementation gate (`arch:check`), `320px`/`390px` EN/BN mobile Navbar parity, and `.github/workflows/citizen-pages.yml` robust release recovery baseline workflow.
3. **Domain Rules & Honest Prototype Boundaries**:
   - **History Date Filter**: Unfiltered when no bounds (`from === '' && to === ''`); browser-local `00:00:00.000`–`23:59:59.999` timestamp bounds and malformed-date rejection matching pinned `paymentDateFilter.ts` across timezones.
   - **Gift Tax**: Strongly typed date-only `giftDate` stored directly on `PaymentTransaction.giftDate` and displayed in `ReceiptModal`, never encoded solely in `remarks`.
   - **Fixture Honesty**: Sample calculations and receipts are explicitly labeled as illustrative prototype previews with zero official NBR tax calculation, gateway verification, or official challan PASS claims.

## Key Architecture Decisions
1. **Material UI & Tailwind CSS**: Unified design system using MUI components wrapped with Sohojkor brand colors (emerald/teal green `#0F766E`, slate neutrals) and Tailwind v4 utilities.
2. **Localization**: Fully bilingual support (English and Bengali) via `i18next`.
3. **Persistence**: Client-side `localStorage` persistence with isolated experimental fixtures (`mockLedgerAdapter.ts`) and `PUBLIC_PREVIEW` read-only locking (`previewPolicy.ts`).
