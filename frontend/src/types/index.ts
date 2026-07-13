export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  date: string;
  rule_applied_id?: string;
}

export interface CategoryRule {
  id: string;
  pattern: string;
  category: string;
  is_active: boolean;
}

export interface DetectedSubscription {
  merchant: string;
  category: string;
  average_amount: number;
  period: 'weekly' | 'bi-weekly' | 'monthly' | 'yearly' | 'irregular';
  last_date: string;
  next_projected: string;
  count: number;
  confidence_score: number;
}

export interface NotificationChannel {
  id: string;
  type: 'webhook' | 'email_mock' | 'browser_toast';
  target: string;
  category: string;
  threshold_amount: number;
  is_active: boolean;
}

export interface NotificationLog {
  id: string;
  message: string;
  sent_to: string;
  status: string;
  timestamp: string;
}

export interface Summary {
  total_income: number;
  total_expense: number;
  balance: number;
  distribution: { category: string; value: number }[];
  timeline: { month: string; income: number; expense: number }[];
}

export interface LocalToast {
  id: string;
  message: string;
  status: string;
  timestamp: string;
}

export type TabName = 'dashboard' | 'transactions' | 'rules' | 'recurring' | 'notifications';
