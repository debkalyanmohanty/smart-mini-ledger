
import type { DetectedSubscription } from '../../types';
import { Clock } from 'lucide-react';

interface SubscriptionGridProps {
  subscriptions: DetectedSubscription[];
}

export default function SubscriptionGrid({ subscriptions }: SubscriptionGridProps) {
  return (
    <div className="subscription-grid">
      {subscriptions.length === 0 ? (
        <div className="glass-panel" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          No subscriptions detected yet. Requires at least 3 transactions of a similar name/amount spaced at consistent intervals (e.g. weekly or monthly bills).
        </div>
      ) : (
        subscriptions.map((sub, i) => (
          <div key={i} className="widget glass-panel sub-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: '700', fontSize: '1.0625rem' }}>{sub.merchant}</span>
              <span className="badge badge-category">{sub.category}</span>
            </div>
            
            <div className="sub-val">${sub.average_amount.toFixed(2)}</div>
            
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              Detected Interval: <strong style={{ color: '#fff', textTransform: 'capitalize' }}>{sub.period}</strong>
            </div>

            <div className="sub-meta">
              <span>Occurrences: {sub.count} times</span>
              <span>Confidence: {Math.round(sub.confidence_score * 100)}%</span>
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '14px', paddingTop: '10px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Clock size={12} style={{ color: 'var(--color-primary-light)' }} />
              <span>Next Projected Charge: <strong>{new Date(sub.next_projected).toLocaleDateString(undefined, { dateStyle: 'medium' })}</strong></span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
