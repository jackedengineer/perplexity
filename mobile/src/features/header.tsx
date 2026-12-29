import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { size, space, useColors } from '@/theme';
import { Icon } from '@/ui/icon';
import { IconButton } from '@/ui/press';
import { T } from '@/ui/text';

// The 52pt top bar: one control on the left, a quiet title, actions on the right.
export function Header({ left, title, brand, right }: { left?: ReactNode; title?: string; brand?: boolean; right?: ReactNode }) {
  const c = useColors(), insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: c.page }}>
      <View style={{ height: size.header, flexDirection: 'row', alignItems: 'center', gap: space.tight, paddingHorizontal: space.small }}>
        {left}
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: space.tight }}>
          {brand && <Icon name="mark" size={20} color={c.text} />}
          {brand ? <T weight="strong">Prism</T> : <T variant="meta" weight="strong" color="textMuted" numberOfLines={1} accessibilityRole="header" style={{ flexShrink: 1 }}>{title}</T>}
        </View>
        {right}
      </View>
    </View>
  );
}
export function BackButton({ onPress }: { onPress(): void }) {
  return <IconButton icon="back" label="Back" onPress={onPress} />;
}
// Shared frame for the secondary screens (chats, files, memory, plan).
export function Page({ title, onBack, right, children }: { title: string; onBack(): void; right?: ReactNode; children: ReactNode }) {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <Header left={<BackButton onPress={onBack} />} title={title} right={right} />
      {children}
    </View>
  );
}
