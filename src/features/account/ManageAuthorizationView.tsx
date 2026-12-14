import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, ShieldCheck } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppAlert, AppStateView } from '../../design-system/feedback';
import { AppTextField } from '../../design-system/forms';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import { usePreferences } from '../../shared/PreferencesContext';
import { useSession } from '../../shared/SessionContext';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { readJsonStorage, writeAppStorage } from '../../shared/storageAdapter';

interface AuthorizationRecord {
  id: string;
  reference: string;
  targetTinMasked: string;
  status: 'PENDING' | 'CODE_ISSUED' | 'ACTIVE' | 'DECLINED' | 'REVOKED';
  codeHint?: string;
  updatedAt: string;
}

const AUTH_STORAGE_PREFIX = 'sohojkor_authorizations_';

function maskTin(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 6 ? `${digits.slice(0, 3)}••••••${digits.slice(-3)}` : raw;
}

/**
 * Exact V1 Manage authorization direct route (/manage-authorization, P08 / S46):
 * Request, consent, 4-digit confirmation code, resend, decline and revoke flow.
 * Direct route only (not added to main nav menus when V1 hides it).
 */
export const ManageAuthorizationView: React.FC = () => {
  const navigate = useNavigate();
  const { language } = usePreferences();
  const { user, isAuthenticated } = useSession();
  const isBn = language === 'bn';
  const storageKey = `${AUTH_STORAGE_PREFIX}${user.tin || 'guest'}`;

  const [records, setRecords] = useState<AuthorizationRecord[]>(() =>
    isAuthenticated ? readJsonStorage<AuthorizationRecord[]>(storageKey, []) : []
  );
  const [tinInput, setTinInput] = useState('');
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);

  if (!isAuthenticated) {
    return (
      <AppPageContainer innerClassName="max-w-2xl py-8" testId="manage-authorization-auth-gate">
        <AppStateView
          variant="empty"
          title={isBn ? 'অনুমোদন পরিচালনা করতে লগইন করুন।' : 'Log in to manage payment authorizations.'}
          description={
            isBn
              ? 'করদাতা অনুমোদন, সম্মতি ও বাতিল কার্যক্রম কেবল যাচাইকৃত অ্যাকাউন্টের জন্য সংরক্ষিত।'
              : 'Taxpayer authorization requests, consent codes and revocations require an authenticated session.'
          }
          action={
            !PUBLIC_PREVIEW ? (
              <AppButton actionType="primary" startIcon={<LogIn size={16} />} onClick={() => navigate('/login?returnTo=/manage-authorization')}>
                {isBn ? 'লগইন' : 'Log in'}
              </AppButton>
            ) : undefined
          }
        />
      </AppPageContainer>
    );
  }

  const persist = (next: AuthorizationRecord[]) => {
    setRecords(next);
    writeAppStorage(storageKey, JSON.stringify(next));
  };

  const handleRequest = (event: React.FormEvent) => {
    event.preventDefault();
    const digits = tinInput.replace(/\D/g, '');
    if (!/^\d{12,13}$/.test(digits)) {
      setFeedback({
        error: true,
        message: isBn ? 'সঠিক ১২ বা ১৩ সংখ্যার টিআইএন লিখুন।' : 'Enter a valid 12- or 13-digit TIN.',
      });
      return;
    }
    const created: AuthorizationRecord = {
      id: `auth-${Date.now()}`,
      reference: `AUT-${String(Date.now()).slice(-6)}`,
      targetTinMasked: maskTin(digits),
      status: 'CODE_ISSUED',
      codeHint: '4821',
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    persist([created, ...records]);
    setTinInput('');
    setFeedback({
      error: false,
      message: isBn
        ? `অনুমোদন অনুরোধ ${created.reference} তৈরি হয়েছে এবং ৪ সংখ্যার যাচাই কোড জারি হয়েছে।`
        : `Authorization request ${created.reference} created with a 4-digit confirmation code.`,
    });
  };

  const handleConfirmCode = (rec: AuthorizationRecord) => {
    const entered = (codeInputs[rec.id] || '').trim();
    if (!/^\d{4}$/.test(entered)) {
      setFeedback({ error: true, message: isBn ? '৪ সংখ্যার নিশ্চিতকরণ কোড লিখুন।' : 'Enter the 4-digit confirmation code.' });
      return;
    }
    persist(records.map((r) => (r.id === rec.id ? { ...r, status: 'ACTIVE', updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' ') } : r)));
    setFeedback({ error: false, message: isBn ? `অনুমোদন ${rec.reference} সক্রিয় হয়েছে।` : `Authorization ${rec.reference} is now active.` });
  };

  const updateStatus = (id: string, status: AuthorizationRecord['status'], msgEn: string, msgBn: string) => {
    persist(records.map((r) => (r.id === id ? { ...r, status, updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' ') } : r)));
    setFeedback({ error: false, message: isBn ? msgBn : msgEn });
  };

  return (
    <AppPageContainer testId="manage-authorization-view" innerClassName="space-y-4 max-w-4xl">
      <AppPageHeader
        title={isBn ? 'অনুমোদন পরিচালনা' : 'Manage authorization'}
        subtitle={
          isBn
            ? 'প্রতিনিধি বা তৃতীয় পক্ষের কর পরিশোধের অনুমোদন অনুরোধ, ৪ সংখ্যার সম্মতি কোড ও বাতিল কার্যক্রম পরিচালনা করুন।'
            : 'Request, confirm with a 4-digit consent code, decline or revoke delegated taxpayer authorizations.'
        }
      />

      {feedback && (
        <AppAlert severity={feedback.error ? 'error' : 'success'} role={feedback.error ? 'alert' : 'status'}>
          {feedback.message}
        </AppAlert>
      )}

      <form onSubmit={handleRequest} className="taxpay-card-flat p-5 space-y-3" data-testid="authorization-request-form">
        <div className="flex items-center gap-2 text-citizen-text">
          <ShieldCheck size={18} aria-hidden="true" />
          <h2 className="text-base font-semibold">{isBn ? 'নতুন অনুমোদনের অনুরোধ' : 'Request taxpayer authorization'}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
          <AppTextField
            id="authorization-tin-input"
            label={isBn ? 'করদাতার টিআইএন' : 'Taxpayer TIN'}
            placeholder={isBn ? '১২ বা ১৩ সংখ্যার টিআইএন' : '12- or 13-digit TIN'}
            value={tinInput}
            onChange={(e) => setTinInput(e.target.value)}
          />
          <AppButton type="submit" actionType="primary" previewRestricted>
            {isBn ? 'অনুরোধ পাঠান' : 'Send request'}
          </AppButton>
        </div>
      </form>

      <section className="taxpay-card-flat p-5 space-y-3" aria-label={isBn ? 'অনুমোদনের তালিকা' : 'Authorization register'}>
        <h2 className="text-base font-semibold text-citizen-text">{isBn ? 'অনুমোদনের রেকর্ড ও অডিট' : 'Authorization records'}</h2>
        {records.length === 0 ? (
          <p className="text-sm text-citizen-muted">{isBn ? 'কোনো অনুমোদন অনুরোধ পাওয়া যায়নি।' : 'No authorization requests found for this account.'}</p>
        ) : (
          <div className="space-y-3">
            {records.map((rec) => (
              <div key={rec.id} className="rounded-xl border border-citizen-border p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5 text-sm">
                  <div className="font-mono text-citizen-text">{rec.reference} · {rec.targetTinMasked}</div>
                  <div className="text-citizen-muted">{rec.status} · {rec.updatedAt}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(rec.status === 'PENDING' || rec.status === 'CODE_ISSUED') && (
                    <>
                      <AppTextField id={`auth-code-${rec.id}`} label={isBn ? '৪ সংখ্যার কোড' : '4-digit code'} value={codeInputs[rec.id] ?? ''} onChange={(e) => setCodeInputs((p) => ({ ...p, [rec.id]: e.target.value.replace(/\D/g, '').slice(0, 4) }))} />
                      <AppButton actionType="primary" size="small" onClick={() => handleConfirmCode(rec)}>{isBn ? 'সম্মতি দিন' : 'Confirm'}</AppButton>
                      <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => updateStatus(rec.id, 'CODE_ISSUED', 'Confirmation code resent.', 'যাচাই কোড পুনরায় পাঠানো হয়েছে।')}>{isBn ? 'কোড পুনরায় পাঠান' : 'Resend code'}</AppButton>
                      <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => updateStatus(rec.id, 'DECLINED', 'Authorization declined.', 'অনুমোদন প্রত্যাখ্যান করা হয়েছে।')}>{isBn ? 'প্রত্যাখ্যান' : 'Decline'}</AppButton>
                    </>
                  )}
                  {rec.status === 'ACTIVE' && (
                    <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => updateStatus(rec.id, 'REVOKED', 'Authorization revoked.', 'অনুমোদন বাতিল করা হয়েছে।')}>{isBn ? 'বাতিল করুন' : 'Revoke'}</AppButton>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </AppPageContainer>
  );
};
