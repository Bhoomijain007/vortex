import { useEffect, useState } from "react";
import { budgetSetupApi } from "./api/client";
import type { BudgetPlan } from "./types/contracts";
import { BudgetSetupView } from "./modules/budget-setup/BudgetSetupView";

export default function App() {
  const [budget, setBudget] = useState<BudgetPlan | null>(null);

  const loadBudget = async () => {
    const current = await budgetSetupApi.getCurrentBudget();
    setBudget(current);
  };

  useEffect(() => {
    loadBudget();
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="flex justify-between items-center border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Budget Planner</h1>
            <p className="text-sm text-slate-500">
              Role 1 Workspace — Budget Setup & Allocation
            </p>
          </div>
          {budget && (
            <span className="text-xs font-mono bg-white border border-slate-200 px-3 py-1 rounded-full text-slate-600">
              Active ID: {budget.budget_id}
            </span>
          )}
        </header>

        <BudgetSetupView budget={budget} onBudgetUpdated={setBudget} />
      </div>
    </div>
  );
}
