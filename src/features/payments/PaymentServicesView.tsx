import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FileCheck2, ReceiptText } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';

const PAYMENT_SERVICES = [
  {
    id: 'TAX_WITH_RETURN',
    Icon: FileCheck2,
    en: 'Tax with Return',
    bn: 'রিটার্নসহ কর পরিশোধ',
    detailEn: 'Pay regular income tax with your return for yourself, family members or clients.',
    detailBn: 'নিজের, পরিবারের সদস্য বা ক্লায়েন্টদের জন্য রিটার্নসহ আয়কর পরিশোধ করুন।',
    route: '/all-taxes?mode=tax_with_return',
  },
  {
    id: 'OTHER_TAX',
    Icon: ReceiptText,
    en: 'Other Tax',
    bn: 'অন্যান্য কর',
    detailEn: 'Pay advance tax, withholding tax, demand tax, surcharge and other applicable NBR tax heads.',
    detailBn: 'অগ্রিম কর, উৎসে কর, দাবিকৃত কর, সারচার্জ ও অন্যান্য প্রযোজ্য এনবিআর কর খাত পরিশোধ করুন।',
    separateEn: 'Other Tax Payment uses its applicable payment heads. Travel Tax follows a separate journey from the Home banner.',
    separateBn: 'অন্যান্য কর পরিশোধে প্রযোজ্য খাত বেছে নিতে পারবেন। ভ্রমণ করের ধাপ আলাদা, যা হোম ব্যানার থেকে খোলা যায়।',
    route: '/all-taxes?mode=other_tax',
  },
] as const;

export const PaymentServicesView: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const tr = (en: string, bn: string) => (isBn ? bn : en);

  return (
    <AppPageContainer innerClassName="max-w-6xl space-y-5 pb-12" data-testid="payment-services-view">
      <AppPageHeader
        title={tr('Choose a tax payment service', 'কর পরিশোধের সেবা নির্বাচন করুন')}
        subtitle={tr(
          'Choose who you are paying for, select Tax with Return or Other Tax, then follow the taxpayer details, purpose and amount steps.',
          'প্রথমে কার কর পরিশোধ করছেন এবং রিটার্নসহ কর বা অন্যান্য কর বেছে নিন। এরপর করদাতার তথ্য, খাত ও পরিমাণের ধাপ অনুসরণ করুন।',
        )}
        actions={
          <AppButton
            actionType="primary"
            geometry="action"
            endIcon={<ArrowRight size={18} aria-hidden="true" />}
            onClick={() => navigate('/all-taxes')}
            data-testid="payment-services-select-btn"
          >
            {tr('Select a service', 'সেবা নির্বাচন করুন')}
          </AppButton>
        }
      />

      <section
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
        aria-label={tr('Two tax payment services', 'দুটি কর পরিশোধ সেবা')}
      >
        {PAYMENT_SERVICES.map(({ id, Icon, en, bn, detailEn, detailBn, route, ...rest }, index) => (
          <article
            key={id}
            data-payment-service={id}
            className="rounded-2xl border border-citizen-border bg-citizen-surface p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-sm hover:border-citizen-primary/40 transition-colors cursor-pointer"
            onClick={() => navigate(route)}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-citizen-primary/10 text-citizen-primary">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span className="font-mono text-sm font-semibold text-citizen-muted">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>
              <h2 className="text-lg font-semibold text-citizen-text">{tr(en, bn)}</h2>
              <p className="text-sm text-citizen-muted leading-relaxed">{tr(detailEn, detailBn)}</p>
              {'separateEn' in rest && (
                <p className="text-sm text-citizen-muted/90 leading-relaxed pt-1 border-t border-citizen-border">
                  {tr(rest.separateEn, rest.separateBn)}
                </p>
              )}
            </div>
            <div className="pt-1">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-citizen-primary">
                {tr('Continue', 'চালিয়ে যান')}
                <ArrowRight size={15} aria-hidden="true" />
              </span>
            </div>
          </article>
        ))}
      </section>
    </AppPageContainer>
  );
};
