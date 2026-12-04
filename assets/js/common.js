/* Shared behaviour: mobile navigation, active link, footer year. */
(function () {
  "use strict";

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    // Close the menu after tapping a link on small screens.
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a") && window.innerWidth < 880) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Mark the current page in the navigation.
  var path = window.location.pathname.replace(/index\.html$/, "");
  var links = document.querySelectorAll("#site-nav a");
  var matched = false;
  for (var i = 0; i < links.length; i++) {
    if (matched) break;
    var href = links[i].getAttribute("href");
    if (!href || href.charAt(0) === "#") continue;
    var target = new URL(href, window.location.href).pathname.replace(/index\.html$/, "");
    if (target === path) {
      links[i].setAttribute("aria-current", "page");
      matched = true;
    }
  }

  // Footer year.
  var yearNodes = document.querySelectorAll("[data-year]");
  for (var j = 0; j < yearNodes.length; j++) {
    yearNodes[j].textContent = String(new Date().getFullYear());
  }
})();
