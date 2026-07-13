
import type { LocalToast } from '../../types';
import { AlertTriangle } from 'lucide-react';

interface ToastContainerProps {
  toasts: LocalToast[];
}

export default function ToastContainer({ toasts }: ToastContainerProps) {
  return (
    <div className="toast-container">
      {toasts.map(toast => (
        <div key={toast.id} className={`toast glass-panel ${toast.status === 'warning' ? 'toast-warning' : ''}`}>
          <AlertTriangle size={18} style={{ color: toast.status === 'warning' ? 'var(--color-warning)' : 'var(--color-expense)' }} />
          <div>
            <div style={{ fontWeight: 'bold', fontSize: '0.8125rem' }}>System Alert</div>
            <div style={{ fontSize: '0.75rem', marginTop: '2px', color: 'var(--text-primary)' }}>{toast.message}</div>
            <div style={{ fontSize: '0.625rem', marginTop: '4px', color: 'var(--text-muted)' }}>{toast.timestamp}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
