// Role 2 — Payment Processor Service
// Provides live budget impact calculation and payment reason definitions
// Adapted from vortex/modules/payments/services/paymentProcessor.ts

import type { PaymentReasonOption } from '../../../shared/schemas/payment';
import type { BudgetPlan } from '../../../shared/schemas/budget';
import type { TransactionLog } from '../../../shared/schemas/transaction';

export type WarningLevel = 'safe_green' | 'warning_amber' | 'exceeded_coral';

export interface BudgetImpactPreview {
  category_name: string;
  category_allocated: number;
  current_category_spent: number;
  current_category_remaining: number;
  projected_category_remaining: number;
  current_total_remaining: number;
  projected_total_remaining: number;
  warning_level: WarningLevel;
  warning_message?: string;
}

export const PAYMENT_REASONS: PaymentReasonOption[] = [
  { id: 'student_friendly', label: 'Student Essential', category_id: 'cat_books', icon: '🎓', is_student_friendly_default: true },
  { id: 'food_canteen',     label: 'Food & Meals',      category_id: 'cat_food',  icon: '🍱', is_student_friendly_default: true },
  { id: 'books_study',      label: 'Books & Supplies',  category_id: 'cat_books', icon: '📖', is_student_friendly_default: true },
  { id: 'travel_commute',   label: 'Travel & Metro',    category_id: 'cat_travel', icon: '🚌', is_student_friendly_default: true },
  { id: 'subscriptions',    label: 'Subscriptions',     category_id: 'cat_subscriptions', icon: '🎧', is_student_friendly_default: false },
  { id: 'leisure',          label: 'Leisure & Outing',  category_id: 'cat_leisure', icon: '🍿', is_student_friendly_default: false },
  { id: 'other',            label: 'Other Expense',     category_id: 'cat_leisure', icon: '💳', is_student_friendly_default: false },
];

export function calculateBudgetImpact(
  amount: number,
  categoryId: string,
  budgetPlan: BudgetPlan,
  existingTransactions: TransactionLog[]
): BudgetImpactPreview {
  const category = budgetPlan.categories.find(c => c.category_id === categoryId);
  const categoryName = category?.name ?? 'Uncategorized';
  const categoryAllocated = category?.allocated_amount ?? 0;

  const totalSpent = existingTransactions.reduce((sum, tx) => sum + tx.amount, 0);
  const categorySpent = existingTransactions
    .filter(tx => tx.category_id === categoryId)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const currentCategoryRemaining = categoryAllocated - categorySpent;
  const projectedCategoryRemaining = currentCategoryRemaining - amount;

  const currentTotalRemaining = budgetPlan.total_amount - totalSpent;
  const projectedTotalRemaining = currentTotalRemaining - amount;

  const projectedPercent = categoryAllocated > 0
    ? ((categorySpent + amount) / categoryAllocated) * 100
    : 100;

  let warning_level: WarningLevel = 'safe_green';
  let warning_message: string | undefined;

  if (projectedCategoryRemaining < 0) {
    warning_level = 'exceeded_coral';
    warning_message = `This payment exceeds your ${categoryName} budget by ₹${Math.abs(projectedCategoryRemaining).toLocaleString('en-IN')}. Consider reviewing your allocation.`;
  } else if (projectedPercent >= 80) {
    warning_level = 'warning_amber';
    warning_message = `${categoryName} budget is ${Math.round(projectedPercent)}% utilized after this payment. You have ₹${projectedCategoryRemaining.toLocaleString('en-IN')} left.`;
  }

  return {
    category_name: categoryName,
    category_allocated: categoryAllocated,
    current_category_spent: categorySpent,
    current_category_remaining: currentCategoryRemaining,
    projected_category_remaining: projectedCategoryRemaining,
    current_total_remaining: currentTotalRemaining,
    projected_total_remaining: projectedTotalRemaining,
    warning_level,
    warning_message,
  };
}

export function buildTransactionLog(
  amount: number,
  payee: { id: string; name: string; handle: string; category_id: string },
  reason: PaymentReasonOption,
  customNote: string
): TransactionLog {
  const now = new Date();
  return {
    tx_id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    amount,
    timestamp: now.toISOString(),
    source: 'in_app_payment',
    merchant_or_note: payee.name,
    category_id: payee.category_id,
    reference_id: `UTR${Date.now().toString().slice(-12)}`,
    payment_reason: reason.label,
    custom_note: customNote || undefined,
    is_student_friendly: reason.is_student_friendly_default,
  };
}
