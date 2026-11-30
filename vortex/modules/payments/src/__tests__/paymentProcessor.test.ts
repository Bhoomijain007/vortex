import { describe, it } from 'node:test';
import assert from 'node:assert';
import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';
import { PaymentProcessor } from '../services/paymentProcessor.ts';
import { TransactionStore } from '../services/transactionStore.ts';
import type { BudgetPlan } from '../../../../shared/schemas/budget.ts';

const MOCK_BUDGET_PLAN: BudgetPlan = {
  budget_id: 'budget_2026_11',
  user_id: 'student_user_1',
  month: 11,
  year: 2026,
  total_budget: 12000,
  categories: [
    { category_id: 'cat_food', name: 'Food & Canteen', allocated_amount: 3500, is_essential: true },
    { category_id: 'cat_books', name: 'Books & Study', allocated_amount: 2000, is_essential: true },
    { category_id: 'cat_travel', name: 'Travel & Commute', allocated_amount: 1500, is_essential: true },
    { category_id: 'cat_essential', name: 'Hostel & Essentials', allocated_amount: 2500, is_essential: true }
  ]
};

describe('PaymentProcessor & TransactionStore (Role 2)', () => {
  const tmpDir = path.join(os.tmpdir(), `test_store_${Date.now()}`);
  const store = new TransactionStore(tmpDir);
  const processor = new PaymentProcessor(store);

  it('calculates live budget impact without altering budget limits', () => {
    const impact = processor.calculateImpact(150, 'cat_food', MOCK_BUDGET_PLAN);

    assert.strictEqual(impact.category_id, 'cat_food');
    assert.strictEqual(impact.category_allocated, 3500);
    assert.strictEqual(impact.is_category_overbudget, false);
    assert.strictEqual(impact.warning_level, 'none');

    // Make sure budget plan was not mutated
    assert.strictEqual(MOCK_BUDGET_PLAN.total_budget, 12000);
    assert.strictEqual(MOCK_BUDGET_PLAN.categories[0].allocated_amount, 3500);
  });

  it('triggers amber/coral warning when payment exceeds allocated category budget', () => {
    // Attempting a huge payment of 4000 against a 3500 budget
    const impact = processor.calculateImpact(4000, 'cat_food', MOCK_BUDGET_PLAN);
    assert.strictEqual(impact.is_category_overbudget, true);
    assert.match(impact.warning_level, /warning_amber|exceeded_coral/);
    assert.ok(impact.warning_message);
  });

  it('executes in-app payment with mandatory reason and produces valid TransactionLog', () => {
    const result = processor.executePayment({
      budget_id: MOCK_BUDGET_PLAN.budget_id,
      payee_handle: 'canteen@campusupi',
      payee_name: 'Campus Canteen',
      amount: 140,
      reason_id: 'food_canteen',
      category_id: 'cat_food',
      is_student_friendly: true
    });

    assert.strictEqual(result.success, true);
    assert.strictEqual(result.message, 'Payment Successful');
    assert.ok(result.utr);

    // Verify produced TransactionLog adheres to strict shared data contract
    const tx = result.tx;
    assert.ok(tx.tx_id);
    assert.strictEqual(tx.budget_id, MOCK_BUDGET_PLAN.budget_id);
    assert.strictEqual(tx.amount, 140);
    assert.strictEqual(tx.source, 'in_app_payment');
    assert.strictEqual(tx.merchant_or_note, 'Campus Canteen');
    assert.strictEqual(tx.category_id, 'cat_food');
    assert.ok(tx.timestamp);
  });

  it('enforces idempotency and rejects duplicate payments with same reference/parameters', () => {
    // Attempting duplicate append with same reference
    const dupRes = store.append({
      tx_id: 'tx_dup_test_1',
      budget_id: MOCK_BUDGET_PLAN.budget_id,
      amount: 888,
      timestamp: new Date().toISOString(),
      source: 'in_app_payment',
      merchant_or_note: 'Unique Test Merchant',
      category_id: 'cat_books',
      reference_id: 'REF_UNIQUE_001'
    });
    assert.strictEqual(dupRes.success, true);

    // Second attempt with exact same reference_id
    const secondRes = store.append({
      tx_id: 'tx_dup_test_2',
      budget_id: MOCK_BUDGET_PLAN.budget_id,
      amount: 888,
      timestamp: new Date().toISOString(),
      source: 'in_app_payment',
      merchant_or_note: 'Unique Test Merchant',
      category_id: 'cat_books',
      reference_id: 'REF_UNIQUE_001'
    });
    assert.strictEqual(secondRes.success, false);
    assert.strictEqual(secondRes.duplicate, true);
  });
});
