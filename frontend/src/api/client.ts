import type {
  BudgetPlan,
  CategoryItem,
  BudgetAllocationStatus,
  UpdateBudgetConfigRequest,
} from "../types/contracts";

const BASE_URL = "http://localhost:8001";

export const budgetSetupApi = {
  initBudget: async (payload: {
    total_budget: number;
    currency: string;
    cycle_start: string;
    cycle_end: string;
    categories: CategoryItem[];
  }): Promise<BudgetPlan> => {
    const res = await fetch(`${BASE_URL}/api/v1/budget/init`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error((await res.json()).detail);
    return res.json();
  },

  getCurrentBudget: async (): Promise<BudgetPlan | null> => {
    const res = await fetch(`${BASE_URL}/api/v1/budget/current`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error("Failed to load budget");
    return res.json();
  },

  updateConfig: async (payload: UpdateBudgetConfigRequest): Promise<BudgetPlan> => {
    const res = await fetch(`${BASE_URL}/api/v1/budget/config`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error((await res.json()).detail);
    return res.json();
  },

  getStatus: async (): Promise<BudgetAllocationStatus> => {
    const res = await fetch(`${BASE_URL}/api/v1/budget/status`);
    if (!res.ok) throw new Error((await res.json()).detail);
    return res.json();
  },

  listCategories: async (): Promise<CategoryItem[]> => {
    const res = await fetch(`${BASE_URL}/api/v1/budget/categories`);
    if (!res.ok) throw new Error((await res.json()).detail);
    return res.json();
  },

  addCategory: async (name: string, allocated_amount: number): Promise<BudgetPlan> => {
    const res = await fetch(`${BASE_URL}/api/v1/budget/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, allocated_amount }),
    });
    if (!res.ok) throw new Error((await res.json()).detail);
    return res.json();
  },

  updateCaps: async (categories: CategoryItem[]): Promise<BudgetPlan> => {
    const res = await fetch(`${BASE_URL}/api/v1/budget/caps`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categories }),
    });
    if (!res.ok) throw new Error((await res.json()).detail);
    return res.json();
  },

  updateCategory: async (
    category_id: string,
    payload: { name?: string; allocated_amount?: number }
  ): Promise<BudgetPlan> => {
    const res = await fetch(`${BASE_URL}/api/v1/budget/categories/${category_id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error((await res.json()).detail);
    return res.json();
  },

  deleteCategory: async (category_id: string): Promise<BudgetPlan> => {
    const res = await fetch(`${BASE_URL}/api/v1/budget/categories/${category_id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error((await res.json()).detail);
    return res.json();
  },

  resetBudget: async (): Promise<{ message: string; budget_id?: string }> => {
    const res = await fetch(`${BASE_URL}/api/v1/budget/reset`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error((await res.json()).detail);
    return res.json();
  },
};
