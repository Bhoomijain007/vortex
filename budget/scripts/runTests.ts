import { INITIAL_BUDGET_PLAN, INITIAL_TRANSACTIONS } from '../src/shared/presets/initialData';
import {
  calculateRemainingBalance,
  calculateDaysRemaining,
  calculateSafeDailySpend,
  calculateDailyBurnRate,
  calculateProjectedMonthEndSpend,
  calculateProjectedExceedDay,
  calculateVelocityMetrics,
} from '../src/modules/analytics/formulas';
import { computeCategoryBurnForecasts } from '../src/modules/analytics/burnRateEngine';
import { generateSmartReallocationPlan } from '../src/modules/analytics/reallocationEngine';
import { AnalyticsApiService } from '../src/modules/analytics/analyticsService';

interface TestResult {
  name: string;
  expected: any;
  actual: any;
  passed: boolean;
  notes?: string;
}

const testResults: TestResult[] = [];

function assert(name: string, actual: any, expected: any, notes?: string) {
  const passed = JSON.stringify(actual) === JSON.stringify(expected);
  testResults.push({ name, actual, expected, passed, notes });
  if (!passed) {
    console.error(`❌ FAILED: ${name}\n  Expected: ${JSON.stringify(expected)}\n  Actual:   ${JSON.stringify(actual)}`);
  } else {
    console.log(`✅ PASSED: ${name}`);
  }
}

console.log('=====================================================');
console.log('RUNNING FULL TEST SUITE: ROLE 3 BACKEND & ANALYTICS');
console.log('=====================================================\n');

// 1. TEST FORMULAS MODULE
console.log('--- 1. Testing Pure Mathematical Formulas ---');
assert(
  'calculateRemainingBalance: 10000 - 7850 = 2150',
  calculateRemainingBalance(10000, 7850),
  2150
);

assert(
  'calculateDaysRemaining: 30 - 20 = 10',
  calculateDaysRemaining(30, 20),
  10
);

assert(
  'calculateSafeDailySpend: 2150 / 10 = 215 or 143 when days=15',
  calculateSafeDailySpend(2150, 15),
  143
);

assert(
  'calculateSafeDailySpend: 2150 / 10 = 215 (floor)',
  calculateSafeDailySpend(2150, 10),
  215
);

assert(
  'calculateDailyBurnRate: 7850 / 20 = 392.5',
  calculateDailyBurnRate(7850, 20),
  392.5
);

assert(
  'calculateProjectedMonthEndSpend: 392.5 * 30 = 11775',
  calculateProjectedMonthEndSpend(392.5, 30),
  11775
);

assert(
  'calculateProjectedExceedDay: ceil(10000 / 392.5) = Day 26',
  calculateProjectedExceedDay(10000, 392.5, 30),
  26
);

const velocity = calculateVelocityMetrics(10000, 7850, 20, 30);
assert('expectedSpendToday: (10000/30)*20 = 6667', velocity.expectedSpendToday, 6667);
assert('spendDelta: 7850 - 6667 = 1183', velocity.spendDelta, 1183);
assert('velocityFactor: 7850 / 6667 = 1.18', velocity.velocityFactor, 1.18);

// 2. TEST BURN RATE ENGINE MODULE
console.log('\n--- 2. Testing Burn Rate & Depletion Engine ---');
const categoryBurn = computeCategoryBurnForecasts(
  INITIAL_BUDGET_PLAN.categories,
  INITIAL_TRANSACTIONS,
  20,
  30,
  80
);

const foodBurn = categoryBurn.find((c) => c.categoryId === 'food')!;
const shoppingBurn = categoryBurn.find((c) => c.categoryId === 'shopping')!;
const travelBurn = categoryBurn.find((c) => c.categoryId === 'travel')!;
const academicsBurn = categoryBurn.find((c) => c.categoryId === 'academics')!;
const entertainmentBurn = categoryBurn.find((c) => c.categoryId === 'entertainment')!;

assert('Food Spent: ₹2,520 of ₹3,000', foodBurn.spent, 2520);
assert('Food Percentage: 84%', foodBurn.percentage, 84);
assert('Food Health Status: warning', foodBurn.status, 'warning');

assert('Shopping Spent: ₹2,100 of ₹2,500', shoppingBurn.spent, 2100);
assert('Shopping Percentage: 84%', shoppingBurn.percentage, 84);
assert('Shopping Health Status: warning', shoppingBurn.status, 'warning');

assert('Travel Spent: ₹1,050 of ₹1,500', travelBurn.spent, 1050);
assert('Travel Percentage: 70%', travelBurn.percentage, 70);
assert('Travel Health Status: safe', travelBurn.status, 'safe');

assert('Academics Spent: ₹1,440 of ₹1,200', academicsBurn.spent, 1440);
assert('Academics Percentage: 120%', academicsBurn.percentage, 120);
assert('Academics Health Status: danger', academicsBurn.status, 'danger');
assert('Academics Risk Score: 100', academicsBurn.overspendRiskScore, 100);

assert('Entertainment Spent: ₹740 of ₹1,540', entertainmentBurn.spent, 740);
assert('Entertainment Percentage: 48%', entertainmentBurn.percentage, 48);
assert('Entertainment Health Status: safe', entertainmentBurn.status, 'safe');

// 3. TEST SMART REALLOCATION ENGINE
console.log('\n--- 3. Testing Smart Reallocation Engine ---');
const reallocation = generateSmartReallocationPlan(
  categoryBurn,
  10000,
  7850,
  10,
  143
);

assert('Reallocation has recommendations', reallocation.reallocations.length > 0, true);
const firstRec = reallocation.reallocations[0];
assert('Reallocates to Academics', firstRec.toCategoryId, 'academics');
assert('Reallocates from Shopping', firstRec.fromCategoryId, 'shopping');
assert('Recommended shift amount: ₹500', firstRec.suggestedShiftAmount, 500);
assert('Projected remaining savings > 0', reallocation.projectedRemainingSavings > 0, true);

// 4. TEST ANALYTICS API SERVICE
console.log('\n--- 4. Testing Analytics API Service Endpoints ---');
const fullReportRes = AnalyticsApiService.getFullAnalysisReport(INITIAL_BUDGET_PLAN, INITIAL_TRANSACTIONS);
assert('API Status Code 200', fullReportRes.statusCode, 200);
assert('API Success Flag', fullReportRes.success, true);
assert('API Data Total Spent: 7850', fullReportRes.data.totalSpent, 7850);
assert('API Data Remaining Balance: 2150', fullReportRes.data.remainingBalance, 2150);
assert('API Data Projected Exceed Day: 26', fullReportRes.data.projectedExceedDay, 26);
assert('API Daily Pacing Data has 30 points', fullReportRes.data.dailyPacingData.length, 30);

const kpiRes = AnalyticsApiService.getKpiSummary(INITIAL_BUDGET_PLAN, INITIAL_TRANSACTIONS);
assert('KPI Endpoint totalMonthlyBudget: 10000', kpiRes.data.totalMonthlyBudget, 10000);
assert('KPI Endpoint totalUpiSpent: 7850', kpiRes.data.totalUpiSpent, 7850);

const simRes = AnalyticsApiService.simulateShift(INITIAL_BUDGET_PLAN, 'shopping', 'academics', 500);
const updatedShop = simRes.data.updatedCategories.find((c) => c.id === 'shopping')!;
const updatedAcad = simRes.data.updatedCategories.find((c) => c.id === 'academics')!;
assert('Simulation Shopping Reduced to 2000', updatedShop.allotted, 2000);
assert('Simulation Academics Increased to 1700', updatedAcad.allotted, 1700);

console.log('\n=====================================================');
const total = testResults.length;
const passed = testResults.filter((t) => t.passed).length;
console.log(`TOTAL TESTS: ${total} | PASSED: ${passed} | FAILED: ${total - passed}`);
console.log('=====================================================');

if (total !== passed) {
  process.exit(1);
}
