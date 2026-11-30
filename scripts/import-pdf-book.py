#!/usr/bin/env python3
"""
Extract chapters and verses/shlokas from any PDF or TXT scripture file
and import them directly into the Sanatan Gyan app database (no PDF needed in-app).

Usage:
  python3 scripts/import-pdf-book.py --pdf path/to/ramayana.pdf --slug ramayana --api http://localhost:8080/api
  python3 scripts/import-pdf-book.py --pdf path/to/gita.pdf --slug bhagavad-gita --api https://vedas-oax2.onrender.com/api --secret YOUR_SECRET
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import urllib.request
from pathlib import Path

CHAPTER_RE = re.compile(
    r"^(?:Chapter|Adhyaya|Kanda|Parva|Sarga|Mandala|अध्याय|काण्ड|कांड|पर्व|सर्ग|मण्डल)\s*[-:.]?\s*(\d+)?(.*)$",
    re.IGNORECASE,
)
SHLOKA_END_RE = re.compile(r"(?:।।|॥)\s*[\d०-९.]+\s*(?:।।|॥)")


def extract_text(path: Path) -> str:
    if path.suffix.lower() == ".txt":
        return path.read_text(encoding="utf-8", errors="ignore")

    # Try pypdf first, then pdftotext CLI
    try:
        import pypdf  # type: ignore
        reader = pypdf.PdfReader(str(path))
        return "\n".join((page.extract_text() or "") for page in reader.pages)
    except Exception:
        pass

    result = subprocess.run(
        ["pdftotext", "-layout", str(path), "-"],
        capture_output=True,
        text=True,
        check=True,
    )
    return result.stdout


def parse_book(raw_text: str, max_verses_per_chapter: int = 120) -> list[dict]:
    lines = [ln.strip() for ln in raw_text.splitlines()]
    chapters: list[dict] = []
    current_title = "Chapter 1"
    buffer: list[str] = []

    def flush_chapter() -> None:
        if not buffer:
            return
        joined = "\n".join(buffer).strip()
        if not joined:
            return

        # Split by shloka markers (।।1।।) or double newlines
        parts = [p.strip() for p in SHLOKA_END_RE.split(joined) if p.strip()]
        if len(parts) <= 1:
            parts = [p.strip() for p in re.split(r"\n{2,}", joined) if p.strip()]
        if len(parts) <= 1:
            # Chunk long continuous text into readable ~350-char blocks
            words = joined.split()
            parts = [" ".join(words[i:i + 55]) for i in range(0, len(words), 55)]

        # Split into sub-chapters if a single section is huge
        for start in range(0, len(parts), max_verses_per_chapter):
            chunk = parts[start:start + max_verses_per_chapter]
            ch_num = len(chapters) + 1
            suffix = f" (Part {start // max_verses_per_chapter + 1})" if start > 0 else ""
            verses = [
                {
                    "number": idx + 1,
                    "sanskrit": txt,
                    "transliteration": "",
                    "translationEn": txt,
                    "translationHi": txt,
                    "commentaryEn": "",
                    "commentaryHi": "",
                }
                for idx, txt in enumerate(chunk)
            ]
            chapters.append(
                {
                    "number": ch_num,
                    "titleEn": f"{current_title}{suffix}",
                    "titleHi": f"{current_title}{suffix}",
                    "overviewEn": f"{len(verses)} verses/sections imported directly for native reading.",
                    "overviewHi": f"ऐप में सीधे पढ़ने हेतु {len(verses)} श्लोक/अनुभाग।",
                    "verses": verses,
                }
            )

    for line in lines:
        if not line:
            buffer.append("")
            continue
        m = CHAPTER_RE.match(line)
        if m and len(line) < 90:
            flush_chapter()
            buffer.clear()
            current_title = line
        else:
            buffer.append(line)

    flush_chapter()
    return chapters


def main() -> None:
    parser = argparse.ArgumentParser(description="Import PDF/TXT scripture directly into Sanatan Gyan DB")
    parser.add_argument("--pdf", required=True, help="Path to PDF or TXT file")
    parser.add_argument("--slug", required=True, help="Scripture slug (e.g. ramayana, mahabharata, bhagavad-gita)")
    parser.add_argument("--api", default="http://localhost:8080/api", help="Backend API base URL")
    parser.add_argument("--secret", default="", help="Optional X-Webhook-Secret")
    parser.add_argument("--remove-pdf-link", action="store_true", help="Clear external pdfUrl on the scripture")
    parser.add_argument("--json-out", default="", help="Optional path to save parsed JSON")
    args = parser.parse_args()

    raw = extract_text(Path(args.pdf))
    chapters = parse_book(raw)
    payload = {"removePdfLink": args.remove_pdf_link, "chapters": chapters}

    if args.json_out:
        Path(args.json_out).write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Saved parsed JSON to {args.json_out} ({len(chapters)} chapters)")

    url = f"{args.api.rstrip('/')}/scriptures/{args.slug}/import"
    headers = {"Content-Type": "application/json"}
    if args.secret:
        headers["X-Webhook-Secret"] = args.secret

    req = urllib.request.Request(
        url,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        print(resp.read().decode("utf-8"))


if __name__ == "__main__":
    main()
