import { reactive } from 'vue';

export type ToastTone = 'success' | 'error';
export const toasts = reactive<{ id: number; message: string; tone: ToastTone }[]>([]);
let nextId = 1;

export function showToast(message: string, tone: ToastTone = 'success'): void {
  const id = nextId++;
  toasts.push({ id, message, tone });
  setTimeout(() => {
    const i = toasts.findIndex((x) => x.id === id);
    if (i >= 0) toasts.splice(i, 1);
  }, 2800);
}
