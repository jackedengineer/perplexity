import * as Haptics from 'expo-haptics';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Platform, ScrollView, TextInput, View } from 'react-native';
import type { Mode } from '@/api/types';
import { usageLine, useAccess } from '@/state/access';
import { font, motion, radius, size, space, type, useColors } from '@/theme';
import { Icon } from '@/ui/icon';
import { Appear, easeOut, useReduceMotion } from '@/ui/motion';
import { IconButton, Press } from '@/ui/press';
import { T } from '@/ui/text';

const MODES: { key: Mode; label: string }[] = [{ key: 'FAST', label: 'Web' }, { key: 'CHAT', label: 'Chat' }, { key: 'DEEP', label: 'Deep Research' }];
export const QUESTION_LIMIT = 4000, DEEP_LIMIT = 1000;

// Web, Chat or Deep Research: a three-way toggle set into the top of the tray. A thumb slides to
// the chosen mode.
const TRACK_PAD = 3, TRACK_HEIGHT = 38;
export function ModeSwitch({ disabled }: { disabled?: boolean }) {
  const c = useColors(), { mode, setMode } = useAccess(), reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const at = Math.max(0, MODES.findIndex(item => item.key === mode));
  const position = useState(() => new Animated.Value(at))[0];
  useEffect(() => {
    Animated.timing(position, { toValue: at, duration: reduce ? 0 : motion.slide, easing: easeOut, useNativeDriver: true }).start();
  }, [at, reduce, position]);
  const segment = width ? (width - TRACK_PAD * 2) / MODES.length : 0;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Answer mode" onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', height: TRACK_HEIGHT, marginHorizontal: space.small, marginBottom: space.medium, padding: TRACK_PAD, borderRadius: radius.pill, backgroundColor: c.trayRaised, opacity: disabled ? 0.6 : 1 }}>
      {segment > 0 && (
        <Animated.View style={{ position: 'absolute', top: TRACK_PAD, left: TRACK_PAD, width: segment, height: TRACK_HEIGHT - TRACK_PAD * 2, borderRadius: radius.pill, backgroundColor: c.onTray,
          transform: [{ translateX: position.interpolate({ inputRange: [0, MODES.length - 1], outputRange: [0, segment * (MODES.length - 1)] }) }] }} />
      )}
      {MODES.map(item => {
        const on = item.key === mode;
        return (
          <View key={item.key} style={{ flex: 1 }}><Press scale={false} disabled={disabled} accessibilityRole="radio" accessibilityState={{ selected: on, disabled: !!disabled }}
            onPress={() => { if (on) return; if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {}); setMode(item.key); }}
            hitSlop={{ top: 4, bottom: 4 }} style={{ height: TRACK_HEIGHT - TRACK_PAD * 2, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill }}>
            <T variant="meta" weight="strong" color={on ? 'tray' : 'traySoft'} numberOfLines={1}>{item.label}</T>
          </Press></View>
        );
      })}
    </View>
  );
}

type Props = {
  text: string; onText(text: string): void; onSubmit(): void; pending?: boolean; onStop?(): void; placeholder?: string;
  attached?: { id: string; title: string }[]; onDetach?(id: string): void; onAttach?(): void; onModel(): void; tools?: ReactNode; notice?: ReactNode; compact?: boolean;
};
// The composer: an inverted tray floating 10px clear of the screen edges, as in Prism.
export function Tray({ text, onText, onSubmit, pending, onStop, placeholder = 'Ask anything…', attached = [], onDetach, onAttach, onModel, tools, notice, compact }: Props) {
  const c = useColors(), access = useAccess(), { mode, model, data } = access;
  const limit = mode === 'DEEP' ? DEEP_LIMIT : QUESTION_LIMIT;
  const available = mode === 'DEEP' ? access.deepAvailable : !!model && !!data?.researchAvailable;
  const ready = !pending && available && text.trim().length > 0 && text.length <= limit;
  // Inside a thread the cost line gives way to the conversation, unless there is a problem to report.
  const line = compact && !access.error && available ? '' : usageLine(access);
  return (
    <View style={{ gap: space.small, paddingHorizontal: size.trayEdge, paddingBottom: size.trayEdge, width: '100%', maxWidth: size.trayMax + size.trayEdge * 2, alignSelf: 'center' }}>
      {notice}
      {!!line && <T variant="meta" color="textMuted" numberOfLines={2} style={{ textAlign: 'center', paddingHorizontal: space.small }}>{line}</T>}
      <View style={{ borderRadius: radius.tray, backgroundColor: c.tray, paddingTop: space.small }}>
        <ModeSwitch disabled={pending} />
        {attached.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.small, paddingHorizontal: space.base, paddingBottom: space.small }}>
            {attached.map(file => (
              <Appear key={file.id} rise={4} style={{ flexDirection: 'row', alignItems: 'center', gap: space.tight, maxWidth: 220, height: 32, paddingLeft: space.medium, paddingRight: space.tight, borderRadius: radius.pill, backgroundColor: c.trayRaised }}>
                <T variant="meta" weight="medium" color="onTray" numberOfLines={1} style={{ flexShrink: 1 }}>{file.title}</T>
                <IconButton icon="close" label={`Remove ${file.title}`} dimension={24} iconSize={14} color={c.traySoft} pressedFill={c.trayRaisedStrong} onPress={() => onDetach?.(file.id)} />
              </Appear>
            ))}
          </ScrollView>
        )}
        <TextInput accessibilityLabel="Ask a question" multiline value={text} onChangeText={onText} editable={!pending} maxLength={limit} placeholder={placeholder} placeholderTextColor={c.traySoft}
          selectionColor={c.accent} cursorColor={c.accent} keyboardAppearance="default" textAlignVertical="top"
          style={{ marginHorizontal: 18, marginBottom: 2, minHeight: type.bubble[1] + 4, maxHeight: 168, padding: 0, fontFamily: font.regular, fontSize: type.bubble[0], lineHeight: type.bubble[1], color: c.onTray }} />
        <View style={{ minHeight: size.trayRow, flexDirection: 'row', alignItems: 'center', gap: space.tight, paddingHorizontal: space.small }}>
          {mode !== 'DEEP' && data?.documents && onAttach && <IconButton icon="plus" label="Attach files" color={c.onTray} pressedFill={c.trayRaised} disabled={pending} onPress={onAttach} />}
          {tools}
          <View style={{ flex: 1 }} />
          {mode !== 'DEEP' && (
            <Press accessibilityRole="button" accessibilityLabel={`Model: ${model?.name ?? 'unavailable'}`} disabled={pending || !model} onPress={onModel}
              style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: space.tight, height: 36, paddingLeft: 14, paddingRight: 10, borderRadius: radius.pill, backgroundColor: c.trayRaised }} pressedStyle={{ backgroundColor: c.trayRaisedStrong }}>
              <T variant="meta" weight="strong" color="onTray" numberOfLines={1} style={{ flexShrink: 1 }}>{model?.name ?? 'Unavailable'}</T>
              <Icon name="updown" size={14} color={c.traySoft} />
            </Press>
          )}
          {pending && onStop
            ? <Press accessibilityRole="button" accessibilityLabel="Stop research" onPress={onStop} style={{ width: 40, height: 40, marginHorizontal: 2, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center', backgroundColor: c.onTray }}><Icon name="stop" size={16} color={c.tray} /></Press>
            : <Press accessibilityRole="button" accessibilityLabel="Submit question" accessibilityState={{ disabled: !ready }} disabled={!ready} onPress={onSubmit}
                style={{ width: 40, height: 40, marginHorizontal: 2, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center', backgroundColor: ready ? c.accent : c.trayRaised }} pressedStyle={{ backgroundColor: c.accentPressed }}>
                <Icon name="send" size={20} color={ready ? c.onAccent : c.traySoft} />
              </Press>}
        </View>
      </View>
    </View>
  );
}
