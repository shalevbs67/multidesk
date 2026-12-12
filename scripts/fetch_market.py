#!/usr/bin/env python3
"""משיכת נרות 5 דקות מ-Yahoo לקבצי data/market/*.json (גיבוי לשולחן היומי כשהפרוקסי הציבורי נופל).
ספרייה סטנדרטית בלבד, בלי התקנות. רץ ב-GitHub Actions.

    python3 scripts/fetch_market.py            # מושך ושומר
    python3 scripts/fetch_market.py --verify   # רק בודק שהסמלים קיימים ומדפיס טבלה, בלי לשמור
"""
import json, os, sys, time, urllib.request, urllib.error

SYMBOLS = {"GC=F": "זהב", "SI=F": "כסף", "BTC-USD": "ביטקוין", "ETH-USD": "את'ריום", "^NDX": "נאסד\"ק 100", "^GSPC": "S&P 500",
           "^VIX": "VIX (הקשר בלבד)", "DX-Y.NYB": "מדד הדולר (הקשר בלבד)"}
# שמות קבצים קבועים לסמלי ההקשר (השאר: הסמל עם _ במקום תווים מיוחדים)
FILES = {"^VIX": "VIX", "DX-Y.NYB": "DXY"}
# מדדים: 60 יום (צריך 15+ סשנים ל-Time Machine). השאר גיבוי בלבד: 10 ימים, כדי שהקבצים יישארו קטנים
RANGE = {"^NDX": "60d", "^GSPC": "60d"}
OUT = os.path.join(os.path.dirname(__file__), "..", "data", "market")
UA = "Mozilla/5.0 (compatible; multidesk-data/1.0)"


def fetch(sym, rng):
    last = None
    for host in ("query2", "query1"):
        url = "https://%s.finance.yahoo.com/v8/finance/chart/%s?range=%s&interval=5m" % (host, urllib.request.quote(sym), rng)
        for attempt in range(2):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30) as r:
                    return json.load(r)
            except urllib.error.HTTPError as e:
                last = e
                if e.code == 429 and attempt == 0:
                    time.sleep(5)
                    continue
                break
            except Exception as e:  # רשת
                last = e
                break
    raise RuntimeError("%s: %s" % (sym, last))


def compact(j):
    res = j["chart"]["result"][0]
    q = res["indicators"]["quote"][0]
    cols = {"t": [], "o": [], "h": [], "l": [], "c": [], "v": []}
    for i, ts in enumerate(res.get("timestamp") or []):
        if ts % 300 or q["close"][i] is None or q["open"][i] is None:
            continue  # רק נרות שלמים על רשת 5 הדקות
        cols["t"].append(ts * 1000)
        for k, src in (("o", "open"), ("h", "high"), ("l", "low"), ("c", "close")):
            cols[k].append(float("%.6g" % q[src][i]))
        cols["v"].append(q["volume"][i] or 0)
    return res["meta"], cols


def main():
    verify = "--verify" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    bad = 0
    print("| symbol | name | ok | bars | last | exchange | type |")
    for sym, name in SYMBOLS.items():
        try:
            meta, cols = compact(fetch(sym, RANGE.get(sym, "10d")))
            last = cols["c"][-1] if cols["c"] else None
            print("| %s | %s | yes | %d | %s | %s | %s |" % (sym, name, len(cols["t"]), last, meta.get("exchangeName"), meta.get("instrumentType")))
            if not verify and cols["t"]:
                doc = dict(cols, sym=sym, iv="5m", at=int(time.time() * 1000))
                with open(os.path.join(OUT, FILES.get(sym) or "".join(ch if ch.isalnum() else "_" for ch in sym)) + ".json", "w") as f:
                    json.dump(doc, f, separators=(",", ":"))
        except Exception as e:
            bad += 1
            print("| %s | %s | NO | 0 | - | %s | - |" % (sym, name, str(e)[:80]))
        time.sleep(1)
    sys.exit(1 if bad == len(SYMBOLS) else 0)


if __name__ == "__main__":
    main()
