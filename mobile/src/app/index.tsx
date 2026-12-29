import * as Crypto from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deviceLocale } from '@/api/config';
import { conversations, jobs } from '@/api/endpoints';
import { describe } from '@/api/http';
import { Header } from '@/features/header';
import { AccountSheet, AttachSheet, ModelSheet, ThreadsSheet } from '@/features/sheets';
import { Tray } from '@/features/tray';
import { useAccess } from '@/state/access';
import { handOff } from '@/state/handoff';
import { radius, size, space, useColors } from '@/theme';
import { Icon } from '@/ui/icon';
import { IconButton, Press } from '@/ui/press';
import { Appear } from '@/ui/motion';
import { T } from '@/ui/text';

const STARTERS = ['Explain a complex idea simply', 'Help me plan my next project', 'Compare two options before deciding'];

export default function Home() {
  const c = useColors(), insets = useSafeAreaInsets(), router = useRouter(), access = useAccess();
  const [text, setText] = useState(''), [pending, setPending] = useState(false), [error, setError] = useState('');
  const [temporary, setTemporary] = useState(false), [attached, setAttached] = useState<{ id: string; title: string }[]>([]);
  const [sheet, setSheet] = useState<'threads' | 'account' | 'model' | 'attach' | null>(null);

  async function submit() {
    const question = text.trim();
    if (!question || pending) return;
    setPending(true); setError('');
    try {
      if (access.mode === 'DEEP') {
        const id = await jobs.start(question, Crypto.randomUUID(), deviceLocale());
        setText(''); router.push({ pathname: '/research/[id]', params: { id } });
      } else if (access.model) {
        const conversation = await conversations.create(Crypto.randomUUID(), temporary);
        handOff({ conversationId: conversation.id, text: question, mode: access.mode, modelKey: access.model.key, documents: attached });
        setText(''); setAttached([]); setTemporary(false);
        router.push({ pathname: '/t/[id]', params: { id: conversation.id } });
      }
    } catch (failure) { setError(describe(failure)); }
    setPending(false);
  }
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.page }}>
      <Header brand left={<IconButton icon="threads" label="Open threads" onPress={() => setSheet('threads')} />}
        right={<IconButton icon="user" label="Account menu" onPress={() => setSheet('account')} />} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: space.page, paddingBottom: space.base }}>
        <View style={{ width: '100%', maxWidth: size.measure, alignSelf: 'center' }}>
          <T variant="display" accessibilityRole="header" style={{ maxWidth: 320 }}>A little space to think.</T>
          <T color="textSoft" style={{ marginTop: space.small, maxWidth: 384 }}>Start a conversation. Follow an idea. Find something worth knowing.</T>
          <View accessibilityLabel="Ideas to get started" style={{ marginTop: space.block, gap: space.small }}>
            {STARTERS.map((prompt, index) => (
              <Appear key={prompt} delay={60 + index * 40}><Press accessibilityRole="button" onPress={() => setText(prompt)}
                style={{ minHeight: size.control, flexDirection: 'row', alignItems: 'center', gap: space.medium, paddingHorizontal: space.base, borderRadius: radius.field, backgroundColor: c.surface }} pressedStyle={{ backgroundColor: c.surfaceStrong }}>
                <T weight="medium" style={{ flex: 1 }} numberOfLines={1}>{prompt}</T>
                <Icon name="into" size={18} color={c.textMuted} />
              </Press></Appear>
            ))}
          </View>
        </View>
      </ScrollView>
      <View style={{ paddingBottom: insets.bottom }}>
        <Tray text={text} onText={setText} onSubmit={() => void submit()} pending={pending} onModel={() => setSheet('model')}
          attached={attached} onDetach={id => setAttached(current => current.filter(file => file.id !== id))} onAttach={() => setSheet('attach')}
          notice={!!error && <T variant="meta" color="danger" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>{error}</T>}
          tools={access.mode !== 'DEEP' && (
            <Press accessibilityRole="switch" accessibilityLabel="Temporary chat" accessibilityHint="A temporary chat won’t use or save memories" accessibilityState={{ checked: temporary }} disabled={pending} onPress={() => setTemporary(!temporary)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.tight, height: 36, paddingHorizontal: space.medium, borderRadius: radius.pill, backgroundColor: temporary ? c.accent : 'transparent' }} pressedStyle={{ backgroundColor: temporary ? c.accentPressed : c.trayRaised }}>
              <Icon name="clock" size={14} color={temporary ? c.onAccent : c.traySoft} />
              <T variant="meta" weight="strong" color={temporary ? 'onAccent' : 'traySoft'}>Temporary</T>
            </Press>
          )} />
      </View>
      <ThreadsSheet open={sheet === 'threads'} onClose={() => setSheet(null)} onAccount={() => setSheet('account')} />
      <AccountSheet open={sheet === 'account'} onClose={() => setSheet(null)} />
      <ModelSheet open={sheet === 'model'} onClose={() => setSheet(null)} />
      <AttachSheet open={sheet === 'attach'} onClose={() => setSheet(null)} chosen={attached} onChosen={setAttached} />
    </KeyboardAvoidingView>
  );
}
