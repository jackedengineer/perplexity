import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, Switch, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { memory as memoryApi } from '@/api/endpoints';
import { describe } from '@/api/http';
import type { Memory } from '@/api/types';
import { Page } from '@/features/header';
import { font, radius, space, type, useColors } from '@/theme';
import { Button } from '@/ui/press';
import { T } from '@/ui/text';

const LIMIT = 1000;
export default function MemoryScreen() {
  const c = useColors(), router = useRouter(), insets = useSafeAreaInsets();
  const [state, setState] = useState<Memory | null>(null), [draft, setDraft] = useState(''), [error, setError] = useState(''), [note, setNote] = useState('');
  const [saving, setSaving] = useState(false), [confirm, setConfirm] = useState(false);
  useEffect(() => { memoryApi.read().then(value => { setState(value); setDraft(value.instructions ?? ''); }, failure => setError(describe(failure))); }, []);
  async function change(work: () => Promise<Memory | string>) {
    setSaving(true); setError(''); setNote('');
    try { const result = await work(); if (typeof result === 'string') setNote(result); else { setState(result); setDraft(result.instructions ?? ''); setNote('Saved.'); } } catch (failure) { setError(describe(failure)); }
    setSaving(false);
  }
  const card = { padding: space.base, borderRadius: radius.field, backgroundColor: c.raised, borderWidth: 1, borderColor: c.line, gap: space.medium } as const;
  return (
    <Page title="Memory" onBack={() => router.back()}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.page, paddingBottom: insets.bottom + space.block, gap: space.base }}>
          <T variant="title" accessibilityRole="header">Memory</T>
          <T color="textSoft">Memory lets answers draw on details from your earlier chats. Temporary chats never use or save memories.</T>
          {!state && !error && <ActivityIndicator color={c.textMuted} />}
          {state && <>
            <View style={[card, { flexDirection: 'row', alignItems: 'center' }]}>
              <View style={{ flex: 1 }}>
                <T weight="strong">Use memory</T>
                <T variant="meta" color="textMuted">{state.paused ? 'Paused. Nothing is remembered or recalled.' : 'On for new chats.'}</T>
              </View>
              <Switch accessibilityLabel="Use memory" value={!state.paused} disabled={saving} onValueChange={on => void change(() => memoryApi.update({ paused: !on }))} trackColor={{ true: c.tray, false: c.surfaceStrong }} thumbColor={c.raised} />
            </View>
            <View style={card}>
              <T weight="strong">Instructions</T>
              <T variant="meta" color="textMuted">Tell answers how you’d like to be addressed or what to keep in mind.</T>
              <TextInput accessibilityLabel="Instructions" multiline value={draft} onChangeText={setDraft} maxLength={LIMIT} editable={!saving} placeholder="For example: I prefer short answers with metric units." placeholderTextColor={c.textMuted} textAlignVertical="top"
                style={{ minHeight: 120, padding: space.medium, borderRadius: radius.control, backgroundColor: c.surface, color: c.text, fontFamily: font.regular, fontSize: type.row[0], lineHeight: type.row[1] }} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.medium }}>
                <Button kind="ink" label={saving ? 'Saving…' : 'Save'} disabled={saving || draft.trim() === (state.instructions ?? '')} onPress={() => void change(() => memoryApi.update({ instructions: draft.trim() || null }))} />
                <T variant="meta" color="textMuted">{draft.length} / {LIMIT}</T>
              </View>
            </View>
            <View style={card}>
              <T weight="strong">Saved memories</T>
              <T variant="meta" color="textMuted">Remove everything remembered from your chats. Your instructions are kept.</T>
              {confirm
                ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.small }}>
                    <Button kind="danger" label="Delete all memories" disabled={saving} onPress={() => { setConfirm(false); void change(async () => { const deleted = await memoryApi.clear(); return deleted ? `Deleted ${deleted} ${deleted === 1 ? 'memory' : 'memories'}.` : 'There were no memories to delete.'; }); }} />
                    <Button kind="quiet" label="Cancel" onPress={() => setConfirm(false)} />
                  </View>
                : <Button label="Delete all memories…" icon="trash" disabled={saving} onPress={() => setConfirm(true)} />}
            </View>
          </>}
          <T variant="meta" color={error ? 'danger' : 'textMuted'} accessibilityLiveRegion="polite" style={{ minHeight: 18 }}>{error || note}</T>
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}
