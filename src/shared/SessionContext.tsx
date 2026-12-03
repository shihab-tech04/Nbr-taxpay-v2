import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { UserProfile } from '../types/tax';
import {
  getNoticesForTin,
  lookupTinIdentity,
  WALKIN_GUEST_USER,
  type FirstLoginNotice,
} from './accountSession';
import { isRestrictedOperationAllowed } from './previewPolicy';
import { openDisconnectedDemoRepository, type DemoActor } from './disconnectedDemoRepository';
import { readAppStorage, readJsonStorage, writeAppStorage } from './storageAdapter';

export interface SessionContextValue {
  user: UserProfile;
  setUser: React.Dispatch<React.SetStateAction<UserProfile>>;
  isAuthenticated: boolean;
  setIsAuthenticated: (val: boolean) => void;
  unseenNotices: FirstLoginNotice[];
  acknowledgedNoticeIds: string[];
  acknowledgeNotice: (noticeId: string) => void;
  acknowledgeNotices: (noticeIds: readonly string[]) => void;
  completeOtpSignIn: (profile: UserProfile) => void;
  signOutClean: () => void;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

function readVerifiedSessionUser(): { authenticated: boolean; profile: UserProfile } {
  if (!isRestrictedOperationAllowed('sign_in')) {
    return { authenticated: false, profile: WALKIN_GUEST_USER };
  }
  if (readAppStorage('sohojkor_auth') !== 'true') {
    return { authenticated: false, profile: WALKIN_GUEST_USER };
  }
  const stored = readJsonStorage('sohojkor_user', WALKIN_GUEST_USER);
  const verified = lookupTinIdentity(stored.tin);
  if (!verified) {
    return { authenticated: false, profile: WALKIN_GUEST_USER };
  }
  return { authenticated: true, profile: verified.profile };
}

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticatedState] = useState<boolean>(
    () => readVerifiedSessionUser().authenticated
  );

  const [user, setUserState] = useState<UserProfile>(
    () => readVerifiedSessionUser().profile
  );

  const [acknowledgedByTin, setAcknowledgedByTin] = useState<Record<string, string[]>>(() =>
    readJsonStorage<Record<string, string[]>>('sohojkor_ack_notices', {})
  );

  useEffect(() => {
    writeAppStorage('sohojkor_user', JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    writeAppStorage('sohojkor_auth', String(isAuthenticated));
  }, [isAuthenticated]);

  useEffect(() => {
    writeAppStorage('sohojkor_ack_notices', JSON.stringify(acknowledgedByTin));
  }, [acknowledgedByTin]);

  const setUser: React.Dispatch<React.SetStateAction<UserProfile>> = useCallback((next) => {
    if (!isRestrictedOperationAllowed('sign_in')) return;
    setUserState(next);
  }, []);

  const setIsAuthenticated = useCallback((val: boolean) => {
    if (val && !isRestrictedOperationAllowed('sign_in')) return;
    if (!val) {
      writeAppStorage('sohojkor_auth', 'false');
      writeAppStorage('sohojkor_user', JSON.stringify(WALKIN_GUEST_USER));
      setIsAuthenticatedState(false);
      setUserState(WALKIN_GUEST_USER);
      return;
    }
    setIsAuthenticatedState(true);
  }, []);

  const completeOtpSignIn = useCallback((profile: UserProfile) => {
    if (!isRestrictedOperationAllowed('sign_in')) return;
    const verified = lookupTinIdentity(profile.tin);
    if (!verified) return;
    writeAppStorage('sohojkor_user', JSON.stringify(verified.profile));
    writeAppStorage('sohojkor_auth', 'true');
    setUserState(verified.profile);
    setIsAuthenticatedState(true);
  }, []);

  const acknowledgeNotices = useCallback(
    (noticeIds: readonly string[]) => {
      if (!isRestrictedOperationAllowed('sign_in') || !isAuthenticated || !user.tin || noticeIds.length === 0) return;
      setAcknowledgedByTin((prev) => {
        const existing = prev[user.tin] ?? [];
        const additions = noticeIds.filter((id) => !existing.includes(id));
        if (additions.length === 0) return prev;
        return { ...prev, [user.tin]: [...existing, ...additions] };
      });
    },
    [isAuthenticated, user.tin]
  );

  const acknowledgeNotice = useCallback(
    (noticeId: string) => acknowledgeNotices([noticeId]),
    [acknowledgeNotices]
  );

  const signOutClean = useCallback(() => {
    writeAppStorage('sohojkor_auth', 'false');
    writeAppStorage('sohojkor_user', JSON.stringify(WALKIN_GUEST_USER));
    setIsAuthenticatedState(false);
    setUserState(WALKIN_GUEST_USER);
    // Keep per-account acknowledged notices persisted across logout and re-login.
  }, []);

  const acknowledgedNoticeIds = useMemo(
    () => (isAuthenticated && user.tin ? acknowledgedByTin[user.tin] ?? [] : []),
    [acknowledgedByTin, isAuthenticated, user.tin]
  );

  const unseenNotices = useMemo(() => {
    if (!isAuthenticated || !isRestrictedOperationAllowed('sign_in') || !user.tin) return [];
    const acked = acknowledgedNoticeIds;
    return getNoticesForTin(user.tin).filter((notice) => !acked.includes(notice.id));
  }, [acknowledgedNoticeIds, isAuthenticated, user.tin]);

  const value = useMemo<SessionContextValue>(
    () => ({
      user,
      setUser,
      isAuthenticated,
      setIsAuthenticated,
      unseenNotices,
      acknowledgedNoticeIds,
      acknowledgeNotice,
      acknowledgeNotices,
      completeOtpSignIn,
      signOutClean,
    }),
    [user, setUser, isAuthenticated, setIsAuthenticated, unseenNotices, acknowledgedNoticeIds, acknowledgeNotice, acknowledgeNotices, completeOtpSignIn, signOutClean]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export function openSessionDisconnectedDemoStore(getCurrentActor: () => DemoActor | null) {
  if (!isRestrictedOperationAllowed('sign_in')) {
    throw new Error('Disconnected demo mode is unavailable in public preview');
  }
  return openDisconnectedDemoRepository(getCurrentActor);
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOptionalSession(): SessionContextValue | undefined {
  return useContext(SessionContext);
}
