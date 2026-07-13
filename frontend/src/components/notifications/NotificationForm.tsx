
import { useState } from 'react';

interface NotificationFormProps {
  onSubmit: (data: { type: 'webhook' | 'email_mock' | 'browser_toast'; target: string; category: string; threshold_amount: number }, onSuccess: () => void) => void;
}

export default function NotificationForm({ onSubmit }: NotificationFormProps) {
  const [notifType, setNotifType] = useState<'webhook' | 'email_mock' | 'browser_toast'>('browser_toast');
  const [notifTarget, setNotifTarget] = useState<string>('browser');
  const [notifCategory, setNotifCategory] = useState<string>('all');
  const [notifThreshold, setNotifThreshold] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTarget || !notifThreshold) return;

    onSubmit({
      type: notifType,
      target: notifTarget,
      category: notifCategory,
      threshold_amount: parseFloat(notifThreshold)
    }, () => {
      setNotifThreshold('');
    });
  };

  return (
    <div className="settings-card glass-panel">
      <span className="widget-title" style={{ display: 'block', marginBottom: '16px' }}>Configure Spending Threshold Alert</span>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Alert Channel Type</label>
          <select
            className="form-input"
            value={notifType}
            onChange={(e) => {
              const val = e.target.value as any;
              setNotifType(val);
              if (val === 'browser_toast') setNotifTarget('browser');
              else if (val === 'email_mock') setNotifTarget('user@example.com');
              else setNotifTarget('');
            }}
          >
            <option value="browser_toast">In-App Browser Toast (SSE)</option>
            <option value="email_mock">Simulated Email Logger</option>
            <option value="webhook">Slack/Discord Custom Webhook</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Dispatch Target URL / Address</label>
          <input
            type="text"
            className="form-input"
            placeholder={notifType === 'webhook' ? 'https://discord.com/api/webhooks/...' : 'Target endpoint'}
            value={notifTarget}
            onChange={(e) => setNotifTarget(e.target.value)}
            disabled={notifType === 'browser_toast'}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Category Limit</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Food"
              value={notifCategory}
              onChange={(e) => setNotifCategory(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Monthly Cap ($)</label>
            <input
              type="number"
              className="form-input"
              placeholder="e.g. 150"
              value={notifThreshold}
              onChange={(e) => setNotifThreshold(e.target.value)}
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
          Enable Budget Watcher
        </button>
      </form>
    </div>
  );
}
