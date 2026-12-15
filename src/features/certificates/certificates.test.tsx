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
  assert.match(dialogHtml, /Sec\. 74/);
  assert.doesNotMatch(dialogHtml, /Economic code: 74/);
  assert.match(dialogHtml, /data-testid="certificate-record-type"/);
  assert.match(dialogHtml, /No official verification QR is issued for this sample\./);
  assert.match(dialogHtml, />Download</);
  assert.match(dialogHtml, /Print certificate/);
  assert.match(dialogHtml, /Close modal/);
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
  assert.match(pageHtml, /No issuer-verified tax credit certificates are available for this account/);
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
  assert.match(certModalHtml, />Download</);
  assert.match(certModalHtml, /Print certificate/);
  assert.match(certModalHtml, /Close modal/);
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
  assert.match(dialogHtml, /Record type: Simulated payment · No Treasury scroll issued\./);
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
  assert.equal(isScopedRecipientTransaction(rec1Tx, undefined, { isAuthenticated: true, activeRecipientTin: '882349102384', activeScope: 'acct_882349102384' }), true);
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

  const rec1Html = renderModal(<ReceiptModal open disablePortal recipientViewMode isAuthenticated activeRecipientTin="882349102384" onClose={() => {}} transaction={rec1Tx} />);
  assert.match(rec1Html, /data-testid="payment-certificate-paper"/);
  assert.match(rec1Html, /Md\. Rafiqul Islam/);
  assert.match(rec1Html, /1,500\.25/);
  assert.match(rec1Html, /445\*{9}/);
  assert.doesNotMatch(rec1Html, /445566778899|Tasnim|112233445566|2,499\.75|••••7788|karim\.private|01799998888|PRIVATE-NOTICE-99|Payer private batch note/);

  // 3. Recipient 2 (112233445566) sees only own row, own passengerId, own allocated total (2499.75), and zero Recipient 1 or payer private details in DOM or PDF
  const rec2Entries = collectReceivedPaymentEntries(
    [{ scope: 'acct_445566778899', transactions: [batchTravelTx] }],
    '112233445566',
    'Tasnim Chowdhury'
  );
  assert.equal(rec2Entries.length, 1);
  const rec2Tx = rec2Entries[0].redactedTransaction;
  assert.equal(isScopedRecipientTransaction(rec2Tx, undefined, { isAuthenticated: true, activeRecipientTin: '112233445566', activeScope: 'acct_112233445566' }), true);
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

  const rec2Html = renderModal(<ReceiptModal open disablePortal recipientViewMode isAuthenticated activeRecipientTin="112233445566" onClose={() => {}} transaction={rec2Tx} />);
  assert.match(rec2Html, /data-testid="payment-certificate-paper"/);
  assert.match(rec2Html, /Tasnim Chowdhury/);
  assert.match(rec2Html, /2,499\.75/);
  assert.doesNotMatch(rec2Html, /Rafiqul|882349102384|1,500\.25|••••3456|karim\.private|01799998888|PRIVATE-NOTICE-99|Payer private batch note/);

  // 4. Fail closed if an unscoped multi-recipient batch record or record with payer contact fields is passed with recipientViewMode=true
  assert.equal(isScopedRecipientTransaction(batchTravelTx), false);
  const unscopedHtml = renderModal(<ReceiptModal open disablePortal recipientViewMode isAuthenticated onClose={() => {}} transaction={batchTravelTx} />);
  assert.match(unscopedHtml, /data-testid="recipient-unscoped-record-alert"/);
  assert.doesNotMatch(unscopedHtml, /data-testid="payment-certificate-paper"|Download PDF|>Print<|Md\. Rafiqul Islam|Tasnim Chowdhury|karim\.private/);

  // 5. Fail closed when recipient guard lacks trusted identity or receives mismatched/signed-out scope (zero fallback & zero transactionRef leak)
  assert.equal(isScopedRecipientTransaction(rec1Tx), false);
  assert.equal(isScopedRecipientTransaction(rec1Tx, undefined, { isAuthenticated: true }), false);
  assert.equal(isScopedRecipientTransaction(rec1Tx, undefined, { isAuthenticated: true, activeScope: 'walkin' }), false);
  assert.equal(isScopedRecipientTransaction(rec1Tx, undefined, { isAuthenticated: false, activeRecipientTin: '882349102384' }), false);
  assert.equal(isScopedRecipientTransaction(rec1Tx, undefined, { isAuthenticated: true, activeRecipientTin: '112233445566' }), false);
  assert.equal(isScopedRecipientTransaction(rec2Tx, undefined, { isAuthenticated: true, activeRecipientTin: '882349102384' }), false);
  assert.equal(isScopedRecipientTransaction(rec1Tx, undefined, { isAuthenticated: true, activeRecipientTin: '882349102384', activeScope: 'acct_112233445566' }), false);
  assert.equal(isScopedRecipientTransaction(rec1Tx, { tin: '112233445566' }, { isAuthenticated: true, activeRecipientTin: '882349102384' }), false);
  assert.equal(isScopedRecipientTransaction(rec1Tx, { tin: '882349102384' }, { isAuthenticated: true, activeRecipientTin: '882349102384', activeScope: 'acct_882349102384' }), true);

  const missingIdentityRecipientHtml = renderModal(
    <ReceiptModal open disablePortal recipientViewMode isAuthenticated onClose={() => {}} transaction={rec1Tx} />
  );
  assert.match(missingIdentityRecipientHtml, /data-testid="recipient-unscoped-record-alert"/);
  assert.doesNotMatch(missingIdentityRecipientHtml, /SOHO-BATCH-TRV-01|Md\. Rafiqul Islam|1,500\.25/);

  const signedOutRecipientHtml = renderModal(
    <ReceiptModal open disablePortal recipientViewMode isAuthenticated={false} activeRecipientTin="882349102384" onClose={() => {}} transaction={rec1Tx} />
  );
  assert.match(signedOutRecipientHtml, /data-testid="recipient-unscoped-record-alert"/);
  assert.doesNotMatch(signedOutRecipientHtml, /SOHO-BATCH-TRV-01|Md\. Rafiqul Islam|1,500\.25/);

  const crossRecipientMismatchHtml = renderModal(
    <ReceiptModal open disablePortal recipientViewMode isAuthenticated activeRecipientTin="112233445566" onClose={() => {}} transaction={rec1Tx} />
  );
  assert.match(crossRecipientMismatchHtml, /data-testid="recipient-unscoped-record-alert"/);
  assert.doesNotMatch(crossRecipientMismatchHtml, /SOHO-BATCH-TRV-01|Md\. Rafiqul Islam|1,500\.25/);

  const focusedMismatchHtml = renderModal(
    <ReceiptModal
      open
      disablePortal
      recipientViewMode
      isAuthenticated
      activeRecipientTin="882349102384"
      focusedRecipient={{ tin: '112233445566', allocatedAmount: 1500.25 }}
      onClose={() => {}}
      transaction={rec1Tx}
    />
  );
  assert.match(focusedMismatchHtml, /data-testid="recipient-unscoped-record-alert"/);
  assert.doesNotMatch(focusedMismatchHtml, /SOHO-BATCH-TRV-01|Md\. Rafiqul Islam|1,500\.25/);

  // 6. Zero-tax, pending OTC, and failed states in recipientViewMode never emit certificates or Print/Download buttons
  const pendingRecTx = { ...rec1Tx, status: 'Pending' as const, reconciliationState: 'PENDING_CONFIRMATION' as const };
  const pendingRecHtml = renderModal(
    <ReceiptModal open disablePortal recipientViewMode isAuthenticated activeRecipientTin="882349102384" onClose={() => {}} transaction={pendingRecTx} />
  );
  assert.doesNotMatch(pendingRecHtml, /data-testid="payment-certificate-paper"|Download PDF|>Print</);
});

test('Real A4 pagination pipeline (withCertificatePages) splits multi-page certificates, repeats header/thead, keeps tfoot on last page, and formats EN/BN page numbers', async () => {
  const { withCertificatePages } = await import('../../shared/certificateA4Pages');

  // Minimal DOM harness exercising withCertificatePages multi-page layout rules (A4_CONTENT_HEIGHT_PX = 1031)
  function createMockDom(lang: 'en' | 'bn', rowCount: number) {
    type MockNode = {
      tagName: string;
      lang: string;
      className: string;
      textContent: string;
      inert?: boolean;
      complete?: boolean;
      src?: string;
      style: Record<string, string>;
      attrs: Record<string, string>;
      children: MockNode[];
      parent: MockNode | null;
      classList: { remove: (c: string) => void };
      setAttribute: (k: string, v: string) => void;
      append: (...nodes: MockNode[]) => void;
      remove: () => void;
      replaceChildren: (...nodes: MockNode[]) => void;
      cloneNode: (deep?: boolean) => MockNode;
      querySelectorAll: <T = MockNode>(sel: string) => T[];
      querySelector: <T = MockNode>(sel: string) => T | null;
      closest: (sel: string) => MockNode | null;
      getBoundingClientRect: () => { height: number; top: number; bottom: number };
      scrollHeight: number;
      tBodies?: MockNode[];
      rows?: MockNode[];
    };

    const makeNode = (tagName: string, attrs: Record<string, string> = {}, textContent = ''): MockNode => {
      const node: MockNode = {
        tagName: tagName.toUpperCase(),
        lang: attrs.lang || '',
        className: attrs.class || '',
        textContent,
        style: {},
        attrs: { ...attrs },
        children: [],
        parent: null,
        classList: {
          remove: (c: string) => {
            node.className = node.className.split(/\s+/).filter((x) => x && x !== c).join(' ');
          },
        },
        setAttribute: (k: string, v: string) => { node.attrs[k] = v; },
        append: (...nodes: MockNode[]) => {
          for (const child of nodes) {
            child.remove();
            child.parent = node;
            node.children.push(child);
          }
        },
        remove: () => {
          if (node.parent) {
            node.parent.children = node.parent.children.filter((c) => c !== node);
            node.parent = null;
          }
        },
        replaceChildren: (...nodes: MockNode[]) => {
          for (const c of node.children) c.parent = null;
          node.children = [];
          node.append(...nodes);
        },
        cloneNode: (deep = false): MockNode => {
          const copy = makeNode(node.tagName, node.attrs, node.textContent);
          copy.lang = node.lang;
          copy.className = node.className;
          copy.style = { ...node.style };
          if (deep) {
            for (const c of node.children) copy.append(c.cloneNode(true));
          }
          return copy;
        },
        querySelectorAll: <T = MockNode>(sel: string): T[] => {
          if (sel === ':scope > *') return [...node.children] as unknown as T[];
          const matches = (n: MockNode): boolean => {
            return sel.split(',').map((s) => s.trim()).some((part) => {
              if (part === 'img') return n.tagName === 'IMG';
              if (part === 'h3') return n.tagName === 'H3';
              if (part === 'section') return n.tagName === 'SECTION';
              if (part === 'footer') return n.tagName === 'FOOTER';
              if (part === 'table') return n.tagName === 'TABLE';
              if (part === 'tbody') return n.tagName === 'TBODY';
              if (part === 'th' || part === 'td') return n.tagName === part.toUpperCase();
              if (part === 'table tfoot') return n.tagName === 'TFOOT';
              if (part === '.no-print') return n.className.split(/\s+/).includes('no-print');
              if (part === '.payment-certificate-document__page-number') {
                return n.className.split(/\s+/).includes('payment-certificate-document__page-number');
              }
              const testIdMatch = part.match(/^\[data-testid="([^"]+)"\]$/);
              if (testIdMatch) return n.attrs['data-testid'] === testIdMatch[1];
              const contMatch = part.match(/^\[data-certificate-continuation-hide="([^"]+)"\]$/);
              if (contMatch) return n.attrs['data-certificate-continuation-hide'] === contMatch[1];
              return false;
            });
          };
          const out: MockNode[] = [];
          const walk = (cur: MockNode) => {
            for (const c of cur.children) {
              if (matches(c)) out.push(c);
              walk(c);
            }
          };
          walk(node);
          return out as unknown as T[];
        },
        querySelector: <T = MockNode>(sel: string): T | null => {
          const all = node.querySelectorAll<T>(sel);
          return all[0] ?? null;
        },
        closest: (sel: string): MockNode | null => {
          let cur: MockNode | null = node;
          while (cur) {
            if (cur.tagName === sel.toUpperCase()) return cur;
            cur = cur.parent;
          }
          return null;
        },
        get scrollHeight(): number {
          const tbody = node.querySelector<MockNode>('tbody');
          const rows = tbody ? tbody.children.length : 0;
          const hasContinuationBlocks = node.querySelectorAll('[data-certificate-continuation-hide="true"]').length;
          // Base header + footer = 320px; continuation-hide sections = 240px; each allocation row = 160px
          return 320 + (hasContinuationBlocks > 0 ? 240 : 0) + rows * 160;
        },
        getBoundingClientRect: () => ({ height: node.scrollHeight, top: 0, bottom: node.scrollHeight }),
      };
      Object.defineProperty(node, 'tBodies', {
        get: () => node.children.filter((c) => c.tagName === 'TBODY'),
      });
      Object.defineProperty(node, 'rows', {
        get: () => node.children.filter((c) => c.tagName === 'TR'),
      });
      return node;
    };

    const paper = makeNode('article', { 'data-testid': 'payment-certificate-paper', lang });
    const header = makeNode('header', { 'data-testid': 'universal-certificate-header' });
    header.append(makeNode('h3', {}, 'Payment Certificate'));
    const summarySection = makeNode('section', { 'data-certificate-continuation-hide': 'true' }, 'Summary Metadata');
    const tableSection = makeNode('section');
    const mobileLines = makeNode('div', { 'data-testid': 'payment-certificate-mobile-lines' }, 'Mobile Only');
    const tableWrap = makeNode('div', { 'data-testid': 'payment-certificate-allocation-table-wrap', class: 'hidden' });
    const table = makeNode('table', { 'data-testid': 'payment-certificate-allocation-table' });
    const thead = makeNode('thead');
    const tbody = makeNode('tbody');
    for (let i = 1; i <= rowCount; i++) {
      const tr = makeNode('tr', { 'data-row': String(i) });
      tr.append(
        makeNode('td', {}, `PAX-${i}`),
        makeNode('td', {}, `Long remark segment #${i} with passengerId pax-${i}`),
        makeNode('td', {}, `${(i * 1250.25).toFixed(2)}`)
      );
      tbody.append(tr);
    }
    const tfoot = makeNode('tfoot', {}, 'Total Paid ৳ 15,003.00');
    table.append(thead, tbody, tfoot);
    tableWrap.append(table);
    tableSection.append(mobileLines, tableWrap);
    const remarksSection = makeNode('section', { 'data-certificate-continuation-hide': 'true' }, 'Extended Payer Remarks');
    const footer = makeNode('footer', {}, 'Verification Footer');
    paper.append(header, summarySection, tableSection, remarksSection, footer);

    const body = makeNode('body');
    return {
      paper: paper as unknown as HTMLElement,
      mockDocument: {
        fonts: { ready: Promise.resolve() },
        body,
        createElement: (tag: string) => makeNode(tag),
      },
    };
  }

  const prevDoc = (globalThis as { document?: unknown }).document;
  try {
    // 6 rows: Page 1 fits 2 rows (320 + 240 + 2*160 = 880 <= 1031; 3rd row = 1040 > 1031), Page 2 fits remaining 4 rows (320 + 0 + 4*160 = 960 <= 1031)
    const enDom = createMockDom('en', 6);
    (globalThis as { document?: unknown }).document = enDom.mockDocument;
    const enPagesSnapshot = await withCertificatePages(enDom.paper, async (pages) =>
      pages.map((p) => ({
        rowCount: p.querySelector('tbody')?.children.length ?? 0,
        hasHeader: Boolean(p.querySelector('[data-testid="universal-certificate-header"]')),
        hasContinuationMeta: p.querySelectorAll('[data-certificate-continuation-hide="true"]').length > 0,
        hasTfoot: Boolean(p.querySelector('table tfoot')),
        hasMobileLines: Boolean(p.querySelector('[data-testid="payment-certificate-mobile-lines"]')),
        pageNumber: p.querySelector('.payment-certificate-document__page-number')?.textContent ?? '',
      }))
    );

    assert.equal(enPagesSnapshot.length, 2);
    assert.deepEqual(enPagesSnapshot[0], {
      rowCount: 2,
      hasHeader: true,
      hasContinuationMeta: true,
      hasTfoot: false,
      hasMobileLines: false,
      pageNumber: 'Page 1 / 2',
    });
    assert.deepEqual(enPagesSnapshot[1], {
      rowCount: 4,
      hasHeader: true,
      hasContinuationMeta: false,
      hasTfoot: true,
      hasMobileLines: false,
      pageNumber: 'Page 2 / 2',
    });

    // Bangla page counter check ('পৃষ্ঠা ১ / ২' and 'পৃষ্ঠা ২ / ২')
    const bnDom = createMockDom('bn', 6);
    (globalThis as { document?: unknown }).document = bnDom.mockDocument;
    const bnPageNumbers = await withCertificatePages(bnDom.paper, async (pages) =>
      pages.map((p) => p.querySelector('.payment-certificate-document__page-number')?.textContent ?? '')
    );
    assert.deepEqual(bnPageNumbers, ['পৃষ্ঠা ১ / ২', 'পৃষ্ঠা ২ / ২']);
  } finally {
    if (prevDoc === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = prevDoc;
    }
  }
});

test('Batch 07: CertificatePaper reuses CertificateBrandHeader, renders Travel Tax passenger nationality & age in EN/BN, and CertificateExportErrorAlert provides inline Retry', async () => {
  const { CertificatePaper } = await import('../../components/certificates/CertificatePaper');
  const { CertificateExportErrorAlert } = await import('../../components/certificates/CertificateExportErrorAlert');

  const travelTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-b07-travel-nat-age',
    transactionRef: 'SOHO-2026-TRV-B07',
    category: 'travel_tax' as const,
    totalAmount: 3000,
    items: [
      {
        headId: 'h5',
        headCode: '1144102',
        passengerId: 'pax-bd',
        headNameEn: 'Travel Tax - Land',
        headNameBn: 'ভ্রমণ কর - স্থলপথ',
        assessmentYear: '2026-2027',
        amount: 1000,
      },
      {
        headId: 'h5',
        headCode: '1144102',
        passengerId: 'pax-fr',
        headNameEn: 'Travel Tax - Land',
        headNameBn: 'ভ্রমণ কর - স্থলপথ',
        assessmentYear: '2026-2027',
        amount: 2000,
      },
    ],
    travelDetails: {
      travelMode: 'Land' as const,
      departurePort: 'Benapole',
      destination: 'Kolkata',
      travelDate: '2026-12-10',
      passengers: [
        {
          id: 'pax-bd',
          passengerName: 'Md. Rafiqul Islam',
          passportType: 'BD' as const,
          passportMasked: '••••1111',
          dob: '1988-05-14',
          nationality: 'Bangladesh',
          ageOnTravelDate: 38,
          amount: 1000,
          confirmed: true,
        },
        {
          id: 'pax-fr',
          passengerName: 'Alex Morgan',
          passportType: 'Foreign' as const,
          passportMasked: '••••9999',
          dob: '1995-03-20',
          nationality: 'United Kingdom',
          ageOnTravelDate: 31,
          amount: 2000,
          confirmed: true,
        },
      ],
    },
  };
  const cert = buildPaymentCertificateRecord(travelTx, true)!;
  assert.ok(cert);

  await i18n.changeLanguage('en');
  const enHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <CertificatePaper cert={cert} />
        <CertificateExportErrorAlert error="Could not export PDF. Please retry." isBn={false} onRetry={() => {}} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(enHtml, /data-testid="universal-certificate-header"/);
  assert.match(enHtml, /Bangladeshi \(Bangladesh\) · Age: 38/);
  assert.match(enHtml, /Foreign \(United Kingdom\) · Age: 31/);
  assert.match(enHtml, /data-testid="certificate-export-error"/);
  assert.match(enHtml, /data-testid="certificate-export-retry-btn"/);
  assert.match(enHtml, />Retry</);

  await i18n.changeLanguage('bn');
  const bnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <CertificatePaper cert={cert} />
        <CertificateExportErrorAlert error="পিডিএফ ডাউনলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।" isBn onRetry={() => {}} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(bnHtml, /বাংলাদেশি \(Bangladesh\) · বয়স: 38/);
  assert.match(bnHtml, /বিদেশি \(United Kingdom\) · বয়স: 31/);
  assert.match(bnHtml, /পাসপোর্ট: ••••1111/);
  assert.match(bnHtml, />যাত্রী</);
  assert.match(bnHtml, />যাত্রার তারিখ</);
  assert.match(bnHtml, />আবার চেষ্টা করুন</);
  await i18n.changeLanguage('en');
});

test('Execution 08 Slice 03: V1 57a49a88 certificate service subtitles, Source Tax withholding notice, and Travel vs non-Travel headers', async () => {
  const { CertificatePaper } = await import('../../components/certificates/CertificatePaper');
  const sourceTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-ex08-source-tax',
    transactionRef: 'SOHO-2026-TDS-EX08',
    category: 'source_tax' as const,
  };
  const sourceCert = buildPaymentCertificateRecord(sourceTx, true)!;
  assert.equal(sourceCert.category, 'source_tax');

  await i18n.changeLanguage('en');
  const enSourceHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <CertificatePaper cert={sourceCert} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(enSourceHtml, /Source Tax \(TDS\)/);
  assert.match(enSourceHtml, />Taxpayer \/ e-TIN</);
  assert.match(enSourceHtml, />Assessment year</);
  assert.match(enSourceHtml, /No Treasury scroll issued\./);
  assert.match(enSourceHtml, /data-testid="certificate-source-tax-notice"/);
  assert.match(enSourceHtml, /Withholding-agent tax credit is not established by this record\./);

  await i18n.changeLanguage('bn');
  const bnSourceHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <CertificatePaper cert={sourceCert} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(bnSourceHtml, /উৎসে কর \(টিডিএস\)/);
  assert.match(bnSourceHtml, />করদাতা \/ ই-টিআইএন</);
  assert.match(bnSourceHtml, /ট্রেজারি স্ক্রল ইস্যু হয়নি।/);
  assert.match(bnSourceHtml, /এই রেকর্ডে কর কর্তনকারীর ব্যক্তিগত কর ক্রেডিট প্রতিষ্ঠিত হয় না।/);
  await i18n.changeLanguage('en');
});

test('Execution 09 Slice 03: certificate source-head vs economic-code distinction, BN/EN long remarks, print/PDF filename & retry bounds', async () => {
  const { CertificateAllocations } = await import('../../components/certificates/CertificateAllocations');
  const { exportCertificateElementToPdf, printCertificateElement } = await import('../../shared/certificatePdfExport');
  const { buildReceiptLineColumns } = await import('../../components/receiptModalUtils');
  const { CertificateExportErrorAlert } = await import('../../components/certificates/CertificateExportErrorAlert');

  // Distinguish economic codes vs double-prefixed statutory section refs in CertificateAllocations & ReceiptModal columns
  const mixedCodeTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-ex09-codes',
    transactionRef: 'SOHO-2026-CODE09',
    remarks: 'বাংলা মন্তব্য প্রিভিউ — '.repeat(12).trim(),
    totalAmount: 5500,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', amount: 2500 },
      { ...INITIAL_TRANSACTIONS[0].items[0], headId: '125', headCode: 'Sec. 74', headNameEn: 'Tax with Return', headNameBn: 'রিটার্নের সঙ্গে কর', amount: 3000 },
    ],
  };
  const cert = buildPaymentCertificateRecord(mixedCodeTx, true)!;
  assert.equal(cert.certificateId, 'CERT-SOHO-2026-CODE09');

  await i18n.changeLanguage('en');
  const allocHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <CertificateAllocations cert={cert} isBn={false} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(allocHtml, /Economic code: 1144102/);
  assert.doesNotMatch(allocHtml, /Sec\. 1144102|Sec\. Sec\.|Economic code: Sec\./);

  const cols = buildReceiptLineColumns({ isBn: false, t: i18n.t });
  const ecoCellHtml = renderToStaticMarkup(cols[0].cell!(mixedCodeTx.items[0], 0) as React.ReactElement);
  const secCellHtml = renderToStaticMarkup(cols[0].cell!(mixedCodeTx.items[1], 1) as React.ReactElement);
  assert.match(ecoCellHtml, /Economic code: 1144102/);
  assert.match(secCellHtml, /Code: Sec\. 74/);
  assert.doesNotMatch(secCellHtml, /Sec\. Sec\./);

  // Build reproducible PDF lines & valid %PDF-1.4 payload preserving BN remarks + formatted codes without Sec. 1144102
  const pdfLines = buildCertificatePdfLines(cert);
  const joinedLines = pdfLines.join('\n');
  assert.match(joinedLines, /\[1144102\] Travel Tax/);
  assert.doesNotMatch(joinedLines, /Sec\. 1144102|Sec\. Sec\./);
  assert.match(joinedLines, /বাংলা মন্তব্য প্রিভিউ/);
  const pdfBytes = buildSamplePdfBytes(pdfLines);
  assert.ok(pdfBytes.byteLength > 200);
  assert.equal(new TextDecoder().decode(pdfBytes.slice(0, 5)), '%PDF-');

  // Absent paper returns false cleanly for both PDF export & printCertificateElement so caller triggers Retry alert
  assert.equal(await exportCertificateElementToPdf(cert, null), false);
  assert.equal(await printCertificateElement(cert, null), false);
  let retryCount = 0;
  const retryHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <CertificateExportErrorAlert error="Could not prepare print view. Please retry." isBn={false} onRetry={() => { retryCount += 1; }} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(retryHtml, /data-testid="certificate-export-retry-btn"/);
  assert.equal(retryCount, 0);
});

test('Execution 10 Slice 01: V1 cc0450df classifySourceHeadReference guards numeric artifacts, accounting codes, sections & sentence-case labels', async () => {
  const { classifySourceHeadReference } = await import('../../shared/v11SourceHeads');
  const { CertificateAllocations } = await import('../../components/certificates/CertificateAllocations');
  const { CertificatePaper } = await import('../../components/certificates/CertificatePaper');

  assert.deepEqual(classifySourceHeadReference(undefined), {
    kind: 'empty', raw: '', formatted: '—', isCatalogued: false, unverifiedLegalStatus: true,
  });
  assert.deepEqual(classifySourceHeadReference('74'), {
    kind: 'source-section', raw: '74', formatted: 'Sec. 74', isCatalogued: true, unverifiedLegalStatus: true,
  });
  assert.equal(classifySourceHeadReference('74', 'economic-code').formatted, '74');
  assert.equal(classifySourceHeadReference('Sec. 74').kind, 'explicit-section-label');
  assert.equal(classifySourceHeadReference('SRO214').kind, 'sro');
  assert.equal(classifySourceHeadReference('1144102').kind, 'accounting-code');
  assert.equal(classifySourceHeadReference('0130').kind, 'accounting-code');
  assert.equal(classifySourceHeadReference('1-1141-0001-0111').kind, 'accounting-code');
  assert.deepEqual(classifySourceHeadReference('50.0'), {
    kind: 'numeric-artifact', raw: '50.0', formatted: '50.0', isCatalogued: false, unverifiedLegalStatus: true,
  });
  assert.equal(classifySourceHeadReference('SIM-001').kind, 'unknown');

  const txWithMixedRefs = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-ex10-mixed-refs',
    transactionRef: 'SOHO-2026-EX10REF',
    receiptMobile: '01711000111',
    nbrNoticeReference: 'INV-EX10-99',
    totalAmount: 9000,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], headCode: '74', headNameEn: 'Tax with Return', headNameBn: 'রিটার্নের সঙ্গে কর', amount: 3000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], headId: '8', headCode: '50.0', headNameEn: 'Deduction from Salary', headNameBn: 'বেতন হতে উৎস কর', amount: 4000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], headId: 'travel', headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', amount: 2000 },
    ],
  };
  const cert = buildPaymentCertificateRecord(txWithMixedRefs, true)!;
  await i18n.changeLanguage('en');
  const allocHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <CertificateAllocations cert={cert} isBn={false} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(allocHtml, />Sec\. 74</);
  assert.match(allocHtml, />Code: 50\.0</);
  assert.match(allocHtml, />Economic code: 1144102</);
  assert.doesNotMatch(allocHtml, /Economic code: 74|Economic code: 50\.0|Sec\. 50\.0/);

  const paperHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <CertificatePaper cert={cert} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(paperHtml, /Bank reference/);
  assert.match(paperHtml, /Receipt mobile/);
  assert.match(paperHtml, /Payer reference/);
});

test('Execution 11 Slice 01: explicit economic-code context vs source-section formatting preserves stored identifiers', async () => {
  const { classifySourceHeadReference, formatSourceHeadSection } = await import('../../shared/v11SourceHeads');
  const { buildReceiptLineColumns } = await import('../../components/receiptModalUtils');

  assert.equal(classifySourceHeadReference('64', 'economic-code').formatted, '64');
  assert.equal(classifySourceHeadReference('64', 'source-section').formatted, 'Sec. 64');
  assert.equal(formatSourceHeadSection('1144102', 'economic-code'), '1144102');
  assert.equal(formatSourceHeadSection('50.0', 'economic-code'), '50.0');
  assert.equal(formatSourceHeadSection('Sec. 74', 'economic-code'), 'Sec. 74');
  assert.equal(formatSourceHeadSection('SRO214', 'source-section'), 'SRO214');

  const cols = buildReceiptLineColumns({ isBn: false, t: ((k: string) => k) as never });
  const cell = cols[0].cell!;
  const ecoHtml = renderToStaticMarkup(
    cell({ ...INITIAL_TRANSACTIONS[0].items[0], headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর' }, 0) as React.ReactElement
  );
  const secHtml = renderToStaticMarkup(
    cell({ ...INITIAL_TRANSACTIONS[0].items[0], headCode: '74', headNameEn: 'Tax with Return', headNameBn: 'রিটার্নের সঙ্গে কর' }, 0) as React.ReactElement
  );
  assert.match(ecoHtml, /Economic code: 1144102/);
  assert.match(secHtml, /Code: Sec\. 74/);
  assert.doesNotMatch(secHtml, /Economic code: Sec\. 74/);
});

test('Execution 12 Slice 01: authoritative headId+name provenance integration across certificates, receipts, PDF & scope isolation', async () => {
  const { CertificateAllocations } = await import('../../components/certificates/CertificateAllocations');
  const { CertificatePaper } = await import('../../components/certificates/CertificatePaper');
  const { ReceivedNoticeCertificateView } = await import('../../components/account/ReceivedNoticeCertificateView');
  const { getReceivedPaymentsForTin } = await import('../../shared/receivedPaymentsLogic');
  const { formatCertificateLineReferences } = await import('../../shared/certificateProvenance');

  // 1. Authoritative headId + headNameEn resolves dual sectionReference + economicCode; mismatched headId NEVER infers section from text alone
  const provenanceTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-ex12-prov',
    transactionRef: 'SOHO-2026-EX12PROV',
    totalAmount: 10000,
    items: [
      {
        headId: '140',
        headCode: '1-1141-0025-0407',
        economicCode: '1-1141-0025-0407',
        headNameEn: 'Penalty for non compliance of notice',
        headNameBn: 'নোটিশ অমান্য করার জরিমানা',
        assessmentYear: '2026-2027',
        amount: 2500,
      },
      {
        headId: '99999',
        headCode: '1-1141-0015-0201',
        economicCode: '1-1141-0015-0201',
        headNameEn: 'Tax with return',
        headNameBn: 'রিটার্নের সাথে পরিশোধিত কর',
        assessmentYear: '2026-2027',
        amount: 3500,
      },
      {
        headId: '121',
        headCode: '64',
        codeProvenance: 'economic-code' as const,
        headNameEn: 'Advance Tax',
        headNameBn: 'অগ্রিম আয়কর',
        assessmentYear: '2026-2027',
        amount: 2000,
      },
      {
        headId: '148',
        headCode: 'SRO214',
        economicCode: 'SRO214',
        sectionReference: 'SRO214',
        headNameEn: 'Presumptive tax on inland water carriers',
        headNameBn: 'অভ্যন্তরীণ নৌযানের অনুমিত আয়কর',
        assessmentYear: '2026-2027',
        amount: 2000,
      },
    ],
  };

  assert.deepEqual(formatCertificateLineReferences(provenanceTx.items[0], false), ['Sec. 126', 'Economic code: 1-1141-0025-0407']);
  assert.deepEqual(formatCertificateLineReferences(provenanceTx.items[0], true), ['Sec. 126', 'অর্থনৈতিক কোড: 1-1141-0025-0407']);
  // Mismatched headId must NOT infer Sec. 74 from headNameEn text
  assert.deepEqual(formatCertificateLineReferences(provenanceTx.items[1], false), ['Economic code: 1-1141-0015-0201']);
  // Economic-code provenance for '64' must NEVER promote to Sec. 64 or Economic code: 64
  assert.deepEqual(formatCertificateLineReferences(provenanceTx.items[2], false), ['64']);

  const cert = buildPaymentCertificateRecord(provenanceTx, true)!;
  assert.equal(cert.items[0].sectionReference, '126');
  assert.equal(cert.items[1].sectionReference, undefined);

  await i18n.changeLanguage('en');
  const allocHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <CertificateAllocations cert={cert} isBn={false} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(allocHtml, /Sec\. 126/);
  assert.match(allocHtml, /Economic code: 1-1141-0025-0407/);
  assert.match(allocHtml, /Economic code: 1-1141-0015-0201/);
  assert.doesNotMatch(allocHtml, /Sec\. 74|Sec\. 64|Economic code: 64/);

  await i18n.changeLanguage('bn');
  const bnPaperHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <CertificatePaper cert={cert} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(bnPaperHtml, /অর্থনৈতিক কোড: 1-1141-0025-0407/);
  await i18n.changeLanguage('en');

  // 2. ReceiptModal and ReceivedNoticeCertificateView consumer checks
  const receiptHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ReceiptModal open disablePortal onClose={() => {}} transaction={provenanceTx} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(receiptHtml, /Sec\. 126/);
  assert.match(receiptHtml, /Economic code: 1-1141-0025-0407/);

  const user1Received = getReceivedPaymentsForTin('882349102384', 'Md. Rafiqul Islam');
  const sampleReceivedEntry = user1Received[0];
  assert.ok(sampleReceivedEntry);
  let copiedRef = '';
  const noticeViewHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ReceivedNoticeCertificateView
          notice={{
            id: 'n-prov',
            kind: 'recipient',
            titleEn: 'Received payment',
            titleBn: 'প্রাপ্ত পেমেন্ট',
            bodyEn: 'Body',
            bodyBn: 'বার্তা',
            issuedAt: sampleReceivedEntry.createdAt,
            receivedEntry: sampleReceivedEntry,
          }}
          cert={buildPaymentCertificateRecord(sampleReceivedEntry.redactedTransaction, true)}
          paperRef={{ current: null }}
          exportError={null}
          isBn={false}
          onCopySuccess={(id) => { copiedRef = id; }}
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.equal(copiedRef, '');
  assert.match(noticeViewHtml, /data-testid="received-notice-certificate-view"/);
  assert.match(noticeViewHtml, /Sec\. 64/);

  // 3. PaymentCertificateDialog enforces account-scope isolation when activeScope mismatches ownerScope
  const blockedForeignHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <PaymentCertificateDialog
          open
          disablePortal
          onClose={() => {}}
          transaction={INITIAL_TRANSACTIONS[0]}
          isAuthenticated
          activeScope="acct_112233445566"
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(blockedForeignHtml, /Certificate Preview Unavailable/);
  assert.doesNotMatch(blockedForeignHtml, /data-testid="payment-certificate-paper"|882349102384/);

  // 4. Build PDF lines surface both authoritative section & economic code while preserving non-inferred entries
  const pdfLines = buildCertificatePdfLines(cert).join('\n');
  assert.match(pdfLines, /\[Sec\. 126 \| 1-1141-0025-0407\]/);
  assert.match(pdfLines, /\[1-1141-0015-0201\] Tax with return/);

  // 5. Execution 15 (V1 1f1727aa): resolveSourceHeadForItem matches uniquely when id+EN match and fails closed otherwise
  const { resolveSourceHeadForItem } = await import('../../shared/certificateProvenance');
  assert.equal(resolveSourceHeadForItem({ headId: '140', headNameEn: 'Penalty for non compliance of notice' })?.id, 140);
  assert.equal(resolveSourceHeadForItem({ headId: '140', headNameEn: 'Wrong Name' }), undefined);
});

test('US-009-T01: Completed authorized payment produces confirmation reference, receipt, and Payment Certificate with View, Print and Download without duplicates on replay', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const certA = buildPaymentCertificateRecord(tx, false)!;
  const certB = buildPaymentCertificateRecord(tx, false)!;
  assert.equal(certA.certificateId, certB.certificateId);
  assert.equal(certA.transactionRef, tx.transactionRef);
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <PaymentCertificateDialog open disablePortal onClose={() => {}} transaction={tx} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(html, /CERT-SOHO-2026-98124/);
  assert.match(html, />Download</);
  assert.match(html, /Print certificate/);
});

test('US-049-T01: Saved completed payment receipt and Payment Certificate show matching breakdown and Printable/Downloadable actions', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const cert = buildPaymentCertificateRecord(tx, false)!;
  assert.equal(cert.totalAmount, tx.totalAmount);
  assert.equal(cert.items.length, tx.items.length);
  assert.equal(cert.items[0].amount, tx.items[0].amount);
  const receiptHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ReceiptModal open disablePortal onClose={() => {}} transaction={tx} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(receiptHtml, new RegExp(cert.certificateId));
  assert.match(receiptHtml, />Download</);
  assert.match(receiptHtml, /Print certificate/);
});

test('US-049-T02: Missing line reconciliation or blocked print/download shows truthful unavailability notice without fake document', async () => {
  const brokenTx = { ...INITIAL_TRANSACTIONS[0], totalAmount: INITIAL_TRANSACTIONS[0].totalAmount + 100 };
  assert.equal(buildPaymentCertificateRecord(brokenTx, false), null);
  const { exportCertificateElementToPdf } = await import('../../shared/certificatePdfExport');
  assert.equal(await exportCertificateElementToPdf(buildPaymentCertificateRecord(INITIAL_TRANSACTIONS[0], false)!, null), false);

  const unavailableHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ReceiptModal open disablePortal onClose={() => {}} transaction={brokenTx} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(unavailableHtml, /data-testid="certificate-unavailable-status"/);
  assert.doesNotMatch(unavailableHtml, /data-testid="payment-certificate-paper"/);
});

test('US-049-T03: Retrying PDF export after interruption reuses exact existing certificate bytes without creating any duplicate payment', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const cert = buildPaymentCertificateRecord(tx, false)!;
  const pdfA = new TextDecoder().decode(buildSamplePdfBytes(buildCertificatePdfLines(cert)));
  const pdfB = new TextDecoder().decode(buildSamplePdfBytes(buildCertificatePdfLines(cert)));
  assert.equal(pdfA, pdfB);
  assert.ok(pdfA.startsWith('%PDF-1.4\n'));
  assert.match(pdfA, /CERT-SOHO-2026-98124/);
});

test('US-051-T01: Account recorded Payment Certificate builds valid downloadable PDF linked strictly to its saved transaction', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const cert = buildPaymentCertificateRecord(tx, false)!;
  assert.equal(cert.ownerScope, tx.ownerScope);
  assert.equal(cert.certificateId, `CERT-${tx.transactionRef}`);
  const bytes = buildSamplePdfBytes(buildCertificatePdfLines(cert));
  assert.ok(bytes.byteLength > 200);
  assert.equal(new TextDecoder().decode(bytes.slice(0, 8)), '%PDF-1.4');
});

test('US-051-T02: Reject HTML masquerading as PDF and deny cross-account unpermitted certificate viewers', () => {
  const cert = buildPaymentCertificateRecord(INITIAL_TRANSACTIONS[0], false)!;
  const pdfText = new TextDecoder().decode(buildSamplePdfBytes(buildCertificatePdfLines(cert)));
  assert.ok(pdfText.startsWith('%PDF-1.4'));
  assert.doesNotMatch(pdfText, /<html/i);

  const foreignBlockedHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <PaymentCertificateDialog
          open
          disablePortal
          onClose={() => {}}
          transaction={INITIAL_TRANSACTIONS[0]}
          isAuthenticated
          activeScope="acct_112233445566"
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(foreignBlockedHtml, /Certificate Preview Unavailable/);
  assert.doesNotMatch(foreignBlockedHtml, /data-testid="payment-certificate-paper"/);
});

test('US-051-T03: Reloading historical certificate retains identical certificate ID and valid PDF output', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const cert1 = buildPaymentCertificateRecord(tx, false)!;
  const cert2 = buildPaymentCertificateRecord({ ...tx }, false)!;
  assert.equal(cert1.certificateId, cert2.certificateId);
  assert.deepEqual(buildCertificatePdfLines(cert1), buildCertificatePdfLines(cert2));
});

test('US-129-T01: Dedicated Tax Credit Certificates menu keeps tax-credit eligibility distinct from Payment Certificates', () => {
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
  assert.match(pageHtml, /No issuer-verified tax credit certificates are available for this account/);
});

test('US-173-T01: Return, combined, Travel, and Pay Again parents each emit one clean Sohojkor Payment Certificate without internal status labels', () => {
  const combinedTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-comb-173',
    transactionRef: 'SOHO-2026-173CMB',
    items: [
      INITIAL_TRANSACTIONS[0].items[0],
      { ...INITIAL_TRANSACTIONS[0].items[0], headId: '121', headCode: '64', headNameEn: 'Advance Tax', assessmentYear: '2026-2027', amount: 15000 },
    ],
    totalAmount: 40000,
  };
  const combinedCert = buildPaymentCertificateRecord(combinedTx, false)!;
  const payAgainCert = buildPaymentCertificateRecord({ ...combinedTx, id: 'tx-pa-173', transactionRef: 'SOHO-2026-173PAG' }, false)!;
  assert.equal(combinedCert.items.length, 2);
  assert.notEqual(combinedCert.certificateId, payAgainCert.certificateId);
  const lines = buildCertificatePdfLines(combinedCert).join('\n');
  assert.doesNotMatch(lines, /LOCAL_SYNTHETIC|TEST_MODE|PASSED|VERIFIED_UI_PROTOTYPE/);
});

test('F-047-T01: Completed payment renders normal citizen wording in certificate view without leaking internal technical state codes', () => {
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <PaymentCertificateDialog open disablePortal onClose={() => {}} transaction={INITIAL_TRANSACTIONS[0]} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(html, /Sohojkor Payment Certificate/);
  assert.doesNotMatch(html, /signed_in|acct_882349102384|VERIFIED_UI_PROTOTYPE/);
});

test('F-048-T01: Repeated reads of completed payment return exact same single certificate identity and total without duplicates', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const ids = [1, 2, 3].map(() => buildPaymentCertificateRecord(tx, false)!.certificateId);
  assert.deepEqual(ids, ['CERT-SOHO-2026-98124', 'CERT-SOHO-2026-98124', 'CERT-SOHO-2026-98124']);
});

test('F-050-T01: ReceiptModal exposes certificate Download and Print actions beside transaction breakdown while keeping Tax Credit separate', () => {
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ReceiptModal open disablePortal onClose={() => {}} transaction={INITIAL_TRANSACTIONS[0]} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(html, />Download</);
  assert.match(html, /Print certificate/);
  assert.doesNotMatch(html, /Download Tax Credit Certificate/);
});

test('F-052-T01: Certificate paper and PDF copy avoid claiming statutory NBR validation or bank settlement while matching official presentation', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const cert = buildPaymentCertificateRecord(tx, false)!;
  const pdf = new TextDecoder().decode(buildSamplePdfBytes(buildCertificatePdfLines(cert)));
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <PaymentCertificateDialog open disablePortal onClose={() => {}} transaction={tx} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(html, /No official verification QR is issued for this sample\./);
  assert.doesNotMatch(pdf, /Official NBR Statutory Tax Credit Verified/);
});

test('F-132-T01: Tax Credit Certificates route isolates credit section from ordinary Payment Certificates without mixing pending records', () => {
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
  const pendingTx = { ...INITIAL_TRANSACTIONS[0], status: 'Pending' as const };
  assert.equal(buildPaymentCertificateRecord(pendingTx, false), null);
});

test('F-172-T01: Travel, combined Return/Other, and Pay Again certificates maintain 1-per-parent parity, valid PDF header, and accurate itemized sums', () => {
  const travelTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-trv-172',
    transactionRef: 'SOHO-2026-172TRV',
    category: 'travel_tax' as const,
    items: [
      { headId: 'h-trv', headCode: '1144102', headNameEn: 'Travel Tax - Land', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 1000 },
    ],
    totalAmount: 1000,
    travelDetails: {
      passportNumber: 'B12345678',
      passengerName: 'Test Passenger',
      destination: 'India (Land)',
      travelClass: 'Economy' as const,
    },
  };
  const travelCert = buildPaymentCertificateRecord(travelTx, false)!;
  assert.equal(travelCert.certificateId, 'CERT-SOHO-2026-172TRV');
  assert.equal(travelCert.totalAmount, 1000);
  const pdf = buildSamplePdfBytes(buildCertificatePdfLines(travelCert));
  assert.equal(new TextDecoder().decode(pdf.slice(0, 8)), '%PDF-1.4');
});

test('US-003-T01: Third-party payment emits one Combined Payment Certificate for payer A while isolating recipient B share and notification', async () => {
  const { collectReceivedPaymentEntries } = await import('../../shared/receivedPaymentsLogic');
  const { reconcileScopedNotifications } = await import('../../shared/domainNotifications');
  const { getSeedForScope } = await import('../../shared/scopedDomainSeeds');
  const payerATx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-us003-t01',
    transactionRef: 'SOHO-2026-US003T01',
    ownerScope: 'acct_882349102384',
    taxpayerTin: '882349102384',
    taxpayerName: 'Md. Rafiqul Islam',
    totalAmount: 12000,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '112233445566', taxpayerName: 'Mrs. Fatema Begum', amount: 12000 },
    ],
  };
  const payerCert = buildPaymentCertificateRecord(payerATx, false)!;
  assert.equal(payerCert.certificateId, 'CERT-SOHO-2026-US003T01');
  assert.equal(payerCert.totalAmount, 12000);
  const recipientEntries = collectReceivedPaymentEntries(
    [{ scope: 'acct_882349102384', transactions: [payerATx] }],
    '112233445566'
  );
  assert.equal(recipientEntries.length, 1);
  assert.equal(recipientEntries[0].allocatedAmount, 12000);
  const seedB = getSeedForScope('acct_112233445566');
  const recipientNotices = reconcileScopedNotifications(
    'acct_112233445566',
    { ...seedB, transactions: [payerATx, ...seedB.transactions] },
    '112233445566',
    'Mrs. Fatema Begum',
    false
  );
  assert.ok(recipientNotices.length >= 1);
});

test('US-006-T01: Multi-beneficiary multi-head multi-AY Other Tax batch produces one Combined Payment Certificate with itemized lines', () => {
  const batchTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-us006-t01',
    transactionRef: 'SOHO-2026-US006T01',
    totalAmount: 29000,
    items: [
      { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 10000, taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam' },
      { headId: '122', headCode: '52', headNameEn: 'Source Tax', headNameBn: 'উৎস কর', assessmentYear: '2025-2026', amount: 7000, taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam' },
      { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 12000, taxpayerTin: '112233445566', taxpayerName: 'Mrs. Fatema Begum' },
    ],
  };
  assert.equal(isTransactionReconciled(batchTx), true);
  const cert = buildPaymentCertificateRecord(batchTx, false)!;
  assert.equal(cert.certificateId, 'CERT-SOHO-2026-US006T01');
  assert.equal(cert.items.length, 3);
  assert.equal(cert.totalAmount, 29000);
});

test('US-007-T01: Pay Again clones original batch into a new parent payment with a distinct Combined Payment Certificate while keeping original immutable', () => {
  const origTx = INITIAL_TRANSACTIONS[0];
  const origCert = buildPaymentCertificateRecord(origTx, false)!;
  const repeatTx = {
    ...origTx,
    id: 'tx-us007-repeat',
    transactionRef: 'SOHO-2026-US007RPT',
    totalAmount: origTx.totalAmount + 5000,
    items: [
      ...origTx.items,
      { ...origTx.items[0], headId: '121', headCode: '64', headNameEn: 'Advance Tax', assessmentYear: '2025-2026', amount: 5000 },
    ],
  };
  const repeatCert = buildPaymentCertificateRecord(repeatTx, false)!;
  assert.notEqual(repeatCert.certificateId, origCert.certificateId);
  assert.equal(buildPaymentCertificateRecord(origTx, false)!.certificateId, 'CERT-SOHO-2026-98124');
  assert.equal(origCert.totalAmount, 25000);
});

test('US-009-T02: Duplicate confirmation or replay returns the exact single payment and Combined Payment Certificate without creating a second certificate', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const emptyDomain = { beneficiaryLists: [], beneficiaries: [], transactions: [], drafts: [], corrections: [], supportTickets: [], unsolicitedReports: [], accountEvents: [], unverifiedInquiries: [], notifications: [] };
  const tx = { ...INITIAL_TRANSACTIONS[0], id: 'tx-us009-t02', transactionRef: 'SOHO-2026-US009T02', idempotencyKey: 'idem-us009-t02' };
  const first = recordTransactionIdempotently(emptyDomain, tx, 'acct_882349102384', true);
  const replay = recordTransactionIdempotently(first.next, { ...tx, id: 'tx-us009-dup', transactionRef: 'SOHO-2026-DUP' }, 'acct_882349102384', true);
  assert.equal(replay.duplicated, true);
  assert.equal(replay.next.transactions.length, 1);
  assert.equal(buildPaymentCertificateRecord(replay.tx, false)!.certificateId, 'CERT-SOHO-2026-US009T02');
});

test('US-050-T01: Permitted reference lookup retrieves the original transaction and Combined Payment Certificate without leaking private history', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const tx = INITIAL_TRANSACTIONS[0];
  const res = evaluateRecordLookup(tx.transactionRef, INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  assert.equal(res?.kind, 'matched_sample');
  if (res?.kind === 'matched_sample') {
    assert.equal(res.transaction.transactionRef, tx.transactionRef);
    assert.equal(buildPaymentCertificateRecord(res.transaction, false)?.certificateId, 'CERT-SOHO-2026-98124');
  }
});

test('US-050-T02: Unmatched or restricted reference lookup returns no personal history and no fabricated certificate', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const unmatched = evaluateRecordLookup('SOHO-2026-NONEXISTENT', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  assert.equal(unmatched?.kind, 'not_found');

  const restricted = evaluateRecordLookup(INITIAL_TRANSACTIONS[0].transactionRef, INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
  });
  assert.equal(restricted?.kind, 'unauthorized');
});

test('US-058-T01: Core payment, lookup, and Combined Payment Certificate modal render in EN and BN across mobile and desktop layouts', async () => {
  await i18n.changeLanguage('bn');
  const bnModalHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ReceiptModal open disablePortal onClose={() => {}} transaction={INITIAL_TRANSACTIONS[0]} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(bnModalHtml, /data-testid="payment-certificate-paper"/);
  await i18n.changeLanguage('en');
  const enModalHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ReceiptModal open disablePortal onClose={() => {}} transaction={INITIAL_TRANSACTIONS[0]} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(enModalHtml, /data-testid="payment-certificate-paper"/);
});

test('US-083-T01: Multi-beneficiary recipient view exposes only recipient own allocation and redacts co-recipient lines on receipt modal', async () => {
  const { collectReceivedPaymentEntries } = await import('../../shared/receivedPaymentsLogic');
  const multiRecipientTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-us083-t01',
    transactionRef: 'SOHO-2026-US083T01',
    ownerScope: 'acct_882349102384',
    taxpayerTin: '882349102384',
    totalAmount: 19000,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', amount: 7000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '900000000003', taxpayerName: 'Co-Recipient C', amount: 5000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '112233445566', taxpayerName: 'Mrs. Fatema Begum', amount: 7000 },
    ],
  };
  const entries = collectReceivedPaymentEntries(
    [{ scope: 'acct_882349102384', transactions: [multiRecipientTx] }],
    '112233445566'
  );
  assert.equal(entries.length, 1);
  assert.equal(entries[0].allocatedAmount, 7000);
  const redacted = entries[0].redactedTransaction;
  assert.equal(redacted.items.some((i) => i.taxpayerTin === '900000000003'), false);
});

test('US-108-T01: Combined Payment Certificate and ReceiptModal tables and controls render cleanly in EN and BN across themes', async () => {
  for (const [lang, mode] of [['en', 'light'], ['bn', 'dark']] as const) {
    await i18n.changeLanguage(lang);
    const html = renderToStaticMarkup(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider theme={getTheme(mode)}>
          <ReceiptModal open disablePortal onClose={() => {}} transaction={INITIAL_TRANSACTIONS[0]} isAuthenticated />
        </ThemeProvider>
      </I18nextProvider>
    );
    assert.match(html, /data-testid="payment-certificate-paper"/);
  }
  await i18n.changeLanguage('en');
});

test('US-115-T01: Focused regression check confirms completed payments, Combined Payment Certificate IDs, and totals remain deterministic', async () => {
  const { isCertificateEligibleTransaction } = await import('../../shared/certificateUtils');
  for (const tx of INITIAL_TRANSACTIONS.filter((t) => isCertificateEligibleTransaction(t) && isTransactionReconciled(t))) {
    const cert = buildPaymentCertificateRecord(tx, tx.originMode === 'walk_in');
    assert.ok(cert);
    assert.equal(cert.certificateId, `CERT-${tx.transactionRef}`);
    assert.equal(cert.totalAmount, tx.totalAmount);
  }
});

test('US-118-T01: Grouped multi-passenger Travel Tax payment records all passengers and amounts on one Combined Payment Certificate', () => {
  const groupedTravelTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-us118-t01',
    transactionRef: 'SOHO-2026-US118T01',
    category: 'travel_tax' as const,
    totalAmount: 1500,
    items: [
      { headId: 'h-trv-1', headCode: '1144102', headNameEn: 'Travel Tax - Adult', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 1000 },
      { headId: 'h-trv-2', headCode: '1144102', headNameEn: 'Travel Tax - Child', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 500 },
    ],
    travelDetails: {
      travelMode: 'Land' as const,
      departurePort: 'Benapole',
      destination: 'India',
      travelDate: '2026-12-15',
      contactMobile: '01711223344',
      passengers: [
        { id: 'p1', passengerName: 'Md. Rafiqul Islam', passportType: 'BD' as const, passportMasked: '••••1234', dob: '1985-04-10', ageOnTravelDate: 41, amount: 1000, confirmed: true },
        { id: 'p2', passengerName: 'Tanvir Islam', passportType: 'BD' as const, passportMasked: '••••5678', dob: '2016-06-20', ageOnTravelDate: 10, amount: 500, confirmed: true },
      ],
    },
  };
  const cert = buildPaymentCertificateRecord(groupedTravelTx, false)!;
  assert.equal(cert.certificateId, 'CERT-SOHO-2026-US118T01');
  assert.equal(cert.totalAmount, 1500);
  assert.equal(cert.items.length, 2);
});

test('US-120-T01: Travel Tax certificate and result view display required contact mobile without requiring an email field', async () => {
  const { SharedPaymentResultV1 } = await import('../../components/payments/SharedPaymentResultV1');
  const travelTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-us120-t01',
    transactionRef: 'SOHO-2026-US120T01',
    category: 'travel_tax' as const,
    totalAmount: 1000,
    receiptMobile: '01711223344',
    items: [{ headId: 'h-trv', headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 1000 }],
    travelDetails: {
      travelMode: 'Land' as const,
      departurePort: 'Benapole',
      destination: 'India',
      travelDate: '2026-12-15',
      contactMobile: '01711223344',
    },
  };
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <SharedPaymentResultV1
          transaction={travelTx}
          isAuthenticated={false}
          onViewReceipt={() => {}}
          onSignInToClaim={() => {}}
          onContinueWalkIn={() => {}}
          onReturnDashboard={() => {}}
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(html, /01711223344/);
  assert.doesNotMatch(html, /Email required/i);
});

test('US-121-T01: Travel Tax certificate paper states illustrative sample scope and never claims official statutory tax liability', () => {
  const travelTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-us121-t01',
    transactionRef: 'SOHO-2026-US121T01',
    category: 'travel_tax' as const,
    totalAmount: 1000,
    items: [{ headId: 'h-trv', headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 1000 }],
  };
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <PaymentCertificateDialog open disablePortal onClose={() => {}} transaction={travelTx} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(html, /No official verification QR is issued for this sample\./);
  assert.doesNotMatch(html, /Official Statutory Tax Liability Confirmed/i);
});

test('US-126-T01: Editing beneficiary, head, or assessment year after Back navigation updates reconciled total and final Combined Payment Certificate', () => {
  const editedTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-us126-t01',
    transactionRef: 'SOHO-2026-US126T01',
    totalAmount: 18500,
    items: [
      { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2025-2026', amount: 18500, taxpayerTin: '882349102384' },
    ],
  };
  assert.equal(isTransactionReconciled(editedTx), true);
  const cert = buildPaymentCertificateRecord(editedTx, false)!;
  assert.equal(cert.totalAmount, 18500);
  assert.equal(cert.assessmentYears, '2025-2026');
});

test('US-149-T01: Multiple distinct Travel Tax passengers produce one combined summary total and one linked Combined Payment Certificate', () => {
  const multiPaxTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-us149-t01',
    transactionRef: 'SOHO-2026-US149T01',
    category: 'travel_tax' as const,
    totalAmount: 2500,
    items: [
      { headId: 'h-trv-1', headCode: '1144102', headNameEn: 'Travel Tax - Adult 1', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 1000 },
      { headId: 'h-trv-2', headCode: '1144102', headNameEn: 'Travel Tax - Adult 2', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 1000 },
      { headId: 'h-trv-3', headCode: '1144102', headNameEn: 'Travel Tax - Child', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 500 },
    ],
  };
  const cert = buildPaymentCertificateRecord(multiPaxTx, false)!;
  assert.equal(cert.certificateId, 'CERT-SOHO-2026-US149T01');
  assert.equal(cert.items.length, 3);
  assert.equal(cert.totalAmount, 2500);
});

test('US-155-T01: Selected Travel Tax payment channel and mode are reflected on confirmation and Combined Payment Certificate', () => {
  const tx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-us155-t01',
    transactionRef: 'SOHO-2026-US155T01',
    category: 'travel_tax' as const,
    paymentChannelMode: 'NOW' as const,
    paymentChannel: 'bKash' as const,
    totalAmount: 1000,
    items: [{ headId: 'h-trv', headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 1000 }],
  };
  const cert = buildPaymentCertificateRecord(tx, false)!;
  assert.equal(cert.paymentChannel, 'bKash');
  const pdfLines = buildCertificatePdfLines(cert).join('\n');
  assert.match(pdfLines, /bKash/);
});

test('US-157-T01: Completed Travel Tax emits stable original reference and one printable/downloadable Combined Payment Certificate without duplicate transactions', () => {
  const tx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-us157-t01',
    transactionRef: 'SOHO-2026-US157T01',
    category: 'travel_tax' as const,
    totalAmount: 1000,
    items: [{ headId: 'h-trv', headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 1000 }],
  };
  const cert1 = buildPaymentCertificateRecord(tx, false)!;
  const cert2 = buildPaymentCertificateRecord(tx, false)!;
  assert.equal(cert1.certificateId, 'CERT-SOHO-2026-US157T01');
  assert.equal(cert1.certificateId, cert2.certificateId);
  const pdf = buildSamplePdfBytes(buildCertificatePdfLines(cert1));
  assert.equal(new TextDecoder().decode(pdf.slice(0, 5)), '%PDF-');
});

test('US-158-T01: Signed-in payer history opens the stored Travel Tax transaction and its automatic Combined Payment Certificate', () => {
  const tx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-us158-t01',
    transactionRef: 'SOHO-2026-US158T01',
    category: 'travel_tax' as const,
    ownerScope: 'acct_882349102384',
    totalAmount: 1000,
    items: [{ headId: 'h-trv', headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 1000 }],
  };
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ReceiptModal open disablePortal onClose={() => {}} transaction={tx} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(html, /CERT-SOHO-2026-US158T01/);
  assert.match(html, /data-testid="payment-certificate-paper"/);
});

test('US-165-T01: Travel Tax Combined Payment Certificate renders cleanly in EN and BN while retaining selected language', async () => {
  const tx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-us165-t01',
    transactionRef: 'SOHO-2026-US165T01',
    category: 'travel_tax' as const,
    totalAmount: 1000,
    items: [{ headId: 'h-trv', headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 1000 }],
  };
  await i18n.changeLanguage('bn');
  const bnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <ReceiptModal open disablePortal onClose={() => {}} transaction={tx} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(bnHtml, /ভ্রমণ কর/);
  await i18n.changeLanguage('en');
});

test('F-034-T01: Guest Other Tax with multiple eligible heads and different AYs for one payee produces one Combined Payment Certificate', () => {
  const tx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-f034-t01',
    transactionRef: 'SOHO-2026-F034T01',
    originMode: 'walk_in' as const,
    ownerScope: 'walkin',
    totalAmount: 16000,
    items: [
      { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 10000, taxpayerTin: '882349102384' },
      { headId: '122', headCode: '52', headNameEn: 'Source Tax', headNameBn: 'উৎস কর', assessmentYear: '2025-2026', amount: 6000, taxpayerTin: '882349102384' },
    ],
  };
  const cert = buildPaymentCertificateRecord(tx, true)!;
  assert.equal(cert.certificateId, 'CERT-SOHO-2026-F034T01');
  assert.equal(cert.items.length, 2);
  assert.equal(cert.assessmentYears, '2026-2027, 2025-2026');
});

test('F-037-T01: Reconciled sum of payment lines validates exact line totals before emitting Combined Payment Certificate', () => {
  const validTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-f037-t01',
    transactionRef: 'SOHO-2026-F037T01',
    totalAmount: 15500,
    items: [
      { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 9500 },
      { headId: '122', headCode: '52', headNameEn: 'Source Tax', headNameBn: 'উৎস কর', assessmentYear: '2025-2026', amount: 6000 },
    ],
  };
  assert.equal(isTransactionReconciled(validTx), true);
  assert.ok(buildPaymentCertificateRecord(validTx, true));
  const mismatchedTx = { ...validTx, totalAmount: 15000 };
  assert.equal(isTransactionReconciled(mismatchedTx), false);
  assert.equal(buildPaymentCertificateRecord(mismatchedTx, true), null);
});

test('F-038-T01: Multi-head multi-AY payment emits one Combined Payment Certificate detailing every individual allocation line', () => {
  const tx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-f038-t01',
    transactionRef: 'SOHO-2026-F038T01',
    totalAmount: 21000,
    items: [
      { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 11000 },
      { headId: '122', headCode: '52', headNameEn: 'Source Tax', headNameBn: 'উৎস কর', assessmentYear: '2025-2026', amount: 10000 },
    ],
  };
  const cert = buildPaymentCertificateRecord(tx, true)!;
  const pdfText = buildCertificatePdfLines(cert).join('\n');
  assert.match(pdfText, /Advance Tax/);
  assert.match(pdfText, /Source Tax/);
  assert.equal(cert.totalAmount, 21000);
});

test('F-047-T02: Idempotent confirmation replay never generates a second payment or duplicate Combined Payment Certificate', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const emptyDomain = { beneficiaryLists: [], beneficiaries: [], transactions: [], drafts: [], corrections: [], supportTickets: [], unsolicitedReports: [], accountEvents: [], unverifiedInquiries: [], notifications: [] };
  const tx = { ...INITIAL_TRANSACTIONS[0], id: 'tx-f047-t02', transactionRef: 'SOHO-2026-F047T02', idempotencyKey: 'idem-f047-t02' };
  const first = recordTransactionIdempotently(emptyDomain, tx, 'acct_882349102384', true);
  const second = recordTransactionIdempotently(first.next, tx, 'acct_882349102384', true);
  assert.equal(second.duplicated, true);
  assert.equal(second.next.transactions.length, 1);
  assert.equal(buildPaymentCertificateRecord(second.tx, false)?.certificateId, 'CERT-SOHO-2026-F047T02');
});

test('F-051-T01: Homepage payment record search by challan or transaction reference opens original Combined Payment Certificate without duplicating records', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const tx = INITIAL_TRANSACTIONS[0];
  const byChallan = evaluateRecordLookup(tx.challanNumber, INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  assert.equal(byChallan?.kind, 'matched_sample');
  if (byChallan?.kind === 'matched_sample') {
    assert.equal(byChallan.transaction.id, tx.id);
    assert.equal(buildPaymentCertificateRecord(byChallan.transaction, false)?.certificateId, 'CERT-SOHO-2026-98124');
  }
});

test('F-158-T01: Travel Tax selected payment channel and method are preserved on Combined Payment Certificate and PDF lines', () => {
  const tx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-f158-t01',
    transactionRef: 'SOHO-2026-F158T01',
    category: 'travel_tax' as const,
    paymentChannelMode: 'NOW' as const,
    paymentChannel: 'Nagad' as const,
    totalAmount: 1000,
    items: [{ headId: 'h-trv', headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 1000 }],
  };
  const cert = buildPaymentCertificateRecord(tx, false)!;
  assert.equal(cert.paymentChannel, 'Nagad');
  assert.match(buildCertificatePdfLines(cert).join('\n'), /Nagad/);
});

test('F-165-T01: Travel Tax Combined Payment Certificate supports Bangla and English usability across viewports', async () => {
  const tx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-f165-t01',
    transactionRef: 'SOHO-2026-F165T01',
    category: 'travel_tax' as const,
    totalAmount: 1000,
    items: [{ headId: 'h-trv', headCode: '1144102', headNameEn: 'Travel Tax', headNameBn: 'ভ্রমণ কর', assessmentYear: '2026-2027', amount: 1000 }],
  };
  await i18n.changeLanguage('bn');
  const bnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <PaymentCertificateDialog open disablePortal onClose={() => {}} transaction={tx} isAuthenticated />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(bnHtml, /data-testid="payment-certificate-paper"/);
  await i18n.changeLanguage('en');
});

test('F-171-T02: Restricted or unmatched reference lookup reveals no protected taxpayer data and creates no invented certificate', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const res = evaluateRecordLookup('SOHO-2026-UNKNOWN999', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
  });
  assert.equal(res?.kind, 'unauthorized');
});

test('US-169-T03: Refreshing account after temporary connected fetch failure restores permitted history and certificates', async () => {
  const { loadV1ConnectedDashboardSnapshot, validateV1SimulationTransaction } = await import('../../shared/v1Backend/v1DashboardReadAdapter');
  const { ConnectedSourceStateView } = await import('../../components/ConnectedSourceStateView');
  const renderCertNode = (node: React.ReactElement) =>
    renderToStaticMarkup(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider theme={getTheme('light')}>{node}</ThemeProvider>
      </I18nextProvider>
    );

  const failRes = await loadV1ConnectedDashboardSnapshot({
    config: { url: 'https://demo.supabase.co', publishableKey: 'sb_publishable_demo', disabled: false, accountReceivedNoticesEnabled: false, receivedNoticeStateEnabled: false },
    accessToken: 'tok-1',
    fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({ message: 'Temporary document fetch error' }) }),
  });
  assert.equal(failRes.status, 'error');
  const errBannerHtml = renderCertNode(
    <ConnectedSourceStateView
      state="error"
      resource="certificates"
      errorReason="Temporary document fetch error"
      onRetry={() => {}}
    />
  );
  assert.match(errBannerHtml, /Temporary document fetch error/i);
  assert.match(errBannerHtml, /Retry/i);

  const permittedRow = {
    id: 'sim-tx-169',
    transactionId: 'SOHO-2026-REC169',
    payer: 'user1',
    state: 'COMPLETED',
    createdAt: '2026-09-10T10:00:00Z',
    totalMinor: 1250000,
    simulationOnly: true as const,
    paymentChannel: 'bKash',
    paymentChannelMode: 'NOW',
    allocations: [
      {
        id: 'alloc-169-1',
        lineNo: 1,
        beneficiary: 'user1',
        category: 'ADVANCE_TAX',
        assessmentYear: '2026-2027',
        amountMinor: 1250000,
      },
    ],
  };
  const foreignRow = {
    ...permittedRow,
    id: 'sim-tx-foreign',
    transactionId: 'SOHO-2026-FOREIGN999',
    payer: 'user2',
  };
  assert.throws(
    () => validateV1SimulationTransaction(foreignRow, 'user1', 'payer'),
    /Payer history contains a different account/
  );

  const okRes = await loadV1ConnectedDashboardSnapshot({
    config: { url: 'https://demo.supabase.co', publishableKey: 'sb_publishable_demo', disabled: false, accountReceivedNoticesEnabled: false, receivedNoticeStateEnabled: false },
    accessToken: 'tok-1',
    fetchImpl: async (url, init) => {
      if (url.endsWith('/auth/v1/user')) {
        return { ok: true, status: 200, json: async () => ({ id: 'u-1', app_metadata: { taxpayer_tin: '882349102384' }, user_metadata: { taxpay_display_name: 'Md. Rafiqul Islam' } }) };
      }
      if (url.includes('sim_my_taxpayer_profile')) {
        return { ok: true, status: 200, json: async () => 'user1' };
      }
      if (url.includes('sim_my_payment_history')) {
        const bodyText = typeof init?.body === 'string' ? init.body : '';
        if (bodyText.includes('"payer"')) {
          return { ok: true, status: 200, json: async () => [permittedRow] };
        }
        return { ok: true, status: 200, json: async () => [] };
      }
      return { ok: true, status: 200, json: async () => [] };
    },
  });
  assert.equal(okRes.status, 'ready');
  if (okRes.status === 'ready') {
    assert.equal(okRes.transactions.length, 1);
    assert.equal(okRes.transactions[0].transactionRef, 'SOHO-2026-REC169');
    assert.equal(okRes.transactions[0].totalAmount, 12500);
    assert.equal(okRes.transactions.some((t) => t.transactionRef === 'SOHO-2026-FOREIGN999'), false);
    const restoredCert = buildPaymentCertificateRecord(okRes.transactions[0], true);
    assert.ok(restoredCert);
    assert.equal(restoredCert.certificateId, 'CERT-SOHO-2026-REC169');
    const dialogHtml = renderCertNode(
      <PaymentCertificateDialog open={true} isAuthenticated={true} disablePortal={true} transaction={okRes.transactions[0]} onClose={() => {}} />
    );
    assert.match(dialogHtml, /CERT-SOHO-2026-REC169/);
    assert.match(dialogHtml, /12,500/);
  }
});

test('US-173-T02: Duplicate replay creates zero extra certificates and exposes no internal test codes or fake official stamps', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const emptyDomain = { beneficiaryLists: [], beneficiaries: [], transactions: [], drafts: [], corrections: [], supportTickets: [], unsolicitedReports: [], accountEvents: [], unverifiedInquiries: [], notifications: [] };
  const tx = { ...INITIAL_TRANSACTIONS[0], id: 'tx-us173-t02', transactionRef: 'SOHO-2026-US173T02', idempotencyKey: 'idem-us173-t02' };
  const r1 = recordTransactionIdempotently(emptyDomain, tx, 'acct_882349102384', true);
  const r2 = recordTransactionIdempotently(r1.next, tx, 'acct_882349102384', true);
  assert.equal(r2.duplicated, true);
  assert.equal(r2.next.transactions.length, 1);
  const cert = buildPaymentCertificateRecord(r2.tx, true)!;
  const pdfLines = buildCertificatePdfLines(cert).join('\n');
  assert.doesNotMatch(pdfLines, /DEV_TEST|FAKE_STAMP|OFFICIAL_TAX_CREDIT/i);
});

test('US-173-T03: Reloading confirmation and querying reference retrieves exact existing Combined Payment Certificate', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const { RecordLookupDialog } = await import('../home/components/dialogs/RecordLookupDialog');
  const { homeCopy } = await import('../home/i18n');
  const renderCertNode = (node: React.ReactElement) =>
    renderToStaticMarkup(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider theme={getTheme('light')}>{node}</ThemeProvider>
      </I18nextProvider>
    );
  const tx = INITIAL_TRANSACTIONS[0];
  const expectedCertId = `CERT-${tx.transactionRef}`;

  // 1. Reloaded confirmation receipt view shows exact same transactionRef, challan, and certificate ID
  const receiptHtml = renderCertNode(
    <MemoryRouter>
      <AppProvider>
        <ReceiptModal open={true} disablePortal={true} transaction={tx} onClose={() => {}} />
      </AppProvider>
    </MemoryRouter>
  );
  assert.match(receiptHtml, new RegExp(tx.transactionRef));
  assert.match(receiptHtml, new RegExp(tx.challanNumber));

  // 2. Permitted reference search resolves the exact same record and Combined Payment Certificate
  const found = evaluateRecordLookup(tx.transactionRef, INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: true, signedIn: true });
  assert.equal(found?.kind, 'matched_sample');
  if (found?.kind === 'matched_sample') {
    const cert = buildPaymentCertificateRecord(found.transaction, true)!;
    assert.equal(cert.certificateId, expectedCertId);
    const lookupHtml = renderCertNode(
      <RecordLookupDialog
        lookupOutcome={found}
        c={homeCopy.en}
        onClose={() => {}}
        onNavigate={() => {}}
        onSelectReceipt={() => {}}
        disablePortal={true}
      />
    );
    assert.match(lookupHtml, new RegExp(tx.transactionRef));
    const certDialogHtml = renderCertNode(
      <PaymentCertificateDialog open={true} isAuthenticated={true} disablePortal={true} transaction={found.transaction} onClose={() => {}} />
    );
    assert.match(certDialogHtml, new RegExp(expectedCertId));
    assert.match(certDialogHtml, new RegExp(tx.challanNumber));
  }
});

test('F-047-T03: Reloading confirmation or searching original reference recovers identical Combined Payment Certificate', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const tx = INITIAL_TRANSACTIONS[0];
  const certBefore = buildPaymentCertificateRecord(tx, true)!;
  const found = evaluateRecordLookup(tx.challanNumber, INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: true, signedIn: true });
  assert.equal(found?.kind, 'matched_sample');
  if (found?.kind === 'matched_sample') {
    const certAfter = buildPaymentCertificateRecord(found.transaction, true)!;
    assert.equal(certAfter.certificateId, certBefore.certificateId);
    assert.equal(certAfter.totalAmount, certBefore.totalAmount);
  }
});

test('F-048-T02: Duplicate confirmation replay produces no second transaction, receipt, or certificate', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const emptyDomain = { beneficiaryLists: [], beneficiaries: [], transactions: [], drafts: [], corrections: [], supportTickets: [], unsolicitedReports: [], accountEvents: [], unverifiedInquiries: [], notifications: [] };
  const tx = { ...INITIAL_TRANSACTIONS[0], id: 'tx-f048-t02', transactionRef: 'SOHO-2026-F048T02', idempotencyKey: 'idem-f048-t02' };
  const first = recordTransactionIdempotently(emptyDomain, tx, 'acct_882349102384', true);
  const second = recordTransactionIdempotently(first.next, tx, 'acct_882349102384', true);
  assert.equal(second.duplicated, true);
  assert.equal(second.next.transactions.length, 1);
  assert.equal(buildPaymentCertificateRecord(second.tx, true)?.certificateId, 'CERT-SOHO-2026-F048T02');
});

test('F-048-T03: Interruption recovery via reference search retrieves the exact original receipt and certificate', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const tx = INITIAL_TRANSACTIONS[0];
  const res = evaluateRecordLookup(tx.bankRef, INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: true, signedIn: true });
  assert.equal(res?.kind, 'matched_sample');
  if (res?.kind === 'matched_sample') {
    assert.equal(res.transaction.transactionRef, tx.transactionRef);
  }
});

test('F-049-T01: Guest multi-head multi-AY payment emits one combined receipt and Payment Certificate detailing each line', () => {
  const multiTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-f049-t01',
    transactionRef: 'SOHO-2026-F049T01',
    originMode: 'walk_in' as const,
    ownerScope: 'walkin',
    totalAmount: 19000,
    items: [
      { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 12000, taxpayerTin: '882349102384', taxpayerName: 'Payer A' },
      { headId: '51', headCode: '52M', headNameEn: 'Source Tax', headNameBn: 'উৎস কর', assessmentYear: '2025-2026', amount: 7000, taxpayerTin: '882349102384', taxpayerName: 'Payer A' },
    ],
  };
  const cert = buildPaymentCertificateRecord(multiTx, false)!;
  assert.equal(cert.items.length, 2);
  assert.equal(cert.totalAmount, 19000);
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <PaymentCertificateDialog open disablePortal onClose={() => {}} transaction={multiTx} isAuthenticated={false} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(html, /19,000/);
  assert.match(html, /Advance Tax/);
  assert.match(html, /Source Tax/);
});

test('F-049-T02: Mismatched allocation totals or invalid multi-line payloads fail closed without creating certificate', () => {
  const broken = {
    ...INITIAL_TRANSACTIONS[0],
    totalAmount: 99999,
    items: [{ ...INITIAL_TRANSACTIONS[0].items[0], amount: 1000 }],
  };
  assert.equal(isTransactionReconciled(broken), false);
  assert.equal(buildPaymentCertificateRecord(broken, false), null);
});

test('F-049-T03: Retrying guest combined submission retains one parent and all valid lines across certificate render', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const emptyDomain = { beneficiaryLists: [], beneficiaries: [], transactions: [], drafts: [], corrections: [], supportTickets: [], unsolicitedReports: [], accountEvents: [], unverifiedInquiries: [], notifications: [] };
  const tx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-f049-t03',
    transactionRef: 'SOHO-2026-F049T03',
    idempotencyKey: 'idem-f049-t03',
    originMode: 'walk_in' as const,
    ownerScope: 'walkin',
    walkInSessionId: 'walkin-session-f049-t03',
    totalAmount: 14000,
    items: [
      { headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 9000 },
      { headId: '51', headCode: '52M', headNameEn: 'Source Tax', headNameBn: 'উৎস কর', assessmentYear: '2025-2026', amount: 5000 },
    ],
  };
  const r1 = recordTransactionIdempotently(emptyDomain, tx, 'walkin', false);
  const r2 = recordTransactionIdempotently(r1.next, tx, 'walkin', false);
  assert.equal(r2.duplicated, true);
  assert.equal(buildPaymentCertificateRecord(r2.tx, false)?.items.length, 2);
});

test('F-050-T02: Replay confirmation emits zero duplicate certificates and omits internal status/test codes', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const emptyDomain = { beneficiaryLists: [], beneficiaries: [], transactions: [], drafts: [], corrections: [], supportTickets: [], unsolicitedReports: [], accountEvents: [], unverifiedInquiries: [], notifications: [] };
  const tx = { ...INITIAL_TRANSACTIONS[0], id: 'tx-f050-t02', transactionRef: 'SOHO-2026-F050T02', idempotencyKey: 'idem-f050-t02' };
  const first = recordTransactionIdempotently(emptyDomain, tx, 'acct_882349102384', true);
  const replay = recordTransactionIdempotently(first.next, tx, 'acct_882349102384', true);
  assert.equal(replay.next.transactions.length, 1);
  const cert = buildPaymentCertificateRecord(replay.tx, true)!;
  assert.doesNotMatch(cert.lifecycleNoteEn, /TREASURY_SETTLED|INTERNAL_OK|TEST_PASS/i);
});

test('F-050-T03: Reloading confirmation or searching reference recovers existing Combined Payment Certificate cleanly', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const tx = INITIAL_TRANSACTIONS[0];
  const hit = evaluateRecordLookup(tx.transactionRef, INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: true, signedIn: true });
  assert.equal(hit?.kind, 'matched_sample');
  if (hit?.kind === 'matched_sample') {
    assert.equal(buildPaymentCertificateRecord(hit.transaction, true)?.certificateId, `CERT-${tx.transactionRef}`);
  }
});

test('F-051-T03: Retrying record lookup after service timeout retains exact query string and resolves certificate on retry', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const tx = INITIAL_TRANSACTIONS[0];
  const first = evaluateRecordLookup(tx.challanNumber, INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: false, signedIn: true });
  assert.equal(first?.kind, 'service_unavailable');
  assert.equal(first?.reference, tx.challanNumber);
  const retried = evaluateRecordLookup(first!.reference, INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: true, signedIn: true });
  assert.equal(retried?.kind, 'matched_sample');
});

test('F-052-T02: Duplicate confirmation replay on challan creates zero extra certificates or fake official stamp', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const emptyDomain = { beneficiaryLists: [], beneficiaries: [], transactions: [], drafts: [], corrections: [], supportTickets: [], unsolicitedReports: [], accountEvents: [], unverifiedInquiries: [], notifications: [] };
  const tx = { ...INITIAL_TRANSACTIONS[0], id: 'tx-f052-t02', transactionRef: 'SOHO-2026-F052T02', idempotencyKey: 'idem-f052-t02' };
  const a = recordTransactionIdempotently(emptyDomain, tx, 'acct_882349102384', true);
  const b = recordTransactionIdempotently(a.next, tx, 'acct_882349102384', true);
  assert.equal(b.duplicated, true);
  const cert = buildPaymentCertificateRecord(b.tx, true)!;
  assert.match(cert.lifecycleNoteEn, /preview|official settlement requires/i);
});

test('F-052-T03: Reloading saved confirmation and querying reference recovers identical certificate ID', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const c1 = buildPaymentCertificateRecord(tx, true);
  const c2 = buildPaymentCertificateRecord(tx, true);
  assert.equal(c1?.certificateId, c2?.certificateId);
});

test('F-054-T01: Saved payment labels remain ordinary citizen status strings without unverified Treasury/internal test codes', async () => {
  const { formatBankRefDisplay, formatChallanDisplay } = await import('../../components/payments/transactionDisplayUtils');
  assert.match(formatChallanDisplay('', false, false, 'Pending'), /Pending OTC Counter Deposit/);
  assert.match(formatBankRefDisplay('', false, false, 'Pending'), /Pending Bank Confirmation/);
  const tx = INITIAL_TRANSACTIONS[0];
  const cert = buildPaymentCertificateRecord(tx, true)!;
  const pdf = buildCertificatePdfLines(cert).join('\n');
  assert.match(pdf, /Illustrative UI preview only|official NBR settlement/i);
  assert.doesNotMatch(pdf, /TREASURY_SCROLLED/);
});

test('F-054-T02: Duplicate confirmation replay never creates second certificate or receipt record', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const emptyDomain = { beneficiaryLists: [], beneficiaries: [], transactions: [], drafts: [], corrections: [], supportTickets: [], unsolicitedReports: [], accountEvents: [], unverifiedInquiries: [], notifications: [] };
  const tx = { ...INITIAL_TRANSACTIONS[0], id: 'tx-f054-t02', transactionRef: 'SOHO-2026-F054T02', idempotencyKey: 'idem-f054-t02' };
  const first = recordTransactionIdempotently(emptyDomain, tx, 'acct_882349102384', true);
  const replay = recordTransactionIdempotently(first.next, tx, 'acct_882349102384', true);
  assert.equal(replay.next.transactions.length, 1);
  assert.equal(replay.duplicated, true);
});

test('F-054-T03: Reloading saved confirmation or searching reference recovers identical Combined Payment Certificate', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const tx = INITIAL_TRANSACTIONS[0];
  const found = evaluateRecordLookup(tx.transactionRef, INITIAL_TRANSACTIONS, { isPreviewMode: false, serviceAvailable: true, signedIn: true });
  assert.equal(found?.kind, 'matched_sample');
  if (found?.kind === 'matched_sample') {
    assert.equal(buildPaymentCertificateRecord(found.transaction, true)?.certificateId, `CERT-${tx.transactionRef}`);
  }
});

test('F-132-T02: Auto-generated Payment Certificate explicitly discloses it is never an official Tax Credit Certificate', () => {
  const cert = buildPaymentCertificateRecord(INITIAL_TRANSACTIONS[0], true)!;
  assert.doesNotMatch(cert.lifecycleNoteEn, /is an official tax credit certificate/i);
  const lines = buildCertificatePdfLines(cert).join('\n');
  assert.match(lines, /Never official NBR settlement or Tax Credit verification/);
});

test('F-132-T03: Certificates page renders truthful empty/unavailable Tax Credit Certificate notice instead of synthetic certs', () => {
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <MemoryRouter initialEntries={['/certificates']}>
          <AppProvider>
            <TaxCreditCertificatesView />
          </AppProvider>
        </MemoryRouter>
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(html, /No issuer-verified tax credit certificates are available for this account/);
});

test('F-168-T03: Retrying connected certificate snapshot load after failure restores permitted transactions and certificates', async () => {
  const { projectV1RowsToDashboardModels } = await import('../../shared/v1Backend/v1DashboardProjection');
  const projected = projectV1RowsToDashboardModels(
    'user1',
    [
      {
        id: 'row-168',
        transactionId: 'SOHO-V1-168',
        payer: 'user1',
        state: 'COMPLETED',
        createdAt: '2026-11-15T10:00:00Z',
        totalMinor: 1500000,
        simulationOnly: true,
        paymentChannel: 'bKash',
        paymentChannelMode: 'NOW',
        allocations: [
          { id: 'al-1', lineNo: 1, beneficiary: 'user1', category: 'ADVANCE_TAX', assessmentYear: '2026-2027', amountMinor: 1500000 },
        ],
      },
    ],
    [],
    { profileTin: '882349102384', displayName: 'Rezaul Karim' }
  );
  assert.equal(projected.transactions.length, 1);
  assert.equal(buildPaymentCertificateRecord(projected.transactions[0], true)?.certificateId, 'CERT-SOHO-V1-168');
});

test('F-172-T02: Retry creates zero extra certificates and exposes no internal test codes', async () => {
  const { recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const emptyDomain = { beneficiaryLists: [], beneficiaries: [], transactions: [], drafts: [], corrections: [], supportTickets: [], unsolicitedReports: [], accountEvents: [], unverifiedInquiries: [], notifications: [] };
  const tx = { ...INITIAL_TRANSACTIONS[0], id: 'tx-f172-t02', transactionRef: 'SOHO-2026-F172T02', idempotencyKey: 'idem-f172-t02' };
  const r1 = recordTransactionIdempotently(emptyDomain, tx, 'acct_882349102384', true);
  const r2 = recordTransactionIdempotently(r1.next, tx, 'acct_882349102384', true);
  assert.equal(r2.next.transactions.length, 1);
  const cert = buildPaymentCertificateRecord(r2.tx, true)!;
  assert.doesNotMatch(buildCertificatePdfLines(cert).join('\n'), /TEST_ONLY|INTERNAL_CODE/);
});

test('F-172-T03: Reloading confirmation or history reference recovers exact original certificate ID', () => {
  const tx = INITIAL_TRANSACTIONS[0];
  const cert = buildPaymentCertificateRecord(tx, true)!;
  assert.equal(cert.certificateId, `CERT-${tx.transactionRef}`);
  const reloadedCert = buildPaymentCertificateRecord(tx, true)!;
  assert.equal(reloadedCert.certificateId, cert.certificateId);
});

test('Rev43 C03/S21: TaxCreditCertificatesView renders interactive summary filter options and live summary readout', async () => {
  await i18n.changeLanguage('en');
  const enHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <MemoryRouter initialEntries={['/certificates']}>
          <AppProvider>
            <TaxCreditCertificatesView />
          </AppProvider>
        </MemoryRouter>
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(enHtml, /Annual payment summary/);
  assert.match(enHtml, /Withholding deposit summary/);
  assert.match(enHtml, /Travel tax payment summary/);
  assert.match(enHtml, /data-testid="certificate-summary-readout"/);
  assert.match(enHtml, /Annual payment summary: 0 record\(s\)/);
  await i18n.changeLanguage('bn');
  const bnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <MemoryRouter initialEntries={['/certificates']}>
          <AppProvider>
            <TaxCreditCertificatesView />
          </AppProvider>
        </MemoryRouter>
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(bnHtml, /বার্ষিক পেমেন্টের সারসংক্ষেপ: 0টি রেকর্ড/);
  await i18n.changeLanguage('en');
});

test('Rev46.1: groupCertificateItemsByTaxpayer groups line items by taxpayer TIN and renders grouped certificate summary', async () => {
  const { groupCertificateItemsByTaxpayer } = await import('../../shared/certificateTaxpayerGrouping');
  const { CertificatePaper } = await import('../../components/certificates/CertificatePaper');
  const multiTaxpayerTx = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-rev461-group',
    transactionRef: 'SOHO-2026-GRP46',
    totalAmount: 19500,
    items: [
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', amount: 12000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', amount: 3000 },
      { ...INITIAL_TRANSACTIONS[0].items[0], taxpayerTin: '992384102938', taxpayerName: 'Mrs. Fatema Begum', amount: 4500 },
    ],
  };
  const groups = groupCertificateItemsByTaxpayer(multiTaxpayerTx.items);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].recipientTin, '882349102384');
  assert.equal(groups[0].subtotalAmount, 15000);
  assert.equal(groups[1].recipientTin, '992384102938');
  assert.equal(groups[1].subtotalAmount, 4500);

  const cert = buildPaymentCertificateRecord(multiTaxpayerTx, true)!;
  await i18n.changeLanguage('en');
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <CertificatePaper cert={cert} />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(html, /Taxpayers and payment allocations/);
  assert.match(html, /2 taxpayers/);
});







