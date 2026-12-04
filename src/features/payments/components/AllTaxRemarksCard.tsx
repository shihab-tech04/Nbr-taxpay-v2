import React from 'react';
import { useTranslation } from 'react-i18next';
import { PaymentRemarksField } from '../../../components/payments/PaymentRemarksField';
import type { Language } from '../../../types/tax';

interface AllTaxRemarksCardProps {
  remarks: string;
  remarksStatus: {
    valid: boolean;
    charCount: number;
    byteCount: number;
    error?: string;
  };
  onChangeRemarks: (val: string) => void;
}

export const AllTaxRemarksCard: React.FC<AllTaxRemarksCardProps> = ({
  remarks,
  remarksStatus,
  onChangeRemarks,
}) => {
  const { i18n } = useTranslation();
  const lang: Language = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';

  return (
    <div className="pt-4 border-t border-citizen-border dark:border-slate-800">
      <PaymentRemarksField
        id="alltax-parent-remarks"
        language={lang}
        value={remarks}
        onChange={onChangeRemarks}
        minRows={3}
        maxRows={6}
        variant="inline"
        externalError={!remarksStatus.valid ? remarksStatus.error : null}
        testId="alltax-parent-remarks-card"
        inputTestId="alltax-parent-remarks-input"
        counterTestId="alltax-parent-remarks-counter"
        placeholder={
          isBn
            ? 'যেমন: চালান নং INV-2026-09, বাংলা নোট বা একাধিক লাইনের বিবরণ'
            : 'e.g. Invoice INV-2026-09, quarterly schedule notes, or Bengali/multiline reference'
        }
      />
    </div>
  );
};
