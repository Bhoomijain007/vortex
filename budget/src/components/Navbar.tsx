import React, { useState } from 'react';
import {
  ShieldAlert,
  Bell,
  RefreshCw,
  RotateCcw,
  LayoutDashboard,
  WalletCards,
  QrCode,
  LineChart,
  CheckCircle2,
  X,
  AlertTriangle,
} from 'lucide-react';
import { AppNotification } from '../shared/context/useBudgetGuard';

export type NavTab = 'dashboard' | 'planner' | 'gateway' | 'analytics';

interface NavbarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onReset: () => void;
  onLoadPreset: () => void;
  notifications: AppNotification[];
  onMarkRead: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  onReset,
  onLoadPreset,
  notifications,
  onMarkRead,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#1F2937] bg-[#0B1120]/95 backdrop-blur-md px-4 sm:px-6 py-3">
      <div className="flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20 text-white font-bold">
            <ShieldAlert className="w-5 h-5 text-white" />
            <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-[#0B1120] rounded-full"></span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-white">UPI BudgetGuard</span>
              <span className="px-2 py-0.5 text-[11px] font-semibold tracking-wider uppercase rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Team Vortex
              </span>
            </div>
            <p className="text-xs text-gray-400">Intelligent Real-time Student FinTech</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center p-1 rounded-xl bg-[#111827] border border-[#1F2937]">
          <button
            onClick={() => onTabChange('dashboard')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200 hover:bg-[#1A2436]'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </button>
          <button
            onClick={() => onTabChange('planner')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'planner'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200 hover:bg-[#1A2436]'
            }`}
          >
            <WalletCards className="w-4 h-4" />
            Budget Planner
          </button>
          <button
            onClick={() => onTabChange('gateway')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'gateway'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200 hover:bg-[#1A2436]'
            }`}
          >
            <QrCode className="w-4 h-4" />
            UPI Gateway
          </button>
          <button
            onClick={() => onTabChange('analytics')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'analytics'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200 hover:bg-[#1A2436]'
            }`}
          >
            <LineChart className="w-4 h-4" />
            Analytics
          </button>
        </nav>

        {/* Right Controls: Demo presets, Notifications, Avatar */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Demo Controls */}
          <div className="flex items-center gap-1.5 bg-[#111827] p-1 rounded-lg border border-[#1F2937]">
            <button
              onClick={onLoadPreset}
              title="Reload official case preset"
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 rounded transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Load Preset</span>
            </button>
            <div className="w-[1px] h-4 bg-[#1F2937]" />
            <button
              onClick={onReset}
              title="Reset state to initial test defaults"
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              onClick={() => {
                setShowNotifications(!showNotifications);
                if (!showNotifications && unreadCount > 0) {
                  onMarkRead();
                }
              }}
              className="relative p-2 rounded-xl bg-[#111827] border border-[#1F2937] text-gray-300 hover:text-white hover:bg-[#1A2436] transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-4.5 h-4.5 px-1 text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-[#0B1120] animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-[#111827] border border-[#1F2937] shadow-2xl z-50 p-3">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#1F2937]">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-white">Notifications</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 font-medium">
                      {notifications.length}
                    </span>
                  </div>
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="p-1 text-gray-400 hover:text-white rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-2">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-gray-500 text-center py-4">No notifications</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-lg border text-xs transition-colors ${
                          n.type === 'danger'
                            ? 'bg-red-500/10 border-red-500/20 text-red-300'
                            : n.type === 'warning'
                            ? 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                            : 'bg-[#1A2436] border-[#1F2937] text-gray-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1 mb-1">
                          <span className="font-semibold flex items-center gap-1.5">
                            {n.type === 'danger' ? (
                              <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                            ) : n.type === 'warning' ? (
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                            )}
                            {n.title}
                          </span>
                          <span className="text-[10px] text-gray-400 shrink-0">{n.timestamp}</span>
                        </div>
                        <p className="text-gray-300 pl-5 leading-relaxed">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile Avatar */}
          <div className="flex items-center gap-2 pl-1 border-l border-[#1F2937]">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 border border-indigo-400/30 flex items-center justify-center font-bold text-xs text-white shadow">
              AV
            </div>
            <div className="hidden lg:block text-left">
              <p className="text-xs font-medium text-white leading-tight">Anagha V.</p>
              <p className="text-[10px] text-gray-400 leading-tight">Vortex Student</p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Tab Bar */}
      <div className="flex md:hidden items-center justify-around mt-3 pt-2 border-t border-[#1F2937]">
        <button
          onClick={() => onTabChange('dashboard')}
          className={`flex flex-col items-center gap-1 text-xs py-1 px-2 rounded ${
            activeTab === 'dashboard' ? 'text-cyan-400 font-semibold' : 'text-gray-400'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          Dashboard
        </button>
        <button
          onClick={() => onTabChange('planner')}
          className={`flex flex-col items-center gap-1 text-xs py-1 px-2 rounded ${
            activeTab === 'planner' ? 'text-cyan-400 font-semibold' : 'text-gray-400'
          }`}
        >
          <WalletCards className="w-4 h-4" />
          Planner
        </button>
        <button
          onClick={() => onTabChange('gateway')}
          className={`flex flex-col items-center gap-1 text-xs py-1 px-2 rounded ${
            activeTab === 'gateway' ? 'text-cyan-400 font-semibold' : 'text-gray-400'
          }`}
        >
          <QrCode className="w-4 h-4" />
          Gateway
        </button>
        <button
          onClick={() => onTabChange('analytics')}
          className={`flex flex-col items-center gap-1 text-xs py-1 px-2 rounded ${
            activeTab === 'analytics' ? 'text-cyan-400 font-semibold' : 'text-gray-400'
          }`}
        >
          <LineChart className="w-4 h-4" />
          Analytics
        </button>
      </div>
    </header>
  );
};
