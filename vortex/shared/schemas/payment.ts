/**
 * Payment schemas & interfaces for Role 2
 */
import { TransactionLog } from './transaction';

export interface UPIPayee {
  id: string;
  name: string;
  handle: string; // e.g. canteen@campusupi
  avatar: string;
  verified: boolean;
  category_id: string; // Default suggested category
  suggested_reasons: string[];
  location?: string;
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
  category_id: string; // Corresponds to BudgetCategory.category_id
  icon: string;
  is_student_friendly_default: boolean;
}

export interface PaymentRequest {
  budget_id: string;
  payee_handle: string;
  payee_name: string;
  amount: number;
  reason_id: PaymentReasonId;
  category_id: string;
  custom_note?: string;
  is_student_friendly: boolean;
}

export interface PaymentResult {
  success: boolean;
  tx: TransactionLog;
  utr: string;
  message: string;
}

export interface IngestionResult {
  total_processed: number;
  imported_count: number;
  duplicate_count: number;
  failed_count: number;
  records: TransactionLog[];
  errors: Array<{ line?: number; raw: any; reason: string }>;
}
