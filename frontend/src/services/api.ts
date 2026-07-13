import type { Transaction } from '../types';

const API_BASE = 'http://localhost:8080/api';

export const api = {
  // Transactions
  getTransactions: () => fetch(`${API_BASE}/transactions`).then(r => r.json()),
  getSummary: () => fetch(`${API_BASE}/transactions/summary`).then(r => r.json()),
  createTransaction: (data: Partial<Transaction>) =>
    fetch(`${API_BASE}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  deleteTransaction: (id: string) =>
    fetch(`${API_BASE}/transactions/${id}`, { method: 'DELETE' }),
  importTransactions: (data: any) =>
    fetch(`${API_BASE}/transactions/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),

  // Rules
  getRules: () => fetch(`${API_BASE}/rules`).then(r => r.json()),
  createRule: (data: { pattern: string; category: string }) =>
    fetch(`${API_BASE}/rules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  updateRule: (id: string, data: any) =>
    fetch(`${API_BASE}/rules/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  deleteRule: (id: string) =>
    fetch(`${API_BASE}/rules/${id}`, { method: 'DELETE' }),
  reapplyRules: (onlyUncategorized: boolean) =>
    fetch(`${API_BASE}/rules/reapply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ only_uncategorized: onlyUncategorized }),
    }),

  // Recurring
  getRecurring: () => fetch(`${API_BASE}/recurring`).then(r => r.json()),

  // Notifications
  getChannels: () =>
    fetch(`${API_BASE}/notifications/channels`).then(r => r.json()),
  createChannel: (data: any) =>
    fetch(`${API_BASE}/notifications/channels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  deleteChannel: (id: string) =>
    fetch(`${API_BASE}/notifications/channels/${id}`, { method: 'DELETE' }),
  getLogs: () =>
    fetch(`${API_BASE}/notifications/logs`).then(r => r.json()),

  // SSE Stream URL
  SSE_URL: `${API_BASE}/notifications/stream`,
};
