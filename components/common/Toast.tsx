'use client';

import { useEffect } from 'react';
import { CheckCircle2, XCircle, AlertCircle, Info, X } from 'lucide-react';
import Portal from './Portal';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  isOpen: boolean;
  onClose: () => void;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

export default function Toast({
  isOpen,
  onClose,
  type,
  title,
  message,
  duration = 4000,
}: ToastProps) {
  useEffect(() => {
    if (isOpen && duration > 0) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [isOpen, duration, onClose]);

  if (!isOpen) return null;

  const styles = {
    success: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      iconBg: 'bg-green-100',
      icon: <CheckCircle2 className="w-6 h-6 text-green-600" />,
      titleColor: 'text-green-800',
      messageColor: 'text-green-600',
    },
    error: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      iconBg: 'bg-red-100',
      icon: <XCircle className="w-6 h-6 text-red-600" />,
      titleColor: 'text-red-800',
      messageColor: 'text-red-600',
    },
    warning: {
      bg: 'bg-orange-50',
      border: 'border-orange-200',
      iconBg: 'bg-orange-100',
      icon: <AlertCircle className="w-6 h-6 text-orange-600" />,
      titleColor: 'text-orange-800',
      messageColor: 'text-orange-600',
    },
    info: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      iconBg: 'bg-blue-100',
      icon: <Info className="w-6 h-6 text-blue-600" />,
      titleColor: 'text-blue-800',
      messageColor: 'text-blue-600',
    },
  };

  const style = styles[type];

  return (
    <div className="fixed top-4 right-4 z-9999 animate-slideInRight">
      <div
        className={`${style.bg} ${style.border} border-2 rounded-2xl shadow-2xl p-4 min-w-[320px] max-w-md backdrop-blur-sm`}
      >
        <div className="flex items-start gap-3">
          <div className={`${style.iconBg} rounded-xl p-2 shrink-0`}>
            {style.icon}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className={`font-semibold ${style.titleColor} text-sm`}>
              {title}
            </h3>
            {message && (
              <p className={`text-sm ${style.messageColor} mt-1`}>
                {message}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="shrink-0 p-1 hover:bg-white/50 rounded-lg transition-colors"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>
    </div>
  );
}
