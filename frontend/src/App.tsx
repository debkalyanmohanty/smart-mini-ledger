
import { useState } from 'react';
import type { TabName } from './types';
import { useToast } from './hooks/useToast';
import { useLedger } from './hooks/useLedger';
import { useSSE } from './hooks/useSSE';
import { Repeat } from 'lucide-react';

// Layout
import Sidebar from './components/layout/Sidebar';
import TopHeader from './components/layout/TopHeader';

// Common
import ToastContainer from './components/common/ToastContainer';
import OfflineBanner from './components/common/OfflineBanner';

// Dashboard
import WelcomeState from './components/dashboard/WelcomeState';
import SummaryCards from './components/dashboard/SummaryCards';
import CashflowChart from './components/dashboard/CashflowChart';
import CategoryBreakdown from './components/dashboard/CategoryBreakdown';

// Transactions
import TransactionTable from './components/transactions/TransactionTable';
import TransactionModal from './components/transactions/TransactionModal';

// Rules
import RuleForm from './components/rules/RuleForm';
import RuleList from './components/rules/RuleList';

// Recurring
import SubscriptionGrid from './components/recurring/SubscriptionGrid';

// Notifications
import NotificationForm from './components/notifications/NotificationForm';
import ChannelList from './components/notifications/ChannelList';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabName>('dashboard');
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Filter state for Ledger tab
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterType, setFilterType] = useState('');

  // Hooks setup
  const { toastList, addToast } = useToast();
  const ledger = useLedger(addToast);
  useSSE(addToast, ledger.reloadLogs);

  // Computed data for UI
  const filteredTransactions = ledger.transactions.filter(tx => {
    const matchSearch = tx.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCategory = filterCategory === '' || tx.category === filterCategory;
    const matchType = filterType === '' || tx.type === filterType;
    return matchSearch && matchCategory && matchType;
  });
  
  const categoriesList = Array.from(new Set(ledger.transactions.map(tx => tx.category)));

  return (
    <div className="app-container">
      <ToastContainer toasts={toastList} />
      
      <Sidebar 
        currentTab={currentTab} 
        setCurrentTab={setCurrentTab} 
        isOnline={ledger.isOnline} 
        offlineQueueCount={ledger.offlineQueue.length} 
      />
      
      <main className="content-area">
        <TopHeader 
          currentTab={currentTab} 
          isLoading={ledger.isLoading} 
          onRefresh={ledger.loadData} 
          onAddTransaction={() => setShowAddModal(true)} 
        />

        {/* Tab 1: Dashboard */}
        {currentTab === 'dashboard' && (
          <>
            {ledger.transactions.length === 0 && (
              <WelcomeState onAddTransaction={() => setShowAddModal(true)} />
            )}

            <SummaryCards summary={ledger.summary} />

            <div className="dashboard-details">
              <CashflowChart timeline={ledger.summary.timeline} />
              <CategoryBreakdown distribution={ledger.summary.distribution} channels={ledger.channels} />
            </div>

            <OfflineBanner count={ledger.offlineQueue.length} />
          </>
        )}

        {/* Tab 2: Transactions Ledger */}
        {currentTab === 'transactions' && (
          <TransactionTable
            transactions={filteredTransactions}
            onDelete={ledger.handleDeleteTransaction}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            filterCategory={filterCategory}
            onFilterCategoryChange={setFilterCategory}
            filterType={filterType}
            onFilterTypeChange={setFilterType}
            categoriesList={categoriesList}
          />
        )}

        {/* Tab 3: Classification Rules */}
        {currentTab === 'rules' && (
          <div className="flex-row-wrap">
            <RuleForm onSubmit={ledger.handleCreateRule} />
            <RuleList
              rules={ledger.rules}
              onToggle={ledger.handleToggleRule}
              onDelete={ledger.handleDeleteRule}
              onReapply={ledger.handleReapplyRules}
            />
          </div>
        )}

        {/* Tab 4: Recurring Subscriptions */}
        {currentTab === 'recurring' && (
          <div className="content-area">
            <div className="alert-banner" style={{ background: 'rgba(79, 70, 229, 0.1)', borderColor: 'rgba(79, 70, 229, 0.2)', color: 'var(--color-primary-light)' }}>
              <Repeat size={20} />
              <div>
                <div style={{ fontWeight: '700' }}>Algorithm Heuristic Active</div>
                <p style={{ fontSize: '0.8125rem', marginTop: '2px', color: 'var(--text-secondary)' }}>
                  Our backend uses a standard deviation timing-clustering script to detect regular spending cycles. This runs automatically on all expenses to help monitor cash drain.
                </p>
              </div>
            </div>

            <SubscriptionGrid subscriptions={ledger.subscriptions} />
          </div>
        )}

        {/* Tab 5: Budget Notification Settings */}
        {currentTab === 'notifications' && (
          <div className="flex-row-wrap">
            <NotificationForm onSubmit={ledger.handleCreateChannel} />
            <ChannelList
              channels={ledger.channels}
              logs={ledger.logs}
              onDeleteChannel={ledger.handleDeleteChannel}
            />
          </div>
        )}
      </main>

      {/* Transaction Modal Overlay */}
      <TransactionModal
        show={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={ledger.handleAddTransaction}
        rules={ledger.rules}
      />
    </div>
  );
}
