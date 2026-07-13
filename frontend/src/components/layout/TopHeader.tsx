
import type { TabName } from '../../types';
import { RefreshCw, Plus } from 'lucide-react';

interface TopHeaderProps {
  currentTab: TabName;
  isLoading: boolean;
  onRefresh: () => void;
  onAddTransaction: () => void;
}

export default function TopHeader({ currentTab, isLoading, onRefresh, onAddTransaction }: TopHeaderProps) {
  return (
    <header className="top-header">
      <div className="page-title">
        <h1>
          {currentTab === 'dashboard' && "Overview"}
          {currentTab === 'transactions' && "Ledger Records"}
          {currentTab === 'rules' && "Classification Rules"}
          {currentTab === 'recurring' && "Recurring Subscriptions"}
          {currentTab === 'notifications' && "Budget Alert Channels"}
        </h1>
        <p>
          {currentTab === 'dashboard' && "Track your budget, cashflow, and automatic categorizations."}
          {currentTab === 'transactions' && "Search, filter, and audit all incoming and outgoing payments."}
          {currentTab === 'rules' && "Manage substring matching rules that auto-assign categories."}
          {currentTab === 'recurring' && "Subscriptions and bills detected via timing-consistency algorithms."}
          {currentTab === 'notifications' && "Set category limit caps and configure Slack/Discord Webhooks."}
        </p>
      </div>

      <div className="header-actions">
        <button className="btn btn-secondary" onClick={onRefresh} disabled={isLoading}>
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
        <button className="btn btn-primary" onClick={onAddTransaction}>
          <Plus size={14} />
          <span>Add Transaction</span>
        </button>
      </div>
    </header>
  );
}
