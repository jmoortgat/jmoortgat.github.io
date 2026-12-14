#!/usr/bin/env python3
"""Put the plain-language summaries on publications.html.

Reads Publications/summaries.json (a local file, not in git) and writes each
summary under its citation. Papers in review and the thesis are skipped.
Re-running replaces the summaries already on the page.
"""
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "publications.html")
LABEL = "Laymen summary:"


def key(s):
    s = html.unescape(re.sub(r"<[^>]+>", "", s))
    return re.sub(r"\W+", "", s).lower()


with open(os.path.join(ROOT, "Publications", "summaries.json"), encoding="utf-8") as f:
    summaries = {key(x["citation"]): x["summary"] for x in json.load(f)}

with open(PAGE, encoding="utf-8") as f:
    page = f.read()

added, missing = [], []


def rebuild(m):
    item = re.sub(r'\s*<p class="pub-summary">.*?</p>', "", m.group(0), flags=re.S)
    num = re.search(r'class="pub-num( review)?">(\d+)<', item)
    if num.group(1):
        return item
    cite = re.search(r"<cite>.*?</cite>", item, re.S)
    text = summaries.get(key(cite.group(0)))
    if not text:
        missing.append(num.group(2))
        return item
    added.append(num.group(2))
    par = ('\n              <p class="pub-summary"><span class="pub-summary-label">'
           f"{LABEL}</span> {html.escape(text, quote=False)}</p>")
    return item[:cite.end()] + par + item[cite.end():]


page = re.sub(r'<li class="pub-item".*?</li>', rebuild, page, flags=re.S)
with open(PAGE, "w", encoding="utf-8") as f:
    f.write(page)
print(f"{len(added)} summaries on the page; no summary for: {', '.join(missing) or 'none'}")
