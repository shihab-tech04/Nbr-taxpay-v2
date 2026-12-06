export const OTP_AUTO_VERIFY_DELAY_MS = 750;
export const OTP_CONTINUATION_DELAY_MS = 750;
export const OTP_RESEND_COOLDOWN_SEC = 5;

export interface OtpChallengeState {
  challengeId: number;
  inFlight: boolean;
  invalidated: boolean;
}

export function createOtpChallengeState(): OtpChallengeState {
  return {
    challengeId: 0,
    inFlight: false,
    invalidated: false,
  };
}

export function rotateOtpChallenge(state: OtpChallengeState): OtpChallengeState {
  return {
    challengeId: state.challengeId + 1,
    inFlight: false,
    invalidated: false,
  };
}

export function invalidateOtpChallenge(state: OtpChallengeState): OtpChallengeState {
  return {
    challengeId: state.challengeId + 1,
    inFlight: false,
    invalidated: true,
  };
}

export function canRunOtpChallenge(params: {
  state: OtpChallengeState;
  expectedChallengeId: number;
  previewAllowed: boolean;
}): boolean {
  const { state, expectedChallengeId, previewAllowed } = params;
  if (!previewAllowed) return false;
  if (state.invalidated || state.inFlight) return false;
  return expectedChallengeId === state.challengeId && expectedChallengeId > 0;
}

export function tryAcquireOtpSingleFlightLock(params: {
  state: OtpChallengeState;
  expectedChallengeId: number;
  previewAllowed: boolean;
}): { acquired: boolean; nextState: OtpChallengeState } {
  if (!canRunOtpChallenge(params)) {
    return { acquired: false, nextState: params.state };
  }
  return {
    acquired: true,
    nextState: {
      ...params.state,
      inFlight: true,
    },
  };
}

export function releaseOtpSingleFlightLock(state: OtpChallengeState): OtpChallengeState {
  return {
    ...state,
    inFlight: false,
  };
}

export function formatOtpErrorMessage(
  reason: 'format' | 'mismatch',
  invalidOtpFallback: string,
  isBn: boolean
): string {
  if (reason === 'format') return invalidOtpFallback;
  return isBn
    ? 'ভুল ওটিপি কোড। অনুগ্রহ করে ৬-অঙ্কের কোডটি যাচাই করে আবার চেষ্টা করুন।'
    : 'Incorrect OTP code. Please check the 6-digit code and try again.';
}
