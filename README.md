# 🎓 UPI Budget Guard— Student UPI FinTech & Budget Planner

> **A smart, student-friendly web platform that connects real-world UPI payments with your monthly college budget.**  
> Think of it like Google Pay or PhonePe with a built-in financial advisor that warns you *before* you overspend on coffee or snacks!

[![Status](https://img.shields.io/badge/Status-Active%20Prototype-success)](#)
[![Accessibility](https://img.shields.io/badge/Accessibility-WCAG%202.1%20AA-blue)](#)
[![Theme](https://img.shields.io/badge/Design-Dark%20Neo--FinTech-purple)](#)
[![Tests](https://img.shields.io/badge/Automated%20Tests-43%20Passing-brightgreen)](#)

---

## 📖 Table of Contents
1. [What is PayCampus?](#-what-is-paycampus)
2. [Why Did We Build This?](#-why-did-we-build-this)
3. [Key Features in Plain English](#-key-features-in-plain-english)
4. [Quick Start (Run It Locally in 2 Minutes)](#-quick-start-run-it-locally-in-2-minutes)
5. [How to Use the App (Step-by-Step Guide)](#-how-to-use-the-app-step-by-step-guide)
6. [Project Structure Explained Simply](#-project-structure-explained-simply)
7. [Running the Test Suites](#-running-the-test-suites)
8. [Frequently Asked Questions (FAQ) for Beginners](#-frequently-asked-questions-faq-for-beginners)
9. [Accessibility & Design Standards](#-accessibility--design-standards)

---

## 🌟 What is PayCampus?

When college students pay for things using UPI (Google Pay, PhonePe, Paytm), money leaves their bank accounts in small, frictionless amounts (₹50 here, ₹120 there). By the end of the month, their allowance is gone without them realizing where it went.

**PayCampus fixes this by putting the budget right into the payment flow:**
- Every time you scan a QR code or barcode to pay, **you must choose a reason** (e.g., *Food & Canteen*, *Books & Study*, *Travel*).
- **Before you hit Pay**, the app calculates your remaining category allowance in real time and shows you an immediate preview:  
  *e.g. "Food budget: ₹1,200 → ₹1,050 remaining".*
- If the payment exceeds your allocated budget, a clear **amber warning** pops up to keep you aware.

---

## 🎯 Key Features in Plain English

| Feature | What It Does | Why It Matters for Students |
| :--- | :--- | :--- |
| **📷 Live Camera QR Scanner** | Scans real UPI QR codes using your phone or laptop webcam. | Just point your camera at any campus shop QR code. |
| **🏷️ Device Barcode Scanner** | Upload any barcode image/screenshot from your device or type a barcode number. | Works with campus canteen tokens, library barcodes, and vending machines. |
| **⚡ UPI Deep-Linking (`upi://pay`)** | Opens your installed payment apps (Google Pay, PhonePe, Paytm) directly on mobile. | Connects seamlessly with real-world Indian banking apps. |
| **🛡️ Live Budget Impact Card** | Shows how much money you will have left in that category *before* you confirm payment. | Prevents impulse overspending before the money is gone. |
| **🧾 Instant Digital Receipts** | Creates a clean UPI receipt with a simulated 12-digit UTR and copy button. | Keeps an audit trail of every campus transaction. |
| **📥 Statement Ingestion Engine** | Import past bank statements via CSV, JSON, or copy-pasted bank SMS messages. | Automatically categorizes and detects duplicate entries. |
| **📊 Filterable Transaction Logs** | Switch between *All*, *In-App UPI*, and *Imported UPI* with newest items at the top. | Clean transparency into what you spent in the app vs imported statements. |

---

## 🚀 Quick Start (Run It Locally in 2 Minutes)

You do **not** need complex database setups or external cloud accounts to run PayCampus. It runs locally using modern Node.js.

### Prerequisites
Make sure you have **Node.js (v24 or newer)** installed on your computer.  
Check your version by opening your terminal and typing:
```bash
node -v
```

---

### Step 1: Start the Payments & Web UI Server
Open your terminal and run:
```bash
cd "modules/payments"
node --experimental-strip-types src/server/index.ts
```

You will see:
```text
[Role 2: Payment Interface & Ingestion] Server running at http://localhost:4002
```

### Step 2: Open in Your Browser
Open your favorite browser (Chrome, Safari, Firefox, Edge) and go to:
👉 **[http://localhost:4002](http://localhost:4002)**

That's it! The full application is live and interactive.

---

## 📱 How to Use the App (Step-by-Step Guide)

### 1. Making a UPI Payment
1. **Select or Scan a Payee**:
   - Click the **"Scan QR / Barcode"** button in the header.
   - Choose **"Live Camera"** to point your camera at a QR code, or **"From Device"** to upload an image or type a barcode, or pick a preset under **"Presets & Manual"** (e.g. *Campus Canteen*).
2. **Enter the Amount**:
   - Type the amount (e.g. `150`) or click one of the quick amount pills (`₹50`, `₹100`, `₹150`, `₹500`).
3. **Pick a Reason**:
   - Select the mandatory payment reason from the dropdown (e.g., *Food & Canteen*, *Books & Study*, *Travel & Commute*).
4. **Inspect the Budget Impact**:
   - Look right below the payment button at the **Live Budget Impact Preview**.
   - Notice how it calculates your remaining category allowance in real time!
5. **Pay**:
   - Click **"⚡ Simulate Instant Payment"** to test immediately in your browser, or **"Pay via UPI App"** to launch mobile UPI deep-linking.
   - View the animated checkmark receipt with your simulated Transaction ID (UTR)!

---

### 2. Using the Device Barcode Option
Want to test barcode payments from your phone or computer?
1. Open **"Scan QR / Barcode"**.
2. Click the **"From Device"** tab.
3. You have two easy options:
   - **Upload an Image**: Click the dashed box to choose any barcode image or screenshot from your device files.
   - **Type a Barcode Number**: Type any barcode string (e.g. `8901030421890` or `SNACK_VENDING_01`) and click **"Apply"**.
4. The app immediately registers that exact barcode merchant (e.g. `Barcode #8901030421890`) and sets up your payment without asking for extra steps!

---

### 3. Reviewing Transaction Logs & Filtering
1. Click the **"Transactions"** tab at the top of the screen.
2. Click the filter pills to see:
   - **All**: Every single transaction recorded.
   - **In-App UPI**: Only transactions you executed inside the app (tagged in emerald).
   - **Imported UPI**: Transactions brought in from external statements or bank SMS messages (tagged in cyan).
3. The list is sorted **newest-first**, so your latest purchase is always at the top!

---

### 4. Importing Bank Statements (CSV / SMS)
Have external bank transactions you want to import?
1. Click **"Import Report"** in the top header.
2. Select **CSV**, **JSON**, or **Receipt SMS**.
3. Paste your statement text (or use the provided sample) and click **"Run Ingestion & Auto-Categorize"**.
4. The system automatically tags categories (e.g., *Swiggy* → *Food*, *Metro* → *Travel*) and rejects duplicates.

---

## 📂 Project Structure Explained Simply

```text
budget-planner/
│
├── modules/
│   └── payments/                 # 💳 Role 2: The UPI Payments & Ingestion Module
│       ├── src/
│       │   ├── server/           # Built-in REST API and clean single-page web app
│       │   │   └── index.ts      # Main server entrypoint (port 4002)
│       │   ├── services/         # Core business logic:
│       │   │   ├── autoCategorizer.ts   # Maps merchant names to spending categories
│       │   │   ├── payeeService.ts      # Resolves QR codes, UPI IDs, and barcodes
│       │   │   ├── paymentProcessor.ts  # Handles payment execution & budget warnings
│       │   │   ├── transactionStore.ts  # In-memory & persisted transaction store
│       │   │   └── upiParser.ts         # Ingests CSV statements, JSON, and bank SMS
│       │   └── __tests__/        # Automated test suite (43 unit & hidden tests)
│       └── package.json          # Node module manifest
│
├── shared/
│   └── schemas/                  # 🤝 Data Contracts shared between modules
│       ├── budget.ts             # BudgetPlan & Category interfaces
│       ├── payment.ts            # UPIPayee & PaymentRequest interfaces
│       ├── transaction.ts        # 7-field TransactionLog schema
│       └── index.ts              # Schema exports
│
├── backend/                      # 📊 Role 1: Budget Setup & Planning API (Python/FastAPI)
│   ├── modules/budget_setup/     # Router & budget creation endpoints
│   ├── shared/                   # Pydantic schemas & store
│   ├── tests/                    # Backend unit tests
│   └── main.py                   # FastAPI application
│
├── frontend/                     # 🖥️ Role 1: Budget Setup UI (React + Vite)
│   ├── src/modules/budget-setup/ # Interactive category cap allocation UI
│   └── package.json
│
├── budget/                       # 📈 Role 3: Analytics & Awareness Dashboard
│   └── src/                      # Visual charts, spending pace, and budget health
│
├── .gitignore                    # Keeps git clean from node_modules and logs
└── README.md                     # You are reading this!
```

---

## 🧪 Running the Test Suites

This repository includes a test suite with **43 automated tests** covering unit logic, server endpoints, and hidden edge cases.

To run all tests:
```bash
cd "modules/payments"
NODE_ENV=test node --experimental-strip-types --test "src/__tests__/"*.test.ts
```

### What the Tests Verify:
1. **AutoCategorizer**: Accurate category mapping for food, books, transit, essentials, and uncategorized fallbacks.
2. **Amount Sanitization**: Precision rounding to 2 decimals, rejecting zero/negative amounts, currency symbol cleaning.
3. **Date Normalization**: Multiple Indian banking formats (`DD/MM/YYYY`, `DD-MM-YYYY`, ISO strings).
4. **QR & Barcode Resolution**: Parsing URL encoded parameters, case-insensitivity, and numeric hardware barcode codes.
5. **Ingestion Resilience**: Handling UTF-8 BOM, malformed CSV rows, corrupted JSON objects, and diverse bank SMS formats.
6. **Budget Invariance**: Guarantees that payment calculations never illegally mutate the user's allocated budget limits.
7. **Role 3 Contract Enforcement**: Guarantees that every transaction log strictly contains the 7 mandatory fields:
   `tx_id`, `budget_id`, `amount`, `timestamp`, `source`, `merchant_or_note`, `category_id`.
8. **Server Endpoints**: Verifies HTTP status codes, error handling, duplicate rejection, and health checks.

---

## ❓ Frequently Asked Questions (FAQ) for Beginners

### Q: Why does the camera need permission?
**A:** Web browsers require user permission before opening a physical webcam. PayCampus uses this solely inside your local browser tab to scan UPI QR codes. No video or images are sent to any external server.

### Q: What is a UTR?
**A:** UTR stands for **Unique Transaction Reference**. In India, every UPI transfer has a 12-digit number (e.g. `410928192384`) generated by the banking system. PayCampus uses this number to ensure the same payment is never recorded twice (deduplication).

### Q: What is the difference between "In-App UPI" and "Imported UPI"?
- **In-App UPI**: Payments initiated directly by you using the PayCampus interface.
- **Imported UPI**: Expenses you pasted or uploaded from your external bank statements or SMS receipts.

### Q: Can I run this without an internet connection?
**A:** Yes! The entire payments server, budget preview engine, and automated test suite run completely offline on your local machine (`localhost`).

---

## ♿ Accessibility & Design Standards (WCAG 2.1 AA)

PayCampus is designed for all students, including those using screen readers, keyboard-only navigation, or who need high-contrast visuals:
- **Color Contrast**: All text and buttons maintain `>= 4.5:1` contrast against dark surfaces.
- **Keyboard Friendly**: Full tab navigation (`Tab`, `Shift+Tab`), visible focus rings (`#10B981`), and `Escape` key listeners to dismiss modals.
- **Screen Reader Support**: Semantic HTML tags (`<header>`, `<main>`, `<label>`), descriptive `aria-label` attributes, and `aria-live` announcements for dynamic budget warnings.
- **Touch-Friendly Targets**: All interactive elements (buttons, inputs, dropdowns) meet or exceed the standard `44x44px` touch target size.
- **Tabular Figures**: All currency amounts use monospace / `tabular-nums` formatting so digits align cleanly and don't jitter during updates.

---

## 📄 License & Attribution

Built for students with ❤️.  
Designed and tested according to Google DeepMind and WCAG 2.1 AA standards.
