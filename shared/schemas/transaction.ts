/**
 * Shared Transaction Log Schema (Produced by Role 2, Consumed by Role 3)
 * Exact fields mandated by the shared data contract:
 * - tx_id: string
 * - budget_id: string
 * - amount: number
 * - timestamp: string (ISO datetime)
 * - source: 'in_app_payment' | 'upi_import' | 'external_report'
 * - merchant_or_note: string
 * - category_id: string
 */

export type TransactionSource = 'in_app_payment' | 'upi_import' | 'external_report';

export interface TransactionLog {
  tx_id: string;
  budget_id: string;
  amount: number;
  timestamp: string; // ISO datetime
  source: TransactionSource;
  merchant_or_note: string;
  category_id: string;

  // Supplementary metadata preserved for UI & auditability
  reference_id?: string; // UTR or external transaction reference for deduplication
  is_student_friendly?: boolean;
  payment_reason?: string;
  payee_name?: string;
  payee_handle?: string;
  custom_note?: string;
}

export interface IngestionRawRow {
  date?: string;
  time?: string;
  timestamp?: string;
  amount?: string | number;
  merchant?: string;
  note?: string;
  description?: string;
  upi_ref?: string;
  reference?: string;
  type?: string; // DEBIT / CREDIT
}
