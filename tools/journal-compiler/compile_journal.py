#!/usr/bin/env python3
"""
Master journal compiler for Anchored.

Gathers old writing from Word, Google Docs, Google Keep, Penzu, Dabble Me, Thyself and
letters into one place. Everything is read on this computer and nothing is sent anywhere.

    input/   one folder per app; put the exports there (zips can stay zipped)
    output/  journalArchive.json   bring this into Anchored: Heart > Bring in writing
             journalArchive.html   a searchable copy that opens in any browser, offline
             report.txt            what was read, what was skipped and which dates are guesses

Run it once to make the folders, add the files, then run it again. See README.md for
step-by-step instructions. Both folders are gitignored: journal text never goes in the repo.

Only PDF files need an extra package (pypdf). Everything else uses plain Python 3.9+.
"""
import argparse
import csv
import hashlib
import io
import json
import re
import sys
import unicodedata
import zipfile
from collections import Counter
from datetime import date, datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
from xml.etree import ElementTree

HERE = Path(__file__).resolve().parent
# The same names Anchored uses (ARCHIVE_SOURCES in src/data/seed/heart.js).
SOURCES = ["Word", "Google Docs", "Google Keep", "Penzu", "Dabble Me", "Thyself", "Letters"]
READABLE = {".docx", ".txt", ".md", ".markdown", ".html", ".htm", ".json", ".csv", ".pdf"}
QUIET = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic", ".bmp", ".svg", ".3gp", ".amr", ".m4a", ".mp3", ".wav", ".mp4", ".mov", ".ini", ".db", ".css", ".js"}
ADVICE = {
    ".doc": "an older Word file. Open it in Word or Google Docs and save it as .docx, then run this again.",
    ".rtf": "a rich text file. Open it in Word and save it as .docx, then run this again.",
    ".odt": "an OpenDocument file. Open it in Word or Google Docs and save it as .docx, then run this again.",
    ".pages": "an Apple Pages file. Export it as Word (.docx), then run this again.",
    ".gdoc": "only a link to a Google Doc. Open the document, then File > Download > Microsoft Word (.docx).",
}
MAX_FILE = 500 * 1024 * 1024


class Unreadable(Exception):
    """A file that can't be read, with a message for the report."""


# ---------------------------------------------------------------- cleaning text

HTML_TAG = re.compile(r"</?(?:p|br|div|span|b|i|u|strong|em|ul|ol|li|h[1-6]|a|blockquote)\b[^>]*>", re.I)


def clean(text):
    """Tidy spacing without touching her words. Keeps the joiners Bangla needs."""
    text = unicodedata.normalize("NFC", str(text or ""))
    text = text.replace("\r\n", "\n").replace("\r", "\n").replace("\u2028", "\n").replace("\u2029", "\n")
    text = re.sub(r"[\u200b\ufeff\u00ad\x00-\x08\x0b\x0c\x0e-\x1f]", "", text)
    text = re.sub(r"[\u00a0\u202f\u2007]", " ", text)
    text = "\n".join(line.rstrip() for line in text.split("\n"))
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def clean_markdown(text):
    """Turns simple Markdown into plain words. Line starts (dates, lists) are kept."""
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", text)
    text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", lambda m: m[1] if m[1] == m[2] else f"{m[1]} ({m[2]})", text)
    text = re.sub(r"(?<!\\)(\*\*|__)(?=\S)(.+?)(?<=\S)(?<!\\)\1", r"\2", text)
    text = re.sub(r"(?<![\\\w*])([*_])(?=[^\s*_])([^\n]*?[^\s\\])\1(?![\w*])", r"\2", text)
    text = re.sub(r"(?m)^#{1,6}\s+", "", text)
    return re.sub(r"\\([\\`*_{}\[\]()#+\-.!>~|])", r"\1", text)


class _Html(HTMLParser):
    BLOCK = {"div", "li", "ul", "ol", "tr", "article", "section", "table", "header", "footer", "label"}
    PARA = {"p", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote"}
    SKIP = {"script", "style", "head", "title"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.skip = [], 0

    def _break(self, n):
        have = len(re.search(r"\n*$", "".join(self.out[-3:])).group())
        if self.out and have < n:
            self.out.append("\n" * (n - have))

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self.skip += 1
        elif tag == "br":
            self.out.append("\n")
        elif tag in self.PARA:
            self._break(2)
        elif tag in self.BLOCK:
            self._break(1)
        if tag == "li":
            self.out.append("• ")

    def handle_endtag(self, tag):
        if tag in self.SKIP:
            self.skip = max(0, self.skip - 1)
        elif tag in self.PARA:
            self._break(2)
        elif tag in self.BLOCK:
            self._break(1)

    def handle_data(self, data):
        if self.skip:
            return
        data = re.sub(r"[ \t\r\n]+", " ", data)
        if not self.out or self.out[-1].endswith("\n"):
            data = data.lstrip(" ")
        if data:
            self.out.append(data)


def html_to_text(html):
    p = _Html()
    p.feed(html)
    p.close()
    return clean("".join(p.out))


def plain(value):
    """A text field from an export: plain words, whether it was HTML or not."""
    value = str(value or "")
    return html_to_text(value) if HTML_TAG.search(value) else clean(value)


def decode(data):
    if data[:2] in (b"\xff\xfe", b"\xfe\xff"):
        return data.decode("utf-16", errors="replace")
    try:
        return data.decode("utf-8-sig")
    except UnicodeDecodeError:
        return data.decode("cp1252", errors="replace")


# ---------------------------------------------------------------- dates

_NAMES = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"]
_BANGLA = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"]
MONTHS = {n: i for i, n in enumerate(_NAMES, 1)}
MONTHS.update({n[:3]: i for i, n in enumerate(_NAMES, 1)})
MONTHS["sept"] = 9
MONTHS.update({unicodedata.normalize("NFC", n): i for i, n in enumerate(_BANGLA, 1)})
DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
_MON = "(?:" + "|".join(sorted(map(re.escape, MONTHS), key=len, reverse=True)) + r")\.?"
_WEEK = r"(?:mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:day)?\.?"
_YEAR = r"(?:19|20|১৯|২০)\d{2}"
_ORD = r"(?:st|nd|rd|th)?"
ISO = rf"(?P<iy>{_YEAR})[-/._](?P<im>\d{{1,2}})[-/._](?P<id>\d{{1,2}})"
DMY = rf"(?P<dd>\d{{1,2}}){_ORD}(?:\s+of)?[\s,-]+(?P<dm>{_MON})[\s,-]+(?P<dy>{_YEAR})"
MDY = rf"(?P<mm>{_MON})\s+(?P<md>\d{{1,2}}){_ORD},?\s+(?P<my>{_YEAR})"
NUM = rf"(?P<n1>\d{{1,2}})[/.-](?P<n2>\d{{1,2}})[/.-](?P<ny>{_YEAR})"
ANY_DATE = re.compile(rf"(?<!\w)(?:{ISO}|{DMY}|{MDY}|{NUM})(?!\d)", re.I)
TIME = r"(?P<h>\d{1,2}):(?P<mi>\d{2})(?::\d{2})?\s*(?P<ap>[ap]\.?m\.?)?"
# A line that is a date: "2023-08-22", "## 2023-08-22 (Tuesday)", "Tuesday, August 22, 2023 at 9:15 PM",
# "22/08/2023", "22 August 2023 - A title".
DATE_LINE = re.compile(
    rf"\s*(?:#{{1,6}}\s*)?[*_]{{0,2}}(?:(?:date|written on|created(?: on| at)?)\s*:\s*)?(?:(?P<wk>{_WEEK}),?\s+)?"
    rf"(?:{ISO}|{DMY}|{MDY}|{NUM})(?!\d)[*_]{{0,2}}"
    rf"(?:,?\s*\(?(?P<wk2>{_WEEK})\)?(?!\w))?"
    rf"(?:(?:\s*,\s*|\s+at\s+|\s*[-–—|]\s*|T|\s+){TIME}(?!\w))?"
    r"[*_]{0,2}(?P<rest>.*)",
    re.I,
)


class DateReader:
    """Reads dates in one file. 03/04/2023 is ambiguous, so the file's other dates decide the order."""

    def __init__(self, text="", day_first=True):
        votes = Counter()
        for m in re.finditer(rf"(?:(?P<wk>{_WEEK}),?\s+)?(?<![\d/.-]){NUM}(?!\d)", text, re.I):
            a, b, y = int(m["n1"]), int(m["n2"]), int(m["ny"])
            if a > 12 >= b:
                votes["day"] += 1
            elif b > 12 >= a:
                votes["month"] += 1
            elif m["wk"] and a != b:
                fits = [name for name, d in (("day", _make(y, b, a)), ("month", _make(y, a, b))) if d and DAYS[d.weekday()].startswith(m["wk"][:3].lower())]
                if len(fits) == 1:
                    votes[fits[0]] += 1
        self.sure = bool(votes["day"]) != bool(votes["month"])
        self.day_first = votes["day"] > 0 if self.sure else day_first

    def from_match(self, m):
        """(date, how): how is a reason when the date is only a guess."""
        g = m.groupdict()
        if g["iy"]:
            return _make(g["iy"], g["im"], g["id"]), ""
        if g["dy"]:
            return _make(g["dy"], _month(g["dm"]), g["dd"]), ""
        if g["my"]:
            return _make(g["my"], _month(g["mm"]), g["md"]), ""
        a, b = int(g["n1"]), int(g["n2"])
        day, month = (a, b) if self.day_first else (b, a)
        if month > 12:
            day, month = month, day
            return _make(g["ny"], month, day), ""
        unsure = not self.sure and a != b and day <= 12
        return _make(g["ny"], month, day), "a date that could be read two ways, like 03/04" if unsure else ""

    def line(self, line):
        """A date heading as {date, time, how, rest, sep}, or None for an ordinary line."""
        if len(line) > 5000 or not re.search(r"\d", line):
            return None
        m = DATE_LINE.fullmatch(line)
        if not m:
            return None
        rest = m["rest"].strip()
        sep = re.match(r"[-–—:|]+\s*", rest)
        if rest and not sep and not (m["iy"] and m["rest"][:1].isspace()):
            return None  # an ordinary sentence that happens to start with a date
        d, how = self.from_match(m)
        if not d:
            return None
        return {"date": d.isoformat(), "time": _time(m), "how": how, "rest": rest[sep.end():].strip() if sep else rest}

    def first_in(self, text, latest=None):
        for m in ANY_DATE.finditer(text):
            d, how = self.from_match(m)
            if d and (latest is None or d <= latest):
                return d.isoformat(), how
        return None, ""

    def value(self, value):
        """A date field from JSON or CSV: (date, time, how). Accepts ISO, timestamps and written dates."""
        if value in (None, "") or isinstance(value, (bool, dict, list)):
            return None, "", ""
        s = clean(value)
        if re.fullmatch(r"\d{9,17}(?:\.\d+)?", s):
            n = float(s)
            while n > 1e11:  # milliseconds or microseconds
                n /= 1000
            return _local(datetime(1970, 1, 1, tzinfo=timezone.utc) + timedelta(seconds=n)) + ("",)
        m = re.fullmatch(r"(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d)(:\d\d)?(?:[.,]\d+)?\s*(Z|UTC|[+-]\d\d:?\d\d)?", s)
        if m:
            day, hm, sec, zone = m.groups()
            if not _make(*day.split("-")):
                return None, "", ""
            if hm == "00:00" and sec in (None, ":00"):
                return day, "", ""  # a plain day stored as midnight; never shift it
            if not zone:
                return day, hm, ""
            zone = "+0000" if zone in ("Z", "UTC") else zone.replace(":", "")
            return _local(datetime.strptime(f"{day} {hm} {zone}", "%Y-%m-%d %H:%M %z")) + ("",)
        got = self.line(s)
        if got and not got["rest"]:
            return got["date"], got["time"], got["how"]
        found, how = self.first_in(s)
        return found, "", how


def _make(y, m, d):
    try:
        return date(int(y), int(m), int(d))
    except (TypeError, ValueError):
        return None


def _month(name):
    return MONTHS.get(name.rstrip(".").lower())


def _time(m):
    if not m["h"]:
        return ""
    h, mi, ap = int(m["h"]), int(m["mi"]), (m["ap"] or "").lower()[:1]
    if ap:
        h = h % 12 + (12 if ap == "p" else 0)
    return f"{h:02d}:{mi:02d}" if h < 24 and mi < 60 else ""


def _local(dt):
    dt = dt.astimezone()
    return dt.strftime("%Y-%m-%d"), dt.strftime("%H:%M")


def estimate_date(text, name, created, modified, reader, today):
    """The same order Anchored uses: (date, how). `how` is empty when the date is certain."""
    for src in (name, "\n".join([x for x in text.split("\n") if x.strip()][:3])):
        found, how = reader.first_in(src)
        if found:
            return found, how
    found, how = reader.first_in(text, latest=today)
    if found:
        return found, how or "a date in the text"
    for m in re.finditer(rf"(?<!\w)({_MON})\s+({_YEAR})(?!\d)", text, re.I):
        d = _make(m[2], _month(m[1]), 15)
        if d and d <= today:
            return d.isoformat(), f'"{m[1]} {int(m[2])}" in the text'
    if created:
        return created, "when the Word file was created"
    if modified and modified != today.isoformat():
        return modified, "when the file was last saved"
    for m in re.finditer(rf"(?<!\d){_YEAR}(?!\d)", text):
        if 1980 <= int(m[0]) <= today.year:
            return f"{int(m[0])}-07-01", f"the year {int(m[0])} in the text"
    return today.isoformat(), "today's date (nothing else to go on)"


# ---------------------------------------------------------------- finding files

class Item:
    """One file, on disk or inside a zip."""

    def __init__(self, path, read, modified):
        self.path, self.read, self.modified = PurePosixPath(path), read, modified
        self.ext = self.path.suffix.lower()


def find_files(folder, problems):
    for p in sorted(folder.rglob("*")):
        if not p.is_file():
            continue
        rel = p.relative_to(folder).as_posix()
        if p.suffix.lower() == ".zip":
            try:
                yield from _zip_items(p.read_bytes(), rel)
            except (zipfile.BadZipFile, OSError, RuntimeError):
                problems.append((rel, "this zip couldn't be opened. Try downloading it again."))
        else:
            yield Item(rel, p.read_bytes, date.fromtimestamp(p.stat().st_mtime).isoformat())


def _zip_items(data, rel, depth=0):
    z = zipfile.ZipFile(io.BytesIO(data))
    for info in sorted(z.infolist(), key=lambda i: i.filename):
        if info.is_dir() or info.filename.startswith("__MACOSX/"):
            continue
        name = f"{rel}/{info.filename}"
        if info.filename.lower().endswith(".zip") and depth < 2 and info.file_size <= MAX_FILE:
            yield from _zip_items(z.read(info), name, depth + 1)
            continue

        def read(info=info):
            if info.file_size > MAX_FILE:
                raise Unreadable("this file is too large to read.")
            return z.read(info)

        made = _make(*info.date_time[:3])
        # 1980-01-01 is what a zip says when it doesn't know.
        yield Item(name, read, made.isoformat() if made and made.year > 1980 else "")


def source_for(item):
    """The app a piece came from: its folder first, then clues in the path."""
    top = item.path.parts[0].lower() if len(item.path.parts) > 1 else ""
    for s in SOURCES:
        if top == s.lower():
            return s
    low = str(item.path).lower()
    squashed = re.sub(r"[^a-z]", "", low)
    for clue, s in (("penzu", "Penzu"), ("dabbleme", "Dabble Me"), ("thyself", "Thyself")):
        if clue in squashed:
            return s
    parts = [p.lower() for p in item.path.parts[:-1]]
    if "keep" in parts:
        return "Google Keep"
    if "drive" in parts:
        return "Google Docs"
    return "Word" if item.ext == ".docx" else ""


# ---------------------------------------------------------------- reading each format

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def _docx_run(node):
    out = []
    for c in node:
        tag = c.tag.rsplit("}", 1)[-1]
        if tag == "t" and c.tag.startswith(W):
            out.append(c.text or "")
        elif tag == "tab" and node.tag == W + "r":
            out.append("\t")
        elif tag in ("br", "cr"):
            out.append("\n")
        elif tag == "noBreakHyphen":
            out.append("-")
        elif tag in ("del", "moveFrom", "Fallback", "pPr", "rPr"):
            continue
        elif c.tag == W + "p":  # a text box inside a paragraph
            out.append("\n" + _docx_run(c))
        else:
            out.append(_docx_run(c))
    return "".join(out)


def _docx_blocks(node):
    for c in node:
        if c.tag == W + "p":
            text = _docx_run(c)
            if c.find(f"{W}pPr/{W}numPr") is not None and text.strip():
                text = "• " + text
            yield text
        elif c.tag == W + "tr":
            cells = [" ".join(x for x in _docx_blocks(tc) if x.strip()) for tc in c.iter(W + "tc")]
            yield "\t".join(cells)
        elif c.tag in (W + "del", W + "moveFrom"):
            continue
        else:
            yield from _docx_blocks(c)


def read_docx(data):
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            root = ElementTree.fromstring(z.read("word/document.xml"))
            try:
                core = z.read("docProps/core.xml").decode("utf-8", errors="replace")
            except KeyError:
                core = ""
    except (zipfile.BadZipFile, KeyError, ElementTree.ParseError, RuntimeError):
        raise Unreadable("this Word file couldn't be opened. Open it in Word (it may have a password), save it again as .docx, then run this again.")
    made = re.search(r"<dcterms:created[^>]*>(\d{4}-\d\d-\d\d)", core)
    return clean("\n".join(_docx_blocks(root))), made[1] if made else ""


def read_pdf(data, reader_for):
    try:
        from pypdf import PdfReader
    except ImportError:
        raise Unreadable("PDFs need one small extra. In the black window type:  py -m pip install pypdf  then run this again.")
    try:
        pdf = PdfReader(io.BytesIO(data))
        if pdf.is_encrypted and not pdf.decrypt(""):
            raise Unreadable("this PDF has a password. Save a copy without one, then run this again.")
        pages = [clean(p.extract_text() or "").split("\n") for p in pdf.pages]
    except Unreadable:
        raise
    except Exception as e:  # pypdf raises many kinds of error on damaged files
        raise Unreadable(f"this PDF couldn't be read ({type(e).__name__}).")
    lines = []
    for n, page in enumerate(pages, 1):
        # Page numbers at the very top or bottom aren't her words.
        number = re.compile(rf"(?:page\s+)?{n}(?:\s*(?:of|/)\s*{len(pages)})?", re.I)
        for i in (0, -1):
            if page and number.fullmatch(page[i].strip()):
                page.pop(i)
        lines += page
    if not any(x.strip() for x in lines):
        raise Unreadable("this PDF holds pictures of pages, not text. Open it with Google Docs (right-click in Drive > Open with), then download it as .docx.")
    # A PDF breaks every line at the page edge. Join a full-width line to the next one.
    dates = reader_for("\n".join(lines))
    lengths = sorted(len(x) for x in lines if x.strip())
    full = 0.75 * lengths[int(len(lengths) * 0.95)] if len(lengths) > 3 else 1e9
    out, prev = [], ""
    for line in lines:
        joinable = prev.strip() and line.strip() and len(prev) >= max(full, 40)
        if joinable and not dates.line(prev) and not dates.line(line) and not re.match(r"\s*[•*\-–]\s", line):
            out[-1] += " " + line.strip()
        else:
            out.append(line)
        prev = line
    return clean("\n".join(out))


def split_text(text, reader, source):
    """Splits a long file at its date lines. Returns ([pieces], note)."""
    lines = text.split("\n")
    heads = [(i, h) for i, h in ((i, reader.line(x)) for i, x in enumerate(lines)) if h]
    if not heads:
        return [], ""
    if len(heads) == 1:
        # One date: the whole file is one piece, whether the date opens it or signs it off.
        i, h = heads[0]
        before = [x for x in lines[:i] if x.strip()]
        after = [x for x in lines[i + 1:] if x.strip()]
        certain = len(before) < 3 or not after
        title, start = "", 0
        if len(before) == 1 and after and len(before[0]) <= 80 and not GREETING.match(before[0]):
            title, start = before[0].strip(), i
        body = "\n".join(lines[start:i] if start != i else []) + "\n" + _with_rest(h, "\n".join(lines[i + 1:]))[1]
        t2 = _with_rest(h, "")[0]
        if title and t2:
            body = t2 + "\n" + body
        how = h["how"] or ("" if certain else "a date in the text")
        return [{**_dated(h), "how": how, "title": title or t2, "body": body}], ""
    pieces, note = [], ""
    # In some exports each title sits on the line above its date. Only when every entry fits that shape.
    def above(i):
        j = i - 1
        while j >= 0 and not lines[j].strip():
            j -= 1
        return j

    preface = [x for x in lines[: heads[0][0]] if x.strip()]
    idx = [above(i) for i, _ in heads]
    starts = {i for i, _ in heads}
    titled = source in ("Penzu", "Thyself") and len(preface) == 1 and all(
        j >= 0 and j not in starts and len(lines[j]) <= 80 and not re.search(r"[.!?,;:।]$", lines[j].strip()) for j in idx
    )
    if preface and not titled:
        words = "\n".join(lines[: heads[0][0]]).strip()
        if source == "Dabble Me" and "Dabble Me journal" in words:
            pass  # the export's own heading
        elif len(preface) == 1 and len(words) <= 80:
            note = f'the heading "{words}" at the top was left out'
        else:
            pieces.append({"body": words, "title": ""})
    for n, (i, h) in enumerate(heads):
        end = heads[n + 1][0] if n + 1 < len(heads) else len(lines)
        if titled and n + 1 < len(heads):
            end = idx[n + 1]
        title, body = _with_rest(h, "\n".join(lines[i + 1:end]))
        if titled:
            body = f"{title}\n{body}" if title else body
            title = lines[idx[n]].strip()
        pieces.append({**_dated(h), "title": title, "body": body})
    return pieces, note


def _dated(h):
    return {"date": h["date"], "time": h["time"], "how": h["how"]}


def _with_rest(h, body):
    """Words after the date on its line are a title when short, otherwise the start of the entry."""
    rest = h["rest"]
    if len(rest) <= 80 and body.strip():
        return rest, body
    return "", f"{rest}\n{body}"


KEYS = {
    "date": ["date", "entry_date", "entrydate", "created_at", "createdat", "created", "creationdate", "creation_date", "date_created", "datetime", "timestamp", "day", "written_on", "updated_at"],
    "title": ["title", "subject", "headline", "prompt", "question", "name"],
    "body": ["body", "text", "content", "entry", "note", "answer", "response", "html", "message", "description", "journal"],
    "tags": ["themes", "tags", "labels", "categories", "category"],
    "mood": ["mood", "feeling", "emotion"],
}
IGNORED = {"id", "uuid", "user_id", "url", "source", "era", "private", "type", "to", "toself", "time", "image", "images", "photo", "timezone", "weekday", "modified", "updated", "updatedat", "dateguessed", "datehow"}


def _tags(v):
    if isinstance(v, str):
        v = re.split(r"[;|,]", v)
    return [clean(x.get("name", "") if isinstance(x, dict) else x) for x in v or []]


def from_record(rec, reader):
    """One entry from a JSON object or CSV row, whatever the app calls its fields."""
    rec = {re.sub(r"[\s-]+", "_", str(k).strip().lower()): v for k, v in rec.items() if k is not None}

    def pick(kind):
        for k in KEYS[kind]:
            v = rec.get(k)
            if v not in (None, "", [], {}) and not (kind in ("title", "body", "mood") and isinstance(v, (dict, list))):
                return k, v
        return None, None

    d = t = how = ""
    used = {k for names in (KEYS["date"], KEYS["tags"], KEYS["mood"]) for k in names}
    for k in KEYS["date"]:
        d, t, how = reader.value(rec.get(k))
        if d:
            break
    tk, title = pick("title")
    bk, body = pick("body")
    body = plain(body)
    if not body and tk:
        tk, title, body = None, "", plain(title)
    # Anything else with words in it (extra questions and answers, say) is kept too.
    extra = [f"{k.replace('_', ' ').capitalize()}: {plain(v)}" for k, v in rec.items() if isinstance(v, str) and k not in used | IGNORED | {tk, bk} and re.search(r"\w\s+\w", v)]
    if extra:
        body = clean("\n\n".join([body, *extra]))
    if not t and re.fullmatch(r"\d{1,2}:\d{2}(:\d{2})?\s*([ap]m)?", str(rec.get("time") or "").strip(), re.I):
        t = _time(re.match(TIME, str(rec["time"]).strip(), re.I))
    out = {"date": d or "", "time": t, "how": how, "title": plain(title), "body": body, "themes": _tags(pick("tags")[1]), "mood": clean(pick("mood")[1])}
    for k in ("source", "era"):
        if isinstance(rec.get(k), str) and rec[k].strip():
            out[k] = clean(rec[k])
    if re.fullmatch(r"true|yes|1|private", str(rec.get("private")).strip(), re.I):
        out["private"] = True
    # An archive file made earlier keeps what it already knew.
    if str(rec.get("dateguessed")).lower() == "true":
        out["how"] = clean(rec.get("datehow")) or "an earlier import"
    if str(rec.get("type")).lower() == "letter":
        out.update(type="letter", to=[x for x in _tags(rec.get("to")) if x], toSelf=str(rec.get("toself")).lower() == "true")
    return out


def _is_keep(j):
    return isinstance(j, dict) and ("userEditedTimestampUsec" in j or "createdTimestampUsec" in j)


def from_keep(j, reader):
    """A Google Keep note from Takeout. Deleted notes are left out."""
    if j.get("isTrashed"):
        return None
    body = [clean(j.get("textContent"))]
    body.append("\n".join(f"{'[x]' if i.get('isChecked') else '[ ]'} {clean(i.get('text'))}" for i in j.get("listContent") or []))
    text = "\n".join(x for x in body if x)
    links = [a.get("url") for a in j.get("annotations") or [] if a.get("url") and a["url"] not in text]
    text = clean("\n".join([text, *links]))
    title = clean(j.get("title"))
    if not text:
        title, text = "", title
    d, t, _ = reader.value(j.get("createdTimestampUsec") or j.get("userEditedTimestampUsec"))
    out = {"date": d or "", "time": t, "title": title, "body": text, "themes": _tags(j.get("labels"))}
    return _keep_title(out, reader)


def _keep_title(e, reader):
    """A note titled with a date belongs to that day."""
    h = reader.line(e["title"]) if e["title"] else None
    if h:
        e.update(date=h["date"], how=h["how"], title=h["rest"], time=h["time"] or (e["time"] if h["date"] == e["date"] else ""))
    return e


def from_keep_html(html, reader):
    def part(cls):
        m = re.search(rf'<div class="{cls}"[^>]*>(.*?)</div>\s*(?=<div|</div>|</body>)', html, re.S)
        return html_to_text(m[1]) if m else ""

    if re.search(r'class="(?:trashed|deleted)"|title="Note deleted"', html):
        return None
    d, t, how = reader.value(part("heading"))
    themes = [html_to_text(x) for x in re.findall(r'<span class="label-name">(.*?)</span>', html, re.S)]
    title, body = part("title"), part("content")
    if not body:
        title, body = "", title
    return _keep_title({"date": d or "", "time": t, "how": how, "title": title, "body": body, "themes": themes}, reader)


def read_item(item, source, opts):
    """All the pieces in one file: ([pieces], note)."""
    def reader_for(text):
        return DateReader(text, opts.day_first)

    data = item.read()
    created = ""
    if item.ext in (".json", ".csv"):
        text = decode(data)
        # Dates are written without quotes around them in DateReader's eyes either way.
        reader = reader_for(text)
        if item.ext == ".csv":
            csv.field_size_limit(2**31 - 1)
            try:
                dialect = csv.Sniffer().sniff(text[:20000].split("\n", 1)[0], ",;\t")
            except csv.Error:
                dialect = csv.excel
            rows = list(csv.DictReader(io.StringIO(text, newline=""), delimiter=dialect.delimiter))
            return [from_record(r, reader) for r in rows], ""
        try:
            j = json.loads(text)
        except json.JSONDecodeError:
            raise Unreadable("this .json file is damaged or cut short. Try exporting it again.")
        if isinstance(j, dict) and not _is_keep(j):
            lists = [v for v in j.values() if isinstance(v, list) and v and isinstance(v[0], dict)]
            j = max(lists, key=len) if lists else [j]
        rows = j if isinstance(j, list) else [j]
        out = [from_keep(r, reader) if _is_keep(r) else from_record(r, reader) for r in rows if isinstance(r, dict)]
        kept = [x for x in out if x]
        return kept, "in Keep's bin, left out" if len(kept) < len(out) else ""
    if item.ext == ".docx":
        text, created = read_docx(data)
    elif item.ext == ".pdf":
        text = read_pdf(data, reader_for)
    elif item.ext in (".html", ".htm"):
        raw = decode(data)
        if source == "Google Keep" and 'class="content"' in raw:
            got = from_keep_html(raw, reader_for(""))
            return ([got], "") if got else ([], "in Keep's bin, left out")
        text = html_to_text(raw)
    else:
        text = clean(decode(data))
    reader = reader_for(text)
    pieces, note = split_text(text, reader, source)
    if item.ext in (".md", ".markdown"):
        for p in pieces:
            p["title"], p["body"] = clean_markdown(p.get("title", "")), clean_markdown(p["body"])
        text = clean_markdown(text)
    if not pieces:
        pieces = [{"title": "", "body": text}]
    stem = item.path.stem
    if len(pieces) == 1 and not pieces[0].get("title"):
        pieces[0]["title"] = _title_from(stem, text)
    for p in pieces:
        if not p.get("date") and p["body"].strip():
            p["date"], p["how"] = estimate_date(p["body"], stem, created, item.modified, reader, opts.today)
    return pieces, note


def _title_from(stem, text):
    name = clean(re.sub(r"[_\s]+", " ", ANY_DATE.sub(" ", re.sub(r"_(?=\D)|(?<=\D)_", " ", stem)))).strip(" -–—.,")
    if name and not re.fullmatch(r"(?:untitled.*|document\s*\d*|doc\s*\d*|new .*document.*|\(?\d*\)?)", name, re.I):
        return name
    first = text.split("\n", 1)[0].strip()
    return first if len(first) <= 60 and not GREETING.match(first) and "\n" in text else ""


# ---------------------------------------------------------------- letters

GREETING = re.compile(r"\s*(?:my\s+)?dear(?:est)?\s+([^,\n:!]{1,40})(?:[,\n:!]|$)", re.I)
SELF = re.compile(r"(?:me|myself|self|future (?:me|self)|past (?:me|self)|younger (?:me|self)|my(?:\s+\w+)?\s+self)", re.I)
NOT_PEOPLE = re.compile(r"(?:diary|journal|dabble me|penzu|allah|god|lord|life|universe|world)(?:\s.*)?", re.I)


def guess_letter(body, own_names):
    m = GREETING.match(body)
    if not m:
        return None
    names = [n.strip() for n in re.split(r"\s*(?:&|\band\b)\s*", m[1], flags=re.I) if n.strip()]
    names = [n for n in names if not NOT_PEOPLE.fullmatch(n)]
    if not names:
        return None

    def is_self(n):
        return bool(SELF.fullmatch(n)) or n.lower() in own_names

    return {"type": "letter", "to": [n for n in names if not is_self(n)], "toSelf": any(is_self(n) for n in names)}


# ---------------------------------------------------------------- putting it together

def finish(p, item, source, opts):
    """One entry in the shape Anchored's import reads (normalizeEntry in src/lib/archiveImport.js)."""
    body = clean(p.get("body"))
    if not body:
        return None
    when, how = p.get("date") or "", p.get("how") or ""
    if not when:
        when, how = estimate_date(body, "", "", item.modified, DateReader(body, opts.day_first), opts.today)
        how = how or "a date in the text"
    src = p.get("source") or source
    letter = {k: p[k] for k in ("type", "to", "toSelf")} if p.get("type") == "letter" else guess_letter(body, opts.own_names)
    if source == "Letters" and not letter:
        letter = {"type": "letter", "to": [], "toSelf": False}
    themes = list(dict.fromkeys(t for t in p.get("themes") or [] if t))
    return {
        "id": "jc-" + hashlib.sha256(f"{src}|{when}|{p.get('time')}|{body}".encode()).hexdigest()[:16],
        "date": when,
        "time": p.get("time") or "",
        "title": re.sub(r"\s+", " ", clean(p.get("title"))),
        "body": body,
        "source": src,
        "era": p.get("era") or "",
        "themes": themes,
        "mood": p.get("mood") or "",
        "private": bool(p.get("private")) or any(x.lower() == "private" for x in item.path.parts[:-1]),
        "dateGuessed": bool(how),
        "dateHow": how,
        **(letter or {"type": "journal", "to": [], "toSelf": False}),
    }


def merge(entries):
    """Removes copies and sorts oldest first. Returns (entries, copies)."""
    # Certain dates first, so a dated copy wins over a guessed one.
    order = sorted(entries, key=lambda e: (e["dateGuessed"], e["date"], e["time"] == "", e["time"]))
    seen, kept, copies = {}, [], 0
    for e in order:
        words = re.sub(r"\s+", " ", e["body"])
        # Short pieces ("Alhamdulillah for today") can truly repeat, so those only match on the same day.
        key = words if len(words) >= 80 else (e["date"], words)
        if key in seen:
            first = seen[key]
            first["private"] = first["private"] or e["private"]
            first["themes"] = list(dict.fromkeys(first["themes"] + e["themes"]))
            first["title"] = first["title"] or e["title"]
            copies += 1
            continue
        seen[key] = e
        kept.append(e)
    kept.sort(key=lambda e: (e["date"], e["time"]))
    # Anchored treats the same date, title and opening words as one piece. Number the look-alikes so none is skipped.
    used = Counter()
    for e in kept:
        base = e["title"]
        k = (e["date"], base[:40], e["body"][:80])
        used[k] += 1
        if used[k] > 1:
            e["title"] = f"({used[k]}) {base}".strip()
    return kept, copies


def compile_folder(folder, opts):
    problems, notes, per_file, entries = [], [], [], []
    items = list(find_files(folder, problems))
    names = {str(i.path).lower() for i in items}
    pictures = 0
    for item in items:
        base = item.path.name
        if base.startswith(("~$", ".")) or base.lower() in ("archive_browser.html", "labels.txt"):
            continue
        if item.ext not in READABLE:
            if item.ext in QUIET:
                pictures += item.ext not in (".ini", ".db", ".css", ".js")
            else:
                problems.append((str(item.path), ADVICE.get(item.ext, "this kind of file can't be read here. Save it as .docx or .txt.")))
            continue
        # Keep and Dabble Me export every piece twice, once as a web page. One copy is enough.
        if item.ext in (".html", ".htm") and any(str(item.path.with_suffix(x)).lower() in names for x in (".json", ".md")):
            continue
        source = source_for(item)
        try:
            pieces, note = read_item(item, source, opts)
        except Unreadable as e:
            problems.append((str(item.path), str(e)))
            continue
        except Exception as e:  # one odd file must never stop the rest
            problems.append((str(item.path), f"something unexpected in this file ({type(e).__name__}). The rest carried on without it."))
            continue
        done = [x for x in (finish(p, item, source, opts) for p in pieces) if x]
        entries += done
        per_file.append((str(item.path), len(done)))
        if note:
            notes.append((str(item.path), note))
        elif not done:
            notes.append((str(item.path), "nothing written inside"))
    kept, copies = merge(entries)
    return {"entries": kept, "copies": copies, "problems": problems, "notes": notes, "files": per_file, "pictures": pictures}


def script_json(value):
    """JSON that is safe inside a <script> tag."""
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")


def build_html(entries):
    keep = ("date", "time", "title", "body", "source", "themes", "mood", "private", "dateGuessed", "dateHow", "type", "to")
    page = (HERE / "archive_template.html").read_text(encoding="utf-8")
    return page.replace("__ENTRIES__", script_json([{k: e[k] for k in keep} for e in entries]))


def summary(r):
    e = r["entries"]
    lines = [f"{len(e)} pieces, from {e[0]['date']} to {e[-1]['date']}." if e else "No writing found yet."]
    for s, n in Counter(x["source"] or "Not sure where from" for x in e).most_common():
        lines.append(f"  {s}: {n}")
    letters, private, guessed = (sum(1 for x in e if t(x)) for t in (lambda x: x["type"] == "letter", lambda x: x["private"], lambda x: x["dateGuessed"]))
    if letters:
        lines.append(f"{letters} look like letters.")
    if private:
        lines.append(f"{private} are marked private.")
    if guessed:
        lines.append(f"{guessed} have a guessed date (listed in report.txt).")
    if r["copies"]:
        lines.append(f"{r['copies']} exact copies were merged.")
    if r["pictures"]:
        lines.append(f"{r['pictures']} pictures or recordings were not brought in. They are still in your exports.")
    if r["problems"]:
        lines.append(f"{len(r['problems'])} files couldn't be read:")
        lines += [f"  {n}: {why}" for n, why in r["problems"][:10]]
        if len(r["problems"]) > 10:
            lines.append("  ... the rest are in report.txt")
    return "\n".join(lines)


def report(r):
    out = [summary(r), "", "FILES"]
    out += [f"  {n}: {c} {'piece' if c == 1 else 'pieces'}" for n, c in r["files"]]
    if r["notes"]:
        out += ["", "WORTH KNOWING"] + [f"  {n}: {why}" for n, why in r["notes"]]
    if r["problems"]:
        out += ["", "COULDN'T BE READ"] + [f"  {n}: {why}" for n, why in r["problems"]]
    guessed = [e for e in r["entries"] if e["dateGuessed"]]
    if guessed:
        out += ["", "GUESSED DATES (change them in Anchored any time)"]
        out += [f"  {e['date']}  {e['title'] or e['body'][:50].splitlines()[0]}  (from {e['dateHow']})" for e in guessed]
    return "\n".join(out) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--input", type=Path, default=HERE / "input")
    ap.add_argument("--output", type=Path, default=HERE / "output")
    ap.add_argument("--name", default=None, help='your name, so "Dear <name>" is read as a letter to yourself')
    ap.add_argument("--month-first", action="store_true", help="read 03/04/2023 as March 4 when a file gives no other clue")
    args = ap.parse_args(argv)
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(errors="replace")

    for s in SOURCES:
        (args.input / s).mkdir(parents=True, exist_ok=True)
    if not any(p.is_file() for p in args.input.rglob("*")):
        print(f"Your folders are ready here:\n  {args.input}\n\nPut each export in the folder with its name, then run this again.")
        return 0
    if args.name is None and sys.stdin.isatty():
        args.name = input('What do you call yourself in your letters? This helps spot letters to yourself. (Or just press Enter.) ')
    args.own_names = {n.strip().lower() for n in (args.name or "").split(",") if n.strip()}
    args.day_first = not args.month_first
    args.today = date.today()

    print("Reading your writing. A big pile can take a minute or two...\n")
    r = compile_folder(args.input, args)
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "report.txt").write_text(report(r), encoding="utf-8-sig")
    print(summary(r))
    if not r["entries"]:
        return 1
    (args.output / "journalArchive.json").write_text(json.dumps(r["entries"], ensure_ascii=False, indent=1), encoding="utf-8")
    (args.output / "journalArchive.html").write_text(build_html(r["entries"]), encoding="utf-8")
    print(f"\nAll done. Your files are here:\n  {args.output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
