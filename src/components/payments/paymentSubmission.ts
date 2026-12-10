export interface PaymentAttemptParams<T> {
  lockRef: { current: boolean };
  run: () => T;
  onSuccess: (result: T) => void;
  onError: (message: string) => void;
  onPostCommitError?: (result: T, message: string) => void;
  fallbackError: string;
  fallbackPostCommitError?: string;
}

export function executePaymentAttempt<T>({
  lockRef,
  run,
  onSuccess,
  onError,
  onPostCommitError,
  fallbackError,
  fallbackPostCommitError,
}: PaymentAttemptParams<T>): boolean {
  if (lockRef.current) return false;
  lockRef.current = true;
  let result: T;
  try {
    result = run();
  } catch (err) {
    lockRef.current = false;
    const message = err instanceof Error && err.message.trim() ? err.message : fallbackError;
    onError(message);
    return false;
  }

  try {
    onSuccess(result);
    return true;
  } catch (err) {
    lockRef.current = false;
    const message =
      err instanceof Error && err.message.trim()
        ? err.message
        : (fallbackPostCommitError ?? fallbackError);
    if (onPostCommitError) {
      onPostCommitError(result, message);
    } else {
      onError(message);
    }
    return true;
  }
}
