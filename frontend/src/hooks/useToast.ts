import { useState } from 'react';
import type { LocalToast } from '../types';

export function useToast() {
  const [toastList, setToastList] = useState<LocalToast[]>([]);

  const addToast = (message: string, status: string = 'success') => {
    const id = Math.random().toString(36).substr(2, 9);
    const newToast: LocalToast = {
      id,
      message,
      status,
      timestamp: new Date().toLocaleTimeString(),
    };
    setToastList(prev => [...prev, newToast]);

    // Auto remove toast after 5 seconds
    setTimeout(() => {
      setToastList(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  return { toastList, addToast };
}
