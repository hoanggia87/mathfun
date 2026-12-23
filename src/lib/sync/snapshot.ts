/**
 * Ảnh chụp dữ liệu để đồng bộ qua iCloud (cùng Apple ID), theo cách của Cửu Chương Vui:
 * mỗi bản ghi mang mốc sửa `updated_at` (ms); bản nào sửa sau thì thắng. Bản ghi bị xoá để lại
 * tombstone (mốc xoá) nên mọi bản cũ hơn mốc đó bị bỏ trên mọi máy.
 *
 * File này không phụ thuộc React Native để có thể kiểm thử bằng Node (scripts/test-sync.ts).
 */

export type Row = Record<string, unknown> & { updated_at: number };

export type Snapshot = {
  v: 1;
  /** bảng → khoá chính → bản ghi */
  rows: Record<string, Record<string, Row>>;
  /** bảng → khoá chính → mốc xoá */
  del: Record<string, Record<string, number>>;
};

/** Bảng con: bỏ bản ghi khi hồ sơ cha không còn. */
export const CHILD_TABLES: Record<string, string> = {
  sessions: 'profile_id',
  reward_redemptions: 'profile_id',
};

/** Cài đặt chỉ thuộc từng máy, không đồng bộ. */
export const LOCAL_ONLY_SETTINGS = new Set(['sound_enabled']);

/** Ảnh đại diện chọn từ thư viện là file trên từng máy: lên iCloud chỉ ghi dấu này. */
export const PHOTO_AVATAR = 'photo:local';

export function isLocalPhoto(uri: unknown): boolean {
  return typeof uri === 'string' && uri !== PHOTO_AVATAR && /^(file:|\/|ph:|assets-library:|content:)/.test(uri);
}

export const emptySnapshot = (): Snapshot => ({ v: 1, rows: {}, del: {} });

/** JSON có khoá sắp xếp, để so sánh hai ảnh chụp không phụ thuộc thứ tự cột. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(',')}}`;
}

export function rowsEqual(a: Row | undefined, b: Row | undefined): boolean {
  if (!a || !b) return a === b;
  return stableStringify(a) === stableStringify(b);
}

function newer(a: Row | undefined, b: Row | undefined): Row | undefined {
  if (!a) return b;
  if (!b) return a;
  if (a.updated_at !== b.updated_at) return a.updated_at > b.updated_at ? a : b;
  // Cùng mốc: chọn cố định theo nội dung để mọi máy ra cùng kết quả.
  return stableStringify(a) >= stableStringify(b) ? a : b;
}

/** Gộp hai ảnh chụp. Giao hoán và luỹ đẳng: máy nào gộp trước cũng ra cùng kết quả. */
export function merge(a: Snapshot, b: Snapshot): Snapshot {
  const out = emptySnapshot();
  const tables = new Set([...Object.keys(a.rows), ...Object.keys(b.rows), ...Object.keys(a.del), ...Object.keys(b.del)]);

  for (const t of tables) {
    const del: Record<string, number> = {};
    for (const src of [a.del[t] ?? {}, b.del[t] ?? {}]) {
      for (const [id, at] of Object.entries(src)) del[id] = Math.max(del[id] ?? 0, at);
    }
    const rows: Record<string, Row> = {};
    const ra = a.rows[t] ?? {};
    const rb = b.rows[t] ?? {};
    for (const id of new Set([...Object.keys(ra), ...Object.keys(rb)])) {
      const row = newer(ra[id], rb[id]);
      if (row && row.updated_at > (del[id] ?? 0)) rows[id] = row;
    }
    out.rows[t] = rows;
    out.del[t] = del;
  }

  // Bài làm / lần đổi quà của hồ sơ đã xoá thì bỏ theo.
  const profiles = out.rows.profiles ?? {};
  for (const [t, fk] of Object.entries(CHILD_TABLES)) {
    const rows = out.rows[t];
    if (!rows) continue;
    for (const [id, row] of Object.entries(rows)) {
      if (!profiles[String(row[fk])]) delete rows[id];
    }
  }
  return out;
}

/**
 * Bản đẩy lên iCloud: kho key-value giới hạn 1 MB, nên khi quá lớn thì bỏ bớt bài làm cũ nhất
 * (chỉ trên iCloud; máy nào đã có vẫn giữ). Tombstone quá 1 năm cũng được dọn.
 */
export function forCloud(s: Snapshot, maxChars = 700_000, now = Date.now()): Snapshot {
  const out: Snapshot = { v: 1, rows: { ...s.rows }, del: {} };
  const yearAgo = now - 365 * 86_400_000;
  for (const [t, dels] of Object.entries(s.del)) {
    out.del[t] = Object.fromEntries(Object.entries(dels).filter(([, at]) => at > yearAgo));
  }
  let json = JSON.stringify(out);
  const sessions = s.rows.sessions;
  if (json.length <= maxChars || !sessions) return out;

  const sorted = Object.values(sessions).sort((x, y) => Number(y.created_at ?? 0) - Number(x.created_at ?? 0));
  let keep = sorted.length;
  while (keep > 0 && json.length > maxChars) {
    keep = Math.floor(keep * 0.85);
    out.rows = { ...s.rows, sessions: Object.fromEntries(sorted.slice(0, keep).map((r) => [String(r.id), r])) };
    json = JSON.stringify(out);
  }
  return out;
}

export function parseSnapshot(raw: string | null | undefined): Snapshot | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    if (s && s.v === 1 && typeof s.rows === 'object' && typeof s.del === 'object') return s as Snapshot;
  } catch {
    // Dữ liệu hỏng: coi như chưa có, lần ghi sau sẽ thay.
  }
  return null;
}
