import { CategoryBudget, Transaction, HealthStatus, CategoryId } from '../../shared/schemas';
import {
  calculateDailyBurnRate,
  calculateProjectedMonthEndSpend,
  calculateProjectedExceedDay,
} from './formulas';

export interface CategoryVelocity {
  categoryId: CategoryId;
  name: string;
  allotted: number;
  spent: number;
  remaining: number;
  percentage: number;
  status: HealthStatus;
  burnRateDaily: number;
  projectedMonthEndSpend: number;
  daysUntilDepleted: number | null;
  overspendRiskScore: number; // 0 to 100
  trendDirection: 'accelerating' | 'stable' | 'decelerating';
}

export function evaluateCategoryHealth(percentage: number, threshold = 80): HealthStatus {
  if (percentage >= 100) return 'danger';
  if (percentage >= threshold) return 'warning';
  return 'safe';
}

/**
 * Pure function: Detects burn-rate acceleration and computes depletion timeline per category
 */
export function computeCategoryBurnForecasts(
  categories: CategoryBudget[],
  transactions: Transaction[],
  currentDay: number,
  totalDays: number,
  threshold = 80
): CategoryVelocity[] {
  // Aggregate category spends
  const spentMap: Record<string, number> = {};
  const recentSpendsMap: Record<string, number> = {}; // spends in last 5 days
  const recentWindowStart = Math.max(1, currentDay - 5);

  transactions.forEach((tx) => {
    if (tx.status !== 'Pending') {
      spentMap[tx.categoryId] = (spentMap[tx.categoryId] || 0) + tx.amount;
      const dNum = tx.dayNumber ?? currentDay;
      if (dNum >= recentWindowStart) {
        recentSpendsMap[tx.categoryId] = (recentSpendsMap[tx.categoryId] || 0) + tx.amount;
      }
    }
  });

  return categories.map((cat) => {
    const spent = spentMap[cat.id] || 0;
    const remaining = Math.max(0, cat.allotted - spent);
    const percentage = cat.allotted > 0 ? Math.round((spent / cat.allotted) * 100) : 0;
    const status = evaluateCategoryHealth(percentage, threshold);

    const burnRateDaily = calculateDailyBurnRate(spent, currentDay);
    const projectedMonthEndSpend = calculateProjectedMonthEndSpend(burnRateDaily, totalDays);

    let daysUntilDepleted: number | null = null;
    if (remaining > 0 && burnRateDaily > 0) {
      daysUntilDepleted = Math.ceil(remaining / burnRateDaily);
    } else if (remaining === 0) {
      daysUntilDepleted = 0;
    }

    // Recent 5-day velocity vs lifetime velocity
    const recentBurnRate = calculateDailyBurnRate(
      recentSpendsMap[cat.id] || 0,
      Math.min(5, currentDay)
    );
    let trendDirection: 'accelerating' | 'stable' | 'decelerating' = 'stable';
    if (recentBurnRate > burnRateDaily * 1.15) {
      trendDirection = 'accelerating';
    } else if (recentBurnRate < burnRateDaily * 0.85) {
      trendDirection = 'decelerating';
    }

    // Risk Score: 0 (safe) to 100 (critical overspend)
    let overspendRiskScore = Math.min(100, Math.round((projectedMonthEndSpend / cat.allotted) * 50));
    if (status === 'danger') overspendRiskScore = 100;

    return {
      categoryId: cat.id,
      name: cat.name,
      allotted: cat.allotted,
      spent,
      remaining,
      percentage,
      status,
      burnRateDaily,
      projectedMonthEndSpend,
      daysUntilDepleted,
      overspendRiskScore,
      trendDirection,
    };
  });
}
