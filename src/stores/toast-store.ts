import { create } from 'zustand';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastState {
  toasts: ToastItem[];
  push: (toast: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>(set => ({
  toasts: [],
  push: toast => {
    const id = crypto.randomUUID();
    set(state => ({ toasts: [...state.toasts, { ...toast, id }] }));
    window.setTimeout(() => {
      set(state => ({ toasts: state.toasts.filter(item => item.id !== id) }));
    }, 4000);
  },
  dismiss: id => {
    set(state => ({ toasts: state.toasts.filter(item => item.id !== id) }));
  },
}));

export const toast = {
  success(title: string, description?: string) {
    useToastStore.getState().push({ title, description, variant: 'success' });
  },
  error(title: string, description?: string) {
    useToastStore.getState().push({ title, description, variant: 'error' });
  },
  info(title: string, description?: string) {
    useToastStore.getState().push({ title, description, variant: 'info' });
  },
};

export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return '操作失败，请稍后重试';
}
