
import type { CategoryRule } from '../../types';
import { RefreshCw, Trash2 } from 'lucide-react';

interface RuleListProps {
  rules: CategoryRule[];
  onToggle: (rule: CategoryRule) => void;
  onDelete: (id: string) => void;
  onReapply: () => void;
}

export default function RuleList({ rules, onToggle, onDelete, onReapply }: RuleListProps) {
  return (
    <div className="settings-card glass-panel" style={{ flex: '2 1 500px' }}>
      <div className="widget-header" style={{ marginBottom: '12px' }}>
        <span className="widget-title">Active Match Rules</span>
        <button className="btn btn-secondary btn-sm" onClick={onReapply}>
          <RefreshCw size={12} /> Re-apply Rules
        </button>
      </div>
      <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
        Incoming payments matching these strings will be automatically sorted into categories. Click Re-apply to sort older uncategorized items.
      </p>

      <div className="rules-list">
        {rules.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            No custom rules defined yet.
          </div>
        ) : (
          rules.map(rule => (
            <div key={rule.id} className="rule-item">
              <div>
                <div style={{ fontWeight: '700', fontSize: '0.875rem' }}>
                  If description contains <code style={{ color: 'var(--color-primary-light)', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>"{rule.pattern}"</code>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  Assign to Category: <span className="badge badge-category">{rule.category}</span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button
                  className={`btn btn-secondary btn-sm`}
                  style={{ padding: '4px 10px', fontSize: '0.75rem', background: rule.is_active ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255,255,255,0.03)', color: rule.is_active ? 'var(--color-income-light)' : 'var(--text-muted)' }}
                  onClick={() => onToggle(rule)}
                >
                  {rule.is_active ? 'Active' : 'Disabled'}
                </button>
                <button className="icon-btn delete" onClick={() => onDelete(rule.id)}>
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
