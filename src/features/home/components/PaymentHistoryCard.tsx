import React from 'react';
import { FileText, History } from 'lucide-react';
import { AppCardButton } from '../../../design-system/buttons';
import type { HomeAction, HomeCopy } from '../model/home.types';
import { HOME_COLORS } from '../model/home.colors';
import { LineArt } from './LineArt';

const surface = 'rounded-[22px] ring-1 ring-black/[0.04]';
const desktopHover =
  'transition duration-200 ease-in-out hover:-translate-y-0.5 hover:ring-black/[0.08] hover:shadow-[0_14px_30px_-18px_rgba(15,29,52,0.28)]';

const ROW_ICONS = [History, FileText] as const;

function HistoryRecordInfo({
  history,
  compact = false,
}: {
  history: HomeCopy['features']['history'];
  compact?: boolean;
}) {
  return (
    <div data-testid="home2-history-record-info" className={`relative w-full min-w-0 ${compact ? 'mt-4' : 'mt-5'}`}>
      <div className="divide-y divide-[#d8cfc0]">
        {history.items.map((record, index) => {
          const Icon = ROW_ICONS[index] ?? FileText;
          return (
            <div
              key={record.title}
              data-testid="home2-history-record-row"
              className={`flex min-w-0 items-center gap-3 ${index === 0 ? 'pb-3.5' : 'pt-3.5'}`}
            >
              <span
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/95 text-[#162d53] shadow-[0_2px_8px_-4px_rgba(15,29,52,0.14)] ring-1 ring-black/[0.04]"
                aria-hidden="true"
              >
                <Icon className="size-[18px] stroke-[1.8]" />
              </span>
              <span className="min-w-0 flex-1 break-words">
                <span className="block text-[14px] leading-snug font-bold text-[#0f1d34]">{record.title}</span>
                <span className="mt-0.5 block text-[14px] leading-snug text-[#4e473e]">{record.body}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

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
  const isMobile = variant === 'mobile';

  return (
    <AppCardButton
      data-testid="home2-payment-history-card"
      data-benefit="history"
      onClick={() => onAction('history')}
      className={`home2-press group relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#ece5d8] p-5 text-left ${
        isMobile ? 'transition duration-200 ease-in-out' : desktopHover
      } ${surface}`}
      sx={{
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'stretch',
        width: '100%',
        height: '100%',
        borderRadius: '22px',
        bgcolor: HOME_COLORS.bentoHistory,
        p: 2.5,
      }}
    >
      <div className="flex w-full items-start justify-between gap-2.5">
        <div className="min-w-0">
          <h3 className="text-[18px] leading-snug font-bold tracking-[-0.015em] text-[#0f1d34]">
            {f.title}
          </h3>
          <p className="mt-1 text-[14px] leading-snug text-[#534c42]">{f.body}</p>
        </div>
        <LineArt name="receipts" accent="#dcd2c1" className="size-11 shrink-0 text-[#162d53]" />
      </div>
      <HistoryRecordInfo history={f} compact={isMobile} />
    </AppCardButton>
  );
}
