import uuid
from datetime import datetime
from typing import List
from fastapi import APIRouter, HTTPException, status
from shared.schemas import (
    BudgetInitRequest,
    UpdateBudgetConfigRequest,
    AddCategoryRequest,
    UpdateCapsRequest,
    EditCategoryRequest,
    BudgetAllocationStatus,
    BudgetPlan,
    CategoryItem,
    MessageResponse,
)
from shared.store import (
    get_active_budget_raw,
    save_active_budget_raw,
    clear_active_budget,
    read_store,
    write_store,
)

router = APIRouter(prefix="/api/v1/budget", tags=["Role 1: Budget Setup"])


def _validate_date_string(date_str: str, field_name: str) -> None:
    """Validate ISO YYYY-MM-DD date format."""
    try:
        datetime.strptime(date_str.strip(), "%Y-%m-%d")
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {field_name} format ('{date_str}'). Expected ISO date format 'YYYY-MM-DD'.",
        )


def _load_active_plan() -> BudgetPlan:
    """Helper to fetch active plan or raise 404."""
    data = get_active_budget_raw()
    if not data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active budget plan found. Please initialize a budget plan first.",
        )
    return BudgetPlan(**data)


# ---------------------------------------------------------------------------
# 1. Initial Budget Configuration Endpoints
# ---------------------------------------------------------------------------

@router.post("/init", response_model=BudgetPlan, status_code=status.HTTP_200_OK)
def initialize_budget(payload: BudgetInitRequest):
    """
    Initializes a new budget plan with starting capital, currency, cycle dates,
    and optional initial spending categories (such as Food, Booking, Travel, Utilities).
    """
    if payload.total_budget <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Total budget must be a positive number greater than zero.",
        )

    _validate_date_string(payload.cycle_start, "cycle_start")
    _validate_date_string(payload.cycle_end, "cycle_end")

    if payload.cycle_end < payload.cycle_start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Budget cycle end date cannot be earlier than cycle start date.",
        )

    # Clean and validate initial category list
    seen_names = set()
    cleaned_categories: List[CategoryItem] = []
    for c in payload.categories:
        clean_name = c.name.strip()
        if not clean_name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Category name cannot be empty.",
            )
        lower_name = clean_name.lower()
        if lower_name in seen_names:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Duplicate category name '{clean_name}' in initial category list.",
            )
        if c.allocated_amount < 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Allocated amount for '{clean_name}' cannot be negative.",
            )
        seen_names.add(lower_name)
        cat_id = c.category_id.strip() if c.category_id else f"cat_{uuid.uuid4().hex[:6]}"
        cleaned_categories.append(
            CategoryItem(
                category_id=cat_id,
                name=clean_name,
                allocated_amount=c.allocated_amount,
            )
        )

    allocated_sum = sum(c.allocated_amount for c in cleaned_categories)
    if allocated_sum > payload.total_budget:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Sum of category allocations ({allocated_sum}) exceeds total budget ({payload.total_budget}).",
        )

    plan = BudgetPlan(
        budget_id=f"bud_{uuid.uuid4().hex[:8]}",
        total_budget=payload.total_budget,
        currency=payload.currency.strip().upper() if payload.currency else "INR",
        cycle_start=payload.cycle_start.strip(),
        cycle_end=payload.cycle_end.strip(),
        categories=cleaned_categories,
    )

    save_active_budget_raw(plan.model_dump())
    return plan


@router.get("/current", response_model=BudgetPlan)
def get_current_budget():
    """Returns the current active budget plan."""
    return _load_active_plan()


@router.put("/config", response_model=BudgetPlan)
def update_budget_config(payload: UpdateBudgetConfigRequest):
    """
    Updates global budget parameters (total budget, currency, or cycle dates)
    without resetting existing categories, ensuring total budget is not lowered
    below the sum of already allocated categories.
    """
    plan = _load_active_plan()

    # Validate & update dates if provided
    new_start = payload.cycle_start.strip() if payload.cycle_start else plan.cycle_start
    new_end = payload.cycle_end.strip() if payload.cycle_end else plan.cycle_end

    if payload.cycle_start:
        _validate_date_string(payload.cycle_start, "cycle_start")
    if payload.cycle_end:
        _validate_date_string(payload.cycle_end, "cycle_end")

    if new_end < new_start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Budget cycle end date cannot be earlier than cycle start date.",
        )

    # Validate & update total budget if provided
    if payload.total_budget is not None:
        if payload.total_budget <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Total budget must be greater than zero.",
            )
        allocated_sum = sum(c.allocated_amount for c in plan.categories)
        if payload.total_budget < allocated_sum:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"New total budget ({plan.currency} {payload.total_budget:,.2f}) cannot be less than "
                    f"currently allocated category sum ({plan.currency} {allocated_sum:,.2f})."
                ),
            )
        plan.total_budget = payload.total_budget

    if payload.currency:
        clean_curr = payload.currency.strip().upper()
        if clean_curr:
            plan.currency = clean_curr

    plan.cycle_start = new_start
    plan.cycle_end = new_end

    save_active_budget_raw(plan.model_dump())
    return plan


# ---------------------------------------------------------------------------
# 2. Allocation Status & Summary
# ---------------------------------------------------------------------------

@router.get("/status", response_model=BudgetAllocationStatus)
def get_allocation_status():
    """
    Calculates and returns current budget allocation metrics, unallocated buffer,
    percentage allocated, and explicit warning if funds remain unallocated.
    """
    plan = _load_active_plan()
    allocated_sum = sum(c.allocated_amount for c in plan.categories)
    unallocated = max(0.0, plan.total_budget - allocated_sum)
    pct = round((allocated_sum / plan.total_budget) * 100, 2) if plan.total_budget > 0 else 0.0
    is_full = (allocated_sum >= plan.total_budget)
    has_buffer = (unallocated > 0)

    warning_msg = None
    if has_buffer:
        warning_msg = (
            f"Unallocated funds remain: {plan.currency} {unallocated:,.2f} is not yet "
            f"assigned to any spending category."
        )

    return BudgetAllocationStatus(
        budget_id=plan.budget_id,
        currency=plan.currency,
        total_budget=plan.total_budget,
        allocated_amount=allocated_sum,
        unallocated_amount=unallocated,
        percentage_allocated=pct,
        is_fully_allocated=is_full,
        categories_count=len(plan.categories),
        has_unallocated_funds=has_buffer,
        warning=warning_msg,
    )


# ---------------------------------------------------------------------------
# 3. Custom Category Management Endpoints (CRUD)
# ---------------------------------------------------------------------------

@router.get("/categories", response_model=List[CategoryItem])
def list_categories():
    """Returns all custom spending categories for the active budget plan."""
    plan = _load_active_plan()
    return plan.categories


@router.post("/categories", response_model=BudgetPlan, status_code=status.HTTP_201_CREATED)
def add_budget_category(payload: AddCategoryRequest):
    """
    Creates a new custom budget category with a spending cap.
    Validates non-empty name, uniqueness, and ensures allocation does not exceed remaining buffer.
    """
    plan = _load_active_plan()

    clean_name = payload.name.strip()
    if not clean_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Category name cannot be empty.",
        )

    if any(c.name.lower() == clean_name.lower() for c in plan.categories):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Category '{clean_name}' already exists. Category names must be unique.",
        )

    if payload.allocated_amount < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Allocated spending cap cannot be negative.",
        )

    current_allocated = sum(c.allocated_amount for c in plan.categories)
    if current_allocated + payload.allocated_amount > plan.total_budget:
        remaining = max(0.0, plan.total_budget - current_allocated)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Allocation ({plan.currency} {payload.allocated_amount:,.2f}) exceeds remaining unallocated "
                f"buffer ({plan.currency} {remaining:,.2f} left)."
            ),
        )

    new_cat = CategoryItem(
        category_id=f"cat_{uuid.uuid4().hex[:6]}",
        name=clean_name,
        allocated_amount=payload.allocated_amount,
    )
    plan.categories.append(new_cat)
    save_active_budget_raw(plan.model_dump())
    return plan


@router.get("/categories/{category_id}", response_model=CategoryItem)
def get_category_by_id(category_id: str):
    """Fetches a single budget category by its unique category_id."""
    plan = _load_active_plan()
    cat = next((c for c in plan.categories if c.category_id == category_id), None)
    if not cat:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category with ID '{category_id}' not found.",
        )
    return cat


@router.put("/categories/{category_id}", response_model=BudgetPlan)
def update_budget_category(category_id: str, payload: EditCategoryRequest):
    """
    Updates an existing category's name and/or allocated spending cap.
    Validates name uniqueness and enforces overall budget ceiling.
    """
    plan = _load_active_plan()
    target_idx = None
    for idx, c in enumerate(plan.categories):
        if c.category_id == category_id:
            target_idx = idx
            break

    if target_idx is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category with ID '{category_id}' not found.",
        )

    target_cat = plan.categories[target_idx]

    # Validate & update name if provided
    if payload.name is not None:
        clean_name = payload.name.strip()
        if not clean_name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Category name cannot be empty.",
            )
        for idx, c in enumerate(plan.categories):
            if idx != target_idx and c.name.lower() == clean_name.lower():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Category '{clean_name}' already exists. Names must be unique.",
                )
        target_cat.name = clean_name

    # Validate & update allocated cap if provided
    if payload.allocated_amount is not None:
        if payload.allocated_amount < 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Allocated spending cap cannot be negative.",
            )
        other_sum = sum(
            c.allocated_amount for idx, c in enumerate(plan.categories) if idx != target_idx
        )
        if other_sum + payload.allocated_amount > plan.total_budget:
            max_allowed = max(0.0, plan.total_budget - other_sum)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"New cap ({plan.currency} {payload.allocated_amount:,.2f}) exceeds total budget limit. "
                    f"Maximum allowed cap for this category is {plan.currency} {max_allowed:,.2f}."
                ),
            )
        target_cat.allocated_amount = payload.allocated_amount

    plan.categories[target_idx] = target_cat
    save_active_budget_raw(plan.model_dump())
    return plan


@router.delete("/categories/{category_id}", response_model=BudgetPlan)
def delete_budget_category(category_id: str):
    """
    Deletes a spending category by ID and returns allocated funds to the unallocated buffer.
    """
    plan = _load_active_plan()
    initial_len = len(plan.categories)
    plan.categories = [c for c in plan.categories if c.category_id != category_id]

    if len(plan.categories) == initial_len:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category with ID '{category_id}' not found.",
        )

    save_active_budget_raw(plan.model_dump())
    return plan


@router.put("/caps", response_model=BudgetPlan)
def update_category_caps(payload: UpdateCapsRequest):
    """
    Batch updates spending caps across multiple categories in the active budget.
    """
    plan = _load_active_plan()

    seen_names = set()
    cleaned_categories: List[CategoryItem] = []
    for c in payload.categories:
        clean_name = c.name.strip()
        if not clean_name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Category name cannot be empty.",
            )
        lower_name = clean_name.lower()
        if lower_name in seen_names:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Duplicate category name '{clean_name}'.",
            )
        if c.allocated_amount < 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Allocated amount for '{clean_name}' cannot be negative.",
            )
        seen_names.add(lower_name)
        cleaned_categories.append(
            CategoryItem(
                category_id=c.category_id,
                name=clean_name,
                allocated_amount=c.allocated_amount,
            )
        )

    new_sum = sum(c.allocated_amount for c in cleaned_categories)
    if new_sum > plan.total_budget:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Updated caps sum ({new_sum}) exceeds total budget ({plan.total_budget}).",
        )

    plan.categories = cleaned_categories
    save_active_budget_raw(plan.model_dump())
    return plan


# ---------------------------------------------------------------------------
# 4. Budget Reset Endpoint
# ---------------------------------------------------------------------------

@router.delete("/reset", response_model=MessageResponse)
def reset_budget_plan():
    """
    Resets the active budget plan.
    """
    plan = _load_active_plan()
    clear_active_budget()
    return MessageResponse(
        message="Active budget plan has been successfully reset.",
        budget_id=plan.budget_id,
    )
