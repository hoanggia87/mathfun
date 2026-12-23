import * as SQLite from 'expo-sqlite';
import { SYNC_TABLES, touchTriggers } from './syncSchema';

export { SYNC_TABLES };

const DB_NAME = 'mathsth.db';

let _db: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (_db) return _db;
  _db = await SQLite.openDatabaseAsync(DB_NAME);
  await _db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await runMigrations(_db);
  return _db;
}

type Migration = {
  version: number;
  up: string | ((db: SQLite.SQLiteDatabase) => Promise<void>);
};

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    up: `
      CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        avatar_uri TEXT,
        total_points INTEGER NOT NULL DEFAULT 0,
        grade INTEGER NOT NULL DEFAULT 2,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        grade INTEGER NOT NULL,
        semester INTEGER NOT NULL,
        topics TEXT NOT NULL,
        total_questions INTEGER NOT NULL,
        correct_count INTEGER NOT NULL,
        wrong_attempts INTEGER NOT NULL,
        skipped_count INTEGER NOT NULL,
        best_streak INTEGER NOT NULL,
        duration_seconds INTEGER NOT NULL,
        stars INTEGER NOT NULL,
        spins_earned INTEGER NOT NULL,
        spins_used INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_profile ON sessions(profile_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS rewards (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        cost INTEGER NOT NULL,
        emoji TEXT NOT NULL DEFAULT '🎁',
        sort_order INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS reward_redemptions (
        id TEXT PRIMARY KEY,
        profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        reward_id TEXT NOT NULL,
        reward_name TEXT NOT NULL,
        cost INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS wheel_segments (
        id TEXT PRIMARY KEY,
        points INTEGER NOT NULL,
        color TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    up: async (db: SQLite.SQLiteDatabase) => {
      const cols = await db.getAllAsync<{ name: string }>(
        "PRAGMA table_info(profiles)"
      );
      if (!cols.some((c) => c.name === 'grade')) {
        await db.execAsync(
          'ALTER TABLE profiles ADD COLUMN grade INTEGER NOT NULL DEFAULT 1;'
        );
      }
    },
  },
  {
    version: 3,
    up: async (db: SQLite.SQLiteDatabase) => {
      const cols = await db.getAllAsync<{ name: string }>(
        "PRAGMA table_info(profiles)"
      );
      if (!cols.some((c) => c.name === 'pending_spins')) {
        await db.execAsync(
          'ALTER TABLE profiles ADD COLUMN pending_spins INTEGER NOT NULL DEFAULT 0;'
        );
        await db.execAsync(`
          UPDATE profiles SET pending_spins = COALESCE((
            SELECT SUM(CASE WHEN spins_earned > spins_used THEN spins_earned - spins_used ELSE 0 END)
            FROM sessions WHERE sessions.profile_id = profiles.id
          ), 0);
        `);
      }
    },
  },
  {
    // Đồng bộ iCloud: mỗi bản ghi có mốc sửa (ms), bản ghi bị xoá được ghi lại để xoá trên máy khác.
    version: 4,
    up: async (db: SQLite.SQLiteDatabase) => {
      const now = Date.now();
      for (const { table, pk } of SYNC_TABLES) {
        const cols = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
        if (!cols.some((c) => c.name === 'updated_at')) {
          await db.execAsync(`ALTER TABLE ${table} ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0;`);
        }
        // Dữ liệu đã có trên máy tính là "sửa lúc nâng cấp", để thắng dữ liệu mặc định của máy mới cài.
        await db.runAsync(`UPDATE ${table} SET updated_at = ? WHERE updated_at = 0`, now);
        await db.execAsync(touchTriggers(table, pk));
      }
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS sync_tombstones (
          tbl TEXT NOT NULL,
          id TEXT NOT NULL,
          deleted_at INTEGER NOT NULL,
          PRIMARY KEY (tbl, id)
        );
      `);
    },
  },
];

async function runMigrations(db: SQLite.SQLiteDatabase) {
  await db.execAsync(`CREATE TABLE IF NOT EXISTS schema_version (version INTEGER PRIMARY KEY);`);
  const row = await db.getFirstAsync<{ version: number }>(
    'SELECT MAX(version) as version FROM schema_version'
  );
  const current = row?.version ?? 0;

  for (const m of MIGRATIONS) {
    if (m.version > current) {
      if (typeof m.up === 'string') {
        await db.execAsync(m.up);
      } else {
        await m.up(db);
      }
      await db.runAsync('INSERT INTO schema_version (version) VALUES (?)', m.version);
    }
  }

  await seedDefaults(db);
}

/** Dữ liệu mặc định có updated_at = 1 (rất cũ) để mọi chỉnh sửa thật đồng bộ từ máy khác đều thắng. */
async function seedDefaults(db: SQLite.SQLiteDatabase) {
  const wheelCount = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) as c FROM wheel_segments'
  );
  if ((wheelCount?.c ?? 0) === 0) {
    const defaults = [
      { points: 5, color: '#2F8F68' },
      { points: 10, color: '#F39C2C' },
      { points: 20, color: '#E4573D' },
      { points: 5, color: '#3E7CB1' },
      { points: 50, color: '#F2A21B' },
      { points: 10, color: '#8E5BB5' },
    ];
    for (let i = 0; i < defaults.length; i++) {
      const d = defaults[i];
      await db.runAsync(
        'INSERT INTO wheel_segments (id, points, color, sort_order, updated_at) VALUES (?, ?, ?, ?, 1)',
        `seed-wheel-${i}`,
        d.points,
        d.color,
        i
      );
    }
  }

  const rewardCount = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) as c FROM rewards'
  );
  if ((rewardCount?.c ?? 0) === 0) {
    const defaults = [
      { name: 'Xem TV 15 phút', cost: 50, emoji: '📺' },
      { name: 'Chơi game 30 phút', cost: 100, emoji: '🎮' },
      { name: 'Ăn kem', cost: 200, emoji: '🍦' },
      { name: 'Đi công viên', cost: 500, emoji: '🎡' },
    ];
    for (let i = 0; i < defaults.length; i++) {
      const d = defaults[i];
      await db.runAsync(
        'INSERT INTO rewards (id, name, cost, emoji, sort_order, updated_at) VALUES (?, ?, ?, ?, ?, 1)',
        `seed-reward-${i}`,
        d.name,
        d.cost,
        d.emoji,
        i
      );
    }
  }

  const pin = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_settings WHERE key = ?',
    'parent_pin'
  );
  if (!pin) {
    await db.runAsync(
      'INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, 1)',
      'parent_pin',
      '1234'
    );
  }

  const profileCount = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) as c FROM profiles'
  );
  if ((profileCount?.c ?? 0) === 0) {
    await db.runAsync(
      'INSERT INTO profiles (id, name, avatar_uri, total_points, grade, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 1)',
      'seed-default-be',
      'Học sinh',
      '🦁',
      0,
      1,
      Date.now()
    );
  }
}
