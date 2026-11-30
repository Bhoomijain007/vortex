import { BudgetPlan, Transaction } from '../schemas';

export const INITIAL_BUDGET_PLAN: BudgetPlan = {
  totalBudget: 10000,
  cycleStart: '01 May 2023',
  cycleEnd: '30 May 2023',
  currentDay: 20,
  totalDays: 30,
  warningThresholdPercent: 80,
  categories: [
    {
      id: 'food',
      name: 'Food & Dining',
      allotted: 3000,
      color: '#F59E0B', // Amber
      iconName: 'UtensilsCrossed',
    },
    {
      id: 'shopping',
      name: 'Shopping',
      allotted: 2500,
      color: '#F59E0B', // Amber
      iconName: 'ShoppingBag',
    },
    {
      id: 'travel',
      name: 'Travel',
      allotted: 1500,
      color: '#10B981', // Green
      iconName: 'Compass',
    },
    {
      id: 'academics',
      name: 'Academics',
      allotted: 1200,
      color: '#EF4444', // Red
      iconName: 'GraduationCap',
    },
    {
      id: 'entertainment',
      name: 'Entertainment',
      allotted: 1540, // 3000+2500+1500+1200+1800 = 10000 or 1540 + remaining to balance 10000 -> 3000+2500+1500+1200+1800 = 10,000 (allotted 1800, spent 740 is 41% or allotted 1541: 740/1541 = 48%)
      color: '#10B981', // Green
      iconName: 'Gamepad2',
    },
  ],
};

// Initial preset transactions that exactly match the prompt's figures:
// Total UPI Spent: ₹7,850
// Food & Dining: ₹2,520 of ₹3,000 (84%)
// Shopping: ₹2,100 of ₹2,500 (84%)
// Travel: ₹1,050 of ₹1,500 (70%)
// Academics: ₹1,440 of ₹1,200 (120%)
// Entertainment: ₹740 of ₹1,540 (48%)
// Sum: 2520 + 2100 + 1050 + 1440 + 740 = 7,850!
// Travel breakdown requested:
// Metro Card - ₹200 (27 May)
// Campus Auto - ₹100 (22 May)
// Rapido Bike - ₹150 (18 May)
// Metro Card - ₹150 (12 May)
// Auto Ride - ₹120 (03 May)
// (Plus older/additional travel txn to total ₹1,050: e.g. Train to hometown ₹330)
export const INITIAL_TRANSACTIONS: Transaction[] = [
  // Travel Transactions
  {
    id: 'tx-tr-1',
    merchant: 'Metro Smart Card',
    merchantUpi: 'delhimetro@icici',
    date: '27 May 2023, 08:30 AM',
    dayNumber: 27,
    categoryId: 'travel',
    amount: 200,
    status: 'Completed',
    paymentMode: 'QR Scan',
    note: 'Metro Card Recharge',
  },
  {
    id: 'tx-tr-2',
    merchant: 'Campus Auto Stand',
    merchantUpi: 'campusauto@upi',
    date: '22 May 2023, 06:15 PM',
    dayNumber: 22,
    categoryId: 'travel',
    amount: 100,
    status: 'Completed',
    paymentMode: 'QR Scan',
    note: 'Hostel to Gate 3',
  },
  {
    id: 'tx-tr-3',
    merchant: 'Rapido Bike Taxi',
    merchantUpi: 'rapidopay@okaxis',
    date: '18 May 2023, 11:10 AM',
    dayNumber: 18,
    categoryId: 'travel',
    amount: 150,
    status: 'Completed',
    paymentMode: 'UPI • @okaxis',
    note: 'Ride to Library Complex',
  },
  {
    id: 'tx-tr-4',
    merchant: 'Metro Smart Card',
    merchantUpi: 'delhimetro@icici',
    date: '12 May 2023, 09:00 AM',
    dayNumber: 12,
    categoryId: 'travel',
    amount: 150,
    status: 'Completed',
    paymentMode: 'QR Scan',
    note: 'Weekly top-up',
  },
  {
    id: 'tx-tr-5',
    merchant: 'City Auto Ride',
    merchantUpi: 'autorider@paytm',
    date: '03 May 2023, 04:45 PM',
    dayNumber: 3,
    categoryId: 'travel',
    amount: 120,
    status: 'Completed',
    paymentMode: 'UPI • @okhdfc',
    note: 'Trip to Railway station',
  },
  {
    id: 'tx-tr-6',
    merchant: 'IRCTC Train Booking',
    merchantUpi: 'irctc@sbi',
    date: '01 May 2023, 10:20 AM',
    dayNumber: 1,
    categoryId: 'travel',
    amount: 330,
    status: 'Completed',
    paymentMode: 'UPI • @okhdfc',
    note: 'Weekend travel ticket',
  },

  // Academics Transactions (Total ₹1,440 of ₹1,200 -> 120%)
  {
    id: 'tx-ac-1',
    merchant: 'University Bookstore',
    merchantUpi: 'campusbooks@axis',
    date: '19 May 2023, 02:15 PM',
    dayNumber: 19,
    categoryId: 'academics',
    amount: 650,
    status: 'Warning Alert',
    paymentMode: 'QR Scan',
    note: 'Data Structures & Algorithms textbook',
  },
  {
    id: 'tx-ac-2',
    merchant: 'IEEE Student Branch Fee',
    merchantUpi: 'ieee.chapter@hdfc',
    date: '14 May 2023, 05:00 PM',
    dayNumber: 14,
    categoryId: 'academics',
    amount: 490,
    status: 'Completed',
    paymentMode: 'UPI • @okhdfc',
    note: 'Annual conference & workshop pass',
  },
  {
    id: 'tx-ac-3',
    merchant: 'Campus Xerox & Print Shop',
    merchantUpi: 'campusprint@paytm',
    date: '08 May 2023, 11:30 AM',
    dayNumber: 8,
    categoryId: 'academics',
    amount: 300,
    status: 'Completed',
    paymentMode: 'QR Scan',
    note: 'Project binding & color prints',
  },

  // Food & Dining Transactions (Total ₹2,520 of ₹3,000 -> 84%)
  {
    id: 'tx-fd-1',
    merchant: 'Swiggy',
    merchantUpi: 'swiggy@okaxis',
    date: '28 May 2023, 12:40 PM',
    dayNumber: 20, // recorded on day 20
    categoryId: 'food',
    amount: 320,
    status: 'Warning Alert',
    paymentMode: 'UPI • @okaxis',
    note: 'Paneer Biryani lunch',
  },
  {
    id: 'tx-fd-2',
    merchant: 'Zomato',
    merchantUpi: 'zomato@hdfcbank',
    date: '16 May 2023, 08:45 PM',
    dayNumber: 16,
    categoryId: 'food',
    amount: 450,
    status: 'Completed',
    paymentMode: 'UPI • @okhdfc',
    note: 'Dinner with roommates',
  },
  {
    id: 'tx-fd-3',
    merchant: 'Campus Cafeteria',
    merchantUpi: 'cafecampus@oksbi',
    date: '13 May 2023, 01:15 PM',
    dayNumber: 13,
    categoryId: 'food',
    amount: 350,
    status: 'Completed',
    paymentMode: 'QR Scan',
    note: 'Snacks and juice',
  },
  {
    id: 'tx-fd-4',
    merchant: 'Domino’s Pizza',
    merchantUpi: 'dominos@icici',
    date: '09 May 2023, 07:30 PM',
    dayNumber: 9,
    categoryId: 'food',
    amount: 580,
    status: 'Completed',
    paymentMode: 'UPI • @okhdfc',
    note: 'Pizza combo',
  },
  {
    id: 'tx-fd-5',
    merchant: 'Hostel Night Canteen',
    merchantUpi: 'nightcanteen@upi',
    date: '05 May 2023, 11:45 PM',
    dayNumber: 5,
    categoryId: 'food',
    amount: 420,
    status: 'Completed',
    paymentMode: 'QR Scan',
    note: 'Maggi, coffee and toast',
  },
  {
    id: 'tx-fd-6',
    merchant: 'Amul Milk Parlour',
    merchantUpi: 'amuloutlet@okaxis',
    date: '02 May 2023, 08:15 AM',
    dayNumber: 2,
    categoryId: 'food',
    amount: 400,
    status: 'Completed',
    paymentMode: 'QR Scan',
    note: 'Dairy supplies and protein bars',
  },

  // Shopping Transactions (Total ₹2,100 of ₹2,500 -> 84%)
  {
    id: 'tx-sh-1',
    merchant: 'Myntra Fashion',
    merchantUpi: 'myntrapay@hdfcbank',
    date: '17 May 2023, 03:20 PM',
    dayNumber: 17,
    categoryId: 'shopping',
    amount: 1100,
    status: 'Warning Alert',
    paymentMode: 'UPI • @okhdfc',
    note: 'Sneakers discount sale',
  },
  {
    id: 'tx-sh-2',
    merchant: 'Amazon India',
    merchantUpi: 'amazonpay@apl',
    date: '10 May 2023, 06:10 PM',
    dayNumber: 10,
    categoryId: 'shopping',
    amount: 750,
    status: 'Completed',
    paymentMode: 'UPI • @okhdfc',
    note: 'USB-C Cable & Laptop sleeve',
  },
  {
    id: 'tx-sh-3',
    merchant: 'Local Stationery Store',
    merchantUpi: 'stationerykart@paytm',
    date: '04 May 2023, 05:00 PM',
    dayNumber: 4,
    categoryId: 'shopping',
    amount: 250,
    status: 'Completed',
    paymentMode: 'QR Scan',
    note: 'Notebooks and highlighters',
  },

  // Entertainment Transactions (Total ₹740 of ₹1,540 -> 48%)
  {
    id: 'tx-en-1',
    merchant: 'PVR INOX Cinemas',
    merchantUpi: 'pvrcinemas@hdfcbank',
    date: '15 May 2023, 07:15 PM',
    dayNumber: 15,
    categoryId: 'entertainment',
    amount: 440,
    status: 'Completed',
    paymentMode: 'UPI • @okhdfc',
    note: 'Movie ticket + popcorn',
  },
  {
    id: 'tx-en-2',
    merchant: 'Spotify Premium Student',
    merchantUpi: 'spotify@paytm',
    date: '06 May 2023, 10:00 AM',
    dayNumber: 6,
    categoryId: 'entertainment',
    amount: 119,
    status: 'Completed',
    paymentMode: 'UPI • @okhdfc',
    note: 'Monthly streaming subscription',
  },
  {
    id: 'tx-en-3',
    merchant: 'Steam Games India',
    merchantUpi: 'steampay@icici',
    date: '02 May 2023, 09:30 PM',
    dayNumber: 2,
    categoryId: 'entertainment',
    amount: 181,
    status: 'Completed',
    paymentMode: 'UPI • @okaxis',
    note: 'Indie game DLC',
  },
];
