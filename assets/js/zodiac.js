/* 2027 Fire Sheep — birth date reader: Western sign, Chinese year, life path. */
(function () {
  "use strict";

  var form = document.getElementById("zodiac-form");
  if (!form) return;

  var dateInput = document.getElementById("birthdate");
  var errBox = document.getElementById("zodiac-err");
  var out = document.getElementById("zodiac-out");

  /* ------------------------------------------------------------- data */
  var SIGNS = [
    { name: "Aries", from: [3, 21], to: [4, 19], el: "Fire", mode: "Cardinal", planet: "Mars",
      y2027: "Fire meets fire in 2027, so your instinct is to move first. The Sheep year rewards the Aries who finishes what the impulse started: pick one chase, not five, and let a slower pace protect the lead." },
    { name: "Taurus", from: [4, 20], to: [5, 20], el: "Earth", mode: "Fixed", planet: "Venus",
      y2027: "The Fire Sheep year is a good match for steady Taurus. Money and home matters settle well if you review fixed costs early in the year and let one long-term project run uninterrupted." },
    { name: "Gemini", from: [5, 21], to: [6, 20], el: "Air", mode: "Mutable", planet: "Mercury",
      y2027: "2027 brings a lot of conversation and a lot of options. Your task is selection: choose two projects to carry and let the rest be interesting rather than started." },
    { name: "Cancer", from: [6, 21], to: [7, 22], el: "Water", mode: "Cardinal", planet: "Moon",
      y2027: "The Sheep year is a collective, family-shaped year, which suits Cancer. Guard your quiet hours, though: the social pull of 2027 can quietly empty the tank by spring." },
    { name: "Leo", from: [7, 23], to: [8, 22], el: "Fire", mode: "Fixed", planet: "Sun",
      y2027: "Visibility comes easily in a Fire year, and Leo tends to answer that with more output. 2027 is better spent on one thing you are proud to show than on a season of performances." },
    { name: "Virgo", from: [8, 23], to: [9, 22], el: "Earth", mode: "Mutable", planet: "Mercury",
      y2027: "2027 asks Virgo to improve a system rather than a person. Small, documented changes to how you work will compound more than another attempt at being perfect." },
    { name: "Libra", from: [9, 23], to: [10, 22], el: "Air", mode: "Cardinal", planet: "Venus",
      y2027: "Relationships and agreements are the theme for Libra in a Sheep year. Say what you actually want before you negotiate; harmony built on silence breaks by autumn." },
    { name: "Scorpio", from: [10, 23], to: [11, 21], el: "Water", mode: "Fixed", planet: "Pluto",
      y2027: "2027 rewards depth over breadth. One honest conversation in the first quarter will save you three careful ones later in the year." },
    { name: "Sagittarius", from: [11, 22], to: [12, 21], el: "Fire", mode: "Mutable", planet: "Jupiter",
      y2027: "Fire year, travelling sign: 2027 will tempt you into plans that cost more than they return. Choose one journey with a purpose and skip the detours that only look like freedom." },
    { name: "Capricorn", from: [12, 22], to: [1, 19], el: "Earth", mode: "Cardinal", planet: "Saturn",
      y2027: "A slow, solid year for Capricorn. What you build in 2027 has a good chance of still standing in 2032, so choose the foundation over the quick win." },
    { name: "Aquarius", from: [1, 20], to: [2, 18], el: "Air", mode: "Fixed", planet: "Uranus",
      y2027: "The Sheep year is communal, and Aquarius is already the group-minded sign. Pick the one community worth your time and stop maintaining the rest out of politeness." },
    { name: "Pisces", from: [2, 19], to: [3, 20], el: "Water", mode: "Mutable", planet: "Neptune",
      y2027: "2027 is imaginative but foggy for Pisces. Write ideas down and give them dates; the ones with a calendar survive, the rest dissolve." }
  ];

  var ANIMALS = ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"];
  var ANIMAL_LINE = {
    Rat: "Rats do well in a Sheep year by protecting their cash flow and letting others take the spotlight.",
    Ox: "Oxes and Sheep are the classic patience pairing: 2027 rewards your steady, unglamorous work.",
    Tiger: "Tigers may find the Sheep year slow. Use the pace to build the thing you usually abandon halfway.",
    Rabbit: "Rabbits are comfortable in a gentle year; use 2027 to heal the relationships you have been neglecting.",
    Dragon: "Dragons want speed in a year that prefers consensus. Win by persuading, not by arriving first.",
    Snake: "Snakes read the room well, which is exactly the skill 2027 asks for. Trust the quiet observation.",
    Horse: "Horses run hot; the Fire Sheep year will test your pacing. Sprint less, finish more.",
    Goat: "Born in the Goat year, 2027 is your own year in the cycle: visible, emotional, and a good time to begin something personal.",
    Monkey: "Monkeys adapt quickly, and 2027 will need that. Keep one plan that does not change.",
    Rooster: "Roosters notice detail; in 2027 that eye saves a project that others are about to approve carelessly.",
    Dog: "Dogs are loyal to the group, and the Sheep year is a group year. Choose your people carefully and keep your word.",
    Pig: "Pigs do well when they stop overextending. 2027 is a good year to simplify rather than expand."
  };

  var ELEMENTS = {
    Wood: "Your birth element, Wood, is the element that 2027 feeds: Fire burns what Wood grows. Expect a year where effort becomes visible, provided you keep planting rather than admiring the fire.",
    Fire: "Born in a Fire year, you are already tuned to a Fire year. 2027 can be fast and bright for you; the risk is burnout, so build rest into the schedule before the schedule fills.",
    Earth: "Earth steadies Fire, which makes 2027 a stabilising year for you. You will be the person others rely on, so price your help honestly.",
    Metal: "Metal and Fire have an interesting tension: 2027 will test what you have built and ask whether it is really yours. Keep the work you can defend.",
    Water: "Water meets Fire with contrast. 2027 may feel like a year of negotiation — between rest and ambition, caution and speed. Neither extreme is required."
  };

  var LIFE_PATH = {
    1: "Life path 1 is the independent starter: 2027 rewards leading one thing rather than joining five.",
    2: "Life path 2 is the diplomat: the Sheep year's consensus mood suits you, and your patience will be visible.",
    3: "Life path 3 is the communicator: say the thing in 2027, in public, in your own voice.",
    4: "Life path 4 is the builder: 2027 is unusually generous to foundations and long projects.",
    5: "Life path 5 is the wanderer: 2027 offers movement, but choose one direction and stay long enough for it to matter.",
    6: "Life path 6 is the caretaker: guard against over-giving in 2027 and let someone look after you for once.",
    7: "Life path 7 is the analyst: 2027 gives you a good year to study something properly rather than skim ten things.",
    8: "Life path 8 is the manager of resources: 2027 is a strong year for a budget, a price rise, or a negotiation.",
    9: "Life path 9 is the closer: 2027 asks you to finish an old chapter so a wider one can open.",
    11: "Life path 11 is the intuitive (a master number): 2027 will send strong signals. Act on them in small, testable steps.",
    22: "Life path 22 is the large-scale builder: 2027 is a good year to start the structure you have only described.",
    33: "Life path 33 is the teacher: 2027 rewards the work you do for a group rather than only for yourself."
  };

  /* --------------------------------------------------------- utilities */
  function leap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function daysIn(y, m) { return [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }

  function signFor(m, d) {
    for (var i = 0; i < SIGNS.length; i++) {
      var s = SIGNS[i];
      var afterStart = m > s.from[0] || (m === s.from[0] && d >= s.from[1]);
      var beforeEnd = m < s.to[0] || (m === s.to[0] && d <= s.to[1]);
      if (s.name === "Capricorn") {
        if ((m === 12 && d >= 22) || (m === 1 && d <= 19)) return s;
        continue;
      }
      if (afterStart && beforeEnd) return s;
    }
    return SIGNS[9];
  }

  function lifePath(y, m, d) {
    var digits = (String(y) + String(m).padStart(2, "0") + String(d).padStart(2, "0")).split("");
    var sum = digits.reduce(function (a, c) { return a + Number(c); }, 0);
    while (sum > 9 && sum !== 11 && sum !== 22 && sum !== 33) {
      sum = String(sum).split("").reduce(function (a, c) { return a + Number(c); }, 0);
    }
    return sum;
  }

  function chineseYear(y, m, d) {
    // Traditional start of spring (Lichun) falls around 4 February.
    var effYear = m < 2 || (m === 2 && d < 4) ? y - 1 : y;
    var idx = (effYear - 1984) % 12;
    if (idx < 0) idx += 12;
    var stem = (effYear - 1984) % 10;
    if (stem < 0) stem += 10;
    var stems = [
      ["Wood", "Yang"], ["Wood", "Yin"], ["Fire", "Yang"], ["Fire", "Yin"], ["Earth", "Yang"],
      ["Earth", "Yin"], ["Metal", "Yang"], ["Metal", "Yin"], ["Water", "Yang"], ["Water", "Yin"]
    ];
    return { animal: ANIMALS[idx], element: stems[stem][0], polarity: stems[stem][1], year: effYear };
  }

  function fmt(n) { return n.toLocaleString("en-US"); }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* -------------------------------------------------------------- form */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var raw = dateInput.value;
    errBox.classList.remove("is-visible");
    out.classList.remove("is-visible");

    if (!raw) {
      showError("Please choose a birth date first.");
      return;
    }
    var parts = raw.split("-").map(Number);
    var y = parts[0], m = parts[1], d = parts[2];

    if (!y || y < 1900 || y > 2100 || !m || m < 1 || m > 12 || !d || d < 1 || d > daysIn(y, m)) {
      showError("That date does not look right. Use a date between 1900 and 2100.");
      return;
    }

    if (y > 2027) {
      showError("Please use a birth date in the past — this reader looks forward to 2027.");
      return;
    }

    var sign = signFor(m, d);
    var cn = chineseYear(y, m, d);
    var lp = lifePath(y, m, d);
    var age2027 = 2027 - y;

    var monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    out.innerHTML =
      '<p class="small muted" style="margin-bottom:14px">Reading for a birth date of <strong>' +
      d + " " + monthNames[m - 1] + " " + y + "</strong>" +
      " &middot; element year " + cn.element + " " + cn.animal + " (" + cn.year + ")</p>" +

      '<div class="kv cols">' +
      kv("Western zodiac", sign.name + " &middot; " + sign.el) +
      kv("Chinese year", cn.element + " " + cn.animal) +
      kv("Life path", String(lp)) +
      kv("In 2027 you turn", age2027 + " years old") +
      "</div>" +

      '<hr>' +

      '<h3 style="margin-top:0">' + esc(sign.name) + ": " + esc(sign.mode) + " " + esc(sign.el) + ", ruled by " + esc(sign.planet) + "</h3>" +
      '<p class="small muted">' + esc(sign.name) + " covers roughly " + sign.from[1] + " " + monthNames[sign.from[0] - 1] +
      " to " + sign.to[1] + " " + monthNames[sign.to[0] - 1] + ". In a Fire Sheep year, " +
      esc(sign.el.toLowerCase()) + " energy meets " + (sign.el === "Fire" ? "its own element" : "Fire") + ".</p>" +
      "<p>" + esc(sign.y2027) + "</p>" +

      "<h3>" + esc(cn.polarity) + " " + esc(cn.element) + " " + esc(cn.animal) + " year</h3>" +
      "<p>" + esc(ELEMENTS[cn.element]) + "</p>" +
      "<p>" + esc(ANIMAL_LINE[cn.animal]) + "</p>" +

      "<h3>Life path " + lp + "</h3>" +
      "<p>" + esc(LIFE_PATH[lp] || "") + "</p>" +

      "<h3>2027 at a glance</h3>" +
      "<p>2027 is <strong>Ding Wei</strong>, the year of the Yin Fire Sheep: the fire of visibility riding on the patience of the goat. " +
      "For a " + esc(sign.name) + " born in a " + esc(cn.element) + " " + esc(cn.animal) + " year with life path " + lp +
      ", the practical translation is simple. Choose one visible project in the first quarter, give it a weekly rhythm rather than a heroic sprint, " +
      "and protect the relationships that make the work possible. The Sheep year rewards people who can be both ambitious and easy to work with.</p>" +

      '<div class="notice" style="margin-top:18px"><p><strong>How this is calculated:</strong> the Western sign comes from the standard tropical date ranges. ' +
      "The Chinese year uses the traditional start of spring around 4 February, not 1 January, so births in the first days of January and early February belong to the previous animal year. " +
      "The life path number is the digit sum of the full birth date, reduced to a single digit unless it lands on 11, 22 or 33.</p></div>";

    out.classList.add("is-visible");
    out.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  function kv(label, value) {
    return "<div><dt>" + esc(label) + "</dt><dd>" + value + "</dd></div>";
  }

  function showError(msg) {
    errBox.textContent = msg;
    errBox.classList.add("is-visible");
  }
})();
