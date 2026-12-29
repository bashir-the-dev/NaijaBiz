import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  BarChart3,
  Banknote,
  Bell,
  Bot,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  Search,
  Settings,
  Store,
  Users,
  X,
} from 'lucide-react';
import { PLAN_DETAILS } from '../data/seed';
import { useStore } from '../context/StoreContext';
import type { AppRoute } from '../types';
import { formatNaira, getInitials } from '../utils/format';

interface NavItem {
  route: AppRoute;
  label: string;
  shortLabel: string;
  group: 'operations' | 'management';
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { route: 'dashboard', label: 'Overview', shortLabel: 'Overview', group: 'operations', icon: LayoutDashboard },
  { route: 'ai-assistant', label: 'AI Assistant', shortLabel: 'AI Chat', group: 'operations', icon: Bot },
  { route: 'sales', label: 'Sales & Transactions', shortLabel: 'Sales', group: 'operations', icon: ReceiptText },
  { route: 'inventory', label: 'Products & Inventory', shortLabel: 'Stock', group: 'operations', icon: Package },
  { route: 'expenses', label: 'Expenses', shortLabel: 'Expenses', group: 'operations', icon: Banknote },
  { route: 'customers', label: 'Customers & Orders', shortLabel: 'Customers', group: 'management', icon: Users },
  { route: 'invoices', label: 'Invoices & Receipts', shortLabel: 'Invoices', group: 'management', icon: FileText },
  { route: 'analytics', label: 'Business Analytics', shortLabel: 'Analytics', group: 'management', icon: BarChart3 },
  { route: 'settings', label: 'Settings', shortLabel: 'Settings', group: 'management', icon: Settings },
];

const ROUTE_TITLES: Partial<Record<AppRoute, string>> = {
  dashboard: 'Overview',
  'ai-assistant': 'AI Business Assistant',
  sales: 'Sales & Transactions',
  inventory: 'Products & Inventory',
  expenses: 'Expenses',
  customers: 'Customers & Orders',
  invoices: 'Invoices & Receipts',
  analytics: 'Business Analytics',
  settings: 'Settings',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    data,
    route,
    navigate,
    toggleLanguageQuick,
    globalSearch,
    setGlobalSearch,
    lowStockProducts,
    outOfStockProducts,
    signOut,
  } = useStore();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchFocused(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
        setSearchFocused(false);
        setMoreMenuOpen(false);
        return;
      }
      if (
        e.key === '/' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const alerts = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      subtitle: string;
      route: AppRoute;
      tone: 'error' | 'warning';
      onNavigate?: () => void;
    }> = [];
    outOfStockProducts.forEach((p) => {
      list.push({
        id: `oos-${p.id}`,
        title: `${p.name} is out of stock`,
        subtitle: `Restock immediately (${p.sku})`,
        route: 'inventory',
        tone: 'error',
        onNavigate: () => navigate('inventory', { inventoryFilter: 'Out of Stock', inventoryQuery: '' }),
      });
    });
    lowStockProducts.forEach((p) => {
      list.push({
        id: `low-${p.id}`,
        title: `${p.name} is running low`,
        subtitle: `${p.quantity} ${p.unit} remaining (threshold: ${data.profile.lowStockThreshold})`,
        route: 'inventory',
        tone: 'warning',
        onNavigate: () => navigate('inventory', { inventoryFilter: 'Low Stock', inventoryQuery: '' }),
      });
    });
    data.sales
      .filter((s) => s.status === 'Pending')
      .forEach((s) => {
        list.push({
          id: `pend-${s.id}`,
          title: `Pending payment on ${s.id}`,
          subtitle: `${s.productName} · ${formatNaira(s.total)}`,
          route: 'sales',
          tone: 'warning',
          onNavigate: () => navigate('sales', { salesQuery: s.id }),
        });
      });
    return list;
  }, [outOfStockProducts, lowStockProducts, data.sales, data.profile.lowStockThreshold, navigate]);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return { products: [], sales: [] };
    return {
      products: data.products
        .filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
        .slice(0, 4),
      sales: data.sales
        .filter(
          (s) =>
            s.id.toLowerCase().includes(q) ||
            s.productName.toLowerCase().includes(q) ||
            (s.customerName && s.customerName.toLowerCase().includes(q))
        )
        .slice(0, 4),
    };
  }, [globalSearch, data.products, data.sales]);

  const initials = getInitials(data.profile.ownerName);
  const shortStoreName =
    data.profile.businessName.length > 18
      ? data.profile.businessName.replace('Provision ', '')
      : data.profile.businessName;
  const planMeta = PLAN_DETAILS[data.profile.plan];
  const lowAlertCount = lowStockProducts.length + outOfStockProducts.length;
  const isMoreActive = ['expenses', 'customers', 'invoices', 'analytics', 'settings'].includes(route);

  const renderSidebarGroup = (group: 'operations' | 'management', heading: string) => {
    const items = NAV_ITEMS.filter((item) => item.group === group);
    return (
      <div className="flex flex-col gap-1">
        <p className="px-3 text-[11px] font-semibold text-on-surface-variant mb-0.5">{heading}</p>
        {items.map((item) => {
          const Icon = item.icon;
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => navigate(item.route)}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 text-left ${
                active
                  ? 'bg-primary-container text-on-primary-container font-semibold ring-1 ring-primary/20'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-primary' : ''}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.route === 'inventory' && lowAlertCount > 0 && (
                <span
                  className="text-xs font-mono font-semibold text-on-warning-container tabular-nums shrink-0"
                  title={`${lowAlertCount} stock alerts`}
                >
                  {lowAlertCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-background text-on-surface">
      {/* Persistent Left Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-surface border-r border-outline-variant shrink-0 sticky top-0 h-screen justify-between">
        <div className="p-4 flex flex-col gap-6 overflow-y-auto">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="flex items-center gap-2.5 px-2 text-left group"
          >
            <span className="w-9 h-9 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </span>
            <span className="min-w-0">
              <span className="text-[15px] font-bold tracking-tight text-on-surface block leading-tight">
                NaijaBiz AI
              </span>
              <span className="text-xs text-on-surface-variant block truncate">
                Your business. Your control.
              </span>
            </span>
          </button>

          <nav className="flex flex-col gap-5" aria-label="Sidebar navigation">
            {renderSidebarGroup('operations', 'Operations')}
            {renderSidebarGroup('management', 'Management')}
          </nav>
        </div>

        {/* Bottom Sidebar */}
        <div className="p-4 border-t border-outline-variant flex flex-col gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('settings')}
            className="bg-surface-container-low border border-outline-variant rounded-lg p-3 text-left hover:border-outline transition-colors"
          >
            <p className="text-xs font-semibold text-on-surface truncate">
              {data.profile.businessName}
            </p>
            <p className="text-xs text-on-primary-container mt-0.5">
              {planMeta.name} · Active
            </p>
          </button>
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex items-center gap-2 px-2 py-1.5 text-xs font-medium text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>Help &amp; Overview Site</span>
          </button>
          <div className="flex items-center gap-2.5 px-2 pt-1">
            <span className="w-8 h-8 rounded-full bg-secondary text-on-secondary inline-flex items-center justify-center text-xs font-semibold shrink-0">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-on-surface truncate">
                {data.profile.ownerName}
              </p>
              <p className="text-xs text-on-surface-variant">Owner</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Navigation Bar */}
        <header className="h-16 bg-surface/95 backdrop-blur-sm border-b border-outline-variant px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="lg:hidden w-9 h-9 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center shrink-0"
              aria-label="Go to Overview"
            >
              <Store className="w-4 h-4" />
            </button>
            {route === 'dashboard' ? (
              <span className="text-sm text-on-surface-variant hidden sm:inline whitespace-nowrap">
                Home /
              </span>
            ) : (
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="text-sm text-on-surface-variant hover:text-primary hidden sm:inline whitespace-nowrap transition-colors"
              >
                Home /
              </button>
            )}
            <h1 className="text-[15px] font-semibold text-on-surface truncate whitespace-nowrap">
              {ROUTE_TITLES[route] ?? 'Overview'}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Global Search */}
            <div ref={searchRef} className="hidden md:block relative w-60 lg:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                aria-label="Search sales and products"
                value={globalSearch}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search sales, products..."
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low pl-9 pr-8 py-1.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
              {!globalSearch && !searchFocused && (
                <kbd
                  aria-hidden="true"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] text-on-surface-variant border border-outline-variant bg-surface px-1.5 py-0.5 rounded pointer-events-none"
                >
                  /
                </kbd>
              )}
              {searchFocused && globalSearch.trim().length > 0 && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-outline-variant bg-surface shadow-lg p-2 z-40">
                  {searchResults.products.length === 0 && searchResults.sales.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs text-on-surface-variant">
                      No matching products or sales for &ldquo;{globalSearch}&rdquo;
                    </p>
                  ) : (
                    <>
                      {searchResults.products.length > 0 && (
                        <div className="mb-1">
                          <p className="px-2.5 py-1 text-[11px] font-semibold text-on-surface-variant">
                            Inventory
                          </p>
                          {searchResults.products.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setGlobalSearch('');
                                setSearchFocused(false);
                                navigate('inventory', { inventoryFilter: 'All', inventoryQuery: p.name });
                              }}
                              className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-surface-container text-xs"
                            >
                              <span className="font-medium text-on-surface truncate pr-2">
                                {p.name}
                              </span>
                              <span className="tabular-nums text-on-surface-variant shrink-0">
                                {p.quantity} {p.unit}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.sales.length > 0 && (
                        <div>
                          <p className="px-2.5 py-1 text-[11px] font-semibold text-on-surface-variant">
                            Sales
                          </p>
                          {searchResults.sales.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                setGlobalSearch('');
                                setSearchFocused(false);
                                navigate('sales', { salesQuery: s.id });
                              }}
                              className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-surface-container text-xs"
                            >
                              <span className="text-on-surface truncate pr-2">
                                <span className="font-mono text-on-surface-variant mr-1.5">
                                  {s.id}
                                </span>
                                {s.productName}
                              </span>
                              <span className="tabular-nums font-medium text-on-surface shrink-0">
                                {formatNaira(s.total)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleLanguageQuick}
              title="Switch AI language mode"
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                data.profile.language === 'Pidgin'
                  ? 'border-primary bg-primary-container text-on-primary-container'
                  : 'border-outline-variant bg-surface text-on-surface hover:bg-surface-container'
              }`}
            >
              {data.profile.language === 'Pidgin'
                ? 'Pidgin Active'
                : data.profile.language === 'English'
                  ? 'English Only'
                  : 'EN / Pidgin'}
            </button>

            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-container text-on-surface text-xs font-medium whitespace-nowrap shrink-0">
              <Store className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="max-w-[140px] truncate">{shortStoreName}</span>
            </span>

            {/* Notifications Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                aria-haspopup="true"
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
              >
                <Bell className="w-4 h-4" />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-warning text-on-warning text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {alerts.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-outline-variant bg-surface shadow-lg overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between">
                    <span className="text-sm font-semibold text-on-surface">Store Alerts</span>
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      {alerts.length} active
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-outline-variant">
                    {alerts.length === 0 ? (
                      <p className="p-4 text-xs text-on-surface-variant text-center">
                        All stock levels and transfers look healthy.
                      </p>
                    ) : (
                      alerts.map((al) => (
                        <button
                          key={al.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            if (al.onNavigate) al.onNavigate();
                            else navigate(al.route);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-surface-container-low transition-colors"
                        >
                          <p
                            className={`text-xs font-semibold ${
                              al.tone === 'error' ? 'text-on-error-container' : 'text-on-surface'
                            }`}
                          >
                            {al.title}
                          </p>
                          <p className="text-xs text-on-surface-variant mt-0.5">{al.subtitle}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Popover */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-label="Account menu"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="w-9 h-9 rounded-full bg-secondary text-on-secondary inline-flex items-center justify-center text-xs font-semibold hover:bg-primary transition-colors shrink-0"
              >
                {initials}
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-outline-variant bg-surface shadow-lg p-1.5 z-40">
                  <div className="px-3 py-2 border-b border-outline-variant mb-1">
                    <p className="text-xs font-semibold text-on-surface truncate">
                      {data.profile.ownerName}
                    </p>
                    <p className="text-xs text-on-surface-variant truncate">
                      {data.profile.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('settings');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-on-surface hover:bg-surface-container"
                  >
                    <Settings className="w-3.5 h-3.5 text-on-surface-variant" />
                    Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('landing');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-on-surface hover:bg-surface-container"
                  >
                    <Store className="w-3.5 h-3.5 text-on-surface-variant" />
                    Public Landing Page
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      signOut();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-on-error-container hover:bg-error-container"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <div className="flex-1 flex flex-col min-h-0">{children}</div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-outline-variant grid grid-cols-5 h-16"
        aria-label="Mobile navigation"
      >
        {[
          { route: 'dashboard' as AppRoute, label: 'Overview', icon: LayoutDashboard },
          { route: 'ai-assistant' as AppRoute, label: 'AI Chat', icon: Bot },
          { route: 'sales' as AppRoute, label: 'Sales', icon: ReceiptText },
          { route: 'inventory' as AppRoute, label: 'Stock', icon: Package },
        ].map((item) => {
          const Icon = item.icon;
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => {
                setMoreMenuOpen(false);
                navigate(item.route);
              }}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                active ? 'text-primary font-semibold' : 'text-on-surface-variant'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreMenuOpen((v) => !v)}
          aria-expanded={moreMenuOpen}
          aria-haspopup="dialog"
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
            isMoreActive || moreMenuOpen ? 'text-primary font-semibold' : 'text-on-surface-variant'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile "More" Drawer */}
      {moreMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-on-background/40"
          onClick={() => setMoreMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="More workspace screens"
        >
          <div
            className="absolute bottom-16 inset-x-0 bg-surface border-t border-outline-variant rounded-t-2xl p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3 px-2">
              <span className="text-sm font-semibold text-on-surface">More Workspace Screens</span>
              <button
                type="button"
                onClick={() => setMoreMenuOpen(false)}
                className="p-1 text-on-surface-variant"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.filter((i) =>
                ['expenses', 'customers', 'invoices', 'analytics', 'settings'].includes(i.route)
              ).map((item) => {
                const Icon = item.icon;
                const active = route === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      navigate(item.route);
                    }}
                    className={`flex items-center gap-2.5 px-3 py-3 rounded-lg border text-sm font-medium text-left ${
                      active
                        ? 'border-primary bg-primary-container text-on-primary-container'
                        : 'border-outline-variant bg-surface text-on-surface'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
