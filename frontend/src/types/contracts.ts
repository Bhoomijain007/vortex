export interface CategoryItem {
  category_id: string;
  name: string;
  allocated_amount: number;
}

export interface BudgetPlan {
  budget_id: string;
  total_budget: number;
  currency: string;
  cycle_start: string;
  cycle_end: string;
  categories: CategoryItem[];
}

export interface BudgetAllocationStatus {
  budget_id: string;
  currency: string;
  total_budget: number;
  allocated_amount: number;
  unallocated_amount: number;
  percentage_allocated: number;
  is_fully_allocated: boolean;
  categories_count: number;
  has_unallocated_funds: boolean;
  warning?: string | null;
}

export interface UpdateBudgetConfigRequest {
  total_budget?: number;
  currency?: string;
  cycle_start?: string;
  cycle_end?: string;
}
