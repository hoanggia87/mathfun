import { AppState } from 'react-native';
import { create } from 'zustand';

import { ICloudKV, ChangeReason } from '../../../modules/icloud-kv';
import { getDb, SYNC_TABLES } from '@/lib/db/database';
import { getProfile } from '@/lib/db/profiles';
import { useProfileStore } from '@/store/profileStore';
import { DEMO_ENABLED } from '@/lib/demo';
import { onLocalChange } from './dirty';
import {
  CHILD_TABLES,
  emptySnapshot,
  forCloud,
  isLocalPhoto,
  LOCAL_ONLY_SETTINGS,
  merge,
  parseSnapshot,
  PHOTO_AVATAR,
  rowsEqual,
  stableStringify,
  type Row,
  type Snapshot,
} from './snapshot';

/**
 * Đồng bộ hồ sơ, bài làm, điểm, quà, vòng quay và mã PIN qua iCloud của Apple ID đang đăng nhập
 * (NSUbiquitousKeyValueStore), giống Cửu Chương Vui. Không đăng nhập iCloud thì vẫn lưu trên máy.
 */
const CLOUD_KEY = 'data.v1';

/** Tăng mỗi lần dữ liệu từ máy khác được áp vào máy này: màn hình đang mở dùng nó để tải lại. */
export const useSyncStore = create<{ version: number }>(() => ({ version: 0 }));

const enabled = !!ICloudKV && !DEMO_ENABLED;
let running: Promise<void> | null = null;
let again = false;
let timer: ReturnType<typeof setTimeout> | null = null;

/** Đọc toàn bộ dữ liệu cần đồng bộ trên máy thành ảnh chụp. */
async function readLocal(): Promise<Snapshot> {
  const db = await getDb();
  const snap = emptySnapshot();
  for (const { table, pk } of SYNC_TABLES) {
    const rows = await db.getAllAsync<Row>(`SELECT * FROM ${table}`);
    const map: Record<string, Row> = {};
    for (const r of rows) {
      if (table === 'app_settings' && LOCAL_ONLY_SETTINGS.has(String(r.key))) continue;
      map[String(r[pk])] = table === 'profiles' && isLocalPhoto(r.avatar_uri) ? { ...r, avatar_uri: PHOTO_AVATAR } : r;
    }
    snap.rows[table] = map;
    snap.del[table] = {};
  }
  const dels = await db.getAllAsync<{ tbl: string; id: string; deleted_at: number }>('SELECT * FROM sync_tombstones');
  for (const d of dels) (snap.del[d.tbl] ??= {})[d.id] = d.deleted_at;
  return snap;
}

/** Áp những gì khác giữa máy này và bản đã gộp. Trả về true nếu có thay đổi. */
async function applyMerged(local: Snapshot, merged: Snapshot): Promise<boolean> {
  const db = await getDb();
  let changed = false;
  const columns: Record<string, Set<string>> = {};
  for (const { table } of SYNC_TABLES) {
    const info = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
    columns[table] = new Set(info.map((c) => c.name));
  }

  await db.withTransactionAsync(async () => {
    // Xoá trước (bảng con trước hồ sơ), rồi thêm/sửa (hồ sơ trước bảng con).
    const order = [...SYNC_TABLES].sort((x, y) => Number(!!CHILD_TABLES[y.table]) - Number(!!CHILD_TABLES[x.table]));
    for (const { table, pk } of order) {
      const want = merged.rows[table] ?? {};
      for (const id of Object.keys(local.rows[table] ?? {})) {
        if (want[id]) continue;
        const deletedAt = merged.del[table]?.[id];
        // Có mốc xoá: chỉ xoá nếu bản trên máy không được sửa sau đó (vd. vừa sửa trong lúc đồng bộ).
        const res =
          deletedAt === undefined
            ? await db.runAsync(`DELETE FROM ${table} WHERE ${pk} = ?`, id)
            : await db.runAsync(`DELETE FROM ${table} WHERE ${pk} = ? AND updated_at <= ?`, id, deletedAt);
        if (res.changes > 0) changed = true;
      }
    }
    for (const { table, pk } of [...order].reverse()) {
      const have = local.rows[table] ?? {};
      for (const [id, row] of Object.entries(merged.rows[table] ?? {})) {
        if (rowsEqual(have[id], row)) continue;
        const data: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(row)) if (columns[table].has(k)) data[k] = v;
        // Máy này đang có ảnh riêng thì giữ ảnh của máy (iCloud chỉ biết là "có ảnh").
        if (table === 'profiles' && data.avatar_uri === PHOTO_AVATAR && have[id]?.avatar_uri === PHOTO_AVATAR) {
          delete data.avatar_uri;
        }
        const cols = Object.keys(data);
        const updates = cols.filter((c) => c !== pk).map((c) => `${c} = excluded.${c}`);
        const res = await db.runAsync(
          `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})
           ON CONFLICT(${pk}) DO UPDATE SET ${updates.join(', ')}
           WHERE excluded.updated_at >= ${table}.updated_at`,
          ...(cols.map((c) => data[c]) as (string | number | null)[])
        );
        if (res.changes > 0) changed = true;
      }
    }
    // Mốc xoá: giữ mốc của bản gộp (trigger vừa ghi mốc "bây giờ" khi xoá ở trên).
    for (const [table, dels] of Object.entries(merged.del)) {
      for (const [id, at] of Object.entries(dels)) {
        if (local.del[table]?.[id] === at) continue;
        await db.runAsync('INSERT OR REPLACE INTO sync_tombstones (tbl, id, deleted_at) VALUES (?, ?, ?)', table, id, at);
      }
    }
  });
  return changed;
}

async function syncOnce(): Promise<void> {
  if (!ICloudKV) return;
  const remoteRaw = ICloudKV.getString(CLOUD_KEY);
  const remote = parseSnapshot(remoteRaw);
  const local = await readLocal();
  const merged = remote ? merge(local, remote) : merge(local, emptySnapshot());

  if (await applyMerged(local, merged)) {
    // Hồ sơ đang mở (điểm, lượt quay, tên…) lấy lại bản mới nhất.
    const current = useProfileStore.getState().current;
    if (current) {
      const fresh = await getProfile(current.id);
      if (fresh) useProfileStore.getState().setCurrent(fresh);
    }
    useSyncStore.setState((s) => ({ version: s.version + 1 }));
  }

  const out = forCloud(merged);
  if (!remote || stableStringify(out) !== stableStringify(forCloud(remote))) {
    ICloudKV.setString(CLOUD_KEY, JSON.stringify(out));
    ICloudKV.synchronize();
  }
}

/** Đồng bộ ngay (các lần gọi chồng nhau được gộp lại). */
export function syncNow(): Promise<void> {
  if (!enabled) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    try {
      do {
        again = false;
        await syncOnce();
      } while (again);
    } catch (e) {
      console.warn('[iCloud] đồng bộ lỗi', e);
    } finally {
      running = null;
    }
  })();
  return running;
}

/** Gom các thay đổi liên tiếp (vd. lưu bài làm + cộng điểm) thành một lần đồng bộ. */
function scheduleSync(delay = 1500) {
  if (!enabled) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void syncNow();
  }, delay);
}

let started = false;

/** Gọi một lần khi app mở (sau khi cơ sở dữ liệu sẵn sàng). */
export function startCloudSync(): void {
  if (!enabled || started || !ICloudKV) return;
  started = true;
  ICloudKV.synchronize();
  ICloudKV.addListener('onChange', (e) => {
    if (e.reason === ChangeReason.quotaViolation) {
      console.warn('[iCloud] vượt dung lượng kho key-value');
      return;
    }
    void syncNow();
  });
  onLocalChange(() => scheduleSync());
  AppState.addEventListener('change', (s) => {
    if (s === 'active') {
      ICloudKV?.synchronize();
      void syncNow();
    } else if (s === 'background' && timer) {
      clearTimeout(timer);
      timer = null;
      void syncNow();
    }
  });
  void syncNow();
}
