import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { billing } from '@/api/endpoints';
import type { Billing } from '@/api/types';
import { Page } from '@/features/header';
import { useAccess } from '@/state/access';
import { useSession } from '@/state/session';
import { radius, space, useColors } from '@/theme';
import { T } from '@/ui/text';

const date = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

// Plan and usage, read-only. Subscriptions are bought and managed on the website, not in the app.
export default function Plan() {
  const c = useColors(), router = useRouter(), insets = useSafeAreaInsets(), { data, refresh } = useAccess(), { user } = useSession();
  const [status, setStatus] = useState<Billing | null>(null);
  useEffect(() => { refresh(); billing().then(setStatus, () => {}); }, [refresh]);
  const usage = data?.usage, pro = usage?.subscription;
  const card = { padding: space.base, borderRadius: radius.field, backgroundColor: c.raised, borderWidth: 1, borderColor: c.line, gap: space.small } as const;
  const meter = (label: string, remaining: number, limit: number) => (
    <View style={{ gap: space.tight }}>
      <View style={{ flexDirection: 'row' }}><T weight="medium" style={{ flex: 1 }}>{label}</T><T variant="meta" color="textMuted">{remaining} of {limit} left</T></View>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: limit, now: remaining }} style={{ height: 6, borderRadius: 3, backgroundColor: c.surface, overflow: 'hidden' }}>
        <View style={{ width: `${limit ? Math.max(0, Math.min(100, remaining / limit * 100)) : 0}%`, height: 6, borderRadius: 3, backgroundColor: c.tray }} />
      </View>
    </View>
  );
  return (
    <Page title="Plan" onBack={() => router.back()}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.page, paddingBottom: insets.bottom + space.block, gap: space.base }}>
        <T variant="title" accessibilityRole="header">Plan and usage</T>
        {!usage ? <ActivityIndicator color={c.textMuted} /> : <>
          <View style={card}>
            <T variant="meta" weight="strong" color="textMuted">Current plan</T>
            <T variant="lead">{pro ? 'Pro' : 'Free'}</T>
            <T color="textSoft">{pro ? `Active until ${date(pro.endsAt)} · ${pro.reportsRemaining}${status ? ` of ${status.jobLimit}` : ''} Deep Research reports left` : 'Web and Chat answers with daily credits.'}</T>
            <T variant="meta" color="textMuted" numberOfLines={1}>{user?.email}</T>
          </View>
          <View style={[card, { gap: space.base }]}>
            {meter('Answers today', usage.answers.remaining, usage.answers.limit)}
            {meter('Credits today', usage.day.remaining, usage.day.limit)}
            {meter('Credits this month', usage.period.remaining, usage.period.limit)}
          </View>
          <T variant="meta" color="textMuted">This app shows the plan on your account. It doesn’t sell or manage subscriptions.</T>
        </>}
      </ScrollView>
    </Page>
  );
}
