// Renders a module's summary.md in place and wires its page citations to the
// source PDF. All paths are relative to the module page, so the site works at
// any base path (e.g. a GitHub Pages project site under /<repo>/).
(function () {
  "use strict";

  var article = document.getElementById("summary");
  var summaryUrl = article.getAttribute("data-src");
  var pdfName = article.getAttribute("data-pdf");
  var LAST_KEY = "lastCitation:" + location.pathname;

  function slugify(text) {
    return text.toLowerCase().trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "section";
  }

  function addHeadingIds() {
    var used = {};
    article.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach(function (h) {
      var base = slugify(h.textContent);
      var id = base, n = 1;
      while (used[id] || document.getElementById(id)) id = base + "-" + (++n);
      used[id] = true;
      h.id = id;
    });
  }

  function buildSectionsMenu() {
    var list = document.getElementById("sections-list");
    var menu = document.getElementById("sections");
    var toggle = document.getElementById("contents-toggle");
    toggle.onclick = function () { toggle.setAttribute("aria-expanded", toggle.getAttribute("aria-expanded") !== "true"); };
    article.querySelectorAll("h2").forEach(function (h) {
      if (h.textContent.trim() === "Contents") return;
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = "#" + h.id;
      a.textContent = h.textContent;
      a.addEventListener("click", function () { toggle.setAttribute("aria-expanded", "false"); });
      li.appendChild(a);
      list.appendChild(li);
    });
    var contents = article.querySelector("h2#contents + ol");
    if (contents) Array.from(contents.children).forEach(function (item, index) {
      var chapter = list.children[index];
      var label = item.firstChild;
      if (!chapter || !label || label.nodeType !== Node.TEXT_NODE) return;
      var parts = label.textContent.match(/^(.*?)(\s*\(pp?\.\s*)$/);
      if (!parts) return;
      var link = chapter.firstChild.cloneNode(false);
      link.textContent = parts[1];
      label.replaceWith(link, document.createTextNode(parts[2]));
    });
    if (list.children.length) menu.hidden = false;
  }

  function wireCitations() {
    var pageRe = /#page=(\d+)$/;
    var links = article.querySelectorAll("a[href]");
    var idx = 0;
    links.forEach(function (a) {
      var href = a.getAttribute("href");
      if (href.split("#")[0] !== pdfName) return;
      a.target = "_blank";
      a.rel = "noopener";
      var m = href.match(pageRe);
      if (!m) return;
      a.classList.add("cite");
      a.dataset.cite = String(idx++);
      a.title = "Open PDF page " + m[1] + " in a new tab";
      a.addEventListener("click", function () {
        markLast(a);
        try { sessionStorage.setItem(LAST_KEY, a.dataset.cite); } catch (e) {}
      });
    });
    // Restore the "last opened" marker if the student reloads or comes back.
    try {
      var last = sessionStorage.getItem(LAST_KEY);
      if (last !== null) {
        var el = article.querySelector('a.cite[data-cite="' + last + '"]');
        if (el) markLast(el);
      }
    } catch (e) {}
  }

  function markLast(a) {
    var prev = article.querySelector("a.cite.last-opened");
    if (prev) prev.classList.remove("last-opened");
    a.classList.add("last-opened");
  }

  function scrollToHash() {
    if (!location.hash) return;
    var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView();
  }

  fetch(summaryUrl)
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.text();
    })
    .then(function (md) {
      article.innerHTML = marked.parse(md, { gfm: true });
      addHeadingIds();
      buildSectionsMenu();
      wireCitations();
      var h1 = article.querySelector("h1");
      if (h1) document.title = h1.textContent + " · NISM Study Materials";
      scrollToHash();
    })
    .catch(function (err) {
      article.innerHTML =
        '<p class="error">Could not load the summary (' + String(err.message || err) + '). ' +
        'Read the <a href="' + summaryUrl + '">Markdown summary</a> directly or ' +
        '<a href="' + pdfName + '" target="_blank" rel="noopener">open the source PDF</a>.</p>';
    });
})();
