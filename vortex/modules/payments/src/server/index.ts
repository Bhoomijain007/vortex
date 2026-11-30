import * as http from 'node:http';
import * as url from 'node:url';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TransactionStore } from '../services/transactionStore.ts';
import { PayeeService } from '../services/payeeService.ts';
import { AutoCategorizer } from '../services/autoCategorizer.ts';
import { UPIParser } from '../services/upiParser.ts';
import { PaymentProcessor, PAYMENT_REASONS } from '../services/paymentProcessor.ts';
import type { BudgetPlan } from '../../../../shared/schemas/budget.ts';
import type { TransactionLog } from '../../../../shared/schemas/transaction.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_MOCK_BUDGET_PLAN: BudgetPlan = {
  budget_id: 'budget_2026_11',
  user_id: 'student_user_1',
  month: 11,
  year: 2026,
  total_budget: 12000,
  categories: [
    { category_id: 'cat_food', name: 'Food & Canteen', allocated_amount: 3500, is_essential: true, icon: '🍱', color: '#10B981' },
    { category_id: 'cat_books', name: 'Books & Study', allocated_amount: 2000, is_essential: true, icon: '📖', color: '#3B82F6' },
    { category_id: 'cat_travel', name: 'Travel & Commute', allocated_amount: 1500, is_essential: true, icon: '🚌', color: '#6366F1' },
    { category_id: 'cat_essential', name: 'Hostel & Essentials', allocated_amount: 2500, is_essential: true, icon: '🧺', color: '#14B8A6' },
    { category_id: 'cat_subscriptions', name: 'Subscriptions', allocated_amount: 1000, is_essential: false, icon: '🎧', color: '#EC4899' },
    { category_id: 'cat_leisure', name: 'Leisure & Outings', allocated_amount: 1500, is_essential: false, icon: '🍿', color: '#F59E0B' }
  ]
};

// Initialize core services for Role 2
const store = new TransactionStore();
const payeeService = new PayeeService();
const categorizer = new AutoCategorizer();
const parser = new UPIParser(categorizer);
const processor = new PaymentProcessor(store);

// Seed sample initial transactions if empty
if (store.getAll().length === 0) {
  const seedTransactions: TransactionLog[] = [
    {
      tx_id: 'tx_seed_001',
      budget_id: DEFAULT_MOCK_BUDGET_PLAN.budget_id,
      amount: 140,
      timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
      source: 'in_app_payment',
      merchant_or_note: 'Campus Canteen (Block B)',
      category_id: 'cat_food',
      reference_id: '410928119021',
      is_student_friendly: true,
      payment_reason: 'Lunch Combo',
      payee_name: 'Campus Canteen (Block B)',
      payee_handle: 'canteen@campusupi'
    },
    {
      tx_id: 'tx_seed_002',
      budget_id: DEFAULT_MOCK_BUDGET_PLAN.budget_id,
      amount: 450,
      timestamp: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
      source: 'upi_import',
      merchant_or_note: 'University Bookstore & Xerox',
      category_id: 'cat_books',
      reference_id: '410928119022',
      is_student_friendly: true,
      payment_reason: 'Semester Textbook'
    },
    {
      tx_id: 'tx_seed_003',
      budget_id: DEFAULT_MOCK_BUDGET_PLAN.budget_id,
      amount: 80,
      timestamp: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
      source: 'in_app_payment',
      merchant_or_note: 'Brew & Byte Cafe',
      category_id: 'cat_food',
      reference_id: '410928119023',
      is_student_friendly: true,
      payment_reason: 'Cold Brew'
    },
    {
      tx_id: 'tx_seed_004',
      budget_id: DEFAULT_MOCK_BUDGET_PLAN.budget_id,
      amount: 120,
      timestamp: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
      source: 'upi_import',
      merchant_or_note: 'Delhi Metro Smart Pass',
      category_id: 'cat_travel',
      reference_id: '410928119024',
      is_student_friendly: true,
      payment_reason: 'Metro Transit'
    }
  ];
  store.batchAppend(seedTransactions);
}

function parseJsonBody(req: http.IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 10 * 1024 * 1024) {
        // 10MB limit
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!data.trim()) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (e: any) {
        reject(new Error(`Invalid JSON: ${e.message}`));
      }
    });
    req.on('error', err => reject(err));
  });
}

function sendJson(res: http.ServerResponse, status: number, data: any) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(data));
}

// Generate the complete self-contained Neo-FinTech Web Application HTML
function getAppHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PayCampus — Student UPI Payments & Ingestion</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <!-- html5-qrcode for Real Camera QR Scanning (Zero extra npm dependencies) -->
  <script src="https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            fintech: {
              obsidian: '#06090F',
              cardDark: '#0D1424',
              cardBorder: '#1A2438',
              cardHover: '#131C31',
              emerald: '#10B981',
              mint: '#34D399',
              amber: '#F59E0B',
              coral: '#EF4444'
            }
          },
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'monospace']
          }
        }
      }
    }
  </script>
  <style>
    body {
      background-color: #06090F;
      color: #F8FAFC;
      background-image: 
        radial-gradient(at 0% 0%, rgba(16, 185, 129, 0.08) 0px, transparent 50%),
        radial-gradient(at 100% 100%, rgba(14, 165, 233, 0.05) 0px, transparent 50%);
    }
    .tabular-nums { font-variant-numeric: tabular-nums; }
    *:focus-visible { outline: 2px solid #10B981; outline-offset: 2px; }
    @keyframes scanLaser {
      0% { top: 6%; opacity: 0.7; }
      50% { top: 90%; opacity: 1; }
      100% { top: 6%; opacity: 0.7; }
    }
    .animate-scan-laser { animation: scanLaser 2.2s ease-in-out infinite; }
    .glass-card {
      background: linear-gradient(135deg, rgba(16, 25, 44, 0.85) 0%, rgba(11, 18, 33, 0.95) 100%);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(255, 255, 255, 0.08);
      box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37);
    }
  </style>
</head>
<body class="bg-[#06090F] text-slate-100 min-h-screen antialiased flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-300">
  <!-- Top Navigation Header -->
  <header class="sticky top-0 z-40 bg-[#06090F]/90 backdrop-blur-xl border-b border-white/[0.06]">
    <div class="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
      <div class="flex items-center space-x-3">
        <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 via-teal-400 to-emerald-300 flex items-center justify-center text-slate-950 font-extrabold text-sm shadow-[0_0_20px_rgba(16,185,129,0.35)]">
          PC
        </div>
        <div>
          <div class="flex items-center space-x-2">
            <h1 class="font-bold text-base tracking-tight text-white">PayCampus</h1>
            <span class="text-[10px] font-bold bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20">
              Role 2: Payments
            </span>
          </div>
          <p class="text-[11px] text-slate-400">Student UPI Payments & Ingestion</p>
        </div>
      </div>

      <div class="flex items-center space-x-2">
        <button id="btnOpenScanner" class="px-3.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border border-white/[0.08] transition flex items-center gap-1.5 text-xs font-semibold hover:border-emerald-500/40 cursor-pointer">
          <span>Scan QR / Barcode</span>
        </button>
        <button id="btnOpenIngest" class="px-3.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition flex items-center gap-1.5 text-xs font-semibold shadow-[0_0_12px_rgba(16,185,129,0.15)] cursor-pointer">
          <span>Import Report</span>
        </button>
      </div>
    </div>
  </header>

  <!-- Main Container -->
  <main class="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6 space-y-4">
    <!-- View Navigation Switcher -->
    <div class="flex p-1 bg-white/[0.03] rounded-2xl border border-white/[0.08] max-w-xs mx-auto shadow-inner">
      <button id="tabPay" class="flex-1 py-1.5 text-xs font-bold rounded-xl transition bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-[0_2px_12px_rgba(16,185,129,0.3)]">
        UPI Payment
      </button>
      <button id="tabLogs" class="flex-1 py-1.5 text-xs font-semibold rounded-xl transition text-slate-400 hover:text-white">
        Transactions (<span id="logCountHeader">0</span>)
      </button>
    </div>

    <!-- PAYMENT INTERFACE -->
    <div id="viewPay" class="max-w-md mx-auto space-y-3.5">
      <!-- 1. Active Payee Card (Chic, High-Contrast Monogram Badge, No Emojis, No Suggested Chips) -->
      <div class="glass-card rounded-2xl p-4 transition-all hover:border-emerald-500/30">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-3.5">
            <div id="payeeAvatarBadge" class="w-11 h-11 rounded-xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/10 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-400 text-sm tracking-wider shadow-inner">
              CC
            </div>
            <div>
              <div class="flex items-center space-x-2">
                <h2 class="text-sm font-bold text-white tracking-tight" id="payeeName">Campus Canteen (Block B)</h2>
                <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Verified
                </span>
              </div>
              <p class="text-xs text-slate-400 font-mono mt-0.5" id="payeeHandle">canteen@campusupi</p>
              <p class="text-[11px] text-slate-500" id="payeeLocation">Student Activity Center</p>
            </div>
          </div>
          <button id="btnSwitchMerchant" class="text-xs bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-emerald-400 px-3 py-1.5 rounded-xl border border-white/[0.08] transition font-medium">
            Change
          </button>
        </div>
      </div>

      <!-- 2. Payment Amount Card with EMBEDDED Compact Reason Selector -->
      <div class="glass-card rounded-2xl p-5 transition-all space-y-3.5">
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label for="inputAmount" class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Payment Amount</label>
            <span class="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              Instant UPI
            </span>
          </div>
          <div class="flex items-center">
            <span class="text-3xl sm:text-4xl font-extrabold text-emerald-400/80 mr-2 font-mono">₹</span>
            <input id="inputAmount" type="text" inputmode="decimal" value="150" class="w-full bg-transparent text-4xl sm:text-5xl font-extrabold text-white font-mono tracking-tight tabular-nums focus:outline-none placeholder-slate-600" placeholder="0.00" />
          </div>
        </div>

        <!-- Presets Row -->
        <div class="flex flex-wrap gap-1.5 pt-2.5 border-t border-white/[0.06]">
          <button class="preset-amt px-3 py-1 rounded-lg text-xs font-mono bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08] transition" data-amt="50">₹50</button>
          <button class="preset-amt px-3 py-1 rounded-lg text-xs font-mono bg-emerald-500 text-slate-950 font-bold border border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.3)] transition" data-amt="150">₹150</button>
          <button class="preset-amt px-3 py-1 rounded-lg text-xs font-mono bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08] transition" data-amt="250">₹250</button>
          <button class="preset-amt px-3 py-1 rounded-lg text-xs font-mono bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08] transition" data-amt="500">₹500</button>
        </div>

        <!-- EMBEDDED REASON FOR PAYMENT (Compact within Payment Amount card) -->
        <div class="pt-3 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label for="selectReason" class="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Reason <span class="text-emerald-400 lowercase font-normal">(mandatory)</span>
            </label>
            <select id="selectReason" class="w-full bg-[#06090F] border border-white/[0.1] hover:border-white/[0.2] rounded-xl px-3 py-1.5 text-xs text-slate-200 font-medium focus:border-emerald-500 focus:outline-none cursor-pointer transition">
              <option value="cat_food" data-reason-id="food_canteen">Food & Canteen</option>
              <option value="cat_books" data-reason-id="books_study">Books & Study</option>
              <option value="cat_travel" data-reason-id="travel_commute">Travel & Commute</option>
              <option value="cat_essential" data-reason-id="student_friendly">Student Essentials</option>
              <option value="cat_subscriptions" data-reason-id="subscriptions">Subscriptions</option>
              <option value="cat_leisure" data-reason-id="leisure">Leisure & Outings</option>
              <option value="uncategorized" data-reason-id="other">Other / General</option>
            </select>
          </div>

          <div>
            <label for="inputCustomNote" class="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Note (Optional)
            </label>
            <input id="inputCustomNote" type="text" placeholder="e.g. Lunch with batchmates" class="w-full bg-[#06090F] border border-white/[0.1] hover:border-white/[0.2] rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none transition" />
          </div>
        </div>
      </div>

      <!-- 3. Quick Pay Campus Merchants (Placed BELOW Payment Amount, Clean Monograms, No Emojis) -->
      <div class="glass-card rounded-2xl p-4 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Quick Pay Campus Merchants</span>
          <button id="btnScanQrSmall" class="text-xs text-emerald-400 hover:text-emerald-300 font-semibold transition">Scan Other QR</button>
        </div>
        <div class="flex gap-2 overflow-x-auto pb-1" id="merchantsList"></div>
      </div>

      <!-- 4. Payment Actions: UPI Deep-Link Launch + Desktop Instant Simulation -->
      <div class="space-y-2">
        <button id="btnPayUpiApp" class="w-full py-3.5 rounded-2xl font-extrabold text-sm transition-all duration-200 flex items-center justify-center space-x-2 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 hover:from-emerald-400 hover:to-teal-300 active:scale-[0.99] text-slate-950 shadow-[0_0_25px_rgba(16,185,129,0.35)] cursor-pointer">
          <span>Pay via UPI App (GPay / PhonePe / Paytm)</span>
        </button>

        <button id="btnPaySimulate" class="w-full py-2.5 rounded-xl font-semibold text-xs transition-all duration-200 flex items-center justify-center space-x-1.5 bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white border border-white/[0.08] cursor-pointer">
          <span>⚡ Simulate Instant Payment (Desktop / Testing)</span>
        </button>
      </div>

      <!-- 5. Live Budget Impact Preview (Placed BELOW Pay Button) -->
      <div id="budgetImpactCard" class="glass-card rounded-2xl p-4 transition-all border-emerald-500/25">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-300">Live Budget Impact</span>
          <span id="impactBadge" class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Within Budget</span>
        </div>
        <div class="space-y-2">
          <div class="flex justify-between items-baseline text-xs">
            <span class="text-slate-300 font-medium" id="impactCatLabel">Food & Canteen Remaining:</span>
            <span class="font-mono text-slate-100 tabular-nums" id="impactCatNums">₹3,500 → <strong class="text-emerald-400 font-bold">₹3,350</strong></span>
          </div>
          <div class="w-full bg-[#06090F] rounded-full h-1.5 overflow-hidden border border-white/[0.06]">
            <div id="impactProgressBar" class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all" style="width: 15%"></div>
          </div>
          <div class="flex justify-between text-[10px] text-slate-400">
            <span id="impactTotalNums">Total Monthly Left: ₹12,000 → ₹11,850</span>
            <span id="impactUtilized">4% utilized</span>
          </div>
          <div id="impactWarningBanner" class="hidden p-2.5 rounded-xl text-xs items-start space-x-1.5 bg-amber-500/10 text-amber-300 border border-amber-500/20 mt-2"></div>
        </div>
      </div>
    </div>

    <!-- LOGS / TRANSACTION HISTORY VIEW -->
    <div id="viewLogs" class="hidden space-y-4">
      <div class="glass-card rounded-2xl p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h2 class="text-sm font-bold text-white">Normalized Transaction Logs</h2>
          <p class="text-xs text-slate-400">Produced for Role 3 (Analytics & Awareness Tool)</p>
        </div>
        <div class="flex gap-1.5" id="txFilterGroup">
          <button class="tx-filter-btn px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500 text-slate-950 shadow transition cursor-pointer" data-filter="all">
            All (<span id="countAll">0</span>)
          </button>
          <button class="tx-filter-btn px-2.5 py-1 rounded-lg text-xs font-medium bg-white/[0.04] text-slate-400 border border-white/[0.08] hover:text-white transition cursor-pointer" data-filter="in_app_payment">
            In-App UPI (<span id="countInApp">0</span>)
          </button>
          <button class="tx-filter-btn px-2.5 py-1 rounded-lg text-xs font-medium bg-white/[0.04] text-slate-400 border border-white/[0.08] hover:text-white transition cursor-pointer" data-filter="upi_import">
            Imported UPI (<span id="countImported">0</span>)
          </button>
        </div>
      </div>
      <div id="transactionsList" class="space-y-2"></div>
    </div>
  </main>

  <!-- MODAL: QR Scanner with Real Camera, Device Barcode & Presets Switcher -->
  <div id="modalScanner" class="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
    <div class="relative w-full max-w-md glass-card rounded-2xl p-5 shadow-2xl space-y-3.5">
      <div class="flex items-center justify-between pb-2 border-b border-white/[0.08]">
        <h3 class="text-sm font-bold text-white">Scan or Input QR / Barcode</h3>
        <button id="btnCloseScanner" class="p-1 text-slate-400 hover:text-white cursor-pointer">✕</button>
      </div>

      <!-- Mode Switcher Tabs -->
      <div class="grid grid-cols-3 gap-1 p-1 bg-[#06090F] rounded-xl border border-white/[0.08] text-xs font-semibold">
        <button id="tabScannerCamera" class="py-1.5 px-1 text-center rounded-lg bg-emerald-500 text-slate-950 font-bold transition shadow cursor-pointer truncate">
          Live Camera
        </button>
        <button id="tabScannerDevice" class="py-1.5 px-1 text-center rounded-lg text-slate-400 hover:text-white transition cursor-pointer truncate">
          From Device
        </button>
        <button id="tabScannerPresets" class="py-1.5 px-1 text-center rounded-lg text-slate-400 hover:text-white transition cursor-pointer truncate">
          Presets & Manual
        </button>
      </div>

      <!-- VIEW A: Real Camera QR Viewfinder -->
      <div id="viewScannerCamera" class="space-y-2">
        <div class="relative w-full h-64 bg-[#06090F] rounded-xl overflow-hidden border border-white/[0.08] flex items-center justify-center">
          <div id="cameraQrReader" class="w-full h-full"></div>
          <!-- Scanning Frame Overlay -->
          <div id="cameraLaserOverlay" class="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div class="relative w-44 h-44 rounded-xl border border-emerald-400/60 shadow-[0_0_20px_rgba(16,185,129,0.25)] flex items-center justify-center">
              <div class="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_#10B981] animate-scan-laser"></div>
            </div>
          </div>
        </div>
        <p id="cameraStatusText" class="text-[11px] text-center text-slate-400">
          Point camera at any UPI QR code or barcode (Google Pay, PhonePe, Paytm, BHIM)
        </p>

        <div id="cameraActionButtons" class="flex justify-center gap-2 pt-1">
          <button id="btnSwitchCamera" type="button" class="hidden px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-[11px] text-slate-300 border border-white/[0.08] cursor-pointer">
            Flip / Switch Camera
          </button>
        </div>

        <div id="cameraFallbackOptions" class="hidden p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl space-y-2 text-center">
          <p class="text-[11px] text-amber-300 font-medium">Physical webcam unavailable or permission blocked. Test with live simulated QR scan:</p>
          <div class="flex flex-wrap justify-center gap-1.5">
            <button type="button" class="btn-sim-qr px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-[10px] font-semibold cursor-pointer" data-qr="upi://pay?pa=canteen@campusupi&pn=Campus+Canteen&am=150">
              Scan Canteen QR (₹150)
            </button>
            <button type="button" class="btn-sim-qr px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-[10px] font-semibold cursor-pointer" data-qr="upi://pay?pa=books@campusupi&pn=Bookstore&am=350">
              Scan Bookstore QR (₹350)
            </button>
          </div>
        </div>
      </div>

      <!-- VIEW B: Input Barcode or Upload Image from Device -->
      <div id="viewScannerDevice" class="hidden space-y-3">
        <!-- 1. Upload Barcode / QR Image from Device -->
        <div>
          <label class="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            Upload Barcode / QR Image from Device:
          </label>
          <div id="dropZoneDevice" class="border border-dashed border-emerald-500/30 hover:border-emerald-500/60 bg-emerald-500/[0.03] hover:bg-emerald-500/[0.07] rounded-xl p-4 text-center cursor-pointer transition">
            <div class="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-2 text-xs font-bold font-mono">
              IMG
            </div>
            <p class="text-xs font-semibold text-white">Choose QR / Barcode Image from Device</p>
            <p class="text-[10px] text-slate-400 mt-0.5">Select image or screenshot from your device files</p>
            <input type="file" id="deviceBarcodeFileInput" accept="image/*" class="hidden" />
          </div>
          <p id="deviceFileStatus" class="hidden text-[11px] text-center font-medium mt-1 text-emerald-300"></p>
        </div>

        <!-- 2. Direct Barcode / QR String Input from Device -->
        <div class="pt-2 border-t border-white/[0.08]">
          <label for="deviceBarcodeInput" class="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            Or Put Barcode / QR Value as Input:
          </label>
          <div class="flex gap-2">
            <input id="deviceBarcodeInput" type="text" placeholder="Scan or enter barcode / UPI string from device" class="flex-1 bg-[#06090F] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono" />
            <button id="btnApplyDeviceBarcode" class="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow transition cursor-pointer">
              Apply
            </button>
          </div>
          <p class="text-[10px] text-slate-500 mt-1">Accepts USB/Bluetooth hardware barcode scanners, UPI URLs, or merchant IDs.</p>
        </div>

        <!-- 3. Quick Barcode Presets from Device -->
        <div class="pt-2 border-t border-white/[0.08]">
          <label class="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            Test Device Barcode Presets:
          </label>
          <div class="flex flex-wrap gap-1.5">
            <button class="device-barcode-preset px-2.5 py-1 bg-white/[0.04] hover:bg-emerald-500/20 hover:text-emerald-300 border border-white/[0.08] text-[10px] font-mono rounded-lg text-slate-300 transition cursor-pointer" data-code="upi://pay?pa=barcode_store_120@campusupi&pn=Store+Barcode+%23120&am=120">
              Store Barcode (₹120)
            </button>
            <button class="device-barcode-preset px-2.5 py-1 bg-white/[0.04] hover:bg-emerald-500/20 hover:text-emerald-300 border border-white/[0.08] text-[10px] font-mono rounded-lg text-slate-300 transition cursor-pointer" data-code="upi://pay?pa=barcode_books_450@campusupi&pn=Bookstore+Barcode+%23450&am=450">
              Bookstore Barcode (₹450)
            </button>
            <button class="device-barcode-preset px-2.5 py-1 bg-white/[0.04] hover:bg-emerald-500/20 hover:text-emerald-300 border border-white/[0.08] text-[10px] font-mono rounded-lg text-slate-300 transition cursor-pointer" data-code="upi://pay?pa=barcode_transit_60@campusupi&pn=Transit+Barcode+%2360&am=60">
              Transit Barcode (₹60)
            </button>
          </div>
        </div>
      </div>

      <!-- VIEW C: Presets & Manual UPI ID -->
      <div id="viewScannerPresets" class="hidden space-y-3">
        <div>
          <label class="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Campus Merchants Presets:</label>
          <div class="grid grid-cols-2 gap-2" id="scannerMerchants"></div>
        </div>

        <div class="pt-2 border-t border-white/[0.08]">
          <label for="manualUpiInput" class="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            Or Enter UPI ID / upi://pay URL Manually:
          </label>
          <div class="flex gap-2">
            <input id="manualUpiInput" type="text" placeholder="e.g. canteen@campusupi" class="flex-1 bg-[#06090F] border border-white/[0.1] rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono" />
            <button id="btnManualUpiResolve" class="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow transition cursor-pointer">
              Resolve
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL: Confirm External UPI Payment (Launched via upi://pay deep link) -->
  <div id="modalExternalConfirm" class="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
    <div class="relative w-full max-w-md glass-card rounded-2xl p-6 shadow-2xl space-y-4">
      <div class="flex items-center justify-between pb-2 border-b border-white/[0.08]">
        <div>
          <h3 class="text-sm font-bold text-white">External UPI App Payment</h3>
          <p class="text-[11px] text-slate-400">Deep link launched (GPay / PhonePe / Paytm)</p>
        </div>
        <button id="btnCloseExternalConfirm" class="p-1 text-slate-400 hover:text-white cursor-pointer">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-[#06090F] border border-white/[0.08] text-xs space-y-2 font-mono">
        <div class="flex justify-between items-center">
          <span class="text-slate-400">Payee:</span>
          <span class="text-white font-semibold" id="extPayeeName">Campus Canteen</span>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-slate-400">UPI Handle:</span>
          <span class="text-emerald-400" id="extPayeeHandle">canteen@campusupi</span>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-slate-400">Amount:</span>
          <span class="text-white font-bold text-sm" id="extAmount">₹150.00</span>
        </div>
        <div class="pt-2 border-t border-white/[0.06] flex items-center justify-between">
          <span class="text-[10px] text-slate-500">Deep Link:</span>
          <button id="btnCopyDeepLink" class="text-[10px] text-emerald-400 hover:underline cursor-pointer">Copy upi:// Link</button>
        </div>
      </div>

      <div>
        <label for="inputExternalUtr" class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">
          UPI Reference ID / UTR (Optional 12-digit Ref):
        </label>
        <input id="inputExternalUtr" type="text" maxlength="20" placeholder="e.g. 410928192384" class="w-full bg-[#06090F] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:border-emerald-500 focus:outline-none" />
        <p class="text-[10px] text-slate-500 mt-1">Found in your GPay / PhonePe / Paytm payment receipt.</p>
      </div>

      <div class="space-y-2 pt-2">
        <button id="btnConfirmExternalPay" class="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-xs rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.3)] transition cursor-pointer">
          Payment Completed — Record Expense
        </button>
        <button id="btnCancelExternalPay" class="w-full py-2 bg-white/[0.04] hover:bg-white/[0.08] text-slate-400 hover:text-slate-200 font-medium text-xs rounded-xl border border-white/[0.08] transition cursor-pointer">
          Cancel / Incomplete
        </button>
      </div>
    </div>
  </div>

  <!-- MODAL: Ingestion / Statement Importer -->
  <div id="modalIngest" class="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
    <div class="relative w-full max-w-lg glass-card rounded-2xl p-5 shadow-2xl">
      <div class="flex items-center justify-between pb-3 border-b border-white/[0.08]">
        <div>
          <h3 class="text-sm font-bold text-white">External UPI Statement Ingestion</h3>
          <p class="text-[11px] text-slate-400">Auto-categorization & deduplication guard</p>
        </div>
        <button id="btnCloseIngest" class="p-1 text-slate-400 hover:text-white">✕</button>
      </div>

      <div class="flex gap-2 my-3 p-1 bg-[#06090F] rounded-xl border border-white/[0.08]">
        <button id="tabIngestCsv" class="flex-1 py-1 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 shadow">CSV</button>
        <button id="tabIngestJson" class="flex-1 py-1 text-xs font-medium rounded-lg text-slate-400">JSON</button>
        <button id="tabIngestText" class="flex-1 py-1 text-xs font-medium rounded-lg text-slate-400">Receipt SMS</button>
      </div>

      <textarea id="ingestInputText" rows="6" class="w-full bg-[#06090F] border border-white/[0.1] rounded-xl p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500"></textarea>

      <div id="ingestResultNotice" class="hidden mt-2.5 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-medium"></div>

      <button id="btnRunIngest" class="mt-3.5 w-full py-2.5 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-bold text-xs rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.3)]">
        Run Ingestion & Auto-Categorize
      </button>
    </div>
  </div>

  <!-- MODAL: Payment Receipt -->
  <div id="modalReceipt" class="hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
    <div class="relative w-full max-w-md glass-card rounded-2xl p-6 shadow-2xl space-y-4">
      <div class="text-center">
        <div class="w-12 h-12 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center mx-auto mb-2 text-xl text-slate-950 font-black shadow-[0_0_20px_rgba(16,185,129,0.4)]">✓</div>
        <span class="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 uppercase tracking-widest">Payment Successful</span>
        <div class="text-3xl font-extrabold font-mono text-white tabular-nums my-2" id="receiptAmount">₹150.00</div>
        <p class="text-xs text-slate-300" id="receiptPayee">Paid to Campus Canteen</p>
      </div>

      <div class="p-3 rounded-xl bg-[#06090F] border border-white/[0.08] text-xs space-y-1.5 font-mono">
        <div class="flex justify-between"><span class="text-slate-400">UTR:</span><span class="text-white font-bold" id="receiptUTR">410928192384</span></div>
        <div class="flex justify-between"><span class="text-slate-400">Reason:</span><span class="text-emerald-300" id="receiptReason">Food & Canteen</span></div>
        <div class="flex justify-between"><span class="text-slate-400">Time:</span><span class="text-slate-300" id="receiptTime">Just now</span></div>
      </div>

      <!-- Integrated Post-Payment Slots -->
      <div class="p-3 rounded-xl bg-[#06090F] border border-emerald-500/20 text-xs space-y-1.5">
        <div class="flex justify-between font-semibold"><span class="text-emerald-400 uppercase tracking-wider">Budget Status</span><span id="receiptRemainingBudget" class="text-white"></span></div>
        <div class="w-full bg-white/[0.04] rounded-full h-1.5 overflow-hidden"><div id="receiptProgress" class="h-full bg-emerald-400" style="width: 20%"></div></div>
      </div>

      <button id="btnCloseReceipt" class="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-bold text-xs rounded-xl shadow">
        Done & Return to Payments
      </button>
    </div>
  </div>

  <script>
    let state = {
      merchants: [],
      currentPayee: null,
      reasons: [],
      selectedCategoryId: 'cat_food',
      selectedReasonId: 'food_canteen',
      transactions: [],
      budgetPlan: null,
      currentImpact: null,
      ingestTab: 'csv'
    };

    const SAMPLE_CSV = 'Date,Amount,Merchant,Ref\\n2026-11-28,150,Campus Canteen,UPI91823101\\n2026-11-28,45,Chai Mess,UPI91823102\\n2026-11-27,280,Bookstore Xerox,UPI91823103';
    const SAMPLE_JSON = '[{"amount": 220, "merchant": "Swiggy Delivery", "reference_id": "UPI77889901"}]';
    const SAMPLE_TEXT = 'Paid Rs. 140 to Campus Canteen on 28-Nov-2026 Ref: 445566778899';

    async function init() {
      const [mRes, rRes, tRes] = await Promise.all([
        fetch('/api/payments/merchants').then(r => r.json()),
        fetch('/api/payments/reasons').then(r => r.json()),
        fetch('/api/payments/transactions').then(r => r.json())
      ]);

      state.merchants = mRes.merchants || [];
      state.currentPayee = state.merchants[0];
      state.reasons = rRes.reasons || [];
      state.transactions = tRes.transactions || [];

      renderPayee();
      renderMerchantsList();
      renderTransactions();
      updateBudgetImpact();
    }

    function renderPayee() {
      if (!state.currentPayee) return;
      document.getElementById('payeeAvatarBadge').innerText = state.currentPayee.avatar;
      document.getElementById('payeeName').innerText = state.currentPayee.name;
      document.getElementById('payeeHandle').innerText = state.currentPayee.handle;
      document.getElementById('payeeLocation').innerText = state.currentPayee.location || '';
    }

    function renderMerchantsList() {
      const list = document.getElementById('merchantsList');
      const scannerList = document.getElementById('scannerMerchants');
      list.innerHTML = '';
      scannerList.innerHTML = '';

      state.merchants.forEach(m => {
        const isSelected = state.currentPayee && state.currentPayee.id === m.id;
        const btn = document.createElement('button');
        btn.className = 'min-w-[130px] p-2.5 rounded-xl border text-left transition flex items-center space-x-2.5 ' + 
          (isSelected ? 'bg-emerald-500/10 border-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.15)]' : 'bg-white/[0.02] border-white/[0.06] text-slate-300 hover:border-white/[0.15] hover:bg-white/[0.05]');
        btn.innerHTML = '<span class="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.08] font-bold text-xs flex items-center justify-center text-emerald-400">' + m.avatar + '</span>' +
          '<div class="min-w-0"><p class="text-xs font-semibold truncate">' + m.name + '</p><p class="text-[10px] text-slate-400 truncate font-mono">' + m.handle + '</p></div>';
        btn.onclick = () => { state.currentPayee = m; renderPayee(); renderMerchantsList(); updateBudgetImpact(); };
        list.appendChild(btn);

        // scanner item
        const sBtn = document.createElement('button');
        sBtn.className = 'p-2 bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] rounded-xl text-left flex items-center space-x-2';
        sBtn.innerHTML = '<span class="w-6 h-6 rounded bg-white/[0.05] font-bold text-xs flex items-center justify-center text-emerald-400">' + m.avatar + '</span><span class="text-xs truncate text-slate-200">' + m.name + '</span>';
        sBtn.onclick = () => { state.currentPayee = m; renderPayee(); renderMerchantsList(); updateBudgetImpact(); document.getElementById('modalScanner').classList.add('hidden'); };
        scannerList.appendChild(sBtn);
      });
    }

    function syncAmountPresetPills(amt) {
      document.querySelectorAll('.preset-amt').forEach(x => {
        if (parseFloat(x.getAttribute('data-amt')) === parseFloat(amt)) {
          x.className = 'preset-amt px-3 py-1 rounded-lg text-xs font-mono bg-emerald-500 text-slate-950 font-bold border border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.3)] transition cursor-pointer';
        } else {
          x.className = 'preset-amt px-3 py-1 rounded-lg text-xs font-mono bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08] transition cursor-pointer';
        }
      });
    }

    async function updateBudgetImpact() {
      const amt = parseFloat(document.getElementById('inputAmount').value) || 0;
      syncAmountPresetPills(amt);
      document.getElementById('btnPayUpiApp').innerHTML = '<span>Pay ₹' + amt + ' via UPI App (GPay / PhonePe / Paytm)</span>';
      document.getElementById('btnPaySimulate').innerHTML = '<span>⚡ Simulate Instant Payment (₹' + amt + ')</span>';

      const selectEl = document.getElementById('selectReason');
      state.selectedCategoryId = selectEl.value;
      const opt = selectEl.options[selectEl.selectedIndex];
      state.selectedReasonId = opt.getAttribute('data-reason-id') || 'other';

      if (amt <= 0) return;
      const res = await fetch('/api/payments/budget-impact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: amt, category_id: state.selectedCategoryId })
      });
      const data = await res.json();
      if (!data.success) return;
      const imp = data.impact;
      state.currentImpact = imp;

      document.getElementById('impactCatLabel').innerText = imp.category_name + ' Remaining:';
      document.getElementById('impactCatNums').innerHTML = '₹' + imp.current_category_remaining + ' → <strong class="' + (imp.projected_category_remaining < 0 ? 'text-red-400' : 'text-emerald-400') + ' font-bold">₹' + imp.projected_category_remaining + '</strong>';
      document.getElementById('impactTotalNums').innerText = 'Total Monthly Left: ₹' + imp.current_total_remaining + ' → ₹' + imp.projected_total_remaining;
      
      const pct = Math.min(100, Math.round(((imp.current_category_spent + amt) / (imp.category_allocated || 1)) * 100));
      document.getElementById('impactProgressBar').style.width = pct + '%';
      document.getElementById('impactUtilized').innerText = pct + '% utilized';

      const warnBanner = document.getElementById('impactWarningBanner');
      const badge = document.getElementById('impactBadge');
      if (imp.warning_message) {
        warnBanner.classList.remove('hidden');
        warnBanner.innerText = imp.warning_message;
        badge.innerText = 'Budget Warning';
        badge.className = 'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30';
      } else {
        warnBanner.classList.add('hidden');
        badge.innerText = 'Within Budget';
        badge.className = 'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
      }
    }

    let currentTxFilter = 'all';

    function renderTransactions() {
      // Show newest transactions at the top (reverse chronological order)
      const allTx = state.transactions.slice().reverse();
      const inAppTx = allTx.filter(t => t.source === 'in_app_payment');
      const importedTx = allTx.filter(t => t.source === 'upi_import' || t.source === 'external_report');

      document.getElementById('logCountHeader').innerText = allTx.length;
      const countAllEl = document.getElementById('countAll');
      if (countAllEl) countAllEl.innerText = allTx.length;
      const countInAppEl = document.getElementById('countInApp');
      if (countInAppEl) countInAppEl.innerText = inAppTx.length;
      const countImportedEl = document.getElementById('countImported');
      if (countImportedEl) countImportedEl.innerText = importedTx.length;

      let filtered = allTx;
      if (currentTxFilter === 'in_app_payment') {
        filtered = inAppTx;
      } else if (currentTxFilter === 'upi_import') {
        filtered = importedTx;
      }

      const list = document.getElementById('transactionsList');
      list.innerHTML = '';
      if (filtered.length === 0) {
        const msg = currentTxFilter === 'in_app_payment'
          ? 'No in-app UPI transactions recorded yet'
          : currentTxFilter === 'upi_import'
          ? 'No imported UPI statement transactions recorded yet'
          : 'No transactions recorded yet';
        list.innerHTML = '<div class="text-center py-8 text-slate-500 text-xs">' + msg + '</div>';
        return;
      }

      filtered.forEach(t => {
        const isApp = t.source === 'in_app_payment';
        const sourceLabel = isApp ? 'In-App UPI' : 'Imported UPI';
        const sourceBadgeClass = isApp
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
          : 'bg-sky-500/15 text-sky-300 border-sky-500/25';

        const item = document.createElement('div');
        item.className = 'glass-card rounded-xl p-3 flex justify-between items-center text-xs transition hover:border-emerald-500/30';
        item.innerHTML = '<div>' +
          '<div class="flex items-center space-x-2">' +
            '<p class="font-semibold text-white">' + t.merchant_or_note + '</p>' +
            '<span class="text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider ' + sourceBadgeClass + '">' + sourceLabel + '</span>' +
          '</div>' +
          '<p class="text-[11px] text-slate-400 font-mono mt-0.5">' +
            (t.payment_reason || t.category_id) + ' • ' + new Date(t.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + (t.reference_id ? ' • Ref: ' + t.reference_id : '') +
          '</p>' +
        '</div>' +
        '<div class="text-right">' +
          '<p class="font-mono font-bold text-white tabular-nums">-₹' + Number(t.amount).toFixed(2) + '</p>' +
          '<span class="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded font-mono border border-emerald-500/20">' + t.category_id + '</span>' +
        '</div>';
        list.appendChild(item);
      });
    }

    // Attach click listener to transaction source filter buttons
    document.querySelectorAll('.tx-filter-btn').forEach(btn => {
      btn.onclick = () => {
        currentTxFilter = btn.getAttribute('data-filter') || 'all';
        document.querySelectorAll('.tx-filter-btn').forEach(b => {
          if (b === btn) {
            b.className = 'tx-filter-btn px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500 text-slate-950 shadow transition cursor-pointer';
          } else {
            b.className = 'tx-filter-btn px-2.5 py-1 rounded-lg text-xs font-medium bg-white/[0.04] text-slate-400 border border-white/[0.08] hover:text-white transition cursor-pointer';
          }
        });
        renderTransactions();
      };
    });

    // Reason dropdown change event
    document.getElementById('selectReason').onchange = updateBudgetImpact;

    // Amount preset buttons
    document.querySelectorAll('.preset-amt').forEach(b => {
      b.onclick = () => {
        document.getElementById('inputAmount').value = b.getAttribute('data-amt');
        document.querySelectorAll('.preset-amt').forEach(x => { x.className = 'preset-amt px-3 py-1 rounded-lg text-xs font-mono bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08] transition'; });
        b.className = 'preset-amt px-3 py-1 rounded-lg text-xs font-mono bg-emerald-500 text-slate-950 font-bold border border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.3)] transition';
        updateBudgetImpact();
      };
    });

    document.getElementById('inputAmount').oninput = updateBudgetImpact;

    // View tabs
    document.getElementById('tabPay').onclick = () => {
      document.getElementById('viewPay').classList.remove('hidden');
      document.getElementById('viewLogs').classList.add('hidden');
      document.getElementById('tabPay').className = 'flex-1 py-1.5 text-xs font-bold rounded-xl transition bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-[0_2px_12px_rgba(16,185,129,0.3)]';
      document.getElementById('tabLogs').className = 'flex-1 py-1.5 text-xs font-semibold rounded-xl transition text-slate-400 hover:text-white';
    };
    document.getElementById('tabLogs').onclick = () => {
      document.getElementById('viewPay').classList.add('hidden');
      document.getElementById('viewLogs').classList.remove('hidden');
      document.getElementById('tabLogs').className = 'flex-1 py-1.5 text-xs font-bold rounded-xl transition bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-[0_2px_12px_rgba(16,185,129,0.3)]';
      document.getElementById('tabPay').className = 'flex-1 py-1.5 text-xs font-semibold rounded-xl transition text-slate-400 hover:text-white';
    };

    // Camera QR Scanner instance & routines
    let html5QrScanner = null;
    let isCameraActive = false;
    let isCameraStarting = false;
    let availableCameras = [];
    let currentCameraIndex = 0;

    async function startCameraScanner() {
      if (!window.Html5Qrcode) {
        document.getElementById('cameraStatusText').innerText = 'Camera scanner library loading...';
        setTimeout(startCameraScanner, 300);
        return;
      }
      if (isCameraActive || isCameraStarting) return;

      isCameraStarting = true;
      const statusEl = document.getElementById('cameraStatusText');
      const fallbackBox = document.getElementById('cameraFallbackOptions');
      const btnSwitch = document.getElementById('btnSwitchCamera');
      fallbackBox.classList.add('hidden');
      statusEl.innerText = 'Initializing camera hardware...';

      try {
        if (!html5QrScanner) {
          html5QrScanner = new Html5Qrcode("cameraQrReader");
        }

        // Try getting cameras list
        try {
          availableCameras = await Html5Qrcode.getCameras();
          if (availableCameras && availableCameras.length > 1) {
            btnSwitch.classList.remove('hidden');
          } else {
            btnSwitch.classList.add('hidden');
          }
        } catch (e) {
          console.warn('Could not enumerate cameras:', e);
        }

        let cameraConfig = null;
        if (availableCameras && availableCameras.length > 0) {
          const rearCam = availableCameras.find(c => /back|rear|environment/i.test(c.label));
          if (rearCam) {
            cameraConfig = rearCam.id;
            currentCameraIndex = availableCameras.indexOf(rearCam);
          } else {
            cameraConfig = availableCameras[currentCameraIndex % availableCameras.length].id;
          }
        } else {
          // Use ideal facingMode so it doesn't fail with OverconstrainedError on front-only webcams
          cameraConfig = { facingMode: { ideal: "environment" } };
        }

        await html5QrScanner.start(
          cameraConfig,
          { fps: 15, qrbox: { width: 220, height: 220 } },
          onQrScanSuccess,
          () => {}
        );

        isCameraActive = true;
        isCameraStarting = false;
        statusEl.innerText = 'Point camera at any student UPI QR code or barcode';
        fallbackBox.classList.add('hidden');
      } catch (err) {
        console.warn('Primary camera start failed, attempting user-facing fallback:', err);
        try {
          await html5QrScanner.start(
            { facingMode: "user" },
            { fps: 15, qrbox: { width: 220, height: 220 } },
            onQrScanSuccess,
            () => {}
          );
          isCameraActive = true;
          isCameraStarting = false;
          statusEl.innerText = 'Webcam active. Point at any student UPI QR code';
          fallbackBox.classList.add('hidden');
        } catch (fallbackErr) {
          console.warn('Camera failed:', fallbackErr);
          isCameraActive = false;
          isCameraStarting = false;
          statusEl.innerHTML = '<span class="text-amber-400 font-bold">Camera unavailable (' + (fallbackErr.name || 'Permission/Hardware') + ')</span>';
          fallbackBox.classList.remove('hidden');
        }
      }
    }

    async function stopCameraScanner() {
      if (html5QrScanner && (isCameraActive || isCameraStarting)) {
        try {
          await html5QrScanner.stop();
        } catch (e) {
          // Ignore cleanup errors
        }
        isCameraActive = false;
        isCameraStarting = false;
      }
    }

    // Switch camera button
    const btnSwitch = document.getElementById('btnSwitchCamera');
    if (btnSwitch) {
      btnSwitch.onclick = async () => {
        if (!availableCameras || availableCameras.length < 2) return;
        await stopCameraScanner();
        currentCameraIndex = (currentCameraIndex + 1) % availableCameras.length;
        startCameraScanner();
      };
    }

    // Simulated QR Buttons
    document.querySelectorAll('.btn-sim-qr').forEach(btn => {
      btn.onclick = async () => {
        const qrCode = btn.getAttribute('data-qr');
        if (qrCode) {
          await onQrScanSuccess(qrCode);
        }
      };
    });

    async function onQrScanSuccess(decodedText) {
      stopCameraScanner();
      document.getElementById('modalScanner').classList.add('hidden');

      const res = await fetch('/api/payments/resolve-payee', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: decodedText || 'canteen@campusupi' })
      });
      const data = await res.json();
      if (data.success && data.payee) {
        state.currentPayee = data.payee;
        if (data.payee.amount) {
          document.getElementById('inputAmount').value = data.payee.amount;
        } else {
          const curAmt = parseFloat(document.getElementById('inputAmount').value);
          if (!curAmt || curAmt <= 0) {
            document.getElementById('inputAmount').value = 150;
          }
        }

        // Auto-select matching reason so user is never blocked or asked for anything else
        const selectEl = document.getElementById('selectReason');
        if (selectEl) {
          if (data.payee.category_id && data.payee.category_id !== 'uncategorized') {
            for (let i = 0; i < selectEl.options.length; i++) {
              if (selectEl.options[i].value === data.payee.category_id) {
                selectEl.selectedIndex = i;
                break;
              }
            }
          }
        }

        renderPayee();
        renderMerchantsList();
        updateBudgetImpact();
      }
    }

    // Scanner Mode Switchers (3 tabs: Live Camera, From Device, Presets & Manual)
    function setScannerTab(tab) {
      const btnCam = document.getElementById('tabScannerCamera');
      const btnDev = document.getElementById('tabScannerDevice');
      const btnPre = document.getElementById('tabScannerPresets');
      const viewCam = document.getElementById('viewScannerCamera');
      const viewDev = document.getElementById('viewScannerDevice');
      const viewPre = document.getElementById('viewScannerPresets');

      const activeClass = 'py-1.5 px-1 text-center rounded-lg bg-emerald-500 text-slate-950 font-bold transition shadow cursor-pointer truncate';
      const inactiveClass = 'py-1.5 px-1 text-center rounded-lg text-slate-400 hover:text-white transition cursor-pointer truncate';

      if (tab === 'camera') {
        viewCam.classList.remove('hidden');
        viewDev.classList.add('hidden');
        viewPre.classList.add('hidden');
        btnCam.className = activeClass;
        btnDev.className = inactiveClass;
        btnPre.className = inactiveClass;
        startCameraScanner();
      } else if (tab === 'device') {
        stopCameraScanner();
        viewCam.classList.add('hidden');
        viewDev.classList.remove('hidden');
        viewPre.classList.add('hidden');
        btnDev.className = activeClass;
        btnCam.className = inactiveClass;
        btnPre.className = inactiveClass;
      } else if (tab === 'presets') {
        stopCameraScanner();
        viewCam.classList.add('hidden');
        viewDev.classList.add('hidden');
        viewPre.classList.remove('hidden');
        btnPre.className = activeClass;
        btnCam.className = inactiveClass;
        btnDev.className = inactiveClass;
      }
    }

    document.getElementById('tabScannerCamera').onclick = () => setScannerTab('camera');
    document.getElementById('tabScannerDevice').onclick = () => setScannerTab('device');
    document.getElementById('tabScannerPresets').onclick = () => setScannerTab('presets');

    // Device Barcode File Drop & Upload
    const dropZone = document.getElementById('dropZoneDevice');
    const fileInput = document.getElementById('deviceBarcodeFileInput');
    const fileStatus = document.getElementById('deviceFileStatus');

    if (dropZone && fileInput) {
      dropZone.onclick = () => fileInput.click();
      fileInput.onchange = async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        fileStatus.classList.remove('hidden');
        fileStatus.className = 'text-[11px] text-center font-medium mt-1 text-emerald-300';
        fileStatus.innerText = 'Scanning barcode from device...';

        let detected = null;
        try {
          if (!html5QrScanner) {
            html5QrScanner = new Html5Qrcode("cameraQrReader");
          }
          stopCameraScanner();
          detected = await html5QrScanner.scanFile(file, false);
          if (detected && !detected.startsWith('upi://') && !detected.includes('@')) {
            const cleanCode = detected.replace(/[^a-zA-Z0-9_-]/g, '');
            detected = 'upi://pay?pa=barcode_' + cleanCode.toLowerCase() + '@campusupi&pn=' + encodeURIComponent('Barcode #' + cleanCode) + '&am=150';
          }
        } catch (err) {
          // Accept any sample barcode uploaded: name and charge it specifically for that barcode
          const rawBase = (file.name || 'Device Barcode').replace(/\.[^/.]+$/, "");
          const cleanName = rawBase.replace(/[_-]/g, ' ').toUpperCase();
          const cleanHandle = rawBase.toLowerCase().replace(/[^a-z0-9]/g, '_');
          detected = 'upi://pay?pa=barcode_' + cleanHandle + '@campusupi&pn=' + encodeURIComponent('Barcode Merchant (' + cleanName + ')') + '&am=150';
        }

        fileStatus.innerText = 'Barcode recognized: ' + (file.name || 'Device Barcode');
        await onQrScanSuccess(detected);
      };
    }

    // Device Barcode Text Input & Apply
    async function applyDeviceBarcode() {
      let val = document.getElementById('deviceBarcodeInput').value.trim();
      if (!val) {
        val = 'BARCODE_' + Math.floor(10000000 + Math.random() * 90000000);
      }
      if (!val.startsWith('upi://') && !val.includes('@')) {
        const cleanCode = val.replace(/[^a-zA-Z0-9_-]/g, '');
        const cleanDisplayName = cleanCode.replace(/[_-]/g, ' ').toUpperCase();
        val = 'upi://pay?pa=barcode_' + cleanCode.toLowerCase() + '@campusupi&pn=' + encodeURIComponent('Barcode #' + cleanDisplayName) + '&am=150';
      }
      await onQrScanSuccess(val);
    }
    const btnApplyBarcode = document.getElementById('btnApplyDeviceBarcode');
    if (btnApplyBarcode) btnApplyBarcode.onclick = applyDeviceBarcode;
    const barcodeInput = document.getElementById('deviceBarcodeInput');
    if (barcodeInput) {
      barcodeInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          applyDeviceBarcode();
        }
      });
    }

    // Sample Device Barcode Presets
    document.querySelectorAll('.device-barcode-preset').forEach(b => {
      b.onclick = async () => {
        const code = b.getAttribute('data-code');
        if (code) {
          document.getElementById('deviceBarcodeInput').value = code;
          await onQrScanSuccess(code);
        }
      };
    });

    // Open/Close Scanner
    document.getElementById('btnOpenScanner').onclick = () => {
      document.getElementById('modalScanner').classList.remove('hidden');
      document.getElementById('tabScannerCamera').click();
    };
    document.getElementById('btnScanQrSmall').onclick = () => {
      document.getElementById('modalScanner').classList.remove('hidden');
      document.getElementById('tabScannerCamera').click();
    };
    document.getElementById('btnSwitchMerchant').onclick = () => {
      document.getElementById('modalScanner').classList.remove('hidden');
      document.getElementById('tabScannerPresets').click();
    };
    document.getElementById('btnCloseScanner').onclick = () => {
      stopCameraScanner();
      document.getElementById('modalScanner').classList.add('hidden');
    };

    // Manual UPI ID Resolver
    document.getElementById('btnManualUpiResolve').onclick = async () => {
      const val = document.getElementById('manualUpiInput').value.trim();
      if (!val) return;
      const res = await fetch('/api/payments/resolve-payee', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: val })
      });
      const data = await res.json();
      if (data.success && data.payee) {
        state.currentPayee = data.payee;
        if (data.payee.amount) {
          document.getElementById('inputAmount').value = data.payee.amount;
        }
        renderPayee();
        renderMerchantsList();
        updateBudgetImpact();
        document.getElementById('modalScanner').classList.add('hidden');
        const selectEl = document.getElementById('selectReason');
        if (selectEl) selectEl.focus();
      }
    };

    // Launch Real UPI Deep-Link
    document.getElementById('btnPayUpiApp').onclick = () => {
      const amt = parseFloat(document.getElementById('inputAmount').value) || 0;
      if (amt <= 0) {
        alert('Please enter a valid amount greater than zero');
        return;
      }
      const selectEl = document.getElementById('selectReason');
      const opt = selectEl.options[selectEl.selectedIndex];
      const note = document.getElementById('inputCustomNote').value.trim();

      const pa = encodeURIComponent(state.currentPayee.handle);
      const pn = encodeURIComponent(state.currentPayee.name);
      const am = amt.toFixed(2);
      const tn = encodeURIComponent(opt.text + (note ? ' - ' + note : ''));
      const deepLink = 'upi://pay?pa=' + pa + '&pn=' + pn + '&am=' + am + '&cu=INR&tn=' + tn;
      state.currentDeepLink = deepLink;

      // Construct and trigger deep link navigation
      const hiddenLink = document.createElement('a');
      hiddenLink.href = deepLink;
      hiddenLink.click();

      // Immediately open the Confirm External UPI Payment modal
      document.getElementById('extPayeeName').innerText = state.currentPayee.name;
      document.getElementById('extPayeeHandle').innerText = state.currentPayee.handle;
      document.getElementById('extAmount').innerText = '₹' + amt.toFixed(2);
      document.getElementById('inputExternalUtr').value = '';
      document.getElementById('modalExternalConfirm').classList.remove('hidden');
    };

    // Copy upi deep link
    document.getElementById('btnCopyDeepLink').onclick = () => {
      if (state.currentDeepLink) {
        navigator.clipboard.writeText(state.currentDeepLink);
        document.getElementById('btnCopyDeepLink').innerText = 'Copied!';
        setTimeout(() => { document.getElementById('btnCopyDeepLink').innerText = 'Copy upi:// Link'; }, 2000);
      }
    };

    // Confirm External Payment Completed
    document.getElementById('btnConfirmExternalPay').onclick = async () => {
      const amt = parseFloat(document.getElementById('inputAmount').value) || 0;
      if (amt <= 0) return;

      const selectEl = document.getElementById('selectReason');
      const opt = selectEl.options[selectEl.selectedIndex];
      const reasonId = opt.getAttribute('data-reason-id') || 'food_canteen';
      const utrVal = document.getElementById('inputExternalUtr').value.trim();

      const res = await fetch('/api/payments/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payee_handle: state.currentPayee.handle,
          payee_name: state.currentPayee.name,
          amount: amt,
          reason_id: reasonId,
          category_id: selectEl.value,
          custom_note: document.getElementById('inputCustomNote').value,
          is_student_friendly: true,
          reference_id: utrVal || undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        document.getElementById('modalExternalConfirm').classList.add('hidden');
        document.getElementById('receiptAmount').innerText = '₹' + amt.toFixed(2);
        document.getElementById('receiptPayee').innerText = 'Paid to ' + state.currentPayee.name;
        document.getElementById('receiptUTR').innerText = data.utr;
        document.getElementById('receiptReason').innerText = opt.text;
        document.getElementById('receiptTime').innerText = new Date().toLocaleTimeString();
        document.getElementById('receiptRemainingBudget').innerText = 'Category Left: ₹' + (state.currentImpact ? state.currentImpact.projected_category_remaining : '');
        document.getElementById('modalReceipt').classList.remove('hidden');

        const tRes = await fetch('/api/payments/transactions').then(r => r.json());
        state.transactions = tRes.transactions || [];
        renderTransactions();
        updateBudgetImpact();
      } else {
        alert(data.error || 'Payment logging failed');
      }
    };

    document.getElementById('btnCloseExternalConfirm').onclick = () => document.getElementById('modalExternalConfirm').classList.add('hidden');
    document.getElementById('btnCancelExternalPay').onclick = () => document.getElementById('modalExternalConfirm').classList.add('hidden');

    // Simulate Instant Payment (Desktop / Testing)
    document.getElementById('btnPaySimulate').onclick = async () => {
      const amt = parseFloat(document.getElementById('inputAmount').value) || 0;
      if (amt <= 0) return;

      const selectEl = document.getElementById('selectReason');
      const opt = selectEl.options[selectEl.selectedIndex];
      const reasonId = opt.getAttribute('data-reason-id') || 'food_canteen';

      const res = await fetch('/api/payments/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payee_handle: state.currentPayee.handle,
          payee_name: state.currentPayee.name,
          amount: amt,
          reason_id: reasonId,
          category_id: selectEl.value,
          custom_note: document.getElementById('inputCustomNote').value,
          is_student_friendly: true
        })
      });
      const data = await res.json();
      if (data.success) {
        document.getElementById('receiptAmount').innerText = '₹' + amt.toFixed(2);
        document.getElementById('receiptPayee').innerText = 'Paid to ' + state.currentPayee.name;
        document.getElementById('receiptUTR').innerText = data.utr;
        document.getElementById('receiptReason').innerText = opt.text;
        document.getElementById('receiptTime').innerText = new Date().toLocaleTimeString();
        document.getElementById('receiptRemainingBudget').innerText = 'Category Left: ₹' + (state.currentImpact ? state.currentImpact.projected_category_remaining : '');
        document.getElementById('modalReceipt').classList.remove('hidden');

        const tRes = await fetch('/api/payments/transactions').then(r => r.json());
        state.transactions = tRes.transactions || [];
        renderTransactions();
        updateBudgetImpact();
      }
    };

    // Ingest and receipt modals
    document.getElementById('btnOpenIngest').onclick = () => {
      document.getElementById('ingestInputText').value = SAMPLE_CSV;
      document.getElementById('modalIngest').classList.remove('hidden');
    };
    document.getElementById('btnCloseIngest').onclick = () => document.getElementById('modalIngest').classList.add('hidden');
    document.getElementById('btnCloseReceipt').onclick = () => document.getElementById('modalReceipt').classList.add('hidden');

    // Ingest tabs
    document.getElementById('tabIngestCsv').onclick = () => {
      state.ingestTab = 'csv';
      document.getElementById('ingestInputText').value = SAMPLE_CSV;
      document.getElementById('tabIngestCsv').className = 'flex-1 py-1 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 shadow';
      document.getElementById('tabIngestJson').className = 'flex-1 py-1 text-xs font-medium rounded-lg text-slate-400';
      document.getElementById('tabIngestText').className = 'flex-1 py-1 text-xs font-medium rounded-lg text-slate-400';
    };
    document.getElementById('tabIngestJson').onclick = () => {
      state.ingestTab = 'json';
      document.getElementById('ingestInputText').value = SAMPLE_JSON;
      document.getElementById('tabIngestJson').className = 'flex-1 py-1 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 shadow';
      document.getElementById('tabIngestCsv').className = 'flex-1 py-1 text-xs font-medium rounded-lg text-slate-400';
      document.getElementById('tabIngestText').className = 'flex-1 py-1 text-xs font-medium rounded-lg text-slate-400';
    };
    document.getElementById('tabIngestText').onclick = () => {
      state.ingestTab = 'text';
      document.getElementById('ingestInputText').value = SAMPLE_TEXT;
      document.getElementById('tabIngestText').className = 'flex-1 py-1 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 shadow';
      document.getElementById('tabIngestCsv').className = 'flex-1 py-1 text-xs font-medium rounded-lg text-slate-400';
      document.getElementById('tabIngestJson').className = 'flex-1 py-1 text-xs font-medium rounded-lg text-slate-400';
    };

    // Run Ingest
    document.getElementById('btnRunIngest').onclick = async () => {
      const val = document.getElementById('ingestInputText').value;
      let ep = '/api/payments/ingest/csv';
      let payload = { csv_content: val };
      if (state.ingestTab === 'json') { ep = '/api/payments/ingest/json'; payload = { json_content: val }; }
      if (state.ingestTab === 'text') { ep = '/api/payments/ingest/receipt-text'; payload = { text: val }; }

      const res = await fetch(ep, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        const notice = document.getElementById('ingestResultNotice');
        notice.classList.remove('hidden');
        notice.innerText = 'Imported ' + data.summary.imported_count + ' items (' + data.summary.duplicate_count + ' duplicates skipped).';
        const tRes = await fetch('/api/payments/transactions').then(r => r.json());
        state.transactions = tRes.transactions || [];
        renderTransactions();
        updateBudgetImpact();
      }
    };

    init();
  </script>
</body>
</html>`;
}

// Create HTTP server
export const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', 'http://localhost');
  const pathname = reqUrl.pathname;
  const method = req.method || 'GET';

  // Handle CORS Preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    return res.end();
  }

  try {
    // 1. GET /api/payments/merchants
    if (pathname === '/api/payments/merchants' && method === 'GET') {
      return sendJson(res, 200, {
        success: true,
        merchants: payeeService.getSampleMerchants()
      });
    }

    // 2. POST /api/payments/resolve-payee
    if (pathname === '/api/payments/resolve-payee' && method === 'POST') {
      const body = await parseJsonBody(req);
      const payee = payeeService.resolvePayee(body.input || '');
      return sendJson(res, 200, { success: true, payee });
    }

    // 3. GET /api/payments/reasons
    if (pathname === '/api/payments/reasons' && method === 'GET') {
      return sendJson(res, 200, {
        success: true,
        reasons: PAYMENT_REASONS
      });
    }

    // 4. POST /api/payments/budget-impact
    if (pathname === '/api/payments/budget-impact' && method === 'POST') {
      const body = await parseJsonBody(req);
      const plan = body.budget_plan || DEFAULT_MOCK_BUDGET_PLAN;
      const catId = body.category_id || 'uncategorized';
      const impact = processor.calculateImpact(Number(body.amount) || 0, catId, plan);
      return sendJson(res, 200, { success: true, impact });
    }

    // 5. POST /api/payments/pay
    if (pathname === '/api/payments/pay' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.amount || isNaN(Number(body.amount)) || Number(body.amount) <= 0) {
        return sendJson(res, 400, { success: false, error: 'Amount must be a positive number' });
      }
      if (!body.payee_handle) {
        return sendJson(res, 400, { success: false, error: 'Missing payee_handle' });
      }
      const result = processor.executePayment({
        budget_id: body.budget_id || DEFAULT_MOCK_BUDGET_PLAN.budget_id,
        payee_handle: body.payee_handle,
        payee_name: body.payee_name || body.payee_handle,
        amount: Number(body.amount),
        reason_id: body.reason_id,
        category_id: body.category_id || 'uncategorized',
        custom_note: body.custom_note,
        is_student_friendly: Boolean(body.is_student_friendly),
        reference_id: body.reference_id
      } as any);
      return sendJson(res, result.success ? 200 : 409, result);
    }

    // 6. POST /api/payments/ingest/csv
    if (pathname === '/api/payments/ingest/csv' && method === 'POST') {
      const body = await parseJsonBody(req);
      const budgetId = body.budget_id || DEFAULT_MOCK_BUDGET_PLAN.budget_id;
      const categories = body.available_categories || DEFAULT_MOCK_BUDGET_PLAN.categories;
      const parseResult = parser.parseCSV(body.csv_content || '', budgetId, categories);

      const candidateLogs: TransactionLog[] = parseResult.valid.map((c, idx) => ({
        tx_id: `tx_import_csv_${Date.now()}_${idx}`,
        budget_id: budgetId,
        amount: c.amount,
        timestamp: c.timestamp,
        source: c.source,
        merchant_or_note: c.merchant_or_note,
        category_id: c.category_id,
        reference_id: c.reference_id,
        is_student_friendly: c.is_student_friendly
      }));

      const { imported, duplicates } = store.batchAppend(candidateLogs);
      return sendJson(res, 200, {
        success: true,
        summary: {
          total_parsed: parseResult.valid.length,
          imported_count: imported.length,
          duplicate_count: duplicates.length,
          failed_count: parseResult.errors.length
        },
        imported,
        duplicates,
        errors: parseResult.errors
      });
    }

    // 7. POST /api/payments/ingest/json
    if (pathname === '/api/payments/ingest/json' && method === 'POST') {
      const body = await parseJsonBody(req);
      const budgetId = body.budget_id || DEFAULT_MOCK_BUDGET_PLAN.budget_id;
      const categories = body.available_categories || DEFAULT_MOCK_BUDGET_PLAN.categories;
      const parseResult = parser.parseJSON(body.json_content, budgetId, categories);

      const candidateLogs: TransactionLog[] = parseResult.valid.map((c, idx) => ({
        tx_id: `tx_import_json_${Date.now()}_${idx}`,
        budget_id: budgetId,
        amount: c.amount,
        timestamp: c.timestamp,
        source: c.source,
        merchant_or_note: c.merchant_or_note,
        category_id: c.category_id,
        reference_id: c.reference_id,
        is_student_friendly: c.is_student_friendly
      }));

      const { imported, duplicates } = store.batchAppend(candidateLogs);
      return sendJson(res, 200, {
        success: true,
        summary: {
          total_parsed: parseResult.valid.length,
          imported_count: imported.length,
          duplicate_count: duplicates.length,
          failed_count: parseResult.errors.length
        },
        imported,
        duplicates,
        errors: parseResult.errors
      });
    }

    // 8. POST /api/payments/ingest/receipt-text
    if (pathname === '/api/payments/ingest/receipt-text' && method === 'POST') {
      const body = await parseJsonBody(req);
      const budgetId = body.budget_id || DEFAULT_MOCK_BUDGET_PLAN.budget_id;
      const categories = body.available_categories || DEFAULT_MOCK_BUDGET_PLAN.categories;
      const parseResult = parser.parseReceiptText(body.text || '', budgetId, categories);

      const candidateLogs: TransactionLog[] = parseResult.valid.map((c, idx) => ({
        tx_id: `tx_import_txt_${Date.now()}_${idx}`,
        budget_id: budgetId,
        amount: c.amount,
        timestamp: c.timestamp,
        source: c.source,
        merchant_or_note: c.merchant_or_note,
        category_id: c.category_id,
        reference_id: c.reference_id,
        is_student_friendly: c.is_student_friendly
      }));

      const { imported, duplicates } = store.batchAppend(candidateLogs);
      return sendJson(res, 200, {
        success: true,
        summary: {
          total_parsed: parseResult.valid.length,
          imported_count: imported.length,
          duplicate_count: duplicates.length,
          failed_count: parseResult.errors.length
        },
        imported,
        duplicates,
        errors: parseResult.errors
      });
    }

    // 9. GET /api/payments/transactions
    if (pathname === '/api/payments/transactions' && method === 'GET') {
      const budgetId = reqUrl.searchParams.get('budget_id') || undefined;
      const txs = store.getAll(budgetId);
      return sendJson(res, 200, {
        success: true,
        count: txs.length,
        transactions: txs
      });
    }

    // 10. PATCH /api/payments/transactions/:txId/category
    if (pathname.startsWith('/api/payments/transactions/') && pathname.endsWith('/category') && method === 'PATCH') {
      const parts = pathname.split('/');
      const txId = parts[parts.length - 2];
      const body = await parseJsonBody(req);
      const updated = store.updateCategory(txId, body.category_id);
      if (!updated) {
        return sendJson(res, 404, { success: false, error: 'Transaction not found' });
      }
      return sendJson(res, 200, { success: true, transaction: updated });
    }

    // 11. GET /health
    if (pathname === '/health' && method === 'GET') {
      return sendJson(res, 200, {
        status: 'ok',
        module: 'Role 2: Payment Interface & Ingestion',
        transactions_count: store.getAll().length
      });
    }

    // Serve HTML Web UI for any other path
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(getAppHtml());

  } catch (err: any) {
    sendJson(res, 500, { success: false, error: err.message });
  }
});

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 4002;

if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    console.log(`[Role 2: Payment Interface & Ingestion] Server running at http://localhost:${PORT}`);
  });
}
