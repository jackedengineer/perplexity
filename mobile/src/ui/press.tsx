import { type ReactNode, useState } from 'react';
import { Animated, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { motion, radius, size, space, useColors } from '@/theme';
import { Icon, type IconName } from './icon';
import { T } from './text';

type PressProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>; pressedStyle?: StyleProp<ViewStyle>; children?: ReactNode; scale?: boolean;
};
// Feedback lands on touch-down: a small scale and, where given, a pressed fill.
export function Press({ style, pressedStyle, children, scale = true, disabled, onPressIn, onPressOut, ...rest }: PressProps) {
  const value = useState(() => new Animated.Value(1))[0];
  const to = (next: number) => Animated.timing(value, { toValue: next, duration: motion.press, useNativeDriver: true }).start();
  return (
    <Pressable {...rest} disabled={disabled}
      onPressIn={event => { if (scale) to(motion.pressScale); onPressIn?.(event); }}
      onPressOut={event => { if (scale) to(1); onPressOut?.(event); }}>
      {({ pressed }) => <Animated.View style={[style, pressed && pressedStyle, { transform: [{ scale: value }] }]}>{children}</Animated.View>}
    </Pressable>
  );
}

type ButtonProps = Omit<PressProps, 'children'> & { label: string; kind?: 'surface' | 'main' | 'ink' | 'quiet' | 'danger'; icon?: IconName; wide?: boolean };
export function Button({ label, kind = 'surface', icon, wide, disabled, style, ...rest }: ButtonProps) {
  const c = useColors();
  const fill = { surface: c.surface, main: c.accent, ink: c.text, quiet: 'transparent', danger: c.dangerTint }[kind];
  const ink = disabled ? c.textMuted : { surface: c.text, main: c.onAccent, ink: c.page, quiet: c.text, danger: c.danger }[kind];
  return (
    <Press {...rest} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
      style={[{ minHeight: size.tap, paddingHorizontal: 18, paddingVertical: space.small, borderRadius: radius.pill, backgroundColor: disabled && kind !== 'quiet' ? c.surface : fill,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.small, alignSelf: wide ? 'stretch' : 'flex-start' }, style]}
      pressedStyle={kind === 'surface' || kind === 'quiet' ? { backgroundColor: c.surfaceStrong } : kind === 'main' ? { backgroundColor: c.accentPressed } : undefined}>
      {icon && <Icon name={icon} size={size.iconSmall} color={ink} />}
      <T weight="strong" color={ink}>{label}</T>
    </Press>
  );
}

type IconButtonProps = Omit<PressProps, 'children'> & { icon: IconName; label: string; color?: string; fill?: string; pressedFill?: string; dimension?: number; iconSize?: number };
export function IconButton({ icon, label, color, fill = 'transparent', pressedFill, dimension = size.tap, iconSize = size.icon, style, ...rest }: IconButtonProps) {
  const c = useColors();
  return (
    <Press {...rest} accessibilityRole="button" accessibilityLabel={label} hitSlop={dimension < size.tap ? (size.tap - dimension) / 2 : undefined}
      style={[{ width: dimension, height: dimension, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center', backgroundColor: fill }, style]}
      pressedStyle={{ backgroundColor: pressedFill ?? c.surfaceStrong }}>
      <Icon name={icon} size={iconSize} color={color ?? c.textSoft} />
    </Press>
  );
}
