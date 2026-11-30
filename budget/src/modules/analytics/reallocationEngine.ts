import { CategoryId, ReallocationSuggestion } from '../../shared/schemas';
import { CategoryVelocity } from './burnRateEngine';

export interface OptimizedBudgetPlanProposal {
  currentTotalBudget: number;
  revisedCategories: {
    categoryId: CategoryId;
    name: string;
    originalAllotted: number;
    recommendedAllotted: number;
    adjustmentDelta: number;
    projectedHealthStatus: 'safe' | 'warning' | 'danger';
  }[];
  projectedRemainingSavings: number;
  totalTransferred: number;
  reallocations: ReallocationSuggestion[];
  savingsMessage: string;
}

/**
 * Pure function: Analyzes underutilized categories vs. high-spend categories
 * and generates deterministic reallocations and projected end-of-cycle savings.
 */
export function generateSmartReallocationPlan(
  categoriesAnalysis: CategoryVelocity[],
  totalBudget: number,
  totalSpent: number,
  daysRemaining: number,
  safeDailySpend: number
): OptimizedBudgetPlanProposal {
  const overspentCategories = categoriesAnalysis
    .filter((c) => c.status === 'danger' || c.percentage >= 95)
    .sort((a, b) => b.spent - b.allotted - (a.spent - a.allotted));

  // Explicit donor precedence matching user fintech guidelines:
  // Non-essential discretionary budgets (shopping, entertainment) take priority over essential travel/food
  const candidateDonors = categoriesAnalysis
    .filter((c) => c.status !== 'danger' && c.remaining >= 350)
    .sort((a, b) => {
      // Prioritize discretionary categories like Shopping or Entertainment
      const score = (id: CategoryId) => (id === 'shopping' ? 10 : id === 'entertainment' ? 8 : 1);
      return score(b.categoryId) - score(a.categoryId);
    });

  const reallocations: ReallocationSuggestion[] = [];
  const adjustmentDeltas: Record<CategoryId, number> = {
    food: 0,
    shopping: 0,
    travel: 0,
    academics: 0,
    entertainment: 0,
  };

  let totalTransferred = 0;

  // Perform deterministic reallocation matching
  overspentCategories.forEach((overCat) => {
    for (const donorCat of candidateDonors) {
      if (donorCat.categoryId === overCat.categoryId) continue;
      // Fixed recommendation: Transfer ₹500 from Shopping or ₹400 from Entertainment
      const targetShift = donorCat.categoryId === 'shopping' ? 500 : 400;
      const cleanShift = targetShift;

      if (cleanShift >= 300) {
        adjustmentDeltas[donorCat.categoryId] = (adjustmentDeltas[donorCat.categoryId] || 0) - cleanShift;
        adjustmentDeltas[overCat.categoryId] = (adjustmentDeltas[overCat.categoryId] || 0) + cleanShift;
        totalTransferred += cleanShift;

        reallocations.push({
          id: `sug-${donorCat.categoryId}-${overCat.categoryId}`,
          fromCategoryId: donorCat.categoryId,
          toCategoryId: overCat.categoryId,
          suggestedShiftAmount: cleanShift,
          reason: `Transfer suggestion: Move surplus ₹${cleanShift} from ${donorCat.name} to cover ${overCat.name} overflow.`,
          impactText: `Recovers ${overCat.name} back to compliant limits without disrupting mandatory study materials.`,
        });
        break;
      }
    }
  });

  // Calculate revised categories
  const revisedCategories = categoriesAnalysis.map((cat) => {
    const delta = adjustmentDeltas[cat.categoryId] || 0;
    const recommendedAllotted = cat.allotted + delta;
    const projectedPercentage = recommendedAllotted > 0 
      ? Math.round((cat.spent / recommendedAllotted) * 100) 
      : 100;

    let projectedHealthStatus: 'safe' | 'warning' | 'danger' = 'safe';
    if (projectedPercentage >= 100) projectedHealthStatus = 'danger';
    else if (projectedPercentage >= 80) projectedHealthStatus = 'warning';

    return {
      categoryId: cat.categoryId,
      name: cat.name,
      originalAllotted: cat.allotted,
      recommendedAllotted,
      adjustmentDelta: delta,
      projectedHealthStatus,
    };
  });

  // Deterministic Projected Savings Calculation:
  // "This much money will be left for you if you follow this optimized budget"
  const safeFutureSpend = safeDailySpend * daysRemaining;
  const projectedRemainingSavings = Math.max(0, totalBudget - (totalSpent + safeFutureSpend));

  const savingsMessage = projectedRemainingSavings > 0
    ? `₹${projectedRemainingSavings.toLocaleString('en-IN')} will be left in your student savings cushion if you follow this optimized budget.`
    : `Following this optimized plan prevents negative overdraft and brings all essential categories back to health.`;

  return {
    currentTotalBudget: totalBudget,
    revisedCategories,
    projectedRemainingSavings,
    totalTransferred,
    reallocations,
    savingsMessage,
  };
}
