import React from 'react';
import { AppDialog } from '../../../design-system/modals';
import type { Language } from '../../../types/tax';
import type { GiftDeclaredRole } from '../giftTaxRelationshipEligibility';
import type { GiftPartyRecord, GiftRelationship, GiftTaxCalculation } from '../giftTaxTypes';
import { GiftTaxSampleDocument } from './GiftTaxSampleDocument';

interface GiftTaxSampleDialogProps {
  open: boolean;
  language: Language;
  kind: 'zero-review' | 'payment-review';
  donor: GiftPartyRecord | null;
  donee: GiftPartyRecord | null;
  relationship: GiftRelationship | '';
  relationshipTag: string;
  giftDate: string;
  assessmentYear: string;
  declaredRole: GiftDeclaredRole;
  claimExemption: boolean;
  remarks: string;
  calculation: GiftTaxCalculation;
  sampleReference?: string;
  disablePortal?: boolean;
  onClose: () => void;
}

export const GiftTaxSampleDialog: React.FC<GiftTaxSampleDialogProps> = ({
  open, language, kind, donor, donee, relationship, relationshipTag,
  giftDate, assessmentYear, declaredRole, claimExemption, remarks,
  calculation, sampleReference, disablePortal = false, onClose,
}) => {
  const isBn = language === 'bn';
  return (
    <AppDialog
      open={Boolean(open && donor && donee)}
      onClose={onClose}
      modalSize="receipt"
      headerVariant="v1"
      responsiveBottomSheet
      disablePortal={disablePortal}
      id="gift-tax-sample-dialog"
      title={isBn ? 'নমুনা দানকর সনদ' : 'Sample Gift Tax certificate'}
      closeLabel={isBn ? 'বন্ধ করুন' : 'Close'}
    >
      {donor && donee && (
        <GiftTaxSampleDocument
          language={language}
          kind={kind}
          donor={donor}
          donee={donee}
          relationship={relationship}
          relationshipTag={relationshipTag}
          giftDate={giftDate}
          assessmentYear={assessmentYear}
          declaredRole={declaredRole}
          claimExemption={claimExemption}
          remarks={remarks}
          calculation={calculation}
          sampleReference={sampleReference}
        />
      )}
    </AppDialog>
  );
};
