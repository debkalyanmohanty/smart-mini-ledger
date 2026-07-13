
import { useState } from 'react';
import { Info } from 'lucide-react';

interface RuleFormProps {
  onSubmit: (pattern: string, category: string, onSuccess: () => void) => void;
}

export default function RuleForm({ onSubmit }: RuleFormProps) {
  const [rulePattern, setRulePattern] = useState<string>('');
  const [ruleCategory, setRuleCategory] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rulePattern || !ruleCategory) return;
    
    onSubmit(rulePattern, ruleCategory, () => {
      setRulePattern('');
      setRuleCategory('');
    });
  };

  return (
    <div className="settings-card glass-panel">
      <span className="widget-title" style={{ display: 'block', marginBottom: '16px' }}>Configure Auto-Categorization Rule</span>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Keyword pattern (match string or regex)</label>
          <input
            type="text"
            className="form-input"
            placeholder="e.g. Starbucks, Uber, Netflix"
            value={rulePattern}
            onChange={(e) => setRulePattern(e.target.value)}
          />
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Info size={12} /> Case-insensitive keyword matching.
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Target Category to Auto-Assign</label>
          <input
            type="text"
            className="form-input"
            placeholder="e.g. Food, Transportation, Entertainment"
            value={ruleCategory}
            onChange={(e) => setRuleCategory(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
          Create Classification Rule
        </button>
      </form>
    </div>
  );
}
