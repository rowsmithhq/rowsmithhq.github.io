(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MAIL = "talentrixai@gmail.com";
  var IG = "https://ig.me/m/rowsmithhq";

  /* header border once the page scrolls */
  var top = document.querySelector(".top");
  function onScroll() { if (top) top.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* gentle reveal of sections (transform + opacity only: no layout shift) */
  var rv = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add("in"); }); }

  /* before / after slider: drag, touch, click, keyboard */
  var ba = document.getElementById("ba");
  if (ba) {
    var range = ba.querySelector("input");
    var imgB = ba.querySelector(".before");
    var imgA = ba.querySelector(".after img");
    var pos = 50, raf = 0, hinting = false, dragging = false;
    var set = function (p) {
      pos = Math.max(0, Math.min(100, p));
      ba.style.setProperty("--pos", pos + "%");
      range.value = Math.round(pos);
      range.setAttribute("aria-valuetext", Math.round(pos) + "% before shown");
    };
    var fromEvent = function (e) { var r = ba.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
    var stopHint = function () { hinting = false; if (raf) cancelAnimationFrame(raf); };
    var sx = 0, sy = 0, decided = false;
    ba.addEventListener("pointerdown", function (e) {
      stopHint(); dragging = true; decided = e.pointerType !== "touch"; sx = e.clientX; sy = e.clientY;
      if (decided) { ba.classList.add("drag"); ba.setPointerCapture(e.pointerId); set(fromEvent(e)); }
    });
    ba.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      if (!decided) {
        var dx = Math.abs(e.clientX - sx), dy = Math.abs(e.clientY - sy);
        if (dx < 6 && dy < 6) return;
        if (dy > dx) { dragging = false; return; }
        decided = true; ba.classList.add("drag"); try { ba.setPointerCapture(e.pointerId); } catch (x) {}
      }
      set(fromEvent(e));
    });
    var end = function (e) {
      if (dragging && !decided && e && e.type === "pointerup") set(fromEvent(e));
      dragging = false; ba.classList.remove("drag");
    };
    ba.addEventListener("pointerup", end); ba.addEventListener("pointercancel", end);
    range.addEventListener("input", function () { stopHint(); set(+range.value); });
    range.addEventListener("focus", stopHint);

    /* one soft hint so people see it moves (skipped for reduced motion) */
    if (!reduce && "IntersectionObserver" in window) {
      var hio = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return; hio.disconnect();
        hinting = true; var t0 = performance.now(), D = 2200;
        var step = function (t) {
          if (!hinting) return; var k = Math.min(1, (t - t0) / D);
          set(50 + Math.sin(k * Math.PI * 2) * 22 * (1 - k * 0.15));
          if (k < 1) raf = requestAnimationFrame(step); else { set(50); hinting = false; }
        };
        setTimeout(function () { if (hinting) raf = requestAnimationFrame(step); }, 500);
      }, { threshold: 0.6 });
      hio.observe(ba);
    }

    /* sample tabs: images decode first, then swap (same size: nothing moves) */
    var tabs = document.querySelectorAll(".tab");
    var capT = document.getElementById("capT");
    var setSrc = function (img, key, side) {
      var b = "assets/img/" + key + "-" + side;
      img.srcset = b + "-640.webp 640w, " + b + "-1280.webp 1280w";
      img.src = b + "-640.webp";
    };
    var pick = function (t) {
      tabs.forEach(function (x) { x.setAttribute("aria-selected", x === t ? "true" : "false"); x.tabIndex = x === t ? 0 : -1; });
      var key = t.getAttribute("data-k");
      var nb = new Image(), na = new Image();
      nb.sizes = na.sizes = imgB.sizes;
      setSrc(nb, key, "before"); setSrc(na, key, "after");
      var go = function () {
        setSrc(imgB, key, "before"); setSrc(imgA, key, "after");
        imgB.alt = t.getAttribute("data-b"); imgA.alt = t.getAttribute("data-a");
        capT.innerHTML = "<b>" + t.getAttribute("data-brand") + ".</b> " + t.getAttribute("data-cap");
        ba.setAttribute("aria-label", t.textContent + " before and after");
      };
      Promise.all([nb.decode ? nb.decode() : 0, na.decode ? na.decode() : 0]).then(go, go);
    };
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { stopHint(); pick(t); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
        e.preventDefault(); var n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); pick(n);
      });
    });
    /* load the other samples only when someone reaches for the tabs (saves phone data) */
    var warm = function () { tabs.forEach(function (t) { var k = t.getAttribute("data-k"); ["before", "after"].forEach(function (s) { var i = new Image(); i.sizes = imgB.sizes; setSrc(i, k, s); }); }); };
    var tl = document.querySelector(".tabs"), warmed = false; var w1 = function () { if (!warmed) { warmed = true; warm(); } };
    ["pointerenter", "touchstart", "focusin"].forEach(function (ev) { tl.addEventListener(ev, w1, { passive: true }); });
  }

  /* "Tell us your task": two fields become a ready email or Instagram message. No server. */
  var form = document.getElementById("askform");
  if (form) {
    var bn = document.getElementById("bn"), need = document.getElementById("need"), note = document.getElementById("note");
    var say = function (msg, ok) { note.textContent = msg; note.classList.toggle("ok", !!ok); };
    var text = function () {
      var n = bn.value.trim(), w = need.value.trim();
      return "Hi Rowsmith HQ!" + (n ? " We are " + n + "." : "") + (w ? "\nWhat we need: " + w : "\nWhat we need: ") + "\nCan you make a free sample first?";
    };
    var copy = function (s) {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(s);
      return new Promise(function (ok, no) {
        var ta = document.createElement("textarea"); ta.value = s; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy") ? ok() : no(); } catch (x) { no(x); } document.body.removeChild(ta);
      });
    };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var n = bn.value.trim();
      var subject = "Free sample request" + (n ? ": " + n : "");
      location.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text() + "\n\n");
      say("Your email app should open now with the message ready. Just press send.", true);
    });
    document.getElementById("dm").addEventListener("click", function () {
      var s = text(), w = window.open(IG, "_blank", "noopener");
      copy(s).then(function () { say("Copied. Paste it in the Instagram chat that just opened.", true); },
        function () { say("Instagram is opening. Type: " + s.replace(/\n/g, " "), false); });
      if (!w) location.href = IG;
    });
    document.getElementById("copymail").addEventListener("click", function () {
      copy(MAIL).then(function () { say("Email address copied: " + MAIL, true); }, function () { say("Our email: " + MAIL, false); });
    });
  }
})();
