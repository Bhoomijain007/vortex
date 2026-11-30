import React, { useState } from 'react';
import {
  WalletCards,
  Sliders,
  Save,
  RotateCcw,
  AlertCircle,
  TrendingUp,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Sparkles,
  Ticket,
  Zap,
  UtensilsCrossed,
  Compass,
  GraduationCap,
  ShoppingBag,
  Gamepad2,
} from 'lucide-react';
import { BudgetPlan, CategoryBudget } from '../shared/schemas';

interface BudgetPlannerTabProps {
  budgetPlan: BudgetPlan;
  onUpdatePlan: (updated: Partial<BudgetPlan>) => void;
  onResetPreset: () => void;
  onAddCategory?: (cat: CategoryBudget) => void;
  onDeleteCategory?: (catId: string) => void;
}

const PRESET_CATEGORIES = [
  { name: 'Food & Dining', iconName: 'UtensilsCrossed', color: '#F59E0B', defaultRatio: 0.3 },
  { name: 'Booking', iconName: 'Ticket', color: '#3B82F6', defaultRatio: 0.15 },
  { name: 'Travel & Transit', iconName: 'Compass', color: '#10B981', defaultRatio: 0.15 },
  { name: 'Utilities & Bills', iconName: 'Zap', color: '#8B5CF6', defaultRatio: 0.1 },
  { name: 'Academics', iconName: 'GraduationCap', color: '#EF4444', defaultRatio: 0.12 },
  { name: 'Shopping', iconName: 'ShoppingBag', color: '#EC4899', defaultRatio: 0.18 },
];

const AVAILABLE_ICONS = [
  { name: 'UtensilsCrossed', label: 'Food', Icon: UtensilsCrossed },
  { name: 'Ticket', label: 'Booking', Icon: Ticket },
  { name: 'Compass', label: 'Travel', Icon: Compass },
  { name: 'Zap', label: 'Utilities', Icon: Zap },
  { name: 'GraduationCap', label: 'Academics', Icon: GraduationCap },
  { name: 'ShoppingBag', label: 'Shopping', Icon: ShoppingBag },
  { name: 'Gamepad2', label: 'Leisure', Icon: Gamepad2 },
];

export const BudgetPlannerTab: React.FC<BudgetPlannerTabProps> = ({
  budgetPlan,
  onUpdatePlan,
  onResetPreset,
}) => {
  const [totalBudget, setTotalBudget] = useState(budgetPlan.totalBudget);
  const [currentDay, setCurrentDay] = useState(budgetPlan.currentDay);
  const [totalDays, setTotalDays] = useState(budgetPlan.totalDays);
  const [warningThreshold, setWarningThreshold] = useState(budgetPlan.warningThresholdPercent);
  const [cycleStart, setCycleStart] = useState(budgetPlan.cycleStart);
  const [cycleEnd, setCycleEnd] = useState(budgetPlan.cycleEnd);

  // Categories list
  const [categories, setCategories] = useState<CategoryBudget[]>(budgetPlan.categories);

  // New category creation form state
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatAmount, setNewCatAmount] = useState<number>(1000);
  const [newCatIcon, setNewCatIcon] = useState('ShoppingBag');
  const [newCatColor, setNewCatColor] = useState('#3B82F6');
  const [newCatEssential, setNewCatEssential] = useState(false);

  // Inline editing state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState<number>(0);

  // Feedback states
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Calculations
  const sumOfCategories = categories.reduce((sum, c) => sum + (c.allotted || 0), 0);
  const unallocatedBuffer = Math.max(0, totalBudget - sumOfCategories);
  const isOverAllocated = sumOfCategories > totalBudget;
  const allocationPercent = totalBudget > 0 ? Math.min(100, Math.round((sumOfCategories / totalBudget) * 100)) : 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (totalBudget <= 0) {
      setErrorMsg('Total monthly budget must be greater than zero.');
      return;
    }

    if (sumOfCategories > totalBudget) {
      setErrorMsg(`Allocations (₹${sumOfCategories.toLocaleString('en-IN')}) exceed total budget limit (₹${totalBudget.toLocaleString('en-IN')}).`);
      return;
    }

    onUpdatePlan({
      totalBudget: Number(totalBudget),
      currentDay: Number(currentDay),
      totalDays: Number(totalDays),
      warningThresholdPercent: Number(warningThreshold),
      cycleStart,
      cycleEnd,
      categories,
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  const handleCategoryAmountChange = (id: string, val: number) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, allotted: Math.max(0, val) } : c))
    );
  };

  const handleStartEdit = (cat: CategoryBudget) => {
    setEditingCatId(cat.id);
    setEditName(cat.name);
    setEditAmount(cat.allotted);
  };

  const handleSaveEdit = (catId: string) => {
    if (!editName.trim()) return;
    setCategories((prev) =>
      prev.map((c) =>
        c.id === catId ? { ...c, name: editName.trim(), allotted: Math.max(0, editAmount) } : c
      )
    );
    setEditingCatId(null);
  };

  const handleDeleteCategory = (catId: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== catId));
  };

  const handleAddCustomCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanName = newCatName.trim();
    if (!cleanName) {
      setErrorMsg('Category name cannot be empty.');
      return;
    }

    if (categories.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())) {
      setErrorMsg(`Category '${cleanName}' already exists.`);
      return;
    }

    const generatedId = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const newCategory: CategoryBudget = {
      id: generatedId,
      name: cleanName,
      allotted: Math.max(0, Number(newCatAmount)),
      color: newCatColor,
      iconName: newCatIcon,
      is_essential: newCatEssential,
    };

    setCategories((prev) => [...prev, newCategory]);
    setNewCatName('');
    setNewCatAmount(Math.min(1000, Math.max(0, unallocatedBuffer - Number(newCatAmount))));
    setIsAddingNew(false);
  };

  const handleQuickAddPreset = (preset: typeof PRESET_CATEGORIES[0]) => {
    setErrorMsg('');
    if (categories.some((c) => c.name.toLowerCase() === preset.name.toLowerCase())) {
      setErrorMsg(`'${preset.name}' is already added.`);
      return;
    }

    const suggested = Math.min(
      unallocatedBuffer > 0 ? unallocatedBuffer : 1000,
      Math.round(totalBudget * preset.defaultRatio)
    );

    const generatedId = preset.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const newCat: CategoryBudget = {
      id: generatedId,
      name: preset.name,
      allotted: suggested,
      color: preset.color,
      iconName: preset.iconName,
      is_essential: preset.name.includes('Food') || preset.name.includes('Transit'),
    };

    setCategories((prev) => [...prev, newCat]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1F2937]">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
            <WalletCards className="w-6 h-6 text-cyan-400" />
            Budget Planner & Allocation Config
          </h1>
          <p className="text-xs sm:text-sm text-gray-400">
            Role 1: Define starting capital, custom categories, and dedicated spending limits
          </p>
        </div>
        <button
          onClick={onResetPreset}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] border border-[#1F2937] hover:border-gray-600 text-xs text-gray-300 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
          Reset Defaults
        </button>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Allocation Status & Unallocated Buffer Notice Banner */}
      <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-5 shadow-lg space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#0B1120] border border-[#1F2937]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Total Starting Budget
            </div>
            <div className="text-2xl font-black text-white mt-1">
              ₹{totalBudget.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5">Monthly allocation ceiling</div>
          </div>

          <div className="p-4 rounded-xl bg-[#0B1120] border border-[#1F2937]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Allocated to Categories
            </div>
            <div className="text-2xl font-black text-cyan-400 mt-1">
              ₹{sumOfCategories.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5">{allocationPercent}% of total capital</div>
          </div>

          <div className="p-4 rounded-xl bg-[#0B1120] border border-[#1F2937]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Unallocated Buffer
            </div>
            <div
              className={`text-2xl font-black mt-1 ${
                isOverAllocated
                  ? 'text-red-400'
                  : unallocatedBuffer > 0
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            >
              ₹{isOverAllocated ? `-${(sumOfCategories - totalBudget).toLocaleString('en-IN')}` : unallocatedBuffer.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5">
              {isOverAllocated ? 'Exceeds budget cap' : unallocatedBuffer > 0 ? 'Available for assignment' : '100% assigned'}
            </div>
          </div>
        </div>

        {/* Visual Allocation Progress Bar */}
        <div className="space-y-1.5 pt-2">
          <div className="flex justify-between text-xs text-gray-400">
            <span>Allocation Breakdown ({allocationPercent}% assigned)</span>
            <span>₹{unallocatedBuffer.toLocaleString('en-IN')} unassigned</span>
          </div>
          <div className="w-full h-3 bg-[#0B1120] rounded-full overflow-hidden flex border border-[#1F2937]">
            <div
              className={`h-full transition-all duration-300 ${isOverAllocated ? 'bg-red-500' : 'bg-gradient-to-r from-blue-600 to-cyan-500'}`}
              style={{ width: `${Math.min(100, allocationPercent)}%` }}
            />
            {!isOverAllocated && unallocatedBuffer > 0 && (
              <div
                className="bg-amber-500/80 h-full transition-all duration-300"
                style={{ width: `${100 - allocationPercent}%` }}
              />
            )}
          </div>
        </div>

        {/* Unallocated Funds Warning or 100% Confirmation */}
        {unallocatedBuffer > 0 && !isOverAllocated && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-start gap-2.5">
            <span className="text-base leading-none">⚠️</span>
            <div>
              <span className="font-bold">Notice: Unallocated Funds Remain</span>
              <p className="text-[11px] text-amber-300/80 mt-0.5">
                You have ₹{unallocatedBuffer.toLocaleString('en-IN')} unassigned. Assign this buffer to custom categories below (such as Food, Booking, Travel, Utilities).
              </p>
            </div>
          </div>
        )}

        {sumOfCategories === totalBudget && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-start gap-2.5">
            <span className="text-base leading-none">✓</span>
            <div>
              <span className="font-bold">Budget Fully Allocated</span>
              <p className="text-[11px] text-emerald-300/80 mt-0.5">
                100% of your starting capital (₹{totalBudget.toLocaleString('en-IN')}) is distributed across spending categories.
              </p>
            </div>
          </div>
        )}

        {isOverAllocated && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <div>
              <span className="font-bold">Over-Allocation Warning</span>
              <p className="text-[11px] text-red-300/80 mt-0.5">
                Category caps exceed total budget by ₹{(sumOfCategories - totalBudget).toLocaleString('en-IN')}. Reduce individual limits before saving.
              </p>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Monthly Cycle Parameters */}
        <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-5 shadow-lg space-y-4">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            1. Monthly Cycle & Core Parameters
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Total Monthly Budget (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-gray-400 text-sm">₹</span>
                <input
                  type="number"
                  min="500"
                  step="100"
                  value={totalBudget}
                  onChange={(e) => setTotalBudget(Number(e.target.value))}
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#0B1120] border border-[#1F2937] text-sm font-bold text-white focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Cycle Start Date
              </label>
              <input
                type="text"
                value={cycleStart}
                onChange={(e) => setCycleStart(e.target.value)}
                placeholder="e.g. 01 May 2023"
                className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-[#1F2937] text-sm text-white focus:outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Cycle End Date
              </label>
              <input
                type="text"
                value={cycleEnd}
                onChange={(e) => setCycleEnd(e.target.value)}
                placeholder="e.g. 30 May 2023"
                className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-[#1F2937] text-sm text-white focus:outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-gray-300">
                  Alert Trigger Threshold
                </label>
                <span className="text-xs font-bold text-amber-400">
                  {warningThreshold}%
                </span>
              </div>
              <input
                type="range"
                min="50"
                max="95"
                step="5"
                value={warningThreshold}
                onChange={(e) => setWarningThreshold(Number(e.target.value))}
                className="w-full accent-amber-500 h-2 bg-[#0B1120] rounded-lg cursor-pointer mt-2"
              />
              <span className="text-[10px] text-gray-500 block mt-1">
                Triggers warning badge when spend reaches {warningThreshold}%
              </span>
            </div>
          </div>
        </div>

        {/* Custom Category Manager */}
        <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-5 shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1F2937]">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-cyan-400" />
                2. Custom Category Manager & Spending Caps
              </h2>
              <p className="text-xs text-gray-400">
                Create, edit, organize, and assign spending caps across categories.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsAddingNew(!isAddingNew)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 border border-blue-500/30 hover:bg-blue-600/30 text-xs font-bold text-cyan-400 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAddingNew ? 'Close Form' : 'New Custom Category'}</span>
            </button>
          </div>

          {/* Quick-Add Suggestions */}
          <div className="space-y-1.5">
            <span className="text-xs text-gray-400 font-medium">Quick-Add Standard Categories:</span>
            <div className="flex flex-wrap gap-2">
              {PRESET_CATEGORIES.map((preset) => {
                const alreadyExists = categories.some((c) => c.name.toLowerCase() === preset.name.toLowerCase());
                return (
                  <button
                    key={preset.name}
                    type="button"
                    disabled={alreadyExists || (unallocatedBuffer <= 0 && !alreadyExists)}
                    onClick={() => handleQuickAddPreset(preset)}
                    className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition ${
                      alreadyExists
                        ? 'bg-[#0B1120]/40 text-gray-500 border-gray-800 cursor-not-allowed'
                        : unallocatedBuffer <= 0
                        ? 'bg-[#0B1120]/40 text-gray-500 border-gray-800 cursor-not-allowed'
                        : 'bg-[#0B1120] text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/10'
                    }`}
                  >
                    {alreadyExists ? `✓ ${preset.name}` : `+ ${preset.name}`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Add Category Drawer/Form */}
          {isAddingNew && (
            <div className="p-4 rounded-xl bg-[#0B1120] border border-cyan-500/30 space-y-3">
              <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                Create New Custom Category
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-xs text-gray-400 mb-1">Category Name</label>
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g. Booking, Utilities, Health..."
                    className="w-full px-3 py-1.5 rounded-lg bg-[#111827] border border-[#1F2937] text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs text-gray-400 mb-1">Allocated Cap (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={newCatAmount}
                    onChange={(e) => setNewCatAmount(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-[#111827] border border-[#1F2937] text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-gray-400 mb-1">Icon</label>
                  <select
                    value={newCatIcon}
                    onChange={(e) => setNewCatIcon(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#111827] border border-[#1F2937] text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    {AVAILABLE_ICONS.map((i) => (
                      <option key={i.name} value={i.name}>
                        {i.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={handleAddCustomCategory}
                    className="w-full py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition shadow"
                  >
                    + Add Field
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Category Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {categories.map((cat) => {
              const isEditing = editingCatId === cat.id;
              const ratioPercent = totalBudget > 0 ? Math.round(((cat.allotted || 0) / totalBudget) * 100) : 0;

              return (
                <div
                  key={cat.id}
                  className="p-4 rounded-xl bg-[#0B1120] border border-[#1F2937] hover:border-gray-700 transition flex flex-col justify-between"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] text-gray-400 mb-1">Name</label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-2.5 py-1 rounded bg-[#111827] border border-[#1F2937] text-xs text-white focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-gray-400 mb-1">Cap (₹)</label>
                        <input
                          type="number"
                          value={editAmount}
                          onChange={(e) => setEditAmount(Number(e.target.value))}
                          className="w-full px-2.5 py-1 rounded bg-[#111827] border border-[#1F2937] text-xs text-white focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(cat.id)}
                          className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCatId(null)}
                          className="px-2.5 py-1 rounded bg-gray-700 hover:bg-gray-600 text-gray-300 text-xs flex items-center gap-1"
                        >
                          <X className="w-3 h-3" /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-white truncate max-w-[150px]">
                            {cat.name}
                          </span>
                          <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                            {ratioPercent}%
                          </span>
                        </div>

                        <div className="relative mb-2">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-gray-400 text-xs">
                            ₹
                          </span>
                          <input
                            type="number"
                            step="50"
                            min="0"
                            value={cat.allotted || 0}
                            onChange={(e) => handleCategoryAmountChange(cat.id, Number(e.target.value))}
                            className="w-full pl-7 pr-3 py-1.5 rounded-lg bg-[#111827] border border-[#1F2937] text-sm font-semibold text-white focus:outline-none focus:border-cyan-500"
                          />
                        </div>

                        <div className="w-full bg-[#111827] h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-cyan-500 h-full rounded-full"
                            style={{ width: `${Math.min(100, ratioPercent)}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-3 pt-2 border-t border-[#1F2937] text-[11px]">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(cat)}
                          className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                        >
                          <Edit2 className="w-3 h-3" /> Rename
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="text-red-400 hover:text-red-300 flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" /> Remove
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          {savedSuccess && (
            <span className="text-xs text-emerald-400 font-semibold animate-fadeIn">
              ✓ Budget Plan updated and synchronized across all Dashboard tabs!
            </span>
          )}
          <button
            type="submit"
            disabled={isOverAllocated}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs shadow-lg transition-all ${
              isOverAllocated
                ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white shadow-cyan-500/20 cursor-pointer'
            }`}
          >
            <Save className="w-4 h-4" />
            Save Budget Plan
          </button>
        </div>
      </form>
    </div>
  );
};
