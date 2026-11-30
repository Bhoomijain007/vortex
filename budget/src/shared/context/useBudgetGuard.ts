import { useState, useEffect } from 'react';
import { BudgetPlan, Transaction, CategoryBudget } from '../schemas';
import { INITIAL_BUDGET_PLAN, INITIAL_TRANSACTIONS } from '../presets/initialData';
import { computeBudgetAnalysis } from '../../modules/analytics/analyticsEngine';

const STORAGE_KEYS = {
  BUDGET_PLAN: 'budgetguard_plan_v1',
  TRANSACTIONS: 'budgetguard_tx_v1',
  NOTIFICATIONS: 'budgetguard_notifs_v1',
};

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'warning' | 'danger' | 'info';
  read: boolean;
}

export function useBudgetGuardState() {
  const [budgetPlan, setBudgetPlan] = useState<BudgetPlan>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BUDGET_PLAN);
      return saved ? JSON.parse(saved) : INITIAL_BUDGET_PLAN;
    } catch (e) {
      return INITIAL_BUDGET_PLAN;
    }
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
    } catch (e) {
      return INITIAL_TRANSACTIONS;
    }
  });

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      {
        id: 'notif-1',
        title: 'Academics Budget Exceeded',
        message: 'Academics has reached 120% (₹1,440 of ₹1,200).',
        timestamp: '19 May, 02:16 PM',
        type: 'danger',
        read: false,
      },
      {
        id: 'notif-2',
        title: 'Food & Dining Alert',
        message: 'Food & Dining has reached 84% (₹2,520 of ₹3,000).',
        timestamp: '20 May, 12:41 PM',
        type: 'warning',
        read: false,
      },
      {
        id: 'notif-3',
        title: 'Shopping Alert',
        message: 'Shopping has reached 84% (₹2,100 of ₹2,500).',
        timestamp: '17 May, 03:22 PM',
        type: 'warning',
        read: true,
      },
    ];
  });

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BUDGET_PLAN, JSON.stringify(budgetPlan));
    } catch (e) {
      console.error(e);
    }
  }, [budgetPlan]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
    } catch (e) {
      console.error(e);
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
    } catch (e) {
      console.error(e);
    }
  }, [notifications]);

  // Derived Analytics Report via pure Role 3 Analytics Engine
  const report = computeBudgetAnalysis(budgetPlan, transactions);

  // Add new payment/transaction
  const addTransaction = (newTx: Omit<Transaction, 'id'>) => {
    const id = `tx-${Date.now()}`;
    const tx: Transaction = { ...newTx, id };
    
    // Check if this payment triggers warning or danger
    const currentCatSpent = transactions
      .filter((t) => t.categoryId === newTx.categoryId && t.status !== 'Pending')
      .reduce((acc, t) => acc + t.amount, 0);
    
    const cat = budgetPlan.categories.find((c: CategoryBudget) => c.id === newTx.categoryId);
    const catAllotted = cat ? cat.allotted : 1000;
    const projectedPercent = Math.round(((currentCatSpent + newTx.amount) / catAllotted) * 100);

    let txStatus: Transaction['status'] = newTx.status || 'Completed';
    if (projectedPercent >= 80) {
      txStatus = 'Warning Alert';
    }

    const updatedTx = { ...tx, status: txStatus };

    setTransactions((prev) => [updatedTx, ...prev]);

    // Check if a new notification should be triggered
    if (projectedPercent >= 100) {
      const notif: AppNotification = {
        id: `notif-${Date.now()}`,
        title: `Over-Budget: ${cat?.name || newTx.categoryId}`,
        message: `Payment of ₹${newTx.amount} pushed ${cat?.name} to ${projectedPercent}% (Over limit!)`,
        timestamp: 'Just now',
        type: 'danger',
        read: false,
      };
      setNotifications((prev) => [notif, ...prev]);
    } else if (projectedPercent >= 80) {
      const notif: AppNotification = {
        id: `notif-${Date.now()}`,
        title: `Threshold Alert: ${cat?.name || newTx.categoryId}`,
        message: `Payment of ₹${newTx.amount} pushed ${cat?.name} to ${projectedPercent}% of monthly limit.`,
        timestamp: 'Just now',
        type: 'warning',
        read: false,
      };
      setNotifications((prev) => [notif, ...prev]);
    }

    return {
      transaction: updatedTx,
      projectedPercent,
      isNearLimit: projectedPercent >= 80 && projectedPercent < 100,
      isOverLimit: projectedPercent >= 100,
      categoryName: cat?.name || newTx.categoryId,
    };
  };

  // Reallocate budget (apply Role 3 smart reallocation proposal)
  const applyReallocation = (fromCatId: string, toCatId: string, amount: number) => {
    setBudgetPlan((prev: BudgetPlan) => {
      const updatedCategories = prev.categories.map((c: CategoryBudget) => {
        if (c.id === fromCatId) {
          return { ...c, allotted: Math.max(0, c.allotted - amount) };
        }
        if (c.id === toCatId) {
          return { ...c, allotted: c.allotted + amount };
        }
        return c;
      });
      return {
        ...prev,
        categories: updatedCategories,
      };
    });

    const notif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: 'Smart Reallocation Applied',
      message: `Shifted ₹${amount} successfully to optimize health limits.`,
      timestamp: 'Just now',
      type: 'info',
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);
  };

  // Update budget planner configuration
  const updateBudgetPlan = (updated: Partial<BudgetPlan>) => {
    setBudgetPlan((prev: BudgetPlan) => ({
      ...prev,
      ...updated,
    }));
  };

  // Preset Reset
  const resetToPreset = () => {
    setBudgetPlan(INITIAL_BUDGET_PLAN);
    setTransactions(INITIAL_TRANSACTIONS);
    setNotifications([
      {
        id: 'notif-1',
        title: 'Academics Budget Exceeded',
        message: 'Academics has reached 120% (₹1,440 of ₹1,200).',
        timestamp: '19 May, 02:16 PM',
        type: 'danger',
        read: false,
      },
      {
        id: 'notif-2',
        title: 'Food & Dining Alert',
        message: 'Food & Dining has reached 84% (₹2,520 of ₹3,000).',
        timestamp: '20 May, 12:41 PM',
        type: 'warning',
        read: false,
      },
      {
        id: 'notif-3',
        title: 'Shopping Alert',
        message: 'Shopping has reached 84% (₹2,100 of ₹2,500).',
        timestamp: '17 May, 03:22 PM',
        type: 'warning',
        read: true,
      },
    ]);
  };

  // Add new custom category (Role 1)
  const addCustomCategory = (newCat: CategoryBudget) => {
    setBudgetPlan((prev) => ({
      ...prev,
      categories: [...prev.categories, newCat],
    }));
  };

  // Delete category (Role 1)
  const deleteCategory = (catId: string) => {
    setBudgetPlan((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== catId),
    }));
  };

  // Update category (Role 1)
  const updateCategory = (catId: string, partial: Partial<CategoryBudget>) => {
    setBudgetPlan((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === catId ? { ...c, ...partial } : c)),
    }));
  };

  // Batch add imported transactions (Role 2)
  const batchAddTransactions = (newTxs: Omit<Transaction, 'id'>[]) => {
    const logs: Transaction[] = newTxs.map((t, idx) => ({
      ...t,
      id: `tx-import-${Date.now()}-${idx}`,
    }));
    setTransactions((prev) => [...logs, ...prev]);
    return logs.length;
  };

  // Reclassify transaction category (Role 2)
  const updateTransactionCategory = (txId: string, newCategoryId: string) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === txId ? { ...t, categoryId: newCategoryId } : t))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return {
    budgetPlan,
    transactions,
    notifications,
    report,
    addTransaction,
    batchAddTransactions,
    updateTransactionCategory,
    applyReallocation,
    updateBudgetPlan,
    addCustomCategory,
    deleteCategory,
    updateCategory,
    resetToPreset,
    markAllNotificationsRead,
  };
}
