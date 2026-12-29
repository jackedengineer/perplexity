import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { conversations } from '@/api/endpoints';
import { describe } from '@/api/http';
import type { Conversation } from '@/api/types';
import { Page } from '@/features/header';
import { font, radius, size, space, type, useColors } from '@/theme';
import { Icon } from '@/ui/icon';
import { Button, Press } from '@/ui/press';
import { T } from '@/ui/text';

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

// Every conversation, searchable by title, with pinned ones available as a filter.
export default function Chats() {
  const c = useColors(), router = useRouter(), insets = useSafeAreaInsets();
  const [q, setQ] = useState(''), [pinnedOnly, setPinnedOnly] = useState(false);
  const [items, setItems] = useState<Conversation[] | null>(null), [cursor, setCursor] = useState<string | null>(null), [error, setError] = useState(''), [more, setMore] = useState(false);
  const request = useRef(0);
  const load = useCallback((query: string, pinned: boolean) => {
    const mine = ++request.current;
    conversations.list({ q: query.trim(), pinned, limit: 30 }).then(result => { if (mine === request.current) { setItems(result.items); setCursor(result.nextCursor); setError(''); } },
      failure => { if (mine === request.current) { setItems([]); setError(describe(failure)); } });
  }, []);
  useEffect(() => { const timer = setTimeout(() => load(q, pinnedOnly), q ? 250 : 0); return () => clearTimeout(timer); }, [q, pinnedOnly, load]);
  async function next() {
    if (!cursor || more) return;
    setMore(true);
    try { const result = await conversations.list({ q: q.trim(), pinned: pinnedOnly, limit: 30, cursor }); setItems(current => [...(current ?? []), ...result.items]); setCursor(result.nextCursor); } catch { /* Scrolling again retries. */ }
    setMore(false);
  }
  const filter = (label: string, on: boolean, press: () => void) => (
    <Press accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={press} style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: on ? c.tray : c.surface }}>
      <T variant="meta" weight="strong" color={on ? 'onTray' : 'textSoft'}>{label}</T>
    </Press>
  );
  return (
    <Page title="Chats" onBack={() => router.back()}>
      <View style={{ paddingHorizontal: space.page, gap: space.medium, paddingBottom: space.small }}>
        <T variant="title" accessibilityRole="header">Chats</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.small, height: size.control, paddingHorizontal: space.base, borderRadius: radius.field, backgroundColor: c.surface }}>
          <Icon name="search" size={18} color={c.textMuted} />
          <TextInput accessibilityLabel="Search chats" value={q} onChangeText={setQ} maxLength={160} placeholder="Search by title" placeholderTextColor={c.textMuted} returnKeyType="search" autoCapitalize="none" autoCorrect={false} clearButtonMode="while-editing"
            style={{ flex: 1, padding: 0, color: c.text, fontFamily: font.regular, fontSize: type.row[0] }} />
        </View>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: space.small }}>{filter('All', !pinnedOnly, () => setPinnedOnly(false))}{filter('Pinned', pinnedOnly, () => setPinnedOnly(true))}</View>
      </View>
      {items === null ? <ActivityIndicator color={c.textMuted} style={{ marginTop: space.turn }} /> : (
        <FlatList data={items} keyExtractor={item => item.id} onEndReached={() => void next()} onEndReachedThreshold={0.4} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: space.small, paddingBottom: insets.bottom + space.block }}
          ListEmptyComponent={<View style={{ padding: space.medium, gap: space.medium }}>
            <T color="textSoft">{error || (q.trim() ? 'No chats match that title.' : pinnedOnly ? 'Nothing pinned yet.' : 'Your conversations will appear here.')}</T>
            {!!error && <Button label="Try again" icon="retry" onPress={() => load(q, pinnedOnly)} />}
          </View>}
          ListFooterComponent={more ? <ActivityIndicator color={c.textMuted} style={{ padding: space.base }} /> : undefined}
          renderItem={({ item }) => (
            <Press scale={false} accessibilityRole="link" onPress={() => router.push({ pathname: '/t/[id]', params: { id: item.id } })}
              style={{ minHeight: size.trayRow, flexDirection: 'row', alignItems: 'center', gap: space.medium, paddingHorizontal: space.medium, borderRadius: radius.control }} pressedStyle={{ backgroundColor: c.surface }}>
              <T variant="row" weight="medium" numberOfLines={1} style={{ flex: 1 }}>{item.title}</T>
              {!!item.pinnedAt && <Icon name="pin" size={16} color={c.textMuted} />}
              <T variant="meta" color="textMuted">{day(item.updatedAt)}</T>
            </Press>
          )} />
      )}
    </Page>
  );
}
