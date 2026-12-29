import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { motion, radius, size, space, useColors } from '@/theme';

const ease = Easing.bezier(0.23, 1, 0.32, 1);
type Props = { open: boolean; onClose: () => void; children: ReactNode; label: string; tone?: 'tray' | 'page' | 'raised'; full?: boolean; inset?: boolean };

// A sheet rises from the bottom over a scrim. "tray" sheets wear the inverted tray colours, like
// Prism's menus; "page" sheets hold longer content. `inset` floats the sheet clear of the edges.
export function Sheet({ open, onClose, children, label, tone = 'tray', full, inset }: Props) {
  const c = useColors(), insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(open);
  const progress = useState(() => new Animated.Value(0))[0];
  // Opening mounts the sheet at once; closing keeps it mounted until the exit has played.
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (cancelled) return;
      Animated.timing(progress, { toValue: open ? 1 : 0, duration: reduce ? 0 : open ? motion.panel : motion.exit, easing: ease, useNativeDriver: true })
        .start(({ finished }) => { if (finished && !open) setMounted(false); });
    });
    return () => { cancelled = true; };
  }, [open, progress]);
  if (!mounted) return null;
  const fill = tone === 'tray' ? c.tray : tone === 'page' ? c.page : c.raised;
  return (
    <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <Animated.View style={[styles.fill, { backgroundColor: c.scrim, opacity: progress }]}>
          <Pressable style={styles.fill} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
        </Animated.View>
        <Animated.View accessibilityViewIsModal accessibilityLabel={label}
          style={[inset ? { marginHorizontal: size.trayEdge, marginBottom: size.trayEdge + insets.bottom, borderRadius: radius.tray }
            : { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingBottom: insets.bottom },
            full && { flex: 1, marginTop: insets.top + size.trayRow }, !full && { maxHeight: '86%' },
            { backgroundColor: fill, overflow: 'hidden', opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}>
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
