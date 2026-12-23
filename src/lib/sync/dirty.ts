/** Báo "dữ liệu trên máy vừa đổi" mà không kéo module đồng bộ vào các file db (tránh vòng import). */
type Listener = () => void;
const listeners = new Set<Listener>();

export function onLocalChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function markDirty(): void {
  listeners.forEach((fn) => fn());
}
