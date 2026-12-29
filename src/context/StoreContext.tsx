import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedStoreData, INITIAL_7_DAY_SERIES } from '../data/seed';
import type {
  AiDraft,
  AiObservation,
  AppRoute,
  BusinessProfile,
  ChatConversation,
  ChatMessage,
  Customer,
  CustomerOrder,
  Expense,
  ExpenseCategory,
  Invoice,
  InvoiceStatus,
  LanguageMode,
  OrderStatus,
  PaymentMethod,
  Product,
  SaleTransaction,
  StoreData,
  ToastItem,
} from '../types';
import { formatNaira, formatShortDate, formatTimeNow, generateId, getTodayIso } from '../utils/format';

const STORAGE_KEY = 'naijabiz_ai_store_v1';

const VALID_ROUTES: AppRoute[] = [
  'landing',
  'auth',
  'onboarding',
  'dashboard',
  'ai-assistant',
  'sales',
  'inventory',
  'expenses',
  'customers',
  'invoices',
  'analytics',
  'settings',
];

function readRouteFromHash(): AppRoute {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0] as AppRoute;
  if (VALID_ROUTES.includes(raw)) return raw;
  return 'landing';
}

function loadInitialState(): StoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoreData;
      if (parsed && Array.isArray(parsed.products) && parsed.profile) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted localStorage and fall back to seed
  }
  return createSeedStoreData();
}

export type InventoryStatusFilter = 'All' | 'In Stock' | 'Low Stock' | 'Out of Stock';

interface NavigateOptions {
  invoiceId?: string;
  aiPrompt?: string;
  plan?: BusinessProfile['plan'];
  inventoryFilter?: InventoryStatusFilter;
  inventoryQuery?: string;
  salesQuery?: string;
}

interface StoreContextValue {
  data: StoreData;
  route: AppRoute;
  navigate: (nextRoute: AppRoute, options?: NavigateOptions) => void;
  selectedInvoiceId: string;
  setSelectedInvoiceId: (id: string) => void;
  pendingAiPrompt: string;
  clearPendingAiPrompt: () => void;
  inventoryStatusFilter: InventoryStatusFilter;
  setInventoryStatusFilter: (f: InventoryStatusFilter) => void;
  inventoryQuery: string;
  setInventoryQuery: (q: string) => void;
  salesQuery: string;
  setSalesQuery: (q: string) => void;
  toasts: ToastItem[];
  showToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;

  // Derived metrics
  todaySalesTotal: number;
  todayExpensesTotal: number;
  estimatedNetPosition: number;
  totalStockValue: number;
  lowStockProducts: Product[];
  outOfStockProducts: Product[];
  salesCountToday: number;
  averageSaleValue: number;
  chart7Day: Array<{ day: string; sales: number; expenses: number }>;
  bestSellers: Array<{ name: string; detail: string; revenue: number }>;

  // Auth & profile
  signIn: (email?: string) => void;
  createAccount: (payload: { ownerName: string; businessName: string; email: string; phone: string }) => void;
  signOut: () => void;
  updateProfile: (patch: Partial<BusinessProfile>) => void;
  toggleLanguageQuick: () => void;

  // Products
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  restockProduct: (id: string, addQty: number) => void;

  // Sales
  addSale: (sale: {
    productName: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    paymentMethod: PaymentMethod;
    customerName?: string;
    status?: 'Confirmed' | 'Pending';
    source?: 'manual' | 'ai';
    invoiceId?: string;
  }) => SaleTransaction;
  linkSaleInvoice: (saleId: string, invoiceId: string) => void;
  confirmPendingSale: (saleId: string) => void;

  // Expenses
  addExpense: (expense: {
    description: string;
    category: ExpenseCategory;
    amount: number;
    isoDate?: string;
  }) => Expense;
  deleteExpense: (id: string) => void;

  // Customers & Orders
  addCustomer: (customer: Omit<Customer, 'id' | 'ordersCount'>) => Customer;
  addOrder: (order: {
    customerId: string;
    items: CustomerOrder['items'];
    amountPaid: number;
  }) => CustomerOrder;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  recordCustomerPayment: (orderId: string, amount: number) => void;

  // Invoices
  addInvoice: (invoice: Omit<Invoice, 'id' | 'dateLabel'>) => Invoice;
  updateInvoiceStatus: (invoiceId: string, status: InvoiceStatus) => void;

  // Conversations & AI
  createConversation: (title?: string) => string;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  appendMessage: (conversationId: string, message: ChatMessage) => void;
  updateDraftInMessage: (conversationId: string, messageId: string, patch: Partial<AiDraft>) => void;
  confirmDraft: (conversationId: string, messageId: string) => { refId: string; note: string; invoiceId?: string } | null;
  cancelDraft: (conversationId: string, messageId: string) => void;
  setObservations: (observations: AiObservation[]) => void;

  // Utility
  buildAiContext: () => Record<string, unknown>;
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<StoreData>(loadInitialState);
  const [route, setRoute] = useState<AppRoute>(readRouteFromHash);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(() => {
    const initial = loadInitialState();
    return initial.invoices[0]?.id ?? '';
  });
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string>('');
  const [inventoryStatusFilter, setInventoryStatusFilter] = useState<InventoryStatusFilter>('All');
  const [inventoryQuery, setInventoryQuery] = useState<string>('');
  const [salesQuery, setSalesQuery] = useState<string>('');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [globalSearch, setGlobalSearch] = useState<string>('');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore quota errors
    }
  }, [data]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(readRouteFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  const navigate = useCallback(
    (nextRoute: AppRoute, options?: NavigateOptions) => {
      if (options?.invoiceId) {
        setSelectedInvoiceId(options.invoiceId);
      }
      if (options?.aiPrompt) {
        setPendingAiPrompt(options.aiPrompt);
      }
      if (options?.inventoryFilter !== undefined) {
        setInventoryStatusFilter(options.inventoryFilter);
      }
      if (options?.inventoryQuery !== undefined) {
        setInventoryQuery(options.inventoryQuery);
      }
      if (options?.salesQuery !== undefined) {
        setSalesQuery(options.salesQuery);
      }
      if (options?.plan) {
        setData((prev) => ({
          ...prev,
          profile: { ...prev.profile, plan: options.plan! },
        }));
      }
      setRoute(nextRoute);
      const nextHash = nextRoute === 'landing' ? '#/' : `#/${nextRoute}`;
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const clearPendingAiPrompt = useCallback(() => {
    setPendingAiPrompt('');
  }, []);

  // Derived metrics based on seed baseline + live added entries
  const derived = useMemo(() => {
    const todayIso = getTodayIso();
    const seedIds = new Set(['TXN-8492', 'TXN-8491', 'TXN-8490', 'TXN-8489', 'TXN-8488', 'TXN-8487']);
    const seedExpIds = new Set(['EXP-201', 'EXP-200', 'EXP-199', 'EXP-198', 'EXP-197', 'EXP-196']);

    const extraSalesToday = data.sales
      .filter((s) => s.isoDate === todayIso && s.status === 'Confirmed' && !seedIds.has(s.id))
      .reduce((acc, s) => acc + s.total, 0);

    const confirmedPendingBaseline = data.sales.some((s) => s.id === 'TXN-8489' && s.status === 'Confirmed')
      ? 36000
      : 0;

    const todaySalesTotal = 485000 + extraSalesToday + confirmedPendingBaseline;

    const extraExpensesToday = data.expenses
      .filter((e) => e.isoDate === todayIso && !seedExpIds.has(e.id))
      .reduce((acc, e) => acc + e.amount, 0);

    const todayExpensesTotal = 85000 + extraExpensesToday;
    const estimatedNetPosition = todaySalesTotal - todayExpensesTotal;

    const totalStockValue = data.products.reduce(
      (acc, p) => acc + p.costPrice * Math.max(0, p.quantity),
      0
    );
    const outOfStockProducts = data.products.filter((p) => p.quantity <= 0);
    const lowStockProducts = data.products.filter(
      (p) => p.quantity > 0 && p.quantity < data.profile.lowStockThreshold
    );

    const extraSalesCount = data.sales.filter(
      (s) => s.isoDate === todayIso && !seedIds.has(s.id)
    ).length;
    const salesCountToday = 19 + extraSalesCount;
    const averageSaleValue = Math.round(todaySalesTotal / Math.max(1, salesCountToday));

    const chart7Day = INITIAL_7_DAY_SERIES.map((pt) =>
      pt.day === 'Today'
        ? { ...pt, sales: todaySalesTotal, expenses: todayExpensesTotal }
        : pt
    );

    // Aggregate baseline best-sellers plus any newly confirmed sales
    const sellerMap = new Map<string, { name: string; qty: number; unit: string; revenue: number }>([
      ['indomie chicken', { name: 'Indomie Chicken', qty: 18, unit: 'cartons', revenue: 216000 }],
      ['peak milk evaporated', { name: 'Peak Milk Evaporated', qty: 92, unit: 'tins', revenue: 105800 }],
      ['vegetable oil', { name: 'Vegetable Oil (5L)', qty: 11, unit: 'kegs', revenue: 99000 }],
    ]);

    data.sales
      .filter((s) => s.status === 'Confirmed' && !seedIds.has(s.id))
      .forEach((s) => {
        const cleanName = s.productName.split('(')[0].trim();
        const key = cleanName.toLowerCase();
        const existing = sellerMap.get(key);
        if (existing) {
          existing.qty += s.quantity;
          existing.revenue += s.total;
        } else {
          sellerMap.set(key, {
            name: cleanName,
            qty: s.quantity,
            unit: s.unit,
            revenue: s.total,
          });
        }
      });

    const bestSellers = Array.from(sellerMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 3)
      .map((item) => ({
        name: item.name,
        detail: `${item.qty} ${item.unit} sold`,
        revenue: item.revenue,
      }));

    return {
      todaySalesTotal,
      todayExpensesTotal,
      estimatedNetPosition,
      totalStockValue,
      lowStockProducts,
      outOfStockProducts,
      salesCountToday,
      averageSaleValue,
      chart7Day,
      bestSellers,
    };
  }, [data.sales, data.expenses, data.products, data.profile.lowStockThreshold]);

  const signIn = useCallback(
    (email?: string) => {
      setData((prev) => ({
        ...prev,
        isAuthenticated: true,
        profile: {
          ...prev.profile,
          email: email?.trim() || prev.profile.email,
        },
      }));
      showToast('Signed in to Bashir Provision Store');
      navigate('dashboard');
    },
    [navigate, showToast]
  );

  const createAccount = useCallback(
    (payload: { ownerName: string; businessName: string; email: string; phone: string }) => {
      setData((prev) => ({
        ...prev,
        isAuthenticated: true,
        profile: {
          ...prev.profile,
          ownerName: payload.ownerName.trim() || prev.profile.ownerName,
          businessName: payload.businessName.trim() || prev.profile.businessName,
          email: payload.email.trim() || prev.profile.email,
          phone: payload.phone.trim() || prev.profile.phone,
          onboardingComplete: false,
        },
      }));
      showToast('Account created. Complete your quick shop setup.');
      navigate('onboarding');
    },
    [navigate, showToast]
  );

  const signOut = useCallback(() => {
    setData((prev) => ({ ...prev, isAuthenticated: false }));
    showToast('Signed out', 'info');
    navigate('landing');
  }, [navigate, showToast]);

  const updateProfile = useCallback(
    (patch: Partial<BusinessProfile>) => {
      setData((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
    },
    []
  );

  const toggleLanguageQuick = useCallback(() => {
    setData((prev) => {
      const order: LanguageMode[] = ['EN + Pidgin', 'Pidgin', 'English'];
      const next = order[(order.indexOf(prev.profile.language) + 1) % order.length];
      showToast(`AI language set to ${next}`, 'info');
      return { ...prev, profile: { ...prev.profile, language: next } };
    });
  }, [showToast]);

  const addProduct = useCallback(
    (product: Omit<Product, 'id'>) => {
      const id = `prod-${Date.now()}`;
      setData((prev) => ({
        ...prev,
        products: [{ ...product, id }, ...prev.products],
      }));
      showToast(`${product.name} added to inventory`);
    },
    [showToast]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Product>) => {
      setData((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      showToast('Product updated');
    },
    [showToast]
  );

  const restockProduct = useCallback(
    (id: string, addQty: number) => {
      if (addQty <= 0) return;
      let productName = 'Item';
      setData((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          if (p.id === id) {
            productName = p.name;
            return { ...p, quantity: p.quantity + addQty };
          }
          return p;
        }),
      }));
      showToast(`Added +${addQty} units to ${productName}`);
    },
    [showToast]
  );

  const addSale = useCallback(
    (sale: {
      productName: string;
      quantity: number;
      unit: string;
      unitPrice: number;
      paymentMethod: PaymentMethod;
      customerName?: string;
      status?: 'Confirmed' | 'Pending';
      source?: 'manual' | 'ai';
      invoiceId?: string;
    }): SaleTransaction => {
      const total = Math.round(sale.quantity * sale.unitPrice);
      const txn: SaleTransaction = {
        id: generateId('TXN', 4),
        productName: sale.productName,
        quantity: sale.quantity,
        unit: sale.unit || 'units',
        unitPrice: sale.unitPrice,
        total,
        dateLabel: `29 Dec, ${formatTimeNow()}`,
        isoDate: getTodayIso(),
        paymentMethod: sale.paymentMethod,
        status: sale.status ?? 'Confirmed',
        customerName: sale.customerName,
        source: sale.source ?? 'manual',
        invoiceId: sale.invoiceId,
      };

      setData((prev) => {
        const needle = sale.productName.toLowerCase();
        const products = prev.products.map((p) => {
          const pName = p.name.toLowerCase();
          if (pName === needle || pName.includes(needle) || needle.includes(pName.split('(')[0].trim())) {
            return {
              ...p,
              quantity: Math.max(0, p.quantity - sale.quantity),
            };
          }
          return p;
        });

        return {
          ...prev,
          sales: [txn, ...prev.sales],
          products,
        };
      });
      return txn;
    },
    []
  );

  const linkSaleInvoice = useCallback((saleId: string, invoiceId: string) => {
    setData((prev) => ({
      ...prev,
      sales: prev.sales.map((s) => (s.id === saleId ? { ...s, invoiceId } : s)),
    }));
  }, []);

  const confirmPendingSale = useCallback(
    (saleId: string) => {
      setData((prev) => ({
        ...prev,
        sales: prev.sales.map((s) => (s.id === saleId ? { ...s, status: 'Confirmed' } : s)),
      }));
      showToast(`${saleId} confirmed in sales ledger`);
    },
    [showToast]
  );

  const addExpense = useCallback(
    (expense: {
      description: string;
      category: ExpenseCategory;
      amount: number;
      isoDate?: string;
    }): Expense => {
      const isoDate = expense.isoDate || getTodayIso();
      const entry: Expense = {
        id: generateId('EXP', 3),
        description: expense.description,
        category: expense.category,
        amount: Math.round(expense.amount),
        isoDate,
        dateLabel: formatShortDate(isoDate),
      };
      setData((prev) => ({
        ...prev,
        expenses: [entry, ...prev.expenses],
      }));
      showToast(`Expense logged (${formatNaira(entry.amount)})`);
      return entry;
    },
    [showToast]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }));
      showToast('Expense removed', 'info');
    },
    [showToast]
  );

  const addCustomer = useCallback(
    (customer: Omit<Customer, 'id' | 'ordersCount'>): Customer => {
      const created: Customer = {
        ...customer,
        id: `cust-${Date.now()}`,
        ordersCount: 0,
      };
      setData((prev) => ({
        ...prev,
        customers: [created, ...prev.customers],
      }));
      showToast(`${created.name} added to directory`);
      return created;
    },
    [showToast]
  );

  const addOrder = useCallback(
    (payload: { customerId: string; items: CustomerOrder['items']; amountPaid: number }): CustomerOrder => {
      const total = payload.items.reduce((acc, it) => acc + it.quantity * it.unitPrice, 0);
      const balanceDue = Math.max(0, total - payload.amountPaid);
      const existingCustomer = data.customers.find((c) => c.id === payload.customerId) ?? data.customers[0];

      const order: CustomerOrder = {
        id: generateId('ORD', 4),
        customerId: existingCustomer?.id ?? 'cust-walkin',
        customerName: existingCustomer?.name ?? 'Walk-in Customer',
        customerPhone: existingCustomer?.phone ?? '+234 800 000 0000',
        customerLocation: existingCustomer?.location ?? 'Yaba, Lagos',
        items: payload.items,
        total,
        balanceDue,
        status: balanceDue === 0 ? 'Processing' : 'Pending',
        createdAt: `29 Dec 2026, ${formatTimeNow()}`,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            label:
              payload.amountPaid > 0
                ? `Order created with ${formatNaira(payload.amountPaid)} paid`
                : 'Order created (awaiting payment)',
            meta: `29 Dec 2026, ${formatTimeNow()} · By ${data.profile.ownerName}`,
          },
        ],
      };

      setData((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
        customers: prev.customers.map((c) =>
          c.id === order.customerId
            ? { ...c, ordersCount: c.ordersCount + 1, balanceDue: c.balanceDue + balanceDue }
            : c
        ),
      }));
      showToast(`Order ${order.id} created`);
      return order;
    },
    [data.customers, data.profile.ownerName, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setData((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status,
                timeline: [
                  {
                    id: `tl-${Date.now()}`,
                    label: `Order marked as ${status}`,
                    meta: `29 Dec 2026, ${formatTimeNow()} · By ${prev.profile.ownerName}`,
                  },
                  ...o.timeline,
                ],
              }
            : o
        ),
      }));
      showToast(`${orderId} updated to ${status}`);
    },
    [showToast]
  );

  const recordCustomerPayment = useCallback(
    (orderId: string, amount: number) => {
      if (amount <= 0) return;
      setData((prev) => {
        const order = prev.orders.find((o) => o.id === orderId);
        if (!order) return prev;
        const applied = Math.min(amount, order.balanceDue);
        const nextBalance = Math.max(0, order.balanceDue - applied);
        return {
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  balanceDue: nextBalance,
                  status: nextBalance === 0 && o.status === 'Pending' ? 'Processing' : o.status,
                  timeline: [
                    {
                      id: `tl-${Date.now()}`,
                      label: `Payment received (${formatNaira(applied)})`,
                      meta: `29 Dec 2026, ${formatTimeNow()} · Verified`,
                    },
                    ...o.timeline,
                  ],
                }
              : o
          ),
          customers: prev.customers.map((c) =>
            c.id === order.customerId
              ? { ...c, balanceDue: Math.max(0, c.balanceDue - applied) }
              : c
          ),
        };
      });
      showToast(`Payment of ${formatNaira(amount)} recorded`);
    },
    [showToast]
  );

  const addInvoice = useCallback(
    (invoice: Omit<Invoice, 'id' | 'dateLabel'>): Invoice => {
      const maxNum = data.invoices.reduce((acc, inv) => {
        const match = inv.id.match(/(\d+)$/);
        const val = match ? Number(match[1]) : 84;
        return Math.max(acc, val);
      }, 84);
      const nextNum = String(maxNum + 1).padStart(3, '0');
      const created: Invoice = {
        ...invoice,
        id: `INV-2026-${nextNum}`,
        dateLabel: '29 Dec 2026',
      };
      setData((prev) => ({
        ...prev,
        invoices: [created, ...prev.invoices],
      }));
      setSelectedInvoiceId(created.id);
      showToast(`Invoice ${created.id} saved`);
      return created;
    },
    [data.invoices, showToast]
  );

  const updateInvoiceStatus = useCallback(
    (invoiceId: string, status: InvoiceStatus) => {
      setData((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) => (inv.id === invoiceId ? { ...inv, status } : inv)),
      }));
      showToast(`Invoice ${invoiceId} marked ${status}`);
    },
    [showToast]
  );

  const createConversation = useCallback((title = 'New business chat') => {
    const id = `conv-${Date.now()}`;
    const newConv: ChatConversation = {
      id,
      title,
      group: 'TODAY',
      messages: [],
    };
    setData((prev) => ({
      ...prev,
      activeConversationId: id,
      conversations: [newConv, ...prev.conversations],
    }));
    return id;
  }, []);

  const selectConversation = useCallback((id: string) => {
    setData((prev) => ({ ...prev, activeConversationId: id }));
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      setData((prev) => {
        const remaining = prev.conversations.filter((c) => c.id !== id);
        if (remaining.length === 0) {
          const fallback: ChatConversation = {
            id: `conv-${Date.now()}`,
            title: 'New business chat',
            group: 'TODAY',
            messages: [],
          };
          return {
            ...prev,
            conversations: [fallback],
            activeConversationId: fallback.id,
          };
        }
        return {
          ...prev,
          conversations: remaining,
          activeConversationId:
            prev.activeConversationId === id ? remaining[0].id : prev.activeConversationId,
        };
      });
      showToast('Conversation deleted', 'info');
    },
    [showToast]
  );

  const appendMessage = useCallback((conversationId: string, message: ChatMessage) => {
    setData((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) => {
        if (c.id !== conversationId) return c;
        const shouldRename =
          c.messages.length === 0 && message.role === 'user' && c.title === 'New business chat';
        return {
          ...c,
          title: shouldRename ? message.text.slice(0, 36) : c.title,
          messages: [...c.messages, message],
        };
      }),
    }));
  }, []);

  const updateDraftInMessage = useCallback(
    (conversationId: string, messageId: string, patch: Partial<AiDraft>) => {
      setData((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) => {
          if (c.id !== conversationId) return c;
          return {
            ...c,
            messages: c.messages.map((m) => {
              if (m.id !== messageId || !m.draft) return m;
              const updated: AiDraft = { ...m.draft, ...patch };
              if (
                (updated.type === 'sale' || updated.type === 'restock' || updated.type === 'invoice') &&
                (patch.quantity !== undefined || patch.unitPrice !== undefined)
              ) {
                const qty = updated.quantity ?? 1;
                const price = updated.unitPrice ?? 0;
                if (price > 0) updated.total = Math.round(qty * price);
              }
              return { ...m, draft: updated };
            }),
          };
        }),
      }));
    },
    []
  );

  const confirmDraft = useCallback(
    (conversationId: string, messageId: string) => {
      const conv = data.conversations.find((c) => c.id === conversationId);
      const msg = conv?.messages.find((m) => m.id === messageId);
      const draft = msg?.draft;
      if (!draft || draft.status !== 'draft') return null;

      let refId = '';
      let note = '';
      let invoiceId: string | undefined;

      if (draft.type === 'sale') {
        const qty = Number(draft.quantity) || 1;
        const unitPrice = Number(draft.unitPrice) || 0;
        const inv = addInvoice({
          customerName: draft.customerName || 'Walk-in Customer',
          status: 'Paid',
          paymentMethod: draft.paymentMethod || 'Cash',
          discount: Number(draft.discount) || 0,
          items: [
            {
              id: `li-${Date.now()}`,
              productName: draft.productName || 'General Product',
              quantity: qty,
              unit: draft.unit || 'units',
              unitPrice,
            },
          ],
        });
        const txn = addSale({
          productName: draft.productName || 'General Product',
          quantity: qty,
          unit: draft.unit || 'units',
          unitPrice,
          paymentMethod: draft.paymentMethod || 'Cash',
          customerName: draft.customerName,
          status: 'Confirmed',
          source: 'ai',
          invoiceId: inv.id,
        });
        refId = txn.id;
        invoiceId = inv.id;
        note = `Transaction confirmed & saved (#${txn.id}) · Stock updated (-${qty} ${draft.unit || 'units'})`;
        showToast(`Sale confirmed (${formatNaira(txn.total)})`);
      } else if (draft.type === 'expense') {
        const exp = addExpense({
          description: draft.description || draft.productName || 'Shop Expense',
          category: (draft.category as ExpenseCategory) || 'Other',
          amount: Number(draft.total) || Number(draft.unitPrice) || 0,
        });
        refId = exp.id;
        note = `Expense saved (#${exp.id}) under ${exp.category}`;
      } else if (draft.type === 'restock') {
        const qty = Number(draft.quantity) || 1;
        const pName = draft.productName || 'New Stock Item';
        const needle = pName.toLowerCase();
        const existing = data.products.find((p) => {
          const pn = p.name.toLowerCase();
          return pn === needle || pn.includes(needle) || needle.includes(pn.split('(')[0].trim());
        });
        if (existing) {
          restockProduct(existing.id, qty);
          refId = existing.sku;
          note = `Restocked ${existing.name} (+${qty} ${existing.unit})`;
        } else {
          const price = Number(draft.unitPrice) || 0;
          addProduct({
            name: pName,
            sku: generateId('SKU', 3),
            category: draft.category || 'Pantry',
            unit: draft.unit || 'units',
            costPrice: Math.round(price * 0.85),
            sellingPrice: price,
            quantity: qty,
          });
          refId = 'NEW-SKU';
          note = `Added ${qty} ${draft.unit || 'units'} of ${pName} to inventory`;
        }
      } else if (draft.type === 'invoice') {
        const qty = Number(draft.quantity) || 1;
        const unitPrice = Number(draft.unitPrice) || Math.round((Number(draft.total) || 0) / qty);
        const inv = addInvoice({
          customerName: draft.customerName || 'Walk-in Customer',
          status: 'Unpaid',
          discount: Number(draft.discount) || 0,
          items: [
            {
              id: `li-${Date.now()}`,
              productName: draft.productName || 'Assorted Goods',
              quantity: qty,
              unit: draft.unit || 'units',
              unitPrice,
            },
          ],
        });
        refId = inv.id;
        invoiceId = inv.id;
        note = `Invoice #${inv.id} created for ${inv.customerName}`;
      }

      setData((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) => {
          if (c.id !== conversationId) return c;
          return {
            ...c,
            messages: c.messages.map((m) =>
              m.id === messageId && m.draft
                ? {
                    ...m,
                    toolSummary: 'Completed · Recorded in Ledger',
                    draft: {
                      ...m.draft,
                      status: 'confirmed',
                      confirmedRef: refId,
                      confirmedInvoiceId: invoiceId,
                      confirmedNote: note,
                    },
                  }
                : m
            ),
          };
        }),
      }));

      return { refId, note, invoiceId };
    },
    [addExpense, addInvoice, addProduct, addSale, data.conversations, data.products, restockProduct, showToast]
  );

  const cancelDraft = useCallback(
    (conversationId: string, messageId: string) => {
      setData((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) => {
          if (c.id !== conversationId) return c;
          return {
            ...c,
            messages: c.messages.map((m) =>
              m.id === messageId && m.draft
                ? {
                    ...m,
                    toolSummary: 'Draft discarded · No changes saved',
                    draft: { ...m.draft, status: 'cancelled' },
                  }
                : m
            ),
          };
        }),
      }));
      showToast('Draft discarded', 'info');
    },
    [showToast]
  );

  const setObservations = useCallback((observations: AiObservation[]) => {
    setData((prev) => ({ ...prev, observations }));
  }, []);

  const buildAiContext = useCallback(() => {
    return {
      businessName: data.profile.businessName,
      ownerName: data.profile.ownerName,
      date: '29 Dec 2026',
      currency: 'NGN (₦)',
      todaySalesTotal: derived.todaySalesTotal,
      todayExpensesTotal: derived.todayExpensesTotal,
      estimatedNetPosition: derived.estimatedNetPosition,
      salesCountToday: derived.salesCountToday,
      lowStockThreshold: data.profile.lowStockThreshold,
      products: data.products.map((p) => ({
        name: p.name,
        sku: p.sku,
        unit: p.unit,
        costPrice: p.costPrice,
        sellingPrice: p.sellingPrice,
        quantity: p.quantity,
      })),
      recentSales: data.sales.slice(0, 8).map((s) => ({
        id: s.id,
        product: s.productName,
        quantity: s.quantity,
        unit: s.unit,
        total: s.total,
        method: s.paymentMethod,
        status: s.status,
      })),
      recentExpenses: data.expenses.slice(0, 8).map((e) => ({
        description: e.description,
        category: e.category,
        amount: e.amount,
        date: e.dateLabel,
      })),
      customers: data.customers.map((c) => ({
        name: c.name,
        ordersCount: c.ordersCount,
        balanceDue: c.balanceDue,
      })),
      lowStockItems: derived.lowStockProducts.map((p) => `${p.name}: ${p.quantity} ${p.unit}`),
      outOfStockItems: derived.outOfStockProducts.map((p) => p.name),
    };
  }, [data, derived]);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedStoreData();
    fresh.isAuthenticated = true;
    setData(fresh);
    setSelectedInvoiceId(fresh.invoices[0]?.id ?? '');
    showToast('Demo data restored to default Bashir Provision Store records', 'info');
  }, [showToast]);

  const value: StoreContextValue = {
    data,
    route,
    navigate,
    selectedInvoiceId,
    setSelectedInvoiceId,
    pendingAiPrompt,
    clearPendingAiPrompt,
    inventoryStatusFilter,
    setInventoryStatusFilter,
    inventoryQuery,
    setInventoryQuery,
    salesQuery,
    setSalesQuery,
    toasts,
    showToast,
    dismissToast,
    globalSearch,
    setGlobalSearch,
    ...derived,
    signIn,
    createAccount,
    signOut,
    updateProfile,
    toggleLanguageQuick,
    addProduct,
    updateProduct,
    restockProduct,
    addSale,
    linkSaleInvoice,
    confirmPendingSale,
    addExpense,
    deleteExpense,
    addCustomer,
    addOrder,
    updateOrderStatus,
    recordCustomerPayment,
    addInvoice,
    updateInvoiceStatus,
    createConversation,
    selectConversation,
    deleteConversation,
    appendMessage,
    updateDraftInMessage,
    confirmDraft,
    cancelDraft,
    setObservations,
    buildAiContext,
    resetDemoData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
