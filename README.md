# PayCampus — Student FinTech Platform & Budget Planner

A full-stack, modular, student-focused FinTech web application featuring automated budget planning, interactive UPI payments, barcode scanning, statement ingestion, and expense awareness.

---

## Project Structure

```text
budget-planner/
├── shared/
│   └── schemas/                   # Shared TypeScript contracts (Budget, Payment, Transaction)
├── modules/
│   └── payments/                  # Role 2: UPI Payment Interface & Ingestion
│       ├── src/
│       │   ├── server/            # REST API & Web UI server
│       │   ├── services/          # AutoCategorizer, PayeeService, PaymentProcessor, TransactionStore, UPIParser
│       │   └── __tests__/         # 43 automated unit, integration & hidden edge-case tests
│       ├── ui/                    # React component architecture
│       └── package.json
├── backend/                       # Role 1: Budget Setup & Allocation (FastAPI)
│   ├── modules/
│   │   └── budget_setup/
│   │       ├── __init__.py
│   │       └── router.py          # Full Role 1 API router & business logic
│   ├── shared/
│   │   ├── __init__.py
│   │   ├── schemas.py             # Pydantic schemas & shared contracts
│   │   └── store.py               # Repository & persistence layer
│   ├── tests/
│   │   └── test_budget_setup.py   # Automated unit & integration tests
│   ├── budget_data.json           # Local persistence data store
│   ├── main.py                    # FastAPI entrypoint
│   └── requirements.txt
├── frontend/                      # Role 1: Budget Setup UI (React + Vite)
│   ├── src/
│   │   ├── api/
│   │   ├── modules/budget-setup/
│   │   ├── types/contracts.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

---

## Role 2: UPI Payments Interface & Statement Ingestion (`modules/payments`)

Center of the student payment experience, simulated UPI flows, camera QR code scanning, and external statement processing.

### Features
- **Live Camera QR Code Scanner:** Multi-device WebRTC camera scanner with fallback logic and real-time QR parsing (`upi://pay`).
- **Device Barcode Scanner & File Upload:** Upload barcode/QR images from device storage or input hardware barcode reader strings. Dedicated barcode payees are created and billed directly without defaulting to Campus Canteen.
- **UPI Deep-Linking (`upi://pay`):** Mobile UPI intent launcher (Google Pay, PhonePe, Paytm, BHIM) with a return confirmation modal capturing optional 12-digit UTR references.
- **Pre-Payment Reason Selection & Live Budget Impact:** Mandatory pre-payment categorization with real-time budget calculation and non-blocking amber/coral over-budget warnings.
- **Statement Ingestion Engine:** Multi-format parser (CSV, JSON, SMS receipts) with automatic keyword categorization and strict idempotency/deduplication.
- **Normalized Transaction Logs:** View with real-time toggle filtering (`All`, `In-App UPI`, `Imported UPI`) in strict reverse-chronological order.
- **Dark Neo-FinTech Aesthetics:** High-contrast palette (`#06090F`, emerald `#10B981`, amber `#F59E0B`), tactile feedback, no emoji clutter, and strict WCAG 2.1 AA accessibility.

### Running Payments Server
```bash
cd modules/payments
node --experimental-strip-types src/server/index.ts
```
Active at: `http://localhost:4002`

### Running Payments Test Suite
```bash
cd modules/payments
NODE_ENV=test node --experimental-strip-types --test "src/__tests__/"*.test.ts
```
All **43 automated unit, integration, and hidden edge-case tests** pass.

---

## Role 1: Budget Setup & Allocation (`backend` & `frontend`)

Enables users to set starting capital, operational currency, active cycle timeframe, and create/manage custom spending categories with dedicated spending limits.

### 1. Backend Setup (FastAPI)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8001
```
- Base URL: `http://localhost:8001`
- Swagger Documentation: `http://localhost:8001/docs`

### 2. Frontend Setup (React + Vite + Tailwind)
```bash
cd frontend
npm install
npm run dev
```
- App URL: `http://localhost:5173`

### 3. Run Budget Setup Tests
```bash
python3 backend/tests/test_budget_setup.py
```
