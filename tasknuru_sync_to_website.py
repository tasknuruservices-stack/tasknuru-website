#!/usr/bin/env python3
"""Read-only TaskNuru order sync. Keep this script beside the two JSON data files."""
import json, os, urllib.request, urllib.error
from pathlib import Path

BASE = Path(__file__).resolve().parent
ORDERS_FILE = BASE / "tasknuru_orders.json"
HISTORY_FILE = BASE / "tasknuru_order_history.json"
ENDPOINT = os.environ.get("TASKNURU_SYNC_URL", "https://tasknuru.com/.netlify/functions/sync-orders")
TOKEN = os.environ.get("TASKNURU_SYNC_TOKEN", "")

def load(path):
    if not path.exists(): return []
    with path.open("r", encoding="utf-8") as f: data = json.load(f)
    if isinstance(data, dict):
        for key in ("orders", "history", "records", "data"):
            if isinstance(data.get(key), list): return data[key]
        return list(data.values()) if all(isinstance(v, dict) for v in data.values()) else []
    return data if isinstance(data, list) else []

def pick(obj, *keys, default=""):
    for key in keys:
        if key in obj and obj[key] not in (None, ""): return obj[key]
    return default

def main():
    if not TOKEN:
        raise SystemExit("Set TASKNURU_SYNC_TOKEN in your environment first. Never paste it into this script.")
    if not ORDERS_FILE.exists(): raise SystemExit(f"Missing {ORDERS_FILE.name}. Put this script beside your TaskNuru JSON files.")
    orders = load(ORDERS_FILE)
    histories = load(HISTORY_FILE)
    by_ref = {}
    for ev in histories:
        if not isinstance(ev, dict): continue
        ref = str(pick(ev,"order_id","order_reference","order_ref","reference","orderId"))
        if ref: by_ref.setdefault(ref, []).append({"status":pick(ev,"status","new_status","event"),"date":pick(ev,"created_at","timestamp","date","updated_at")})
    payload=[]
    for o in orders:
        if not isinstance(o,dict): continue
        ref=str(pick(o,"order_id","order_reference","order_ref","reference","orderId","id"))
        phone=str(pick(o,"phone","phone_number","customer_phone","customerPhone","mobile"))
        if not ref or not phone: continue
        payload.append({"reference":ref,"phone":phone,"service":pick(o,"service","service_name","type","title",default="TaskNuru service"),"status":pick(o,"status",default="PENDING"),"paymentStatus":pick(o,"payment_status","paymentStatus","payment_status_name",default="UNKNOWN"),"createdAt":pick(o,"created_at","createdAt","date","timestamp"),"history":by_ref.get(ref,[])})
    if not payload: raise SystemExit("No orders with recognised reference and phone fields were found. Do not edit your data; ask for help mapping its field names.")
    req=urllib.request.Request(ENDPOINT,data=json.dumps({"orders":payload}).encode(),headers={"Content-Type":"application/json","Authorization":"Bearer "+TOKEN},method="POST")
    try:
        with urllib.request.urlopen(req,timeout=30) as response: print(response.read().decode())
    except urllib.error.HTTPError as e: raise SystemExit(f"Sync failed: HTTP {e.code}: {e.read().decode()}")
    print("Local JSON files were read only; they were not changed.")
if __name__=="__main__": main()
