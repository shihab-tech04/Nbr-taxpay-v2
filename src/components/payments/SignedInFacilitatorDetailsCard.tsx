import React from 'react';
import { useTranslation } from 'react-i18next';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import { resolveRestoredPaymentContactEmail } from './facilitatorDetailsUtils';

export interface SignedInFacilitatorDetailsCardProps {
  name: string;
  tin: string;
  mobile: string;
  email: string;
  restoredPaymentEmail?: string;
  facilitator?: boolean;
  headerRight?: React.ReactNode;
  headingId?: string;
  testId?: string;
}

export const SignedInFacilitatorDetailsCard: React.FC<SignedInFacilitatorDetailsCardProps> = ({
  name,
  tin,
  mobile,
  email,
  restoredPaymentEmail,
  facilitator = true,
  headerRight,
  headingId = 'payment-final-payer-title',
  testId,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const notProvided = isBn ? 'পাওয়া যায়নি' : 'Not provided';
  const cleanName = name.trim();
  const maskedTin = tin.trim() ? maskTinForDisplay(tin) : '';
  const cleanMobile = mobile.trim();
  const cleanEmail = email.trim();
  const extraPaymentEmail = resolveRestoredPaymentContactEmail(restoredPaymentEmail, cleanEmail);

  const entries: ReadonlyArray<readonly [string, string]> = [
    [isBn ? 'সহায়তাকারীর নাম' : 'Facilitator Name', cleanName || notProvided],
    [isBn ? 'সহায়তাকারীর টিআইএন' : 'Facilitator TIN', maskedTin || notProvided],
    [isBn ? 'মোবাইল নম্বর' : 'Mobile Number', cleanMobile || notProvided],
    [isBn ? 'ইমেইল ঠিকানা' : 'Email Address', cleanEmail || notProvided],
  ];

  return (
    <section
      aria-labelledby={headingId}
      data-testid={testId}
      className="rounded-xl border border-[#dbe3ef] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
    >
      <div className="min-h-[48px] px-4 py-2.5 bg-[#fafbfc] dark:bg-slate-800/70 border-b border-[#e2e7ec] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <h3 id={headingId} className="text-sm font-bold text-[#17243c] dark:text-slate-100 m-0">
          {facilitator
            ? (isBn ? 'সহায়তাকারীর তথ্য' : 'Facilitator Details')
            : (isBn ? 'পরিশোধকারীর তথ্য' : 'Payer Details')}
        </h3>
        {headerRight}
      </div>
      <dl
        data-testid="signed-in-facilitator-details"
        className="grid grid-cols-1 gap-x-5 gap-y-3 p-4 sm:grid-cols-2 m-0"
      >
        {entries.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="mt-1 break-words text-sm font-semibold text-slate-900 dark:text-slate-100 m-0">
              {value}
            </dd>
          </div>
        ))}
        {extraPaymentEmail && (
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {isBn ? 'পেমেন্টের যোগাযোগের ইমেইল' : 'Payment contact email'}
            </dt>
            <dd
              data-testid="restored-payment-contact-email"
              className="mt-1 break-words text-sm font-semibold text-slate-900 dark:text-slate-100 m-0"
            >
              {extraPaymentEmail}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
};
