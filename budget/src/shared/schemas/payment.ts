export interface UPIPayee {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  verified: boolean;
  category_id: string;
  suggested_reasons: string[];
  location?: string;
  amount?: number;
}

export type PaymentReasonId =
  | 'student_friendly'
  | 'food_canteen'
  | 'books_study'
  | 'travel_commute'
  | 'subscriptions'
  | 'leisure'
  | 'other';

export interface PaymentReasonOption {
  id: PaymentReasonId;
  label: string;
  category_id: string;
  icon: string;
  is_student_friendly_default: boolean;
}

export const PAYMENT_REASONS: PaymentReasonOption[] = [
  { id: 'student_friendly', label: 'Student Essential', category_id: 'academics', icon: '🎓', is_student_friendly_default: true },
  { id: 'food_canteen', label: 'Food & Meals', category_id: 'food', icon: '🍱', is_student_friendly_default: true },
  { id: 'books_study', label: 'Books & Supplies', category_id: 'academics', icon: '📖', is_student_friendly_default: true },
  { id: 'travel_commute', label: 'Travel & Metro', category_id: 'travel', icon: '🚌', is_student_friendly_default: true },
  { id: 'subscriptions', label: 'Subscriptions', category_id: 'shopping', icon: '🎧', is_student_friendly_default: false },
  { id: 'leisure', label: 'Leisure & Outing', category_id: 'entertainment', icon: '🍿', is_student_friendly_default: false },
  { id: 'other', label: 'Other Expense', category_id: 'shopping', icon: '💳', is_student_friendly_default: false },
];
