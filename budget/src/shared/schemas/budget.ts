// Role 2 — Budget schema mirror for payments module
// Adapts vortex's BudgetPlan/BudgetCategory to work with budget/src schemas

export interface BudgetCategory {
  category_id: string;
  name: string;
  allocated_amount: number;
  color?: string;
  icon?: string;
  is_essential?: boolean;
}

export interface BudgetPlan {
  budget_id?: string;
  total_amount: number;
  categories: BudgetCategory[];
  cycle_start?: string;
  cycle_end?: string;
  currency?: string;
}
