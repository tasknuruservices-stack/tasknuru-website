#!/usr/bin/env python3
"""Read-only TaskNuru order sync. Sends only tracking fields to the secured website endpoint."""
import json
import os
import getpass
import urllib.request
import urllib.error
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
ORDERS_FILE = BASE_DIR / "tasknuru_orders.json"
HISTORY_FILE = BASE_DIR / "tasknuru_order_history.json"
ENDPOINT = "https://tasknuru.com/.netlify/functions/sync-orders"

def load_json(path):
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8") as f:
        data = json.load(f)
    return data if isinstance(data, list) else []

def main():
    print("=" * 55)
    print("TASKNURU WEBSITE ORDER SYNC")
    print("READ-ONLY: local order files will not be changed.")
    print("=" * 55)
    if not ORDERS_FILE.exists():
        print("Could not find tasknuru_orders.json beside this script.")
        return
    orders = load_json(ORDERS_FILE)
    history = load_json(HISTORY_FILE)
    safe_orders = []
    for o in orders:
        if not isinstance(o, dict):
            continue
        safe_orders.append({
            "reference": o.get("reference", ""),
            "phone": o.get("phone", ""),
            "service": o.get("service", ""),
            "status": o.get("status") or "PENDING",
            "payment_status": o.get("payment_status") or "PENDING",
            "created_at": o.get("created_at", "")
        })
    safe_history = []
    for h in history:
        if not isinstance(h, dict):
            continue
        safe_history.append({
            "event_id": h.get("event_id", ""),
            "order_reference": h.get("order_reference", ""),
            "action": h.get("action", ""),
            "from_status": h.get("from_status"),
            "to_status": h.get("to_status"),
            "created_at": h.get("created_at", "")
        })
    print(f"Orders ready: {len(safe_orders)}")
    print(f"History events ready: {len(safe_history)}")
    token = getpass.getpass("Enter the Netlify TASKNURU_SYNC_TOKEN (input hidden): ").strip()
    if not token:
        print("No token entered. Nothing was sent.")
        return
    payload = json.dumps({"orders": safe_orders, "history": safe_history}).encode("utf-8")
    req = urllib.request.Request(
        ENDPOINT, data=payload, method="POST",
        headers={"Content-Type": "application/json", "X-TaskNuru-Sync-Token": token}
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            result = json.loads(response.read().decode("utf-8"))
            print("Server response:", result)
    except urllib.error.HTTPError as e:
        print("Sync failed with HTTP", e.code)
        print(e.read().decode("utf-8", errors="replace")[:500])
    except Exception as e:
        print("Sync failed:", e)

if __name__ == "__main__":
    main()
