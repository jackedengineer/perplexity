import * as Crypto from 'expo-crypto';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, KeyboardAvoidingView, Platform, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cancelRun, recoverRun, runQuestion } from '@/api/chat';
import { deviceLocale } from '@/api/config';
import { conversations, jobs } from '@/api/endpoints';
import { ApiError, describe } from '@/api/http';
import { STAGE_LABELS, type ChatRequest, type CommittedAnswer, type Conversation, type HistoryItem, type PublicAnswer, type RunMode, type Stage } from '@/api/types';
import { AnswerBody, AnswerFooter, SourcesSheet } from '@/features/answer';
import { exportConversation, openSource } from '@/features/files-io';
import { Header } from '@/features/header';
import { AccountSheet, AttachSheet, ModelSheet, ThreadsSheet } from '@/features/sheets';
import { Tray } from '@/features/tray';
import { useAccess } from '@/state/access';
import { clearHandoff, peekHandoff } from '@/state/handoff';
import { font, radius, size, space, type, useColors } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { Button, IconButton, Press } from '@/ui/press';
import { Appear } from '@/ui/motion';
import { Sheet } from '@/ui/sheet';
import { T } from '@/ui/text';

type Attached = { id: string; title: string };
type Pending = { text: string; stage: Stage | null; documents: Attached[] };
const STOPPED = 'Research stopped.', TIMED_OUT = 'Research exceeded its time limit. Please start a new search.', UNAVAILABLE = 'Research is temporarily unavailable. Please try again later.';

// The accent dot that pulses beside the current stage while an answer is prepared.
function Status({ label }: { label: string }) {
  const c = useColors(), pulse = useState(() => new Animated.Value(1))[0];
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null, live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (!live || reduce) return;
      loop = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 0.35, duration: 700, useNativeDriver: true }), Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true })]));
      loop.start();
    });
    return () => { live = false; loop?.stop(); };
  }, [pulse]);
  return (
    <View accessibilityRole="progressbar" accessibilityLiveRegion="polite" accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: space.small, minHeight: 28 }}>
      <Animated.View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.accent, opacity: pulse }} />
      <T variant="meta" weight="medium" color="textMuted">{label}</T>
    </View>
  );
}
function Question({ text, attachments, onEdit }: { text: string; attachments?: Attached[]; onEdit?(): void }) {
  const c = useColors();
  return (
    <View style={{ alignItems: 'flex-end', gap: space.tight }}>
      <View style={{ maxWidth: '86%', paddingVertical: 10, paddingHorizontal: space.base, borderRadius: radius.bubble, backgroundColor: c.surface }}>
        <T variant="bubble" selectable>{text}</T>
      </View>
      {!!attachments?.length && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: space.tight }}>
          {attachments.map(file => (
            <View key={file.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.tight, height: 28, paddingHorizontal: 10, borderRadius: radius.pill, backgroundColor: c.surface }}>
              <Icon name="file" size={14} color={c.textMuted} /><T variant="meta" weight="medium" color="textSoft" numberOfLines={1} style={{ maxWidth: 180 }}>{file.title}</T>
            </View>
          ))}
        </View>
      )}
      {onEdit && <IconButton icon="edit" label="Edit and resend" dimension={32} iconSize={16} onPress={onEdit} />}
    </View>
  );
}

export default function Thread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors(), insets = useSafeAreaInsets(), router = useRouter(), access = useAccess();
  const [conversation, setConversation] = useState<Conversation | null>(null), [messages, setMessages] = useState<HistoryItem[]>([]), [before, setBefore] = useState<number | null>(null);
  const [loadError, setLoadError] = useState(''), [loadingOlder, setLoadingOlder] = useState(false);
  const [text, setText] = useState(''), [attached, setAttached] = useState<Attached[]>([]);
  // A question typed on the home screen arrives with the navigation and starts straight away.
  const [handoff] = useState(() => peekHandoff(id));
  const [pending, setPending] = useState<Pending | null>(handoff ? { text: handoff.text, stage: null, documents: handoff.documents } : null), [failed, setFailed] = useState<{ message: string; text: string; documents: Attached[] } | null>(null);
  const [sheet, setSheet] = useState<'threads' | 'account' | 'model' | 'attach' | 'menu' | 'retry' | null>(null), [sources, setSources] = useState<PublicAnswer | null>(null);
  const revision = useRef(0), run = useRef<{ id: string | null; controller: AbortController } | null>(null), retryText = useRef(''), scroll = useRef<ScrollViewInstance>(null), started = useRef(false);

  const load = useCallback(async () => {
    try {
      const result = await conversations.open(id);
      setConversation(result.conversation); setMessages(result.messages); setBefore(result.nextBefore); setLoadError('');
      revision.current = Math.max(revision.current, result.conversation.revision);
      return result.conversation;
    } catch (failure) { setLoadError(failure instanceof ApiError && failure.status === 404 ? 'This conversation is no longer available.' : describe(failure)); return null; }
  }, [id]);

  const ask = useCallback(async (question: string, mode: RunMode, modelKey: string, documents: Attached[]) => {
    const controller = new AbortController();
    run.current = { id: null, controller };
    setFailed(null); setPending({ text: question, stage: null, documents });
    const request: ChatRequest = { conversationId: id, clientRequestId: Crypto.randomUUID(), expectedRevision: revision.current, message: { text: question }, mode, modelKey, ...(documents.length ? { documentIds: documents.map(file => file.id) } : {}) };
    const events = { onRun: (runId: string, next: number) => { if (run.current) run.current.id = runId; revision.current = Math.max(revision.current, next); }, onStage: (stage: Stage) => setPending(current => current && { ...current, stage }) };
    let answer: CommittedAnswer | null = null, problem = '';
    try { answer = await runQuestion(request, events, controller.signal); }
    catch (failure) {
      problem = failure instanceof ApiError ? failure.message : failure instanceof Error && failure.message && !controller.signal.aborted ? failure.message : '';
      // The run may have finished on the server even though the connection did not: ask for its saved state.
      const runId = run.current?.id;
      if (runId && !(failure instanceof ApiError)) {
        const state = await recoverRun(runId, stage => setPending(current => current && { ...current, stage }), new AbortController().signal);
        if (state?.answer) answer = state.answer;
        else problem = state?.terminalReason === 'CANCELLED' ? STOPPED : state?.terminalReason === 'TIMED_OUT' ? TIMED_OUT : problem || UNAVAILABLE;
      } else if (!problem) problem = controller.signal.aborted ? STOPPED : describe(failure);
    }
    run.current = null;
    if (answer) revision.current = Math.max(revision.current, answer.revision);
    // The server holds the truth about what was saved: reload instead of guessing message ids.
    await load();
    setPending(null);
    if (!answer) setFailed({ message: problem, text: question, documents });
    access.refresh(); access.refreshRecents();
  }, [id, load, access]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    clearHandoff();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading the conversation on arrival is the effect's purpose
    if (handoff) { void load().then(found => { if (found) void ask(handoff.text, handoff.mode, handoff.modelKey, handoff.documents); else setPending(null); }); }
    else void load();
  }, [handoff, load, ask]);
  useEffect(() => { const timer = setTimeout(() => scroll.current?.scrollToEnd({ animated: false }), 60); return () => clearTimeout(timer); }, [messages.length, pending?.stage, pending?.text, failed]);

  async function submit() {
    const question = text.trim();
    if (!question || pending) return;
    if (access.mode === 'DEEP') {
      try { const jobId = await jobs.start(question, Crypto.randomUUID(), deviceLocale()); setText(''); router.push({ pathname: '/research/[id]', params: { id: jobId } }); }
      catch (failure) { setFailed({ message: describe(failure), text: question, documents: [] }); }
      return;
    }
    if (!access.model) return;
    const documents = attached;
    setText(''); setAttached([]);
    await ask(question, access.mode, access.model.key, documents);
  }
  async function stop() {
    const current = run.current;
    if (!current) return;
    if (current.id) await cancelRun(current.id).catch(() => {});
    current.controller.abort();
  }
  async function older() {
    if (before === null || loadingOlder) return;
    setLoadingOlder(true);
    try { const page = await conversations.older(id, before); setMessages(current => [...page.items.filter(item => !current.some(existing => existing.id === item.id)), ...current]); setBefore(page.nextBefore); } catch { /* The button stays for another try. */ }
    setLoadingOlder(false);
  }
  const questionBefore = (index: number) => { for (let at = index - 1; at >= 0; at -= 1) if (messages[at].role === 'USER') return messages[at]; return null; };
  const lastSaved = messages.at(-1);
  // After a failed run the question is already in the saved history; avoid showing it twice.
  const showPendingQuestion = pending && !(lastSaved?.role === 'USER' && lastSaved.parts[0]?.text === pending.text);

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.page }}>
      <Header left={<IconButton icon="threads" label="Open threads" onPress={() => setSheet('threads')} />} title={conversation?.title ?? ''}
        right={<>
          {conversation?.memoryEnabled === false && <View accessibilityLabel="Temporary chat" style={{ marginRight: space.tight }}><Icon name="clock" size={18} color={c.textMuted} /></View>}
          <IconButton icon="compose" label="New thread" onPress={() => router.dismissTo('/')} />
          <IconButton icon="more" label="Conversation actions" disabled={!conversation} onPress={() => setSheet('menu')} />
        </>} />
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: space.page, paddingTop: space.base, paddingBottom: space.block }}>
        <View style={{ width: '100%', maxWidth: size.measure, alignSelf: 'center', gap: space.block }}>
          {!conversation && !loadError && <ActivityIndicator color={c.textMuted} style={{ marginTop: space.turn }} />}
          {!!loadError && <View style={{ gap: space.medium, marginTop: space.turn }}><T color="textSoft">{loadError}</T><Button label="Try again" icon="retry" onPress={() => void load()} /></View>}
          {before !== null && <Button kind="quiet" label={loadingOlder ? 'Loading…' : 'Load earlier messages'} disabled={loadingOlder} onPress={() => void older()} style={{ alignSelf: 'center' }} />}
          {messages.map((message, index) => message.role === 'USER'
            ? <Question key={message.id} text={message.parts[0]?.text ?? ''} attachments={message.attachments} onEdit={pending ? undefined : () => { setText(message.parts[0]?.text ?? ''); setAttached(message.attachments ?? []); }} />
            : message.answer && (
              <Appear key={message.id} style={{ gap: space.medium }}>
                <AnswerBody answer={message.answer} onSource={source => void openSource(source).catch(() => {})} />
                <AnswerFooter messageId={message.id} answer={message.answer} text={message.parts[0]?.text ?? ''} onSources={() => setSources(message.answer ?? null)}
                  onRetry={pending || !questionBefore(index) ? undefined : () => { retryText.current = questionBefore(index)?.parts[0]?.text ?? ''; setSheet('retry'); }} />
              </Appear>
            ))}
          {showPendingQuestion && <Appear><Question text={pending.text} attachments={pending.documents} /></Appear>}
          {pending && <Appear key={pending.stage ?? 'start'} rise={4}><Status label={pending.stage ? STAGE_LABELS[pending.stage] : 'Checking request'} /></Appear>}
          {failed && !pending && (
            <Appear accessibilityRole="alert" style={{ gap: space.medium, padding: space.base, borderRadius: radius.field, backgroundColor: c.dangerTint }}>
              <T color="danger" weight="medium">{failed.message}</T>
              {failed.message !== TIMED_OUT && access.model && <Button label="Try again" icon="retry" onPress={() => void ask(failed.text, access.mode === 'DEEP' ? 'FAST' : access.mode, access.model!.key, failed.documents)} />}
            </Appear>
          )}
        </View>
      </ScrollView>
      <View style={{ paddingBottom: insets.bottom }}>
        <Tray text={text} onText={setText} onSubmit={() => void submit()} pending={!!pending} onStop={() => void stop()} compact placeholder="Ask another question…" onModel={() => setSheet('model')}
          attached={attached} onDetach={file => setAttached(current => current.filter(item => item.id !== file))} onAttach={() => setSheet('attach')} />
      </View>
      <ThreadsSheet open={sheet === 'threads'} onClose={() => setSheet(null)} current={id} onAccount={() => setSheet('account')} />
      <AccountSheet open={sheet === 'account'} onClose={() => setSheet(null)} />
      <ModelSheet open={sheet === 'model'} onClose={() => setSheet(null)} />
      <ModelSheet open={sheet === 'retry'} onClose={() => setSheet(null)} onPick={key => { if (retryText.current) void ask(retryText.current, access.mode === 'DEEP' ? 'FAST' : access.mode, key, []); }} />
      <AttachSheet open={sheet === 'attach'} onClose={() => setSheet(null)} chosen={attached} onChosen={setAttached} />
      <SourcesSheet answer={sources} onClose={() => setSources(null)} />
      {conversation && <ConversationMenu open={sheet === 'menu'} onClose={() => setSheet(null)} conversation={conversation} busy={!!pending}
        onChanged={next => { setConversation(next); revision.current = Math.max(revision.current, next.revision); access.refreshRecents(); }}
        onDeleted={() => { access.refreshRecents(); router.dismissTo('/'); }} />}
    </KeyboardAvoidingView>
  );
}

// Rename, pin, export and delete, in a tray-coloured sheet like Prism's menus.
type MenuProps = { onClose(): void; conversation: Conversation; busy: boolean; onChanged(next: Conversation): void; onDeleted(): void };
function ConversationMenu({ open, ...rest }: MenuProps & { open: boolean }) {
  // The body mounts with the sheet, so it starts from the menu each time it opens.
  return <Sheet open={open} onClose={rest.onClose} label="Conversation actions" inset><MenuBody {...rest} /></Sheet>;
}
function MenuBody({ onClose, conversation, busy, onChanged, onDeleted }: MenuProps) {
  const c = useColors();
  const [view, setView] = useState<'menu' | 'rename' | 'delete'>('menu'), [title, setTitle] = useState(conversation.title), [error, setError] = useState(''), [working, setWorking] = useState(false);
  async function act(work: () => Promise<void>) { setWorking(true); setError(''); try { await work(); } catch (failure) { setError(describe(failure)); } setWorking(false); }
  const row = (icon: IconName, label: string, onPress: () => void, disabled = false) => (
    <Press scale={false} accessibilityRole="button" disabled={disabled || working} onPress={onPress}
      style={{ minHeight: size.tap, flexDirection: 'row', alignItems: 'center', gap: space.medium, paddingHorizontal: space.medium, borderRadius: radius.field, opacity: disabled ? 0.5 : 1 }} pressedStyle={{ backgroundColor: c.trayRaised }}>
      <Icon name={icon} size={size.iconSmall} color={c.traySoft} /><T weight="medium" color="onTray">{label}</T>
    </Press>
  );
  const pinned = !!conversation.pinnedAt;
  return (
      <View style={{ padding: space.small, gap: space.hair }}>
        {view === 'menu' && <>
          {row('edit', 'Rename', () => setView('rename'), busy)}
          {row('pin', pinned ? 'Unpin' : 'Pin', () => void act(async () => { onChanged(await conversations.pin(conversation.id, !pinned)); onClose(); }))}
          {Platform.OS !== 'web' && row('upload', 'Export', () => void act(async () => { await exportConversation(conversation.id); onClose(); }))}
          {row('trash', 'Delete', () => setView('delete'))}
        </>}
        {view === 'rename' && <View style={{ gap: space.medium, padding: space.small }}>
          <T variant="meta" weight="strong" color="traySoft">Rename conversation</T>
          <TextInput accessibilityLabel="Conversation title" autoFocus value={title} onChangeText={setTitle} maxLength={160} returnKeyType="done" selectionColor={c.accent} placeholderTextColor={c.traySoft}
            style={{ minHeight: size.control, paddingHorizontal: space.base, borderRadius: radius.field, backgroundColor: c.trayRaised, color: c.onTray, fontFamily: font.regular, fontSize: type.row[0] }} />
          <View style={{ flexDirection: 'row', gap: space.small }}>
            <Button kind="main" label={working ? 'Saving…' : 'Save'} disabled={working || !title.trim() || title.trim() === conversation.title}
              onPress={() => void act(async () => { onChanged(await conversations.rename(conversation.id, title.trim(), conversation.revision)); onClose(); })} />
            <Press accessibilityRole="button" onPress={() => setView('menu')} style={{ minHeight: size.tap, justifyContent: 'center', paddingHorizontal: space.base }}><T weight="strong" color="onTray">Cancel</T></Press>
          </View>
        </View>}
        {view === 'delete' && <View style={{ gap: space.medium, padding: space.small }}>
          <T weight="strong" color="onTray">Delete this conversation?</T>
          <T variant="meta" color="traySoft">“{conversation.title}” and its answers will be removed. This can’t be undone.</T>
          <View style={{ flexDirection: 'row', gap: space.small }}>
            <Button kind="main" label={working ? 'Deleting…' : 'Delete'} disabled={working} onPress={() => void act(async () => { await conversations.remove(conversation.id); onClose(); onDeleted(); })} />
            <Press accessibilityRole="button" onPress={() => setView('menu')} style={{ minHeight: size.tap, justifyContent: 'center', paddingHorizontal: space.base }}><T weight="strong" color="onTray">Cancel</T></Press>
          </View>
        </View>}
        {!!error && <T variant="meta" color="accent" accessibilityLiveRegion="polite" style={{ paddingHorizontal: space.medium, paddingVertical: space.tight }}>{error}</T>}
      </View>
  );
}
