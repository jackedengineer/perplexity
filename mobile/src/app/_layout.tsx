import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque';
import { Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, useFonts } from '@expo-google-fonts/figtree';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AccessProvider } from '@/state/access';
import { SessionProvider, useSession } from '@/state/session';
import { useColors } from '@/theme';

void SplashScreen.preventAutoHideAsync();

function Screens({ ready }: { ready: boolean }) {
  const { user, loading } = useSession(), c = useColors();
  const settled = ready && !loading;
  useEffect(() => { if (settled) void SplashScreen.hideAsync(); }, [settled]);
  if (!settled) return null;
  const screens = (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.page }, animation: 'fade', animationDuration: 200 }}>
      <Stack.Protected guard={!user}><Stack.Screen name="sign-in" /></Stack.Protected>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="index" />
        <Stack.Screen name="t/[id]" />
        <Stack.Screen name="chats" />
        <Stack.Screen name="files" />
        <Stack.Screen name="memory" />
        <Stack.Screen name="research/index" />
        <Stack.Screen name="research/[id]" />
        <Stack.Screen name="plan" />
      </Stack.Protected>
    </Stack>
  );
  // Signed-in data loads once per account, so it lives inside the guard.
  return user ? <AccessProvider key={user.id}>{screens}</AccessProvider> : screens;
}
export default function RootLayout() {
  const [loaded, failed] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, BricolageGrotesque_600SemiBold, GeistMono_400Regular });
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <SessionProvider><Screens ready={loaded || !!failed} /></SessionProvider>
    </SafeAreaProvider>
  );
}
