import type { BudgetCategory } from '../../../../shared/schemas/budget.ts';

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
        'book', 'stationery', 'xerox', 'print', 'photocopy', 'library', 'course',
        'udemy', 'coursera', 'notes', 'pen', 'paper', 'kindle', 'academic', 'study'
      ]
    },
    {
      categoryId: 'cat_travel',
      keywords: [
        'metro', 'bus', 'train', 'irctc', 'uber', 'ola', 'auto', 'rapido',
        'rickshaw', 'petrol', 'fuel', 'transit', 'pass', 'commute', 'fare'
      ]
    },
    {
      categoryId: 'cat_subscriptions',
      keywords: [
        'netflix', 'spotify', 'prime', 'youtube', 'apple', 'google storage',
        'github', 'notion', 'chatgpt', 'subscription', 'recharge', 'jio', 'airtel'
      ]
    },
    {
      categoryId: 'cat_leisure',
      keywords: [
        'movie', 'cinema', 'pvr', 'inox', 'game', 'gaming', 'steam', 'bowling',
        'party', 'club', 'concert', 'outing', 'mall', 'entertainment'
      ]
    },
    {
      categoryId: 'cat_essential',
      keywords: [
        'laundry', 'hostel', 'pg', 'rent', 'room', 'groceries', 'pharmacy',
        'medicine', 'clinic', 'doctor', 'apollo', 'medical', 'barber', 'haircut'
      ]
    }
  ];

  constructor(customRules?: CategoryKeywordRule[]) {
    if (customRules && customRules.length > 0) {
      this.rules = customRules;
    }
  }

  /**
   * Categorizes a raw merchant name or payment note into a valid category_id.
   * Cross-checks with available categories from Role 1's BudgetPlan.
   * If matched category does not exist in the plan or no rule matches, defaults to 'uncategorized'.
   */
  public categorize(
    text: string,
    availableCategories?: BudgetCategory[]
  ): { categoryId: string; matchedKeyword?: string; confidence: number } {
    if (!text || text.trim() === '') {
      return { categoryId: this.defaultCategoryId, confidence: 0 };
    }

    const cleanText = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
    const tokens = cleanText.split(/\s+/).filter(Boolean);

    // 1. Direct match with available category names from Role 1
    if (availableCategories && availableCategories.length > 0) {
      for (const cat of availableCategories) {
        const catNameLower = cat.name.toLowerCase();
        if (cleanText.includes(catNameLower)) {
          return { categoryId: cat.category_id, matchedKeyword: catNameLower, confidence: 0.95 };
        }
      }
    }

    // 2. Keyword rules match
    for (const rule of this.rules) {
      for (const kw of rule.keywords) {
        // Word boundary or substring match
        const isMatch = tokens.some(t => t === kw) || cleanText.includes(kw);
        if (isMatch) {
          // If availableCategories are provided, verify the categoryId is valid
          if (availableCategories && availableCategories.length > 0) {
            const exists = availableCategories.some(c => c.category_id === rule.categoryId);
            if (exists) {
              return { categoryId: rule.categoryId, matchedKeyword: kw, confidence: 0.85 };
            }
          } else {
            return { categoryId: rule.categoryId, matchedKeyword: kw, confidence: 0.85 };
          }
        }
      }
    }

    // Default fallback
    return { categoryId: this.defaultCategoryId, confidence: 0.1 };
  }
}
