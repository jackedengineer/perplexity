import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { jobs } from '@/api/endpoints';
import { ApiError, describe } from '@/api/http';
import { JOB_LABEL, type JobSummary } from '@/api/types';
import { Page } from '@/features/header';
import { useAccess } from '@/state/access';
import { radius, size, space, useColors } from '@/theme';
import { Button, Press } from '@/ui/press';
import { T } from '@/ui/text';


export default function Research() {
  const c = useColors(), router = useRouter(), insets = useSafeAreaInsets(), access = useAccess();
  const [list, setList] = useState<JobSummary[] | null>(null), [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    jobs.list().then(result => { setList(result); setError(''); }, failure => { setList([]); setError(failure instanceof ApiError && failure.status === 404 ? 'Deep Research isn’t available right now.' : describe(failure)); });
  }, []));
  const pro = access.data?.usage.subscription;
  return (
    <Page title="Deep Research" onBack={() => router.back()}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.page, paddingBottom: insets.bottom + space.block, gap: space.base }}>
        <T variant="title" accessibilityRole="header">Deep Research</T>
        <T color="textSoft">A longer, sourced report on one question. It can take up to 15 minutes.</T>
        <T variant="meta" color="textMuted">{pro ? `${pro.reportsRemaining} reports remaining this period.` : 'Deep Research is part of Pro.'}</T>
        <Button kind="ink" icon="compose" label="Start a report" onPress={() => { access.setMode('DEEP'); router.dismissTo('/'); }} />
        {!!error && <T variant="meta" color="danger">{error}</T>}
        {list === null && <ActivityIndicator color={c.textMuted} />}
        {list?.length === 0 && !error && <T color="textMuted">Your reports will appear here.</T>}
        <View style={{ gap: space.small }}>
          {list?.map(job => (
            <Press key={job.id} scale={false} accessibilityRole="link" onPress={() => router.push({ pathname: '/research/[id]', params: { id: job.id } })}
              style={{ minHeight: size.trayRow, justifyContent: 'center', gap: space.hair, paddingHorizontal: space.base, paddingVertical: space.medium, borderRadius: radius.field, backgroundColor: c.raised, borderWidth: 1, borderColor: c.line }} pressedStyle={{ backgroundColor: c.surface }}>
              <T weight="strong" numberOfLines={2}>{job.question ?? 'Report'}</T>
              <T variant="meta" color="textMuted">{JOB_LABEL[job.state]} · {new Date(job.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</T>
            </Press>
          ))}
        </View>
      </ScrollView>
    </Page>
  );
}
