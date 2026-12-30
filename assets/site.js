/* JS on: show the copy-then-Instagram button and the draft line (hidden with JS off). */
(function(){function u(){var a=document.getElementById("dm"),b=document.getElementById("draftnote");if(a)a.hidden=false;if(b)b.hidden=false;}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",u);else u();})();
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      ba.style.setProperty("--pos", pos + "%");ba.style.setProperty("--pn", parseFloat(pos + "%"));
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
        var g1 = document.getElementById("getone"); if (g1) g1.setAttribute("data-kind", t.getAttribute("data-kind") || t.textContent);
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

  /* "Tell us your task": the form sends straight to our inbox (Web3Forms, JSON).
     The draft stays in this browser until it sends; if the send fails, one tap to Instagram. No address shown. */
  var IGP = "https://ig.me/m/rowsmithhq";
  var form = document.getElementById("askform");
  if (form) {
    var $ = function (id) { return document.getElementById(id); };
    var fName = $("fname"), fEmail = $("femail"), fKind = $("fkind"), fMsg = $("fmsg"), note = $("note"), send = $("send");
    var fields = [fName, fEmail, fKind, fMsg], DK = "rowsmith_draft_v1";
    var store = {
      get: function () { try { return JSON.parse(localStorage.getItem(DK) || "null"); } catch (x) { return null; } },
      set: function (v) { try { localStorage.setItem(DK, JSON.stringify(v)); } catch (x) {} },
      clear: function () { try { localStorage.removeItem(DK); } catch (x) {} }
    };
    var saveDraft = function () { var d = {}; fields.forEach(function (f) { d[f.name] = f.value; }); store.set(d); };
    var d0 = store.get();
    if (d0) fields.forEach(function (f) { if (typeof d0[f.name] === "string" && !f.value) f.value = d0[f.name].slice(0, f.maxLength > 0 ? f.maxLength : 3000); });
    fields.forEach(function (f) { f.addEventListener("input", saveDraft); });
    var say = function (parts, cls) {
      note.textContent = ""; note.className = "note" + (cls ? " " + cls : "");
      parts.forEach(function (p) { note.appendChild(typeof p === "string" ? document.createTextNode(p) : p); });
    };
    var text = function () {
      var n = fName.value.trim(), k = fKind.value.trim(), w = fMsg.value.trim();
      return "Hi Rowsmith HQ!" + (n ? " We are " + n + "." : "") + (k ? "\nKind of work: " + k : "") + "\nWhat we need: " + w + "\nCan you make a free sample first?";
    };
    var copy = function (s) {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(s);
      return new Promise(function (ok, no) {
        var ta = document.createElement("textarea"); ta.value = s; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy") ? ok() : no(); } catch (x) { no(x); } document.body.removeChild(ta);
      });
    };
    var igLink = function () {
      var a = document.createElement("a"); a.href = IGP; a.target = "_blank"; a.rel = "noopener";
      a.textContent = "Message us on Instagram (@rowsmithhq)";
      a.addEventListener("click", function () { copy(text()).then(null, function () {}); });
      return a;
    };
    var label = send.querySelector("span");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (send.disabled) return;
      var name = fName.value.trim(), kind = fKind.value.trim(), email = fEmail.value.trim();
      form.elements.subject.value = ("SITE ENQUIRY: " + (kind || "a task") + " from " + name).slice(0, 300);
      var body = {};
      new FormData(form).forEach(function (v, k) { body[k] = typeof v === "string" ? v.trim() : v; });
      saveDraft();
      send.disabled = true; form.setAttribute("aria-busy", "true"); label.textContent = "Sending...";
      say(["Sending your task..."]);
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
      var reset = function () { clearTimeout(timer); send.disabled = false; form.removeAttribute("aria-busy"); label.textContent = "Send my task"; };
      fetch(form.action, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined })
        .then(function (r) {
          return r.json().then(null, function () { return {}; }).then(function (j) { if (!r.ok || !j || j.success !== true) throw new Error("send " + r.status); return j; });
        })
        .then(function () {
          reset(); store.clear(); form.reset();
          say(["Thank you" + (name ? ", " + name : "") + "! Your request" + (kind ? " for “" + kind + "”" : "") + " is in. We reply to " + email + " with your free sample."], "ok");
        }, function () {
          reset();
          say(["It did not send, but your words are kept here. Send them to us on Instagram instead: ", igLink()], "err");
        });
    });
    $("dm").addEventListener("click", function () {
      var s = text(), w = window.open(IGP, "_blank", "noopener");
      copy(s).then(function () { say(["Copied. Paste it in the Instagram chat that just opened."], "ok"); },
        function () { say(["Instagram is opening. Type: " + s.replace(/\n/g, " ")]); });
      if (!w) location.href = IGP;
    });
    /* "Get one like this": fills in the kind of work and brings the form into view */
    document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest(".getone") : null;
      if (!b) return;
      e.preventDefault();
      fKind.value = b.getAttribute("data-kind") || ""; saveDraft();
      form.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      fKind.classList.add("filled"); setTimeout(function () { fKind.classList.remove("filled"); }, 2200);
      say(["Kind of work filled in: " + fKind.value + ". Add your name, email and one line, then send."], "ok");
      if (history.replaceState) history.replaceState(null, "", "#ask");
    });
  }
})();
