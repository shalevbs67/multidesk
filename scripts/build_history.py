#!/usr/bin/env python3
"""ארכיון נרות היסטורי למחקר: מאחד את כל הגרסאות של data/market/*.json מתוך היסטוריית git
לקובץ אחד לכל סמל ב-data/history/. ספרייה סטנדרטית בלבד.

למה: כל משיכה של Yahoo מחזיקה 10 ימים (60 למדדים). ה-commits הישנים שומרים נרות שכבר נשרו מהחלון,
ולכן איחוד שלהם נותן היסטוריה ארוכה יותר, מאותו מקור ועם אותן חותמות זמן.

כללים:
- רק נרות שלמים על רשת 5 הדקות (t % 300000 == 0), עם OHLC תקין (h >= max(o,c), l <= min(o,c), מחירים חיוביים).
- אותה חותמת זמן בכמה גרסאות (תיקוני מחיר ותיקוני נפח נספרים בנפרד): נשמרת הגרסה מהמשיכה המאוחרת ביותר (Yahoo מתקן נרות סגורים),
  וכל הבדל נספר כ"תיקון" בדוח. אין ממוצעים ואין השלמת נרות חסרים.
- הנר האחרון בכל משיכה עלול להיות פתוח: נר שהתחיל פחות מ-5 דקות לפני זמן המשיכה (at) לא נכלל.

    python3 scripts/build_history.py            # בונה את data/history
    python3 scripts/build_history.py --report   # רק מדפיס דוח
    python3 scripts/build_history.py --incremental  # בלי היסטוריית git: מאחד את data/history הקיים עם data/market הנוכחי
                                                    # (כך זה רץ ב-GitHub Actions אחרי כל משיכה, עם checkout רדוד)
"""
import json, os, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = "data/market"
OUT = os.path.join(ROOT, "data", "history")
STEP = 300000


def git(*a):
    return subprocess.run(["git", "-C", ROOT, *a], capture_output=True, text=True, check=True).stdout


def versions(path):
    """כל הגרסאות של קובץ לאורך ההיסטוריה, מהישנה לחדשה, וגם הגרסה בעץ העבודה"""
    out = []
    for h in reversed(git("log", "--format=%H", "--", path).split()):
        try:
            out.append(json.loads(git("show", "%s:%s" % (h, path))))
        except Exception:
            pass
    try:
        with open(os.path.join(ROOT, path)) as f:
            out.append(json.load(f))
    except Exception:
        pass
    return out


def ok_bar(t, o, h, l, c):
    return t % STEP == 0 and min(o, h, l, c) > 0 and h >= max(o, c) and l <= min(o, c)


def incremental_versions(name):
    """הארכיון הקיים כגרסה הוותיקה (at = built), והמשיכה הנוכחית כגרסה החדשה"""
    out = []
    for path, key in ((os.path.join(OUT, name), "built"), (os.path.join(ROOT, SRC, name), "at")):
        try:
            with open(path) as f:
                d = json.load(f)
            d["at"] = d.get(key) or 0
            if out and d["at"] <= out[0]["at"]:
                continue  # המשיכה כבר כלולה בארכיון: לא נספרת שוב
            out.append(d)
        except Exception:
            pass
    return out


def build(name, incremental=False):
    vs = incremental_versions(name) if incremental else versions("%s/%s" % (SRC, name))
    base = (vs[0].get("versions") or 1) if incremental and vs and "versions" in vs[0] else None
    bars, fixed, vfix, dropped, opened, sym, maxrel = {}, 0, 0, 0, 0, None, 0.0
    vs.sort(key=lambda d: d.get("at") or 0)
    for d in vs:
        sym = d.get("sym") or sym
        at = d.get("at") or 0
        for i, t in enumerate(d.get("t") or []):
            try:
                row = (d["o"][i], d["h"][i], d["l"][i], d["c"][i], d["v"][i] or 0)
            except (IndexError, KeyError):
                dropped += 1
                continue
            if None in row[:4] or not ok_bar(t, *row[:4]):
                dropped += 1
                continue
            if at and t + STEP > at:
                opened += 1
                continue
            if t in bars and bars[t] != row:
                if bars[t][:4] != row[:4]:
                    fixed += 1
                    maxrel = max(maxrel, abs(row[3] - bars[t][3]) / bars[t][3])
                else:
                    vfix += 1
            bars[t] = row
    ts = sorted(bars)
    out = {"sym": sym, "iv": "5m", "source": "Yahoo Finance via data/market git history", "built": max((d.get("at") or 0) for d in vs) if vs else None,
           "versions": base + len(vs) - 1 if base is not None else len(vs), "t": ts, "o": [], "h": [], "l": [], "c": [], "v": []}
    for t in ts:
        o, h, l, c, v = bars[t]
        out["o"].append(o); out["h"].append(h); out["l"].append(l); out["c"].append(c); out["v"].append(v)
    return out, {"file": name, "sym": sym, "versions": out["versions"], "bars": len(ts), "first": ts[0] if ts else None, "last": ts[-1] if ts else None, "priceRevised": fixed, "maxCloseRevision": round(maxrel, 6), "volumeRevised": vfix, "dropped": dropped, "openBars": opened}


def main():
    report = "--report" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    rows = []
    prev = {}
    if "--incremental" in sys.argv:
        try:
            with open(os.path.join(OUT, "index.json")) as f:
                prev = {r["file"]: r for r in json.load(f)["files"]}
        except Exception:
            prev = {}
    for name in sorted(os.listdir(os.path.join(ROOT, SRC))):
        if not name.endswith(".json"):
            continue
        data, rep = build(name, "--incremental" in sys.argv)
        p = prev.get(name)
        if p:  # מונים מצטברים: התיקונים של הארכיון הקודם + החדשים
            for k in ("priceRevised", "volumeRevised", "dropped", "openBars"):
                rep[k] += p.get(k, 0)
            rep["maxCloseRevision"] = max(rep["maxCloseRevision"], p.get("maxCloseRevision", 0))
        rows.append(rep)
        if not report:
            with open(os.path.join(OUT, name), "w") as f:
                json.dump(data, f, separators=(",", ":"))
    idx = {"schema": "mdc-history/1", "files": rows}
    if not report:
        with open(os.path.join(OUT, "index.json"), "w") as f:
            json.dump(idx, f, ensure_ascii=False, indent=1)
    import datetime
    fmt = lambda t: datetime.datetime.fromtimestamp(t / 1000, datetime.timezone.utc).strftime("%Y-%m-%d %H:%M") if t else "-"
    print("| file | versions | bars | first UTC | last UTC | price revised | max close rev | volume revised | dropped | open |")
    for r in rows:
        print("| %s | %d | %d | %s | %s | %d | %.4f%% | %d | %d | %d |" % (r["file"], r["versions"], r["bars"], fmt(r["first"]), fmt(r["last"]), r["priceRevised"], r["maxCloseRevision"] * 100, r["volumeRevised"], r["dropped"], r["openBars"]))


if __name__ == "__main__":
    main()
