import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil } from 'lucide-react';
import {
  PaymentReviewDetails,
  PaymentReviewTotal,
} from '../../../components/payments/PaymentPreviewSections';
import { AppButton } from '../../../design-system/buttons';
import { maskTinForDisplay } from '../../../design-system/forms';
import { AppUnifiedPreviewTable } from '../../../design-system/tables';
import { lookupTinIdentity } from '../../../shared/accountSession';
import { formatSourceHeadSection } from '../../../shared/v11SourceHeads';
import type { Language } from '../../../types/tax';
import type { TaxpayerGroupedSummary } from '../allTaxRowLogic';

interface AllTaxPreviewTableProps {
  groupedBreakdown: readonly TaxpayerGroupedSummary[];
  totalAmount: number;
  onEditTaxpayers: () => void;
  onEditTaxpayerHeads: (tin: string) => void;
}

export const AllTaxPreviewTable: React.FC<AllTaxPreviewTableProps> = ({
  groupedBreakdown,
  totalAmount,
  onEditTaxpayers,
  onEditTaxpayerHeads,
}) => {
  const { t, i18n } = useTranslation();
  const lang: Language = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const notAvailable = isBn ? 'পাওয়া যায়নি' : 'Not available';

  return (
    <PaymentReviewDetails
      language={lang}
      testId="alltax-preview-breakdown"
      actions={
        <AppButton
          actionType="secondary"
          surface="ghost"
          size="small"
          startIcon={<Pencil size={14} />}
          onClick={onEditTaxpayers}
          sx={{ px: 1.5, color: 'primary.main' }}
        >
          {isBn ? 'করদাতা সম্পাদনা' : 'Edit taxpayers'}
        </AppButton>
      }
    >
      <AppUnifiedPreviewTable
        ariaLabel={isBn ? 'করদাতাভিত্তিক পেমেন্টের বিবরণ' : 'Taxpayer payment breakdown'}
      >
        <thead>
          <tr>
            <th scope="col">{isBn ? 'করদাতা / খাত' : 'Taxpayer / Payment head'}</th>
            <th scope="col">{isBn ? 'করবর্ষ' : 'Assessment year'}</th>
            <th scope="col" className="text-right">
              {isBn ? 'পরিমাণ' : 'Amount'}
            </th>
          </tr>
        </thead>
        <tbody>
          {groupedBreakdown.map((group) => {
            const identity = lookupTinIdentity(group.tin);
            const taxZone = identity?.profile.zone || notAvailable;
            const taxCircle = identity?.profile.circle || notAvailable;
            const classification = identity?.profile.taxpayerType;

            return (
              <React.Fragment key={group.tin}>
                <tr className="bg-citizen-surface-subtle">
                  <th colSpan={2} scope="rowgroup" className="!bg-citizen-surface-subtle !py-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-citizen-text">
                          {group.name}
                        </span>
                        <span className="font-mono text-sm font-normal text-citizen-muted">
                          {maskTinForDisplay(group.tin)}
                        </span>
                        {classification ? (
                          <span className="px-2 py-0.5 rounded bg-citizen-surface text-sm font-normal text-citizen-text border border-citizen-border">
                            {classification}
                          </span>
                        ) : null}
                      </div>
                      <div
                        data-testid={`alltax-preview-jurisdiction-${group.tin}`}
                        className="text-sm font-normal text-citizen-muted"
                      >
                        {isBn ? 'কর অঞ্চল:' : 'Tax Zone:'}{' '}
                        <span className="font-normal text-citizen-text">
                          {taxZone}
                        </span>
                        {' · '}
                        {isBn ? 'কর সার্কেল:' : 'Tax Circle:'}{' '}
                        <span className="font-normal text-citizen-text">
                          {taxCircle}
                        </span>
                      </div>
                    </div>
                  </th>
                  <td className="text-right !bg-citizen-surface-subtle !py-2">
                    <div className="inline-flex items-center justify-end gap-2">
                      <span className="font-mono font-normal tabular-nums text-citizen-primary">
                        ৳ {group.subtotal.toLocaleString()}
                      </span>
                      <AppButton
                        actionType="secondary"
                        surface="ghost"
                        size="small"
                        startIcon={<Pencil size={13} />}
                        onClick={() => onEditTaxpayerHeads(group.tin)}
                        sx={{ px: 1.5, color: 'primary.main' }}
                      >
                        {t('edit')}
                      </AppButton>
                    </div>
                  </td>
                </tr>
                {group.items.map((item, idx) => (
                  <tr key={`${group.tin}-${item.headId}-${item.assessmentYear}-${idx}`}>
                    <td>
                      <span className="font-mono text-citizen-muted mr-1">
                        {formatSourceHeadSection(item.headCode)}
                      </span>
                      <span className="font-normal text-citizen-text">
                        {isBn ? item.headNameBn : item.headNameEn}
                      </span>
                    </td>
                    <td className="font-mono text-citizen-muted">
                      AY {item.assessmentYear}
                    </td>
                    <td className="text-right font-mono font-normal tabular-nums text-citizen-text whitespace-nowrap">
                      ৳ {item.amount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </React.Fragment>
            );
          })}
        </tbody>
      </AppUnifiedPreviewTable>

      <PaymentReviewTotal
        language={lang}
        amount={totalAmount}
        formattedValue={`৳ ${totalAmount.toLocaleString()}`}
        inWordsTestId="alltax-preview-total-words"
      />
    </PaymentReviewDetails>
  );
};
