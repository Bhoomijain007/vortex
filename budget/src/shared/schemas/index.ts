export type CategoryId = string;

export type HealthStatus = 'safe' | 'warning' | 'danger'; // safe: <80%, warning: 80-99%, danger: >=100%

export interface CategoryBudget {
  id: CategoryId;
  name: string;
  allotted: number;
  color: string;
  iconName: string;
  is_essential?: boolean;
}

export interface BudgetPlan {
  budget_id?: string;
  currency?: string;
  totalBudget: number;
  cycleStart: string; // e.g. "2023-05-01" or "01 May 2023"
  cycleEnd: string;   // e.g. "2023-05-30" or "30 May 2023"
  currentDay: number; // e.g. 20
  totalDays: number;  // e.g. 30
  warningThresholdPercent: number; // default 80
  categories: CategoryBudget[];
}

export type PaymentMode = string;

export type TransactionSource = 'in_app_payment' | 'upi_import' | 'external_report';

export interface Transaction {
  id: string;
  merchant: string;
  merchantUpi?: string;
  date: string;       // e.g. "28 May 2023, 12:40 PM" or ISO string
  dayNumber?: number;  // day within cycle: 1 to 30
  categoryId: CategoryId;
  amount: number;     // in INR
  status: 'Completed' | 'Pending' | 'Warning Alert';
  paymentMode: PaymentMode;
  note?: string;
  source?: TransactionSource;
  reference_id?: string;
  reason_id?: string;
  is_student_friendly?: boolean;
}

export interface CategoryAnalysis {
  categoryId: CategoryId;
  name: string;
  allotted: number;
  spent: number;
  remaining: number;
  percentage: number;
  status: HealthStatus;
  burnRateDaily: number;
  projectedSpend: number;
  iconName: string;
  color: string;
}

export interface ReallocationSuggestion {
  id: string;
  fromCategoryId: CategoryId;
  toCategoryId: CategoryId;
  suggestedShiftAmount: number;
  reason: string;
  impactText: string;
}

export interface BudgetAnalysisReport {
  totalBudget: number;
  totalSpent: number;
  remainingBalance: number;
  overallPercentage: number;
  overallStatus: HealthStatus;
  daysRemaining: number;
  currentDay: number;
  totalDays: number;
  safeDailySpend: number;
  dailyBurnRateActual: number;
  projectedEndSpend: number;
  projectedExceedDay: number | null; // e.g. 26
  categoryBreakdown: CategoryAnalysis[];
  reallocationSuggestions: ReallocationSuggestion[];
  actionableWarnings: string[];
  projectedRemainingSavings: number;
  dailyPacingData: {
    day: number;
    label: string;
    actualSpend: number | null;
    idealPacing: number;
    projectedSpend?: number;
    warningLimit: number;
  }[];
}
