import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { NumberPad } from '@/components/NumberPad';
import { FeedbackOverlay } from '@/components/FeedbackOverlay';
import { QuestionPrompt, type SlotState } from '@/components/QuestionPrompt';
import {
  ChunkyButton,
  CircleButton,
  CONTENT_MAX_WIDTH,
  Panel,
  Pill,
  PlayfulBackground,
  ProgressBar,
} from '@/components/ui';
import { getTopic } from '@/lib/questions/curriculum';
import { generateQuestions, checkAnswer } from '@/lib/questions/mixer';
import type { Question } from '@/lib/questions/types';
import { saveSession } from '@/lib/db/sessions';
import { addPendingSpins } from '@/lib/db/profiles';
import { useProfileStore } from '@/store/profileStore';
import { useSessionStore } from '@/store/sessionStore';
import { feedbackCorrect, feedbackTap, feedbackWrong } from '@/lib/audio';
import { colors, fonts, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Practice'>;
type Rt = RouteProp<RootStackParamList, 'Practice'>;

type Stars = 0 | 1 | 2 | 3;

function computeStars(accuracy: number): Stars {
  if (accuracy >= 0.9) return 3;
  if (accuracy >= 0.75) return 2;
  if (accuracy >= 0.5) return 1;
  return 0;
}

function computeSpins(stars: Stars, count: number): number {
  if (stars === 0) return 0;
  let table: readonly [number, number, number];
  if (count <= 20) table = [1, 2, 3];
  else if (count <= 50) table = [3, 6, 10];
  else table = [5, 9, 15];
  return table[stars - 1];
}

export function PracticeScreen() {
  const nav = useNavigation<Nav>();
  const params = useRoute<Rt>().params;
  const profile = useProfileStore((s) => s.current);
  const updateCurrent = useProfileStore((s) => s.updateCurrent);
  const setLastResult = useSessionStore((s) => s.setLastResult);
  const presetQuestions = useSessionStore((s) => s.questions);

  const [queue, setQueue] = useState<Question[]>([]);
  const [skipQueue, setSkipQueue] = useState<Question[]>([]);
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [wrongOnCurrent, setWrongOnCurrent] = useState(0);
  const [firstTryCorrect, setFirstTryCorrect] = useState(0);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [skippedCount, setSkippedCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [phase, setPhase] = useState<'main' | 'review'>('main');

  const startTimeRef = useRef(Date.now());
  const submittingRef = useRef(false);

  const shake = useSharedValue(0);
  const cardScale = useSharedValue(1);

  useEffect(() => {
    if (params.preset && presetQuestions.length > 0) {
      // Bộ câu hỏi dựng sẵn (chế độ demo chụp ảnh)
      setQueue(presetQuestions);
      if (params.preset.input) setInput(params.preset.input);
      if (params.preset.wrong) {
        setFeedback('wrong');
        setWrongOnCurrent(1);
      }
      startTimeRef.current = Date.now();
      return;
    }
    const qs = generateQuestions({
      grade: params.grade,
      semester: params.semester,
      topics: params.topics,
      count: params.count,
    });
    setQueue(qs);
    startTimeRef.current = Date.now();
  }, [params.count, params.grade, params.semester, params.topics]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      confirmExit();
      return true;
    });
    return () => sub.remove();
  }, []);

  const current = queue[idx];
  const total = params.count;
  const completed = idx + (phase === 'review' ? params.count - skipQueue.length : 0);

  const confirmExit = () => {
    Alert.alert('Thoát bài làm?', 'Tiến độ hiện tại sẽ không được lưu.', [
      { text: 'Tiếp tục làm', style: 'cancel' },
      { text: 'Thoát', style: 'destructive', onPress: () => nav.popToTop() },
    ]);
  };

  const cardAnim = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }, { scale: cardScale.value }],
  }));

  const handleSubmitInput = (rawInput?: string) => {
    if (!current || submittingRef.current) return;
    const ans = (rawInput ?? input).trim();
    if (!ans) return;
    submittingRef.current = true;

    const ok = checkAnswer(ans, current.answer);
    if (ok) {
      feedbackCorrect();
      setFeedback('correct');
      // Nảy nhẹ rồi về đúng 100%: lò xo damping thấp của Reanimated 4 rung nhiều giây và đè lên các phần xung quanh.
      cardScale.value = withSequence(
        withTiming(1.03, { duration: 110 }),
        withTiming(1, { duration: 170 })
      );
      if (wrongOnCurrent === 0) setFirstTryCorrect((c) => c + 1);
      const newStreak = streak + 1;
      setStreak(newStreak);
      if (newStreak > bestStreak) setBestStreak(newStreak);
      setTimeout(() => goNext(), 700);
    } else {
      feedbackWrong();
      setFeedback('wrong');
      shake.value = withSequence(
        withTiming(-12, { duration: 60 }),
        withTiming(12, { duration: 60 }),
        withTiming(-8, { duration: 60 }),
        withTiming(8, { duration: 60 }),
        withTiming(0, { duration: 60 })
      );
      setWrongAttempts((w) => w + 1);
      setWrongOnCurrent((w) => w + 1);
      setStreak(0);
      setTimeout(() => {
        setFeedback('idle');
        setInput('');
        submittingRef.current = false;
      }, 900);
    }
  };

  const goNext = () => {
    setFeedback('idle');
    setInput('');
    setWrongOnCurrent(0);
    submittingRef.current = false;

    if (phase === 'main') {
      if (idx + 1 >= queue.length) {
        if (skipQueue.length > 0) {
          setQueue(skipQueue);
          setSkipQueue([]);
          setIdx(0);
          setPhase('review');
        } else {
          finish();
        }
      } else {
        setIdx((i) => i + 1);
      }
    } else {
      if (idx + 1 >= queue.length) finish();
      else setIdx((i) => i + 1);
    }
  };

  const handleSkip = () => {
    if (!current) return;
    setSkippedCount((s) => s + 1);
    setSkipQueue((sq) => [...sq, current]);
    setStreak(0);
    goNext();
  };

  const finish = async () => {
    if (!profile) return;
    const duration = Math.round((Date.now() - startTimeRef.current) / 1000);
    const accuracy = firstTryCorrect / total;
    const stars = computeStars(accuracy);
    const spins = computeSpins(stars, total);

    const record = await saveSession({
      profileId: profile.id,
      grade: params.grade,
      semester: typeof params.semester === 'number' ? params.semester : 1,
      topics: params.topics,
      totalQuestions: total,
      correctCount: firstTryCorrect,
      wrongAttempts,
      skippedCount,
      bestStreak,
      durationSeconds: duration,
      stars,
      spinsEarned: spins,
    });
    if (spins > 0) {
      const newPending = await addPendingSpins(profile.id, spins);
      updateCurrent({ pendingSpins: newPending });
    }
    setLastResult(record);
    nav.replace('Result', { sessionId: record.id });
  };

  if (!current) {
    return (
      <View style={styles.root}>
        <PlayfulBackground />
        <View style={styles.center}>
          <Panel>
            <Text style={styles.feedback}>Đang tạo câu hỏi...</Text>
          </Panel>
        </View>
      </View>
    );
  }

  const slotState: SlotState = feedback === 'idle' ? 'idle' : feedback;
  const topicLabel = getTopic(current.topic)?.label ?? `Toán lớp ${params.grade}`;
  const isChoice = current.type === 'multiple-choice' && !!current.choices;
  const feedbackText =
    feedback === 'correct'
      ? PRAISES[idx % PRAISES.length]
      : feedback === 'wrong'
      ? 'Chưa đúng, thử lại nhé!'
      : isChoice
      ? 'Chọn đáp án đúng nhé!'
      : input
      ? 'Bấm ✓ để nộp bài'
      : 'Bấm số để trả lời';
  const feedbackColor =
    feedback === 'correct' ? colors.green : feedback === 'wrong' ? colors.coral : colors.inkSoft;

  return (
    <View style={styles.root}>
      <PlayfulBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={styles.column}>
          <View style={styles.topBar}>
            <CircleButton icon="close" label="Thoát bài làm" onPress={confirmExit} />
            <View style={{ flex: 1 }} />
            <Pill text={`Đúng ${firstTryCorrect}`} />
            <Pill
              text={`Liên tiếp ${streak}`}
              color={streak >= 3 ? colors.orange : colors.cream}
              textColor={streak >= 3 ? colors.white : colors.ink}
            />
          </View>

          <Animated.View style={[styles.cardWrap, cardAnim]}>
            <Panel
              padding={0}
              style={[
                styles.card,
                feedback === 'correct' && { borderColor: colors.green },
                feedback === 'wrong' && { borderColor: colors.coral },
              ]}
            >
              <View style={styles.cardHead}>
                <Text style={styles.topic} numberOfLines={1}>
                  {phase === 'review' ? 'Làm lại câu để dành' : topicLabel}
                </Text>
                <ProgressBar value={(idx + 1) / queue.length} style={{ width: 90 }} />
                <Text style={styles.count}>
                  {idx + 1}/{queue.length}
                </Text>
              </View>
              <ScrollView
                contentContainerStyle={styles.cardBody}
                showsVerticalScrollIndicator={false}
              >
                <QuestionPrompt question={current} slotText={input} slotState={slotState} />
                {current.unit && (
                  <Text style={styles.unitHint}>Chỉ điền số (đơn vị: {current.unit})</Text>
                )}
                <Text style={[styles.feedback, { color: feedbackColor }]}>{feedbackText}</Text>
                {wrongOnCurrent >= 3 && phase === 'main' && (
                  <View style={{ alignItems: 'center', gap: spacing.sm }}>
                    <Text style={styles.unitHint}>Câu này khó quá nhỉ, để dành làm cuối nhé!</Text>
                    <ChunkyButton
                      variant="plain"
                      size="sm"
                      capsule
                      title="Để dành câu này"
                      onPress={handleSkip}
                    />
                  </View>
                )}
              </ScrollView>
              <View style={styles.answerArea}>
              {isChoice ? (
                (() => {
                  const longChoice = current.choices!.some((c) => c.length > 4);
                  return (
                    <View style={styles.choicesBar}>
                      {current.choices!.map((c) => (
                        <ChunkyButton
                          key={c}
                          variant="option"
                          capsule
                          size="lg"
                          silent
                          depth={5}
                          onPress={() => {
                            feedbackTap();
                            setInput(c);
                            handleSubmitInput(c);
                          }}
                          disabled={feedback !== 'idle'}
                          title={c}
                          textStyle={{ fontSize: longChoice ? 22 : 30, lineHeight: longChoice ? 28 : 38 }}
                          style={styles.choice}
                        />
                      ))}
                    </View>
                  );
                })()
              ) : (
                <NumberPad
                  value={input}
                  onChange={setInput}
                  onSubmit={() => handleSubmitInput()}
                  disabled={feedback !== 'idle'}
                  allowDecimal
                  allowSign={false}
                />
              )}
              </View>
            </Panel>
          </Animated.View>
        </View>
      </SafeAreaView>

      <FeedbackOverlay key={`${idx}-${feedback}-${wrongOnCurrent}`} type={feedback} streak={streak} />
    </View>
  );
}

const PRAISES = ['Giỏi quá!', 'Tuyệt vời!', 'Đúng rồi!', 'Xuất sắc!', 'Chính xác!', 'Hay lắm!'];

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.sun },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  column: { flex: 1, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: 12,
    gap: spacing.sm,
  },
  cardWrap: { flex: 1, paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  card: { flex: 1, overflow: 'hidden' },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.md,
    paddingTop: 16,
  },
  topic: { flex: 1, fontFamily: fonts.extra, fontSize: 15, lineHeight: 20, color: colors.ink },
  count: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: colors.inkSoft, fontVariant: ['tabular-nums'] },
  cardBody: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  unitHint: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.inkSoft, textAlign: 'center' },
  feedback: { fontFamily: fonts.extra, fontSize: 18, lineHeight: 24, textAlign: 'center', color: colors.inkSoft },
  choicesBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
  },
  answerArea: { paddingBottom: spacing.sm },
  choice: { flexBasis: '46%', flexGrow: 1 },
});
