import { describe, it } from 'node:test';
import assert from 'node:assert';
import { AutoCategorizer } from '../services/autoCategorizer.ts';

describe('AutoCategorizer (Role 2)', () => {
  const categorizer = new AutoCategorizer();
  const categories = [
    { category_id: 'cat_food', name: 'Food & Canteen', allocated_amount: 3500 },
    { category_id: 'cat_books', name: 'Books & Study', allocated_amount: 2000 },
    { category_id: 'cat_travel', name: 'Travel & Commute', allocated_amount: 1500 },
    { category_id: 'cat_essential', name: 'Hostel & Essentials', allocated_amount: 2500 }
  ];

  it('maps canteen and cafe keywords to food category', () => {
    const res1 = categorizer.categorize('Campus Canteen (Block B)', categories);
    assert.strictEqual(res1.categoryId, 'cat_food');

    const res2 = categorizer.categorize('Brew & Byte Coffee Shop', categories);
    assert.strictEqual(res2.categoryId, 'cat_food');
  });

  it('maps books, study and stationery to books category', () => {
    const res = categorizer.categorize('University Bookstore & Xerox', categories);
    assert.strictEqual(res.categoryId, 'cat_books');
  });

  it('maps metro, transit and bus to travel category', () => {
    const res = categorizer.categorize('Delhi Metro Smart Pass Recharge', categories);
    assert.strictEqual(res.categoryId, 'cat_travel');
  });

  it('maps hostel, laundry, and medicines to essential category', () => {
    const res = categorizer.categorize('Hostel Laundromat Dry Cleaning', categories);
    assert.strictEqual(res.categoryId, 'cat_essential');
  });

  it('falls back to uncategorized when no keyword matches', () => {
    const res = categorizer.categorize('Random Unrecognized Merchant XYZ 999', categories);
    assert.strictEqual(res.categoryId, 'uncategorized');
  });
});
