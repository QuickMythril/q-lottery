export type Toast = {
  id: number;
  message: string;
  type?: 'info' | 'success' | 'error';
};

let nextId = 1;
type Listener = (t: Toast) => void;
const listeners = new Set<Listener>();

export function toast(message: string, type?: Toast['type']) {
  const t: Toast = { id: nextId++, message, type };
  for (const l of Array.from(listeners)) l(t);
}

export function addToastListener(fn: Listener) {
  listeners.add(fn);
}
export function removeToastListener(fn: Listener) {
  listeners.delete(fn);
}
