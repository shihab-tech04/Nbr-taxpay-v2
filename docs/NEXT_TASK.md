# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — Complete Home2 Acceptance (`H2-D001` through `H2-D021`, V1 PR #1117 R07 hero primary CTA alignment co-tested co-cleanly, browser regression selector corrected, recovery workflow robustly validated co-locally, cumulative defect tracking matrix updated co-in-place co-with metric dashboard, scope decisions reconciled Co-under Master v3.2 Co-with `131/146` features co-verified co-at `89.7%`, `arch:check` `0` violations, TypeScript typecheck co-clean, ESLint `0` errors/warnings co-clean, 4-timezone test suites `376/376` passing co-cleanly co-with zero regression across all 6 payment journeys) is completed in sandbox. V1 R09 (received-payment notice labels: "Facilitated by" / "Assessment Year" and "যার মাধ্যমে পরিশোধ করা হয়েছে" / "করবর্ষ") has been registered under Milestone 10 in the approved payment delta roadmap for subsequent implementation.

- **Completed (Gift Tax V1 Parity `R05`/`G1`–`G6`, Batch A3 `R06`/`R08`/`R09`, and Home2 Acceptance)**:
  - **Gift Tax Complete**: Preserved Gift Description removal on entry/preview/SIMULATED_NO_TAX/guides (`description: ''` for new submissions, legacy non-empty descriptions preserved on receipts); dynamic gift-date AY projection (`2026-06-30` -> `2026-27`, `2026-07-01` -> `2027-28`) with explicit historical preservation; verified Donor Zone & Circle or separate bilingual `Not verified` / `যাচাইকৃত নয়` rows (removed hardcoded `Zone 04, Dhaka` / `Circle 80`); Declared Role (`donor` vs `facilitator`), opt-in Claim Exemption, full-sibling confirmation, confirmation-key invalidation, collapsible slab breakdown, and exact integer-paisa exemption math.
  - **Batch A3 (`R06`, `R08`, `R09`)**: Removed redundant `Section 173 · Income tax paid with return` / `ধারা ১৭৩ · রিটার্নের সাথে পরিশোধিত আয়কর` and `Annual return submission` remarks (`R06`); added `TaxHeadLawTooltip` provenance popover on All Tax heads without inventing sections (`R08`); added bilingual `"Facilitated by"` / `"যার মাধ্যমে পরিশোধ করা হয়েছে"` and `"Assessment Year"` / `"করবর্ষ"` labels on received-payment notices (`R09`).
  - **Home2 & Quality**: `npm run arch:check` (`365` files, `346` implementation files `<= 200` lines, `0` violations), `npm run typecheck` (`0` errors), 4-timezone test suites (`95/95` per timezone = `380/380` passing).

Next steps (External to sandbox & independent audit):
1. Execute authorized git commit and protected push to GitHub repository `shihab-tech04/Nbr-taxpay-v2`.
2. Upload exact pre-release bundle backup to authorized Google Drive storage (`H2-D016`).
3. Run GitHub Actions CI pipeline and verify hosted GitHub Pages deployment (`H2-D019`).

