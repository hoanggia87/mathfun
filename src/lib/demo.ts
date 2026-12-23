/**
 * Chế độ demo để chụp ảnh App Store / trang web. Chỉ có tác dụng khi bundle được build với
 * EXPO_PUBLIC_DEMO=1 (xem scripts/store-screenshots.sh); bản phát hành không bật.
 *
 * Mở bằng: xcrun simctl launch <sim> com.mathsth.app -demoScreen <tên màn>
 * (tham số dòng lệnh "-khoá giá trị" có trong NSUserDefaults, đọc qua Settings của React Native).
 */
import { Platform, Settings } from 'react-native';
import { CommonActions, type NavigationContainerRef } from '@react-navigation/native';

import { getDb } from '@/lib/db/database';
import { getProfile } from '@/lib/db/profiles';
import type { SessionRecord } from '@/lib/db/sessions';
import type { Question } from '@/lib/questions/types';
import { useProfileStore } from '@/store/profileStore';
import { useSessionStore } from '@/store/sessionStore';
import type { RootStackParamList } from '@/navigation/types';

export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO === '1';

const MAIN = 'demo-an';

const PROFILES = [
  { id: MAIN, name: 'Minh An', avatar: '🦊', grade: 3, points: 1250, spins: 3 },
  { id: 'demo-ngoc', name: 'Bảo Ngọc', avatar: '🐼', grade: 1, points: 480, spins: 0 },
  { id: 'demo-huy', name: 'Gia Huy', avatar: '🦁', grade: 5, points: 2310, spins: 1 },
];

const DAY = 86_400_000;
const SESSIONS: [string, number, string[], number, number, number, number][] = [
  // profile, ngày trước, dạng bài, số câu, đúng, sao, giây
  [MAIN, 0.1, ['g3-mul-table-6-9'], 20, 19, 3, 312],
  [MAIN, 1.2, ['g3-mul-table-6-9', 'g3-div-table-6-9'], 20, 16, 2, 405],
  [MAIN, 2.3, ['g3-perimeter'], 10, 10, 3, 198],
  [MAIN, 3.1, ['g3-mul-by-1-digit'], 50, 41, 2, 1104],
  [MAIN, 4.4, ['g3-fraction-intro'], 10, 7, 1, 260],
  ['demo-ngoc', 0.3, ['g1-add-sub-10'], 10, 10, 3, 140],
  ['demo-ngoc', 1.5, ['g1-count-10', 'g1-add-sub-10'], 20, 17, 2, 330],
];

function q(
  type: Question['type'],
  prompt: string,
  answer: string,
  topic: string,
  grade: Question['grade'],
  extra: Partial<Question> = {}
): Question {
  return { id: `demo-${prompt}`, grade, semester: 1, topic, type, prompt, answer, ...extra };
}

/** Câu đầu là câu hiện lên ảnh; các câu sau chỉ để thanh tiến độ ghi 1/10. */
const PRACTICE_SETS: Record<string, { grade: Question['grade']; questions: Question[]; input?: string; wrong?: boolean }> = {
  practice: {
    grade: 3,
    input: '56',
    questions: [q('fill-blank', '8 × 7 = ...', '56', 'g3-mul-table-6-9', 3)],
  },
  choice: {
    grade: 2,
    questions: [
      q('multiple-choice', '2.000 đ + 5.000 đ = ... đồng', '7.000 đ', 'g2-vn-money', 2, {
        choices: ['6.000 đ', '7.000 đ', '5.000 đ', '9.000 đ'],
      }),
    ],
  },
  word: {
    grade: 2,
    input: '35',
    questions: [
      q('word-problem', 'Mỗi bàn có 5 chiếc ghế. Hỏi 7 bàn có tất cả bao nhiêu chiếc ghế?', '35 chiếc', 'g2-word-mul-div', 2, {
        unit: 'chiếc',
      }),
    ],
  },
  wrong: {
    grade: 2,
    input: '39',
    wrong: true,
    questions: [q('fill-blank', '45 − 16 = ...', '29', 'g2-add-sub-100-carry', 2)],
  },
};

function filler(base: Question): Question[] {
  return Array.from({ length: 9 }, (_, i) => ({ ...base, id: `${base.id}-${i}` }));
}

async function seed() {
  const db = await getDb();
  await db.execAsync('DELETE FROM sessions; DELETE FROM profiles;');
  const now = Date.now();
  for (let i = 0; i < PROFILES.length; i++) {
    const p = PROFILES[i];
    await db.runAsync(
      'INSERT INTO profiles (id, name, avatar_uri, total_points, grade, created_at, pending_spins) VALUES (?, ?, ?, ?, ?, ?, ?)',
      p.id,
      p.name,
      p.avatar,
      p.points,
      p.grade,
      now - (10 - i) * DAY,
      p.spins
    );
  }
  for (let i = 0; i < SESSIONS.length; i++) {
    const [pid, daysAgo, topics, total, correct, stars, secs] = SESSIONS[i];
    const grade = PROFILES.find((p) => p.id === pid)!.grade;
    await db.runAsync(
      `INSERT INTO sessions (id, profile_id, grade, semester, topics, total_questions, correct_count,
        wrong_attempts, skipped_count, best_streak, duration_seconds, stars, spins_earned, spins_used, created_at)
       VALUES (?, ?, ?, 1, ?, ?, ?, ?, 0, ?, ?, ?, ?, 0, ?)`,
      `demo-s${i}`,
      pid,
      grade,
      JSON.stringify(topics),
      total,
      correct,
      total - correct,
      Math.min(correct, 9),
      secs,
      stars,
      stars,
      now - daysAgo * DAY
    );
  }
}

/** Dựng dữ liệu mẫu và mở màn được yêu cầu. Trả về false nếu không ở chế độ demo. */
export async function runDemo(nav: NavigationContainerRef<RootStackParamList>): Promise<boolean> {
  if (!DEMO_ENABLED || Platform.OS !== 'ios') return false;
  const screen = Settings.get('demoScreen') as string | undefined;
  if (!screen) return false;

  await seed();
  const main = await getProfile(MAIN);
  useProfileStore.getState().setCurrent(main);

  type R = { name: keyof RootStackParamList; params?: any };
  const home: R[] = [{ name: 'Profiles' }, { name: 'Home' }];
  let routes: R[];

  const set = PRACTICE_SETS[screen];
  if (set) {
    useSessionStore.getState().setQuestions([...set.questions, ...filler(set.questions[0])]);
    routes = [
      ...home,
      {
        name: 'Practice',
        params: {
          grade: set.grade,
          semester: 1,
          topics: [set.questions[0].topic],
          count: 10,
          preset: { input: set.input, wrong: set.wrong },
        },
      },
    ];
  } else {
    switch (screen) {
      case 'home':
        routes = home;
        break;
      case 'semester':
        routes = [...home, { name: 'Semester', params: { grade: 3 } }];
        break;
      case 'topics':
        routes = [...home, { name: 'TopicSelect', params: { grade: 3, semester: 1 } }];
        break;
      case 'result': {
        const record: SessionRecord = {
          id: 'demo-result',
          profileId: MAIN,
          grade: 3,
          semester: 1,
          topics: ['g3-mul-table-6-9'],
          totalQuestions: 20,
          correctCount: 19,
          wrongAttempts: 1,
          skippedCount: 0,
          bestStreak: 14,
          durationSeconds: 312,
          stars: 3,
          spinsEarned: 2,
          spinsUsed: 0,
          createdAt: Date.now(),
        };
        useSessionStore.getState().setLastResult(record);
        routes = [...home, { name: 'Result', params: { sessionId: record.id } }];
        break;
      }
      case 'wheel':
        routes = [...home, { name: 'Wheel' }];
        break;
      case 'rewards':
        routes = [...home, { name: 'Rewards' }];
        break;
      case 'parent':
        routes = [{ name: 'Profiles' }, { name: 'ParentSettings' }];
        break;
      case 'history':
        routes = [{ name: 'Profiles' }, { name: 'ParentSettings' }, { name: 'ParentHistory' }];
        break;
      default:
        routes = [{ name: 'Profiles' }];
    }
  }

  nav.dispatch(CommonActions.reset({ index: routes.length - 1, routes }));
  return true;
}
