import json
from pathlib import Path
from typing import Dict, Any, Optional

DATA_FILE = Path(__file__).resolve().parent.parent / "budget_data.json"

DEFAULT_STATE: Dict[str, Any] = {
    "budget_plan": None,
    "transactions": []
}


def read_store() -> Dict[str, Any]:
    """Reads the local JSON store. Creates default state if file doesn't exist."""
    if not DATA_FILE.exists():
        write_store(DEFAULT_STATE)
        return dict(DEFAULT_STATE)
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, OSError):
        write_store(DEFAULT_STATE)
        return dict(DEFAULT_STATE)


def write_store(data: Dict[str, Any]) -> None:
    """Writes the data to local JSON store atomically."""
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


# Data Access Layer / Repository functions (swappable when connecting a real DB)
def get_active_budget_raw() -> Optional[Dict[str, Any]]:
    """Retrieve raw active budget plan from storage."""
    store = read_store()
    return store.get("budget_plan")


def save_active_budget_raw(plan_dict: Dict[str, Any]) -> None:
    """Persist active budget plan to storage."""
    store = read_store()
    store["budget_plan"] = plan_dict
    write_store(store)


def clear_active_budget() -> None:
    """Reset the active budget plan in storage."""
    store = read_store()
    store["budget_plan"] = None
    write_store(store)
