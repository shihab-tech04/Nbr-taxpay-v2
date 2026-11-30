import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createOtpChallengeState,
  invalidateOtpChallenge,
  OTP_AUTO_VERIFY_DELAY_MS,
  OTP_CONTINUATION_DELAY_MS,
  rotateOtpChallenge,
  type OtpChallengeState,
} from './otpChallengeLogic';

export function useOtpTimerController() {
  const challengeRef = useRef<OtpChallengeState>(createOtpChallengeState());
  const autoVerifyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const continuationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const [cooldownSec, setCooldownSec] = useState(0);

  const cancelPendingTimers = useCallback(() => {
    if (autoVerifyTimerRef.current !== null) {
      clearTimeout(autoVerifyTimerRef.current);
      autoVerifyTimerRef.current = null;
    }
    if (continuationTimerRef.current !== null) {
      clearTimeout(continuationTimerRef.current);
      continuationTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelPendingTimers();
      challengeRef.current = invalidateOtpChallenge(challengeRef.current);
    };
  }, [cancelPendingTimers]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = setTimeout(() => setCooldownSec((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(id);
  }, [cooldownSec]);

  const scheduleAutoVerify = useCallback((fn: () => void) => {
    cancelPendingTimers();
    autoVerifyTimerRef.current = setTimeout(() => {
      autoVerifyTimerRef.current = null;
      fn();
    }, OTP_AUTO_VERIFY_DELAY_MS);
  }, [cancelPendingTimers]);

  const scheduleContinuation = useCallback((fn: () => void) => {
    if (continuationTimerRef.current !== null) {
      clearTimeout(continuationTimerRef.current);
      continuationTimerRef.current = null;
    }
    continuationTimerRef.current = setTimeout(() => {
      continuationTimerRef.current = null;
      fn();
    }, OTP_CONTINUATION_DELAY_MS);
  }, []);

  const rotateChallenge = useCallback(() => {
    cancelPendingTimers();
    challengeRef.current = rotateOtpChallenge(challengeRef.current);
    return challengeRef.current.challengeId;
  }, [cancelPendingTimers]);

  const invalidateChallenge = useCallback(() => {
    cancelPendingTimers();
    challengeRef.current = invalidateOtpChallenge(challengeRef.current);
  }, [cancelPendingTimers]);

  return {
    challengeRef,
    mountedRef,
    cooldownSec,
    setCooldownSec,
    cancelPendingTimers,
    scheduleAutoVerify,
    scheduleContinuation,
    rotateChallenge,
    invalidateChallenge,
  };
}
