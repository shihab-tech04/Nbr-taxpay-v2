import { useSyncExternalStore } from 'react';

/**
 * Tracks mounted payment dialogs (independent of route and notification data)
 * so background incoming-notice popups defer cleanly without dismissing unread notices.
 */
const activePaymentModals = new Set<symbol>();
const listeners = new Set<() => void>();

const emit = () => {
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => activePaymentModals.size > 0;

export function hasActivePaymentModal(): boolean {
  return getSnapshot();
}

export function registerPaymentModalActivity(): () => void {
  const token = Symbol('payment-modal');
  activePaymentModals.add(token);
  emit();
  return () => {
    if (activePaymentModals.delete(token)) {
      emit();
    }
  };
}

export function usePaymentModalActive(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
