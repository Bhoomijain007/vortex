# Budget Planner — Role 1: Budget Setup & Allocation

Budget Planner application initialization module. Enables users to set their starting capital, operational currency, active cycle timeframe, and create/manage custom spending categories (Food, Booking, Travel, Utilities) with dedicated spending limits.

## Project Structure

```text
budget-planner/
├── backend/
│   ├── modules/
│   │   └── budget_setup/
│   │       ├── __init__.py
│   │       └── router.py         # Full Role 1 API router & business logic
│   ├── shared/
│   │   ├── __init__.py
│   │   ├── schemas.py            # Pydantic schemas & shared contracts
│   │   └── store.py              # Repository & persistence layer
│   ├── tests/
│   │   └── test_budget_setup.py  # 15 automated unit & integration tests
│   ├── budget_data.json          # Local persistence data store
│   ├── main.py                   # FastAPI entrypoint
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.ts         # Frontend API client
│   │   ├── modules/
│   │   │   └── budget-setup/
│   │   │       └── BudgetSetupView.tsx # Role 1 Setup UI
│   │   ├── types/
│   │   │   └── contracts.ts      # Shared TypeScript data contracts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

## Getting Started

### 1. Backend Setup (FastAPI)

```bash
cd backend

# Create & activate virtual environment (if not already done)
python3 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start backend server
uvicorn main:app --reload --port 8001
```

- Base URL: `http://localhost:8001`
- Swagger Documentation: `http://localhost:8001/docs`

### 2. Frontend Setup (React + Vite + Tailwind)

```bash
cd frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```

- App URL: `http://localhost:5173`

### 3. Run Automated Tests

```bash
python3 backend/tests/test_budget_setup.py
```

## Shared Data Contract (`BudgetPlan`)

The output produced and saved by this module for consumption by downstream modules:

```json
{
  "budget_id": "bud_0336d9b5",
  "total_budget": 50000.0,
  "currency": "INR",
  "cycle_start": "2026-11-01",
  "cycle_end": "2026-11-30",
  "categories": [
    { "category_id": "cat_food", "name": "Food", "allocated_amount": 15000.0 },
    { "category_id": "cat_booking", "name": "Booking", "allocated_amount": 12000.0 },
    { "category_id": "cat_travel", "name": "Travel", "allocated_amount": 8000.0 },
    { "category_id": "cat_utilities", "name": "Utilities", "allocated_amount": 5000.0 }
  ]
}
```

## API Endpoints (Role 1)

- `POST /api/v1/budget/init`: Initialize budget and starter categories
- `GET /api/v1/budget/current`: Get active budget plan
- `PUT /api/v1/budget/config`: Update total budget, currency, or cycle dates
- `GET /api/v1/budget/status`: Get allocation metrics, unallocated buffer, and warning
- `GET /api/v1/budget/categories`: List all spending categories
- `POST /api/v1/budget/categories`: Add custom category
- `GET /api/v1/budget/categories/{category_id}`: Get single category details
- `PUT /api/v1/budget/categories/{category_id}`: Edit category name and/or limit
- `DELETE /api/v1/budget/categories/{category_id}`: Remove category and release funds
- `PUT /api/v1/budget/caps`: Batch update category caps
- `DELETE /api/v1/budget/reset`: Reset active budget plan
