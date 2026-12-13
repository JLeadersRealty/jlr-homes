#!/usr/bin/env python3
"""Weekly listing-website traffic report for J. Leaders Realty.

Reads the jlr_listing_traffic dataset (Cloudflare Workers Analytics Engine, written by the
jlr-leads Worker's /t beacon) and emails Jamie one report covering every active listing site:
visits, people, approximate areas, where visits came from, phone vs computer, and actions.

Public repo rule: nothing about traffic is printed to the Actions log or saved here.
The email is the only copy. Logs say "sent" or the error type only.

Env: CF_TOKEN (needs Account Analytics: Read), CF_ACCOUNT, RESEND_API_KEY, TRAFFIC_REPORT_TO.
"""
import json, os, re, sys, urllib.request, urllib.error
from datetime import datetime, timedelta, timezone
from html import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET = "jlr_listing_traffic"
TOKEN, ACCT = os.environ.get("CF_TOKEN", ""), os.environ.get("CF_ACCOUNT", "")
RESEND, TO = os.environ.get("RESEND_API_KEY", ""), os.environ.get("TRAFFIC_REPORT_TO", "")
FUB = os.environ.get("FUB_API_KEY", "")
TEST_ONLY = os.environ.get("TRAFFIC_TEST_ONLY") == "1"
# A push to _tools/traffic-run.txt containing the word "preview" sends agent copies to Jamie instead of the agents.
PREVIEW = os.environ.get("GITHUB_EVENT_NAME") == "push" and "preview" in open(os.path.join(ROOT, "_tools", "traffic-run.txt")).read().lower()

STATES = {"Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR", "California": "CA", "Colorado": "CO",
          "Connecticut": "CT", "Delaware": "DE", "District of Columbia": "DC", "Florida": "FL", "Georgia": "GA",
          "Hawaii": "HI", "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA", "Kansas": "KS",
          "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME", "Maryland": "MD", "Massachusetts": "MA",
          "Michigan": "MI", "Minnesota": "MN", "Mississippi": "MS", "Missouri": "MO", "Montana": "MT",
          "Nebraska": "NE", "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM",
          "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK",
          "Oregon": "OR", "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD",
          "Tennessee": "TN", "Texas": "TX", "Utah": "UT", "Vermont": "VT", "Virginia": "VA", "Washington": "WA",
          "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY"}
SOURCES = {"facebook": "Facebook", "instagram": "Instagram", "google": "Google", "other-search": "Bing / other search",
           "zillow": "Zillow", "realtor.com": "Realtor.com", "tiktok": "TikTok", "youtube": "YouTube",
           "jlr-website": "jleadersrealty.org", "ai-search": "AI search (ChatGPT etc.)", "other-site": "Other websites",
           "direct-or-text": "Shared link / typed in", "fub": "Follow Up Boss email/text", "meta": "Meta ad",
           "qr-sign": "QR: yard sign", "qr-window": "QR: window sign", "qr-flyer": "QR: flyer", "qr-postcard": "QR: postcard",
           "qr-card": "QR: property card", "qr-openhouse": "QR: open house flyer", "qr-brochure": "QR: brochure"}
ACTIONS = [("engaged_30s", "Stayed 30+ seconds"), ("scrolled_all", "Scrolled the whole page"),
           ("video_play", "Played the video tour"), ("photo_open", "Looked through the photos"), ("directions", "Used the map"),
           ("click_call", "Tapped Call"), ("click_text", "Tapped Text"), ("click_email", "Tapped Email"),
           ("generate_lead", "Sent a form (showing, alerts, etc.)")]


def sql(q):
    req = urllib.request.Request(f"https://api.cloudflare.com/client/v4/accounts/{ACCT}/analytics_engine/sql",
                                 data=(q + " FORMAT JSON").encode(), method="POST",
                                 headers={"Authorization": f"Bearer {TOKEN}"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r).get("data", [])


def where(days, slug=None):
    w = f"timestamp > NOW() - INTERVAL '{int(days)}' DAY"
    return w + (f" AND blob1 = '{slug}'" if slug else "")


def area(city, region, country):
    if country and country != "US":
        return (city + ", " if city else "") + country
    st = STATES.get(region, region)
    return f"{city}, {st}" if city and st else (city or st or "Unknown")


def stats(slug, days):
    W = where(days, slug)
    ev = {r["ev"]: int(float(r["n"])) for r in sql(f"SELECT blob2 AS ev, SUM(_sample_interval) AS n FROM {DATASET} WHERE {W} GROUP BY ev")}
    try:
        people = int(float(sql(f"SELECT COUNT(DISTINCT blob8) AS p FROM {DATASET} WHERE {W} AND blob2 = 'view' AND blob8 != ''")[0]["p"]))
    except Exception:
        people = None
    areas = sql(f"SELECT blob3 AS c, blob4 AS r, blob5 AS k, SUM(_sample_interval) AS n FROM {DATASET} WHERE {W} AND blob2 = 'view' "
                f"GROUP BY c, r, k ORDER BY n DESC LIMIT 8")
    src = sql(f"SELECT blob6 AS s, SUM(_sample_interval) AS n FROM {DATASET} WHERE {W} AND blob2 = 'view' GROUP BY s ORDER BY n DESC LIMIT 8")
    dev = sql(f"SELECT blob7 AS d, SUM(_sample_interval) AS n FROM {DATASET} WHERE {W} AND blob2 = 'view' GROUP BY d ORDER BY n DESC")
    states = sql(f"SELECT blob4 AS r, blob5 AS k, SUM(_sample_interval) AS n FROM {DATASET} WHERE {W} AND blob2 = 'view' "
                 f"GROUP BY r, k ORDER BY n DESC LIMIT 6")
    return {"views": ev.get("view", 0), "people": people, "ev": ev,
            "areas": [(area(a["c"], a["r"], a["k"]), int(float(a["n"]))) for a in areas],
            "states": [((STATES.get(s["r"], s["r"]) if s["k"] == "US" else s["k"]) or "Unknown", int(float(s["n"]))) for s in states],
            "src": [(SOURCES.get(s["s"], s["s"]), int(float(s["n"]))) for s in src],
            "dev": [(d["d"] or "unknown", int(float(d["n"]))) for d in dev]}


def listing_block(L, wk, all_):
    def rows(pairs, total):
        return "".join(f"<tr><td style='padding:3px 10px 3px 0'>{escape(str(k))}</td><td style='padding:3px 0;text-align:right'>{v}"
                       f"{f' ({round(100*v/total)}%)' if total else ''}</td></tr>" for k, v in pairs) or "<tr><td>None yet</td></tr>"
    acts = "".join(f"<tr><td style='padding:3px 10px 3px 0'>{lbl}</td><td style='text-align:right'>{wk['ev'].get(k, 0)}</td>"
                   f"<td style='text-align:right;color:#777'>{all_['ev'].get(k, 0)}</td></tr>" for k, lbl in ACTIONS)
    ppl = lambda s: f"{s['people']} people" if s["people"] is not None else "people count n/a"
    top = [a for a, _ in wk["areas"] if a != "Unknown"][:3]
    line = (f"This week your home's website had {wk['views']} visits from {ppl(wk)}"
            + (f", including visitors from the {', '.join(top[:-1]) + ' and ' + top[-1] if len(top) > 1 else top[0]} area"
               + ("s" if len(top) > 1 else "") if top else "") + ".") if wk["views"] else \
        "No website visits logged this week."
    url = f"https://homes.jleadersrealty.org/{L['slug']}/"
    return f"""
<div style="border-top:3px solid #D4A017;margin:28px 0 0;padding-top:14px">
  <h2 style="font:600 18px Montserrat,Arial,sans-serif;color:#0B1B2B;margin:0">{escape(L.get('address', L['slug']))}, {escape(L.get('city', ''))}</h2>
  <p style="margin:4px 0 12px;color:#555">{escape(L.get('agent', ''))} · {escape(L.get('status', ''))} · <a href="{url}">{url}</a></p>
  <p style="font-size:22px;margin:0 0 4px"><b>{wk['views']}</b> visits · <b>{wk['people'] if wk['people'] is not None else '–'}</b> people <span style="font-size:13px;color:#777">last 7 days</span></p>
  <p style="margin:0 0 14px;color:#777">{all_['views']} visits · {all_['people'] if all_['people'] is not None else '–'} people since tracking started (up to 90 days)</p>
  <table style="border-collapse:collapse;font-size:14px;margin-bottom:12px"><tr><th align="left">What visitors did</th><th style="padding-left:12px">7 days</th><th style="padding-left:12px;color:#777">all</th></tr>{acts}</table>
  <table style="border-collapse:collapse;font-size:14px;margin-bottom:12px"><tr><th align="left" colspan="2">Approx. areas (7 days)</th></tr>{rows(wk['areas'], wk['views'])}</table>
  <table style="border-collapse:collapse;font-size:14px;margin-bottom:12px"><tr><th align="left" colspan="2">States (7 days)</th></tr>{rows(wk['states'], wk['views'])}</table>
  <table style="border-collapse:collapse;font-size:14px;margin-bottom:12px"><tr><th align="left" colspan="2">Where visits came from (7 days)</th></tr>{rows(wk['src'], wk['views'])}</table>
  <table style="border-collapse:collapse;font-size:14px;margin-bottom:12px"><tr><th align="left" colspan="2">Phone vs. computer (7 days)</th></tr>{rows(wk['dev'], wk['views'])}</table>
  <p style="background:#F5F3EE;padding:10px 12px;border-radius:8px;margin:0"><b>Seller update line:</b> {escape(line)}</p>
</div>"""


def agent_emails():
    """Listing agent name -> their FUB login email, looked up at send time (never saved in this public repo)."""
    if not FUB:
        return {}
    import base64
    auth = base64.b64encode(f"{FUB}:".encode()).decode()
    try:
        req = urllib.request.Request("https://api.followupboss.com/v1/users?limit=100",
                                     headers={"Authorization": f"Basic {auth}", "X-System": "JLR-Traffic-Report"})
        with urllib.request.urlopen(req, timeout=30) as r:
            users = json.load(r).get("users", [])
        return {u.get("name", "").strip().lower(): u.get("email") for u in users if u.get("email") and u.get("status", "Active") == "Active"}
    except Exception as e:
        print("FUB user lookup failed:", type(e).__name__)
        return {}


def send(subject, html, to=None):
    m = re.search(r'^FROM\s*=\s*"([^"]+)"', open(os.path.join(ROOT, "_tools", "send_hyperlocal.py")).read(), re.M)
    body = {"from": m.group(1) if m else "J. Leaders Realty <updates@jleadersrealty.org>", "to": [to or TO], "subject": subject, "html": html}
    req = urllib.request.Request("https://api.resend.com/emails", data=json.dumps(body).encode(), method="POST",
                                 headers={"Authorization": f"Bearer {RESEND}", "Content-Type": "application/json",
                                          "User-Agent": "jlr-traffic-report"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.status


def main():
    if not (TOKEN and ACCT):
        print("Missing CF token/account."); sys.exit(1)
    try:
        sql(f"SELECT COUNT() AS n FROM {DATASET} WHERE {where(1)}")
        print("Analytics query: OK")
    except urllib.error.HTTPError as e:
        print("Analytics query failed:", e.code, "(token needs Account Analytics: Read)" if e.code in (401, 403) else "")
        sys.exit(1)
    if TEST_ONLY:
        return
    if not (RESEND and TO):
        print("Missing RESEND_API_KEY or TRAFFIC_REPORT_TO."); sys.exit(1)
    listings = json.load(open(os.path.join(ROOT, "listings.json")))
    listings = listings if isinstance(listings, list) else listings.get("listings", [])
    live = [L for L in listings if L.get("status", "active") in ("active", "pending", "coming-soon", "sneak-peek")]
    block = {L["slug"]: listing_block(L, stats(L["slug"], 7), stats(L["slug"], 90)) for L in live}
    today = datetime.now(timezone(timedelta(hours=-6))).strftime("%b %-d, %Y")
    page = lambda blocks: f"""<div style="font:15px/1.45 Inter,Arial,sans-serif;color:#2B2D31;max-width:640px">
<h1 style="font:600 22px Montserrat,Arial,sans-serif;color:#0B1B2B;margin:0 0 6px">Listing website traffic · {today}</h1>
<p style="margin:0;color:#555">Every live listing site, last 7 days. Areas come from internet addresses, so they're approximate:
phones often show up as the nearest big metro (Omaha, Des Moines). Share areas with sellers as metro/state, not exact towns.
Bots are filtered out. Totals only, nothing about who visited.</p>
{blocks or '<p>No live listing sites right now.</p>'}
<p style="margin-top:28px;color:#777;font-size:13px">Sent every Friday morning. In Claude, say <b>"run my seller reports"</b> and these numbers go into each seller update, along with Zillow, showings and the competition.</p></div>"""
    send(f"JLR listing traffic · {today}", page("".join(block.values())))
    # Each listing agent also gets their own listings, so their Claude can pull it into the Friday seller update.
    emails, n = agent_emails(), 0
    by_agent = {}
    for L in live:
        by_agent.setdefault(L.get("agent", "").strip().lower(), []).append(block[L["slug"]])
    for name, blocks in by_agent.items():
        to = emails.get(name)
        if not to or to.lower() == TO.lower() or name == os.environ.get("TRAFFIC_OWNER_NAME", "jamie leaders"):  # Jamie already gets the full report
            continue
        subject, dest = f"JLR listing traffic · {today}", to
        if PREVIEW:   # test run: send each agent's copy to Jamie only, labeled with who it would go to
            subject, dest = f"[Preview: would go to {name.title()}] " + subject, TO
        try:
            send(subject, page("".join(blocks)), dest); n += 1
        except Exception as e:
            print("Agent copy failed:", type(e).__name__)
    print(f"Report sent ({len(live)} listing sites, {n} agent copies).")


if __name__ == "__main__":
    main()
