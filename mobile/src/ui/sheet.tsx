import { useEffect, useState, type ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { motion, radius, size, space, useColors } from '@/theme';
import { easeOut, easeSheet, useReduceMotion } from './motion';

type Props = { open: boolean; onClose: () => void; children: ReactNode; label: string; tone?: 'tray' | 'page' | 'raised'; full?: boolean; inset?: boolean };

// A sheet rises from the bottom over a scrim. "tray" sheets wear the inverted tray colours, like
// Prism's menus; "page" sheets hold longer content. `inset` floats the sheet clear of the edges.
export function Sheet({ open, onClose, children, label, tone = 'tray', full, inset }: Props) {
  const c = useColors(), insets = useSafeAreaInsets(), reduce = useReduceMotion(), screen = useWindowDimensions().height;
  const [mounted, setMounted] = useState(open);
  // The sheet's own height, known after its first layout. Until then it waits out of sight.
  const [height, setHeight] = useState(0);
  const progress = useState(() => new Animated.Value(0))[0];
  // Opening mounts the sheet at once; closing keeps it mounted until the exit has played.
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    if (open && !height) return;
    Animated.timing(progress, { toValue: open ? 1 : 0, duration: reduce ? motion.exit : open ? motion.sheet : motion.sheetExit, easing: open ? easeSheet : easeOut, useNativeDriver: true })
      .start(({ finished }) => { if (finished && !open) { setMounted(false); setHeight(0); } });
  }, [open, height, reduce, progress]);
  if (!mounted) return null;
  const fill = tone === 'tray' ? c.tray : tone === 'page' ? c.page : c.raised;
  // It travels its own height plus the gap beneath it, so it leaves the way it came in.
  const travel = reduce ? 0 : (height || screen) + (inset ? size.trayEdge + insets.bottom : 0);
  return (
    <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <Animated.View style={[styles.fill, { backgroundColor: c.scrim, opacity: progress }]}>
          <Pressable style={styles.fill} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
        </Animated.View>
        <Animated.View accessibilityViewIsModal accessibilityLabel={label} onLayout={event => setHeight(event.nativeEvent.layout.height)}
          style={[inset ? { marginHorizontal: size.trayEdge, marginBottom: size.trayEdge + insets.bottom, borderRadius: radius.tray }
            : { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingBottom: insets.bottom },
            full && { flex: 1, marginTop: insets.top + size.trayRow }, !full && { maxHeight: '86%' },
            { backgroundColor: fill, overflow: 'hidden', opacity: reduce ? progress : height ? 1 : 0,
              transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [travel, 0] }) }] }]}>
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
export function SheetGrabber() {
  const c = useColors();
  return <View style={{ alignItems: 'center', paddingTop: space.small }}><View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: c.surfaceStrong }} /></View>;
}
const styles = StyleSheet.create({ root: { flex: 1, justifyContent: 'flex-end' }, fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } });
