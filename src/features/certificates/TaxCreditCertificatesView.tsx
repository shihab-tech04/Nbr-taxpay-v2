import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Download, Eye, FileText } from 'lucide-react';
import type { PaymentTransaction } from '../../types/tax';
import { useApp } from '../../shared/AppContext';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { useV1DashboardRead } from '../../shared/v1Backend/useV1DashboardRead';
import { exportCertificateElementToPdf } from '../../shared/certificatePdfExport';
import { buildPaymentCertificateRecord, type PaymentCertificateRecord } from '../../shared/certificateUtils';
import { AppButton } from '../../design-system/buttons';
import { AppToast } from '../../design-system/feedback';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import { AppTable, useTableState, type AppColumn } from '../../design-system/tables';
import { ConnectedSourceStateView } from '../../components/ConnectedSourceStateView';
import { CertificatePaper } from '../../components/certificates/CertificatePaper';
import { PaymentCertificateDialog } from '../../components/certificates/PaymentCertificateDialog';
import { TaxpayerActivityTabsBar } from '../../components/history/TaxpayerActivityTabsBar';
import { formatChallanDisplay, isZeroTaxRecord } from '../../components/payments/transactionDisplayUtils';

const SUMMARY_OPTIONS = [
  { id: 'ANNUAL_PAYMENT', en: 'Annual payment summary', bn: 'বার্ষিক পেমেন্টের সারসংক্ষেপ' },
  { id: 'WITHHOLDING_PROOF', en: 'Withholding deposit summary', bn: 'উৎসে কর জমার সারসংক্ষেপ' },
  { id: 'TRAVEL_CLEARANCE', en: 'Travel tax payment summary', bn: 'ভ্রমণ কর পেমেন্টের সারসংক্ষেপ' },
] as const;

export const TaxCreditCertificatesView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const { transactions, isAuthenticated, activeScope } = useApp();
  const connectedRead = useV1DashboardRead(isAuthenticated && !PUBLIC_PREVIEW, activeScope);
  const isConnected = connectedRead.isConnectedMode;
  const effectiveTransactions = isConnected ? connectedRead.connectedTransactions : transactions;
  const effectiveScope = isConnected ? (connectedRead.connectedProfileId ? `v1_${connectedRead.connectedProfileId}` : '') : activeScope;

  const [selectedTx, setSelectedTx] = useState<PaymentTransaction | null>(null);
  const [selectedSummary, setSelectedSummary] = useState<(typeof SUMMARY_OPTIONS)[number]['id']>('ANNUAL_PAYMENT');
  const [exportCert, setExportCert] = useState<PaymentCertificateRecord | null>(null);
  const [toastState, setToastState] = useState<{ msg: string; severity: 'success' | 'error' } | null>(null);
  const offscreenPaperRef = useRef<HTMLElement>(null);

  const txByCertId = useMemo(() => new Map(effectiveTransactions.map((tx) => [`CERT-${tx.transactionRef}`, tx])), [effectiveTransactions]);
  const certificates = useMemo(
    () => effectiveTransactions.map((tx) => buildPaymentCertificateRecord(tx, isAuthenticated)).filter((item): item is PaymentCertificateRecord => Boolean(item && item.ownerScope === effectiveScope)),
    [effectiveTransactions, isAuthenticated, effectiveScope],
  );
  const summaryCertificates = useMemo(() => {
    if (selectedSummary === 'ANNUAL_PAYMENT') return certificates;
    return certificates.filter((cert) => {
      const tx = txByCertId.get(cert.certificateId);
      if (!tx) return false;
      if (selectedSummary === 'TRAVEL_CLEARANCE') return tx.category === 'travel_tax';
      return tx.items.some((item) => item.headCode.includes('16') || /withholding|source/i.test(item.headNameEn));
    });
  }, [certificates, selectedSummary, txByCertId]);
  const summaryTotalAmount = useMemo(() => summaryCertificates.reduce((sum, item) => sum + item.totalAmount, 0), [summaryCertificates]);
  const activeSummaryOption = SUMMARY_OPTIONS.find((opt) => opt.id === selectedSummary) ?? SUMMARY_OPTIONS[0];

  useEffect(() => {
    if (!exportCert) return;
    let cancelled = false;
    void exportCertificateElementToPdf(exportCert, offscreenPaperRef.current, 'certificate').then((ok) => {
      if (cancelled) return;
      setToastState(ok
        ? { msg: isBn ? `${exportCert.certificateId}.pdf ডাউনলোড হয়েছে` : `Downloaded ${exportCert.certificateId}.pdf`, severity: 'success' }
        : { msg: isBn ? 'পিডিএফ ডাউনলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Could not export certificate PDF. Please retry.', severity: 'error' });
      setExportCert(null);
    });
    return () => { cancelled = true; };
  }, [exportCert, isBn]);

  const columns: AppColumn<PaymentCertificateRecord>[] = [
    {
      key: 'certificateId',
      header: isBn ? 'সনদ ও লেনদেন আইডি' : 'Certificate & Transaction Ref',
      sortable: true,
      accessor: (c) => c.certificateId,
      cell: (c) => (
        <div>
          <div className="font-mono font-normal text-citizen-text">{c.certificateId}</div>
          <div className="text-sm font-mono text-citizen-muted">
            {formatChallanDisplay(c.challanNumber, isZeroTaxRecord({ totalAmount: c.totalAmount, paymentChannel: c.paymentChannel }), isBn)}
          </div>
        </div>
      ),
    },
    { key: 'assessmentYears', header: t('assessmentYear'), sortable: true, accessor: (c) => c.assessmentYears, cell: (c) => <span className="font-mono font-normal text-citizen-text">{c.assessmentYears}</span> },
    { key: 'totalAmount', header: t('amountBdt'), align: 'right', sortable: true, accessor: (c) => c.totalAmount, cell: (c) => <span className="font-mono font-normal tabular-nums text-citizen-text">৳ {c.totalAmount.toLocaleString()}</span> },
    {
      key: 'actions',
      header: t('actions'),
      align: 'right',
      cell: (c) => (
        <div className="inline-flex items-center gap-2">
          <AppButton actionType="secondary" size="small" startIcon={<Eye size={14} />} onClick={() => setSelectedTx(txByCertId.get(c.certificateId) ?? null)}>{isBn ? 'দেখুন' : 'View'}</AppButton>
          <AppButton actionType="primary" size="small" startIcon={<Download size={14} />} onClick={() => { setToastState(null); setExportCert(c); }}>{isBn ? 'পিডিএফ' : 'Download'}</AppButton>
        </div>
      ),
    },
  ];

  const { sortState, handleSort, pagination, handlePageChange, handleRowsPerPageChange, pagedData, totalRows } =
    useTableState(summaryCertificates, { columns, initialSort: { columnKey: 'certificateId', direction: 'desc' }, initialRowsPerPage: 10 });

  const handleTabSwitch = (next: string) => {
    if (next === 'mine') navigate('/history');
    else if (next === 'received') navigate('/history?tab=received');
    else if (next === 'activity') navigate('/journey');
    else if (next === 'corrections') navigate('/corrections');
  };

  return (
    <AppPageContainer>
      <AppPageHeader
        title={isBn ? 'কর ক্রেডিট সনদপত্র' : 'Tax credit certificates'}
        subtitle={isBn ? 'ইস্যুকৃত কর ক্রেডিট সনদপত্র ও পৃথকভাবে সংরক্ষিত পেমেন্ট নথি দেখুন।' : 'View issued tax credit certificates and your separately recorded payment documents.'}
        actions={
          !isAuthenticated ? (
            <AppButton actionType="primary" size="small" onClick={() => navigate('/login?returnTo=/certificates')}>{isBn ? 'লগইন' : 'Log in'}</AppButton>
          ) : (
            <AppButton
              actionType="primary"
              size="small"
              startIcon={<FileText size={16} aria-hidden="true" />}
              disabled={summaryCertificates.length === 0}
              onClick={() => { if (summaryCertificates[0]) setSelectedTx(txByCertId.get(summaryCertificates[0].certificateId) ?? null); }}
            >
              {isBn ? 'সারসংক্ষেপ দেখুন' : 'View summary'}
            </AppButton>
          )
        }
      />
      {isAuthenticated && <TaxpayerActivityTabsBar effectiveTab="certificates" isBn={isBn} onSwitchTab={handleTabSwitch} />}

      <section data-testid="tax-credit-certificates-section" aria-labelledby="issued-tax-credit-title" className="rounded-xl border border-citizen-border bg-citizen-surface p-4 sm:p-6 space-y-2">
        <h2 id="issued-tax-credit-title" className="text-base font-semibold text-citizen-text">{isBn ? 'ইস্যুকৃত কর ক্রেডিট সনদপত্র' : 'Issued tax credit certificates'}</h2>
        <p className="text-sm text-citizen-muted" role="status">
          {isBn
            ? 'এই অ্যাকাউন্টে ইস্যুকারী কর্তৃপক্ষের যাচাইকৃত কর ক্রেডিট সনদপত্র নেই। ইস্যুকারী সেবা সংযুক্ত ও মালিকানা যাচাই হলে সনদপত্র দেখা ও ডাউনলোড করা যাবে। নিচের পেমেন্ট সারসংক্ষেপ কর ক্রেডিট সনদপত্র নয়।'
            : 'No issuer-verified tax credit certificates are available for this account. Government-issued certificates can be viewed and downloaded only after the issuing service is connected and ownership is verified. Payment summaries below are not tax credit certificates.'}
        </p>
      </section>

      <section data-testid="payment-certificates-section" className="space-y-3">
        <h2 className="text-base font-semibold text-citizen-text">{isBn ? 'রসিদ ও পেমেন্ট রেকর্ড' : 'Receipts & payment records'}</h2>
        <div className="rounded-xl border border-citizen-border bg-citizen-surface p-4 sm:p-5 space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="group" aria-label={isBn ? 'সারসংক্ষেপ বাছুন' : 'Choose a summary'}>
            {SUMMARY_OPTIONS.map((option) => (
              <AppButton key={option.id} actionType="secondary" surface={selectedSummary === option.id ? 'soft' : 'outlined'} size="small" aria-pressed={selectedSummary === option.id} onClick={() => setSelectedSummary(option.id)}>
                {isBn ? option.bn : option.en}
              </AppButton>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-citizen-muted border-t border-citizen-border pt-2.5" data-testid="certificate-summary-readout">
            <span>{isBn ? `${activeSummaryOption.bn}: ${summaryCertificates.length}টি রেকর্ড` : `${activeSummaryOption.en}: ${summaryCertificates.length} record(s)`}</span>
            <span className="font-mono text-citizen-text tabular-nums">৳ {summaryTotalAmount.toLocaleString()}</span>
          </div>
        </div>
        {isConnected && connectedRead.connectedState !== 'ready' ? (
          <ConnectedSourceStateView state={connectedRead.connectedState} resource="certificates" errorReason={connectedRead.errorReason} onRetry={connectedRead.retryConnectedRead} onLogin={() => navigate('/login?returnTo=/certificates')} />
        ) : (
          <AppTable
            title={isBn ? 'রসিদ ও পেমেন্ট রেকর্ড' : 'Receipts & payment records'}
            subtitle={isAuthenticated ? (isBn ? 'লগইন সেশন মোড: সম্পন্ন লেনদেনের প্রিভিউ সনদ দেখুন, প্রিন্ট বা পিডিএফ ডাউনলোড করুন।' : 'Logged-in session mode: view, print, or download combined sample payment certificates.') : (isBn ? 'ওয়াক-ইন সেশন মোড: অ্যাকাউন্ট সংযোগ ছাড়াই তাৎক্ষণিক প্রিন্ট বা ডাউনলোড করুন।' : 'Walk-in session mode: download or print combined session certificates without claiming persistent account binding.')}
            columns={columns} data={pagedData} keyExtractor={(c) => c.certificateId} sortState={sortState} onSort={handleSort} pagination={pagination} onPageChange={handlePageChange} onRowsPerPageChange={handleRowsPerPageChange} totalRows={totalRows} emptyMessage={isBn ? 'নির্বাচিত সারসংক্ষেপের জন্য কোনো পেমেন্ট রেকর্ড নেই।' : 'No matching payment records for this summary.'}
          />
        )}
      </section>

      {exportCert && <div className="fixed -left-[9999px] top-0 w-[760px]" aria-hidden="true"><CertificatePaper cert={exportCert} paperRef={offscreenPaperRef} /></div>}
      <PaymentCertificateDialog open={Boolean(selectedTx)} onClose={() => setSelectedTx(null)} transaction={selectedTx} isAuthenticated={isAuthenticated} />
      <AppToast open={Boolean(toastState)} onClose={() => setToastState(null)} message={toastState?.msg ?? null} severity={toastState?.severity ?? 'success'} />
    </AppPageContainer>
  );
};
