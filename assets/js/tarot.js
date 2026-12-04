/* Daily Cat Tarot — 22 Major Arcana draw, card of the day, mode-based readings. */
(function () {
  "use strict";

  var CARDS = window.CAT_TAROT_CARDS || [];
  var flip = document.getElementById("flip");
  var img = document.getElementById("card-img");
  var caption = document.getElementById("card-caption");
  var result = document.getElementById("result");
  var drawBtn = document.getElementById("draw-btn");
  var question = document.getElementById("tarot-question");
  var mode = "daily";
  var drawn = null;
  var busy = false;

  if (!flip || !result || !CARDS.length) return;

  /* ---------------------------------------------------------- randomness */
  function randInt(max) {
    if (window.crypto && window.crypto.getRandomValues) {
      var buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return buf[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  function todaySeed() {
    var d = new Date();
    var key = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
    var h = 2166136261;
    for (var i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return h;
  }

  /* ------------------------------------------------------ card of the day */
  function renderCardOfDay() {
    var host = document.getElementById("card-of-day");
    if (!host) return;
    var seed = todaySeed();
    var card = CARDS[seed % CARDS.length];
    var reversed = ((seed >>> 8) % 2) === 1;
    var label = reversed ? "Reversed" : "Upright";
    host.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;gap:8px 26px;align-items:center;width:100%">' +
      '<p class="eyebrow" style="margin:0;flex:0 0 auto">Card of the day</p>' +
      '<div style="flex:1 1 240px;min-width:0">' +
      '<p style="margin:0 0 3px"><strong style="font-family:var(--serif);font-size:1.28rem">' +
      escapeHtml(card.name) + "</strong> " +
      '<span class="badge ' + (reversed ? "badge-rev" : "badge-up") + '">' + label + "</span></p>" +
      '<p class="small" style="color:var(--muted);margin:0">' +
      escapeHtml(reversed ? card.kw_rev : card.kw_up) +
      ' &middot; <a href="#card-' + slug(card.name) + '">read the full card</a></p></div></div>';
  }

  /* ------------------------------------------------------------- helpers */
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function slug(name) {
    return String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  /* ----------------------------------------------------------- rendering */
  function metaBlock(rows) {
    var html = '<dl class="result-meta">';
    rows.forEach(function (r) {
      if (!r || !r[1]) return;
      html += "<div><dt>" + escapeHtml(r[0]) + "</dt><dd>" + r[1] + "</dd></div>";
    });
    html += "</dl>";
    return html;
  }

  function paragraphs(texts) {
    return texts
      .filter(Boolean)
      .map(function (t) { return "<p>" + escapeHtml(t) + "</p>"; })
      .join("");
  }

  function readingFor(card, reversed) {
    var q = question && question.value.trim();
    var qLine = q ? '<p class="small" style="color:var(--gold-pale)">&ldquo;' + escapeHtml(q) + "&rdquo;</p>" : "";
    var head =
      '<div class="result-head"><p class="result-num">Major Arcana ' + escapeHtml(card.roman) + "</p>" +
      '<span class="badge ' + (reversed ? "badge-rev" : "badge-up") + '">' + (reversed ? "Reversed" : "Upright") + "</span></div>" +
      '<h3 class="result-name">' + escapeHtml(card.name) + "</h3>" +
      '<p class="result-kw">' + escapeHtml(reversed ? card.kw_rev : card.kw_up) + "</p>" + qLine;

    if (mode === "yesno") {
      var answer = reversed ? card.yes_rev : card.yes;
      var lead = (reversed ? card.rev : card.up).split(". ")[0];
      return {
        caption: card.name + " — " + (reversed ? "Reversed" : "Upright"),
        html: head +
          '<p class="big-num">' + escapeHtml(answer) + "</p>" +
          paragraphs([lead + "."]) +
          metaBlock([
            ["Why", escapeHtml(reversed ? card.rev : card.up)],
            ["Journal question", escapeHtml(card.prompt)]
          ])
      };
    }

    if (mode === "love") {
      return {
        caption: card.name + " — " + (reversed ? "Reversed" : "Upright"),
        html: head +
          paragraphs([card.love, reversed ? card.rev : card.up]) +
          metaBlock([
            ["In love", escapeHtml(card.love)],
            ["In work & money", escapeHtml(card.work)]
          ])
      };
    }

    if (mode === "y2027") {
      return {
        caption: card.name + " — " + (reversed ? "Reversed" : "Upright"),
        html: head +
          paragraphs([
            reversed ? card.y2027_rev : card.y2027,
            reversed ? card.y2027 : card.y2027_rev
          ]) +
          metaBlock([
            ["In work & money", escapeHtml(card.work)],
            ["Journal question", escapeHtml(card.prompt)]
          ])
      };
    }

    // daily guidance
    return {
      caption: card.name + " — " + (reversed ? "Reversed" : "Upright"),
      html: head +
        paragraphs([reversed ? card.rev : card.up]) +
        metaBlock([
          ["In love", escapeHtml(card.love)],
          ["In work & money", escapeHtml(card.work)],
          ["2027 outlook", escapeHtml(reversed ? card.y2027_rev : card.y2027)],
          ["Journal question", escapeHtml(card.prompt)]
        ])
    };
  }

  /* ---------------------------------------------------------------- draw */
  function draw() {
    if (busy) return;
    busy = true;
    drawBtn.disabled = true;

    var card = CARDS[randInt(CARDS.length)];
    var reversed = randInt(2) === 1;
    drawn = { card: card, reversed: reversed };

    var show = function () {
      var out = readingFor(card, reversed);
      img.alt = card.name + " tarot card, upright";
      result.innerHTML = out.html;
      caption.textContent = "";
      flip.classList.add("is-flipped");
      window.setTimeout(function () {
        caption.textContent = out.caption;
        busy = false;
        drawBtn.disabled = false;
        drawBtn.textContent = "Draw another card";
      }, 620);
    };

    if (flip.classList.contains("is-flipped")) {
      flip.classList.remove("is-flipped");
      result.innerHTML =
        '<div class="result-empty"><strong>Shuffling the deck&hellip;</strong><span>One moment.</span></div>';
      window.setTimeout(function () {
        img.onload = show;
        img.src = card.img;
        if (img.complete) show();
      }, 420);
    } else {
      caption.textContent = "Shuffling…";
      img.onload = show;
      img.src = card.img;
      if (img.complete && img.naturalWidth) show();
    }
  }

  /* ---------------------------------------------------------------- wire */
  var segButtons = document.querySelectorAll(".seg button[data-mode]");
  for (var i = 0; i < segButtons.length; i++) {
    segButtons[i].addEventListener("click", function () {
      mode = this.getAttribute("data-mode");
      for (var j = 0; j < segButtons.length; j++) {
        segButtons[j].setAttribute("aria-pressed", segButtons[j] === this ? "true" : "false");
      }
      if (drawn) {
        var out = readingFor(drawn.card, drawn.reversed);
        result.innerHTML = out.html;
      }
      if (drawBtn) drawBtn.textContent = drawn ? "Draw another card" : "Draw a card";
    });
  }

  drawBtn.addEventListener("click", draw);

  renderCardOfDay();
})();
