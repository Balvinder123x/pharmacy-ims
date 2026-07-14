import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import * as authApi from '../services/auth.api.js';
import { TOKEN_KEY, STAFF_ROLES } from '../utils/constants.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // On a page refresh the JWT survives in localStorage but React state does not,
  // so we re-fetch the profile once at start-up to restore the session.
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setIsLoading(false);
      return;
    }
    authApi
      .fetchProfile()
      .then(setUser)
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setIsLoading(false));
  }, []);

  const persistSession = useCallback(({ token, user: signedInUser }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(signedInUser);
    return signedInUser;
  }, []);

  const signIn = useCallback(
    async (credentials) => persistSession(await authApi.login(credentials)),
    [persistSession]
  );

  const signUp = useCallback(
    async (payload) => persistSession(await authApi.register(payload)),
    [persistSession]
  );

  const signOut = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      isStaff: Boolean(user && STAFF_ROLES.includes(user.role)),
      signIn,
      signUp,
      signOut,
    }),
    [user, isLoading, signIn, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
