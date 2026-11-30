import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import type { TransactionLog } from '../../../../shared/schemas/transaction.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class TransactionStore {
  private filePath: string;
  private transactions: TransactionLog[] = [];
  private knownReferences: Set<string> = new Set();

  constructor(storageDir?: string) {
    const dir = storageDir || path.resolve(__dirname, '../../data');
    if (!fs.existsSync(dir)) {
      try {
        fs.mkdirSync(dir, { recursive: true });
      } catch {
        // Fallback to temp if directory creation fails
      }
    }
    this.filePath = path.join(dir, 'transactions.json');
    this.load();
  }

  private load(): void {
    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        this.transactions = JSON.parse(raw);
        for (const tx of this.transactions) {
          if (tx.reference_id) {
            this.knownReferences.add(tx.reference_id);
          }
        }
      } catch (err) {
        console.warn('Could not read existing transaction store, starting fresh:', err);
        this.transactions = [];
      }
    }
  }

  private save(): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.transactions, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write transaction store:', err);
    }
  }

  /**
   * Check if a transaction is a duplicate (idempotency check)
   */
  public isDuplicate(candidate: {
    reference_id?: string;
    amount: number;
    timestamp: string;
    merchant_or_note: string;
  }): boolean {
    // 1. Check exact reference ID / UTR if provided
    if (candidate.reference_id) {
      return this.knownReferences.has(candidate.reference_id);
    }

    // 2. Fallback heuristic fingerprint: same amount, same merchant, close timestamp (+- 60s)
    const candidateTime = new Date(candidate.timestamp).getTime();
    if (!isNaN(candidateTime)) {
      const match = this.transactions.some(tx => {
        if (tx.amount !== candidate.amount) return false;
        if (tx.merchant_or_note.toLowerCase().trim() !== candidate.merchant_or_note.toLowerCase().trim()) return false;
        const txTime = new Date(tx.timestamp).getTime();
        return Math.abs(txTime - candidateTime) < 60000; // within 1 minute
      });
      if (match) return true;
    }

    return false;
  }

  /**
   * Appends a new normalized TransactionLog record.
   * Additive-only guarantee.
   */
  public append(tx: TransactionLog): { success: boolean; duplicate: boolean } {
    if (this.isDuplicate(tx)) {
      return { success: false, duplicate: true };
    }

    this.transactions.push(tx);
    if (tx.reference_id) {
      this.knownReferences.add(tx.reference_id);
    }
    this.save();
    return { success: true, duplicate: false };
  }

  /**
   * Batch append transaction records with idempotency tracking
   */
  public batchAppend(candidates: TransactionLog[]): {
    imported: TransactionLog[];
    duplicates: TransactionLog[];
  } {
    const imported: TransactionLog[] = [];
    const duplicates: TransactionLog[] = [];

    for (const item of candidates) {
      const res = this.append(item);
      if (res.success) {
        imported.push(item);
      } else {
        duplicates.push(item);
      }
    }

    return { imported, duplicates };
  }

  /**
   * Fetch all recorded transactions for Role 3 / UI
   */
  public getAll(budgetId?: string): TransactionLog[] {
    if (budgetId) {
      return this.transactions.filter(t => t.budget_id === budgetId);
    }
    return [...this.transactions];
  }

  /**
   * Update category of an existing transaction (for expense tracker edit controls)
   */
  public updateCategory(txId: string, newCategoryId: string): TransactionLog | null {
    const tx = this.transactions.find(t => t.tx_id === txId);
    if (tx) {
      tx.category_id = newCategoryId;
      this.save();
      return tx;
    }
    return null;
  }
}
