# Next task — Nbr-taxpay-v2

Sohojkor Citizen V2 — **Execution 09** (Section 12 scrollable Received-Payment First-Login Modal & in-modal Certificate Viewer with `Back`/header `X`/`Mark as Unread` override persistence, §02 read-only `ReceiptModal` & `PaymentCertificateDialog` redundant `Back` removal, `D-10.04` 5 approved beneficiary lists, and V1 Gift Tax `Challan Remarks` label parity) is implemented and verified in the sandbox.

- **WHAT IS DONE (Execution 09)**:
  - **Received-Payment Notice Modal & In-Modal Certificate Viewer**: Added `ReceivedPaymentNoticeModal.tsx`, `ReceivedNoticeListCard.tsx`, and `ReceivedNoticeCertificateView.tsx` under `src/components/account/`, wired batch acknowledgement & `skipMarkReadIds` in `SessionContext.tsx` and `App.tsx`, added `isUnread` queuing in `firstLoginNotices.ts`, added compact 2-column mobile details in `ReceivedPaymentNoticeDetails.tsx`, and guarded `?report=1` modal opening in `HistoryView.tsx`.
  - **Read-Only Modals, Beneficiary Lists & Gift Tax Copy Parity**: Removed redundant bottom `Back` buttons from `ReceiptModalActions.tsx`, `ReceiptModal.tsx`, and `PaymentCertificateDialog.tsx`; seeded the 5 approved beneficiary lists (`Corporate Clients`, `Friends`, `Other Contacts`, `Parents & Siblings`, `Spouse & Children`) in `mockData.ts` & `scopedAccountFixtures.ts`; aligned Gift Tax Stage 2/3 labels to `Challan Remarks` / `চালানের মন্তব্য`.
  - **Governance, Cleanup & Freeze Preserved**: `GEMINI.md` Rules 1 & 5 preserved (`arch:check` `0` violations across `<= 200`-line impl files, dead symbols pruned, dormant `F-062` untouched, temporary `.playwright-cli` and `/tmp/*` clones removed).

- **RESUME FROM HERE (External to container sandbox — `.git` and GitHub push credentials are absent in `/app/applet`)**:
  1. Sync verified workspace changes into an external git-connected checkout of `shihab-tech04/Nbr-taxpay-v2` (Main `f8b7ee2d02d762b8436baae95d7254aed35b51c3`), push/merge via the protected PR workflow, and verify GitHub CI + controlled GitHub Pages deployment (`version.txt` + `/Nbr-taxpay-v2/` assets).
  2. Submit the pushed commit and verification evidence bundle for independent acceptance review (`independent_ui_acceptance` remains `UNVERIFIED` until externally confirmed).
