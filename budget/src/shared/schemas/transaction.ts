// Role 2 — Transaction log schema (from vortex/shared/schemas/transaction)
// Adapted for budget/src layout

export type TransactionSource = 'in_app_payment' | 'upi_import' | 'external_report';

export interface TransactionLog {
  tx_id: string;
  amount: number;
  timestamp: string;        // ISO 8601
  source: TransactionSource;
  merchant_or_note: string;
  category_id: string;
  reference_id?: string;
  payment_reason?: string;
  custom_note?: string;
  is_student_friendly?: boolean;
}

export interface IngestionRawRow {
  Date?: string;
  Amount?: string | number;
  Merchant?: string;
  Ref?: string;
  [key: string]: string | number | undefined;
}
