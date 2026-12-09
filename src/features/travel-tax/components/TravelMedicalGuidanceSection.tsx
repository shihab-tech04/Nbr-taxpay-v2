import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileCheck2 } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppAlert } from '../../../design-system/feedback';
import { AppDialog } from '../../../design-system/modals';
import { AppCheckbox } from '../../../design-system/selection';

interface TravelMedicalGuidanceSectionProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const TravelMedicalGuidanceSection: React.FC<TravelMedicalGuidanceSectionProps> = ({
  checked,
  onChange,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [guidanceOpen, setGuidanceOpen] = useState(false);

  return (
    <div className="pt-1 space-y-2">
      <AppCheckbox
        checked={checked}
        previewRestricted
        onChange={(event) => onChange(event.target.checked)}
        label={
          isBn
            ? 'চিকিৎসাজনিত অব্যাহতি মূল্যায়নের আবেদন (বহির্গমন বন্দরে ব্যক্তিগত যাচাই)'
            : 'Request individual medical exemption assessment at departure port'
        }
      />
      {checked && (
        <AppAlert severity="warning" data-testid="medical-assessment-block">
          <div className="space-y-2">
            <div>
              {isBn
                ? 'চিকিৎসাজনিত অব্যাহতি অনলাইনে স্বয়ংক্রিয়ভাবে অনুমোদিত বা হ্রাসকৃত হয় না। ব্যক্তিগত মূল্যায়নের জন্য অনুগ্রহ করে বহির্গমন বন্দরের কর ডেস্কে নথিপত্রসহ যোগাযোগ করুন।'
                : 'Medical exemptions are not granted automatically online and no tax reduction is applied here. Report to the departure port tax desk for individual assessment.'}
            </div>
            <AppButton
              type="button"
              actionType="secondary"
              surface="outlined"
              size="small"
              data-testid="open-medical-guidance-btn"
              startIcon={<FileCheck2 size={14} />}
              onClick={() => setGuidanceOpen(true)}
              sx={{ minHeight: 44 }}
            >
              {isBn ? 'বন্দর রেফারেল নির্দেশিকা দেখুন' : 'View port referral guidance'}
            </AppButton>
          </div>
        </AppAlert>
      )}

      <AppDialog
        open={guidanceOpen}
        onClose={() => setGuidanceOpen(false)}
        maxWidth="sm"
        headerVariant="v1"
        responsiveBottomSheet
        disablePortal
        id="medical-referral-guidance-dialog"
        closeLabel={isBn ? 'নির্দেশিকা বন্ধ করুন' : 'Close medical referral guidance'}
        title={isBn ? 'বহির্গমন বন্দর চিকিৎসা রেফারেল নির্দেশিকা' : 'Departure port medical referral guidance'}
        actions={
          <AppButton
            type="button"
            actionType="primary"
            geometry="action"
            size="small"
            data-testid="return-from-medical-guidance-btn"
            onClick={() => setGuidanceOpen(false)}
            sx={{ minHeight: 44 }}
          >
            {isBn ? 'যাত্রীর তথ্যে ফিরে যান' : 'Return to passenger details'}
          </AppButton>
        }
      >
        <div data-testid="medical-referral-guidance" className="space-y-3 text-sm text-citizen-muted">
          <AppAlert severity="info">
            {isBn
              ? 'অনলাইনে কোনো অব্যাহতি বা শূন্য-কর অনুমোদন দেওয়া হয় না। আপনার পূরণকৃত যাত্রীর সকল তথ্য অপরিবর্তিত রয়েছে।'
              : 'No online exemption or rate relief is automatically granted. All entered passenger details remain preserved when you return.'}
          </AppAlert>
          <p className="font-normal text-citizen-text">
            {isBn ? 'বহির্গমন বন্দরে কর ডেস্কে সাথে আনবেন:' : 'Documents required at the departure port tax desk:'}
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>{isBn ? 'মূল পাসপোর্ট ও বহির্গমন টিকিট বা বোর্ডিং তথ্য।' : 'Original passport and confirmed travel ticket or boarding pass.'}</li>
            <li>{isBn ? 'নিবন্ধিত চিকিৎসক বা হাসপাতালের সুপারিশপত্র ও প্রাসঙ্গিক চিকিৎসার নথি।' : 'Registered physician or hospital medical referral letter and supporting clinical records.'}</li>
            <li>{isBn ? 'বন্দর কর কর্মকর্তার ব্যক্তিগত যাচাইয়ের পর পরবর্তী সিদ্ধান্ত দেওয়া হবে।' : 'Present documents to the NBR departure port tax desk for individual verification.'}</li>
          </ul>
        </div>
      </AppDialog>
    </div>
  );
};
