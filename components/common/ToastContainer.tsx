'use client';

import Toast from './Toast';
import { useToast } from '@/hooks/useToast';

export default function ToastContainer() {
  const { isOpen, type, title, message, duration, hideToast } = useToast();

  return (
    <Toast
      isOpen={isOpen}
      onClose={hideToast}
      type={type}
      title={title}
      message={message}
      duration={duration}
    />
  );
}
