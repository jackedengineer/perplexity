import { Text, type TextProps } from 'react-native';
import { font, type, useColors, type Palette } from '@/theme';

type Variant = keyof typeof type;
type Weight = 'regular' | 'medium' | 'strong' | 'bold';
type Props = TextProps & { variant?: Variant; weight?: Weight; color?: keyof Palette | (string & {}) };

// Every piece of text goes through here so size, line height and family always come as a set.
export function T({ variant = 'ui', weight, color = 'text', style, ...rest }: Props) {
  const colors = useColors();
  const [fontSize, lineHeight] = type[variant];
  const family = variant === 'display' ? font.display : variant === 'code' ? font.code
    : font[weight ?? (variant === 'heading' || variant === 'title' || variant === 'lead' ? 'strong' : 'regular')];
  const letterSpacing = variant === 'display' ? -0.5 : variant === 'body' || variant === 'bubble' ? -0.1 : variant === 'heading' ? -0.2 : 0;
  const resolved = color in colors ? colors[color as keyof Palette] : color;
  return <Text {...rest} style={[{ fontFamily: family, fontSize, lineHeight, letterSpacing, color: resolved }, style]} />;
}
