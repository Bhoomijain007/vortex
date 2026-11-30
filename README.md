# PayCampus — Student FinTech Platform (Payments & Ingestion)

A modern, chic, and accessible (WCAG 2.1 AA compliant) student-focused FinTech web application centering on simulated and real-world UPI payment flows, statement ingestion, and budget impact awareness.

## Architecture & Structure

```
├── shared/
│   └── schemas/           # Shared TypeScript schemas (Budget, Payment, Transaction)
├── modules/
│   └── payments/          # Role 2: UPI Payment Interface & Ingestion
│       ├── src/
│       │   ├── server/    # REST API & Web UI server
│       │   ├── services/  # AutoCategorizer, PayeeService, PaymentProcessor, TransactionStore, UPIParser
│       │   └── __tests__/ # Comprehensive test suite (43 unit, edge-case & hidden tests)
│       ├── ui/            # React component architecture
│       └── package.json
└── .gitignore
```

## Features

- **Live Camera QR Code Scanner:** WebRTC camera integration with multi-device fallback and real-time QR parsing (`upi://pay`).
- **Device Barcode Scanner & File Upload:** Upload barcode/QR images directly from device storage or input hardware barcode reader strings.
- **UPI Deep-Linking (`upi://pay`):** Native mobile UPI intent launching for Google Pay, PhonePe, Paytm, and BHIM, with a return confirmation modal capturing optional 12-digit UTR references.
- **Pre-Payment Reason Selection & Live Budget Impact:** Mandatory pre-payment categorization with real-time budget calculation and non-blocking amber/coral over-budget warnings.
- **Statement Ingestion Engine:** Multi-format parser (CSV, JSON, SMS receipts) with automatic keyword categorization and strict idempotency/deduplication.
- **Dark Neo-FinTech Design System:** High-contrast palette (`#06090F`, emerald `#10B981`, amber `#F59E0B`), tactile feedback, no emoji clutter, and strict WCAG 2.1 AA accessibility.

## Getting Started

### Prerequisites
- Node.js v24 or higher

### Running the Payments Server
```bash
cd modules/payments
node --experimental-strip-types src/server/index.ts
```
The application will be live at `http://localhost:4002`.

### Running Tests
```bash
cd modules/payments
NODE_ENV=test node --experimental-strip-types --test "src/__tests__/"*.test.ts
```
All 43 unit, integration, and hidden edge-case tests will execute and verify.
