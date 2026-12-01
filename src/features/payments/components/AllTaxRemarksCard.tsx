import React from 'react';
import { useTranslation } from 'react-i18next';
import { FileText } from 'lucide-react';
import { AppTextArea } from '../../../design-system/forms';
import { MAX_PAYMENT_REMARKS_BYTES, MAX_PAYMENT_REMARKS_CHARS } from '../allTaxLogic';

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
  const isBn = i18n.language === 'bn';

  return (
    <div
      data-testid="alltax-parent-remarks-card"
      className="pt-4 border-t border-[#e2e7ec] dark:border-slate-800 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText size={18} className="text-[#2d5eac] dark:text-blue-300 shrink-0" />
          <h4 className="text-base font-bold text-[#17243c] dark:text-white m-0">
            {isBn ? 'পেমেন্ট মন্তব্য / চালান রেফারেন্স (ঐচ্ছিক)' : 'Payment Remarks / Invoice Reference (Optional)'}
          </h4>
        </div>
        <span
          data-testid="alltax-parent-remarks-counter"
          className={`text-sm font-mono font-medium ${
            remarksStatus.valid ? 'text-[#506176] dark:text-slate-300' : 'text-rose-700 dark:text-rose-400 font-semibold'
          }`}
        >
          {isBn
            ? `${remarksStatus.charCount.toLocaleString()} / ${MAX_PAYMENT_REMARKS_CHARS.toLocaleString()} অক্ষর · ${remarksStatus.byteCount.toLocaleString()} / ${MAX_PAYMENT_REMARKS_BYTES.toLocaleString()} বাইট`
            : `${remarksStatus.charCount.toLocaleString()} / ${MAX_PAYMENT_REMARKS_CHARS.toLocaleString()} chars · ${remarksStatus.byteCount.toLocaleString()} / ${MAX_PAYMENT_REMARKS_BYTES.toLocaleString()} UTF-8 B`}
        </span>
      </div>

      <AppTextArea
        id="alltax-parent-remarks"
        label={isBn ? 'মন্তব্য / রেফারেন্স' : 'Remarks / Reference'}
        value={remarks}
        minRows={3}
        maxRows={6}
        error={!remarksStatus.valid}
        onChange={(e) => onChangeRemarks(e.target.value)}
        placeholder={isBn
          ? 'যেমন: চালান নং INV-2026-09, বাংলা নোট বা একাধিক লাইনের বিবরণ'
          : 'e.g. Invoice INV-2026-09, quarterly schedule notes, or Bengali/multiline reference'}
        helperText={remarksStatus.error || (isBn
          ? 'ঐচ্ছিক: সর্বোচ্চ ৪৫০ ইউনিকোড অক্ষর (১৬,০০০ UTF-8 বাইট)। বাংলা ও একাধিক লাইন সমর্থিত।'
          : 'Optional: up to 450 Unicode characters (16,000 UTF-8 bytes). Bengali & multiline whitespace preserved.')}
        sx={{
          '& .MuiFormHelperText-root': { fontSize: '0.875rem' },
          '& .MuiInputLabel-root': { fontSize: '0.875rem' },
        }}
        slotProps={{ htmlInput: { 'data-testid': 'alltax-parent-remarks-input', 'aria-invalid': !remarksStatus.valid || undefined } }}
      />
    </div>
  );
};
