#!/usr/bin/env python3
"""Generate the tarot JS data file and the static 22-card reference section
from data/cards.json, so the copy has a single source of truth.

Run from the project directory:  python3 build_cards.py
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).parent
cards = json.loads((ROOT / "data" / "cards.json").read_text(encoding="utf-8"))

# ---------------------------------------------------------------- JS data file
compact = json.dumps(cards, ensure_ascii=False, separators=(",", ":"))
js = (
    "/* Generated from data/cards.json — do not edit by hand. */\n"
    "window.CAT_TAROT_CARDS = " + compact + ";\n"
)
(ROOT / "assets" / "js" / "tarot-data.js").write_text(js, encoding="utf-8")


def slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


# ------------------------------------------------------- reference HTML block
parts = []
for c in cards:
    s = slug(c["name"])
    parts.append(
        f"""      <article class="card-ref" id="card-{s}">
        <div class="card-ref-top">
          <img src="{c['img']}" alt="{c['name']} cat tarot card illustration" width="132" height="198" loading="lazy" decoding="async">
          <div class="card-ref-txt">
            <p class="card-num">Major Arcana {c['roman']}</p>
            <h3>{c['name']}</h3>
            <p class="kw"><span class="kw-tag up">Upright</span> {c['kw_up']}</p>
            <p class="kw"><span class="kw-tag rev">Reversed</span> {c['kw_rev']}</p>
          </div>
        </div>
        <p class="card-body">{c['up']}</p>
        <p class="card-body"><b>Reversed:</b> {c['rev']}</p>
        <details class="card-more">
          <summary>Love, work &amp; the 2027 outlook</summary>
          <dl>
            <dt>In love</dt><dd>{c['love']}</dd>
            <dt>In work &amp; money</dt><dd>{c['work']}</dd>
            <dt>Yes / No</dt><dd>{c['yes']} (upright) &middot; {c['yes_rev']} (reversed)</dd>
            <dt>2027 Fire Sheep outlook</dt><dd>{c['y2027']} {c['y2027_rev']}</dd>
            <dt>Journal question</dt><dd>{c['prompt']}</dd>
          </dl>
        </details>
      </article>"""
    )

(ROOT / "data" / "cardref.html").write_text("\n".join(parts) + "\n", encoding="utf-8")

# ---------------------------------------------------------------- sanity check
assert len(cards) == 22
assert [c["n"] for c in cards] == list(range(22))
print("cards:", len(cards))
print("words in card copy:", sum(len(json.dumps(c).split()) for c in cards))
