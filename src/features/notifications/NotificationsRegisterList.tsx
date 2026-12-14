import React, { useMemo } from 'react';
import type { AppNotification } from '../../types/tax';
import { NotificationItemCard } from './NotificationItemCard';

interface NotificationsRegisterListProps {
  items: AppNotification[];
  isBn: boolean;
  onMarkRead: (id: string) => void;
  onToggleRead: (id: string) => void;
  onOpenTarget: (item: AppNotification) => void;
}

function classifyRegister(item: AppNotification): 'authorization' | 'correction' | 'payment' {
  const kind = String(item.kind || '').toLowerCase();
  if (kind.includes('auth') || kind.includes('consent') || kind.includes('permission')) return 'authorization';
  if (kind.includes('correction') || kind.includes('review') || kind.includes('dispute') || kind.includes('unsolicited')) return 'correction';
  return 'payment';
}

export const NotificationsRegisterList: React.FC<NotificationsRegisterListProps> = ({
  items,
  isBn,
  onMarkRead,
  onToggleRead,
  onOpenTarget,
}) => {
  const groups = useMemo(() => {
    const authorization: AppNotification[] = [];
    const payment: AppNotification[] = [];
    const correction: AppNotification[] = [];
    for (const item of items) {
      const bucket = classifyRegister(item);
      if (bucket === 'authorization') authorization.push(item);
      else if (bucket === 'correction') correction.push(item);
      else payment.push(item);
    }
    return [
      {
        key: 'authorization',
        title: isBn ? 'অনুমোদনের হালনাগাদ' : 'Authorization updates',
        desc: isBn ? 'অনুমতির আবেদন এবং সেগুলোর বর্তমান নথিভুক্ত অবস্থা।' : 'Permission requests and their current recorded status.',
        empty: isBn ? 'এখনো কোনো অনুমোদনের হালনাগাদ নেই।' : 'No authorization updates yet.',
        items: authorization,
      },
      {
        key: 'payment',
        title: isBn ? 'পেমেন্ট হালনাগাদ' : 'Payment updates',
        desc: isBn ? 'আপনার অ্যাকাউন্টের সংরক্ষিত পেমেন্ট হালনাগাদ ও অবস্থার বিজ্ঞপ্তি।' : 'Review recorded payment updates and status notices for your account.',
        empty: isBn ? 'এখনো কোনো পেমেন্ট হালনাগাদ নেই।' : 'No payment updates yet.',
        items: payment,
      },
      {
        key: 'correction',
        title: isBn ? 'সংশোধনের বিজ্ঞপ্তি' : 'Correction notifications',
        desc: isBn ? 'চালান সংশোধন ও অযাচিত পেমেন্ট প্রতিবেদনের হালনাগাদ।' : 'Updates on challan correction requests and payment reports.',
        empty: isBn ? 'এখনো সংশোধনের বিজ্ঞপ্তি নেই।' : 'No correction notifications yet.',
        items: correction,
      },
    ];
  }, [isBn, items]);

  return (
    <div className="space-y-5" data-testid="notifications-list">
      {groups.map((group) => (
        <section
          key={group.key}
          aria-label={group.title}
          data-testid={`notifications-register-${group.key}`}
          className="rounded-xl border border-citizen-border bg-citizen-surface p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-citizen-border pb-2.5">
            <div>
              <h2 className="text-base font-semibold text-citizen-text">{group.title}</h2>
              <p className="text-sm text-citizen-muted">{group.desc}</p>
            </div>
            <span className="text-sm font-medium text-citizen-muted tabular-nums">{group.items.length}</span>
          </div>
          {group.items.length === 0 ? (
            <p className="text-sm text-citizen-muted py-1">{group.empty}</p>
          ) : (
            <div className="space-y-2.5">
              {group.items.map((item) => (
                <NotificationItemCard key={item.id} item={item} onMarkRead={onMarkRead} onToggleRead={onToggleRead} onOpenTarget={onOpenTarget} />
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
};
