import { BudgetPlan, Transaction, BudgetAnalysisReport } from '../../shared/schemas';
import { AnalyticsApiService } from './analyticsService';

export * from './formulas';
export * from './burnRateEngine';
export * from './reallocationEngine';
export * from './analyticsService';

/**
 * Pure, deterministic calculation of Health Status based on percentage
 * - Green: < 80%
 * - Amber/Orange: 80% – 99%
 * - Red: >= 100%
 */
export function getHealthStatus(percentage: number, threshold = 80) {
  if (percentage >= 100) return 'danger' as const;
  if (percentage >= threshold) return 'warning' as const;
  return 'safe' as const;
}

/**
 * Primary Analytics Engine entry point - leverages the structured backend service layer
 */
export function computeBudgetAnalysis(
  budgetPlan: BudgetPlan,
  transactions: Transaction[]
): BudgetAnalysisReport {
  return AnalyticsApiService.getFullAnalysisReport(budgetPlan, transactions).data;
}
