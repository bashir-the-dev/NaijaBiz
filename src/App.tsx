/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppShell } from './components/AppShell';
import { ToastStack } from './components/ToastStack';
import { StoreProvider, useStore } from './context/StoreContext';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuthPage } from './pages/AuthPage';
import { CustomersPage } from './pages/CustomersPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { InventoryPage } from './pages/InventoryPage';
import { InvoicesPage } from './pages/InvoicesPage';
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { SalesPage } from './pages/SalesPage';
import { SettingsPage } from './pages/SettingsPage';

function AppRouter() {
  const { route } = useStore();

  if (route === 'landing') return <LandingPage />;
  if (route === 'auth') return <AuthPage />;
  if (route === 'onboarding') return <OnboardingPage />;

  return (
    <AppShell>
      {route === 'dashboard' && <DashboardPage />}
      {route === 'ai-assistant' && <AiAssistantPage />}
      {route === 'sales' && <SalesPage />}
      {route === 'inventory' && <InventoryPage />}
      {route === 'expenses' && <ExpensesPage />}
      {route === 'customers' && <CustomersPage />}
      {route === 'invoices' && <InvoicesPage />}
      {route === 'analytics' && <AnalyticsPage />}
      {route === 'settings' && <SettingsPage />}
    </AppShell>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
      <ToastStack />
    </StoreProvider>
  );
}
