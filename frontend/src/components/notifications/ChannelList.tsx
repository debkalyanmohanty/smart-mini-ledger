
import type { NotificationChannel, NotificationLog } from '../../types';
import { Trash2 } from 'lucide-react';

interface ChannelListProps {
  channels: NotificationChannel[];
  logs: NotificationLog[];
  onDeleteChannel: (id: string) => void;
}

export default function ChannelList({ channels, logs, onDeleteChannel }: ChannelListProps) {
  return (
    <div className="settings-card glass-panel" style={{ flex: '2 1 500px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <span className="widget-title" style={{ display: 'block', marginBottom: '12px' }}>Threshold Configurations</span>
        <div className="rules-list">
          {channels.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No threshold alerts configured yet.</div>
          ) : (
            channels.map(ch => (
              <div key={ch.id} className="rule-item" style={{ fontSize: '0.8125rem' }}>
                <div>
                  <div>If monthly spend on <strong style={{ color: 'var(--color-primary-light)' }}>{ch.category}</strong> exceeds <strong>${ch.threshold_amount}</strong></div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Dispatch via: <code style={{ textTransform: 'uppercase' }}>{ch.type}</code> ({ch.target})
                  </div>
                </div>
                <button className="icon-btn delete" onClick={() => onDeleteChannel(ch.id)}>
                  <Trash2 size={12} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
        <span className="widget-title" style={{ display: 'block', marginBottom: '12px' }}>Dispatched Notification Feed (Logs)</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
          {logs.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No recent alert dispatches.</div>
          ) : (
            logs.map(log => (
              <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.03)', padding: '8px 12px', borderRadius: '6px', fontSize: '0.75rem' }}>
                <span style={{ color: 'var(--text-primary)', maxWidth: '75%' }}>{log.message}</span>
                <span style={{ color: log.status === 'success' ? 'var(--color-income-light)' : 'var(--color-expense-light)' }}>
                  {log.status === 'success' ? 'Dispatched' : 'Failed'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
