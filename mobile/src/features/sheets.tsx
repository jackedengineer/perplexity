import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Linking, ScrollView, View } from 'react-native';
import { API_URL } from '@/api/config';
import { documents } from '@/api/endpoints';
import { describe } from '@/api/http';
import type { Conversation, UserDocument } from '@/api/types';
import { useAccess } from '@/state/access';
import { useSession } from '@/state/session';
import { radius, size, space, useColors } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { IconButton, Press } from '@/ui/press';
import { Sheet, SheetGrabber } from '@/ui/sheet';
import { T } from '@/ui/text';

// A row inside a tray-coloured sheet.
function TrayRow({ icon, label, detail, danger, onPress, trailing }: { icon?: IconName; label: string; detail?: string; danger?: boolean; onPress?(): void; trailing?: ReactNode }) {
  const c = useColors();
  return (
    <Press scale={false} accessibilityRole="button" onPress={onPress} disabled={!onPress}
      style={{ minHeight: size.tap, flexDirection: 'row', alignItems: 'center', gap: space.medium, paddingHorizontal: space.medium, paddingVertical: space.small, borderRadius: radius.field }} pressedStyle={{ backgroundColor: c.trayRaised }}>
      {icon && <Icon name={icon} size={size.iconSmall} color={danger ? c.accent : c.traySoft} />}
      <View style={{ flex: 1 }}>
        <T weight="medium" color="onTray" numberOfLines={1}>{label}</T>
        {!!detail && <T variant="meta" color="traySoft" numberOfLines={1}>{detail}</T>}
      </View>
      {trailing}
    </Press>
  );
}

export function ModelSheet({ open, onClose, onPick }: { open: boolean; onClose(): void; onPick?(key: string): void }) {
  const c = useColors(), { data, model, select, favorites, toggleFavorite } = useAccess();
  const list = [...(data?.models ?? [])].sort((a, b) => Number(favorites.includes(b.key)) - Number(favorites.includes(a.key)));
  return (
    <Sheet open={open} onClose={onClose} label="Choose a model" inset>
      <ScrollView contentContainerStyle={{ padding: space.small, gap: space.tight }}>
        <T variant="meta" weight="strong" color="traySoft" style={{ paddingHorizontal: space.medium, paddingVertical: space.small }}>Answer with</T>
        {list.map(item => {
          const on = item.key === model?.key, starred = favorites.includes(item.key);
          return (
            <Press key={item.key} scale={false} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${item.name}, ${item.credits} credits per answer`} onPress={() => { select(item.key); onClose(); onPick?.(item.key); }}
              style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.small, paddingVertical: 11, paddingLeft: space.base, paddingRight: space.small, borderRadius: radius.chip, backgroundColor: c.trayRaised }} pressedStyle={{ backgroundColor: c.trayRaisedStrong }}>
              <View style={{ flex: 1 }}>
                <T variant="row" weight="strong" color="onTray" numberOfLines={1}>{item.name}</T>
                <T variant="meta" color="traySoft">{item.credits} credits · {item.band === 'ECONOMY' ? 'Economy' : 'Standard'}</T>
              </View>
              {on && <Icon name="check" size={20} color={c.accent} />}
              <IconButton icon="star" label={starred ? `Remove ${item.name} from favorites` : `Add ${item.name} to favorites`} iconSize={18} color={starred ? c.accent : c.traySoft} pressedFill={c.trayRaisedStrong} onPress={() => toggleFavorite(item.key)} />
            </Press>
          );
        })}
        {!list.length && <T color="traySoft" style={{ padding: space.medium }}>No models are available right now.</T>}
        <T variant="meta" color="traySoft" style={{ paddingHorizontal: space.medium, paddingVertical: space.small }}>Credits are charged per answer.</T>
      </ScrollView>
    </Sheet>
  );
}

export function AccountSheet({ open, onClose }: { open: boolean; onClose(): void }) {
  const { user, signOut } = useSession(), { data } = useAccess(), router = useRouter();
  const go = (path: '/memory' | '/files' | '/plan') => { onClose(); router.push(path); };
  const pro = data?.usage.subscription;
  return (
    <Sheet open={open} onClose={onClose} label="Account" inset>
      <View style={{ padding: space.small }}>
        <View style={{ paddingHorizontal: space.medium, paddingVertical: space.small }}>
          <T variant="meta" color="traySoft">Signed in as</T>
          <T weight="strong" color="onTray" numberOfLines={1}>{user?.email}</T>
        </View>
        <TrayRow icon="star" label={pro ? 'Pro' : 'Free plan'} detail={pro ? `${pro.reportsRemaining} Deep Research reports left` : 'Plan and usage'} onPress={() => go('/plan')} />
        <TrayRow icon="clock" label="Memory" onPress={() => go('/memory')} />
        {data?.documents && <TrayRow icon="file" label="Files" onPress={() => go('/files')} />}
        <TrayRow icon="link" label="Help" onPress={() => { onClose(); void Linking.openURL(`${API_URL}/contact`); }} />
        <TrayRow icon="lock" label="Sign out" onPress={() => { onClose(); void signOut(); }} />
      </View>
    </Sheet>
  );
}

// The phone's sidebar: new thread, sections, pinned and recent conversations, account.
export function ThreadsSheet({ open, onClose, current, onAccount }: { open: boolean; onClose(): void; current?: string; onAccount(): void }) {
  const c = useColors(), router = useRouter(), { recents, refreshRecents, data } = useAccess(), { user } = useSession();
  useEffect(() => { if (open) refreshRecents(); }, [open, refreshRecents]);
  const pinned = recents.filter(item => item.pinnedAt), rest = recents.filter(item => !item.pinnedAt);
  const row = (item: Conversation) => (
    <Press key={item.id} scale={false} accessibilityRole="link" accessibilityState={{ selected: item.id === current }} onPress={() => { onClose(); router.navigate({ pathname: '/t/[id]', params: { id: item.id } }); }}
      style={{ minHeight: size.tap, justifyContent: 'center', paddingHorizontal: space.medium, borderRadius: radius.control, backgroundColor: item.id === current ? c.surface : 'transparent' }} pressedStyle={{ backgroundColor: c.surface }}>
      <T weight={item.id === current ? 'strong' : 'medium'} numberOfLines={1} style={{ fontSize: 14 }}>{item.title}</T>
    </Press>
  );
  const link = (icon: IconName, label: string, path: '/' | '/chats' | '/files' | '/research') => (
    <Press scale={false} accessibilityRole="link" onPress={() => { onClose(); if (path === '/') router.dismissTo('/'); else router.push(path); }}
      style={{ minHeight: size.tap, flexDirection: 'row', alignItems: 'center', gap: space.medium, paddingHorizontal: space.medium, borderRadius: radius.control }} pressedStyle={{ backgroundColor: c.surface }}>
      <Icon name={icon} size={size.iconSmall} color={c.textSoft} /><T weight="medium">{label}</T>
    </Press>
  );
  const heading = (label: string) => <T variant="meta" weight="strong" color="textMuted" style={{ paddingHorizontal: space.medium, paddingTop: space.base, paddingBottom: space.tight }}>{label}</T>;
  return (
    <Sheet open={open} onClose={onClose} label="Threads" tone="page" full>
      <SheetGrabber />
      <ScrollView contentContainerStyle={{ padding: space.small, paddingBottom: space.block }}>
        {link('compose', 'New thread', '/')}
        {link('search', 'Chats', '/chats')}
        {data?.documents && link('file', 'Files', '/files')}
        {link('folder', 'Deep Research', '/research')}
        {pinned.length > 0 && heading('Pinned')}
        {pinned.map(row)}
        {heading('Recents')}
        {rest.map(row)}
        {!rest.length && <T variant="meta" color="textMuted" style={{ paddingHorizontal: space.medium, paddingVertical: space.small }}>Your conversations will appear here.</T>}
      </ScrollView>
      <Press scale={false} accessibilityRole="button" accessibilityLabel="Account menu" onPress={onAccount}
        style={{ minHeight: size.trayRow, flexDirection: 'row', alignItems: 'center', gap: space.medium, marginHorizontal: space.small, marginBottom: space.small, paddingHorizontal: space.medium, borderRadius: radius.field }} pressedStyle={{ backgroundColor: c.surface }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tray }}><T variant="meta" weight="bold" color="onTray">{(user?.name || user?.email || '?').slice(0, 1).toUpperCase()}</T></View>
        <T weight="medium" numberOfLines={1} style={{ flex: 1 }}>{user?.name || user?.email}</T>
        <Icon name="updown" size={size.iconSmall} color={c.textMuted} />
      </Press>
    </Sheet>
  );
}

// Pick up to five ready PDFs for the next question, or upload a new one.
export const ATTACH_LIMIT = 5;
export async function pickAndUpload(): Promise<UserDocument | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
  const asset = picked.assets?.[0];
  if (picked.canceled || !asset) return null;
  const bytes = asset.file ?? await (await fetch(asset.uri)).blob();
  return documents.upload(bytes, asset.name || 'Document.pdf');
}
export function AttachSheet({ open, onClose, chosen, onChosen }: { open: boolean; onClose(): void; chosen: { id: string; title: string }[]; onChosen(next: { id: string; title: string }[]): void }) {
  const c = useColors();
  const [list, setList] = useState<UserDocument[] | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const load = () => documents.list().then(result => { setList(result.data); setError(''); }, failure => setError(describe(failure)));
  useEffect(() => { if (open) void load(); }, [open]);
  // Uploaded files are read in the background; keep checking while any is still processing.
  useEffect(() => {
    if (!open || !list?.some(item => item.status === 'PROCESSING')) return;
    const timer = setTimeout(() => void load(), 3000);
    return () => clearTimeout(timer);
  }, [open, list]);
  async function upload() {
    setBusy(true); setError('');
    try { const added = await pickAndUpload(); if (added) await load(); } catch (failure) { setError(describe(failure)); }
    setBusy(false);
  }
  const toggle = (item: UserDocument) => onChosen(chosen.some(file => file.id === item.id) ? chosen.filter(file => file.id !== item.id) : chosen.length < ATTACH_LIMIT ? [...chosen, { id: item.id, title: item.title }] : chosen);
  return (
    <Sheet open={open} onClose={onClose} label="Attach files" inset>
      <ScrollView contentContainerStyle={{ padding: space.small }}>
        <TrayRow icon="upload" label={busy ? 'Uploading…' : 'Upload a PDF'} detail="Up to 10 MB and 300 pages" onPress={busy ? undefined : () => void upload()} trailing={busy ? <ActivityIndicator color={c.traySoft} /> : undefined} />
        {!!error && <T variant="meta" color="accent" accessibilityLiveRegion="polite" style={{ paddingHorizontal: space.medium, paddingVertical: space.tight }}>{error}</T>}
        {list === null && !error && <ActivityIndicator color={c.traySoft} style={{ padding: space.base }} />}
        {list?.map(item => {
          const on = chosen.some(file => file.id === item.id), ready = item.status === 'READY';
          return <TrayRow key={item.id} icon="file" label={item.title} detail={ready ? `${item.pageCount} pages` : item.status === 'PROCESSING' ? 'Reading…' : 'Could not be read'}
            onPress={ready ? () => toggle(item) : undefined} trailing={on ? <Icon name="check" size={20} color={c.accent} /> : undefined} />;
        })}
        {list?.length === 0 && <T variant="meta" color="traySoft" style={{ paddingHorizontal: space.medium, paddingVertical: space.small }}>No files yet. Upload a PDF to ask questions about it.</T>}
        <T variant="meta" color="traySoft" style={{ paddingHorizontal: space.medium, paddingVertical: space.small }}>Attach up to {ATTACH_LIMIT} files to a question.</T>
      </ScrollView>
    </Sheet>
  );
}
