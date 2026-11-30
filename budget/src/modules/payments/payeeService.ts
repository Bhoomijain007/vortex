// Role 2 — PayeeService (integrated from vortex/modules/payments)
// Import paths fixed for budget/src layout

import type { UPIPayee } from '../../shared/schemas/payment';

export const SAMPLE_STUDENT_MERCHANTS: UPIPayee[] = [
  {
    id: 'merch_canteen',
    name: 'Campus Canteen (Block B)',
    handle: 'canteen@campusupi',
    avatar: 'CC',
    verified: true,
    category_id: 'cat_food',
    suggested_reasons: ['Lunch Combo', 'Evening Tea & Samosa', 'Meal Token'],
    location: 'Student Activity Center',
    amount: 150,
  },
  {
    id: 'merch_books',
    name: 'University Bookstore & Xerox',
    handle: 'books@campusupi',
    avatar: 'UB',
    verified: true,
    category_id: 'cat_books',
    suggested_reasons: ['Lab Manual', 'Textbook Xerox', 'Stationery Purchase'],
    location: 'Academic Block Ground Floor',
    amount: 350,
  },
  {
    id: 'merch_metro',
    name: 'Delhi Metro Smart Card',
    handle: 'delhimetro@icici',
    avatar: 'DM',
    verified: true,
    category_id: 'cat_travel',
    suggested_reasons: ['Metro Card Top-Up', 'Station Token', 'Weekly Pass'],
    location: 'Metro Station',
    amount: 200,
  },
  {
    id: 'merch_swiggy',
    name: 'Swiggy Food Delivery',
    handle: 'swiggy@okaxis',
    avatar: 'SW',
    verified: true,
    category_id: 'cat_food',
    suggested_reasons: ['Dinner Delivery', 'Lunch Order', 'Snack Delivery'],
    location: 'Online',
    amount: 280,
  },
  {
    id: 'merch_xerox',
    name: 'Campus Xerox & Print Center',
    handle: 'xerox@campusupi',
    avatar: 'XP',
    verified: true,
    category_id: 'cat_books',
    suggested_reasons: ['Assignment Printout', 'Notes Xerox', 'Lab Report Print'],
    location: 'Near Main Gate',
    amount: 60,
  },
  {
    id: 'merch_hostel',
    name: 'Hostel Maintenance Office',
    handle: 'hostel@campusupi',
    avatar: 'HM',
    verified: true,
    category_id: 'cat_utilities',
    suggested_reasons: ['Laundry Tokens', 'Room Maintenance', 'Utility Payment'],
    location: 'Admin Block',
    amount: 500,
  },
  {
    id: 'merch_zomato',
    name: 'Zomato Food',
    handle: 'zomato@icici',
    avatar: 'ZO',
    verified: true,
    category_id: 'cat_food',
    suggested_reasons: ['Food Order', 'Weekend Treat', 'Group Order'],
    location: 'Online',
    amount: 240,
  },
  {
    id: 'merch_pvr',
    name: 'PVR INOX Cinemas',
    handle: 'pvrcinemas@hdfcbank',
    avatar: 'PV',
    verified: true,
    category_id: 'cat_leisure',
    suggested_reasons: ['Movie Ticket', 'Weekend Movie', 'Group Outing'],
    location: 'Mall',
    amount: 350,
  },
];

export class PayeeService {
  private payees: Map<string, UPIPayee> = new Map();

  constructor() {
    for (const m of SAMPLE_STUDENT_MERCHANTS) {
      this.payees.set(m.handle.toLowerCase(), m);
      this.payees.set(m.id.toLowerCase(), m);
      const slug = m.id.replace('merch_', '').toLowerCase();
      this.payees.set(slug, m);
      this.payees.set(`barcode_${slug}`, m);
      this.payees.set(`barcode:${slug}`, m);
    }
  }

  public getSampleMerchants(): UPIPayee[] {
    return SAMPLE_STUDENT_MERCHANTS;
  }

  public resolvePayee(input: string): UPIPayee {
    const raw = input.trim();
    let handle = raw;
    let name = '';

    // Check if it's a UPI URL format: upi://pay?pa=...&pn=...&am=...
    let parsedAmount: number | undefined = undefined;
    const lowerRaw = raw.toLowerCase();
    if (lowerRaw.startsWith('upi://pay')) {
      try {
        const url = new URL(raw);
        let pa: string | null = null;
        let pn: string | null = null;
        let am: string | null = null;
        url.searchParams.forEach((val, key) => {
          const lKey = key.toLowerCase();
          if (lKey === 'pa') pa = val;
          if (lKey === 'pn') pn = val;
          if (lKey === 'am') am = val;
        });
        if (pa) handle = pa;
        if (pn) name = decodeURIComponent(pn);
        if (am && !isNaN(parseFloat(am))) parsedAmount = parseFloat(am);
      } catch {
        // Regex fallback
        const paMatch = raw.match(/[?&]pa=([^&]+)/i);
        const pnMatch = raw.match(/[?&]pn=([^&]+)/i);
        const amMatch = raw.match(/[?&]am=([^&]+)/i);
        if (paMatch) handle = paMatch[1];
        if (pnMatch) name = decodeURIComponent(pnMatch[1]);
        if (amMatch && !isNaN(parseFloat(amMatch[1]))) parsedAmount = parseFloat(amMatch[1]);
      }
    }

    const cleanHandle = handle.toLowerCase();

    // Check known payees
    if (this.payees.has(cleanHandle)) {
      const existing = { ...this.payees.get(cleanHandle)! };
      if (parsedAmount !== undefined) existing.amount = parsedAmount;
      if (name) existing.name = name;
      return existing;
    }

    // Dynamic resolution for arbitrary UPI ID or Barcode
    const finalHandle = cleanHandle.includes('@') ? cleanHandle : `${cleanHandle}@campusupi`;
    let fallbackName = name;
    if (!fallbackName) {
      const prefix = cleanHandle.includes('@') ? cleanHandle.split('@')[0] : cleanHandle;
      if (/^\d+$/.test(prefix) || prefix.startsWith('barcode')) {
        const barcodeId = prefix.replace(/^barcode_?/, '').replace(/[_-]/g, ' ').toUpperCase();
        fallbackName = `Barcode #${barcodeId}`;
      } else {
        fallbackName = prefix.replace(/[._-]/g, ' ').toUpperCase();
      }
    }
    const initials = fallbackName.includes('Barcode')
      ? 'BC'
      : (fallbackName.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'BC');

    // Auto-map category if keywords match
    let defaultCategory = 'cat_food';
    const lName = fallbackName.toLowerCase();
    if (/book|xerox|study|stationery|library|academic/i.test(lName)) defaultCategory = 'cat_books';
    else if (/metro|transit|bus|travel|cab|auto|rail/i.test(lName)) defaultCategory = 'cat_travel';
    else if (/laundry|hostel|medicine|health|dorm|utility/i.test(lName)) defaultCategory = 'cat_utilities';
    else if (/movie|cinema|pvr|game|leisure|mall/i.test(lName)) defaultCategory = 'cat_leisure';
    else if (/cloth|dress|hoodie|fashion|shopping/i.test(lName)) defaultCategory = 'cat_leisure';

    const dynamicPayee: UPIPayee = {
      id: `payee_${Date.now()}`,
      name: fallbackName,
      handle: finalHandle,
      avatar: initials,
      verified: true,
      category_id: defaultCategory,
      suggested_reasons: ['Student Expense', 'Campus Purchase', 'Barcode Scanned'],
      amount: parsedAmount,
    };
    return dynamicPayee;
  }
}

export const defaultPayeeService = new PayeeService();
export const resolvePayee = (input: string): UPIPayee => defaultPayeeService.resolvePayee(input);
