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
            <th scope="col">{isBn ? 'করদাতা / পেমেন্টের খাত' : 'Taxpayer / Payment head'}</th>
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
                <tr className="bg-citizen-surface-subtle dark:bg-slate-800/50">
                  <th colSpan={2} scope="rowgroup" className="!py-2.5">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-bold text-citizen-text dark:text-white">
                          {group.name}
                        </strong>
                        <span className="font-mono text-citizen-muted dark:text-slate-400">
                          {maskTinForDisplay(group.tin)}
                        </span>
                        {classification ? (
                          <span className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 text-sm text-citizen-text dark:text-slate-200">
                            {classification}
                          </span>
                        ) : null}
                      </div>
                      <div
                        data-testid={`alltax-preview-jurisdiction-${group.tin}`}
                        className="text-sm font-normal text-citizen-muted dark:text-slate-400"
                      >
                        {isBn ? 'কর অঞ্চল:' : 'Tax Zone:'}{' '}
                        <strong className="font-medium text-citizen-text dark:text-slate-200">
                          {taxZone}
                        </strong>
                        {' · '}
                        {isBn ? 'কর সার্কেল:' : 'Tax Circle:'}{' '}
                        <strong className="font-medium text-citizen-text dark:text-slate-200">
                          {taxCircle}
                        </strong>
                      </div>
                    </div>
                  </th>
                  <td className="text-right !py-2.5">
                    <div className="inline-flex items-center justify-end gap-2">
                      <span className="font-mono font-bold text-taxpay-primary dark:text-blue-300">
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
                      <span className="font-mono text-citizen-muted dark:text-slate-400 mr-1">
                        {formatSourceHeadSection(item.headCode)}
                      </span>
                      <span className="font-semibold text-citizen-text dark:text-white">
                        {isBn ? item.headNameBn : item.headNameEn}
                      </span>
                    </td>
                    <td className="font-mono text-citizen-muted dark:text-slate-400">
                      AY {item.assessmentYear}
                    </td>
                    <td className="text-right font-mono font-bold text-citizen-text dark:text-slate-100 whitespace-nowrap">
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
