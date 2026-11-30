import type { TransactionLog, TransactionSource, IngestionRawRow } from '../../../../shared/schemas/transaction.ts';
import type { BudgetCategory } from '../../../../shared/schemas/budget.ts';
import { AutoCategorizer } from './autoCategorizer.ts';

export interface ParsedCandidate {
  amount: number;
  timestamp: string; // ISO string
  source: TransactionSource;
  merchant_or_note: string;
  category_id: string;
  reference_id?: string;
  is_student_friendly?: boolean;
}

export interface ParseResult {
  valid: ParsedCandidate[];
  errors: Array<{ line?: number; raw: any; reason: string }>;
}

export class UPIParser {
  private categorizer: AutoCategorizer;

  constructor(categorizer?: AutoCategorizer) {
    this.categorizer = categorizer || new AutoCategorizer();
  }

  /**
   * Helper to clean amount string (removes currency symbols, commas, trailing Dr/Cr)
   */
  public cleanAmount(rawAmount: any): number | null {
    if (typeof rawAmount === 'number') {
      return isNaN(rawAmount) || rawAmount <= 0 ? null : rawAmount;
    }
    if (typeof rawAmount !== 'string') return null;

    // Remove ₹, Rs, INR, commas, whitespace
    const cleaned = rawAmount
      .replace(/[₹\$,]|Rs\.?|INR/gi, '')
      .replace(/[a-zA-Z]/g, '')
      .trim();

    const val = parseFloat(cleaned);
    return isNaN(val) || val <= 0 ? null : Math.round(val * 100) / 100;
  }

  /**
   * Helper to parse messy date strings into ISO format
   */
  public parseDate(rawDate?: string, rawTime?: string): string {
    if (!rawDate) return new Date().toISOString();
    try {
      const combined = rawTime ? `${rawDate.trim()} ${rawTime.trim()}` : rawDate.trim();
      const d = new Date(combined);
      if (!isNaN(d.getTime())) {
        return d.toISOString();
      }

      // Handle DD/MM/YYYY or DD-MM-YYYY
      const parts = rawDate.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
      if (parts) {
        const day = parseInt(parts[1], 10);
        const month = parseInt(parts[2], 10) - 1;
        const year = parseInt(parts[3], 10);
        const hours = parts[4] ? parseInt(parts[4], 10) : 12;
        const mins = parts[5] ? parseInt(parts[5], 10) : 0;
        const secs = parts[6] ? parseInt(parts[6], 10) : 0;
        const dateObj = new Date(Date.UTC(year, month, day, hours, mins, secs));
        if (!isNaN(dateObj.getTime())) {
          return dateObj.toISOString();
        }
      }
    } catch {
      // Fallback
    }
    return new Date().toISOString();
  }

  /**
   * Parses CSV string into structured transaction candidates
   */
  public parseCSV(
    csvContent: string,
    budgetId: string,
    availableCategories?: BudgetCategory[]
  ): ParseResult {
    const valid: ParsedCandidate[] = [];
    const errors: Array<{ line: number; raw: any; reason: string }> = [];

    if (!csvContent || csvContent.trim() === '') {
      return { valid, errors: [{ line: 0, raw: '', reason: 'Empty CSV content' }] };
    }

    const lines = csvContent.split(/\r?\n/).filter(line => line.trim().length > 0);
    if (lines.length === 0) {
      return { valid, errors: [{ line: 0, raw: '', reason: 'No rows found' }] };
    }

    // Inspect headers
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/['"]/g, ''));
    const isHeaderPresent = headers.some(h =>
      ['amount', 'date', 'merchant', 'description', 'note', 'upi ref', 'utr', 'ref'].includes(h)
    );

    const startIndex = isHeaderPresent ? 1 : 0;
    const colIndex = {
      date: headers.findIndex(h => h.includes('date') || h.includes('time')),
      amount: headers.findIndex(h => h.includes('amount') || h.includes('debit') || h.includes('paid')),
      merchant: headers.findIndex(h => h.includes('merchant') || h.includes('payee') || h.includes('description') || h.includes('note') || h.includes('to')),
      ref: headers.findIndex(h => h.includes('ref') || h.includes('utr') || h.includes('txid') || h.includes('txn'))
    };

    for (let i = startIndex; i < lines.length; i++) {
      const lineNum = i + 1;
      const row = lines[i];
      // Basic CSV field parser handling simple quotes
      const cells = row.split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));

      // basic empty line or line with only commas/spaces
      if (cells.length === 0 || cells.every(c => c === '')) {
        continue;
      }

      let dateStr = '';
      let amountVal: number | null = null;
      let merchantStr = '';
      let refStr = '';

      if (isHeaderPresent && colIndex.amount !== -1) {
        amountVal = this.cleanAmount(cells[colIndex.amount]);
        dateStr = colIndex.date !== -1 ? cells[colIndex.date] : '';
        merchantStr = colIndex.merchant !== -1 ? cells[colIndex.merchant] : '';
        refStr = colIndex.ref !== -1 ? cells[colIndex.ref] : '';
      } else {
        // Positional fallback: [Date, Amount, Merchant, Ref] or [Date, Merchant, Amount]
        if (cells.length >= 2) {
          // Find which cell has a valid amount
          const a1 = this.cleanAmount(cells[1]);
          const a2 = cells[2] ? this.cleanAmount(cells[2]) : null;
          if (a1 !== null) {
            dateStr = cells[0];
            amountVal = a1;
            merchantStr = cells[2] || 'UPI Transfer';
            refStr = cells[3] || '';
          } else if (a2 !== null) {
            dateStr = cells[0];
            merchantStr = cells[1];
            amountVal = a2;
            refStr = cells[3] || '';
          }
        }
      }

      if (!amountVal) {
        errors.push({ line: lineNum, raw: row, reason: 'Missing or invalid amount' });
        continue;
      }

      const safeMerchant = merchantStr.trim() || 'UPI Transfer';
      const categoryMatch = this.categorizer.categorize(safeMerchant, availableCategories);

      valid.push({
        amount: amountVal,
        timestamp: this.parseDate(dateStr),
        source: 'upi_import',
        merchant_or_note: safeMerchant,
        category_id: categoryMatch.categoryId,
        reference_id: refStr.trim() || undefined
      });
    }

    return { valid, errors };
  }

  /**
   * Parses JSON array payload
   */
  public parseJSON(
    jsonContent: string | object[],
    budgetId: string,
    availableCategories?: BudgetCategory[]
  ): ParseResult {
    const valid: ParsedCandidate[] = [];
    const errors: Array<{ raw: any; reason: string }> = [];

    let data: any[];
    if (typeof jsonContent === 'string') {
      try {
        data = JSON.parse(jsonContent);
      } catch (err: any) {
        return { valid, errors: [{ raw: jsonContent, reason: `Invalid JSON syntax: ${err.message}` }] };
      }
    } else {
      data = jsonContent;
    }

    if (!Array.isArray(data)) {
      data = [data];
    }

    for (const item of data) {
      if (!item || typeof item !== 'object') {
        errors.push({ raw: item, reason: 'Entry is not an object' });
        continue;
      }

      const amountVal = this.cleanAmount(item.amount || item.amt || item.debit);
      if (!amountVal) {
        errors.push({ raw: item, reason: 'Missing or invalid amount' });
        continue;
      }

      const merchantStr = String(item.merchant || item.merchant_or_note || item.payee || item.description || item.note || 'UPI Transfer');
      const refStr = item.reference_id || item.ref || item.upi_ref || item.utr || item.tx_id;
      const dateStr = item.timestamp || item.date || item.time;

      const categoryMatch = this.categorizer.categorize(merchantStr, availableCategories);

      valid.push({
        amount: amountVal,
        timestamp: this.parseDate(dateStr),
        source: (item.source as TransactionSource) || 'upi_import',
        merchant_or_note: merchantStr,
        category_id: item.category_id || categoryMatch.categoryId,
        reference_id: refStr ? String(refStr) : undefined,
        is_student_friendly: Boolean(item.is_student_friendly)
      });
    }

    return { valid, errors };
  }

  /**
   * Parses raw receipt text / SMS notification strings
   * Examples:
   * "Paid Rs. 140 to Campus Canteen on 28-Nov-2026. UPI Ref 410928192384"
   * "Sent INR 80 to Chai Point on 29/11/2026 Ref: 987654321012"
   * "Debited INR 450.00 to Delhi Metro. UTR: 112233445566"
   */
  public parseReceiptText(
    text: string,
    budgetId: string,
    availableCategories?: BudgetCategory[]
  ): ParseResult {
    const valid: ParsedCandidate[] = [];
    const errors: Array<{ raw: any; reason: string }> = [];

    if (!text || text.trim() === '') {
      return { valid, errors: [{ raw: '', reason: 'Empty receipt text' }] };
    }

    // Split multiple lines or SMS entries by newline
    const snippets = text.split(/\r?\n+/).filter(s => s.trim().length > 0);

    for (const snippet of snippets) {
      // 1. Extract amount
      const amountMatch = snippet.match(/(?:Rs\.?|INR|₹|paid|debited)\s*([\d,]+(?:\.\d{1,2})?)/i) ||
                          snippet.match(/([\d,]+(?:\.\d{1,2})?)\s*(?:debited|paid|Rs|INR)/i);
      
      const amountVal = amountMatch ? this.cleanAmount(amountMatch[1]) : null;
      if (!amountVal) {
        errors.push({ raw: snippet, reason: 'Could not extract payment amount from receipt snippet' });
        continue;
      }

      // 2. Extract merchant ("to <merchant>" or "at <merchant>")
      let merchantStr = 'UPI Transfer';
      const merchantMatch = snippet.match(/(?:paid\s+to|sent\s+to|to|at)\s+([A-Za-z0-9\s&'-]+?)(?:\s+(?:on|for|via|ref|upi|utr|\.))/i);
      if (merchantMatch && merchantMatch[1]) {
        merchantStr = merchantMatch[1].trim();
      }

      // 3. Extract Ref/UTR
      let refStr: string | undefined = undefined;
      const refMatch = snippet.match(/(?:UPI\s*Ref|UTR|Ref\s*No|Txn\s*ID)[:\s#]*([A-Za-z0-9]+)/i);
      if (refMatch && refMatch[1]) {
        refStr = refMatch[1].trim();
      }

      // 4. Extract Date
      const dateMatch = snippet.match(/(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/);
      const dateStr = dateMatch ? dateMatch[1] : undefined;

      const categoryMatch = this.categorizer.categorize(merchantStr, availableCategories);

      valid.push({
        amount: amountVal,
        timestamp: this.parseDate(dateStr),
        source: 'external_report',
        merchant_or_note: merchantStr,
        category_id: categoryMatch.categoryId,
        reference_id: refStr
      });
    }

    return { valid, errors };
  }
}
