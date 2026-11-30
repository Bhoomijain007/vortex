import { useState, type FC, type FormEvent } from "react";
import { budgetSetupApi } from "../../api/client";
import type { BudgetPlan, CategoryItem } from "../../types/contracts";

interface Props {
  budget: BudgetPlan | null;
  onBudgetUpdated: (plan: BudgetPlan) => void;
}

const COMMON_PRESETS = [
  { name: "Food", defaultRatio: 0.3 },
  { name: "Booking", defaultRatio: 0.2 },
  { name: "Travel", defaultRatio: 0.15 },
  { name: "Utilities", defaultRatio: 0.1 },
];

export const BudgetSetupView: FC<Props> = ({ budget, onBudgetUpdated }) => {
  const [totalBudget, setTotalBudget] = useState<number>(budget?.total_budget || 20000);
  const [currency, setCurrency] = useState<string>(budget?.currency || "INR");
  const [cycleStart, setCycleStart] = useState<string>(budget?.cycle_start || "2026-11-01");
  const [cycleEnd, setCycleEnd] = useState<string>(budget?.cycle_end || "2026-11-30");

  // New Category form state
  const [catName, setCatName] = useState<string>("");
  const [catAmount, setCatAmount] = useState<number>(2000);

  // Inline editing state for an existing category
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editName, setEditName] = useState<string>("");
  const [editAmount, setEditAmount] = useState<number>(0);

  // Messages & Errors
  const [error, setError] = useState<string>("");
  const [statusMsg, setStatusMsg] = useState<string>("");

  const allocatedTotal =
    budget?.categories.reduce((sum, c) => sum + c.allocated_amount, 0) || 0;
  const unallocatedBuffer = budget ? Math.max(0, budget.total_budget - allocatedTotal) : 0;
  const allocationPercent = budget && budget.total_budget > 0
    ? Math.min(100, Math.round((allocatedTotal / budget.total_budget) * 100))
    : 0;

  const handleInitialize = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setStatusMsg("");

    if (totalBudget <= 0) {
      setError("Total budget must be a positive number greater than 0.");
      return;
    }

    if (cycleEnd < cycleStart) {
      setError("Budget cycle end date cannot be earlier than cycle start date.");
      return;
    }

    try {
      // If user already has categories, we can retain them if they fit, otherwise start with standard starter categories
      let initialCategories: CategoryItem[] = [];
      if (budget && budget.categories.length > 0) {
        const sumExisting = budget.categories.reduce((acc, c) => acc + c.allocated_amount, 0);
        if (sumExisting <= totalBudget) {
          initialCategories = budget.categories;
        } else {
          initialCategories = [];
        }
      } else {
        // Default starter categories (Food, Booking)
        initialCategories = [
          {
            category_id: "cat_food",
            name: "Food",
            allocated_amount: Math.round(Number(totalBudget) * 0.3),
          },
          {
            category_id: "cat_booking",
            name: "Booking",
            allocated_amount: Math.round(Number(totalBudget) * 0.25),
          },
        ];
      }

      const plan = await budgetSetupApi.initBudget({
        total_budget: Number(totalBudget),
        currency: currency.trim().toUpperCase() || "INR",
        cycle_start: cycleStart,
        cycle_end: cycleEnd,
        categories: initialCategories,
      });

      onBudgetUpdated(plan);
      setStatusMsg("Budget plan successfully configured and saved!");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred while initializing budget.");
      }
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setStatusMsg("");

    const cleanName = catName.trim();
    if (!cleanName) {
      setError("Category name cannot be empty.");
      return;
    }

    if (catAmount < 0) {
      setError("Allocated spending cap cannot be negative.");
      return;
    }

    if (budget) {
      const exists = budget.categories.some(
        (c) => c.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (exists) {
        setError(`Category '${cleanName}' already exists. Please choose a different name.`);
        return;
      }

      if (allocatedTotal + catAmount > budget.total_budget) {
        setError(
          `Allocation of ${budget.currency} ${catAmount.toLocaleString()} exceeds remaining unallocated budget (${budget.currency} ${unallocatedBuffer.toLocaleString()} remaining).`
        );
        return;
      }
    }

    try {
      const updated = await budgetSetupApi.addCategory(cleanName, Number(catAmount));
      onBudgetUpdated(updated);
      setCatName("");
      setCatAmount(Math.min(2000, Math.max(0, updated.total_budget - updated.categories.reduce((s, c) => s + c.allocated_amount, 0))));
      setStatusMsg(`Category "${cleanName}" added with cap of ${updated.currency} ${catAmount.toLocaleString()}.`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to add category.");
      }
    }
  };

  const handleQuickAddPreset = async (presetName: string, ratio: number) => {
    if (!budget) return;
    setError("");
    setStatusMsg("");

    const exists = budget.categories.some(
      (c) => c.name.toLowerCase() === presetName.toLowerCase()
    );
    if (exists) {
      setError(`Category "${presetName}" is already added.`);
      return;
    }

    const suggestedAmount = Math.min(
      unallocatedBuffer,
      Math.round(budget.total_budget * ratio)
    );

    if (suggestedAmount <= 0 && unallocatedBuffer <= 0) {
      setError(`Cannot add "${presetName}": No unallocated funds remain. Increase your total budget or adjust existing category caps.`);
      return;
    }

    try {
      const updated = await budgetSetupApi.addCategory(presetName, suggestedAmount);
      onBudgetUpdated(updated);
      setStatusMsg(`Quick added "${presetName}" with ${budget.currency} ${suggestedAmount.toLocaleString()}.`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to quick add preset category.");
      }
    }
  };

  const handleStartEdit = (cat: CategoryItem) => {
    setEditingCatId(cat.category_id);
    setEditName(cat.name);
    setEditAmount(cat.allocated_amount);
    setError("");
  };

  const handleCancelEdit = () => {
    setEditingCatId(null);
    setEditName("");
    setEditAmount(0);
  };

  const handleSaveEdit = async (catId: string) => {
    if (!budget) return;
    setError("");
    setStatusMsg("");

    const cleanName = editName.trim();
    if (!cleanName) {
      setError("Category name cannot be empty.");
      return;
    }

    if (editAmount < 0) {
      setError("Allocated spending cap cannot be negative.");
      return;
    }

    // Check duplicate name
    const duplicate = budget.categories.some(
      (c) => c.category_id !== catId && c.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      setError(`Another category with name "${cleanName}" already exists.`);
      return;
    }

    // Check budget cap
    const otherSum = budget.categories
      .filter((c) => c.category_id !== catId)
      .reduce((sum, c) => sum + c.allocated_amount, 0);

    if (otherSum + editAmount > budget.total_budget) {
      const maxAllowed = budget.total_budget - otherSum;
      setError(
        `Cap exceeds total budget limit. Maximum allowed allocation for this category is ${budget.currency} ${maxAllowed.toLocaleString()}.`
      );
      return;
    }

    try {
      const updated = await budgetSetupApi.updateCategory(catId, {
        name: cleanName,
        allocated_amount: Number(editAmount),
      });
      onBudgetUpdated(updated);
      setEditingCatId(null);
      setStatusMsg(`Updated category "${cleanName}" successfully.`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to update category.");
      }
    }
  };

  const handleRemoveCategory = async (categoryId: string, categoryName: string) => {
    if (!budget) return;
    setError("");
    setStatusMsg("");

    try {
      const updated = await budgetSetupApi.deleteCategory(categoryId);
      onBudgetUpdated(updated);
      setStatusMsg(`Category "${categoryName}" removed. Funds returned to unallocated buffer.`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to remove category.");
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Alert Banners */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2 shadow-sm">
          <span className="font-bold text-red-600">Error:</span>
          <span>{error}</span>
        </div>
      )}
      {statusMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-2 shadow-sm">
          <span className="font-bold text-emerald-600">Success:</span>
          <span>{statusMsg}</span>
        </div>
      )}

      {/* 1. Initial Budget Configuration */}
      <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap justify-between items-center mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              1. Initial Budget Configuration
            </h2>
            <p className="text-xs text-slate-500">
              Define starting capital, operational currency, and cycle timeframe.
            </p>
          </div>
          {budget && (
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              Cycle: {budget.cycle_start} to {budget.cycle_end}
            </span>
          )}
        </div>

        <form onSubmit={handleInitialize} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Currency</label>
              <input
                type="text"
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                placeholder="INR, USD, EUR..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Starting Total Budget</label>
              <input
                type="number"
                min={1}
                step="any"
                value={totalBudget}
                onChange={(e) => setTotalBudget(Number(e.target.value))}
                placeholder="Total budget amount"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Cycle Start Date</label>
              <input
                type="date"
                value={cycleStart}
                onChange={(e) => setCycleStart(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Cycle End Date</label>
              <input
                type="date"
                value={cycleEnd}
                onChange={(e) => setCycleEnd(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-slate-900 hover:bg-slate-800 text-white rounded-lg px-5 py-2.5 text-sm font-medium transition-colors shadow-sm"
            >
              {budget ? "Update Budget Settings" : "Initialize Budget"}
            </button>
          </div>
        </form>
      </div>

      {/* Budget Summary & Allocation Logic */}
      {budget && (
        <>
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Total Initial Budget
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {budget.currency} {budget.total_budget.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 mt-1">Starting capital limit</div>
            </div>

            <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Allocated to Categories
              </div>
              <div className="text-2xl font-bold text-blue-600">
                {budget.currency} {allocatedTotal.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                {allocationPercent}% of budget allocated
              </div>
            </div>

            <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Unallocated Buffer
              </div>
              <div className={`text-2xl font-bold ${unallocatedBuffer > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                {budget.currency} {unallocatedBuffer.toLocaleString()}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                {unallocatedBuffer > 0 ? "Available for assignment" : "100% assigned"}
              </div>
            </div>
          </div>

          {/* Allocation Progress Bar */}
          <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
            <div className="flex justify-between text-xs text-slate-600 font-medium">
              <span>Allocation Distribution ({allocationPercent}% assigned)</span>
              <span>{budget.currency} {unallocatedBuffer.toLocaleString()} unassigned</span>
            </div>
            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
              <div
                className="bg-blue-600 h-full transition-all duration-300"
                style={{ width: `${allocationPercent}%` }}
              />
              <div
                className="bg-amber-400 h-full transition-all duration-300"
                style={{ width: `${100 - allocationPercent}%` }}
              />
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
                <span>Allocated Categories ({allocationPercent}%)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                <span>Unallocated Buffer ({100 - allocationPercent}%)</span>
              </div>
            </div>
          </div>

          {/* Unallocated Funds / Fully Allocated Status Warning */}
          {unallocatedBuffer > 0 ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-start gap-3 shadow-sm">
              <span className="text-xl leading-none">⚠️</span>
              <div>
                <span className="font-semibold">Notice: Unallocated Funds Remain</span>
                <p className="text-xs text-amber-800 mt-0.5">
                  You have {budget.currency} {unallocatedBuffer.toLocaleString()} of your initial capital remaining unallocated.
                  You can assign this buffer to custom categories below (such as Food, Booking, Travel, Utilities).
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-start gap-3 shadow-sm">
              <span className="text-xl leading-none">✓</span>
              <div>
                <span className="font-semibold">Budget Fully Allocated</span>
                <p className="text-xs text-emerald-800 mt-0.5">
                  100% of your starting capital ({budget.currency} {budget.total_budget.toLocaleString()}) has been assigned to spending categories.
                </p>
              </div>
            </div>
          )}

          {/* 2. Custom Category Manager */}
          <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  2. Custom Category Manager
                </h2>
                <p className="text-xs text-slate-500">
                  Create, edit, and organize spending categories with dedicated spending caps.
                </p>
              </div>
              <div className="text-xs text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 font-mono">
                {budget.categories.length} {budget.categories.length === 1 ? "category" : "categories"} defined
              </div>
            </div>

            {/* Quick-Add Suggestions */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-600">Quick-Add Standard Categories:</div>
              <div className="flex flex-wrap gap-2">
                {COMMON_PRESETS.map((preset) => {
                  const alreadyExists = budget.categories.some(
                    (c) => c.name.toLowerCase() === preset.name.toLowerCase()
                  );
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      disabled={alreadyExists || unallocatedBuffer <= 0}
                      onClick={() => handleQuickAddPreset(preset.name, preset.defaultRatio)}
                      className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                        alreadyExists
                          ? "bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed"
                          : unallocatedBuffer <= 0
                          ? "bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed"
                          : "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                      }`}
                    >
                      {alreadyExists ? `✓ ${preset.name}` : `+ ${preset.name}`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Add Custom Category Form */}
            <form onSubmit={handleAddCategory} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3">
                Add Custom Category
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-6">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Category Name
                  </label>
                  <input
                    type="text"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="e.g. Travel, Utilities, Groceries..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Spending Cap ({budget.currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={catAmount}
                    onChange={(e) => setCatAmount(Number(e.target.value))}
                    placeholder="Cap amount"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors shadow-sm"
                  >
                    + Add Category
                  </button>
                </div>
              </div>
              <div className="text-xs text-slate-500 mt-2">
                Available unallocated buffer: <span className="font-semibold text-slate-700">{budget.currency} {unallocatedBuffer.toLocaleString()}</span>
              </div>
            </form>

            {/* Categories List */}
            {budget.categories.length === 0 ? (
              <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
                <p className="text-sm font-medium text-slate-600 mb-1">
                  No spending categories configured yet.
                </p>
                <p className="text-xs text-slate-400">
                  Add custom categories or click quick-add buttons above to assign your initial budget.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {budget.categories.map((cat) => {
                  const isEditing = editingCatId === cat.category_id;
                  const catPercent = budget.total_budget > 0
                    ? Math.round((cat.allocated_amount / budget.total_budget) * 100)
                    : 0;

                  return (
                    <div
                      key={cat.category_id}
                      className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-colors"
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <div className="text-xs font-mono text-slate-400">{cat.category_id}</div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Name</label>
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-sm"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Cap ({budget.currency})
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={editAmount}
                              onChange={(e) => setEditAmount(Number(e.target.value))}
                              className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-sm"
                              required
                            />
                          </div>
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(cat.category_id)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-3 py-1.5 rounded transition-colors"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEdit}
                              className="bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-medium px-3 py-1.5 rounded transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div>
                            <div className="flex justify-between items-start mb-1">
                              <span className="text-xs font-mono text-slate-400">{cat.category_id}</span>
                              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                                {catPercent}%
                              </span>
                            </div>
                            <h3 className="text-base font-semibold text-slate-800">{cat.name}</h3>
                            <div className="text-xl font-bold text-slate-900 mt-1">
                              {budget.currency} {cat.allocated_amount.toLocaleString()}
                            </div>
                            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                              <div
                                className="bg-blue-600 h-full rounded-full"
                                style={{ width: `${Math.min(100, catPercent)}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex justify-between items-center mt-4 pt-3 border-t border-slate-100 text-xs">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(cat)}
                              className="text-blue-600 hover:text-blue-800 font-medium"
                            >
                              Edit Cap
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveCategory(cat.category_id, cat.name)}
                              className="text-red-600 hover:text-red-800 font-medium"
                            >
                              Remove
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
