import { describe, it } from 'node:test';
import assert from 'node:assert';
import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';
import { UPIParser } from '../services/upiParser.ts';
import { AutoCategorizer } from '../services/autoCategorizer.ts';
import { PaymentProcessor } from '../services/paymentProcessor.ts';
import { TransactionStore } from '../services/transactionStore.ts';
import { PayeeService } from '../services/payeeService.ts';
import type { BudgetPlan } from '../../../../shared/schemas/budget.ts';

describe('Hidden & Rigorous Edge Case Tests (Role 2)', () => {
  const categorizer = new AutoCategorizer();
  const parser = new UPIParser(categorizer);
  const payeeService = new PayeeService();

  const MOCK_PLAN: BudgetPlan = {
    budget_id: 'budget_test_hidden',
    user_id: 'user_hidden_test',
    month: 11,
    year: 2026,
    total_budget: 15000,
    categories: [
      { category_id: 'cat_food', name: 'Food & Canteen', allocated_amount: 4000, is_essential: true },
      { category_id: 'cat_books', name: 'Books & Study', allocated_amount: 3000, is_essential: true },
      { category_id: 'cat_travel', name: 'Travel & Commute', allocated_amount: 2000, is_essential: true }
    ]
  };

  describe('1. Amount Sanitization & Precision Edge Cases', () => {
    it('handles currency prefixes and formatted numbers', () => {
      assert.strictEqual(parser.cleanAmount('₹ 1,500.50'), 1500.5);
      assert.strictEqual(parser.cleanAmount('Rs. 250'), 250);
      assert.strictEqual(parser.cleanAmount('INR 89.99'), 89.99);
      assert.strictEqual(parser.cleanAmount('$45.00'), 45);
      assert.strictEqual(parser.cleanAmount(120), 120);
    });

    it('rejects invalid, negative, or zero amounts', () => {
      assert.strictEqual(parser.cleanAmount(0), null);
      assert.strictEqual(parser.cleanAmount(-150), null);
      assert.strictEqual(parser.cleanAmount('-₹50'), null);
      assert.strictEqual(parser.cleanAmount('FREE'), null);
      assert.strictEqual(parser.cleanAmount(null), null);
      assert.strictEqual(parser.cleanAmount(undefined), null);
      assert.strictEqual(parser.cleanAmount(NaN), null);
    });

    it('rounds numbers properly to 2 decimal places', () => {
      assert.strictEqual(parser.cleanAmount('49.999'), 50);
      assert.strictEqual(parser.cleanAmount('12.344'), 12.34);
    });
  });

  describe('2. Date Parsing & Normalization Edge Cases', () => {
    it('handles DD/MM/YYYY and DD-MM-YYYY formats correctly', () => {
      const iso1 = parser.parseDate('28/11/2026');
      assert.ok(iso1.startsWith('2026-11-28'));

      const iso2 = parser.parseDate('15-08-2026', '14:30:00');
      assert.ok(iso2.startsWith('2026-08-15'));
    });

    it('gracefully falls back to valid ISO timestamp when given invalid or missing dates', () => {
      const fallback = parser.parseDate('invalid-date-string');
      assert.ok(!isNaN(new Date(fallback).getTime()));

      const fallbackEmpty = parser.parseDate('');
      assert.ok(!isNaN(new Date(fallbackEmpty).getTime()));
    });
  });

  describe('3. QR Code & Payee Resolution Edge Cases', () => {
    it('resolves standard UPI URL formats with encoded params', () => {
      const upiUrl = 'upi://pay?pa=store%40icici&pn=Campus%20Stationery%20Hub&cu=INR';
      const resolved = payeeService.resolvePayee(upiUrl);
      assert.strictEqual(resolved.handle, 'store@icici');
      assert.strictEqual(resolved.name, 'Campus Stationery Hub');
      assert.strictEqual(resolved.verified, true);
    });

    it('extracts optional amount am parameter from UPI QR code', () => {
      const upiWithAmount = 'upi://pay?pa=canteen@campusupi&pn=Campus%20Canteen&am=185.50&cu=INR';
      const resolved = payeeService.resolvePayee(upiWithAmount);
      assert.strictEqual(resolved.handle, 'canteen@campusupi');
      assert.strictEqual((resolved as any).amount, 185.5);
    });

    it('handles case-insensitivity and whitespace in handles', () => {
      const resolved = payeeService.resolvePayee('  CANTEEN@CAMPUSUPI  ');
      assert.strictEqual(resolved.handle, 'canteen@campusupi');
      assert.strictEqual(resolved.name, 'Campus Canteen (Block B)');
    });

    it('resolves arbitrary UPI ID without name by capitalizing prefix', () => {
      const resolved = payeeService.resolvePayee('rahul.verma@oksbi');
      assert.strictEqual(resolved.handle, 'rahul.verma@oksbi');
      assert.strictEqual(resolved.name, 'RAHUL VERMA');
    });

    it('resolves merchant barcode slugs and device hardware barcode strings', () => {
      const fromBarcodeSlug = payeeService.resolvePayee('barcode_canteen');
      assert.strictEqual(fromBarcodeSlug.name, 'Campus Canteen (Block B)');
      assert.strictEqual(fromBarcodeSlug.handle, 'canteen@campusupi');

      const fromNumericBarcode = payeeService.resolvePayee('8901234567890');
      assert.strictEqual(fromNumericBarcode.handle, '8901234567890@campusupi');
      assert.strictEqual(fromNumericBarcode.verified, true);
    });
  });

  describe('4. Ingestion Resilience (BOM, CRLF, Malformed Rows)', () => {
    it('handles UTF-8 BOM in CSV', () => {
      const csvWithBom = '\uFEFFDate,Amount,Merchant,Ref\r\n2026-11-28,150,Campus Canteen,BOM_001\r\n';
      const res = parser.parseCSV(csvWithBom, 'budget_test', MOCK_PLAN.categories);
      assert.strictEqual(res.valid.length, 1);
      assert.strictEqual(res.valid[0].amount, 150);
      assert.strictEqual(res.valid[0].merchant_or_note, 'Campus Canteen');
      assert.strictEqual(res.errors.length, 0);
    });

    it('handles CSV rows with missing merchant by defaulting to UPI Transfer', () => {
      const csvNoMerchant = 'Date,Amount,Merchant\n2026-11-28,200,';
      const res = parser.parseCSV(csvNoMerchant, 'budget_test', MOCK_PLAN.categories);
      assert.strictEqual(res.valid.length, 1);
      assert.strictEqual(res.valid[0].merchant_or_note, 'UPI Transfer');
      assert.strictEqual(res.valid[0].category_id, 'uncategorized');
    });

    it('handles single non-array object in parseJSON', () => {
      const singleObj = { amount: 350, merchant: 'Engineering Books', ref: 'JSON_SINGLE_1' };
      const res = parser.parseJSON(singleObj as any, 'budget_test', MOCK_PLAN.categories);
      assert.strictEqual(res.valid.length, 1);
      assert.strictEqual(res.valid[0].amount, 350);
      assert.strictEqual(res.valid[0].category_id, 'cat_books');
    });

    it('handles array with null or corrupt objects in parseJSON', () => {
      const corruptArray = [null, { amount: 99, merchant: 'Juice Bar' }, undefined, 'not an object'];
      const res = parser.parseJSON(corruptArray as any, 'budget_test', MOCK_PLAN.categories);
      assert.strictEqual(res.valid.length, 1);
      assert.strictEqual(res.errors.length, 3);
    });

    it('parses diverse real-world Indian bank SMS formats', () => {
      const diverseSms = `
Dear Customer, INR 240.00 debited from A/C **1234 on 28-Nov-26 to Swiggy. UPI Ref: 667788990011.
Your A/C was debited with Rs. 50.00 on 28-Nov-2026 at Chai Point. Txn ID: 998877665544.
Paid Rs 600 to Oxford Bookstore on 27/11/2026. UTR: 112233449988.
`;
      const res = parser.parseReceiptText(diverseSms, 'budget_test', MOCK_PLAN.categories);
      assert.strictEqual(res.valid.length, 3);
      assert.strictEqual(res.valid[0].amount, 240);
      assert.strictEqual(res.valid[1].amount, 50);
      assert.strictEqual(res.valid[2].amount, 600);
      assert.strictEqual(res.valid[2].category_id, 'cat_books');
    });
  });

  describe('5. Read-Only Budget Invariance & Over-Budget Logic', () => {
    it('guarantees budget allocations are never mutated across calculations and payments', () => {
      const store = new TransactionStore(path.join(os.tmpdir(), `test_invariance_${Date.now()}`));
      const proc = new PaymentProcessor(store);

      const originalTotal = MOCK_PLAN.total_budget;
      const originalCatFood = MOCK_PLAN.categories[0].allocated_amount;

      // 10 consecutive simulated payments
      for (let i = 0; i < 10; i++) {
        proc.executePayment({
          budget_id: MOCK_PLAN.budget_id,
          payee_handle: `test_${i}@upi`,
          payee_name: `Test Merchant ${i}`,
          amount: 500,
          reason_id: 'food_canteen',
          category_id: 'cat_food',
          is_student_friendly: true
        });
      }

      // Assert complete invariance of Role 1's budget limits
      assert.strictEqual(MOCK_PLAN.total_budget, originalTotal);
      assert.strictEqual(MOCK_PLAN.categories[0].allocated_amount, originalCatFood);

      // Assert category overbudget triggers warning_amber
      const impactCategory = proc.calculateImpact(1000, 'cat_food', MOCK_PLAN);
      assert.strictEqual(impactCategory.is_category_overbudget, true);
      assert.ok(impactCategory.projected_category_remaining < 0);
      assert.strictEqual(impactCategory.warning_level, 'warning_amber');

      // Assert total monthly overbudget triggers exceeded_coral
      const impactTotal = proc.calculateImpact(12000, 'cat_food', MOCK_PLAN);
      assert.strictEqual(impactTotal.is_total_overbudget, true);
      assert.strictEqual(impactTotal.warning_level, 'exceeded_coral');

      // Assert external custom UTR can be supplied and preserved
      const extUtrRes = proc.executePayment({
        budget_id: MOCK_PLAN.budget_id,
        payee_handle: 'canteen@campusupi',
        payee_name: 'Campus Canteen',
        amount: 50,
        reason_id: 'food_canteen',
        category_id: 'cat_food',
        is_student_friendly: true,
        reference_id: '998877665544'
      } as any);
      assert.strictEqual(extUtrRes.success, true);
      assert.strictEqual(extUtrRes.utr, '998877665544');
      assert.strictEqual(extUtrRes.tx.reference_id, '998877665544');
    });
  });

  describe('6. Transaction Source Filtering & Strict 7-Field Role 3 Contract', () => {
    it('guarantees in-app payments strictly set source: in_app_payment and satisfy all 7 fields', () => {
      const store = new TransactionStore();
      const proc = new PaymentProcessor(store);

      const payRes = proc.executePayment({
        budget_id: MOCK_PLAN.budget_id,
        payee_handle: 'canteen@campusupi',
        payee_name: 'Campus Canteen',
        amount: 85.5,
        reason_id: 'food_canteen',
        category_id: 'cat_food',
        is_student_friendly: true
      });

      assert.strictEqual(payRes.success, true);
      const tx = payRes.tx;

      // Assert strict 7-field contract required by Role 3
      assert.ok(typeof tx.tx_id === 'string' && tx.tx_id.length > 0, 'tx_id must be non-empty string');
      assert.strictEqual(tx.budget_id, MOCK_PLAN.budget_id, 'budget_id must match');
      assert.strictEqual(tx.amount, 85.5, 'amount must be exact number');
      assert.ok(!isNaN(Date.parse(tx.timestamp)), 'timestamp must be valid ISO date string');
      assert.strictEqual(tx.source, 'in_app_payment', 'source must be exactly in_app_payment');
      assert.strictEqual(tx.merchant_or_note, 'Campus Canteen', 'merchant_or_note must match payee name');
      assert.strictEqual(tx.category_id, 'cat_food', 'category_id must match selected category');
    });

    it('guarantees imported statement transactions set source: upi_import', () => {
      const csv = 'Date,Amount,Merchant,Ref\n2026-11-29,120,Campus Canteen,REF_IMP_001\n';
      const parsed = parser.parseCSV(csv, MOCK_PLAN.budget_id, MOCK_PLAN.categories);
      assert.strictEqual(parsed.valid.length, 1);
      const impTx = parsed.valid[0];

      assert.strictEqual(impTx.source, 'upi_import');
      assert.strictEqual(impTx.amount, 120);
      assert.strictEqual(impTx.merchant_or_note, 'Campus Canteen');
      assert.strictEqual(impTx.category_id, 'cat_food');
      assert.strictEqual(impTx.reference_id, 'REF_IMP_001');
    });

    it('partitions in-app vs imported records cleanly without mutation', () => {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tx-test-partition-'));
      const store = new TransactionStore(tempDir);
      const initialCount = store.getAll().length;
      const inAppLog: TransactionLog = {
        tx_id: 'tx_app_custom_1',
        budget_id: 'budget_test',
        amount: 50,
        timestamp: new Date().toISOString(),
        source: 'in_app_payment',
        merchant_or_note: 'Campus Canteen',
        category_id: 'cat_food'
      };
      const importedLog: TransactionLog = {
        tx_id: 'tx_imp_custom_1',
        budget_id: 'budget_test',
        amount: 200,
        timestamp: new Date().toISOString(),
        source: 'upi_import',
        merchant_or_note: 'Delhi Metro',
        category_id: 'cat_travel'
      };

      store.append(inAppLog);
      store.append(importedLog);

      const all = store.getAll();
      const inAppOnly = all.filter(t => t.source === 'in_app_payment');
      const importedOnly = all.filter(t => t.source === 'upi_import');

      assert.strictEqual(all.length, initialCount + 2);
      assert.ok(inAppOnly.some(t => t.tx_id === 'tx_app_custom_1'));
      assert.ok(importedOnly.some(t => t.tx_id === 'tx_imp_custom_1'));
      assert.ok(!inAppOnly.some(t => t.tx_id === 'tx_imp_custom_1'));
      assert.ok(!importedOnly.some(t => t.tx_id === 'tx_app_custom_1'));
    });
  });

  describe('7. Camera QR & Barcode Input Matrix', () => {
    it('parses standard upi://pay URI with uppercase and lowercase parameters', () => {
      const standard = payeeService.resolvePayee('upi://pay?pa=canteen@campusupi&pn=Campus+Canteen&am=250.00&cu=INR&tn=Lunch');
      assert.strictEqual(standard.handle, 'canteen@campusupi');
      assert.strictEqual((standard as any).amount, 250);

      const uppercase = payeeService.resolvePayee('UPI://PAY?PA=books@campusupi&PN=Bookstore&AM=99');
      assert.strictEqual(uppercase.handle, 'books@campusupi');
      assert.strictEqual((uppercase as any).amount, 99);
    });

    it('resolves diverse barcode prefixes and merchant slugs', () => {
      const resSlug = payeeService.resolvePayee('canteen');
      assert.strictEqual(resSlug.handle, 'canteen@campusupi');

      const resColon = payeeService.resolvePayee('barcode:books');
      assert.strictEqual(resColon.handle, 'books@campusupi');

      const resUnderscore = payeeService.resolvePayee('barcode_metro');
      assert.strictEqual(resUnderscore.handle, 'metro@delhimetro');
    });

    it('handles hardware barcode numbers gracefully', () => {
      const res = payeeService.resolvePayee('8901030421890');
      assert.strictEqual(res.handle, '8901030421890@campusupi');
      assert.strictEqual(res.verified, true);
    });
  });
});
