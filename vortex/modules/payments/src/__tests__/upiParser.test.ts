import { describe, it } from 'node:test';
import assert from 'node:assert';
import { UPIParser } from '../services/upiParser.ts';
import { AutoCategorizer } from '../services/autoCategorizer.ts';

const SAMPLE_CATEGORIES = [
  { category_id: 'cat_food', name: 'Food & Canteen', allocated_amount: 3500 },
  { category_id: 'cat_books', name: 'Books & Study', allocated_amount: 2000 },
  { category_id: 'cat_travel', name: 'Travel & Commute', allocated_amount: 1500 },
  { category_id: 'cat_essential', name: 'Hostel & Essentials', allocated_amount: 2500 }
];

describe('UPIParser & Statement Ingestion (Role 2)', () => {
  const categorizer = new AutoCategorizer();
  const parser = new UPIParser(categorizer);

  it('correctly parses CSV statement with headers and auto-categorizes', () => {
    const csvData = `Date,Amount,Merchant,Ref
2026-11-28,140,Campus Canteen,UPI91823101
2026-11-27,450,University Bookstore Xerox,UPI91823102
2026-11-26,60,Delhi Metro Pass,UPI91823103`;

    const res = parser.parseCSV(csvData, 'budget_2026_11', SAMPLE_CATEGORIES);
    assert.strictEqual(res.valid.length, 3);
    assert.strictEqual(res.errors.length, 0);

    assert.strictEqual(res.valid[0].amount, 140);
    assert.strictEqual(res.valid[0].category_id, 'cat_food');
    assert.strictEqual(res.valid[0].reference_id, 'UPI91823101');

    assert.strictEqual(res.valid[1].amount, 450);
    assert.strictEqual(res.valid[1].category_id, 'cat_books');

    assert.strictEqual(res.valid[2].amount, 60);
    assert.strictEqual(res.valid[2].category_id, 'cat_travel');
  });

  it('handles malformed rows and currency symbols gracefully in CSV', () => {
    const csvData = `Date,Amount,Merchant
2026-11-28,"₹ 150.50",Cafe Coffee
2026-11-27,invalid_amount,Unknown Shop
,`;

    const res = parser.parseCSV(csvData, 'budget_2026_11', SAMPLE_CATEGORIES);
    assert.strictEqual(res.valid.length, 1);
    assert.strictEqual(res.valid[0].amount, 150.5);
    assert.strictEqual(res.errors.length, 1);
    assert.match(res.errors[0].reason, /Missing or invalid amount/);
  });

  it('correctly parses JSON array statements', () => {
    const jsonData = [
      { amount: '₹ 80', merchant: 'Brew & Byte Cafe', ref: 'REF12345' },
      { amount: 120, merchant: 'Hostel Laundromat', reference_id: 'REF12346' }
    ];

    const res = parser.parseJSON(jsonData, 'budget_2026_11', SAMPLE_CATEGORIES);
    assert.strictEqual(res.valid.length, 2);
    assert.strictEqual(res.valid[0].amount, 80);
    assert.strictEqual(res.valid[0].category_id, 'cat_food');
    assert.strictEqual(res.valid[1].category_id, 'cat_essential');
  });

  it('parses raw SMS / Receipt strings into normalized transactions', () => {
    const sms = `Paid Rs. 140 to Campus Canteen on 28-Nov-2026. UPI Ref: 445566778899
Sent INR 35 to Nescafe Chai Stall on 27-Nov-2026. Ref: 223344556677`;

    const res = parser.parseReceiptText(sms, 'budget_2026_11', SAMPLE_CATEGORIES);
    assert.strictEqual(res.valid.length, 2);
    assert.strictEqual(res.valid[0].amount, 140);
    assert.strictEqual(res.valid[0].merchant_or_note, 'Campus Canteen');
    assert.strictEqual(res.valid[0].reference_id, '445566778899');
    assert.strictEqual(res.valid[0].source, 'external_report');
  });
});
