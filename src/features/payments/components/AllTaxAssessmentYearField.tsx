import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppSelectField } from '../../../design-system/forms';
import { AppCheckbox } from '../../../design-system/selection';
import { ASSESSMENT_YEAR_OPTIONS, CURRENT_ASSESSMENT_YEAR } from '../allTaxLogic';

interface AllTaxAssessmentYearFieldProps {
  assessmentYear: string;
  ayConfirmed: boolean;
  ayError?: string;
  checkboxTestId?: string;
  onChangeAssessmentYear: (ay: string) => void;
  onChangeAyConfirmed: (checked: boolean) => void;
}

export const AllTaxAssessmentYearField: React.FC<AllTaxAssessmentYearFieldProps> = ({
  assessmentYear,
  ayConfirmed,
  ayError,
  checkboxTestId = 'alltax-ay-confirm-checkbox',
  onChangeAssessmentYear,
  onChangeAyConfirmed,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const isNonCurrent = assessmentYear !== CURRENT_ASSESSMENT_YEAR;

  return (
    <div className="space-y-2">
      <AppSelectField
        label={t('assessmentYear')}
        value={assessmentYear}
        onChange={(e) => onChangeAssessmentYear(e.target.value)}
        helperText={t('assessmentYearHelper')}
        sx={{
          '& .MuiFormHelperText-root': { fontSize: '0.875rem' },
          '& .MuiInputLabel-root': { fontSize: '0.875rem' },
        }}
        options={ASSESSMENT_YEAR_OPTIONS.map((ay) => ({
          value: ay,
          label: ay === CURRENT_ASSESSMENT_YEAR
            ? (isBn ? `${ay} (বর্তমান কর বর্ষ)` : `${ay} (Current AY)`)
            : ay,
        }))}
      />
      {isNonCurrent && (
        <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1">
          <AppCheckbox
            size="medium"
            data-testid={checkboxTestId}
            checked={ayConfirmed}
            onChange={(_, checked) => onChangeAyConfirmed(checked)}
            label={
              <span className="text-sm font-semibold">
                {isBn
                  ? `আমি নিশ্চিত করছি যে পূর্ববর্তী/অন্যান্য কর বর্ষ ${assessmentYear} (বর্তমান ${CURRENT_ASSESSMENT_YEAR} নয়) নির্বাচন ইচ্ছাকৃত।`
                  : `Confirm non-current Assessment Year ${assessmentYear} (current configured AY is ${CURRENT_ASSESSMENT_YEAR}).`}
              </span>
            }
          />
          {ayError && (
            <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
              {ayError}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
