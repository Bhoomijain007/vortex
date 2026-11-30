import { Router, Request, Response } from 'express';
import { TransactionStore } from '../services/transactionStore';
import { PayeeService } from '../services/payeeService';
import { AutoCategorizer } from '../services/autoCategorizer';
import { UPIParser } from '../services/upiParser';
import { PaymentProcessor, PAYMENT_REASONS } from '../services/paymentProcessor';
import { BudgetPlan } from '../../../shared/schemas/budget';
import { TransactionLog } from '../../../shared/schemas/transaction';

// Default mock budget plan consumed from Role 1's contract if not supplied by client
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

export function createPaymentsRouter(
  store: TransactionStore,
  payeeService: PayeeService,
  processor: PaymentProcessor,
  parser: UPIParser,
  categorizer: AutoCategorizer
): Router {
  const router = Router();

  // 1. Get quick-select student merchants
  router.get('/merchants', (_req: Request, res: Response) => {
    res.json({
      success: true,
      merchants: payeeService.getSampleMerchants()
    });
  });

  // 2. Resolve QR code or manual UPI ID
  router.post('/resolve-payee', (req: Request, res: Response) => {
    const { input } = req.body;
    if (!input || typeof input !== 'string') {
      return res.status(400).json({ success: false, error: 'UPI ID or QR payload is required' });
    }
    const payee = payeeService.resolvePayee(input);
    res.json({ success: true, payee });
  });

  // 3. Get mandatory payment reason options
  router.get('/reasons', (_req: Request, res: Response) => {
    res.json({
      success: true,
      reasons: PAYMENT_REASONS
    });
  });

  // 4. Live Budget Impact Preview
  router.post('/budget-impact', (req: Request, res: Response) => {
    const { amount, category_id, budget_plan } = req.body;
    const plan: BudgetPlan = budget_plan || DEFAULT_MOCK_BUDGET_PLAN;
    const catId = category_id || 'uncategorized';

    const impact = processor.calculateImpact(Number(amount) || 0, catId, plan);
    res.json({ success: true, impact });
  });

  // 5. Execute In-App Payment
  router.post('/pay', (req: Request, res: Response) => {
    try {
      const {
        budget_id,
        payee_handle,
        payee_name,
        amount,
        reason_id,
        category_id,
        custom_note,
        is_student_friendly
      } = req.body;

      if (!amount || Number(amount) <= 0) {
        return res.status(400).json({ success: false, error: 'Amount must be greater than zero' });
      }
      if (!payee_handle) {
        return res.status(400).json({ success: false, error: 'Payee handle is required' });
      }
      if (!reason_id) {
        return res.status(400).json({ success: false, error: 'Mandatory reason selection is required' });
      }

      const result = processor.executePayment({
        budget_id: budget_id || DEFAULT_MOCK_BUDGET_PLAN.budget_id,
        payee_handle,
        payee_name: payee_name || payee_handle,
        amount: Number(amount),
        reason_id,
        category_id: category_id || 'uncategorized',
        custom_note,
        is_student_friendly: Boolean(is_student_friendly)
      });

      res.status(result.success ? 200 : 409).json(result);
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  // 6. External UPI CSV Ingestion
  router.post('/ingest/csv', (req: Request, res: Response) => {
    try {
      const { csv_content, budget_id, available_categories } = req.body;
      const budgetId = budget_id || DEFAULT_MOCK_BUDGET_PLAN.budget_id;
      const categories = available_categories || DEFAULT_MOCK_BUDGET_PLAN.categories;

      const parseResult = parser.parseCSV(csv_content, budgetId, categories);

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

      res.json({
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
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 7. External UPI JSON Ingestion
  router.post('/ingest/json', (req: Request, res: Response) => {
    try {
      const { json_content, budget_id, available_categories } = req.body;
      const budgetId = budget_id || DEFAULT_MOCK_BUDGET_PLAN.budget_id;
      const categories = available_categories || DEFAULT_MOCK_BUDGET_PLAN.categories;

      const parseResult = parser.parseJSON(json_content, budgetId, categories);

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

      res.json({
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
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 8. Raw Receipt/SMS Ingestion
  router.post('/ingest/receipt-text', (req: Request, res: Response) => {
    try {
      const { text, budget_id, available_categories } = req.body;
      const budgetId = budget_id || DEFAULT_MOCK_BUDGET_PLAN.budget_id;
      const categories = available_categories || DEFAULT_MOCK_BUDGET_PLAN.categories;

      const parseResult = parser.parseReceiptText(text, budgetId, categories);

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

      res.json({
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
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 9. Get all transactions (Produced for Role 3 and UI consumption)
  router.get('/transactions', (req: Request, res: Response) => {
    const budgetId = req.query.budget_id as string | undefined;
    const transactions = store.getAll(budgetId);
    res.json({
      success: true,
      count: transactions.length,
      transactions
    });
  });

  // 10. Update transaction category (for quick edits in post-payment or expense view)
  router.patch('/transactions/:txId/category', (req: Request, res: Response) => {
    const { txId } = req.params;
    const { category_id } = req.body;
    if (!category_id) {
      return res.status(400).json({ success: false, error: 'category_id is required' });
    }
    const updated = store.updateCategory(txId, category_id);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }
    res.json({ success: true, transaction: updated });
  });

  // 11. Auto-categorize preview endpoint
  router.post('/auto-categorize', (req: Request, res: Response) => {
    const { text, available_categories } = req.body;
    const result = categorizer.categorize(text || '', available_categories);
    res.json({ success: true, result });
  });

  return router;
}
