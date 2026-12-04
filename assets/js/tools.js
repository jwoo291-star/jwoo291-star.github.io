/* Daily utility calculators: compound growth, exact age & date span, tip split. */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  function num(el, fallback) {
    var v = parseFloat(String(el.value).replace(/,/g, ""));
    return isFinite(v) ? v : (fallback || 0);
  }
  function shows(el) { el.classList.add("is-visible"); }
  function hides(el) { el.classList.remove("is-visible"); }

  /* ----------------------------------------------------- money helpers */
  var CURRENCIES = {
    USD: { sym: "$", code: "USD", locale: "en-US" },
    EUR: { sym: "€", code: "EUR", locale: "en-IE" },
    GBP: { sym: "£", code: "GBP", locale: "en-GB" },
    JPY: { sym: "¥", code: "JPY", locale: "ja-JP" },
    KRW: { sym: "₩", code: "KRW", locale: "ko-KR" },
    INR: { sym: "₹", code: "INR", locale: "en-IN" },
    AUD: { sym: "$", code: "AUD", locale: "en-AU" },
    CAD: { sym: "$", code: "CAD", locale: "en-CA" }
  };

  function currentCurrency() {
    var sel = $("currency");
    var key = sel && CURRENCIES[sel.value] ? sel.value : "USD";
    return CURRENCIES[key];
  }

  function money(value) {
    var c = currentCurrency();
    try {
      return new Intl.NumberFormat(c.locale, {
        style: "currency",
        currency: c.code,
        maximumFractionDigits: c.code === "JPY" || c.code === "KRW" ? 0 : 2,
        minimumFractionDigits: c.code === "JPY" || c.code === "KRW" ? 0 : 2
      }).format(value);
    } catch (e) {
      return c.sym + value.toFixed(2);
    }
  }

  function plain(value) {
    return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }

  /* ================================================== 1. COMPOUND GROWTH */
  (function compound() {
    var form = $("compound-form");
    if (!form) return;

    var out = $("compound-out");
    var err = $("compound-err");

    function compute() {
      hides(err);

      var principal = Math.max(0, num($("c-principal")));
      var monthly = Math.max(0, num($("c-monthly")));
      var rate = Math.max(-99, Math.min(100, num($("c-rate"))));
      var years = Math.max(0, Math.min(70, num($("c-years"), 10)));

      if (!isFinite(principal) || !isFinite(monthly) || years === 0) {
        err.textContent = "Please enter an amount and at least one year.";
        shows(err);
        hides(out);
        return;
      }

      var r = rate / 100 / 12;
      var n = Math.round(years * 12);
      var balance = principal;
      var contributed = principal;
      var rows = [];
      var yearStart = principal;

      // Month-by-month, so the table and the total always agree.
      var mContrib = 0;
      var mInterest = 0;
      for (var i = 1; i <= n; i++) {
        var interest = balance * r;
        balance += interest + monthly;
        contributed += monthly;
        mContrib += monthly;
        mInterest += interest;
        if (i % 12 === 0 || i === n) {
          rows.push({
            year: Math.ceil(i / 12),
            contributed: contributed,
            interest: balance - contributed,
            balance: balance
          });
        }
      }

      var totalInterest = balance - contributed;

      // Bars
      var totalParts = contributed + Math.max(0, totalInterest);
      var pctContrib = totalParts > 0 ? (contributed / totalParts) * 100 : 100;
      var pctInterest = 100 - pctContrib;

      var tableRows = rows
        .map(function (row) {
          return (
            "<tr><td>Year " + row.year + "</td><td>" + money(row.contributed) +
            "</td><td>" + money(row.interest) + "</td><td>" + money(row.balance) + "</td></tr>"
          );
        })
        .join("");

      out.innerHTML =
        "<p class=\"small muted\" style=\"margin-bottom:2px\">Estimated balance after " + Math.round(years) + " years</p>" +
        '<p class="big-num">' + money(balance) + "</p>" +
        '<p class="small muted" style="margin-bottom:0">At ' + rate + "% a year, compounded monthly" +
        (monthly > 0 ? ", plus " + money(monthly) + " added each month" : "") + ".</p>" +

        '<div class="bar" role="img" aria-label="Split between money you put in and interest earned">' +
        '<span class="b-contrib" style="width:' + pctContrib.toFixed(2) + '%"></span>' +
        '<span class="b-interest" style="width:' + pctInterest.toFixed(2) + '%"></span></div>' +
        '<div class="legend"><span><i class="b-contrib"></i>Your contributions: <strong>' + money(contributed) + "</strong></span>" +
        '<span><i class="b-interest"></i>Interest earned: <strong>' + money(totalInterest) + "</strong></span></div>" +

        '<div class="kv cols" style="margin-top:18px">' +
        '<div><dt>Total you put in</dt><dd>' + money(contributed) + "</dd></div>" +
        '<div><dt>Total interest</dt><dd>' + money(totalInterest) + "</dd></div>" +
        '<div><dt>Final balance</dt><dd>' + money(balance) + "</dd></div>" +
        "</div>" +

        '<details style="margin-top:18px"><summary style="cursor:pointer;color:var(--gold);font-size:.88rem;font-weight:600">Year-by-year breakdown</summary>' +
        '<div class="table-scroll"><table class="rows"><thead><tr><th>Period</th><th>Contributed</th><th>Interest</th><th>Balance</th></tr></thead>' +
        "<tbody>" + tableRows + "</tbody></table></div></details>";

      shows(out);
      out.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      compute();
    });

    if ($("currency")) $("currency").addEventListener("change", function () { if (out.classList.contains("is-visible")) compute(); });
  })();

  /* =========================================== 2. EXACT AGE & DATE SPAN */
  (function ageAndDates() {
    var form = $("age-form");
    if (!form) return;
    var out = $("age-out");
    var err = $("age-err");
    var spanOut = $("span-out");

    var monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    var dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    function parseDate(value) {
      if (!value) return null;
      var p = value.split("-").map(Number);
      if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return null;
      var d = new Date(p[0], p[1] - 1, p[2]);
      if (d.getFullYear() !== p[0] || d.getMonth() !== p[1] - 1 || d.getDate() !== p[2]) return null;
      d.setHours(0, 0, 0, 0);
      return d;
    }

    function daysBetween(a, b) {
      return Math.round((b - a) / 86400000);
    }

    function ymdDiff(from, to) {
      var y = to.getFullYear() - from.getFullYear();
      var m = to.getMonth() - from.getMonth();
      var d = to.getDate() - from.getDate();
      if (d < 0) {
        m -= 1;
        var prevMonth = new Date(to.getFullYear(), to.getMonth(), 0);
        d += prevMonth.getDate();
      }
      if (m < 0) {
        y -= 1;
        m += 12;
      }
      return { y: y, m: m, d: d };
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      hides(err);
      var birth = parseDate($("a-birth").value);
      if (!birth) {
        err.textContent = "Please enter a valid birth date.";
        shows(err);
        hides(out);
        return;
      }
      var today = new Date();
      today.setHours(0, 0, 0, 0);

      if (birth > today) {
        err.textContent = "The birth date needs to be in the past.";
        shows(err);
        hides(out);
        return;
      }

      var diff = ymdDiff(birth, today);
      var totalDays = daysBetween(birth, today);

      var next = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
      if (next < today) next = new Date(today.getFullYear() + 1, birth.getMonth(), birth.getDate());
      var daysToBirthday = daysBetween(today, next);
      var turns = next.getFullYear() - birth.getFullYear();

      var nextLabel = daysToBirthday === 0
        ? "Today! Happy birthday."
        : daysToBirthday + (daysToBirthday === 1 ? " day" : " days") +
          " — " + next.getDate() + " " + monthNames[next.getMonth()] + " " + next.getFullYear() +
          " (turning " + turns + ")";

      var spanText = "";
      var start = parseDate($("d-start").value);
      var end = parseDate($("d-end").value);
      if (start && end) {
        var span = daysBetween(start, end);
        var inclusive = span + 1;
        var w = Math.floor(Math.abs(span) / 7);
        var rd = Math.abs(span) % 7;
        spanText =
          '<div class="kv cols" style="margin-top:18px">' +
          '<div><dt>Days between</dt><dd>' + plain(Math.abs(span)) + (span < 0 ? " (end is earlier)" : "") + "</dd></div>" +
          '<div><dt>Including both dates</dt><dd>' + plain(Math.abs(inclusive)) + " days</dd></div>" +
          '<div><dt>That is roughly</dt><dd>' + w + " weeks" + (rd ? " and " + rd + " days" : "") + "</dd></div>" +
          "</div>";
        if (spanOut) {
          spanOut.innerHTML = spanText;
          shows(spanOut);
        }
      }
      out.innerHTML =
        '<p class="small muted" style="margin-bottom:2px">Exact age today (' + today.getDate() + " " + monthNames[today.getMonth()] + " " + today.getFullYear() + ")</p>" +
        '<p class="big-num">' + diff.y + " years, " + diff.m + " months, " + diff.d + " days</p>" +
        '<div class="kv cols">' +
        '<div><dt>Day you were born</dt><dd>' + dayNames[birth.getDay()] + " &middot; " + plain(totalDays) + " days ago</dd></div>" +
        '<div><dt>Next birthday</dt><dd>' + nextLabel + "</dd></div>" +
        '<div><dt>Total days lived</dt><dd>' + plain(totalDays) + "</dd></div>" +
        "</div>";

      shows(out);
    });

    // Standalone date-span calculator.
    function updateSpan() {
      if (!spanOut) return;
      var start = parseDate($("d-start").value);
      var end = parseDate($("d-end").value);
      if (!start || !end) {
        hides(spanOut);
        return;
      }
      var span = daysBetween(start, end);
      var w = Math.floor(Math.abs(span) / 7);
      var rd = Math.abs(span) % 7;
      spanOut.innerHTML =
        '<p class="small muted" style="margin-bottom:2px">Days between the two dates</p>' +
        '<p class="big-num">' + plain(Math.abs(span)) + "</p>" +
        '<div class="kv cols">' +
        '<div><dt>Including both dates</dt><dd>' + plain(Math.abs(span) + 1) + " days</dd></div>" +
        '<div><dt>In weeks</dt><dd>' + w + " weeks" + (rd ? " and " + rd + " days" : "") + "</dd></div>" +
        '<div><dt>Direction</dt><dd>' + (span < 0 ? "End is earlier than start" : "End is later than start") + "</dd></div>" +
        "</div>";
      shows(spanOut);
    }

    ["d-start", "d-end"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("change", updateSpan);
    });
  })();

  /* ==================================================== 3. TIP & SPLIT */
  (function tip() {
    var form = $("tip-form");
    if (!form) return;
    var out = $("tip-out");
    var err = $("tip-err");

    function compute() {
      hides(err);
      var bill = num($("t-bill"));
      var pct = num($("t-pct"), 15);
      var people = Math.max(1, Math.floor(num($("t-people"), 1)));
      var roundUp = $("t-round").checked;
      var tax = num($("t-tax"));

      if (!(bill > 0)) {
        err.textContent = "Enter the bill amount to start.";
        shows(err);
        hides(out);
        return;
      }
      if (pct < 0 || pct > 100) {
        err.textContent = "Tip percentage should be between 0 and 100.";
        shows(err);
        hides(out);
        return;
      }

      var base = bill + Math.max(0, tax);
      var tipAmount = base * (pct / 100);
      var total = base + tipAmount;
      var per = total / people;
      var perRounded = Math.ceil(per);
      var totalRounded = perRounded * people;

      out.innerHTML =
        '<p class="small muted" style="margin-bottom:2px">Each person pays</p>' +
        '<p class="big-num">' + money(roundUp ? perRounded : per) + "</p>" +
        '<p class="small muted" style="margin-bottom:0">' +
        (roundUp ? "Rounded up to the nearest whole unit &middot; total collected " + money(totalRounded) : "Exact split across " + people + (people === 1 ? " person" : " people")) +
        "</p>" +
        '<div class="kv cols">' +
        '<div><dt>Bill' + (tax > 0 ? " + tax" : "") + "</dt><dd>" + money(base) + "</dd></div>" +
        '<div><dt>Tip (' + pct + "%)</dt><dd>" + money(tipAmount) + "</dd></div>" +
        '<div><dt>Total</dt><dd>' + money(roundUp ? totalRounded : total) + "</dd></div>" +
        "</div>";

      shows(out);
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      compute();
    });

    var quick = document.querySelectorAll("[data-tip]");
    for (var i = 0; i < quick.length; i++) {
      quick[i].addEventListener("click", function () {
        $("t-pct").value = this.getAttribute("data-tip");
        compute();
      });
    }
  })();
})();
