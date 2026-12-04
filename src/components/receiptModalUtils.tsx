import React from 'react';
import type { TFunction } from 'i18next';
import type { AppColumn } from '../design-system/tables';
import { isTransactionReconciled } from '../shared/certificateUtils';
import type { ReceivedPaymentEntry } from '../shared/receivedPaymentsLogic';
import { formatSourceHeadSection, isEconomicAccountingCode } from '../shared/v11SourceHeads';
import type { PaymentLineItem, PaymentTransaction } from '../types/tax';
import type { ReceiptModalActionsProps } from './ReceiptModalActions';
import { formatTakaAmount } from './payments/transactionDisplayUtils';

export function hasVisibleReceiptModalActions(props: Pick<
  ReceiptModalActionsProps,
  | 'transaction'
  | 'hasCertificate'
  | 'isAuthenticated'
  | 'recipientViewMode'
  | 'hasPayeeCandidates'
  | 'correctionEligible'
  | 'canReportPayment'
  | 'onToggleRead'
  | 'onPayAgain'
>): boolean {
  const showPayAgain = Boolean(!props.recipientViewMode && props.transaction.status === 'Completed' && props.onPayAgain);
  const showToggleRead = Boolean(props.recipientViewMode && props.isAuthenticated && props.onToggleRead);
  const showReport = Boolean(props.recipientViewMode && props.isAuthenticated && props.canReportPayment);
  return Boolean(
    props.hasCertificate ||
      showPayAgain ||
      props.hasPayeeCandidates ||
      props.correctionEligible ||
      showToggleRead ||
      showReport
  );
}

export interface RecipientScopeAuthContext {
  isAuthenticated?: boolean;
  activeRecipientTin?: string;
  activeScope?: string;
}

export function isScopedRecipientTransaction(
  transaction: PaymentTransaction,
  focusedRecipient?: { tin: string } | null,
  authContext?: RecipientScopeAuthContext
): boolean {
  if (!authContext || authContext.isAuthenticated !== true) return false;
  const txBeneficiaryTin = (transaction.beneficiaryTin ?? '').trim();
  if (!/^\d{12,13}$/.test(txBeneficiaryTin)) return false;
  const focusedTin = focusedRecipient?.tin?.trim();
  if (focusedTin && focusedTin !== txBeneficiaryTin) return false;

  const activeTin = authContext.activeRecipientTin !== undefined ? authContext.activeRecipientTin.trim() : undefined;
  if (activeTin !== undefined && (!/^\d{12,13}$/.test(activeTin) || activeTin !== txBeneficiaryTin)) {
    return false;
  }
  let scopeTin: string | undefined;
  if (authContext.activeScope !== undefined) {
    if (!authContext.activeScope.startsWith('acct_')) return false;
    scopeTin = authContext.activeScope.slice(5).trim();
    if (!/^\d{12,13}$/.test(scopeTin) || scopeTin !== txBeneficiaryTin) return false;
    if (activeTin !== undefined && activeTin !== scopeTin) return false;
  }

  const recipientTin = activeTin ?? scopeTin;
  if (!recipientTin || !/^\d{12,13}$/.test(recipientTin) || recipientTin !== txBeneficiaryTin) return false;
  const payerTin = transaction.taxpayerTin.trim();
  if (payerTin === recipientTin) return false;
  if (transaction.ownerScope === `acct_${recipientTin}`) return false;
  if (transaction.status !== 'Completed') return false;
  if (!Array.isArray(transaction.items) || transaction.items.length === 0) return false;
  if (!isTransactionReconciled(transaction)) return false;
  if (transaction.receiptEmail || transaction.receiptMobile || transaction.nbrNoticeReference || transaction.remarks) {
    return false;
  }
  const allowedPassengerIds = new Set<string>();
  for (const item of transaction.items) {
    if (item.taxpayerTin?.trim() !== recipientTin) return false;
    if (item.passengerId) allowedPassengerIds.add(item.passengerId);
  }
  if (transaction.giftDetails && transaction.giftDetails.doneeTin?.trim() !== recipientTin) {
    return false;
  }
  if (transaction.travelDetails) {
    const td = transaction.travelDetails;
    if (td.passportNumber || td.contactMobile || td.passengerName) return false;
    for (const p of td.passengers ?? []) {
      const pTin = p.taxpayerTin?.trim();
      if (pTin && pTin !== recipientTin) return false;
      if (!pTin && !allowedPassengerIds.has(p.id)) return false;
    }
  }
  return true;
}

export function resolveReceiptModalHeading(params: {
  hasCert: boolean;
  zeroTax: boolean;
  isPending: boolean;
  isGift: boolean;
  recipientScopeValid: boolean;
  isBn: boolean;
}): string {
  const { hasCert, zeroTax, isPending, isGift, recipientScopeValid, isBn } = params;
  if (!recipientScopeValid) {
    return isBn ? 'প্রাপক বরাদ্দ যাচাইকরণ ব্যর্থ' : 'Recipient Allocation Verification Failed';
  }
  if (hasCert && !zeroTax) return isBn ? 'পেমেন্ট সনদ' : 'Payment Certificate';
  if (zeroTax) {
    return isBn
      ? 'শূন্য-কর মূল্যায়ন বিবরণী — কোনো চালান ইস্যু হয়নি'
      : 'Zero-Tax Assessment Summary — No Challan Issued';
  }
  if (isPending) {
    return isBn
      ? 'ওটিসি জমা স্লিপ — নিশ্চিতকরণের অপেক্ষায় (সম্পন্ন নয়)'
      : 'OTC Deposit Slip — Pending Confirmation (Not Completed)';
  }
  if (isGift) return isBn ? 'নমুনা চালান — পরিশোধের জন্য বৈধ নয়' : 'Sample challan — not valid for payment';
  return isBn ? 'পেমেন্টের বিবরণ' : 'Payment details';
}

export function buildReceiptLineColumns(params: {
  isBn: boolean;
  t: TFunction;
  focusedRecipient?: { tin: string; name?: string; allocatedAmount: number } | null;
}): AppColumn<PaymentLineItem>[] {
  const { isBn, t, focusedRecipient } = params;
  return [
    {
      key: 'headNameEn',
      header: isBn ? 'কর খাতের কোড ও নাম' : 'Tax Head Code & Name',
      sortable: true,
      accessor: (item) => (isBn ? item.headNameBn : item.headNameEn),
      cell: (item) => {
        const isFocused = Boolean(focusedRecipient && item.taxpayerTin?.trim() === focusedRecipient.tin.trim());
        return (
          <div className={isFocused ? 'border-l-2 border-[#2c5ead] pl-2' : undefined}>
            <div className="font-medium">{isBn ? item.headNameBn : item.headNameEn}</div>
            <div className="text-sm text-slate-500 font-mono">
              {isEconomicAccountingCode(item.headCode)
                ? `${isBn ? 'অর্থনৈতিক কোড' : 'Economic code'}: ${formatSourceHeadSection(item.headCode, 'economic-code')}`
                : `${isBn ? 'কোড' : 'Code'}: ${formatSourceHeadSection(item.headCode, 'source-section')}`}
              {item.taxpayerTin ? ` · ${item.taxpayerName ?? ''} (${item.taxpayerTin})` : ''}
            </div>
            {item.remarks && (
              <div className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap break-words mt-0.5">
                {item.remarks}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'assessmentYear',
      header: t('assessmentYear'),
      sortable: true,
      accessor: (item) => item.assessmentYear,
      cell: (item) => <span className="font-mono">{item.assessmentYear}</span>,
    },
    {
      key: 'amount',
      header: t('amountBdt'),
      align: 'right',
      sortable: true,
      accessor: (item) => item.amount,
      cell: (item) => <span className="font-semibold font-mono">৳ {formatTakaAmount(item.amount)}</span>,
    },
  ];
}

export function buildRecipientReportEntry(params: {
  transaction: PaymentTransaction;
  scope: string;
  focusedRecipient?: { tin: string; name?: string; allocatedAmount: number } | null;
}): ReceivedPaymentEntry {
  const { transaction, scope, focusedRecipient } = params;
  return {
    id: `rec-${transaction.id}`,
    originalTransactionRef: transaction.transactionRef,
    challanNumber: transaction.challanNumber,
    createdAt: transaction.createdAt,
    payerTin: transaction.taxpayerTin,
    payerName: transaction.taxpayerName,
    recipientTin: focusedRecipient?.tin ?? (scope.startsWith('acct_') ? scope.slice(5) : ''),
    paymentChannel: transaction.paymentChannel,
    allocatedAmount: focusedRecipient?.allocatedAmount ?? transaction.totalAmount,
    headSummaryEn: transaction.items[0]?.headNameEn ?? '',
    headSummaryBn: transaction.items[0]?.headNameBn ?? '',
    assessmentYears: Array.from(new Set(transaction.items.map((i) => i.assessmentYear))),
    redactedTransaction: transaction,
  };
}
