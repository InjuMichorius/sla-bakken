import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  addFriend as addFriendFromSupabase,
  deleteAccount as deleteAccountFromSupabase,
  getProfile,
  listFriends as listFriendsFromSupabase,
  recordGameResults as recordGameResultsFromSupabase,
  removeFriend as removeFriendFromSupabase,
  signInWithApple,
  signInWithEmail as signInWithEmailFromSupabase,
  signOut as signOutFromSupabase,
  signUpWithEmail as signUpWithEmailFromSupabase,
  updateProfileName as updateProfileNameFromSupabase,
  MAX_PROFILE_NAME_LENGTH,
  isReservedProfileName,
  type Friend,
  type GameResultEntry,
  type PlayerGameStats,
  type Profile,
} from '@/lib/auth';
import { useI18n } from '@/i18n/LanguageProvider';
import type { TranslationKey } from '@/i18n/translations';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

export type AppleSignInOutcome = {
  ok: boolean;
  canceled: boolean;
  suggestedName: string | null;
  currentName: string | null;
  needsName: boolean;
};

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  friends: Friend[];
  isLoading: boolean;
  isConfigured: boolean;
  error: string | null;
  signIn: () => Promise<AppleSignInOutcome>;
  updateName: (name: string) => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (
    email: string,
    password: string,
    name: string,
  ) => Promise<{ ok: boolean; needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<boolean>;
  refreshProfile: () => Promise<void>;
  recordGameResults: (gameId: string, results: GameResultEntry[]) => Promise<PlayerGameStats[]>;
  addFriend: (userId: string) => Promise<Friend | null>;
  removeFriend: (userId: string) => Promise<boolean>;
  clearError: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type Translator = (key: TranslationKey, params?: Record<string, string | number>) => string;

function errorText(error: unknown): string {
  if (typeof error === 'string') return error;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string') return message;
  }
  return '';
}

function errorMessage(error: unknown, t: Translator): string {
  const message = errorText(error);
  return message || t('auth.error.generic');
}

function emailErrorMessage(error: unknown, t: Translator): string {
  const message = errorText(error);

  if (/invalid login credentials/i.test(message)) return t('auth.error.invalidCredentials');
  if (/email not confirmed/i.test(message)) return t('auth.error.emailNotConfirmed');
  if (/already registered/i.test(message)) return t('auth.error.alreadyRegistered');
  if (/name_taken|naam is al in gebruik/i.test(message)) return t('auth.error.nameTaken');
  if (/password should be at least|password.*characters/i.test(message)) {
    return t('auth.error.passwordTooShort');
  }
  if (/rate limit|too many/i.test(message)) return t('auth.error.rateLimit');

  return errorMessage(error, t);
}

function nameErrorMessage(error: unknown, t: Translator): string {
  const message = errorText(error);

  if (/name_taken/i.test(message)) return t('auth.error.nameTaken');
  if (/name_too_long/i.test(message)) return t('auth.error.nameTooLong', { n: MAX_PROFILE_NAME_LENGTH });
  if (/name_required/i.test(message)) return t('auth.error.nameRequired');
  if (/not_authenticated/i.test(message)) return t('auth.error.signInToRename');
  if (/name_confirm_failed/i.test(message)) return t('auth.error.nameConfirmFailed');

  return emailErrorMessage(error, t);
}

function friendErrorMessage(error: unknown, t: Translator): string {
  const message = errorText(error);
  if (/invalid_friend/i.test(message)) return t('auth.error.invalidFriend');
  if (/friend_not_found/i.test(message)) return t('auth.error.friendNotFound');
  if (/not_authenticated/i.test(message)) return t('auth.error.signInToAddFriend');
  return errorMessage(error, t);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const isConfigured = isSupabaseConfigured();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [isLoading, setIsLoading] = useState(isConfigured);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(
    async (userId: string): Promise<Profile | null> => {
      if (!isConfigured) return null;

      let loadedProfile: Profile | null = null;

      try {
        loadedProfile = await getProfile(userId);
        setProfile(loadedProfile);
      } catch (profileError) {
        setError(errorMessage(profileError, t));
      }

      try {
        setFriends(await listFriendsFromSupabase());
      } catch (friendsError) {
        setError(friendErrorMessage(friendsError, t));
      }

      return loadedProfile;
    },
    [isConfigured, t],
  );

  useEffect(() => {
    if (!isConfigured) return;

    const supabase = getSupabase();
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session);
        setIsLoading(false);
        if (data.session?.user.id) {
          void loadProfile(data.session.user.id);
        }
      })
      .catch((sessionError: unknown) => {
        if (!active) return;
        setError(errorMessage(sessionError, t));
        setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setIsLoading(false);

      if (nextSession?.user.id) {
        void loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
        setFriends([]);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isConfigured, loadProfile, t]);

  const signIn = useCallback(async (): Promise<AppleSignInOutcome> => {
    setError(null);

    try {
      const result = await signInWithApple();
      if (result.canceled) {
        return { ok: false, canceled: true, suggestedName: null, currentName: null, needsName: false };
      }

      const loadedProfile = result.userId ? await loadProfile(result.userId) : null;
      const needsName = !result.nameConfirmed;
      const profileName = loadedProfile?.name;
      const fallbackName = profileName && !isReservedProfileName(profileName) ? profileName : '';
      const suggestedName = result.suggestedName && !isReservedProfileName(result.suggestedName)
        ? result.suggestedName
        : fallbackName;

      return {
        ok: true,
        canceled: false,
        suggestedName: needsName ? suggestedName : null,
        currentName: needsName ? (profileName ?? null) : null,
        needsName,
      };
    } catch (signInError) {
      setError(errorMessage(signInError, t));
      return { ok: false, canceled: false, suggestedName: null, currentName: null, needsName: false };
    }
  }, [loadProfile, t]);

  const updateName = useCallback(
    async (name: string): Promise<boolean> => {
      setError(null);

      try {
        await updateProfileNameFromSupabase(name);
        if (session?.user.id) await loadProfile(session.user.id);
        return true;
      } catch (nameError) {
        setError(nameErrorMessage(nameError, t));
        return false;
      }
    },
    [loadProfile, session, t],
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setError(null);

      try {
        const userId = await signInWithEmailFromSupabase(email, password);
        if (userId) await loadProfile(userId);
        return true;
      } catch (signInError) {
        setError(emailErrorMessage(signInError, t));
        return false;
      }
    },
    [loadProfile, t],
  );

  const signUpWithEmail = useCallback(
    async (
      email: string,
      password: string,
      name: string,
    ): Promise<{ ok: boolean; needsConfirmation: boolean }> => {
      setError(null);

      try {
        const result = await signUpWithEmailFromSupabase(email, password, name);
        if (result.userId && !result.needsConfirmation) await loadProfile(result.userId);
        return { ok: true, needsConfirmation: result.needsConfirmation };
      } catch (signUpError) {
        setError(emailErrorMessage(signUpError, t));
        return { ok: false, needsConfirmation: false };
      }
    },
    [loadProfile, t],
  );

  const signOut = useCallback(async () => {
    setError(null);

    try {
      await signOutFromSupabase();
    } catch (signOutError) {
      setError(errorMessage(signOutError, t));
    } finally {
      setSession(null);
      setProfile(null);
      setFriends([]);
    }
  }, [t]);

  const deleteAccount = useCallback(async (): Promise<boolean> => {
    setError(null);

    try {
      await deleteAccountFromSupabase();
      setSession(null);
      setProfile(null);
      setFriends([]);
      return true;
    } catch (deleteError) {
      setError(errorMessage(deleteError, t));
      return false;
    }
  }, [t]);

  const refreshProfile = useCallback(async () => {
    if (session?.user.id) {
      await loadProfile(session.user.id);
    }
  }, [loadProfile, session]);

  const recordGameResults = useCallback(
    async (gameId: string, results: GameResultEntry[]): Promise<PlayerGameStats[]> => {
      setError(null);

      try {
        const stats = await recordGameResultsFromSupabase(gameId, results);
        const own = stats.find((row) => row.user_id === session?.user.id);
        if (own) {
          try {
            const fresh = await getProfile(own.user_id);
            if (fresh) setProfile(fresh);
          } catch {
            setProfile((current) =>
              current ? { ...current, points: own.points, games_played: own.games_played } : current,
            );
          }
        }

        try {
          setFriends(await listFriendsFromSupabase());
        } catch (friendsError) {
          setError(friendErrorMessage(friendsError, t));
        }

        return stats;
      } catch (recordError) {
        setError(errorMessage(recordError, t));
        return [];
      }
    },
    [session?.user.id, t],
  );

  const addFriend = useCallback(async (userId: string): Promise<Friend | null> => {
    setError(null);

    try {
      const friend = await addFriendFromSupabase(userId);
      setFriends((current) => {
        const existing = current.find((entry) => entry.friend_id === friend.friend_id);
        if (existing) return current.map((entry) => (entry.friend_id === friend.friend_id ? friend : entry));
        return [friend, ...current];
      });
      return friend;
    } catch (friendError) {
      setError(friendErrorMessage(friendError, t));
      return null;
    }
  }, [t]);

  const removeFriend = useCallback(async (userId: string): Promise<boolean> => {
    setError(null);

    try {
      const removed = await removeFriendFromSupabase(userId);
      if (removed) {
        setFriends((current) => current.filter((entry) => entry.friend_id !== userId));
      }
      return removed;
    } catch (friendError) {
      setError(friendErrorMessage(friendError, t));
      return false;
    }
  }, [t]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      friends,
      isLoading,
      isConfigured,
      error,
      signIn,
      updateName,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      deleteAccount,
      refreshProfile,
      recordGameResults,
      addFriend,
      removeFriend,
      clearError: () => setError(null),
    }),
    [
      addFriend,
      deleteAccount,
      error,
      friends,
      isConfigured,
      isLoading,
      profile,
      recordGameResults,
      refreshProfile,
      removeFriend,
      session,
      signIn,
      updateName,
      signInWithEmail,
      signOut,
      signUpWithEmail,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth moet binnen een AuthProvider gebruikt worden.');
  }
  return context;
}
