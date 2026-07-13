
import { useState, useEffect } from 'react';
import type { CategoryRule, Transaction } from '../../types';

interface TransactionModalProps {
  show: boolean;
  onClose: () => void;
  onSubmit: (payload: Partial<Transaction>, onSuccess: () => void) => void;
  rules: CategoryRule[];
}

export default function TransactionModal({ show, onClose, onSubmit, rules }: TransactionModalProps) {
  const [txDesc, setTxDesc] = useState<string>('');
  const [txAmount, setTxAmount] = useState<string>('');
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txCategory, setTxCategory] = useState<string>('');
  const [txDate, setTxDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [smartSuggestion, setSmartSuggestion] = useState<string>('');

  useEffect(() => {
    if (!txDesc) {
      setSmartSuggestion('');
      return;
    }

    const matched = rules.find(rule => {
      const descLower = txDesc.toLowerCase();
      const patLower = rule.pattern.toLowerCase();
      
      if (descLower.includes(patLower)) return true;

      try {
        const rx = new RegExp(patLower, 'i');
        if (rx.test(txDesc)) return true;
      } catch (e) {}

      return false;
    });

    if (matched && matched.is_active) {
      setSmartSuggestion(matched.category);
    } else {
      setSmartSuggestion('');
    }
  }, [txDesc, rules]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txDesc || !txAmount) {
      return;
    }

    const payload: Partial<Transaction> = {
      description: txDesc.trim(),
      amount: parseFloat(txAmount),
      type: txType,
      category: txCategory.trim() || 'Uncategorized',
      date: new Date(txDate).toISOString()
    };

    onSubmit(payload, () => {
      setTxDesc('');
      setTxAmount('');
      setTxType('expense');
      setTxCategory('');
      setTxDate(new Date().toISOString().split('T')[0]);
      setSmartSuggestion('');
      onClose();
    });
  };

  if (!show) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box glass-panel" onClick={(e) => e.stopPropagation()}>
        <span className="widget-title" style={{ display: 'block', marginBottom: '20px' }}>Log New Transaction</span>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Description / Payee</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Spotify subscription, salary payment"
              value={txDesc}
              onChange={(e) => setTxDesc(e.target.value)}
              required
            />
            
            {smartSuggestion && (
              <div className="suggestions-box">
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>Suggestion:</span>
                <button
                  type="button"
                  className="suggestion-chip"
                  onClick={() => setTxCategory(smartSuggestion)}
                >
                  Assign to "{smartSuggestion}"
                </button>
              </div>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Flow Direction</label>
              <select
                className="form-input"
                value={txType}
                onChange={(e) => setTxType(e.target.value as 'income' | 'expense')}
              >
                <option value="expense">Expense (Outflow)</option>
                <option value="income">Income (Inflow)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Amount ($)</label>
              <input
                type="number"
                step="0.01"
                className="form-input"
                placeholder="0.00"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Food, Salary, Transport"
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Transaction Date</label>
              <input
                type="date"
                className="form-input"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '28px' }}>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              Log Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
