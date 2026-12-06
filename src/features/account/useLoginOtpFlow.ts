import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../shared/AppContext';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import {
  lookupTinIdentity,
  resolveWalkInPaymentTarget,
  sanitizeReturnPath,
  verifyDemoCredentials,
  verifySimulationOtp,
  type OtpDeliveryChannel,
  type TinLookupResult,
} from './accountAdapter';
import {
  formatOtpErrorMessage,
  OTP_RESEND_COOLDOWN_SEC,
  releaseOtpSingleFlightLock,
  tryAcquireOtpSingleFlightLock,
} from './otpChallengeLogic';
import { useOtpTimerController } from './useOtpTimerController';

export interface UseLoginOtpFlowOptions {
  onAuthSuccess?: () => void;
}

export function useLoginOtpFlow(options?: UseLoginOtpFlowOptions) {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, completeOtpSignIn, signOutClean } = useApp();
  const onAuthSuccess = options?.onAuthSuccess;

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'tin' | 'otp'>('tin');
  const [channel, setChannel] = useState<OtpDeliveryChannel>('sms');
  const [lookupResult, setLookupResult] = useState<TinLookupResult | null>(null);
  const [showRecovery, setShowRecovery] = useState(false);
  const [tinError, setTinError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [verifiedStatus, setVerifiedStatus] = useState('');
  const [resendCount, setResendCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const returnTarget = sanitizeReturnPath(searchParams.get('returnTo'));
  const timers = useOtpTimerController();
  const { challengeRef, mountedRef, cooldownSec, setCooldownSec, cancelPendingTimers, scheduleAutoVerify, scheduleContinuation, rotateChallenge, invalidateChallenge } = timers;

  const resetActiveChallenge = useCallback(() => {
    invalidateChallenge();
    setIsSubmitting(false);
    setVerifiedStatus('');
  }, [invalidateChallenge]);

  const executeOtpVerification = useCallback(
    (codeToVerify: string, expectedChallengeId: number, creds?: { identifier: string; password: string }) => {
      if (!mountedRef.current) return;

      const attempt = tryAcquireOtpSingleFlightLock({
        state: challengeRef.current,
        expectedChallengeId,
        previewAllowed: isRestrictedOperationAllowed('sign_in'),
      });
      if (!attempt.acquired) return;

      cancelPendingTimers();
      challengeRef.current = attempt.nextState;
      setIsSubmitting(true);

      const check = verifySimulationOtp(codeToVerify);
      if (!check.valid) {
        challengeRef.current = releaseOtpSingleFlightLock(challengeRef.current);
        setOtpError(formatOtpErrorMessage(check.reason, t('invalidOtpError'), isBn));
        setVerifiedStatus('');
        setIsSubmitting(false);
        return;
      }

      const verified = verifyDemoCredentials((creds?.identifier ?? identifier).trim(), creds?.password ?? password);
      if (!verified) {
        challengeRef.current = releaseOtpSingleFlightLock(challengeRef.current);
        setOtpError(isBn ? 'অ্যাকাউন্ট সেশন মেয়াদোত্তীর্ণ বা অকার্যকর হয়েছে। আবার চেষ্টা করুন।' : 'Account session mismatch. Go back and re-enter credentials.');
        setVerifiedStatus('');
        setIsSubmitting(false);
        return;
      }

      setOtpError('');
      setVerifiedStatus(isBn ? 'ওটিপি যাচাই সফল হয়েছে। ড্যাশবোর্ডে যাচ্ছে...' : 'OTP verified — continuing cleanly...');
      const boundChallengeId = challengeRef.current.challengeId;

      scheduleContinuation(() => {
        if (!mountedRef.current || !isRestrictedOperationAllowed('sign_in') || challengeRef.current.invalidated || challengeRef.current.challengeId !== boundChallengeId) {
          challengeRef.current = releaseOtpSingleFlightLock(challengeRef.current);
          if (mountedRef.current) { setIsSubmitting(false); setVerifiedStatus(''); }
          return;
        }
        invalidateChallenge();
        setIsSubmitting(false);
        completeOtpSignIn(verified.profile);
        if (onAuthSuccess) onAuthSuccess();
        else navigate(returnTarget);
      });
    },
    [cancelPendingTimers, challengeRef, completeOtpSignIn, identifier, invalidateChallenge, isBn, mountedRef, navigate, onAuthSuccess, password, returnTarget, scheduleContinuation, t]
  );

  const handleIdentifierChange = (nextId: string) => {
    resetActiveChallenge();
    setIdentifier(nextId);
    if (tinError) setTinError('');
    setLookupResult(lookupTinIdentity(nextId));
  };

  const handlePasswordChange = (val: string) => {
    resetActiveChallenge();
    setPassword(val);
    if (tinError) setTinError('');
  };

  const handleChannelSelect = (nextChannel: OtpDeliveryChannel) => {
    resetActiveChallenge();
    setChannel(nextChannel);
  };

  const handleFillDemo = (userId: string) => {
    resetActiveChallenge();
    setOtp(''); setOtpError(''); setIdentifier(userId); setPassword(userId); setTinError(''); setStep('tin');
    setLookupResult(lookupTinIdentity(userId));
  };

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isRestrictedOperationAllowed('sign_in')) return;
    if (isAuthenticated) { setTinError(isBn ? 'আগে বর্তমান অ্যাকাউন্ট থেকে লগআউট করুন।' : 'Please select Logout first.'); return; }
    if (!lookupTinIdentity(identifier)) { setTinError(isBn ? 'অজানা টিআইএন বা ইউজার আইডি। অনুগ্রহ করে যাচাই করে আবার চেষ্টা করুন।' : 'Unknown TIN or User ID. Please check and try again.'); return; }
    const verified = verifyDemoCredentials(identifier, password);
    if (!verified) { setTinError(isBn ? 'ইউজার আইডি/টিআইএন বা পাসওয়ার্ড সঠিক নয়।' : 'Incorrect User ID/TIN or password.'); return; }
    rotateChallenge();
    setLookupResult(verified); setTinError(''); setOtp(''); setOtpError(''); setVerifiedStatus('');
    setIsSubmitting(false); setResendCount(0); setCooldownSec(0); setStep('otp');
  };

  const handleOtpChange = (rawValue: string) => {
    const nextOtp = rawValue.replace(/\D/g, '').slice(0, 6);
    cancelPendingTimers();
    if (challengeRef.current.inFlight) { rotateChallenge(); setIsSubmitting(false); }
    setOtp(nextOtp); setVerifiedStatus('');
    if (otpError) setOtpError('');
    if (step === 'otp' && nextOtp.length === 6 && isRestrictedOperationAllowed('sign_in')) {
      const boundChallengeId = challengeRef.current.challengeId;
      const snapshotCreds = { identifier, password };
      scheduleAutoVerify(() => executeOtpVerification(nextOtp, boundChallengeId, snapshotCreds));
    }
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isRestrictedOperationAllowed('sign_in')) return;
    executeOtpVerification(otp, challengeRef.current.challengeId);
  };

  const handleResendOtp = () => {
    if (!isRestrictedOperationAllowed('sign_in') || cooldownSec > 0) return;
    rotateChallenge();
    setIsSubmitting(false); setVerifiedStatus(''); setOtp(''); setOtpError('');
    setResendCount((p) => p + 1);
    setCooldownSec(OTP_RESEND_COOLDOWN_SEC);
  };

  const handleBackToCredentials = () => {
    resetActiveChallenge();
    setOtp(''); setOtpError(''); setStep('tin');
  };

  const handleSignOut = () => {
    resetActiveChallenge();
    setOtp(''); setOtpError(''); setTinError(''); setStep('tin');
    signOutClean();
  };

  return {
    user, isAuthenticated, identifier, password, otp, step, channel, lookupResult, showRecovery,
    tinError, otpError, verifiedStatus, resendCount, cooldownSec, isSubmitting,
    setShowRecovery, handleIdentifierChange, handlePasswordChange, handleChannelSelect, handleFillDemo,
    handleCredentialsSubmit, handleOtpChange, handleOtpSubmit, handleResendOtp, handleBackToCredentials,
    handleSignOut, navigate, walkInTarget: resolveWalkInPaymentTarget(returnTarget),
  };
}
