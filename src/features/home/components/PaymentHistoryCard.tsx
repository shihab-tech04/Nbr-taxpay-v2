import React from 'react';
import { CalendarDays, FileCheck2, Layers } from 'lucide-react';
import { AppCardButton } from '../../../design-system/buttons';
import type { HomeAction, HomeCopy } from '../model/home.types';
import { HOME_COLORS } from '../model/home.colors';
import { LineArt } from './LineArt';

const surface = 'rounded-[20px] ring-1 ring-black/[0.05]';
const desktopHover =
  'transition duration-200 hover:ring-black/10 hover:shadow-[0_12px_28px_-18px_rgba(15,29,52,0.35)]';

const ROW_ICONS = [CalendarDays, Layers, FileCheck2] as const;

export function PaymentHistoryCard({
  c,
  variant,
  onAction,
}: {
  c: HomeCopy;
  variant: 'desktop' | 'mobile';
  onAction: (action: HomeAction) => void;
}) {
  const f = c.features.history;

  if (variant === 'mobile') {
    return (
      <AppCardButton
        data-testid="home2-payment-history-card"
        onClick={() => onAction('history')}
        className={`home2-press relative flex h-full w-full flex-col overflow-hidden bg-[#e3ddd4] p-4 text-left ${surface}`}
        sx={{
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          borderRadius: '20px',
          bgcolor: HOME_COLORS.bentoHistory,
          p: 2,
        }}
      >
        <LineArt
          name="receipts"
          accent="#cfc6b9"
          className="absolute top-4 right-4 size-12 text-[#162d53]"
        />
        <div className="relative pr-14">
          <h3 className="text-[18px] leading-tight font-bold tracking-[-0.015em]">
            {f.title}
          </h3>
          <p className="mt-1 text-[14px] leading-snug text-[#3e4b62]">{f.body}</p>
        </div>
        <div className="mt-auto w-full space-y-1.5 pt-3">
          <div data-testid="home2-history-list-header" className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5d697e]">
            {f.listHeader}
          </div>
          {f.items.map((item, idx) => {
            const Icon = ROW_ICONS[idx] ?? FileCheck2;
            return (
              <div
                key={item.title}
                aria-hidden="true"
                className="flex items-start gap-2 rounded-lg bg-white/75 px-2.5 py-1.5"
              >
                <Icon className="mt-0.5 size-3.5 shrink-0 text-[#5d697e]" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11.5px] font-semibold leading-tight text-[#0f1d34]">{item.title}</div>
                  <div className="text-[10.5px] leading-tight text-[#5d697e]">{item.body}</div>
                </div>
              </div>
            );
          })}
        </div>
      </AppCardButton>
    );
  }

  return (
    <AppCardButton
      data-testid="home2-payment-history-card"
      onClick={() => onAction('history')}
      className={`home2-press group relative flex h-full w-full flex-col overflow-hidden bg-[#e3ddd4] p-5 text-left ${surface} ${desktopHover}`}
      sx={{
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        borderRadius: '20px',
        bgcolor: HOME_COLORS.bentoHistory,
        p: 2.5,
      }}
    >
      <LineArt
        name="receipts"
        accent="#cfc6b9"
        className="absolute top-4 right-4 size-14 text-[#162d53]"
      />
      <div className="relative pr-16">
        <h3 className="text-[18px] leading-tight font-bold tracking-[-0.015em]">{f.title}</h3>
        <p className="mt-1 text-[13px] leading-snug text-[#3e4b62]">{f.body}</p>
      </div>
      <div className="relative mt-auto w-full space-y-1.5 pt-3">
        <div data-testid="home2-history-list-header" className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#5d697e]">
          {f.listHeader}
        </div>
        {f.items.map((item, idx) => {
          const Icon = ROW_ICONS[idx] ?? FileCheck2;
          return (
            <div
              key={item.title}
              aria-hidden="true"
              className="flex items-start gap-2.5 rounded-lg bg-white/75 px-3 py-2"
            >
              <Icon className="mt-0.5 size-4 shrink-0 text-[#5d697e]" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-semibold leading-tight text-[#0f1d34]">{item.title}</div>
                <div className="text-[11.5px] leading-snug text-[#5d697e]">{item.body}</div>
              </div>
            </div>
          );
        })}
      </div>
    </AppCardButton>
  );
}
