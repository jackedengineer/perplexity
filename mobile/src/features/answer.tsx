import * as Clipboard from 'expo-clipboard';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { describe } from '@/api/http';
import { feedback as feedbackApi } from '@/api/endpoints';
import type { AnswerNode, Feedback, PublicAnswer, Source } from '@/api/types';
import { openSource } from './files-io';
import { font, radius, space, type, useColors } from '@/theme';
import { IconButton, Press } from '@/ui/press';
import { Sheet, SheetGrabber } from '@/ui/sheet';
import { T } from '@/ui/text';

export const sourceLabel = (source: Source) => source.contentKind === 'DOCUMENT_PAGE' ? source.title.replace(/, page (\d+)$/u, ' · p. $1') : source.domain.replace(/\.(com|org|gov|edu)$/u, '');

// The server sends each answer already parsed into a small tree, so the app renders that tree
// directly instead of interpreting markdown.
function Inline({ nodes, sources, onSource }: { nodes: AnswerNode[]; sources: Source[]; onSource(source: Source): void }): ReactNode {
  const c = useColors();
  return nodes.map((node, index) => {
    if (node.type === 'text') return <Fragment key={index}>{node.text?.replace(/\n/gu, ' ')}</Fragment>;
    if (node.type === 'strong') return <Text key={index} style={{ fontFamily: font.strong }}><Inline nodes={node.children ?? []} sources={sources} onSource={onSource} /></Text>;
    if (node.type === 'emphasis') return <Text key={index} style={{ fontStyle: 'italic' }}><Inline nodes={node.children ?? []} sources={sources} onSource={onSource} /></Text>;
    if (node.type === 'inlineCode') return <Text key={index} style={{ fontFamily: font.code, fontSize: type.code[0], backgroundColor: c.codeFill }}>{node.text}</Text>;
    if (node.type === 'break') return <Fragment key={index}>{'\n'}</Fragment>;
    if (node.type === 'citation') {
      const source = sources.find(item => item.number === node.number);
      if (!source) return null;
      return <Text key={index} accessibilityRole="link" accessibilityLabel={`Source ${source.number}: ${source.title}`} onPress={() => onSource(source)} suppressHighlighting
        style={{ fontFamily: font.strong, fontSize: 12, color: c.textSoft, backgroundColor: c.surface }}>{` ${sourceLabel(source)} `}</Text>;
    }
    return null;
  });
}
function Block({ node, sources, onSource }: { node: AnswerNode; sources: Source[]; onSource(source: Source): void }) {
  const c = useColors(), children = node.children ?? [];
  const inline = <Inline nodes={children} sources={sources} onSource={onSource} />;
  if (node.type === 'paragraph') return <T variant="body" selectable>{inline}</T>;
  if (node.type === 'heading') return <T variant={(node.depth ?? 2) <= 2 ? 'lead' : 'heading'} accessibilityRole="header" selectable style={{ marginTop: space.small }}>{inline}</T>;
  if (node.type === 'blockquote') return <View style={{ borderLeftWidth: 2, borderLeftColor: c.lineStrong, paddingLeft: space.base, gap: space.medium }}>{children.map((child, index) => <Block key={index} node={child} sources={sources} onSource={onSource} />)}</View>;
  if (node.type === 'code') return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ borderRadius: radius.field, backgroundColor: c.codeFill }} contentContainerStyle={{ padding: space.base }}>
      <T variant="code" selectable>{node.text}</T>
    </ScrollView>
  );
  if (node.type === 'thematicBreak') return <View style={{ height: 1, backgroundColor: c.line, marginVertical: space.small }} />;
  if (node.type === 'list') return (
    <View style={{ gap: space.small }}>
      {children.map((item, index) => (
        <View key={index} style={{ flexDirection: 'row', gap: space.small }}>
          <T variant="body" color="textMuted" style={{ minWidth: 20, textAlign: node.ordered ? 'right' : 'center' }}>{node.ordered ? `${(node.start ?? 1) + index}.` : '•'}</T>
          <View style={{ flex: 1, gap: space.small }}>{(item.children ?? []).map((child, inner) => <Block key={inner} node={child} sources={sources} onSource={onSource} />)}</View>
        </View>
      ))}
    </View>
  );
  return null;
}
export function AnswerBody({ answer, onSource }: { answer: PublicAnswer; onSource(source: Source): void }) {
  return <View style={{ gap: space.base }}>{answer.document.map((node, index) => <Block key={index} node={node} sources={answer.sources} onSource={onSource} />)}</View>;
}

const REASONS: { key: NonNullable<Feedback['reason']>; label: string }[] = [
  { key: 'MISSING_EVIDENCE', label: 'Missing evidence' }, { key: 'WRONG_INTERPRETATION', label: 'Misread my question' }, { key: 'FALSE_REFUSAL', label: 'Should have answered' },
];
// Receipt on the left, actions on the right, one row under each answer.
export function AnswerFooter({ messageId, answer, text, onSources, onRetry }: { messageId: string; answer: PublicAnswer; text: string; onSources(): void; onRetry?(): void }) {
  const c = useColors();
  const [state, setState] = useState<Feedback | null>(null), [copied, setCopied] = useState(false), [asking, setAsking] = useState(false), [error, setError] = useState('');
  useEffect(() => { let live = true; feedbackApi.read(messageId).then(value => { if (live) setState(value); }, () => {}); return () => { live = false; }; }, [messageId]);
  async function rate(rating: 'HELPFUL' | 'NOT_HELPFUL', reason: Feedback['reason']) {
    setError('');
    try { setState(await feedbackApi.send(messageId, rating, reason, state?.version ?? 0)); setAsking(false); }
    catch (failure) { setError(describe(failure)); feedbackApi.read(messageId).then(setState, () => {}); }
  }
  const count = answer.sources.length + (answer.additionalSources?.length ?? 0);
  const receipt = answer.kind === 'CHAT' ? 'No web search' : answer.kind === 'CLARIFICATION' ? 'Needs a detail' : answer.kind === 'NO_EVIDENCE' ? 'No sources found' : `Web · ${answer.sources.length} ${answer.sources.length === 1 ? 'source' : 'sources'} used`;
  return (
    <View style={{ gap: space.small }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 36 }}>
        <T variant="meta" color="textMuted" style={{ flex: 1 }}>{receipt}</T>
        <IconButton icon={copied ? 'check' : 'copy'} label={copied ? 'Copied' : 'Copy answer'} dimension={36} iconSize={18} onPress={() => { void Clipboard.setStringAsync(text); setCopied(true); setTimeout(() => setCopied(false), 1600); }} />
        {count > 0 && <IconButton icon="link" label={`Sources, ${count}`} dimension={36} iconSize={18} onPress={onSources} />}
        {onRetry && <IconButton icon="retry" label="Try another model" dimension={36} iconSize={18} onPress={onRetry} />}
        <IconButton icon="thumbUp" label="Helpful" dimension={36} iconSize={18} color={state?.rating === 'HELPFUL' ? c.text : undefined} fill={state?.rating === 'HELPFUL' ? c.surface : undefined} onPress={() => void rate('HELPFUL', null)} />
        <IconButton icon="thumbDown" label="Not helpful" dimension={36} iconSize={18} color={state?.rating === 'NOT_HELPFUL' ? c.text : undefined} fill={state?.rating === 'NOT_HELPFUL' ? c.surface : undefined} onPress={() => setAsking(true)} />
      </View>
      {asking && (
        <View accessibilityLabel="What went wrong?" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.small }}>
          {REASONS.map(reason => (
            <Press key={reason.key} accessibilityRole="button" onPress={() => void rate('NOT_HELPFUL', reason.key)} style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: c.surface }} pressedStyle={{ backgroundColor: c.surfaceStrong }}>
              <T variant="meta" weight="strong">{reason.label}</T>
            </Press>
          ))}
        </View>
      )}
      {!!error && <T variant="meta" color="danger" accessibilityLiveRegion="polite">{error}</T>}
    </View>
  );
}

export function SourcesSheet({ answer, onClose }: { answer: PublicAnswer | null; onClose(): void }) {
  const c = useColors();
  const row = (source: Source, retrieved: boolean) => (
    <Press key={source.sourceId + source.url} scale={false} accessibilityRole="link" onPress={() => void openSource(source).catch(() => {})}
      style={{ flexDirection: 'row', gap: space.medium, padding: space.medium, borderRadius: radius.field }} pressedStyle={{ backgroundColor: c.surface }}>
      <View style={{ minWidth: 24, height: 24, paddingHorizontal: 6, borderRadius: radius.mark, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface }}>
        <T variant="meta" weight="strong" color="textSoft">{retrieved ? '·' : source.number}</T>
      </View>
      <View style={{ flex: 1 }}>
        <T weight="strong" numberOfLines={2}>{source.title}</T>
        <T variant="meta" color="textMuted" numberOfLines={1}>{source.domain}{retrieved ? ' · Retrieved' : ''}</T>
      </View>
    </Press>
  );
  return (
    <Sheet open={!!answer} onClose={onClose} label="Sources" tone="raised">
      <SheetGrabber />
      <T variant="heading" accessibilityRole="header" style={{ paddingHorizontal: space.page, paddingTop: space.medium, paddingBottom: space.small }}>Sources</T>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.small, paddingBottom: space.base }}>
        {answer?.sources.map(source => row(source, false))}
        {answer?.additionalSources?.map(source => row(source, true))}
      </ScrollView>
    </Sheet>
  );
}
