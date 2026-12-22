#!/usr/bin/env python3
"""Apply MLS-confirmed price/status changes to live listing sites, from the command line.
Used by Rebound Seller Watch (JLR Listing Site Sync step) after it reads the nightly
"JLR Listings - Site Sync" Flexmls alert email (and Paragon alerts for Great Plains).

  python3 _tools/mls_apply.py SLUG TYPE VALUE [SLUG TYPE VALUE ...]
  e.g. python3 _tools/mls_apply.py 103-washington status pending 983-oak price 349000

TYPE is price or status (active | pending | pending-backup | sold | back-on-market). Same checks as the
agents' sheet updates (price jumps over -40% / +25% are refused). Prints one line per change.
Commit listings.json, */index.html and push; the website redeploys on its own.
"""
import json, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import apply_updates as au

def main(a):
    if not a or len(a) % 3:
        print(__doc__); sys.exit(1)
    L = json.load(open("listings.json", encoding="utf-8"))
    bad = 0
    for i in range(0, len(a), 3):
        slug, typ, val = a[i], a[i + 1].lower(), a[i + 2]
        if typ not in ("price", "status"):
            print(f"rejected: {slug} {typ} (only price or status)"); bad += 1; continue
        res, why = au.apply({"Slug": slug, "Type": typ, "New value": val, "Agent": "Jamie Leaders"}, L)
        print(f"{res}: {slug} {typ} = {val} {why}".rstrip())
        if res != "applied": bad += 1
    json.dump(L, open("listings.json", "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    open("listings.json", "a").write("\n")
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main(sys.argv[1:])
