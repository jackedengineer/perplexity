import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { documents } from '@/api/endpoints';
import { ApiError, describe } from '@/api/http';
import type { DocumentLimits, UserDocument } from '@/api/types';
import { openDocument } from '@/features/files-io';
import { Page } from '@/features/header';
import { pickAndUpload } from '@/features/sheets';
import { radius, space, useColors } from '@/theme';
import { Icon } from '@/ui/icon';
import { Button, IconButton, Press } from '@/ui/press';
import { T } from '@/ui/text';

const megabytes = (bytes: number) => bytes >= 1_048_576 ? `${(bytes / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export default function Files() {
  const c = useColors(), router = useRouter(), insets = useSafeAreaInsets();
  const [list, setList] = useState<UserDocument[] | null>(null), [limits, setLimits] = useState<DocumentLimits | null>(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [confirm, setConfirm] = useState<string | null>(null);
  const load = useCallback(() => documents.list().then(result => { setList(result.data); setLimits(result.limits); setError(''); },
    failure => { setList([]); setError(failure instanceof ApiError && failure.status === 404 ? 'Files aren’t available right now.' : describe(failure)); }), []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!list?.some(item => item.status === 'PROCESSING')) return;
    const timer = setTimeout(() => void load(), 3000);
    return () => clearTimeout(timer);
  }, [list, load]);
  async function upload() {
    setBusy(true); setError('');
    try { if (await pickAndUpload()) await load(); } catch (failure) { setError(describe(failure)); }
    setBusy(false);
  }
  async function remove(id: string) {
    setConfirm(null);
    try { await documents.remove(id); setList(current => current?.filter(item => item.id !== id) ?? null); } catch (failure) { setError(describe(failure)); }
  }
  return (
    <Page title="Files" onBack={() => router.back()}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.page, paddingBottom: insets.bottom + space.block, gap: space.base }}>
        <T variant="title" accessibilityRole="header">Files</T>
        <T color="textSoft">Upload PDFs and ask questions about them. {limits ? `Up to ${limits.maxDocuments} files, ${Math.round(limits.maxBytes / 1_048_576)} MB and ${limits.maxPages} pages each.` : ''}</T>
        <Button kind="ink" icon="upload" label={busy ? 'Uploading…' : 'Upload a PDF'} disabled={busy} onPress={() => void upload()} />
        {!!error && <T variant="meta" color="danger" accessibilityLiveRegion="polite">{error}</T>}
        {list === null && <ActivityIndicator color={c.textMuted} />}
        {list?.length === 0 && !error && <T color="textMuted">No files yet.</T>}
        <View style={{ gap: space.small }}>
          {list?.map(item => (
            <View key={item.id} style={{ borderRadius: radius.field, backgroundColor: c.raised, borderWidth: 1, borderColor: c.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.medium, paddingLeft: space.base, paddingRight: space.tight, minHeight: 64 }}>
                <Icon name="file" size={20} color={c.textMuted} />
                <Press scale={false} accessibilityRole="button" accessibilityLabel={`Open ${item.title}`} disabled={item.status !== 'READY'} onPress={() => void openDocument(item.id).catch(failure => setError(describe(failure)))} style={{ flex: 1, paddingVertical: space.medium }}>
                  <T weight="strong" numberOfLines={1}>{item.title}</T>
                  <T variant="meta" color={item.status === 'FAILED' ? 'danger' : 'textMuted'}>
                    {item.status === 'READY' ? `${item.pageCount} pages · ${megabytes(item.byteSize)}` : item.status === 'PROCESSING' ? 'Reading…' : item.failure === 'UNREADABLE' ? 'Couldn’t read text from this PDF' : 'Couldn’t be prepared. Delete it and try again.'}
                  </T>
                </Press>
                <IconButton icon="trash" label={`Delete ${item.title}`} iconSize={18} onPress={() => setConfirm(item.id)} />
              </View>
              {confirm === item.id && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.small, padding: space.medium, borderTopWidth: 1, borderTopColor: c.line }}>
                  <T variant="meta" color="textSoft" style={{ flex: 1 }}>Delete this file? This can’t be undone.</T>
                  <Button kind="danger" label="Delete" onPress={() => void remove(item.id)} />
                  <Button kind="quiet" label="Cancel" onPress={() => setConfirm(null)} />
                </View>
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </Page>
  );
}
