export type AppRoute =
  | 'landing'
  | 'auth'
  | 'onboarding'
  | 'dashboard'
  | 'ai-assistant'
  | 'sales'
  | 'inventory'
  | 'expenses'
  | 'customers'
  | 'invoices'
  | 'analytics'
  | 'settings';

export type LanguageMode = 'EN + Pidgin' | 'English' | 'Pidgin';
export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'POS Card';
export type PlanId = 'starter' | 'growth' | 'pro';
export type ExpenseCategory =
  | 'Transportation'
  | 'Electricity'
  | 'Rent'
  | 'Staff salaries'
  | 'Restocking'
  | 'Maintenance'
  | 'Other';

export type OrderStatus = 'Pending' | 'Processing' | 'Completed' | 'Cancelled';
export type InvoiceStatus = 'Paid' | 'Unpaid' | 'Part Paid';

export interface BusinessProfile {
  businessName: string;
  businessType: string;
  ownerName: string;
  email: string;
  phone: string;
  address: string;
  language: LanguageMode;
  lowStockThreshold: number;
  lowStockAlerts: boolean;
  dailySummaryAlerts: boolean;
  plan: PlanId;
  onboardingComplete: boolean;
  twoFactorEnabled: boolean;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
}

export interface SaleTransaction {
  id: string;
  productName: string;
  productId?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  total: number;
  dateLabel: string;
  isoDate: string;
  paymentMethod: PaymentMethod;
  status: 'Confirmed' | 'Pending';
  customerName?: string;
  source: 'manual' | 'ai';
  invoiceId?: string;
}

export interface Expense {
  id: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  isoDate: string;
  dateLabel: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  location: string;
  ordersCount: number;
  balanceDue: number;
}

export interface OrderItem {
  productName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface OrderActivity {
  id: string;
  label: string;
  meta: string;
}

export interface CustomerOrder {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerLocation: string;
  items: OrderItem[];
  total: number;
  balanceDue: number;
  status: OrderStatus;
  createdAt: string;
  timeline: OrderActivity[];
}

export interface InvoiceLineItem {
  id: string;
  productName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  customerName: string;
  dateLabel: string;
  status: InvoiceStatus;
  items: InvoiceLineItem[];
  discount: number;
  paymentMethod?: PaymentMethod;
}

export interface AiDraft {
  type: 'sale' | 'expense' | 'restock' | 'invoice';
  title?: string;
  productName?: string;
  quantity?: number;
  unit?: string;
  unitPrice?: number;
  total?: number;
  paymentMethod?: PaymentMethod;
  category?: ExpenseCategory | string;
  description?: string;
  customerName?: string;
  discount?: number;
  status: 'draft' | 'confirmed' | 'cancelled';
  confirmedRef?: string;
  confirmedInvoiceId?: string;
  confirmedNote?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  toolSummary?: string;
  imagePreview?: string;
  draft?: AiDraft | null;
  isError?: boolean;
}

export interface ChatConversation {
  id: string;
  title: string;
  group: 'TODAY' | 'YESTERDAY' | 'EARLIER';
  messages: ChatMessage[];
}

export interface AiObservation {
  title: string;
  body: string;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export interface StoreData {
  isAuthenticated: boolean;
  profile: BusinessProfile;
  products: Product[];
  sales: SaleTransaction[];
  expenses: Expense[];
  customers: Customer[];
  orders: CustomerOrder[];
  invoices: Invoice[];
  conversations: ChatConversation[];
  activeConversationId: string;
  observations: AiObservation[];
}
