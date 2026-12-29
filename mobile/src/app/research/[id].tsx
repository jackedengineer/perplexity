import * as Crypto from 'expo-crypto';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { jobs } from '@/api/endpoints';
import { describe } from '@/api/http';
import { JOB_LABEL, type JobView, type PublicAnswer } from '@/api/types';
import { AnswerBody, SourcesSheet } from '@/features/answer';
import { openSource } from '@/features/files-io';
import { Page } from '@/features/header';
import { useAccess } from '@/state/access';
import { font, radius, size, space, type, useColors } from '@/theme';
import { Button, Press } from '@/ui/press';
import { T } from '@/ui/text';

const STEPS: [string, string][] = [['input', 'Checking the request'], ['plan', 'Planning the research'], ['query', 'Writing searches'], ['search', 'Searching the web'], ['initial-evidence', 'Reading sources'],
  ['refine', 'Refining the plan'], ['extract', 'Reading pages'], ['evidence', 'Weighing the evidence'], ['candidate', 'Drafting'], ['judge', 'Comparing drafts'], ['output', 'Writing the report'], ['report-safety', 'Checking the report'], ['publish', 'Saving the report']];
const stepLabel = (step: string | null) => STEPS.find(([key]) => step === key || step?.startsWith(`${key}-`))?.[1] ?? 'Researching';
const ACTIVE = ['QUEUED', 'RUNNING'];

export default function Report() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors(), router = useRouter(), insets = useSafeAreaInsets(), access = useAccess();
  const [job, setJob] = useState<JobView | null>(null), [step, setStep] = useState<string | null>(null), [error, setError] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({}), [working, setWorking] = useState(false), [confirm, setConfirm] = useState(false), [sources, setSources] = useState<PublicAnswer | null>(null);
  const cursor = useRef(0);
  // Progress arrives by asking again every two seconds until the report settles.
  useEffect(() => {
    let live = true, timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const result = await jobs.read(id, cursor.current);
        if (!live) return;
        setJob(result.job); setError('');
        for (const event of result.events) { cursor.current = Math.max(cursor.current, event.sequence); if (event.code === 'STEP_STARTED') setStep(event.step); }
        if (ACTIVE.includes(result.job.state) || cursor.current < result.job.cursor) timer = setTimeout(() => void poll(), 2000);
        else access.refresh();
      } catch (failure) { if (live) { setError(describe(failure)); timer = setTimeout(() => void poll(), 6000); } }
    }
    void poll();
    return () => { live = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one poll loop per report
  }, [id]);
  async function act(work: () => Promise<void>) { setWorking(true); setError(''); try { await work(); } catch (failure) { setError(describe(failure)); } setWorking(false); }
  const questions = job?.clarification?.questions ?? [];
  const answered = questions.length > 0 && questions.every(question => answers[question.id]?.trim());
  const card = { padding: space.base, borderRadius: radius.field, backgroundColor: c.raised, borderWidth: 1, borderColor: c.line, gap: space.medium } as const;
  return (
    <Page title="Deep Research" onBack={() => router.back()}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.page, paddingBottom: insets.bottom + space.block }}>
          <View style={{ width: '100%', maxWidth: size.measure, alignSelf: 'center', gap: space.base }}>
            {!job && !error && <ActivityIndicator color={c.textMuted} style={{ marginTop: space.turn }} />}
            {job && <>
              <T variant="title" accessibilityRole="header" selectable>{job.question ?? 'Report'}</T>
              <T variant="meta" color="textMuted">{JOB_LABEL[job.state]} · {new Date(job.createdAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</T>
              {ACTIVE.includes(job.state) && (
                <View style={card}>
                  <View accessibilityRole="progressbar" accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: space.medium }}>
                    <ActivityIndicator color={c.textMuted} /><T weight="medium">{job.state === 'QUEUED' ? 'Waiting to start' : stepLabel(step)}</T>
                  </View>
                  <T variant="meta" color="textMuted">You can leave this screen. The report keeps going and will be here when it’s done.</T>
                  <Button label={working ? 'Stopping…' : 'Stop research'} disabled={working} onPress={() => void act(async () => setJob(await jobs.cancel(id)))} />
                </View>
              )}
              {job.state === 'NEEDS_INPUT' && job.clarification && (
                <View style={card}>
                  <T weight="strong">{job.clarification.canContinue ? 'One detail before the research starts' : 'This question needs more detail'}</T>
                  {!job.clarification.canContinue && <T color="textSoft">Start a new report with a more specific question.</T>}
                  {job.clarification.canContinue && questions.map(question => (
                    <View key={question.id} style={{ gap: space.small }}>
                      <T color="textSoft">{question.question}</T>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.small }}>
                        {question.options.map(option => {
                          const on = answers[question.id] === option;
                          return <Press key={option} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setAnswers(current => ({ ...current, [question.id]: option }))}
                            style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: on ? c.tray : c.surface }}><T variant="meta" weight="strong" color={on ? 'onTray' : 'textSoft'}>{option}</T></Press>;
                        })}
                      </View>
                      <TextInput accessibilityLabel={question.question} value={answers[question.id] ?? ''} onChangeText={value => setAnswers(current => ({ ...current, [question.id]: value }))} maxLength={200} placeholder="Or type your answer" placeholderTextColor={c.textMuted}
                        style={{ minHeight: size.control, paddingHorizontal: space.base, borderRadius: radius.control, backgroundColor: c.surface, color: c.text, fontFamily: font.regular, fontSize: type.row[0] }} />
                    </View>
                  ))}
                  {job.clarification.canContinue && <Button kind="ink" label={working ? 'Starting…' : 'Continue research'} disabled={working || !answered || !job.question}
                    onPress={() => void act(async () => {
                      const next = await jobs.start(job.question!, Crypto.randomUUID(), job.locale ?? 'en', { jobId: job.id, answers: questions.map(question => ({ id: question.id, answer: answers[question.id].trim() })) });
                      router.replace({ pathname: '/research/[id]', params: { id: next } });
                    })} />}
                </View>
              )}
              {['FAILED', 'EXPIRED', 'CANCELLED'].includes(job.state) && <View style={card}><T color="textSoft">{job.notice ?? (job.state === 'CANCELLED' ? 'This research was stopped before a report was written.' : job.state === 'EXPIRED' ? 'This research ran out of time. Try a narrower question.' : 'This research couldn’t be finished. Please try again.')}</T></View>}
              {job.report?.sections.map(section => (
                <View key={section.title} style={{ gap: space.medium, marginTop: space.small }}>
                  <T variant="lead" accessibilityRole="header">{section.title}</T>
                  <AnswerBody answer={section.answer} onSource={source => void openSource(source).catch(() => {})} />
                  {section.answer.sources.length > 0 && <Button kind="quiet" icon="link" label={`${section.answer.sources.length} ${section.answer.sources.length === 1 ? 'source' : 'sources'}`} onPress={() => setSources(section.answer)} style={{ paddingHorizontal: 0 }} />}
                </View>
              ))}
              {!ACTIVE.includes(job.state) && (confirm
                ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.small, marginTop: space.base }}>
                    <T variant="meta" color="textSoft" style={{ width: '100%' }}>Delete this report for good?</T>
                    <Button kind="danger" label="Delete" disabled={working} onPress={() => void act(async () => { await jobs.remove(id); router.back(); })} />
                    <Button kind="quiet" label="Cancel" onPress={() => setConfirm(false)} />
                  </View>
                : <Button kind="quiet" icon="trash" label="Delete report" onPress={() => setConfirm(true)} style={{ marginTop: space.base, paddingHorizontal: 0 }} />)}
            </>}
            {!!error && <T variant="meta" color="danger" accessibilityLiveRegion="polite">{error}</T>}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <SourcesSheet answer={sources} onClose={() => setSources(null)} />
    </Page>
  );
}
