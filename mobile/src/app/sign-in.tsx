import { useState } from 'react';
import { Linking, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { signInWithGoogle } from '@/api/auth';
import { API_URL } from '@/api/config';
import { space, useColors } from '@/theme';
import { Icon } from '@/ui/icon';
import { Button, Press } from '@/ui/press';
import { T } from '@/ui/text';

export default function SignIn() {
  const c = useColors(), insets = useSafeAreaInsets();
  const [pending, setPending] = useState(false), [error, setError] = useState('');
  async function start() {
    setPending(true); setError('');
    try {
      const result = await signInWithGoogle();
      if (result.error) setError('Google sign-in is unavailable. Please try again.');
    } catch { setError('Google sign-in is unavailable. Please try again.'); }
    setPending(false);
  }
  return (
    <View style={{ flex: 1, backgroundColor: c.page, paddingTop: insets.top, paddingBottom: insets.bottom + space.base, paddingHorizontal: space.page }}>
      <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <Icon name="mark" size={20} color={c.text} /><T weight="strong">Prism</T>
      </View>
      <View style={{ flex: 1, justifyContent: 'flex-end', paddingBottom: space.block }}>
        <T variant="display" style={{ maxWidth: 320 }}>A little space to think.</T>
        <T color="textSoft" style={{ marginTop: space.small, maxWidth: 384 }}>Start a conversation. Follow an idea. Find something worth knowing.</T>
      </View>
      <Button kind="ink" wide label={pending ? 'Opening Google…' : 'Continue with Google'} disabled={pending} onPress={() => void start()} />
      <T variant="meta" color="danger" accessibilityLiveRegion="polite" style={{ minHeight: 18, marginTop: space.small }}>{error}</T>
      <T variant="meta" color="textMuted" style={{ marginTop: space.tight }}>Your conversations are private to your account.</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.base, marginTop: space.medium }}>
        {[['Privacy', '/privacy'], ['Terms', '/terms'], ['Contact', '/contact']].map(([label, path]) => (
          <Press key={path} scale={false} accessibilityRole="link" onPress={() => void Linking.openURL(API_URL + path)} style={{ minHeight: 32, justifyContent: 'center' }}>
            <T variant="meta" color="textMuted" style={{ textDecorationLine: 'underline' }}>{label}</T>
          </Press>
        ))}
      </View>
    </View>
  );
}
