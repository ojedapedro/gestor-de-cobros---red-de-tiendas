export type PaymentMethod = 'Zelle' | 'Transferencia' | 'USD' | 'Bolivares';

export interface Store {
  id: string;
  name: string;
  location?: string;
}

export interface Payment {
  id: string;
  storeId: string;
  storeName: string;
  amountVES: number;
  amountUSD: number;
  exchangeRate: number;
  paymentMethod: PaymentMethod;
  date: string;
  description: string;
  createdBy: string;
}

export interface ExchangeRate {
  id: string;
  rate: number;
  date: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  role: 'admin' | 'manager';
}

export interface DashboardStats {
  totalUSD: number;
  totalVES: number;
  byMethod: { name: string; value: number }[];
  byStore: { name: string; value: number }[];
  dailyTrend: { date: string; amount: number }[];
}
