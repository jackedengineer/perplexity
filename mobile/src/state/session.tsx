import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { authClient, signOut as endSession } from '@/api/auth';
import { DEMO } from '@/api/config';
import { setSignedOutHandler } from '@/api/http';
import type { SessionUser } from '@/api/types';

type Session = { user: SessionUser | null; loading: boolean; signOut(): Promise<void> };
const Context = createContext<Session>({ user: null, loading: true, signOut: async () => {} });
const demoUser: SessionUser = { id: 'demo', name: 'Sample account', email: 'sample@example.com' };

function LiveSession({ children }: { children: ReactNode }) {
  const { data, isPending, refetch } = authClient.useSession();
  // Any API call that comes back "not signed in" re-checks the session, which returns the app to sign-in.
  useEffect(() => { setSignedOutHandler(() => void refetch()); }, [refetch]);
  const value = useMemo<Session>(() => ({ user: (data?.user as SessionUser | undefined) ?? null, loading: isPending, signOut: async () => { await endSession(); } }), [data, isPending]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function SessionProvider({ children }: { children: ReactNode }) {
  if (DEMO) return <Context.Provider value={{ user: demoUser, loading: false, signOut: async () => {} }}>{children}</Context.Provider>;
  return <LiveSession>{children}</LiveSession>;
}
export const useSession = () => useContext(Context);
