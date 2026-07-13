
import type { Transaction } from '../../types';
import { Search, Clock, CheckCircle, Trash2 } from 'lucide-react';

interface TransactionTableProps {
  transactions: Transaction[];
  onDelete: (id: string) => void;
  searchTerm: string;
  onSearchChange: (val: string) => void;
  filterCategory: string;
  onFilterCategoryChange: (val: string) => void;
  filterType: string;
  onFilterTypeChange: (val: string) => void;
  categoriesList: string[];
}

export default function TransactionTable({
  transactions,
  onDelete,
  searchTerm,
  onSearchChange,
  filterCategory,
  onFilterCategoryChange,
  filterType,
  onFilterTypeChange,
  categoriesList,
}: TransactionTableProps) {
  return (
    <div className="widget glass-panel">
      {/* Filters bar */}
      <div className="filter-bar">
        <div className="form-input search-input" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Search size={16} style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search transactions..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{ background: 'none', border: 'none', color: '#fff', outline: 'none', width: '100%' }}
          />
        </div>

        <select
          className="form-input select-input"
          value={filterCategory}
          onChange={(e) => onFilterCategoryChange(e.target.value)}
        >
          <option value="">All Categories</option>
          {categoriesList.map((cat, i) => (
            <option key={i} value={cat}>{cat}</option>
          ))}
        </select>

        <select
          className="form-input select-input"
          value={filterType}
          onChange={(e) => onFilterTypeChange(e.target.value)}
        >
          <option value="">All Types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
      </div>

      {/* Table */}
      <div className="tx-table-container">
        <table className="tx-table">
          <thead>
            <tr>
              <th>Description</th>
              <th>Category</th>
              <th>Date</th>
              <th style={{ textAlign: 'right' }}>Amount</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-muted)' }}>
                  No transactions found. Click "Add Transaction" to create one.
                </td>
              </tr>
            ) : (
              transactions.map(tx => (
                <tr key={tx.id} className="tx-row">
                  <td>
                    <div style={{ fontWeight: '600' }}>{tx.description}</div>
                    {tx.id.startsWith('offline-') && (
                      <span style={{ fontSize: '0.6875rem', color: 'var(--color-warning)', display: 'flex', alignItems: 'center', gap: '2px', marginTop: '2px' }}>
                        <Clock size={10} /> Sync Pending (Offline)
                      </span>
                    )}
                    {tx.rule_applied_id && (
                      <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <CheckCircle size={10} style={{ color: 'var(--color-income)' }} /> Auto-categorized
                      </span>
                    )}
                  </td>
                  <td>
                    <span className={`badge badge-category ${tx.category === 'Uncategorized' ? 'uncategorized' : ''}`}>
                      {tx.category}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {new Date(tx.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                  </td>
                  <td className={`tx-amount ${tx.type === 'income' ? 'income' : 'expense'}`}>
                    {tx.type === 'income' ? '+' : '-'}${tx.amount.toFixed(2)}
                  </td>
                  <td>
                    <div className="tx-actions">
                      <button className="icon-btn delete" onClick={() => onDelete(tx.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
