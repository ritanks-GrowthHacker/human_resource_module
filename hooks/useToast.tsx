'use client';

import { create } from 'zustand';
import { ToastType } from '@/components/common/Toast';

interface ToastState {
  isOpen: boolean;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  showToast: (type: ToastType, title: string, message?: string, duration?: number) => void;
  hideToast: () => void;
}

export const useToast = create<ToastState>((set) => ({
  isOpen: false,
  type: 'info',
  title: '',
  message: '',
  duration: 4000,
  showToast: (type, title, message, duration = 4000) => {
    set({ isOpen: true, type, title, message, duration });
  },
  hideToast: () => {
    set({ isOpen: false });
  },
}));
