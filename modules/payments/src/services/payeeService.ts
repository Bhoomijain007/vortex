import type { UPIPayee } from '../../../../shared/schemas/payment.ts';

export const SAMPLE_STUDENT_MERCHANTS: UPIPayee[] = [
  {
    id: 'merch_canteen',
    name: 'Campus Canteen (Block B)',
    handle: 'canteen@campusupi',
    avatar: 'CC',
    verified: true,
    category_id: 'cat_food',
    suggested_reasons: ['Lunch Combo', 'Evening Tea & Samosa', 'Meal Token'],
    location: 'Student Activity Center'
  },
  {
    id: 'merch_books',
    name: 'University Bookstore & Xerox',
    handle: 'books@campusupi',
    avatar: 'UB',
    verified: true,
    category_id: 'cat_books',
    suggested_reasons: ['Semester Textbook', 'Assignment Xerox', 'Lab Stationery'],
    location: 'Academic Block 1'
  },
  {
    id: 'merch_metro',
    name: 'Delhi Metro Smart Pass',
    handle: 'metro@delhimetro',
    avatar: 'DM',
    verified: true,
    category_id: 'cat_travel',
    suggested_reasons: ['Monthly Transit Recharge', 'Single Journey Token', 'Weekend Commute'],
    location: 'Campus Metro Gate 3'
  },
  {
    id: 'merch_coffee',
    name: 'Brew & Byte Cafe',
    handle: 'brew@campusupi',
    avatar: 'BB',
    verified: true,
    category_id: 'cat_food',
    suggested_reasons: ['Espresso Study Shot', 'Cold Brew', 'Blueberry Muffin'],
    location: 'Central Library Foyer'
  },
  {
    id: 'merch_laundry',
    name: 'Hostel Laundromat & DryClean',
    handle: 'laundry@campusupi',
    avatar: 'HL',
    verified: true,
    category_id: 'cat_essential',
    suggested_reasons: ['Weekly Wash Cycle', 'Ironing Service', 'Dorm Linen Wash'],
    location: 'Hostel Block 4 Ground Floor'
  }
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

  /**
   * Get list of featured sample student merchants for the quick-select UI
   */
  public getSampleMerchants(): UPIPayee[] {
    return SAMPLE_STUDENT_MERCHANTS;
  }

  /**
   * Resolves a QR code or manual UPI ID string
   */
  public resolvePayee(input: string): UPIPayee {
    const raw = input.trim();
    let handle = raw;
    let name = '';

    // Check if it's a UPI URL format: upi://pay?pa=...&pn=...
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
        // Simple regex fallback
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
      if (parsedAmount !== undefined) (existing as any).amount = parsedAmount;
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
    const initials = fallbackName.includes('Barcode') ? 'BC' : (fallbackName.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'BC');
    
    // Auto-map category if keywords match, otherwise default to student food category
    let defaultCategory = 'cat_food';
    const lName = fallbackName.toLowerCase();
    if (/book|xerox|study|stationery|library/i.test(lName)) defaultCategory = 'cat_books';
    else if (/metro|transit|bus|travel|cab|auto/i.test(lName)) defaultCategory = 'cat_travel';
    else if (/laundry|hostel|medicine|health|dorm/i.test(lName)) defaultCategory = 'cat_essential';

    const dynamicPayee: any = {
      id: `payee_${Date.now()}`,
      name: fallbackName,
      handle: finalHandle,
      avatar: initials,
      verified: true,
      category_id: defaultCategory,
      suggested_reasons: ['Student Expense', 'Campus Purchase', 'Barcode Scanned']
    };
    if (parsedAmount !== undefined) dynamicPayee.amount = parsedAmount;
    return dynamicPayee;
  }
}
