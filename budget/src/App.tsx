import React, { useState } from 'react';
import { useBudgetGuardState } from './shared/context/useBudgetGuard';
import { Navbar, NavTab } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { KPICards } from './components/KPICards';
import { CategoryHealthGrid } from './components/CategoryHealthGrid';
import { SmartAdvisorPanel } from './components/SmartAdvisorPanel';
import { AnalyticsCharts } from './components/AnalyticsCharts';
import { TransactionLedger } from './components/TransactionLedger';
import { UPIGatewayTab } from './components/UPIGatewayTab';
import { BudgetPlannerTab } from './components/BudgetPlannerTab';
import { AnalyticsTab } from './components/AnalyticsTab';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  const {
    budgetPlan,
    transactions,
    notifications,
    report,
    addTransaction,
    applyReallocation,
    updateBudgetPlan,
    resetToPreset,
    markAllNotificationsRead,
    batchAddTransactions,
    updateTransactionCategory,
  } = useBudgetGuardState();

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1120] text-gray-100">
      {/* 1. Navigation Shell Top Bar */}
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onReset={resetToPreset}
        onLoadPreset={resetToPreset}
        notifications={notifications}
        onMarkRead={markAllNotificationsRead}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* 1. Left Icon & Quick Nav Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          safeDailySpend={report.safeDailySpend}
        />

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {/* TAB 1: Main View: Budget Analysis Dashboard */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 max-w-7xl mx-auto">
              {/* Dashboard Subheader */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-[#1F2937]/50">
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    Budget Analysis Dashboard
                  </h1>
                  <p className="text-xs text-gray-400">
                    Monthly Cycle: <span className="text-gray-200">{budgetPlan.cycleStart}</span> –{' '}
                    <span className="text-gray-200">{budgetPlan.cycleEnd}</span> (Day {report.currentDay} of {report.totalDays})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    ● Real-time Health Audit
                  </span>
                </div>
              </div>

              {/* 2A. Top KPI Summary Row (4 Cards) */}
              <KPICards report={report} />

              {/* 2B. Category Health Breakdown (Left-Center) & 2C. Smart Budget Advisor (Center) */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <div className="xl:col-span-7">
                  <CategoryHealthGrid
                    categories={report.categoryBreakdown}
                    transactions={transactions}
                  />
                </div>
                <div className="xl:col-span-5">
                  <SmartAdvisorPanel
                    report={report}
                    onApplyReallocation={applyReallocation}
                  />
                </div>
              </div>

              {/* 3. Enhanced Analytics & Trends Section (Two-Column Interactive Grid) */}
              <AnalyticsCharts report={report} />

              {/* 4. Enhanced Recent UPI Transactions Ledger (Full-Width Bottom Panel) */}
              <TransactionLedger transactions={transactions} />
            </div>
          )}

          {/* TAB 2: Budget Planner */}
          {activeTab === 'planner' && (
            <div className="max-w-6xl mx-auto">
              <BudgetPlannerTab
                budgetPlan={budgetPlan}
                onUpdatePlan={updateBudgetPlan}
                onResetPreset={resetToPreset}
              />
            </div>
          )}

          {/* TAB 3: UPI Gateway */}
          {activeTab === 'gateway' && (
            <div className="max-w-5xl mx-auto">
              <UPIGatewayTab
                budgetPlan={budgetPlan}
                transactions={transactions}
                onAddTransaction={addTransaction}
                onBatchAddTransactions={batchAddTransactions}
                onUpdateTransactionCategory={updateTransactionCategory}
              />
            </div>
          )}

          {/* TAB 4: Analytics */}
          {activeTab === 'analytics' && (
            <div className="max-w-7xl mx-auto">
              <AnalyticsTab
                report={report}
                budgetPlan={budgetPlan}
                onNavigateToPlanner={() => setActiveTab('planner')}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
