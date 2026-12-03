#!/usr/bin/env python3
"""Sends JLR Hyperlocal market emails one-by-one through Resend.

The "JLR Hyperlocal Market Emails" scheduled task drops a JSON file in _mail/outbox/.
This script (run by .github/workflows/hyperlocal-send.yml) sends each one, then moves it
to _mail/sent/ with counts only.

PRIVACY: this repo is public. Outbox files hold Follow Up Boss person IDs, never email
addresses. Emails are looked up from FUB at send time and are never printed or saved.

Outbox file format:
{
  "id": "2026-12-12-home-season",          # unique; used for idempotency
  "subject": "Jamie's note: ...",
  "html": "<full html>",
  "text": "plain text version",
  "fub_ids": [561, 2415, ...],              # FUB person ids (Jamie's sendable contacts)
  "copy_to_jamie": true,                    # Jamie gets one copy marked [Sent to N]
  "test": false                             # true = look up the FUB ids (proves the key works) but
                                            #        email ONLY Jamie, marked [TEST to N]
}
"""
import base64, glob, json, os, shutil, sys, time, urllib.error, urllib.request
from datetime import datetime, timezone

FROM = "Jamie Leaders <jamie@jleadersrealty.org>"
REPLY_TO = "jamie@jleadersrealty.org"
JAMIE = "jamie@jleadersrealty.org"
UNSUB = "<mailto:jamie@jleadersrealty.org?subject=unsubscribe>"
BLOCK_TAGS = ("do not market", "do not email", "unsubscribed", "dnc", "opt out", "opt-out",
              "industry partner")
BLOCK_STAGES = ("trash", "archived")

RESEND = os.environ.get("RESEND_API_KEY", "")
FUB = os.environ.get("FUB_API_KEY", "")


def req(url, method="GET", data=None, headers=None, tries=4):
    body = json.dumps(data).encode() if data is not None else None
    for i in range(tries):
        h = {"User-Agent": "jlr-hyperlocal/1.0", "Accept": "application/json"}
        h.update(headers or {})
        r = urllib.request.Request(url, data=body, method=method, headers=h)
        try:
            with urllib.request.urlopen(r, timeout=60) as resp:
                return resp.status, json.loads(resp.read() or b"{}")
        except urllib.error.HTTPError as e:
            txt = e.read().decode(errors="replace")[:300]
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 * (i + 1))
                continue
            return e.code, {"error": txt}
        except Exception as e:  # network
            if i < tries - 1:
                time.sleep(2 * (i + 1))
                continue
            return 0, {"error": str(e)[:300]}


def fub_person(pid):
    auth = base64.b64encode(f"{FUB}:".encode()).decode()
    code, p = req(f"https://api.followupboss.com/v1/people/{int(pid)}?fields=allFields",
                  headers={"Authorization": f"Basic {auth}", "X-System": "JLR-Hyperlocal"})
    return p if code == 200 else None


def pick_email(p):
    tags = " | ".join(p.get("tags") or []).lower()
    if any(t in tags for t in BLOCK_TAGS):
        return None, "opted out / excluded tag"
    if (p.get("stage") or "").lower() in BLOCK_STAGES:
        return None, "trash/archived"
    for e in p.get("emails") or []:
        v = (e.get("value") or "").strip()
        st = (e.get("status") or "").lower()
        if v and "@" in v and st not in ("bad", "not valid", "invalid", "bounced"):
            return v.lower(), None
    return None, "no valid email"


def send_batch(msgs, key):
    return req("https://api.resend.com/emails/batch", "POST", msgs,
               {"Authorization": f"Bearer {RESEND}", "Content-Type": "application/json",
                "Idempotency-Key": key})


def build(to, subject, html, text):
    return {"from": FROM, "to": [to], "reply_to": REPLY_TO, "subject": subject,
            "html": html, "text": text, "headers": {"List-Unsubscribe": UNSUB}}


def main():
    if not RESEND or not FUB:
        print("Missing RESEND_API_KEY or FUB_API_KEY repo secret.")
        sys.exit(1)
    files = sorted(glob.glob("_mail/outbox/*.json"))
    if not files:
        print("Outbox empty.")
        return
    os.makedirs("_mail/sent", exist_ok=True)
    failed_any = False
    for f in files:
        job = json.load(open(f))
        jid = job["id"]
        ids = list(dict.fromkeys(int(x) for x in job.get("fub_ids", [])))
        emails, skipped = [], {}
        for pid in ids:
            p = fub_person(pid)
            if not p:
                skipped["not found in FUB"] = skipped.get("not found in FUB", 0) + 1
                continue
            e, why = pick_email(p)
            if not e:
                skipped[why] = skipped.get(why, 0) + 1
                continue
            if e != JAMIE and e not in emails:
                emails.append(e)
        sent, errors = 0, []
        if job.get("test"):
            n = len(emails)
            code, res = send_batch([build(JAMIE, f"[TEST would go to {n}] {job['subject']}", job["html"], job["text"])],
                                   f"{jid}-test")
            if code == 200:
                sent = 1
            else:
                errors.append(f"test: HTTP {code} {str(res.get('error', ''))[:160]}")
            emails = []
            job["copy_to_jamie"] = False
        for i in range(0, len(emails), 100):
            chunk = emails[i:i + 100]
            msgs = [build(e, job["subject"], job["html"], job["text"]) for e in chunk]
            code, res = send_batch(msgs, f"{jid}-{i // 100}")
            if code == 200:
                sent += len(chunk)
            else:
                errors.append(f"batch {i // 100}: HTTP {code} {str(res.get('error', ''))[:160]}")
        copy = None
        if job.get("copy_to_jamie", True):
            c, _ = send_batch([build(JAMIE, f"[Sent to {sent}] {job['subject']}", job["html"], job["text"])],
                              f"{jid}-copy")
            copy = c == 200
        result = {"id": jid, "subject": job["subject"], "sent_at": datetime.now(timezone.utc).isoformat(),
                  "fub_ids": len(ids), "test": bool(job.get("test")), "would_send": len(emails) if not job.get("test") else None, "sent": sent, "skipped": skipped, "errors": errors,
                  "copy_to_jamie": copy}
        print(json.dumps(result))  # counts only, never addresses
        if errors and sent == 0:
            failed_any = True
            job["last_error"] = errors
            json.dump(job, open(f, "w"))
            continue
        json.dump(result, open(f"_mail/sent/{jid}.json", "w"), indent=1)
        os.remove(f)
    if failed_any:
        sys.exit(1)


if __name__ == "__main__":
    main()
