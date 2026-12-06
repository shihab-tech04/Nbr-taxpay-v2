import React from 'react';
import { Eye } from 'lucide-react';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import { formatPaymentDateTime } from '../../../components/payments/unifiedPaymentHelpers';
import { AppButton } from '../../../design-system/buttons';
import type { AppColumn } from '../../../design-system/tables';
import type { PaymentTransaction } from '../../../types/tax';
import type { ServiceRecordRow } from '../accountServiceRecordsLogic';

const STATUS_STYLE: Record<ServiceRecordRow['status'], string> = {
  Completed: 'border-citizen-border bg-citizen-status-success-bg text-citizen-status-success',
  Pending: 'border-citizen-border bg-citizen-status-warning-bg text-citizen-status-warning',
  Failed: 'border-citizen-border bg-citizen-status-error-bg text-citizen-status-error',
};

export function buildAccountServiceColumns(
  isBn: boolean,
  onOpenRecord: (tx: PaymentTransaction, recipientMode: boolean, notificationId?: string) => void
): AppColumn<ServiceRecordRow>[] {
  return [
    {
      key: 'service',
      header: isBn ? 'সেবা ও রেফারেন্স' : 'Service & Reference',
      cell: (row) => (
        <div className="min-w-0">
          <div className="text-citizen-text break-words font-normal flex items-center gap-1.5">
            {row.isUnread && <span className="inline-block w-2 h-2 rounded-full bg-citizen-primary shrink-0" aria-hidden="true" />}
            <span>{isBn ? row.serviceBn : row.serviceEn}</span>
          </div>
          <div className="text-sm text-citizen-muted break-words">{isBn ? row.headDetailBn : row.headDetailEn}</div>
          <div className="text-sm font-mono text-citizen-muted break-all">{row.reference}</div>
        </div>
      ),
    },
    {
      key: 'date',
      header: isBn ? 'তারিখ ও করবর্ষ' : 'Date & AY',
      cell: (row) => (
        <div className="text-sm">
          <div className="text-citizen-text">{formatPaymentDateTime(row.recordedAt, isBn)}</div>
          <div className="text-citizen-muted font-mono">{row.assessmentYear}</div>
        </div>
      ),
    },
    {
      key: 'party',
      header: isBn ? 'ভূমিকা ও পক্ষ' : 'Role & Party',
      cell: (row) => (
        <div className="text-sm min-w-0">
          <div className="font-normal text-citizen-text">{row.role === 'payer' ? (isBn ? 'পরিশোধকারী' : 'Payer') : (isBn ? 'প্রাপক (প্রাপ্ত)' : 'Recipient (Received)')}</div>
          <div className="text-citizen-muted break-words">{row.counterpartyLabel}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: isBn ? 'অবস্থা' : 'Status',
      cell: (row) => (
        <span className={`inline-flex px-2 py-0.5 rounded border text-sm font-normal whitespace-nowrap ${STATUS_STYLE[row.status]}`}>
          {row.status === 'Completed' ? (isBn ? 'নথিভুক্ত' : 'Recorded') : row.status === 'Pending' ? (isBn ? 'অপেক্ষমাণ' : 'Pending') : (isBn ? 'ব্যর্থ' : 'Failed')}
        </span>
      ),
    },
    {
      key: 'amount',
      header: isBn ? 'পরিমাণ' : 'Amount',
      align: 'right',
      cell: (row) => <span className="font-mono font-normal whitespace-nowrap taxpay-type-financial tabular-nums">৳ {formatTakaAmount(row.amount)}</span>,
    },
    {
      key: 'action',
      header: isBn ? 'কার্যক্রম' : 'Action',
      align: 'right',
      cell: (row) => (
        <AppButton actionType="secondary" surface="outlined" size="small" className="whitespace-nowrap" startIcon={<Eye size={14} />} onClick={() => onOpenRecord(row.sourceTx, row.role === 'recipient', row.notificationId)}>
          {isBn ? 'বিস্তারিত' : 'Details'}
        </AppButton>
      ),
    },
  ];
}
