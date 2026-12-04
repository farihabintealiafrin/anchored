#!/usr/bin/env python3
"""
Turns old journal exports into one file Anchored can import.

Put your exported files in the /import/ folder (it is gitignored and never committed):
.docx, .txt, .md or .csv. Then run, from the project folder:

    python3 scripts/compile-archive.py

It writes archive.local.json (also never committed). Import that file in
Anchored > Heart > Journal archive. Entries are split on date headings such as
"2023-08-22" or "## 2023-08-22 A title". Nothing leaves your computer.

Optional flags:
    --source "Google Docs"   the source to record for every entry (default: from the file type)
    --era "Year one"         an era label for every entry
    --private                mark every entry private (they go to the encrypted Private Journal)
"""
import argparse
import csv
import json
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IMPORT = ROOT / "import"
OUT = ROOT / "archive.local.json"
HEADING = re.compile(r"^(?:#{1,6}\s*)?(\d{4}-\d{2}-\d{2})(?:[ \t]+(?:[-–—:]\s*)?(.*))?\s*$")
SOURCES = {".docx": "Word", ".txt": "Anchored", ".md": "Anchored", ".csv": "Anchored"}


def docx_text(path):
    """Reads paragraphs from a .docx without extra packages."""
    with zipfile.ZipFile(path) as z:
        xml = z.read("word/document.xml").decode("utf8")
    paras = re.findall(r"<w:p[ >].*?</w:p>", xml, flags=re.S)
    lines = []
    for p in paras:
        text = "".join(re.findall(r"<w:t[^>]*>(.*?)</w:t>", p, flags=re.S))
        text = text.replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", '"').replace("&apos;", "'")
        lines.append(text)
    return "\n".join(lines)


def split_by_dates(text, source):
    entries, cur = [], None
    for line in text.splitlines():
        m = HEADING.match(line)
        if m:
            if cur:
                entries.append(cur)
            cur = {"date": m.group(1), "title": (m.group(2) or "").strip(), "body": "", "source": source}
        elif cur is not None:
            cur["body"] += line + "\n"
    if cur:
        entries.append(cur)
    return entries


def from_csv(path, source):
    with open(path, newline="", encoding="utf8") as f:
        for row in csv.DictReader(f):
            row = {k.strip().lower(): v for k, v in row.items() if k}
            yield {
                "date": (row.get("date") or "")[:10],
                "title": row.get("title", ""),
                "body": row.get("body") or row.get("text") or "",
                "source": row.get("source") or source,
                "era": row.get("era", ""),
                "themes": [t.strip() for t in re.split(r"[;|,]", row.get("themes", "")) if t.strip()],
                "mood": row.get("mood", ""),
                "private": str(row.get("private", "")).strip().lower() in ("true", "yes", "1", "private"),
            }


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--source")
    ap.add_argument("--era", default="")
    ap.add_argument("--private", action="store_true")
    args = ap.parse_args()
    if not IMPORT.exists():
        sys.exit(f"Make a folder called 'import' in {ROOT} and put your exported files in it.")
    out, seen = [], set()
    for path in sorted(IMPORT.rglob("*")):
        ext = path.suffix.lower()
        if ext not in SOURCES:
            continue
        source = args.source or SOURCES[ext]
        if ext == ".csv":
            found = list(from_csv(path, source))
        else:
            text = docx_text(path) if ext == ".docx" else path.read_text(encoding="utf8", errors="replace")
            found = split_by_dates(text, source)
        for e in found:
            e["body"] = e.get("body", "").strip()
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", e.get("date", "")) or not e["body"]:
                continue
            e.setdefault("era", "")
            e["era"] = e["era"] or args.era
            e.setdefault("themes", [])
            e["private"] = bool(e.get("private")) or args.private
            key = (e["date"], e.get("title", "")[:40], e["body"][:80])
            if key in seen:
                continue
            seen.add(key)
            e["id"] = f"{e['date']}-{len(out) + 1}"
            out.append(e)
        print(f"{path.name}: {len(found)} entries")
    out.sort(key=lambda e: e["date"])
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf8")
    print(f"\nWrote {len(out)} entries to {OUT.name}. Import it in Heart > Journal archive.")


if __name__ == "__main__":
    main()
