import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n/i18n';
import { getTheme } from '../../design-system/theme';
import { AppProvider } from '../../shared/AppContext';
import { INITIAL_TRANSACTIONS } from '../../shared/mockData';
import {
  buildCertificatePdfLines,
  buildPaymentCertificateRecord,
  buildSamplePdfBytes,
  isTransactionReconciled,
} from '../../shared/certificateUtils';
import { PaymentCertificateDialog } from '../../components/certificates/PaymentCertificateDialog';
import { ReceiptModal } from '../../components/ReceiptModal';
import { TaxCreditCertificatesView } from './TaxCreditCertificatesView';

test('buildPaymentCertificateRecord emits 1 combined certificate bound to tx originMode, ownerScope & reconciled total', () => {
  const multiItemTx = {
    ...INITIAL_TRANSACTIONS[0],
    items: [
      INITIAL_TRANSACTIONS[0].items[0],
      {
        headId: '121',
        headCode: '64',
        headNameEn: 'Advance Tax',
        headNameBn: 'অগ্রিম আয়কর',
        assessmentYear: '2026-2027',
        amount: 10000,
        remarks: '২য় কিস্তি মন্তব্য',
      },
    ],
    totalAmount: 35000,
  };

  const cert = buildPaymentCertificateRecord(multiItemTx, false);
  assert.ok(cert);
  assert.equal(cert.certificateId, 'CERT-SOHO-2026-98124');
  assert.equal(cert.items.length, 2);
  assert.equal(cert.assessmentYears, '2025-2026, 2026-2027');
  assert.equal(cert.lifecycleMode, 'signed_in');
  assert.equal(cert.ownerScope, 'acct_882349102384');

  const walkInTx = {
    ...multiItemTx,
    originMode: 'walk_in' as const,
    ownerScope: 'walkin',
    travelDetails: {
      passportNumber: 'A06829102',
      passengerName: 'Walk-In Traveler',
      destination: 'India (By Air)',
      travelClass: 'Economy' as const,
    },
  };
  const walkInCert = buildPaymentCertificateRecord(walkInTx, true);
  assert.ok(walkInCert);
  assert.equal(walkInCert.lifecycleMode, 'walk_in');
  assert.equal(walkInCert.ownerScope, 'walkin');
  assert.equal(walkInCert.travelDetails?.passportNumber, 'A06829102');

  const unreconciled = buildPaymentCertificateRecord({ ...multiItemTx, totalAmount: 999999 }, true);
  assert.equal(unreconciled, null);

  const pendingCert = buildPaymentCertificateRecord({ ...multiItemTx, status: 'Pending' }, true);
  assert.equal(pendingCert, null);

  const giftCert = buildPaymentCertificateRecord(INITIAL_TRANSACTIONS[1], true);
  assert.equal(INITIAL_TRANSACTIONS[1].category, 'gift_tax');
  assert.equal(giftCert, null);
});

test('buildCertificatePdfLines preserves Unicode/Bengali remarks and ৳ symbol without stripping', () => {
  const tx = {
    ...INITIAL_TRANSACTIONS[0],
    items: [{ ...INITIAL_TRANSACTIONS[0].items[0], remarks: 'বাংলা মন্তব্য সহ লাইন' }],
  };
  const cert = buildPaymentCertificateRecord(tx, true)!;
  const lines = buildCertificatePdfLines(cert);
  const joined = lines.join('\n');
  assert.match(joined, /বাংলা মন্তব্য সহ লাইন/);
  assert.match(joined, /৳ 25,000/);

  const bytes = buildSamplePdfBytes(lines);
  const text = new TextDecoder().decode(bytes);
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.match(text, /CERT-SOHO-2026-98124/);
});

test('PaymentCertificateDialog renders universal certificate paper and TaxCreditCertificatesView isolates signed-out walk-in ledger', async () => {
  await i18n.changeLanguage('en');

  const txWithContact = {
    ...INITIAL_TRANSACTIONS[0],
    receiptEmail: 'rafiqul@nbr.gov.bd',
    receiptMobile: '01711223344',
    nbrNoticeReference: 'NBR-2026-441',
    remarks: 'Line 1 EN\nলাইন ২ বাংলা',
  };

  const dialogHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <PaymentCertificateDialog
          open
          disablePortal
          onClose={() => {}}
          transaction={txWithContact}
          isAuthenticated
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(dialogHtml, /Sohojkor Payment Certificate/);
  assert.match(dialogHtml, /CERT-SOHO-2026-98124/);
  assert.match(dialogHtml, /data-testid="payment-certificate-paper"/);
  assert.match(dialogHtml, /data-testid="universal-certificate-header"/);
  assert.match(dialogHtml, /data-testid="payment-certificate-total"/);
  assert.match(dialogHtml, /data-testid="payment-certificate-reference"/);
  assert.match(dialogHtml, /data-testid="payment-certificate-allocation-table"/);
  assert.match(dialogHtml, /data-testid="payment-certificate-mobile-lines"/);
  assert.match(dialogHtml, /data-testid="receipt-payment-remarks"/);
  assert.match(dialogHtml, /Line 1 EN\nলাইন ২ বাংলা/);
  assert.match(dialogHtml, /Payment email/);
  assert.match(dialogHtml, /rafiqul@nbr\.gov\.bd/);
  assert.match(dialogHtml, /Economic code:/);
  assert.match(dialogHtml, /data-testid="certificate-record-type"/);
  assert.match(dialogHtml, /No official verification QR is issued for this sample\./);
  assert.match(dialogHtml, /Download PDF/);
  assert.match(dialogHtml, /Close certificate/);
  assert.doesNotMatch(dialogHtml, />Back</);
  assert.doesNotMatch(dialogHtml, /certificate-simulation-disclaimer/);
  assert.doesNotMatch(dialogHtml, /View Receipt|View Sample Receipt/);

  const pageHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <MemoryRouter initialEntries={['/certificates']}>
            <TaxCreditCertificatesView />
          </MemoryRouter>
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
  assert.match(pageHtml, /data-testid="tax-credit-certificates-section"/);
  assert.match(pageHtml, /data-testid="payment-certificates-section"/);
  assert.match(pageHtml, /Official Tax Credit Certificates Require Live NBR Verification/);
  // When signed out (walkin scope), sample Rafiqul transaction must NOT leak into /certificates!
  assert.doesNotMatch(pageHtml, /CERT-SOHO-2026-98124/);
});

test('ReceiptModal renders universal certificate directly for eligible payments and preserves non-certificate states', async () => {
  await i18n.changeLanguage('en');

  const renderModal = (node: React.ReactElement) =>
    renderToStaticMarkup(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider theme={getTheme('light')}>{node}</ThemeProvider>
      </I18nextProvider>
    );

  // 1. Eligible completed All-Tax payment opens directly as Universal Certificate without receipt switching
  const completedTx = {
    ...INITIAL_TRANSACTIONS[0],
    receiptEmail: 'payer@nbr.gov.bd',
    remarks: 'First line\nদ্বিতীয় লাইন',
  };
  const certModalHtml = renderModal(
    <ReceiptModal open disablePortal onClose={() => {}} transaction={completedTx} isAuthenticated />
  );
  assert.match(certModalHtml, /data-testid="payment-certificate-paper"/);
  assert.match(certModalHtml, /data-testid="universal-certificate-header"/);
  assert.match(certModalHtml, /data-testid="certificate-record-type"/);
  assert.match(certModalHtml, /payer@nbr\.gov\.bd/);
  assert.match(certModalHtml, /First line\nদ্বিতীয় লাইন/);
  assert.match(certModalHtml, /Download PDF/);
  assert.doesNotMatch(certModalHtml, />Back</);
  assert.doesNotMatch(certModalHtml, /certificate-simulation-disclaimer|View Receipt|View Sample Receipt/);

  // 2. Beneficiary focusedRecipient renders allocation banner with masked TIN in modal chrome (UX-13) alongside CertificatePaper with full authorized TIN
  const focusedHtml = renderModal(
    <ReceiptModal
      open
      disablePortal
      onClose={() => {}}
      transaction={completedTx}
      isAuthenticated
      focusedRecipient={{ tin: completedTx.taxpayerTin, name: completedTx.taxpayerName, allocatedAmount: completedTx.totalAmount }}
    />
  );
  assert.match(focusedHtml, /data-testid="receipt-beneficiary-allocation-banner"/);
  assert.match(focusedHtml, /Md\. Rafiqul Islam \(882\*{9}\)/);
  assert.match(focusedHtml, /data-testid="payment-certificate-paper"/);
  assert.match(focusedHtml, /882349102384/);

  // 3. Non-reconciled historical record renders neutral Payment details + unavailable status (UX-04: no certificate paper, no receipt export paper, no PDF/Print actions)
  const unreconciledTx = { ...completedTx, totalAmount: completedTx.totalAmount + 500 };
  const unavailableHtml = renderModal(
    <ReceiptModal open disablePortal onClose={() => {}} transaction={unreconciledTx} isAuthenticated />
  );
  assert.match(unavailableHtml, /Payment details/);
  assert.match(unavailableHtml, /data-testid="certificate-unavailable-status"/);
  assert.match(unavailableHtml, /A payment certificate is not available for this record\./);
  assert.doesNotMatch(unavailableHtml, /data-testid="payment-certificate-paper"|data-testid="receipt-export-paper"/);
  assert.doesNotMatch(unavailableHtml, /Download PDF|Download Challan|Print Challan|>Print</);

  // 4. Historical Gift Tax record in ReceiptModal renders payment details without certificate paper or receipt PDF/Print export (UX-04)
  const giftTx = INITIAL_TRANSACTIONS.find((tx) => tx.category === 'gift_tax')!;
  const giftHtml = renderModal(
    <ReceiptModal open disablePortal onClose={() => {}} transaction={giftTx} isAuthenticated />
  );
  assert.match(giftHtml, /Gift Tax/);
  assert.doesNotMatch(giftHtml, /data-testid="payment-certificate-paper"|data-testid="receipt-export-paper"/);
  assert.doesNotMatch(giftHtml, /Download PDF|Download Challan|Print Challan|>Print</);
});

test('certificate reconciliation sums individually rounded paisa and rejects unsafe amounts', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const make = (amounts: number[], totalAmount: number) => ({
    ...tx,
    totalAmount,
    items: amounts.map((amount) => ({ ...tx.items[0], amount })),
  });
  assert.equal(isTransactionReconciled(make([0.1, 0.2], 0.3)), true);
  assert.equal(isTransactionReconciled(make([0.004, 0.004], 0.01)), false);
  assert.equal(buildPaymentCertificateRecord(make([0.004, 0.004], 0.01), true), null);
  assert.equal(isTransactionReconciled(make([100, 200], 299.99)), false);
  assert.equal(isTransactionReconciled(make([Number.MAX_SAFE_INTEGER], Number.MAX_SAFE_INTEGER)), false);
  assert.equal(isTransactionReconciled(make([Number.NaN], 1)), false);
  assert.equal(isTransactionReconciled({ ...make([0], 0), category: 'travel_tax' }), true);
  assert.equal(isTransactionReconciled(make([0], 0)), false);
});

test('universal certificate removes verbose preview paragraph, enforces >=14px text, and exports shared A4 PDF/Print helpers', async () => {
  await i18n.changeLanguage('en');
  const { exportCertificateElementToPdf, printCertificateElement } = await import('../../shared/certificatePdfExport');
  const { withCertificatePages } = await import('../../shared/certificateA4Pages');
  assert.equal(typeof exportCertificateElementToPdf, 'function');
  assert.equal(typeof printCertificateElement, 'function');
  assert.equal(typeof withCertificatePages, 'function');

  const tx = INITIAL_TRANSACTIONS[0];
  const dialogHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <PaymentCertificateDialog open disablePortal onClose={() => {}} transaction={tx} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(dialogHtml, /Record type: Simulated payment\./);
  assert.match(dialogHtml, /This is not a government tax-credit certificate or proof of bank or Treasury settlement\./);
  assert.match(dialogHtml, /No official verification QR is issued for this sample\./);
  // Verbose preview paragraph removed
  assert.doesNotMatch(dialogHtml, /Signed-in UI Preview:/);
  assert.doesNotMatch(dialogHtml, /Walk-In UI Preview:/);
  // Minimum 14px typography enforced
  assert.doesNotMatch(dialogHtml, /text-\[11px\]|text-xs/);

  const pageHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <AppProvider>
        <ThemeProvider theme={getTheme('light')}>
          <MemoryRouter initialEntries={['/certificates']}>
            <TaxCreditCertificatesView />
          </MemoryRouter>
        </ThemeProvider>
      </AppProvider>
    </I18nextProvider>
  );
  assert.doesNotMatch(pageHtml, /text-\[11px\]|text-xs/);
});

test('Cycle 03: strict A4 certificate export rejects missing DOM without fallback and #1137 result labels align across payment types', async () => {
  await i18n.changeLanguage('en');
  const { exportCertificateElementToPdf } = await import('../../shared/certificatePdfExport');
  const { SharedPaymentResultV1 } = await import('../../components/payments/SharedPaymentResultV1');
  const { PaymentCertificateDialog } = await import('../../components/certificates/PaymentCertificateDialog');
  const { INITIAL_TRANSACTIONS } = await import('../../shared/mockData');

  const cert = buildPaymentCertificateRecord(INITIAL_TRANSACTIONS[0], true)!;
  // Strictly fails closed without falling back to exportHtmlElementToPdf when DOM paper element is absent
  assert.equal(await exportCertificateElementToPdf(cert, null), false);

  // Page-2 continuation hides remarks and amount card cleanly via data-certificate-continuation-hide
  const dialogHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <PaymentCertificateDialog open disablePortal onClose={() => {}} transaction={{ ...INITIAL_TRANSACTIONS[0], remarks: 'Keep only on page 1' }} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(dialogHtml, /data-certificate-continuation-hide="true"/);

  const giftTx = INITIAL_TRANSACTIONS.find((tx) => tx.category === 'gift_tax')!;
  const giftResHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <SharedPaymentResultV1 transaction={giftTx} isAuthenticated onViewReceipt={() => {}} onSignInToClaim={() => {}} onContinueWalkIn={() => {}} onReturnDashboard={() => {}} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(giftResHtml, /View sample certificate/);

  const nonCertTx = { ...INITIAL_TRANSACTIONS[0], totalAmount: INITIAL_TRANSACTIONS[0].totalAmount + 1 };
  const nonCertResHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <SharedPaymentResultV1 transaction={nonCertTx} isAuthenticated onViewReceipt={() => {}} onSignInToClaim={() => {}} onContinueWalkIn={() => {}} onReturnDashboard={() => {}} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(nonCertResHtml, /View Payment Details/);

  const travelZeroTx = { ...INITIAL_TRANSACTIONS[0], category: 'travel_tax' as const, totalAmount: 0, paymentChannel: 'Zero-Tax' as const, items: [{ ...INITIAL_TRANSACTIONS[0].items[0], amount: 0 }] };
  const travelZeroHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <SharedPaymentResultV1 transaction={travelZeroTx} isAuthenticated onViewReceipt={() => {}} onSignInToClaim={() => {}} onContinueWalkIn={() => {}} onReturnDashboard={() => {}} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(travelZeroHtml, /Assessment Summary &amp; Print/);
});

test('two-recipient batch isolation preserves passengerId, isolates DOM and PDF per recipient, retains full payer record, and fails closed on unscoped recipient records', async () => {
  await i18n.changeLanguage('en');
  const { collectReceivedPaymentEntries } = await import('../../shared/receivedPaymentsLogic');
  const { isScopedRecipientTransaction } = await import('../../components/receiptModalUtils');

  const renderModal = (node: React.ReactElement) =>
    renderToStaticMarkup(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider theme={getTheme('light')}>{node}</ThemeProvider>
      </I18nextProvider>
    );

  // Batch transaction paid by 445566778899 for two recipients: 882349102384 (Rafiqul, 1500.25) and 112233445566 (Tasnim, 2499.75)
  const batchTravelTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-batch-two-recipients',
    transactionRef: 'SOHO-2026-BATCH-2REC',
    challanNumber: 'NBR-CHL-2026-880011',
    bankRef: 'SONALI-2026-880011',
    taxpayerTin: '445566778899',
    taxpayerName: 'Karim Chowdhury',
    ownerScope: 'acct_445566778899',
    category: 'travel_tax' as const,
    receiptEmail: 'karim.private@nbr.gov.bd',
    receiptMobile: '01799998888',
    nbrNoticeReference: 'PRIVATE-NOTICE-99',
    remarks: 'Payer private batch note',
    items: [
      {
        headId: 'h5',
        headCode: '1144102',
        passengerId: 'pax-rafiqul',
        headNameEn: 'Travel Tax - Air (Md. Rafiqul Islam)',
        headNameBn: 'ভ্রমণ কর - আকাশপথ (মোঃ রফিকুল ইসলাম)',
        assessmentYear: '2026-2027',
        amount: 1500.25,
        taxpayerTin: '882349102384',
        taxpayerName: 'Md. Rafiqul Islam',
        category: 'travel_tax' as const,
        remarks: 'Rafiqul segment',
      },
      {
        headId: 'h5',
        headCode: '1144102',
        passengerId: 'pax-tasnim',
        headNameEn: 'Travel Tax - Air (Tasnim Chowdhury)',
        headNameBn: 'ভ্রমণ কর - আকাশপথ (তাসনিম চৌধুরী)',
        assessmentYear: '2026-2027',
        amount: 2499.75,
        taxpayerTin: '112233445566',
        taxpayerName: 'Tasnim Chowdhury',
        category: 'travel_tax' as const,
        remarks: 'Tasnim segment',
      },
    ],
    totalAmount: 4000,
    travelDetails: {
      travelMode: 'Land' as const,
      departurePort: 'Benapole',
      destination: 'Kolkata',
      travelDate: '2026-11-20',
      passengers: [
        {
          id: 'pax-rafiqul',
          passengerName: 'Md. Rafiqul Islam',
          passportType: 'BD' as const,
          passportMasked: '••••3456',
          dob: '1988-05-14',
          ageOnTravelDate: 38,
          amount: 1500.25,
          confirmed: true,
        },
        {
          id: 'pax-tasnim',
          passengerName: 'Tasnim Chowdhury',
          passportType: 'BD' as const,
          passportMasked: '••••7788',
          dob: '1992-09-01',
          ageOnTravelDate: 34,
          amount: 2499.75,
          confirmed: true,
        },
      ],
    },
  };

  // 1. Payer retains full authorized batch record, certificate, and PDF lines
  const payerCert = buildPaymentCertificateRecord(batchTravelTx, true);
  assert.ok(payerCert);
  assert.equal(payerCert.totalAmount, 4000);
  assert.equal(payerCert.items.length, 2);
  const payerModalHtml = renderModal(<ReceiptModal open disablePortal onClose={() => {}} transaction={batchTravelTx} isAuthenticated />);
  assert.match(payerModalHtml, /data-testid="payment-certificate-paper"/);
  assert.match(payerModalHtml, /Md\. Rafiqul Islam/);
  assert.match(payerModalHtml, /Tasnim Chowdhury/);
  assert.match(payerModalHtml, /karim\.private@nbr\.gov\.bd/);
  assert.match(payerModalHtml, /Payer private batch note/);

  // 2. Recipient 1 (882349102384) sees only own row, own passengerId, own allocated total (1500.25), and zero Recipient 2 or payer private details in DOM or PDF
  const rec1Entries = collectReceivedPaymentEntries(
    [{ scope: 'acct_445566778899', transactions: [batchTravelTx] }],
    '882349102384',
    'Md. Rafiqul Islam'
  );
  assert.equal(rec1Entries.length, 1);
  const rec1Tx = rec1Entries[0].redactedTransaction;
  assert.equal(isScopedRecipientTransaction(rec1Tx), true);
  assert.equal(rec1Tx.totalAmount, 1500.25);
  assert.equal(rec1Tx.items.length, 1);
  assert.equal(rec1Tx.items[0].passengerId, 'pax-rafiqul');
  assert.equal(rec1Tx.travelDetails?.passengers?.length, 1);
  assert.equal(rec1Tx.travelDetails?.passengers?.[0]?.id, 'pax-rafiqul');

  const rec1Cert = buildPaymentCertificateRecord(rec1Tx, true)!;
  assert.ok(rec1Cert);
  const rec1PdfText = buildCertificatePdfLines(rec1Cert).join('\n');
  assert.match(rec1PdfText, /Md\. Rafiqul Islam/);
  assert.match(rec1PdfText, /1,500\.25/);
  assert.doesNotMatch(rec1PdfText, /Tasnim|112233445566|2,499\.75|••••7788|karim\.private|01799998888|PRIVATE-NOTICE-99|Payer private batch note/);

  const rec1Html = renderModal(<ReceiptModal open disablePortal recipientViewMode isAuthenticated onClose={() => {}} transaction={rec1Tx} />);
  assert.match(rec1Html, /data-testid="payment-certificate-paper"/);
  assert.match(rec1Html, /Md\. Rafiqul Islam/);
  assert.match(rec1Html, /1,500\.25/);
  assert.doesNotMatch(rec1Html, /Tasnim|112233445566|2,499\.75|••••7788|karim\.private|01799998888|PRIVATE-NOTICE-99|Payer private batch note/);

  // 3. Recipient 2 (112233445566) sees only own row, own passengerId, own allocated total (2499.75), and zero Recipient 1 or payer private details in DOM or PDF
  const rec2Entries = collectReceivedPaymentEntries(
    [{ scope: 'acct_445566778899', transactions: [batchTravelTx] }],
    '112233445566',
    'Tasnim Chowdhury'
  );
  assert.equal(rec2Entries.length, 1);
  const rec2Tx = rec2Entries[0].redactedTransaction;
  assert.equal(isScopedRecipientTransaction(rec2Tx), true);
  assert.equal(rec2Tx.totalAmount, 2499.75);
  assert.equal(rec2Tx.items.length, 1);
  assert.equal(rec2Tx.items[0].passengerId, 'pax-tasnim');
  assert.equal(rec2Tx.travelDetails?.passengers?.length, 1);
  assert.equal(rec2Tx.travelDetails?.passengers?.[0]?.id, 'pax-tasnim');

  const rec2Cert = buildPaymentCertificateRecord(rec2Tx, true)!;
  assert.ok(rec2Cert);
  const rec2PdfText = buildCertificatePdfLines(rec2Cert).join('\n');
  assert.match(rec2PdfText, /Tasnim Chowdhury/);
  assert.match(rec2PdfText, /2,499\.75/);
  assert.doesNotMatch(rec2PdfText, /Rafiqul|882349102384|1,500\.25|••••3456|karim\.private|01799998888|PRIVATE-NOTICE-99|Payer private batch note/);

  const rec2Html = renderModal(<ReceiptModal open disablePortal recipientViewMode isAuthenticated onClose={() => {}} transaction={rec2Tx} />);
  assert.match(rec2Html, /data-testid="payment-certificate-paper"/);
  assert.match(rec2Html, /Tasnim Chowdhury/);
  assert.match(rec2Html, /2,499\.75/);
  assert.doesNotMatch(rec2Html, /Rafiqul|882349102384|1,500\.25|••••3456|karim\.private|01799998888|PRIVATE-NOTICE-99|Payer private batch note/);

  // 4. Fail closed if an unscoped multi-recipient batch record or record with payer contact fields is passed with recipientViewMode=true
  assert.equal(isScopedRecipientTransaction(batchTravelTx), false);
  const unscopedHtml = renderModal(<ReceiptModal open disablePortal recipientViewMode isAuthenticated onClose={() => {}} transaction={batchTravelTx} />);
  assert.match(unscopedHtml, /data-testid="recipient-unscoped-record-alert"/);
  assert.doesNotMatch(unscopedHtml, /data-testid="payment-certificate-paper"|Download PDF|>Print<|Md\. Rafiqul Islam|Tasnim Chowdhury|karim\.private/);
});
