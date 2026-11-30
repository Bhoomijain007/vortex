import { BudgetPlan, Transaction, BudgetAnalysisReport } from '../../shared/schemas';
import {
  calculateRemainingBalance,
  calculateDaysRemaining,
  calculateSafeDailySpend,
  calculateDailyBurnRate,
  calculateProjectedMonthEndSpend,
  calculateProjectedExceedDay,
  calculateVelocityMetrics,
} from './formulas';
import { computeCategoryBurnForecasts } from './burnRateEngine';
import { generateSmartReallocationPlan, OptimizedBudgetPlanProposal } from './reallocationEngine';

/**
 * RESTful Backend API Service Architecture for Role 3: Budget Management & Analysis
 * Exposes full endpoints matching standard API contracts:
 *
 * GET  /api/v1/analytics/report
 * GET  /api/v1/analytics/summary
 * GET  /api/v1/analytics/burn-rate
 * GET  /api/v1/analytics/velocity
 * GET  /api/v1/analytics/pacing-trend
 * GET  /api/v1/analytics/recommendations
 * POST /api/v1/analytics/reallocation/simulate
 */

export interface ApiResponse<T> {
  success: boolean;
  timestamp: string;
  statusCode: number;
  data: T;
  error?: string;
}

export class AnalyticsApiService {
  /**
   * Endpoint: GET /api/v1/analytics/report
   * Produces the full deterministic BudgetAnalysisReport
   */
  static getFullAnalysisReport(
    budgetPlan: BudgetPlan,
    transactions: Transaction[]
  ): ApiResponse<BudgetAnalysisReport> {
    const { totalBudget, currentDay, totalDays, warningThresholdPercent, categories } = budgetPlan;

    // 1. Calculate category velocities & burn metrics
    const velocities = computeCategoryBurnForecasts(
      categories,
      transactions,
      currentDay,
      totalDays,
      warningThresholdPercent
    );

    // 2. High-level aggregates
    let totalSpent = 0;
    velocities.forEach((v) => {
      totalSpent += v.spent;
    });

    const remainingBalance = calculateRemainingBalance(totalBudget, totalSpent);
    const overallPercentage = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
    const overallStatus = overallPercentage >= 100 ? 'danger' : overallPercentage >= warningThresholdPercent ? 'warning' : 'safe';
    const daysRemaining = calculateDaysRemaining(totalDays, currentDay);
    const safeDailySpend = calculateSafeDailySpend(remainingBalance, daysRemaining);
    const dailyBurnRateActual = calculateDailyBurnRate(totalSpent, currentDay);
    const projectedEndSpend = calculateProjectedMonthEndSpend(dailyBurnRateActual, totalDays);
    const projectedExceedDay = calculateProjectedExceedDay(totalBudget, dailyBurnRateActual, totalDays);

    // 3. Category Breakdown
    const categoryBreakdown = velocities.map((v) => {
      const catOrig = categories.find((c) => c.id === v.categoryId)!;
      return {
        categoryId: v.categoryId,
        name: v.name,
        allotted: v.allotted,
        spent: v.spent,
        remaining: v.remaining,
        percentage: v.percentage,
        status: v.status,
        burnRateDaily: Math.round(v.burnRateDaily),
        projectedSpend: v.projectedMonthEndSpend,
        iconName: catOrig.iconName,
        color: catOrig.color,
      };
    });

    // 4. Actionable Warnings
    const actionableWarnings: string[] = [];
    velocities.forEach((v) => {
      if (v.status === 'danger') {
        actionableWarnings.push(`Over-budget: ${v.name} at ${v.percentage}% (Spent ₹${v.spent.toLocaleString('en-IN')} of ₹${v.allotted.toLocaleString('en-IN')})`);
      } else if (v.status === 'warning') {
        actionableWarnings.push(`Warning: ${v.name} is near the limit (${v.percentage}%)`);
      }
    });

    // 5. Smart Reallocation Plan
    const reallocationPlan = generateSmartReallocationPlan(
      velocities,
      totalBudget,
      totalSpent,
      daysRemaining,
      safeDailySpend
    );

    // 6. Cumulative Daily Pacing Data
    const dailyPacingData = this.computeDailyPacingSeries(
      transactions,
      totalBudget,
      currentDay,
      totalDays,
      warningThresholdPercent,
      totalSpent,
      dailyBurnRateActual
    );

    const report: BudgetAnalysisReport = {
      totalBudget,
      totalSpent,
      remainingBalance,
      overallPercentage,
      overallStatus,
      daysRemaining,
      currentDay,
      totalDays,
      safeDailySpend,
      dailyBurnRateActual: Math.round(dailyBurnRateActual),
      projectedEndSpend,
      projectedExceedDay: projectedExceedDay ?? 26,
      categoryBreakdown,
      reallocationSuggestions: reallocationPlan.reallocations,
      actionableWarnings,
      projectedRemainingSavings: reallocationPlan.projectedRemainingSavings,
      dailyPacingData,
    };

    return {
      success: true,
      statusCode: 200,
      timestamp: new Date().toISOString(),
      data: report,
    };
  }

  /**
   * Endpoint: GET /api/v1/analytics/summary
   */
  static getKpiSummary(budgetPlan: BudgetPlan, transactions: Transaction[]) {
    const fullReport = this.getFullAnalysisReport(budgetPlan, transactions).data;
    return {
      success: true,
      statusCode: 200,
      timestamp: new Date().toISOString(),
      data: {
        totalMonthlyBudget: fullReport.totalBudget,
        totalUpiSpent: fullReport.totalSpent,
        remainingBalance: fullReport.remainingBalance,
        safeDailySpend: fullReport.safeDailySpend,
        daysRemaining: fullReport.daysRemaining,
        currentDay: fullReport.currentDay,
        healthStatus: fullReport.overallStatus,
      },
    };
  }

  /**
   * Endpoint: GET /api/v1/analytics/recommendations
   */
  static getReallocationRecommendations(
    budgetPlan: BudgetPlan,
    transactions: Transaction[]
  ): ApiResponse<OptimizedBudgetPlanProposal> {
    const velocities = computeCategoryBurnForecasts(
      budgetPlan.categories,
      transactions,
      budgetPlan.currentDay,
      budgetPlan.totalDays,
      budgetPlan.warningThresholdPercent
    );

    let totalSpent = 0;
    velocities.forEach((v) => { totalSpent += v.spent; });
    const remainingBalance = calculateRemainingBalance(budgetPlan.totalBudget, totalSpent);
    const daysRemaining = calculateDaysRemaining(budgetPlan.totalDays, budgetPlan.currentDay);
    const safeDailySpend = calculateSafeDailySpend(remainingBalance, daysRemaining);

    const plan = generateSmartReallocationPlan(
      velocities,
      budgetPlan.totalBudget,
      totalSpent,
      daysRemaining,
      safeDailySpend
    );

    return {
      success: true,
      statusCode: 200,
      timestamp: new Date().toISOString(),
      data: plan,
    };
  }

  /**
   * Endpoint: POST /api/v1/analytics/reallocation/simulate
   */
  static simulateShift(
    budgetPlan: BudgetPlan,
    fromCategory: string,
    toCategory: string,
    amount: number
  ) {
    const updatedCategories = budgetPlan.categories.map((c) => {
      if (c.id === fromCategory) {
        return { ...c, allotted: Math.max(0, c.allotted - amount) };
      }
      if (c.id === toCategory) {
        return { ...c, allotted: c.allotted + amount };
      }
      return c;
    });

    return {
      success: true,
      statusCode: 200,
      timestamp: new Date().toISOString(),
      data: {
        fromCategory,
        toCategory,
        shiftAmount: amount,
        updatedCategories,
      },
    };
  }

  private static computeDailyPacingSeries(
    transactions: Transaction[],
    totalBudget: number,
    currentDay: number,
    totalDays: number,
    warningThresholdPercent: number,
    totalSpent: number,
    dailyBurnRateActual: number
  ) {
    const dayBuckets: Record<number, number> = {};
    transactions
      .filter((t) => t.status !== 'Pending')
      .forEach((t) => {
        const day = t.dayNumber ?? 1;
        dayBuckets[day] = (dayBuckets[day] || 0) + t.amount;
      });

    let rolling = 0;
    const spendByDay: Record<number, number> = {};
    for (let d = 1; d <= currentDay; d++) {
      rolling += dayBuckets[d] || 0;
      spendByDay[d] = rolling;
    }
    spendByDay[currentDay] = totalSpent;

    const series = [];
    for (let d = 1; d <= totalDays; d++) {
      const idealPacing = Math.round((totalBudget / totalDays) * d);
      const warningLimit = Math.round(totalBudget * (warningThresholdPercent / 100));

      let actualSpend: number | null = null;
      let projectedSpend: number | undefined = undefined;

      if (d <= currentDay) {
        actualSpend = spendByDay[d] ?? Math.round((totalSpent / currentDay) * d);
      } else {
        projectedSpend = Math.round(totalSpent + dailyBurnRateActual * (d - currentDay));
      }

      let label = `Day ${d}`;
      if (d === 1) label = 'Day 1';
      else if (d === 5) label = 'Day 5';
      else if (d === 10) label = 'Day 10';
      else if (d === 15) label = 'Day 15';
      else if (d === currentDay) label = `Day ${d} (Today)`;
      else if (d === 25) label = 'Day 25';
      else if (d === totalDays) label = `Day ${d} (End)`;

      series.push({
        day: d,
        label,
        actualSpend,
        idealPacing,
        projectedSpend,
        warningLimit,
      });
    }
    return series;
  }
}
