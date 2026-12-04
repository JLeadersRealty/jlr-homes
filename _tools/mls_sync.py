#!/usr/bin/env python3
"""Keeps live listing sites matched to the MLS (both SWIAR/Flexmls and Great Plains),
using the IDX Broker API. Runs hourly in the "Listing site updates" action, right after
the agents' sheet updates.

For every listing in listings.json it looks up the same home in IDX Broker's
featured (active) and sold/pending feeds for JLR's own listings, then:
  - status changed (active / pending / sold / back on market)  -> applied automatically
  - price changed by less than -40% / +25%                      -> applied automatically
  - bigger price jump, or the home is missing from both feeds   -> NOT applied; flagged in
    _tools/mls-sync-log.json ("needs_jamie") so the Morning Brief can surface it
    (a missing home usually means canceled, expired or withdrawn).
A listing can opt out with "mls_sync": false in listings.json.
The API key lives only in the IDXB_API_KEY repo secret.
"""
import json, os, re, sys, urllib.request, datetime

sys.path.insert(0, os.path.dirname(__file__))
import apply_updates as au  # reuses the same page/badge rebuild the agents' updates use

KEY = os.environ.get("IDXB_API_KEY", "").strip()
API = "https://api.idxbroker.com"
LOG = "_tools/mls-sync-log.json"
SUFFIX = {"street", "st", "drive", "dr", "avenue", "ave", "road", "rd", "lane", "ln", "court", "ct",
          "circle", "cir", "boulevard", "blvd", "place", "pl", "terrace", "ter", "way", "trail", "trl",
          "parkway", "pkwy", "highway", "hwy", "loop"}
DIRS = {"n", "s", "e", "w", "north", "south", "east", "west", "ne", "nw", "se", "sw"}

def get(path):
    req = urllib.request.Request(API + path, headers={
        "accesskey": KEY, "outputtype": "json", "apiversion": "1.8.0",
        "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "jlr-homes-mls-sync"})
    with urllib.request.urlopen(req, timeout=60) as r:
        body = r.read().decode("utf-8").strip()
    if not body: return []
    data = json.loads(body)
    if isinstance(data, dict):  # some versions key listings by id
        data = data.get("data", data)
        data = list(data.values()) if isinstance(data, dict) else data
    return [d for d in data if isinstance(d, dict)]

def addr_key(s):
    s = re.sub(r"[^a-z0-9 ]", " ", (s or "").lower())
    t = [w for w in s.split() if w]
    if not t: return ""
    num, rest = t[0], [w for w in t[1:] if w not in DIRS and w not in SUFFIX]
    return f"{num} {' '.join(rest[:2])}".strip()

def feed_addr(d):
    a = d.get("address") or " ".join(str(d.get(k) or "") for k in
                                     ("streetNumber", "streetDirection", "streetName", "streetSuffix"))
    return a

def feed_price(d):
    for k in ("listingPrice", "price", "listPrice", "soldPrice"):
        n = re.sub(r"[^\d]", "", str(d.get(k) or ""))
        if n: return int(n)
    return None

def feed_status(d):
    s = " ".join(str(d.get(k) or "") for k in ("propStatus", "idxStatus", "status")).lower()
    if "sold" in s or "closed" in s: return "sold"
    if "pend" in s or "contingen" in s or "under contract" in s: return "pending"
    if "active" in s or "new" in s or "back on market" in s or "coming" in s: return "active"
    return None

def now(): return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

def main():
    if not KEY:
        print("No IDXB_API_KEY secret; MLS sync skipped."); return
    feeds = {}
    for path, default in (("/clients/featured", "active"), ("/clients/soldpending", None)):
        try:
            rows = get(path)
        except Exception as e:
            print(f"Couldn't read {path}: {e}. MLS sync skipped (nothing changed)."); return
        print(f"{path}: {len(rows)} listings" + (f"; fields: {sorted(rows[0].keys())[:40]}" if rows else ""))
        for d in rows:
            k = addr_key(feed_addr(d))
            if not k: continue
            st = feed_status(d) or default
            # a sold/pending row wins over an active one for the same address
            if k in feeds and feeds[k]["status"] in ("pending", "sold") and st == "active": continue
            feeds[k] = {"status": st, "price": feed_price(d), "mls": d.get("listingID"),
                        "city": str(d.get("cityName") or "").lower()}
    if not feeds:
        print("Both MLS feeds came back empty; not touching any listing. "
              "Check IDX Broker > Account > Featured IDs has the JLR office/agent IDs for both MLSs.")
        return

    L = json.load(open("listings.json", encoding="utf-8"))
    log = json.load(open(LOG, encoding="utf-8")) if os.path.exists(LOG) else {}
    applied, flagged = 0, []
    for x in L:
        slug = x.get("slug")
        if x.get("mls_sync") is False or x.get("status") not in ("active", "pending", "sold"): continue
        m = feeds.get(addr_key(x.get("address")))
        if not m:
            flagged.append({"slug": slug, "issue": "not in either MLS feed (canceled, expired or withdrawn?)"})
            continue
        rows = []
        if m["status"] and m["status"] != x.get("status") and x.get("status") != "sold":
            v = "back-on-market" if (m["status"] == "active" and x.get("status") == "pending") else m["status"]
            rows.append(("status", v))
        cur = int(re.sub(r"\D", "", x.get("price") or "0") or 0)
        if m["price"] and cur and m["price"] != cur and m["status"] != "sold":
            rows.append(("price", str(m["price"])))
        for typ, val in rows:
            res, why = au.apply({"Slug": slug, "Type": typ, "New value": val, "Agent": "Jamie Leaders"}, L)
            print(f"MLS sync {res}: {slug} {typ} = {val} {why}")
            if res == "applied": applied += 1
            else: flagged.append({"slug": slug, "issue": f"{typ} {val}: {why}"})
    for f in flagged: print("NEEDS JAMIE:", f["slug"], "-", f["issue"])
    json.dump(L, open("listings.json", "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    open("listings.json", "a").write("\n")
    new = {"mls_listings_seen": len(feeds), "needs_jamie": flagged}
    old = {k: log.get(k) for k in new}
    if applied or new != old:  # only touch the log when something changed (no hourly no-op commits)
        new.update({"last_change": now(), "applied_last_run": applied})
        json.dump(new, open(LOG, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(f"MLS sync done. {applied} applied, {len(flagged)} flagged.")

if __name__ == "__main__":
    main()
