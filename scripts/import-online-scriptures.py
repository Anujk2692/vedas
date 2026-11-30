#!/usr/bin/env python3
"""
Fetch open-license (ODbL) Sanskrit scripture datasets online from bhavykhatri/DharmicData
and import full chapters & shlokas directly into Sanatan Gyan PostgreSQL via /api/scriptures/{slug}/import.

Usage:
  python3 scripts/import-online-scriptures.py --api https://vedas-oax2.onrender.com/api --only ramayana
  python3 scripts/import-online-scriptures.py --api https://vedas-oax2.onrender.com/api --only mahabharata
  python3 scripts/import-online-scriptures.py --api https://vedas-oax2.onrender.com/api --only all
"""

from __future__ import annotations

import argparse
import json
import time
import urllib.request
from collections import defaultdict

RAW_BASE = "https://raw.githubusercontent.com/bhavykhatri/DharmicData/main"

RAMAYANA_KANDAS = [
    ("1_balakanda.json", "Bala Kanda", "बाल काण्ड"),
    ("2_ayodhyakanda.json", "Ayodhya Kanda", "अयोध्या काण्ड"),
    ("3_aranyakanda.json", "Aranya Kanda", "अरण्य काण्ड"),
    ("4_kishkindhakanda.json", "Kishkindha Kanda", "किष्किन्धा काण्ड"),
    ("5_sundarakanda.json", "Sundara Kanda", "सुन्दर काण्ड"),
    ("6_yudhhakanda.json", "Yuddha Kanda", "युद्ध काण्ड"),
    ("7_uttarakanda.json", "Uttara Kanda", "उत्तर काण्ड"),
]

MAHABHARATA_PARVAS = [
    (1, "Adi Parva", "आदि पर्व"),
    (2, "Sabha Parva", "सभा पर्व"),
    (3, "Vana Parva", "वन पर्व"),
    (4, "Virata Parva", "विराट पर्व"),
    (5, "Udyoga Parva", "उद्योग पर्व"),
    (6, "Bhishma Parva", "भीष्म पर्व"),
    (7, "Drona Parva", "द्रोण पर्व"),
    (8, "Karna Parva", "कर्ण पर्व"),
    (9, "Shalya Parva", "शल्य पर्व"),
    (10, "Sauptika Parva", "सौप्तिक पर्व"),
    (11, "Stri Parva", "स्त्री पर्व"),
    (12, "Shanti Parva", "शांति पर्व"),
    (13, "Anushasana Parva", "अनुशासन पर्व"),
    (14, "Ashvamedhika Parva", "अश्वमेधिक पर्व"),
    (15, "Ashramavasika Parva", "आश्रमवासिक पर्व"),
    (16, "Mausala Parva", "मौसल पर्व"),
    (17, "Mahaprasthanika Parva", "महाप्रस्थानिक पर्व"),
    (18, "Svargarohana Parva", "स्वर्गारोहण पर्व"),
]


def fetch_json(rel_path: str) -> list[dict]:
    url = f"{RAW_BASE}/{rel_path}"
    req = urllib.request.Request(url, headers={"User-Agent": "SanatanGyanImporter/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def post_batch(api: str, slug: str, chapters: list[dict], remove_pdf: bool, secret: str) -> dict:
    url = f"{api.rstrip('/')}/scriptures/{slug}/import"
    headers = {"Content-Type": "application/json"}
    if secret:
        headers["X-Webhook-Secret"] = secret
    payload = {"removePdfLink": remove_pdf, "chapters": chapters}
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    for attempt in range(1, 5):
        try:
            req = urllib.request.Request(url, data=data, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=120) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as err:
            if attempt == 4:
                raise
            print(f"[{slug}] Retry {attempt}/3 after error: {err}")
            time.sleep(4 * attempt)
    raise RuntimeError("Unreachable")


def upload_in_batches(
    api: str,
    slug: str,
    chapters: list[dict],
    batch_size: int,
    remove_pdf: bool,
    secret: str,
    skip_chapters: int = 0,
) -> None:
    pending = [c for c in chapters if c["number"] > skip_chapters]
    for i in range(0, len(pending), batch_size):
        chunk = pending[i:i + batch_size]
        res = post_batch(api, slug, chunk, remove_pdf and i == 0, secret)
        print(
            f"[{slug}] Ch {chunk[0]['number']}..{chunk[-1]['number']}: "
            f"+{res['chaptersImported']} ch, +{res['versesImported']} verses "
            f"(total: {res['totalChapters']} ch / {res['totalVerses']} verses)"
        )


def import_ramayana(api: str, secret: str, max_kandas: int | None, skip_chapters: int = 0) -> None:
    chapters: list[dict] = []
    ch_num = 1
    kandas = RAMAYANA_KANDAS[:max_kandas] if max_kandas else RAMAYANA_KANDAS
    for filename, en_kanda, hi_kanda in kandas:
        print(f"Downloading ValmikiRamayana/{filename}...")
        rows = fetch_json(f"ValmikiRamayana/{filename}")
        by_sarg: dict[int, list[dict]] = defaultdict(list)
        for r in rows:
            by_sarg[int(r.get("sarg", 1))].append(r)

        for sarg in sorted(by_sarg.keys()):
            verses = []
            for idx, r in enumerate(by_sarg[sarg], start=1):
                sanskrit = (r.get("text") or "").strip()
                trans_en = (r.get("translation") or "").strip() or sanskrit
                verses.append({
                    "number": int(r.get("shloka") or idx),
                    "sanskrit": sanskrit,
                    "transliteration": "",
                    "translationEn": trans_en,
                    "translationHi": sanskrit,
                    "commentaryEn": (r.get("word_meanings") or "").strip(),
                    "commentaryHi": "",
                })
            chapters.append({
                "number": ch_num,
                "titleEn": f"{en_kanda} · Sarga {sarg}",
                "titleHi": f"{hi_kanda} · सर्ग {sarg}",
                "overviewEn": f"Valmiki Ramayana — {en_kanda}, Sarga {sarg} ({len(verses)} shlokas).",
                "overviewHi": f"वाल्मीकि रामायण — {hi_kanda}, सर्ग {sarg} ({len(verses)} श्लोक)।",
                "verses": verses,
            })
            ch_num += 1

    upload_in_batches(api, "ramayana", chapters, 2, True, secret, skip_chapters)


def import_mahabharata(api: str, secret: str, max_parvas: int | None, skip_chapters: int = 0) -> None:
    chapters: list[dict] = []
    ch_num = 1
    parvas = MAHABHARATA_PARVAS[:max_parvas] if max_parvas else MAHABHARATA_PARVAS
    for book_num, en_parva, hi_parva in parvas:
        filename = f"mahabharata_book_{book_num}.json"
        print(f"Downloading Mahabharata/{filename}...")
        rows = fetch_json(f"Mahabharata/{filename}")
        by_ch: dict[int, list[dict]] = defaultdict(list)
        for r in rows:
            by_ch[int(r.get("chapter", 1))].append(r)

        for adhyaya in sorted(by_ch.keys()):
            verses = []
            for idx, r in enumerate(by_ch[adhyaya], start=1):
                sanskrit = (r.get("text") or "").strip()
                verses.append({
                    "number": int(r.get("shloka") or idx) or idx,
                    "sanskrit": sanskrit,
                    "transliteration": "",
                    "translationEn": sanskrit,
                    "translationHi": sanskrit,
                    "commentaryEn": "",
                    "commentaryHi": "",
                })
            chapters.append({
                "number": ch_num,
                "titleEn": f"{en_parva} · Chapter {adhyaya}",
                "titleHi": f"{hi_parva} · अध्याय {adhyaya}",
                "overviewEn": f"Mahabharata — {en_parva}, Chapter {adhyaya} ({len(verses)} shlokas).",
                "overviewHi": f"महाभारत — {hi_parva}, अध्याय {adhyaya} ({len(verses)} श्लोक)।",
                "verses": verses,
            })
            ch_num += 1

    upload_in_batches(api, "mahabharata", chapters, 2, True, secret, skip_chapters)


def main() -> None:
    parser = argparse.ArgumentParser(description="Import online open-license scriptures into Sanatan Gyan PostgreSQL")
    parser.add_argument("--api", default="https://vedas-oax2.onrender.com/api", help="Backend API base URL")
    parser.add_argument("--only", choices=["ramayana", "mahabharata", "all"], default="all")
    parser.add_argument("--secret", default="", help="Optional X-Webhook-Secret")
    parser.add_argument("--max-kandas", type=int, default=0, help="Limit Ramayana kandas (0 = all)")
    parser.add_argument("--max-parvas", type=int, default=0, help="Limit Mahabharata parvas (0 = all)")
    parser.add_argument("--skip-chapters", type=int, default=0, help="Resume after chapter number")
    args = parser.parse_args()

    if args.only in ("ramayana", "all"):
        import_ramayana(args.api, args.secret, args.max_kandas or None, args.skip_chapters)
    if args.only in ("mahabharata", "all"):
        import_mahabharata(args.api, args.secret, args.max_parvas or None, args.skip_chapters if args.only == "mahabharata" else 0)


if __name__ == "__main__":
    main()
