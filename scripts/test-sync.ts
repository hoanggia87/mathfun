// Kiểm thử logic gộp dữ liệu iCloud (src/lib/sync/snapshot.ts). Chạy: node scripts/test-sync.ts
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { emptySnapshot, forCloud, merge, stableStringify, type Row, type Snapshot } from '../src/lib/sync/snapshot.ts';
import { SYNC_TABLES, touchTriggers } from '../src/lib/db/syncSchema.ts';

const snap = (rows: Snapshot['rows'], del: Snapshot['del'] = {}): Snapshot => ({ v: 1, rows, del });
const profile = (id: string, name: string, points: number, updated_at: number): Row => ({ id, name, total_points: points, updated_at });
const session = (id: string, profile_id: string, created_at: number, updated_at = created_at): Row => ({ id, profile_id, created_at, updated_at, topics: '["g3-x"]' });
let n = 0;
const test = (name: string, fn: () => void) => { fn(); n++; console.log('✓', name); };

test('bản sửa sau thắng', () => {
  const a = snap({ profiles: { p1: profile('p1', 'An', 100, 10) } });
  const b = snap({ profiles: { p1: profile('p1', 'Minh An', 120, 20) } });
  assert.equal(merge(a, b).rows.profiles.p1.name, 'Minh An');
  assert.equal(merge(b, a).rows.profiles.p1.total_points, 120);
});

test('hợp nhất hồ sơ và bài làm của hai máy', () => {
  const a = snap({ profiles: { p1: profile('p1', 'An', 0, 5) }, sessions: { s1: session('s1', 'p1', 100) } });
  const b = snap({ profiles: { p1: profile('p1', 'An', 0, 5), p2: profile('p2', 'Ngọc', 0, 6) }, sessions: { s2: session('s2', 'p1', 200) } });
  const m = merge(a, b);
  assert.deepEqual(Object.keys(m.rows.profiles).sort(), ['p1', 'p2']);
  assert.deepEqual(Object.keys(m.rows.sessions).sort(), ['s1', 's2']);
});

test('xoá trên một máy thì mất trên máy kia, kể cả bài làm của hồ sơ đó', () => {
  const a = snap({ profiles: { p1: profile('p1', 'An', 0, 5) }, sessions: { s1: session('s1', 'p1', 4) } });
  const b = snap({ profiles: {}, sessions: {} }, { profiles: { p1: 50 } });
  const m = merge(a, b);
  assert.equal(m.rows.profiles.p1, undefined);
  assert.equal(m.rows.sessions.s1, undefined);
  assert.equal(m.del.profiles.p1, 50);
});

test('sửa sau khi xoá thì bản sửa còn (mốc xoá chỉ bỏ dữ liệu cũ hơn)', () => {
  const a = snap({ rewards: { r1: { id: 'r1', name: 'Kem', updated_at: 90 } } });
  const b = snap({ rewards: {} }, { rewards: { r1: 50 } });
  assert.equal(merge(a, b).rows.rewards.r1.name, 'Kem');
});

test('máy mới cài (dữ liệu mặc định updated_at = 1) không ghi đè dữ liệu thật', () => {
  const fresh = snap({ profiles: { 'seed-default-be': profile('seed-default-be', 'Học sinh', 0, 1) }, app_settings: { parent_pin: { key: 'parent_pin', value: '1234', updated_at: 1 } } });
  const cloud = snap({ profiles: { 'seed-default-be': profile('seed-default-be', 'Gia Huy', 2310, 1_700_000_000_000) }, app_settings: { parent_pin: { key: 'parent_pin', value: '2468', updated_at: 1_700_000_000_000 } } });
  const m = merge(fresh, cloud);
  assert.equal(m.rows.profiles['seed-default-be'].name, 'Gia Huy');
  assert.equal(m.rows.app_settings.parent_pin.value, '2468');
});

test('vòng quay thay mới: ô mặc định bị xoá trên máy khác', () => {
  const fresh = snap({ wheel_segments: { 'seed-wheel-0': { id: 'seed-wheel-0', points: 5, updated_at: 1 } } });
  const cloud = snap({ wheel_segments: { w9: { id: 'w9', points: 100, updated_at: 300 } } }, { wheel_segments: { 'seed-wheel-0': 300 } });
  assert.deepEqual(Object.keys(merge(fresh, cloud).rows.wheel_segments), ['w9']);
});

test('gộp giao hoán, kết hợp và luỹ đẳng', () => {
  const a = snap({ profiles: { p1: profile('p1', 'A', 1, 10), p2: profile('p2', 'B', 1, 10) } }, { rewards: { r: 3 } });
  const b = snap({ profiles: { p1: profile('p1', 'A2', 2, 10), p3: profile('p3', 'C', 1, 4) } });
  const c = snap({ profiles: {} }, { profiles: { p2: 11 } });
  const s = (x: Snapshot) => stableStringify(x);
  assert.equal(s(merge(a, b)), s(merge(b, a)));
  assert.equal(s(merge(merge(a, b), c)), s(merge(a, merge(b, c))));
  const m = merge(a, b);
  assert.equal(s(merge(m, m)), s(m));
  assert.equal(s(merge(m, emptySnapshot())), s(m));
});

test('quá dung lượng thì bỏ bài làm cũ nhất trên iCloud', () => {
  const sessions: Record<string, Row> = {};
  for (let i = 0; i < 3000; i++) sessions[`s${i}`] = { ...session(`s${i}`, 'p1', i), pad: 'x'.repeat(200) };
  const big = snap({ profiles: { p1: profile('p1', 'An', 0, 1) }, sessions });
  const out = forCloud(big, 300_000);
  assert.ok(JSON.stringify(out).length <= 300_000);
  const kept = Object.values(out.rows.sessions).map((r) => Number(r.created_at));
  assert.ok(kept.length > 100 && Math.min(...kept) > 3000 - kept.length - 1, 'giữ bài mới nhất');
  assert.equal(big.rows.sessions.s0.id, 's0', 'không sửa ảnh chụp gốc');
});

test('tombstone quá 1 năm được dọn khỏi iCloud', () => {
  const now = 2_000_000_000_000;
  const out = forCloud(snap({}, { rewards: { old: now - 400 * 86_400_000, recent: now - 86_400_000 } }), 700_000, now);
  assert.deepEqual(Object.keys(out.del.rewards), ['recent']);
});

// MARK: - Trigger SQLite (giống migration v4 trong src/lib/db/database.ts)

test('migration v4 + trigger: đóng dấu thời gian, tombstone, áp dữ liệu iCloud', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE profiles (id TEXT PRIMARY KEY, name TEXT NOT NULL, avatar_uri TEXT, total_points INTEGER NOT NULL DEFAULT 0,
      grade INTEGER NOT NULL DEFAULT 2, created_at INTEGER NOT NULL, pending_spins INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE sessions (id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, created_at INTEGER NOT NULL);
    CREATE TABLE rewards (id TEXT PRIMARY KEY, name TEXT NOT NULL, cost INTEGER NOT NULL, emoji TEXT NOT NULL DEFAULT '🎁', sort_order INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE reward_redemptions (id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, reward_id TEXT NOT NULL, reward_name TEXT NOT NULL, cost INTEGER NOT NULL, created_at INTEGER NOT NULL);
    CREATE TABLE wheel_segments (id TEXT PRIMARY KEY, points INTEGER NOT NULL, color TEXT NOT NULL, sort_order INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    INSERT INTO profiles (id, name, created_at) VALUES ('old', 'Bé cũ', 1);
    INSERT INTO sessions (id, profile_id, created_at) VALUES ('s-old', 'old', 1);
  `);
  const upgradeAt = Date.now();
  for (const { table, pk } of SYNC_TABLES) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0;`);
    db.prepare(`UPDATE ${table} SET updated_at = ? WHERE updated_at = 0`).run(upgradeAt);
    db.exec(touchTriggers(table, pk));
  }
  db.exec('CREATE TABLE sync_tombstones (tbl TEXT NOT NULL, id TEXT NOT NULL, deleted_at INTEGER NOT NULL, PRIMARY KEY (tbl, id));');
  const get = (sql: string, ...args: (string | number)[]) => db.prepare(sql).get(...args) as Record<string, any>;

  assert.equal(get("SELECT updated_at FROM profiles WHERE id = 'old'").updated_at, upgradeAt, 'dữ liệu cũ mang mốc nâng cấp');

  db.exec("INSERT INTO profiles (id, name, created_at) VALUES ('p1', 'An', 5)");
  const t1 = get("SELECT updated_at FROM profiles WHERE id = 'p1'").updated_at;
  assert.ok(Math.abs(t1 - Date.now()) < 5000, 'thêm mới được đóng dấu bây giờ');

  db.exec("INSERT INTO rewards (id, name, cost, updated_at) VALUES ('seed-reward-0', 'Kem', 50, 1)");
  assert.equal(get("SELECT updated_at FROM rewards").updated_at, 1, 'dữ liệu mặc định giữ mốc 1');

  db.exec("UPDATE profiles SET total_points = total_points + 10 WHERE id = 'p1'");
  assert.ok(get("SELECT updated_at FROM profiles WHERE id = 'p1'").updated_at > t1, 'sửa thì mốc tăng');

  db.exec("INSERT INTO app_settings (key, value) VALUES ('parent_pin', '1234') ON CONFLICT(key) DO UPDATE SET value = excluded.value");
  const pinAt = get("SELECT updated_at FROM app_settings").updated_at;
  db.exec("INSERT INTO app_settings (key, value) VALUES ('parent_pin', '2468') ON CONFLICT(key) DO UPDATE SET value = excluded.value");
  assert.ok(get("SELECT updated_at FROM app_settings").updated_at > pinAt, 'đổi PIN thì mốc tăng');

  // Áp bản iCloud mới hơn: giữ đúng mốc của iCloud (trigger không đóng dấu lại).
  const upsert = db.prepare(`INSERT INTO profiles (id, name, created_at, updated_at) VALUES (?, ?, 5, ?)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, updated_at = excluded.updated_at WHERE excluded.updated_at >= profiles.updated_at`);
  const future = Date.now() + 60_000;
  assert.equal(upsert.run('p1', 'Minh An', future).changes, 1);
  assert.deepEqual({ ...get("SELECT name, updated_at FROM profiles WHERE id = 'p1'") }, { name: 'Minh An', updated_at: future });
  assert.equal(upsert.run('p1', 'Cũ hơn', future - 1).changes, 0, 'bản cũ hơn không ghi đè');

  db.exec("DELETE FROM rewards WHERE id = 'seed-reward-0'");
  assert.ok(get("SELECT deleted_at FROM sync_tombstones WHERE tbl = 'rewards' AND id = 'seed-reward-0'"), 'xoá để lại tombstone');
  db.exec("DELETE FROM profiles WHERE id = 'old'");
  assert.ok(get("SELECT 1 AS ok FROM sync_tombstones WHERE tbl = 'sessions' AND id = 's-old'"), 'xoá hồ sơ: bài làm (cascade) cũng có tombstone');
});

console.log(`\n${n} kiểm thử đạt`);
