import React from 'react';
import { CreditCard, FileCheck2, FileText } from 'lucide-react';
import { AppCardButton } from '../../../design-system/buttons';
import type { HomeAction, HomeCopy } from '../model/home.types';
import { HOME_COLORS } from '../model/home.colors';
import { LineArt } from './LineArt';

const surface = 'rounded-[22px] ring-1 ring-black/[0.04]';
const desktopHover =
  'transition duration-200 ease-in-out hover:-translate-y-0.5 hover:ring-black/[0.08] hover:shadow-[0_14px_30px_-18px_rgba(15,29,52,0.28)]';

const STEP_ICONS = [FileText, CreditCard, FileCheck2] as const;

function PaymentStepsTrack({
  all,
  compact = false,
}: {
  all: HomeCopy['features']['all'];
  compact?: boolean;
}) {
  return (
    <ol className={`relative grid grid-cols-3 ${compact ? 'mt-5 gap-2' : 'mt-8 gap-3 pb-1'}`}>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-[16.666%] left-[16.666%] border-t-2 border-dotted border-[#6f86ad]/75 ${
          compact ? 'top-[24px]' : 'top-[27px]'
        }`}
      />
      {all.steps.map((step, i) => {
        const Icon = STEP_ICONS[i] ?? FileText;
        const num = all.stepNumbers[i] ?? `0${i + 1}`;
        return (
          <li key={step} className="relative z-10 flex min-w-0 flex-col items-center text-center">
            <span
              aria-hidden="true"
              className={`grid shrink-0 place-items-center rounded-[14px] bg-white text-[#162d53] shadow-[0_6px_16px_-10px_rgba(15,29,52,0.22)] ring-1 ring-black/[0.04] transition-transform duration-200 ease-in-out group-hover:-translate-y-0.5 ${
                compact ? 'size-12' : 'size-[54px]'
              }`}
            >
              <Icon className="size-5 stroke-[1.75]" />
            </span>
            <span className="mt-2.5 block text-[14px] leading-tight font-medium tracking-[0.04em] uppercase text-[#435675]">
              {all.stepPrefix} {num}
            </span>
            <span className="mt-0.5 block text-[14px] leading-snug font-bold text-[#0f1d34] sm:text-[15px]">
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function AllTaxPaymentsCard({
  c,
  variant,
  onAction,
}: {
  c: HomeCopy;
  variant: 'desktop' | 'mobile';
  onAction: (action: HomeAction) => void;
}) {
  const f = c.features.all;

  if (variant === 'mobile') {
    return (
      <AppCardButton
        data-testid="home2-all-tax"
        data-benefit="payments"
        onClick={() => onAction('pay')}
        className={`home2-press group relative block w-full overflow-hidden bg-[#d3e0f4] p-5 text-left transition duration-200 ease-in-out ${surface}`}
        sx={{
          display: 'block',
          width: '100%',
          borderRadius: '22px',
          bgcolor: HOME_COLORS.bentoAllTax,
          p: 2.5,
          textAlign: 'left',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div data-testid="home2-all-payments-copy" className="min-w-0">
            <h3 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-[#0f1d34]">
              {f.title}
            </h3>
            <p className="mt-1 text-[14px] leading-snug text-[#3d4f6b]">{f.body}</p>
          </div>
          <LineArt name="paymentCard" accent="#b5cae8" className="size-14 shrink-0 text-[#162d53]" />
        </div>
        <PaymentStepsTrack all={f} compact />
      </AppCardButton>
    );
  }

  return (
    <AppCardButton
      data-testid="home2-all-tax"
      data-benefit="payments"
      onClick={() => onAction('pay')}
      className={`home2-press group relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#d3e0f4] p-6 text-left ${surface} ${desktopHover}`}
      sx={{
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'stretch',
        width: '100%',
        height: '100%',
        borderRadius: '22px',
        bgcolor: HOME_COLORS.bentoAllTax,
        p: 3,
      }}
    >
      <div className="flex w-full items-start justify-between gap-4">
        <div data-testid="home2-all-payments-copy" className="min-w-0">
          <h3 className="text-[26px] leading-tight font-bold tracking-[-0.02em] text-[#0f1d34]">
            {f.title}
          </h3>
          <p className="mt-1.5 text-[14px] leading-snug text-[#3d4f6b]">{f.body}</p>
        </div>
        <LineArt name="paymentCard" accent="#b5cae8" className="size-[60px] shrink-0 text-[#162d53]" />
      </div>
      <PaymentStepsTrack all={f} />
    </AppCardButton>
  );
}
