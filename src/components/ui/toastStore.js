// Gentle toasts (with optional Undo). Kept outside React so the store can use it.
import { create } from 'zustand';

let next = 1;
export const useToasts = create(() => ({ items: [] }));

export function toast({ message, action, duration = 6000 }) {
  const id = next++;
  useToasts.setState((s) => ({ items: [...s.items, { id, message, action }] }));
  setTimeout(() => dismissToast(id), duration);
  return id;
}

export function dismissToast(id) {
  useToasts.setState((s) => ({ items: s.items.filter((t) => t.id !== id) }));
}
