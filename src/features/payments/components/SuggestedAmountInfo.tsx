import React, { useState } from 'react';
import { Info } from 'lucide-react';
import { AppIconButton } from '../../../design-system/buttons';
import type { SuggestedPaymentAmount } from '../paymentAmountSuggestions';

interface SuggestedAmountInfoProps {
  suggestion: SuggestedPaymentAmount;
  isBn: boolean;
  controlId: string;
}

export const SuggestedAmountInfo: React.FC<SuggestedAmountInfoProps> = ({
  suggestion,
  isBn,
  controlId,
}) => {
  const [open, setOpen] = useState(false);
  const descriptionId = `${controlId}-suggestion-details`;

  return (
    <span className="relative inline-flex items-center" data-testid="payment-amount-suggestion-info">
      <AppIconButton
        size="small"
        aria-label={isBn ? 'এই পরিমাণ স্বয়ংক্রিয়ভাবে কেন পূরণ হয়েছে?' : 'Why was this amount filled automatically?'}
        aria-expanded={open}
        aria-controls={descriptionId}
        title={isBn ? 'পরিমাণের উৎস' : 'About this amount'}
        onClick={() => setOpen((current) => !current)}
        sx={{ minWidth: 32, minHeight: 32, p: 0.5, color: 'primary.main' }}
      >
        <Info aria-hidden="true" size={16} />
      </AppIconButton>
      {open && (
        <span
          id={descriptionId}
          role="note"
          className="absolute right-0 sm:left-0 top-full z-30 mt-1 block w-72 max-w-[min(80vw,20rem)] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-left text-sm font-normal leading-relaxed text-slate-700 dark:text-slate-200 shadow-lg"
        >
          {isBn
            ? `৳ ${suggestion.amount} পরিমাণটি User1-এর পূর্বনির্ধারিত উদাহরণ (${suggestion.id}) থেকে স্বয়ংক্রিয়ভাবে এসেছে; করবর্ষ ${suggestion.assessmentYear}। এটি এনবিআর যাচাইকৃত দাবি নয়। পরিশোধের আগে পরিমাণ মিলিয়ে প্রয়োজনে পরিবর্তন করুন।`
            : `৳ ${suggestion.amount} was filled from User1's predefined example ${suggestion.id} for assessment year ${suggestion.assessmentYear}. This is not an NBR-verified liability. Check and edit the amount before continuing.`}
        </span>
      )}
    </span>
  );
};
