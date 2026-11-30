// Role 2 — AutoCategorizer (integrated from vortex/modules/payments)
// Import paths fixed for budget/src layout

export interface CategoryKeywordRule {
  categoryId: string;
  keywords: string[];
}

export class AutoCategorizer {
  private defaultCategoryId: string = 'uncategorized';

  // Standard keyword rules matching typical student spending
  private rules: CategoryKeywordRule[] = [
    {
      categoryId: 'cat_food',
      keywords: [
        'canteen', 'mess', 'cafe', 'coffee', 'tea', 'chai', 'swiggy', 'zomato',
        'starbucks', 'mcdonalds', 'kfc', 'burger', 'pizza', 'dhaba', 'bakery',
        'restaurant', 'snack', 'juice', 'food', 'biryani', 'brew'
      ]
    },
    {
      categoryId: 'cat_books',
      keywords: [
        'book', 'xerox', 'print', 'stationery', 'pen', 'notebook', 'library',
        'lab manual', 'stationary', 'notes', 'journal', 'magazine'
      ]
    },
    {
      categoryId: 'cat_travel',
      keywords: [
        'metro', 'bus', 'auto', 'cab', 'ola', 'uber', 'rapido', 'train',
        'ticket', 'transport', 'transit', 'pass', 'commute', 'petrol', 'fuel'
      ]
    },
    {
      categoryId: 'cat_subscriptions',
      keywords: [
        'netflix', 'spotify', 'youtube', 'prime', 'hotstar', 'notion',
        'github', 'coursera', 'udemy', 'subscription', 'plan', 'recharge'
      ]
    },
    {
      categoryId: 'cat_leisure',
      keywords: [
        'pvr', 'inox', 'movie', 'games', 'gaming', 'bowling', 'mall',
        'shopping', 'amazon', 'flipkart', 'myntra', 'ajio', 'leisure'
      ]
    },
    {
      categoryId: 'cat_utilities',
      keywords: [
        'electricity', 'water', 'rent', 'hostel', 'fee', 'laundry',
        'internet', 'wifi', 'broadband', 'postpaid', 'prepaid'
      ]
    }
  ];

  categorize(merchantOrNote: string): string {
    const lower = merchantOrNote.toLowerCase();
    for (const rule of this.rules) {
      for (const keyword of rule.keywords) {
        if (lower.includes(keyword)) {
          return rule.categoryId;
        }
      }
    }
    return this.defaultCategoryId;
  }

  setDefaultCategory(categoryId: string): void {
    this.defaultCategoryId = categoryId;
  }
}
