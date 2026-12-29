import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { conversations, models as loadModels } from '@/api/endpoints';
import { describe } from '@/api/http';
import type { Conversation, Mode, Model, ModelAccess } from '@/api/types';

// What the signed-in person may use right now: models, credits, the chosen mode and model, and
// their recent conversations. Loaded once after sign-in and refreshed after each answer.
type Access = {
  data: ModelAccess | null; error: string; refresh(): void;
  mode: Mode; setMode(mode: Mode): void;
  model: Model | null; select(key: string): void;
  favorites: string[]; toggleFavorite(key: string): void;
  recents: Conversation[]; refreshRecents(): void;
  deepAvailable: boolean;
};
const Context = createContext<Access | null>(null);
const FAVORITES = 'perplex_model_favorites', CHOICE = 'perplex_model_choice';
const store = {
  read: async (key: string) => Platform.OS === 'web' ? null : SecureStore.getItemAsync(key).catch(() => null),
  write: (key: string, value: string) => { if (Platform.OS !== 'web') void SecureStore.setItemAsync(key, value).catch(() => {}); },
};

export function AccessProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ModelAccess | null>(null), [error, setError] = useState('');
  const [mode, setMode] = useState<Mode>('FAST'), [choice, setChoice] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]), [recents, setRecents] = useState<Conversation[]>([]);
  const refresh = useCallback(() => { loadModels().then(result => { setData(result); setError(''); }, failure => setError(describe(failure))); }, []);
  const refreshRecents = useCallback(() => { conversations.list({ limit: 30 }).then(result => setRecents(result.items), () => {}); }, []);
  useEffect(() => {
    refresh(); refreshRecents();
    void store.read(CHOICE).then(value => { if (value) setChoice(value); });
    void store.read(FAVORITES).then(value => { try { const parsed: unknown = JSON.parse(value ?? '[]'); if (Array.isArray(parsed)) setFavorites(parsed.filter((item): item is string => typeof item === 'string').slice(0, 6)); } catch { /* Preferences are optional. */ } });
  }, [refresh, refreshRecents]);
  const value = useMemo<Access>(() => {
    const list = data?.models ?? [];
    const model = list.find(item => item.key === choice) ?? list.find(item => item.key === 'fast-default') ?? list[0] ?? null;
    return {
      data, error, refresh, mode, setMode, model, favorites, recents, refreshRecents,
      select: key => { setChoice(key); store.write(CHOICE, key); },
      toggleFavorite: key => setFavorites(current => { const next = current.includes(key) ? current.filter(item => item !== key) : [...current, key].slice(-6); store.write(FAVORITES, JSON.stringify(next)); return next; }),
      deepAvailable: (data?.usage.subscription?.reportsRemaining ?? 0) > 0,
    };
  }, [data, error, refresh, mode, choice, favorites, recents, refreshRecents]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAccess() {
  const value = useContext(Context);
  if (!value) throw new Error('useAccess needs AccessProvider');
  return value;
}
// The line under the composer: what an answer costs and what is left today.
export function usageLine(access: Access) {
  const { data, mode, model, error } = access;
  if (error) return error;
  if (!data) return '';
  if (mode === 'DEEP') return `${data.usage.subscription ? `${data.usage.subscription.reportsRemaining} reports remaining` : 'Pro · 7 Deep Research reports per month'} · Up to 15 minutes`;
  if (!data.models.length) return 'Answers are temporarily paused. Your saved chats are available.';
  return `${model?.credits ?? '—'} credits / answer · ${Math.min(data.usage.day.remaining, data.usage.period.remaining)} credits left today · ${mode === 'CHAT' ? 'No web search' : 'Web sources included'}`;
}
