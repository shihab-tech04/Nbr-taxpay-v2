import React from 'react';
import type { TFunction } from 'i18next';
import type { AppColumn } from '../design-system/tables';
import type { ReceivedPaymentEntry } from '../shared/receivedPaymentsLogic';
import type { PaymentLineItem, PaymentTransaction } from '../types/tax';
import { formatTakaAmount } from './payments/transactionDisplayUtils';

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
              {isBn ? 'কোড' : 'Code'}: {item.headCode}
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
