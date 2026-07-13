
import type { Summary } from '../../types';
import { DollarSign, ArrowUpRight, ArrowDownRight, TrendingUp, TrendingDown } from 'lucide-react';

interface SummaryCardsProps {
  summary: Summary;
}

export default function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="summary-grid">
      <div className="summary-card glass-panel primary">
        <div className="card-header-row">
          <span>Net Capital Balance</span>
          <div className="card-icon-box">
            <DollarSign size={16} />
          </div>
        </div>
        <div className="card-val">${summary.balance.toFixed(2)}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
          Liquid cash assets
        </div>
      </div>

      <div className="summary-card glass-panel income">
        <div className="card-header-row">
          <span>Total Inflow</span>
          <div className="card-icon-box">
            <ArrowUpRight size={16} />
          </div>
        </div>
        <div className="card-val">${summary.total_income.toFixed(2)}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--color-income-light)', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <TrendingUp size={12} /> Salary & deposits
        </div>
      </div>

      <div className="summary-card glass-panel expense">
        <div className="card-header-row">
          <span>Total Outflow</span>
          <div className="card-icon-box">
            <ArrowDownRight size={16} />
          </div>
        </div>
        <div className="card-val">${summary.total_expense.toFixed(2)}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--color-expense-light)', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <TrendingDown size={12} /> Bills & spending
        </div>
      </div>
    </div>
  );
}
