
import { DollarSign, Plus } from 'lucide-react';

interface WelcomeStateProps {
  onAddTransaction: () => void;
}

export default function WelcomeState({ onAddTransaction }: WelcomeStateProps) {
  return (
    <div className="glass-panel" style={{ padding: '48px 32px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
      <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <DollarSign size={28} style={{ color: 'var(--color-primary-light)' }} />
      </div>
      <h2 style={{ fontSize: '1.375rem', fontWeight: '700' }}>Welcome to Smart-Flow Ledger</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem', maxWidth: '480px', lineHeight: '1.6' }}>
        Your personal financial command center. Start by logging your first transaction to see live analytics, budget tracking, and smart categorization in action.
      </p>
      <button className="btn btn-primary" style={{ marginTop: '8px' }} onClick={onAddTransaction}>
        <Plus size={16} /> Add Your First Transaction
      </button>
    </div>
  );
}
