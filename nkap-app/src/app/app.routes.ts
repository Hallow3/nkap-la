import { Routes } from '@angular/router';
import { onboardingGuard } from './presentation/guards/onboarding.guard';

export const routes: Routes = [
  {
    path: '',
    canActivate: [onboardingGuard],
    loadComponent: () => import('./presentation/layout/tabs.layout').then(m => m.TabsLayout),
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./presentation/pages/dashboard/dashboard.page').then(m => m.DashboardPage),
      },
      {
        path: 'history',
        loadComponent: () => import('./presentation/pages/history/history.page').then(m => m.HistoryPage),
      },
      {
        path: 'budgets',
        loadComponent: () => import('./presentation/pages/budgets/budgets.page').then(m => m.BudgetsPage),
      },
      {
        path: 'settings',
        loadComponent: () => import('./presentation/pages/settings/settings.page').then(m => m.SettingsPage),
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: 'income/new',
    loadComponent: () => import('./presentation/pages/income-form/income-form.page').then(m => m.IncomeFormPage),
  },
  {
    path: 'expense/new',
    loadComponent: () => import('./presentation/pages/expense-form/expense-form.page').then(m => m.ExpenseFormPage),
  },
  {
    path: 'budgets/new',
    loadComponent: () => import('./presentation/pages/budget-form/budget-form.page').then(m => m.BudgetFormPage),
  },
  {
    path: 'export',
    loadComponent: () => import('./presentation/pages/export/export.page').then(m => m.ExportPage),
  },
  {
    path: 'notifications',
    loadComponent: () => import('./presentation/pages/notifications/notifications.page').then(m => m.NotificationsPage),
  },
  {
    path: 'onboarding',
    loadComponent: () => import('./presentation/pages/onboarding/onboarding.page').then(m => m.OnboardingPage),
  },
];
