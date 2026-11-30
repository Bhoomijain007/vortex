import React from 'react';
import {
  LayoutDashboard,
  WalletCards,
  QrCode,
  LineChart,
  ShieldAlert,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { NavTab } from './Navbar';

interface SidebarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  safeDailySpend: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  safeDailySpend,
}) => {
  const navItems = [
    {
      id: 'dashboard' as NavTab,
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-5 h-5" />,
      desc: 'Overview & Health',
    },
    {
      id: 'planner' as NavTab,
      label: 'Budget Planner',
      icon: <WalletCards className="w-5 h-5" />,
      desc: 'Monthly Allocation',
    },
    {
      id: 'gateway' as NavTab,
      label: 'UPI Gateway',
      icon: <QrCode className="w-5 h-5" />,
      desc: 'Payment Simulator',
    },
    {
      id: 'analytics' as NavTab,
      label: 'Analytics',
      icon: <LineChart className="w-5 h-5" />,
      desc: 'Trends & Forecasts',
    },
  ];

  return (
    <aside className="hidden lg:flex flex-col justify-between w-64 border-r border-[#1F2937] bg-[#0B1120] p-4 shrink-0">
      <div className="space-y-6">
        {/* Navigation list */}
        <div className="space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 px-3">
            Navigation
          </span>
          <nav className="space-y-1 pt-2">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all group ${
                    isActive
                      ? 'bg-blue-600/15 border border-blue-500/30 text-white font-semibold'
                      : 'text-gray-400 hover:text-gray-200 hover:bg-[#111827]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-1.5 rounded-lg transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-gray-400 group-hover:text-white group-hover:bg-[#1F2937]'
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div>
                      <p className="text-xs font-semibold leading-tight">{item.label}</p>
                      <p className="text-[10px] text-gray-400 leading-tight">{item.desc}</p>
                    </div>
                  </div>
                  {isActive && <ChevronRight className="w-4 h-4 text-cyan-400" />}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Safe Spend Widget */}
        <div className="rounded-xl bg-gradient-to-br from-[#111827] to-[#16213B] border border-cyan-500/20 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs text-cyan-400 font-semibold">
            <span className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              Safe Daily Spend
            </span>
            <span className="text-[10px] bg-cyan-500/20 px-1.5 py-0.5 rounded text-cyan-300">
              Active
            </span>
          </div>
          <p className="text-xl font-black text-white">₹{safeDailySpend}/day</p>
          <p className="text-[10px] text-gray-400 leading-relaxed">
            Spend under ₹{safeDailySpend} today to stay within your ₹10,000 monthly target.
          </p>
        </div>
      </div>

      {/* Footer System Status */}
      <div className="pt-4 border-t border-[#1F2937] text-[11px] text-gray-500 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Vortex Engine v1.0
        </span>
        <span className="font-mono text-gray-400">Team Vortex</span>
      </div>
    </aside>
  );
};
