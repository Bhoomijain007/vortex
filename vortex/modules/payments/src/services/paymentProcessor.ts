import type { BudgetPlan, BudgetCategory } from '../../../../shared/schemas/budget.ts';
import type { TransactionLog } from '../../../../shared/schemas/transaction.ts';
import type { PaymentRequest, PaymentResult, PaymentReasonOption } from '../../../../shared/schemas/payment.ts';
import { TransactionStore } from './transactionStore.ts';

export const PAYMENT_REASONS: PaymentReasonOption[] = [
  { id: 'student_friendly', label: 'Student-Friendly Expense', category_id: 'cat_essential', icon: '', is_student_friendly_default: true },
  { id: 'food_canteen', label: 'Food & Canteen', category_id: 'cat_food', icon: '', is_student_friendly_default: true },
  { id: 'books_study', label: 'Books & Study', category_id: 'cat_books', icon: '', is_student_friendly_default: true },
  { id: 'travel_commute', label: 'Travel & Commute', category_id: 'cat_travel', icon: '', is_student_friendly_default: true },
  { id: 'subscriptions', label: 'Subscriptions', category_id: 'cat_subscriptions', icon: '', is_student_friendly_default: false },
  { id: 'leisure', label: 'Leisure', category_id: 'cat_leisure', icon: '', is_student_friendly_default: false },
  { id: 'other', label: 'Other', category_id: 'uncategorized', icon: '', is_student_friendly_default: false }
];

export interface BudgetImpactPreview {
  category_id: string;
  category_name: string;
  category_allocated: number;
  current_category_spent: number;
  current_category_remaining: number;
  projected_category_remaining: number;
  is_category_overbudget: boolean;

  total_budget: number;
  current_total_spent: number;
  current_total_remaining: number;
  projected_total_remaining: number;
  is_total_overbudget: boolean;

  warning_level: 'none' | 'warning_amber' | 'exceeded_coral';
  warning_message?: string;
}

export class PaymentProcessor {
  private store: TransactionStore;

  constructor(store: TransactionStore) {
    this.store = store;
  }

  /**
   * Generates realistic simulated 12-digit Indian UPI UTR
   */
  public generateUTR(): string {
    const timestampPart = Date.now().toString().slice(-8);
    const randomPart = Math.floor(1000 + Math.random() * 9000).toString();
    return `${timestampPart}${randomPart}`;
  }

  /**
   * Live Budget Impact Preview
   * Pure read-only computation against Role 1's budget plan and current transaction store.
   * Never mutates budget plan or limits.
   */
  public calculateImpact(
    amount: number,
    categoryId: string,
    budgetPlan: BudgetPlan
  ): BudgetImpactPreview {
    const cleanAmount = Math.max(0, amount || 0);

    // Sum transactions logged for this budget plan
    const transactions = this.store.getAll(budgetPlan.budget_id);

    const currentTotalSpent = transactions.reduce((acc, t) => acc + t.amount, 0);
    const currentCategorySpent = transactions
      .filter(t => t.category_id === categoryId)
      .reduce((acc, t) => acc + t.amount, 0);

    const targetCategory = budgetPlan.categories.find(c => c.category_id === categoryId) || {
      category_id: categoryId,
      name: categoryId === 'uncategorized' ? 'Uncategorized' : 'General Expense',
      allocated_amount: 1000 // default buffer for ad-hoc category
    };

    const currentCatRem = targetCategory.allocated_amount - currentCategorySpent;
    const projectedCatRem = currentCatRem - cleanAmount;
    const isCatOver = projectedCatRem < 0;

    const currentTotalRem = budgetPlan.total_budget - currentTotalSpent;
    const projectedTotalRem = currentTotalRem - cleanAmount;
    const isTotalOver = projectedTotalRem < 0;

    let warningLevel: 'none' | 'warning_amber' | 'exceeded_coral' = 'none';
    let warningMessage: string | undefined = undefined;

    if (isCatOver && isTotalOver) {
      warningLevel = 'exceeded_coral';
      warningMessage = `Exceeds both ${targetCategory.name} budget (by ₹${Math.abs(projectedCatRem)}) and total monthly budget (by ₹${Math.abs(projectedTotalRem)})!`;
    } else if (isCatOver) {
      warningLevel = 'warning_amber';
      warningMessage = `This payment will exceed your ${targetCategory.name} budget by ₹${Math.abs(projectedCatRem)}.`;
    } else if (isTotalOver) {
      warningLevel = 'warning_amber';
      warningMessage = `This payment will exceed your total monthly budget by ₹${Math.abs(projectedTotalRem)}.`;
    } else if (projectedCatRem < targetCategory.allocated_amount * 0.15) {
      warningLevel = 'warning_amber';
      warningMessage = `Budget alert: Only ₹${projectedCatRem} will remain in ${targetCategory.name}.`;
    }

    return {
      category_id: targetCategory.category_id,
      category_name: targetCategory.name,
      category_allocated: targetCategory.allocated_amount,
      current_category_spent: currentCategorySpent,
      current_category_remaining: currentCatRem,
      projected_category_remaining: projectedCatRem,
      is_category_overbudget: isCatOver,

      total_budget: budgetPlan.total_budget,
      current_total_spent: currentTotalSpent,
      current_total_remaining: currentTotalRem,
      projected_total_remaining: projectedTotalRem,
      is_total_overbudget: isTotalOver,

      warning_level: warningLevel,
      warning_message: warningMessage
    };
  }

  /**
   * Executes in-app payment checkout and logs transaction
   */
  public executePayment(request: PaymentRequest): PaymentResult {
    if (!request.amount || request.amount <= 0) {
      throw new Error('Payment amount must be greater than zero');
    }
    if (!request.payee_handle || request.payee_handle.trim() === '') {
      throw new Error('Valid payee UPI handle is required');
    }
    if (!request.reason_id) {
      throw new Error('Mandatory pre-payment reason selection is required');
    }

    const txId = `tx_pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const utr = (request as any).reference_id || this.generateUTR();
    const reason = PAYMENT_REASONS.find(r => r.id === request.reason_id);

    const txRecord: TransactionLog = {
      tx_id: txId,
      budget_id: request.budget_id,
      amount: Math.round(request.amount * 100) / 100,
      timestamp: new Date().toISOString(),
      source: 'in_app_payment',
      merchant_or_note: request.payee_name || request.payee_handle,
      category_id: request.category_id || (reason ? reason.category_id : 'uncategorized'),
      reference_id: utr,
      is_student_friendly: request.is_student_friendly,
      payment_reason: reason ? reason.label : request.reason_id,
      payee_name: request.payee_name,
      payee_handle: request.payee_handle,
      custom_note: request.custom_note
    };

    const appendRes = this.store.append(txRecord);
    if (!appendRes.success && appendRes.duplicate) {
      return {
        success: false,
        tx: txRecord,
        utr,
        message: 'Duplicate payment detected. Transaction rejected.'
      };
    }

    return {
      success: true,
      tx: txRecord,
      utr,
      message: 'Payment Successful'
    };
  }
}
