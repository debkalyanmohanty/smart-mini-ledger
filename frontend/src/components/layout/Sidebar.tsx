
import type { TabName } from '../../types';
import {
  DollarSign,
  TrendingUp,
  Settings,
  Repeat,
  Bell,
  Wifi,
  WifiOff,
  List
} from 'lucide-react';

interface SidebarProps {
  currentTab: TabName;
  setCurrentTab: (tab: TabName) => void;
  isOnline: boolean;
  offlineQueueCount: number;
}

export default function Sidebar({ currentTab, setCurrentTab, isOnline, offlineQueueCount }: SidebarProps) {
  return (
    <aside className="sidebar glass-panel">
      <div>
        <div className="brand-logo">
          <DollarSign size={26} strokeWidth={3} style={{ color: 'var(--color-primary-light)' }} />
          <span>Smart-Flow</span>
        </div>

        <ul className="nav-links">
          <li>
            <a onClick={() => setCurrentTab('dashboard')} className={`nav-link ${currentTab === 'dashboard' ? 'active' : ''}`}>
              <TrendingUp size={18} />
              <span>Dashboard</span>
            </a>
          </li>
          <li>
            <a onClick={() => setCurrentTab('transactions')} className={`nav-link ${currentTab === 'transactions' ? 'active' : ''}`}>
              <List size={18} />
              <span>Ledger</span>
            </a>
          </li>
          <li>
            <a onClick={() => setCurrentTab('rules')} className={`nav-link ${currentTab === 'rules' ? 'active' : ''}`}>
              <Settings size={18} />
              <span>Smart Rules</span>
            </a>
          </li>
          <li>
            <a onClick={() => setCurrentTab('recurring')} className={`nav-link ${currentTab === 'recurring' ? 'active' : ''}`}>
              <Repeat size={18} />
              <span>Recurring Bills</span>
            </a>
          </li>
          <li>
            <a onClick={() => setCurrentTab('notifications')} className={`nav-link ${currentTab === 'notifications' ? 'active' : ''}`}>
              <Bell size={18} />
              <span>Alert Channels</span>
            </a>
          </li>
        </ul>
      </div>

      <div className="sidebar-footer">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginBottom: '8px' }}>
          {isOnline ? (
            <span className="online-badge">
              <Wifi size={12} /> Online
            </span>
          ) : (
            <span className="offline-badge">
              <WifiOff size={12} /> Offline ({offlineQueueCount})
            </span>
          )}
        </div>
        <div>Smart-Flow Ledger v1.0</div>
        <div>Bytex Challenge</div>
      </div>
    </aside>
  );
}
