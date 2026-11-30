import json
import urllib.request
import urllib.error
import unittest

BASE_URL = "http://localhost:8001"


def api_request(path: str, method: str = "GET", body: dict | None = None):
    url = f"{BASE_URL}{path}"
    headers = {"Content-Type": "application/json"}
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            status_code = resp.getcode()
            response_data = json.loads(resp.read().decode("utf-8"))
            return status_code, response_data
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        try:
            err_json = json.loads(err_body)
        except Exception:
            err_json = {"detail": err_body}
        return e.code, err_json


class TestCompleteBudgetSetupBackend(unittest.TestCase):

    def test_01_health_check(self):
        status, data = api_request("/")
        self.assertEqual(status, 200)
        self.assertEqual(data["status"], "online")
        self.assertIn("Role 1", data["role"])

    def test_02_negative_or_zero_budget_rejected(self):
        # Zero budget
        status, _ = api_request("/api/v1/budget/init", "POST", {
            "total_budget": 0,
            "currency": "INR",
            "cycle_start": "2026-11-01",
            "cycle_end": "2026-11-30",
            "categories": []
        })
        self.assertIn(status, [400, 422])

        # Negative budget
        status, _ = api_request("/api/v1/budget/init", "POST", {
            "total_budget": -5000,
            "currency": "INR",
            "cycle_start": "2026-11-01",
            "cycle_end": "2026-11-30",
            "categories": []
        })
        self.assertIn(status, [400, 422])

    def test_03_invalid_dates_rejected(self):
        # Malformed date string
        status, data = api_request("/api/v1/budget/init", "POST", {
            "total_budget": 50000,
            "currency": "INR",
            "cycle_start": "invalid-date",
            "cycle_end": "2026-11-30",
            "categories": []
        })
        self.assertEqual(status, 400)
        self.assertIn("expected iso date format", data.get("detail", "").lower())

        # End date earlier than start date
        status, data = api_request("/api/v1/budget/init", "POST", {
            "total_budget": 50000,
            "currency": "INR",
            "cycle_start": "2026-11-30",
            "cycle_end": "2026-11-01",
            "categories": []
        })
        self.assertEqual(status, 400)
        self.assertIn("earlier", data.get("detail", "").lower())

    def test_04_init_empty_categories_graceful(self):
        status, data = api_request("/api/v1/budget/init", "POST", {
            "total_budget": 30000,
            "currency": "INR",
            "cycle_start": "2026-11-01",
            "cycle_end": "2026-11-30",
            "categories": []
        })
        self.assertEqual(status, 200)
        self.assertIn("budget_id", data)
        self.assertEqual(data["total_budget"], 30000)
        self.assertEqual(data["currency"], "INR")
        self.assertEqual(data["cycle_start"], "2026-11-01")
        self.assertEqual(data["cycle_end"], "2026-11-30")
        self.assertEqual(data["categories"], [])

    def test_05_init_duplicate_categories_rejected(self):
        status, data = api_request("/api/v1/budget/init", "POST", {
            "total_budget": 30000,
            "currency": "INR",
            "cycle_start": "2026-11-01",
            "cycle_end": "2026-11-30",
            "categories": [
                {"category_id": "c1", "name": "Food", "allocated_amount": 5000},
                {"category_id": "c2", "name": "food", "allocated_amount": 4000}
            ]
        })
        self.assertEqual(status, 400)
        self.assertIn("duplicate", data.get("detail", "").lower())

    def test_06_init_over_allocated_rejected(self):
        status, data = api_request("/api/v1/budget/init", "POST", {
            "total_budget": 10000,
            "currency": "INR",
            "cycle_start": "2026-11-01",
            "cycle_end": "2026-11-30",
            "categories": [
                {"category_id": "c1", "name": "Food", "allocated_amount": 6000},
                {"category_id": "c2", "name": "Booking", "allocated_amount": 5000}
            ]
        })
        self.assertEqual(status, 400)
        self.assertIn("exceed", data.get("detail", "").lower())

    def test_07_add_category_and_data_contract(self):
        # Initialize standard budget
        status, plan = api_request("/api/v1/budget/init", "POST", {
            "total_budget": 25000,
            "currency": "INR",
            "cycle_start": "2026-11-01",
            "cycle_end": "2026-11-30",
            "categories": [
                {"category_id": "cat_food", "name": "Food", "allocated_amount": 7500}
            ]
        })
        self.assertEqual(status, 200)

        # Add second category: Booking
        status, updated = api_request("/api/v1/budget/categories", "POST", {
            "name": "Booking",
            "allocated_amount": 5000
        })
        self.assertIn(status, [200, 201])
        self.assertEqual(len(updated["categories"]), 2)

        # Verify exact contract fields
        self.assertIn("budget_id", updated)
        self.assertIsInstance(updated["budget_id"], str)
        self.assertEqual(updated["total_budget"], 25000)
        self.assertEqual(updated["currency"], "INR")
        self.assertEqual(updated["cycle_start"], "2026-11-01")
        self.assertEqual(updated["cycle_end"], "2026-11-30")
        for cat in updated["categories"]:
            self.assertIn("category_id", cat)
            self.assertIn("name", cat)
            self.assertIn("allocated_amount", cat)

    def test_08_duplicate_category_add_rejected(self):
        status, data = api_request("/api/v1/budget/categories", "POST", {
            "name": "food",
            "allocated_amount": 1000
        })
        self.assertEqual(status, 400)
        self.assertIn("already exists", data.get("detail", "").lower())

    def test_09_category_exceeding_buffer_rejected(self):
        status, data = api_request("/api/v1/budget/categories", "POST", {
            "name": "Luxury Travel",
            "allocated_amount": 999999
        })
        self.assertEqual(status, 400)
        self.assertIn("exceed", data.get("detail", "").lower())

    def test_10_list_categories_and_get_by_id(self):
        status, cats = api_request("/api/v1/budget/categories")
        self.assertEqual(status, 200)
        self.assertIsInstance(cats, list)
        self.assertGreaterEqual(len(cats), 1)

        first_id = cats[0]["category_id"]
        status, single_cat = api_request(f"/api/v1/budget/categories/{first_id}")
        self.assertEqual(status, 200)
        self.assertEqual(single_cat["category_id"], first_id)

    def test_11_edit_category(self):
        status, cats = api_request("/api/v1/budget/categories")
        booking_cat = next((c for c in cats if "Booking" in c["name"]), cats[0])

        status, updated = api_request(f"/api/v1/budget/categories/{booking_cat['category_id']}", "PUT", {
            "name": "Travel & Booking",
            "allocated_amount": 6000
        })
        self.assertEqual(status, 200)
        edited = next(c for c in updated["categories"] if c["category_id"] == booking_cat["category_id"])
        self.assertEqual(edited["name"], "Travel & Booking")
        self.assertEqual(edited["allocated_amount"], 6000)

    def test_12_allocation_status_and_warning(self):
        status, stat = api_request("/api/v1/budget/status")
        self.assertEqual(status, 200)
        self.assertEqual(stat["total_budget"], 25000)
        self.assertTrue(stat["has_unallocated_funds"])
        self.assertIsNotNone(stat["warning"])
        self.assertIn("unallocated funds remain", stat["warning"].lower())

    def test_13_update_budget_config(self):
        # Update total budget
        status, plan = api_request("/api/v1/budget/config", "PUT", {
            "total_budget": 35000,
            "currency": "INR"
        })
        self.assertEqual(status, 200)
        self.assertEqual(plan["total_budget"], 35000)

        # Trying to lower total_budget below allocated sum should fail
        status, err = api_request("/api/v1/budget/config", "PUT", {
            "total_budget": 5000
        })
        self.assertEqual(status, 400)
        self.assertIn("cannot be less than", err.get("detail", "").lower())

    def test_14_delete_category_releases_funds(self):
        status, cats = api_request("/api/v1/budget/categories")
        initial_count = len(cats)
        target = cats[0]

        status, updated = api_request(f"/api/v1/budget/categories/{target['category_id']}", "DELETE")
        self.assertEqual(status, 200)
        self.assertEqual(len(updated["categories"]), initial_count - 1)

    def test_15_reset_budget(self):
        status, res = api_request("/api/v1/budget/reset", "DELETE")
        self.assertEqual(status, 200)
        self.assertIn("reset", res["message"].lower())

        # Subsequent GET should return 404
        status, _ = api_request("/api/v1/budget/current")
        self.assertEqual(status, 404)


if __name__ == "__main__":
    unittest.main()
