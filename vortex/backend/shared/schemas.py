from pydantic import BaseModel, Field
from typing import List, Optional


class CategoryItem(BaseModel):
    category_id: str
    name: str
    allocated_amount: float = Field(..., ge=0)


class BudgetInitRequest(BaseModel):
    total_budget: float = Field(..., gt=0)
    currency: str = "INR"
    cycle_start: str  # YYYY-MM-DD
    cycle_end: str    # YYYY-MM-DD
    categories: List[CategoryItem] = []


class UpdateBudgetConfigRequest(BaseModel):
    total_budget: Optional[float] = Field(None, gt=0)
    currency: Optional[str] = None
    cycle_start: Optional[str] = None
    cycle_end: Optional[str] = None


class AddCategoryRequest(BaseModel):
    name: str
    allocated_amount: float = Field(..., ge=0)


class UpdateCapsRequest(BaseModel):
    categories: List[CategoryItem]


class EditCategoryRequest(BaseModel):
    name: Optional[str] = None
    allocated_amount: Optional[float] = Field(None, ge=0)


class BudgetAllocationStatus(BaseModel):
    budget_id: str
    currency: str
    total_budget: float
    allocated_amount: float
    unallocated_amount: float
    percentage_allocated: float
    is_fully_allocated: bool
    categories_count: int
    has_unallocated_funds: bool
    warning: Optional[str] = None


class BudgetPlan(BaseModel):
    budget_id: str
    total_budget: float
    currency: str
    cycle_start: str
    cycle_end: str
    categories: List[CategoryItem]


class MessageResponse(BaseModel):
    message: str
    budget_id: Optional[str] = None
