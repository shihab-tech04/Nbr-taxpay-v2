import React, { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { BookOpen, Send, X } from 'lucide-react';
import { AppButton, AppIconButton } from '../../../../design-system/buttons';
import { AppTextField } from '../../../../design-system/forms';
import { matchHelpAnswerFromGuides, useHelpChatBehavior } from '../../hooks/useHelpChatBehavior';
import { HOME_COLORS } from '../../model/home.colors';
import type { HomeCopy, HomeLang } from '../../model/home.types';

interface HelpMessage { id: number; from: 'user' | 'assistant'; value: string }

export function HelpChatDialog({
  open,
  onClose,
  c,
  language = 'en',
  onNavigate,
  triggerRef,
}: {
  open: boolean;
  onClose: () => void;
  c: HomeCopy;
  language?: HomeLang;
  onNavigate: (path: string) => void;
  triggerRef?: RefObject<HTMLElement | null>;
}) {
  const bn = language === 'bn';
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<HelpMessage[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const lastRef = useRef<HTMLDivElement | null>(null);
  const msgSeqRef = useRef(0);

  const { mobile, guideEntries, guideLoadError, retryGuides, panelRef, isTopmost, suppressFocusRestore } = useHelpChatBehavior({ open, onClose, triggerRef });
  const selectedGuide = guideEntries.find((entry) => entry.id === selectedTopic);

  useEffect(() => {
    lastRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length, selectedTopic, open]);

  if (!open) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    const answer = matchHelpAnswerFromGuides(trimmed, guideEntries, { mobile, bn });
    const userId = ++msgSeqRef.current;
    const replyId = ++msgSeqRef.current;
    setMessages((prev) => [...prev, { id: userId, from: 'user', value: trimmed }, { id: replyId, from: 'assistant', value: answer }]);
    setInput('');
  };

  return (
    <aside
      data-testid="public-help-widget"
      className="public-help-widget home2-v2-type"
      aria-label={bn ? 'সহজকর সহায়তা' : 'Sohojkor help'}
    >
      <div className="public-help-backdrop" aria-hidden="true" onClick={onClose} />
      <section
        ref={panelRef} tabIndex={-1} id="public-help-panel" className="public-help-panel"
        role="dialog" aria-modal={mobile} aria-labelledby="public-help-title"
        data-modal-topmost={isTopmost ? 'true' : 'false'}
      >
        <header>
          <div>
            <h2 id="public-help-title">{c.dialogs.helpTitle}</h2>
            <p>{c.dialogs.helpSubtitle}</p>
          </div>
          <AppIconButton
            palette="home"
            onClick={onClose}
            aria-label={bn ? 'চ্যাট বন্ধ করুন' : 'Close chat'}
            sx={{
              width: mobile ? 44 : 36,
              height: mobile ? 44 : 36,
              borderRadius: mobile ? '10px' : '0.45rem',
              border: mobile ? `1px solid ${HOME_COLORS.border}` : 'none',
              bgcolor: mobile ? '#ffffff' : 'transparent',
              color: HOME_COLORS.textPrimary,
            }}
          >
            <X size={18} aria-hidden="true" />
          </AppIconButton>
        </header>

        <div className="public-help-messages" role="log" aria-live="polite">
          <p className="public-help-opening">
            {bn ? 'কী জানতে চান? নিচের কোনো বিষয় বেছে নিন।' : 'How can we help? Choose a topic or type a question.'}
          </p>
          {messages.map((m) => (
            <p className={`public-help-message public-help-message--${m.from}`} key={m.id}>
              {m.value}
            </p>
          ))}
          {selectedGuide && (
            <p className="public-help-message public-help-message--assistant" data-testid="guide-topic-answer">
              {selectedGuide.faqs[0]?.a[bn ? 1 : 0] || selectedGuide.description[bn ? 1 : 0]}
            </p>
          )}
          <div ref={lastRef} />
        </div>

        <div className="public-help-topics">
          {guideEntries.length === 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <p role="status" className="text-sm text-citizen-muted">
                {guideLoadError
                  ? bn ? 'বিষয়গুলো লোড করা যায়নি। ব্যবহার নির্দেশিকা খুলুন।' : 'Topics unavailable. Open the user guide.'
                  : bn ? 'সহায়তার বিষয় লোড হচ্ছে…' : 'Loading help topics…'}
              </p>
              {guideLoadError && (
                <AppButton
                  actionType="secondary"
                  palette="home"
                  surface="outlined"
                  geometry="compact"
                  size="small"
                  data-testid="public-help-retry"
                  onClick={retryGuides}
                  sx={{ minHeight: 44, px: 1.5, py: 0.75, fontSize: '0.875rem', fontWeight: 400 }}
                >
                  {bn ? 'আবার চেষ্টা করুন' : 'Retry'}
                </AppButton>
              )}
            </div>
          )}
          {guideEntries.slice(0, 3).map((g) => (
            <AppButton
              key={g.id}
              actionType="secondary"
              palette="home"
              surface={selectedTopic === g.id ? 'soft' : 'outlined'}
              geometry="pill"
              size="small"
              onClick={() => { setSelectedTopic(g.id); setInput(''); }}
              sx={{ minHeight: 44, px: '12px', py: '6px', fontSize: '0.875rem', fontWeight: 400, borderColor: HOME_COLORS.border, color: HOME_COLORS.accentText, lineHeight: 1.35 }}
            >
              {bn ? g.bn : g.en}
            </AppButton>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="public-help-form" noValidate>
          <label className="sr-only" htmlFor="taxpay-help-message">
            {bn ? 'আপনার প্রশ্ন' : 'Your question'}
          </label>
          <AppTextField
            id="taxpay-help-message"
            publicCapability="public_help_question"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={bn ? 'প্রশ্ন লিখুন' : 'Ask a question'}
            slotProps={{ htmlInput: { maxLength: 250, 'aria-label': bn ? 'প্রশ্ন লিখুন' : 'Ask a question' } }}
            sx={{
              flex: 1,
              '& .MuiOutlinedInput-root': { borderRadius: 0, backgroundColor: 'transparent', '& .MuiOutlinedInput-notchedOutline': { border: 'none' } },
              '& .MuiOutlinedInput-input': { padding: '11px', fontSize: '14px', color: HOME_COLORS.textPrimary },
            }}
          />
          <AppIconButton
            type="submit"
            palette="home"
            surface="tinted"
            publicCapability="public_help_question"
            disabled={!input.trim() || (guideEntries.length === 0 && !guideLoadError)}
            aria-label={bn ? 'পাঠান' : 'Send'}
            sx={{ width: 44, borderRadius: 0, color: HOME_COLORS.primaryHeroButton, '&.Mui-disabled': { opacity: 0.35, color: HOME_COLORS.primaryHeroButton } }}
          >
            <Send size={17} aria-hidden="true" />
          </AppIconButton>
        </form>

        <AppButton
          actionType="secondary"
          palette="home"
          surface="ghost"
          size="small"
          className="public-help-more"
          startIcon={<BookOpen size={15} aria-hidden="true" />}
          onClick={() => {
            suppressFocusRestore();
            onClose();
            onNavigate(selectedTopic ? `/support?contract=user_guide&category=${encodeURIComponent(selectedTopic)}` : '/support?contract=user_guide');
          }}
          sx={{ justifyContent: 'flex-start', minHeight: 44, mx: 2, mb: 0.5, px: 1, py: 0.5, fontSize: '14px', fontWeight: 400, color: HOME_COLORS.accentText }}
        >
          {bn ? 'ব্যবহার নির্দেশিকা' : 'Open user guide'}
        </AppButton>
        <p className="public-help-limit">
          {bn ? 'স্বয়ংক্রিয় আইন বা কর হিসাব নয়।' : 'Not tax advice or a calculation service.'}
        </p>
      </section>
    </aside>
  );
}
