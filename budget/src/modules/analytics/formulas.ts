/**
 * ROLE 3: BUDGET MANAGEMENT & ANALYSIS
 * CORE MATHEMATICAL FORMULAS SPECIFICATION
 *
 * 1. Health Status Mapping:
 *    - Safe: Percentage < warningThreshold (default 80%)
 *    - Warning: warningThreshold <= Percentage < 100%
 *    - Danger: Percentage >= 100%
 *
 * 2. Balance & Safe Burn Calculations:
 *    - Total Spent = Sum(amount of all non-pending transactions)
 *    - Remaining Balance = max(0, Total Budget - Total Spent)
 *    - Days Remaining = max(1, Total Days - Current Day)
 *    - Safe Daily Spend = floor(Remaining Balance / Days Remaining)
 *    - Actual Daily Burn Rate = Total Spent / max(1, Current Day)
 *    - Projected Month-End Spend = Actual Daily Burn Rate * Total Days
 *
 * 3. Overspend Exceed Date Prediction:
 *    - If Projected Month-End Spend > Total Budget:
 *      Projected Exceed Day = ceil(Total Budget / Actual Daily Burn Rate)
 *    - Else: null
 *
 * 4. Pacing Velocity Delta:
 *    - Expected Spend Today = (Total Budget / Total Days) * Current Day
 *    - Spend Delta = Total Spent - Expected Spend Today
 *    - Velocity Factor = Total Spent / max(1, Expected Spend Today)
 *
 * 5. Smart Reallocation Optimization:
 *    - Deficit(category) = max(0, Spent - Allotted)
 *    - Surplus(category) = max(0, Allotted - (Daily Burn Rate * Total Days))
 *    - Shift Amount = min(Available Surplus, Deficit)
 *    - Projected Remaining Savings = max(0, Total Budget - (Total Spent + (Safe Daily Spend * Days Remaining)))
 */

export interface FormulaMetrics {
  totalBudget: number;
  totalSpent: number;
  remainingBalance: number;
  daysRemaining: number;
  currentDay: number;
  totalDays: number;
  safeDailySpend: number;
  dailyBurnRateActual: number;
  projectedEndSpend: number;
  projectedExceedDay: number | null;
  expectedSpendToday: number;
  spendDelta: number;
  velocityFactor: number;
  projectedRemainingSavings: number;
}

export function calculateRemainingBalance(totalBudget: number, totalSpent: number): number {
  return Math.max(0, totalBudget - totalSpent);
}

export function calculateDaysRemaining(totalDays: number, currentDay: number): number {
  return Math.max(1, totalDays - currentDay);
}

export function calculateSafeDailySpend(remainingBalance: number, daysRemaining: number): number {
  if (daysRemaining <= 0) return 0;
  return Math.floor(remainingBalance / daysRemaining);
}

export function calculateDailyBurnRate(totalSpent: number, currentDay: number): number {
  if (currentDay <= 0) return 0;
  return Math.round((totalSpent / currentDay) * 100) / 100;
}

export function calculateProjectedMonthEndSpend(burnRate: number, totalDays: number): number {
  return Math.round(burnRate * totalDays);
}

export function calculateProjectedExceedDay(
  totalBudget: number,
  dailyBurnRate: number,
  totalDays: number
): number | null {
  if (dailyBurnRate <= 0) return null;
  const projected = dailyBurnRate * totalDays;
  if (projected <= totalBudget) return null;
  return Math.min(totalDays, Math.ceil(totalBudget / dailyBurnRate));
}

export function calculateVelocityMetrics(
  totalBudget: number,
  totalSpent: number,
  currentDay: number,
  totalDays: number
) {
  const expectedSpendToday = Math.round((totalBudget / totalDays) * currentDay);
  const spendDelta = totalSpent - expectedSpendToday;
  const velocityFactor = expectedSpendToday > 0 
    ? Math.round((totalSpent / expectedSpendToday) * 100) / 100 
    : 1;

  return {
    expectedSpendToday,
    spendDelta,
    velocityFactor,
  };
}
