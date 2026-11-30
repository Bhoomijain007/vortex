import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import * as http from 'node:http';
import { server } from '../server/index.ts';

describe('Payments API Server Endpoints (Role 2)', () => {
  const TEST_PORT = 4099;
  let baseUrl = `http://localhost:${TEST_PORT}`;

  before((_, done) => {
    server.listen(TEST_PORT, () => {
      done();
    });
  });

  after((_, done) => {
    server.close(() => {
      done();
    });
  });

  it('GET /health returns status ok and module identity', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.status, 'ok');
    assert.match(data.module, /Role 2/);
  });

  it('GET /api/payments/merchants returns sample student merchants', async () => {
    const res = await fetch(`${baseUrl}/api/payments/merchants`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.merchants.length >= 5);
    assert.strictEqual(data.merchants[0].handle, 'canteen@campusupi');
  });

  it('POST /api/payments/budget-impact previews impact without mutating budget', async () => {
    const res = await fetch(`${baseUrl}/api/payments/budget-impact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 150, category_id: 'cat_food' })
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.impact.category_id, 'cat_food');
    assert.ok(data.impact.current_category_remaining);
  });

  it('POST /api/payments/pay executes in-app payment and produces valid TransactionLog', async () => {
    const res = await fetch(`${baseUrl}/api/payments/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payee_handle: 'canteen@campusupi',
        payee_name: 'Campus Canteen',
        amount: 85,
        reason_id: 'food_canteen',
        category_id: 'cat_food',
        custom_note: 'Evening Samosa Chai',
        is_student_friendly: true
      })
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.message, 'Payment Successful');
    assert.ok(data.utr);
    assert.strictEqual(data.tx.amount, 85);
    assert.strictEqual(data.tx.source, 'in_app_payment');
  });

  it('POST /api/payments/ingest/csv parses CSV statements and enforces idempotency', async () => {
    const runId = Date.now();
    const csvContent = `Date,Amount,Merchant,Ref
2026-11-28,150,Campus Canteen,CSV_TEST_${runId}_1
2026-11-28,45,Chai Mess,CSV_TEST_${runId}_2`;

    const res = await fetch(`${baseUrl}/api/payments/ingest/csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv_content: csvContent })
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.summary.imported_count, 2);

    // Second call with same CSV to verify deduplication
    const res2 = await fetch(`${baseUrl}/api/payments/ingest/csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv_content: csvContent })
    });
    const data2 = await res2.json();
    assert.strictEqual(data2.summary.duplicate_count, 2);
    assert.strictEqual(data2.summary.imported_count, 0);
  });

  it('GET /api/payments/transactions returns normalized records for Role 3', async () => {
    const res = await fetch(`${baseUrl}/api/payments/transactions`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.count > 0);
    const firstTx = data.transactions[0];
    assert.ok(firstTx.tx_id);
    assert.ok(firstTx.budget_id);
    assert.ok(typeof firstTx.amount === 'number');
    assert.ok(firstTx.timestamp);
    assert.ok(firstTx.source);
    assert.ok(firstTx.merchant_or_note);
    assert.ok(firstTx.category_id);
  });

  it('POST /api/payments/pay rejects payment with invalid amount or missing fields', async () => {
    const res = await fetch(`${baseUrl}/api/payments/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payee_handle: 'canteen@campusupi',
        amount: -50,
        category_id: 'cat_food'
      })
    });
    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.success, false);
  });

  it('POST /api/payments/resolve-payee resolves valid and fallback handles', async () => {
    const res = await fetch(`${baseUrl}/api/payments/resolve-payee`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: 'upi://pay?pa=canteen@campusupi&pn=Campus+Canteen&am=200' })
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.payee.handle, 'canteen@campusupi');
    assert.strictEqual(data.payee.amount, 200);
  });
});
