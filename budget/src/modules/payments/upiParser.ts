// Role 2 — UPI Parser (integrated from vortex/modules/payments)
// Import paths fixed for budget/src layout

import type { TransactionLog, TransactionSource, IngestionRawRow } from '../../shared/schemas/transaction';
import { AutoCategorizer } from './autoCategorizer';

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
  private categorizer = new AutoCategorizer();

  parseCSV(rawCSV: string): ParseResult {
    const lines = rawCSV.trim().split('\n');
    const valid: ParsedCandidate[] = [];
    const errors: ParseResult['errors'] = [];

    if (lines.length < 2) {
      return { valid, errors: [{ raw: rawCSV, reason: 'CSV must have header + at least one data row' }] };
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const dateIdx = headers.findIndex(h => h === 'date');
    const amtIdx = headers.findIndex(h => h === 'amount');
    const merchantIdx = headers.findIndex(h => ['merchant', 'description', 'note'].includes(h));
    const refIdx = headers.findIndex(h => ['ref', 'reference', 'utr'].includes(h));

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const cols = line.split(',').map(c => c.trim());
      const amountStr = amtIdx >= 0 ? cols[amtIdx] : undefined;
      const amount = amountStr ? parseFloat(amountStr) : NaN;

      if (isNaN(amount) || amount <= 0) {
        errors.push({ line: i + 1, raw: line, reason: 'Invalid or missing amount' });
        continue;
      }

      const dateStr = dateIdx >= 0 ? cols[dateIdx] : new Date().toISOString().slice(0, 10);
      const merchantStr = merchantIdx >= 0 ? cols[merchantIdx] : `Import row ${i}`;
      const refStr = refIdx >= 0 ? cols[refIdx] : undefined;
      const categoryId = this.categorizer.categorize(merchantStr);

      valid.push({
        amount,
        timestamp: new Date(dateStr).toISOString(),
        source: 'upi_import',
        merchant_or_note: merchantStr,
        category_id: categoryId,
        reference_id: refStr,
        is_student_friendly: ['cat_food', 'cat_books', 'cat_travel'].includes(categoryId),
      });
    }

    return { valid, errors };
  }

  parseJSON(rawJSON: string): ParseResult {
    const valid: ParsedCandidate[] = [];
    const errors: ParseResult['errors'] = [];

    try {
      const data: IngestionRawRow[] = JSON.parse(rawJSON);
      if (!Array.isArray(data)) throw new Error('Expected array');

      for (const row of data) {
        const amount = typeof row.Amount === 'string' ? parseFloat(row.Amount) : (row.Amount as number);
        if (!amount || isNaN(amount) || amount <= 0) {
          errors.push({ raw: row, reason: 'Invalid or missing Amount' });
          continue;
        }
        const merchantStr = (row.Merchant as string) || (row.Description as string) || 'Unknown';
        const dateStr = (row.Date as string) || new Date().toISOString().slice(0, 10);
        const refStr = row.Ref as string | undefined;
        const categoryId = this.categorizer.categorize(merchantStr);

        valid.push({
          amount,
          timestamp: new Date(dateStr).toISOString(),
          source: 'upi_import',
          merchant_or_note: merchantStr,
          category_id: categoryId,
          reference_id: refStr,
          is_student_friendly: ['cat_food', 'cat_books', 'cat_travel'].includes(categoryId),
        });
      }
    } catch (e) {
      errors.push({ raw: rawJSON.slice(0, 100), reason: 'Invalid JSON: ' + (e as Error).message });
    }

    return { valid, errors };
  }

  parseSMSText(rawText: string): ParseResult {
    const valid: ParsedCandidate[] = [];
    const errors: ParseResult['errors'] = [];
    const lines = rawText.trim().split('\n');

    for (const line of lines) {
      if (!line.trim()) continue;
      // Match common SMS patterns: "debited Rs.X" or "paid Rs X" or "₹X to Merchant"
      const amtMatch = line.match(/(?:Rs\.?\s*|₹\s*)(\d+(?:\.\d{1,2})?)/i);
      const amount = amtMatch ? parseFloat(amtMatch[1]) : NaN;

      if (isNaN(amount) || amount <= 0) {
        errors.push({ raw: line, reason: 'Could not extract amount from SMS' });
        continue;
      }

      // Extract merchant hint from "to X" or "at X"
      const merchantMatch = line.match(/(?:to|at|for)\s+([A-Za-z0-9\s&]+?)(?:\s+on|\s+via|\s+ref|$)/i);
      const merchantStr = merchantMatch ? merchantMatch[1].trim() : 'SMS Import';
      const refMatch = line.match(/(?:ref|utr|txn)[\s:]*([A-Z0-9]{8,20})/i);
      const categoryId = this.categorizer.categorize(merchantStr);

      valid.push({
        amount,
        timestamp: new Date().toISOString(),
        source: 'upi_import',
        merchant_or_note: merchantStr,
        category_id: categoryId,
        reference_id: refMatch ? refMatch[1] : undefined,
        is_student_friendly: ['cat_food', 'cat_books', 'cat_travel'].includes(categoryId),
      });
    }

    return { valid, errors };
  }

  /**
   * Deduplicate by reference_id — if reference already exists in knownRefs, skip.
   */
  deduplicate(candidates: ParsedCandidate[], knownRefs: Set<string>): {
    imported: TransactionLog[];
    duplicateCount: number;
    failedCount: number;
  } {
    const imported: TransactionLog[] = [];
    let duplicateCount = 0;

    for (const c of candidates) {
      if (c.reference_id && knownRefs.has(c.reference_id)) {
        duplicateCount++;
        continue;
      }
      const tx: TransactionLog = {
        tx_id: `tx_import_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        amount: c.amount,
        timestamp: c.timestamp,
        source: c.source,
        merchant_or_note: c.merchant_or_note,
        category_id: c.category_id,
        reference_id: c.reference_id,
        is_student_friendly: c.is_student_friendly,
      };
      if (c.reference_id) knownRefs.add(c.reference_id);
      imported.push(tx);
    }

    return { imported, duplicateCount, failedCount: 0 };
  }
}
