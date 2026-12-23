// SQL cho đồng bộ iCloud, tách riêng (không phụ thuộc expo-sqlite) để kiểm thử bằng Node: scripts/test-sync.ts

/** Các bảng được đồng bộ qua iCloud (xem src/lib/sync). */
export const SYNC_TABLES = [
  { table: 'profiles', pk: 'id' },
  { table: 'sessions', pk: 'id' },
  { table: 'rewards', pk: 'id' },
  { table: 'reward_redemptions', pk: 'id' },
  { table: 'wheel_segments', pk: 'id' },
  { table: 'app_settings', pk: 'key' },
] as const;

const NOW_MS = "CAST((julianday('now') - 2440587.5) * 86400000 AS INTEGER)";

/**
 * Tự đóng dấu updated_at khi thêm/sửa (trừ khi câu lệnh tự đặt updated_at, như lúc áp dữ liệu iCloud),
 * và ghi tombstone khi xoá. Nhờ vậy các hàm ghi dữ liệu không phải nhớ cập nhật mốc thời gian.
 */
export function touchTriggers(table: string, pk: string): string {
  return `
    CREATE TRIGGER IF NOT EXISTS ${table}_sync_ins AFTER INSERT ON ${table}
    WHEN NEW.updated_at = 0
    BEGIN
      UPDATE ${table} SET updated_at = ${NOW_MS} WHERE ${pk} = NEW.${pk};
    END;
    CREATE TRIGGER IF NOT EXISTS ${table}_sync_upd AFTER UPDATE ON ${table}
    WHEN NEW.updated_at = OLD.updated_at
    BEGIN
      UPDATE ${table} SET updated_at = MAX(${NOW_MS}, OLD.updated_at + 1) WHERE ${pk} = NEW.${pk};
    END;
    CREATE TRIGGER IF NOT EXISTS ${table}_sync_del AFTER DELETE ON ${table}
    BEGIN
      INSERT OR REPLACE INTO sync_tombstones (tbl, id, deleted_at) VALUES ('${table}', OLD.${pk}, ${NOW_MS});
    END;
  `;
}
