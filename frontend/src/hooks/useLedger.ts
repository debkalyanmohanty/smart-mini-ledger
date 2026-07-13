import { useState, useEffect } from 'react';
import type { Transaction, CategoryRule, DetectedSubscription, NotificationChannel, NotificationLog, Summary } from '../types';
import { api } from '../services/api';

export function useLedger(addToast: (msg: string, status?: string) => void) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<Summary>({
    total_income: 0,
    total_expense: 0,
    balance: 0,
    distribution: [],
    timeline: []
  });
  const [rules, setRules] = useState<CategoryRule[]>([]);
  const [subscriptions, setSubscriptions] = useState<DetectedSubscription[]>([]);
  const [channels, setChannels] = useState<NotificationChannel[]>([]);
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [offlineQueue, setOfflineQueue] = useState<Partial<Transaction>[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const loadData = async () => {
    if (!navigator.onLine) {
      addToast("Working offline. Showing cached details.", "warning");
      return;
    }

    setIsLoading(true);
    try {
      const [txRes, sumRes, rulesRes, subRes, chRes, logsRes] = await Promise.all([
        api.getTransactions().catch(() => []),
        api.getSummary().catch(() => ({ total_income: 0, total_expense: 0, balance: 0, distribution: [], timeline: [] })),
        api.getRules().catch(() => []),
        api.getRecurring().catch(() => []),
        api.getChannels().catch(() => []),
        api.getLogs().catch(() => [])
      ]);

      setTransactions(txRes.length >= 0 ? txRes : []);
      setSummary(sumRes.total_income !== undefined ? sumRes : { total_income: 0, total_expense: 0, balance: 0, distribution: [], timeline: [] });
      setRules(rulesRes.length >= 0 ? rulesRes : []);
      setSubscriptions(subRes.length >= 0 ? subRes : []);
      setChannels(chRes.length >= 0 ? chRes : []);
      setLogs(logsRes.length >= 0 ? logsRes : []);
    } catch (err) {
      console.error("API Fetch Error:", err);
      addToast("Connection failed. Go backend could be offline.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const reloadLogs = async () => {
    try {
      const logsRes = await api.getLogs();
      setLogs(logsRes);
    } catch (err) {
      console.error("Error reloading logs", err);
    }
  };

  const syncOfflineQueue = async () => {
    const cachedQueue = localStorage.getItem('smart_flow_offline_queue');
    if (!cachedQueue) return;

    try {
      const queue: Partial<Transaction>[] = JSON.parse(cachedQueue);
      if (queue.length === 0) return;

      let successCount = 0;
      for (const tx of queue) {
        const resp = await api.createTransaction(tx);
        if (resp.ok) successCount++;
      }

      addToast(`Successfully synchronized ${successCount} offline transaction(s)!`, "success");
      localStorage.removeItem('smart_flow_offline_queue');
      setOfflineQueue([]);
    } catch (err) {
      console.error("Error synchronizing offline queue:", err);
      addToast("Sync failed. Transactions will remain in offline cache.", "error");
    }
  };

  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      addToast("Network connection restored. Syncing ledger...", "success");
      await syncOfflineQueue();
      await loadData();
    };

    const handleOffline = () => {
      setIsOnline(false);
      addToast("Network connection lost. Offline mode active.", "warning");
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const cachedQueue = localStorage.getItem('smart_flow_offline_queue');
    if (cachedQueue) {
      try {
        setOfflineQueue(JSON.parse(cachedQueue));
      } catch (e) {
        localStorage.removeItem('smart_flow_offline_queue');
      }
    }

    loadData();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddTransaction = async (payload: Partial<Transaction>, onSuccess?: () => void) => {
    if (!isOnline) {
      const offlineTx = { ...payload, id: 'offline-' + Date.now() };
      const updatedQueue = [...offlineQueue, offlineTx];
      setOfflineQueue(updatedQueue);
      localStorage.setItem('smart_flow_offline_queue', JSON.stringify(updatedQueue));
      
      setTransactions(prev => [offlineTx as Transaction, ...prev]);
      
      const amountNum = payload.amount || 0;
      setSummary(prev => {
        const incChange = payload.type === 'income' ? amountNum : 0;
        const expChange = payload.type === 'expense' ? amountNum : 0;
        return {
          ...prev,
          total_income: prev.total_income + incChange,
          total_expense: prev.total_expense + expChange,
          balance: prev.balance + (incChange - expChange)
        };
      });

      addToast("Offline! Transaction saved locally.", "warning");
      if (onSuccess) onSuccess();
      return;
    }

    try {
      const resp = await api.createTransaction(payload);

      if (resp.ok) {
        const createdTx = await resp.json();
        addToast(`Transaction added successfully! Auto-categorized as: ${createdTx.category}`);
        if (onSuccess) onSuccess();
        loadData();
      } else {
        const errData = await resp.json();
        addToast(errData.error || "Failed to add transaction", "error");
      }
    } catch (err) {
      addToast("API connection error.", "error");
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (id.startsWith('offline-')) {
      const updatedQueue = offlineQueue.filter(tx => (tx as any).id !== id);
      setOfflineQueue(updatedQueue);
      localStorage.setItem('smart_flow_offline_queue', JSON.stringify(updatedQueue));
      setTransactions(prev => prev.filter(t => t.id !== id));
      addToast("Queued transaction removed.", "success");
      return;
    }

    if (!isOnline) {
      addToast("Cannot delete server records while offline.", "error");
      return;
    }

    try {
      const resp = await api.deleteTransaction(id);
      if (resp.ok) {
        addToast("Transaction deleted successfully");
        loadData();
      } else {
        addToast("Failed to delete transaction", "error");
      }
    } catch (e) {
      addToast("Connection error.", "error");
    }
  };

  const handleCreateRule = async (pattern: string, category: string, onSuccess?: () => void) => {
    try {
      const resp = await api.createRule({ pattern, category });
      if (resp.ok) {
        addToast("Rule created successfully!");
        if (onSuccess) onSuccess();
        loadData();
      } else {
        const err = await resp.json();
        addToast(err.error || "Failed to create rule", "error");
      }
    } catch (e) {
      addToast("Connection error.", "error");
    }
  };

  const handleToggleRule = async (rule: CategoryRule) => {
    try {
      const resp = await api.updateRule(rule.id, { is_active: !rule.is_active });
      if (resp.ok) {
        addToast(`Rule ${rule.is_active ? 'disabled' : 'enabled'} successfully`);
        loadData();
      }
    } catch (e) {
      addToast("Connection error.", "error");
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      const resp = await api.deleteRule(id);
      if (resp.ok) {
        addToast("Rule removed.");
        loadData();
      }
    } catch (e) {
      addToast("Connection error.", "error");
    }
  };

  const handleReapplyRules = async () => {
    try {
      const resp = await api.reapplyRules(false);
      if (resp.ok) {
        const data = await resp.json();
        addToast(`Scanned ${data.scanned_count} transactions. Updated ${data.updated_count} items!`);
        loadData();
      }
    } catch (e) {
      addToast("Connection error.", "error");
    }
  };

  const handleCreateChannel = async (data: any, onSuccess?: () => void) => {
    try {
      const resp = await api.createChannel(data);
      if (resp.ok) {
        addToast("Notification rule configured!");
        if (onSuccess) onSuccess();
        loadData();
      } else {
        addToast("Failed to configure channel", "error");
      }
    } catch (e) {
      addToast("Connection error.", "error");
    }
  };

  const handleDeleteChannel = async (id: string) => {
    try {
      const resp = await api.deleteChannel(id);
      if (resp.ok) {
        addToast("Notification channel deleted.");
        loadData();
      }
    } catch (e) {
      addToast("Connection error.", "error");
    }
  };

  return {
    transactions,
    summary,
    rules,
    subscriptions,
    channels,
    logs,
    isOnline,
    offlineQueue,
    isLoading,
    loadData,
    reloadLogs,
    handleAddTransaction,
    handleDeleteTransaction,
    handleCreateRule,
    handleToggleRule,
    handleDeleteRule,
    handleReapplyRules,
    handleCreateChannel,
    handleDeleteChannel,
  };
}
