/**
 * Shared Budget Plan Schema (Defined by Role 1, Consumed by Role 2 & Role 3)
 */

export interface BudgetCategory {
  category_id: string;
  name: string;
  allocated_amount: number;
  spent_amount?: number;
  is_essential?: boolean;
  icon?: string;
  color?: string;
}

export interface BudgetPlan {
  budget_id: string;
  user_id: string;
  month: number; // 1 - 12
  year: number;
  total_budget: number;
  categories: BudgetCategory[];
  created_at?: string;
  updated_at?: string;
}

export interface BudgetSummary {
  budget_id: string;
  total_budget: number;
  total_spent: number;
  remaining_budget: number;
  categories: {
    category_id: string;
    name: string;
    allocated: number;
    spent: number;
    remaining: number;
    percent_used: number;
    is_essential: boolean;
  }[];
}
