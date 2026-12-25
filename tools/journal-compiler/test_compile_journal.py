"""Tests with made-up writing only. Run:  python3 -m unittest discover tools/journal-compiler"""
import contextlib
import io
import json
import re
import tempfile
import unittest
import zipfile
from datetime import date
from pathlib import Path

import compile_journal as cj

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"


def docx(*paras, created="2020-02-03", raw=""):
    body = "".join(f"<w:p><w:r><w:t>{p}</w:t></w:r></w:p>" for p in paras) + raw
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("word/document.xml", f'<w:document xmlns:w="{W}"><w:body>{body}</w:body></w:document>')
        z.writestr("docProps/core.xml", f"<c><dcterms:created>{created}T10:00:00Z</dcterms:created></c>")
    return buf.getvalue()


def zipped(files):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for name, data in files.items():
            z.writestr(name, data)
    return buf.getvalue()


class Compile(unittest.TestCase):
    def run_on(self, files, *flags):
        with tempfile.TemporaryDirectory() as t:
            root = Path(t)
            for name, data in files.items():
                p = root / "input" / name
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes(data if isinstance(data, bytes) else data.encode("utf-8"))
            with contextlib.redirect_stdout(io.StringIO()):
                cj.main(["--input", str(root / "input"), "--output", str(root / "output"), "--name", "Asha", *flags])
            out = root / "output"
            self.report = (out / "report.txt").read_text("utf-8-sig") if out.exists() else ""
            f = out / "journalArchive.json"
            self.html = (out / "journalArchive.html").read_text("utf-8") if f.exists() else ""
            return json.loads(f.read_text("utf-8")) if f.exists() else []

    def one(self, name, data, *flags):
        got = self.run_on({name: data}, *flags)
        self.assertEqual(len(got), 1, got)
        return got[0]

    def test_first_run_makes_a_folder_for_each_app(self):
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            cj.main(["--input", f"{t}/in", "--output", f"{t}/out"])
            self.assertEqual({p.name for p in Path(t, "in").iterdir()}, set(cj.SOURCES))

    def test_word(self):
        rich = '<w:p><w:pPr><w:numPr/></w:pPr><w:r><w:t>milk</w:t></w:r><w:del><w:r><w:t>gone</w:t></w:r></w:del><w:r><w:br/><w:t>&amp; tea</w:t></w:r></w:p>'
        e = self.one("Word/Rainy day.docx", docx("It rained.", raw=rich))
        self.assertEqual((e["date"], e["dateGuessed"], e["source"], e["title"]), ("2020-02-03", True, "Word", "Rainy day"))
        self.assertEqual(e["body"], "It rained.\n• milk\n& tea")

    def test_word_with_many_dates_is_split_and_nothing_is_lost(self):
        got = self.run_on({"Word/j.docx": docx("A long opening thought.", "It has two lines.", "Tuesday, 22 August 2023", "One.", "August 23, 2023 at 9:05 PM", "Two.", "24/08/2023 - A title", "Three.")})
        dated = [(e["date"], e["time"], e["title"], e["body"]) for e in got if not e["dateGuessed"]]
        self.assertEqual(dated, [("2023-08-22", "", "", "One."), ("2023-08-23", "21:05", "", "Two."), ("2023-08-24", "", "A title", "Three.")])
        self.assertTrue(any("A long opening thought." in e["body"] for e in got))

    def test_a_date_that_signs_off_a_letter(self):
        e = self.one("Letters/x.docx", docx("Dear Rafi and Asha,", "I hope you are well.", "Yours,", "22 August 2023"))
        self.assertEqual((e["date"], e["dateGuessed"], e["type"], e["to"], e["toSelf"]), ("2023-08-22", False, "letter", ["Rafi"], True))
        self.assertTrue(e["body"].startswith("Dear Rafi"))

    def test_dear_diary_is_not_a_person(self):
        self.assertEqual(self.one("Word/a.txt", "2023-01-05\nDear Diary,\nToday was fine.")["type"], "journal")
        self.assertEqual(self.one("Word/a.txt", "2023-01-05\nDear Allah,\nThank You.")["type"], "journal")

    def test_a_sentence_starting_with_a_date_does_not_split(self):
        e = self.one("Word/a.txt", "5 May 2023\nI remember\n22 August 2022 was the best day.\nTruly.")
        self.assertEqual(e["date"], "2023-05-05")
        self.assertIn("22 August 2022 was the best day.", e["body"])

    def test_keep_takeout_zip(self):
        note = {"title": "Thoughts", "textContent": "Hello\u200b there", "labels": [{"name": "Self"}], "createdTimestampUsec": 1692705600000000, "isTrashed": False}
        gone = {**note, "isTrashed": True, "textContent": "bin"}
        todo = {"title": "", "listContent": [{"text": "tea", "isChecked": True}, {"text": "rice", "isChecked": False}], "userEditedTimestampUsec": 1692792000000000}
        got = self.run_on({"takeout.zip": zipped({"Takeout/Keep/a.json": json.dumps(note), "Takeout/Keep/a.html": "<p>twin</p>", "Takeout/Keep/b.json": json.dumps(gone), "Takeout/Keep/c.json": json.dumps(todo), "Takeout/archive_browser.html": "x", "Takeout/Keep/p.jpg": "x"})})
        self.assertEqual([e["body"] for e in got], ["Hello there", "[x] tea\n[ ] rice"])
        self.assertEqual((got[0]["source"], got[0]["themes"], got[0]["dateGuessed"]), ("Google Keep", ["Self"], False))
        self.assertIn("1 pictures", self.report)

    def test_keep_html_only(self):
        html = '<html><head><title>T</title></head><body><div class="note"><div class="heading"><div class="meta-icons"></div>\nAug 22, 2023, 10:33:12\u202fPM</div>\n<div class="title">T</div>\n<div class="content">Line one<br>Line two</div>\n<div class="chips"><span class="chip label"><span class="label-name">Self</span></span></div></div></body></html>'
        e = self.one("Google Keep/n.html", html)
        self.assertEqual((e["date"], e["time"], e["title"], e["body"], e["themes"]), ("2023-08-22", "22:33", "T", "Line one\nLine two", ["Self"]))

    def test_dabble_me_zip(self):
        # The shape Dabble Me writes: app/services/export_markdown.rb and export_html.rb in its public code.
        md = "# Dabble Me journal\n\nEntries from 2021\n\n## 2021-03-04 (Thursday)\n\nA **good** day.\\\nReally\\_good.\n\n![Photo](images/a.jpg)\n\n## 2021-03-05 (Friday)\n\nSee [this](https://e.org).\n\n"
        html = "<title>Dabble Me journal</title><h1>Dabble Me journal</h1><p>2 entries, exported May 1, 2021</p><label>Oldest first</label><article><h2>Friday, March 5, 2021</h2>\n<p>See this.</p></article><article><h2>Thursday, March 4, 2021</h2><p>A good day.</p></article>"
        got = self.run_on({"dabble-me-2021-05-01.zip": zipped({"journal.md": md, "journal.html": html, "images/a.jpg": "x"})})
        self.assertEqual([(e["date"], e["title"], e["source"], e["dateGuessed"]) for e in got], [("2021-03-04", "", "Dabble Me", False), ("2021-03-05", "", "Dabble Me", False)])
        self.assertIn("A good day.", got[0]["body"])
        self.assertIn("Really_good.", got[0]["body"])
        self.assertEqual(got[1]["body"], "See this (https://e.org).")
        alone = self.run_on({"Dabble Me/journal.html": html})
        self.assertEqual([(e["date"], e["body"]) for e in alone], [("2021-03-04", "A good day."), ("2021-03-05", "See this.")])

    def test_json_with_html_and_midnight_dates(self):
        got = self.run_on({"Dabble Me/e.json": json.dumps({"entries": [{"id": 1, "date": "2015-06-01T00:00:00.000Z", "body": "<p>Hi &amp; hello</p><p>Again</p>"}]})})
        self.assertEqual((got[0]["date"], got[0]["time"], got[0]["body"]), ("2015-06-01", "", "Hi & hello\n\nAgain"))

    def test_csv_keeps_unknown_columns(self):
        e = self.one("Thyself/t.csv", "Date,Mood,Question,Answer,What I learned\n2022-01-05,Calm,What helped?,\"Tea, and rest\",To slow down\n")
        self.assertEqual((e["title"], e["mood"], e["source"]), ("What helped?", "Calm", "Thyself"))
        self.assertEqual(e["body"], "Tea, and rest\n\nWhat i learned: To slow down")

    def test_titles_above_dates(self):
        got = self.run_on({"Penzu/p.txt": "First title\nMonday, 1/3/2022\nBody one.\nSecond title\nTuesday, 1/4/2022\nBody two."})
        self.assertEqual([(e["date"], e["title"], e["body"]) for e in got], [("2022-01-03", "First title", "Body one."), ("2022-01-04", "Second title", "Body two.")])

    def test_day_and_month_order(self):
        self.assertEqual([e["date"] for e in self.run_on({"Penzu/p.txt": "03/04/2022\nOne.\n03/25/2022\nTwo."})], ["2022-03-04", "2022-03-25"])
        e = self.one("Penzu/p.txt", "03/04/2022\nOne.")
        self.assertEqual((e["date"], e["dateGuessed"]), ("2022-04-03", True))
        self.assertEqual(self.one("Penzu/p.txt", "03/04/2022\nOne.", "--month-first")["date"], "2022-03-04")

    def test_bangla(self):
        e = self.one("Word/b.txt", "২২ আগস্ট ২০২৩\nআজ বৃষ্টি হলো। র‍্যাব")
        self.assertEqual((e["date"], e["body"]), ("2023-08-22", "আজ বৃষ্টি হলো। র‍্যাব"))

    def test_copies_merge_and_lookalikes_stay(self):
        long = "The same long piece of writing, saved in two different places over the years, word for word."
        got = self.run_on({"Penzu/a.txt": f"2020-01-01\n{long}", "Word/a.docx": docx(long, created="2024-05-05")})
        self.assertEqual([(e["date"], e["source"]) for e in got], [("2020-01-01", "Penzu")])
        same = "Three things I am grateful for today, written slowly and with a warm cup of tea: "
        got = self.run_on({"Word/a.txt": f"2020-01-01\n{same}rain\n2020-01-01\n{same}sun"})
        self.assertEqual(len({(e["date"], e["title"][:40], e["body"][:80]) for e in got}), 2)

    def test_private_folder_and_bad_files(self):
        got = self.run_on({"Word/Private/s.txt": "2020-01-01\nQuiet.", "Word/bad.docx": "nope", "Word/old.doc": "x", "Word/bad.zip": "x", "Word/bad.json": "{", "Word/pic.png": "x"})
        self.assertEqual([e["private"] for e in got], [True])
        for name in ("bad.docx", "old.doc", "bad.zip", "bad.json"):
            self.assertIn(name, self.report)

    def test_oldest_first(self):
        got = self.run_on({"Word/a.txt": "2023-01-02\nb\n2021-01-01 10:30 PM\nz\n2021-01-01 9:00 AM\na"})
        self.assertEqual([e["body"] for e in got], ["a", "z", "b"])

    def test_html_copy_cannot_run_her_words(self):
        self.one("Word/a.txt", "2020-01-01\n</script><img src=x onerror=alert(1)> __ENTRIES__")
        data = re.search(r'id="data">(.*?)</script>', self.html, re.S)[1]
        self.assertIn("</script><img", json.loads(data)[0]["body"])
        self.assertIn("default-src 'none'", self.html)

    def test_estimate_order(self):
        today, r = date(2024, 1, 1), cj.DateReader()
        for text, want in (("a\nb\nc\nd\non 5 May 2021 we", "2021-05-05"), ("back in March 2020", "2020-03-15"), ("the 2019 floods", "2019-07-01")):
            self.assertEqual(cj.estimate_date(text, "x", "", "", r, today)[0], want)
        self.assertEqual(cj.estimate_date("hm", "x", "", "2022-02-02", r, today)[0], "2022-02-02")


if __name__ == "__main__":
    unittest.main()
