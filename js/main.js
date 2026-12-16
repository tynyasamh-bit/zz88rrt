(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Year
  var y = document.querySelector(".js-year");
  if (y) y.textContent = new Date().getFullYear();

  // Hero figure: the arm-rise of the salute clip, as a 7x4 sprite of 28 frames shot on white
  // (assets/brand/salute-frames.jpg). Each frame is keyed once on load: the white that touches the
  // frame's edges is flood-filled away (so the white thobe inside the figure survives) and the edge
  // pixels get a soft alpha. Then frames are just drawn, so it runs on phones with no video rules.
  // On load the arm rises and holds the salute; while the visitor scrolls, the hand drops and comes
  // back up in a loop, and settles on the salute when scrolling stops.
  var hero = document.querySelector(".hero");
  var canvas = document.querySelector(".hero__canvas");
  var figure = document.querySelector(".hero__figure");
  function useStill() { if (hero) hero.classList.add("is-still"); }

  var FW = 296, FH = 298, COLS = 7, COUNT = 28, LAST = COUNT - 1;
  var DOWN = 6;            // lowest frame of the scroll loop (arm nearly down)
  var RISE_FPS = 24, LOOP_FPS = 40;

  function keyWhite(ctx, w, h) {
    var img = ctx.getImageData(0, 0, w, h), d = img.data, n = w * h;
    var bg = new Uint8Array(n), stack = new Int32Array(n), sp = 0;
    function white(p) { var k = p * 4; return d[k] > 231 && d[k + 1] > 231 && d[k + 2] > 231; }
    function seed(p) { if (!bg[p] && white(p)) { bg[p] = 1; stack[sp++] = p; } }
    for (var x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
    for (var y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
    function flood() {
      while (sp) {
        var p = stack[--sp], px = p % w;
        if (px > 0) seed(p - 1);
        if (px < w - 1) seed(p + 1);
        if (p >= w) seed(p - w);
        if (p < n - w) seed(p + w);
      }
    }
    flood();
    // Background closed in by the raised arm never touches an edge: seed solid white patches too
    function pure(p) { var k = p * 4; return Math.min(d[k], d[k + 1], d[k + 2]) > 246; }
    for (var py = 4; py < h - 4; py += 2) for (var qx = 4; qx < w - 4; qx += 2) {
      var c = py * w + qx;
      if (!bg[c] && pure(c) && pure(c - 4) && pure(c + 4) && pure(c - 4 * w) && pure(c + 4 * w)) { seed(c); flood(); }
    }
    for (var i = 0; i < n; i++) {
      var k = i * 4;
      if (bg[i]) { d[k + 3] = 0; continue; }
      var ix = i % w;
      var edge = (ix > 0 && bg[i - 1]) || (ix < w - 1 && bg[i + 1]) || (i >= w && bg[i - w]) || (i < n - w && bg[i + w]);
      if (edge) { var m = Math.min(d[k], d[k + 1], d[k + 2]); d[k + 3] = Math.min(255, (255 - m) * 4); }
    }
    ctx.putImageData(img, 0, 0);
  }

  if (canvas && hero && !reduce) {
    var ctx = canvas.getContext("2d");
    var sheet = document.createElement("canvas");
    var frame = 0, target = 0, dir = 1, looping = false, lastStep = 0, raf = 0, onScreen = true, scrollTimer = 0;

    function draw() {
      ctx.clearRect(0, 0, FW, FH);
      ctx.drawImage(sheet, (frame % COLS) * FW, Math.floor(frame / COLS) * FH, FW, FH, 0, 0, FW, FH);
    }
    function tick(now) {
      raf = 0;
      if (!onScreen) return;
      var fps = looping ? LOOP_FPS : RISE_FPS;
      if (now - lastStep >= 1000 / fps) {
        lastStep = now;
        if (looping) {
          frame += dir;
          if (frame <= DOWN) { frame = DOWN; dir = 1; }
          else if (frame >= LAST) { frame = LAST; dir = -1; }
        } else if (frame !== target) {
          frame += frame < target ? 1 : -1;
        }
        draw();
      }
      if (looping || frame !== target) raf = requestAnimationFrame(tick);
    }
    function run() { if (!raf && onScreen) raf = requestAnimationFrame(tick); }

    function onScroll() {
      if (!looping) { looping = true; dir = frame >= LAST ? -1 : 1; }
      run();
      clearTimeout(scrollTimer);
      // Scrolling stopped: finish the arm back up to the salute and hold it
      scrollTimer = setTimeout(function () { looping = false; target = LAST; run(); }, 220);
    }

    var img = new Image();
    img.decoding = "async";
    img.onload = function () {
      sheet.width = img.naturalWidth; sheet.height = img.naturalHeight;
      var sctx = sheet.getContext("2d", { willReadFrequently: true });
      sctx.drawImage(img, 0, 0);
      try {
        for (var f = 0; f < COUNT; f++) {
          var fx = (f % COLS) * FW, fy = Math.floor(f / COLS) * FH;
          var part = document.createElement("canvas");
          part.width = FW; part.height = FH;
          var pctx = part.getContext("2d", { willReadFrequently: true });
          pctx.drawImage(img, fx, fy, FW, FH, 0, 0, FW, FH);
          keyWhite(pctx, FW, FH);
          sctx.clearRect(fx, fy, FW, FH);
          sctx.drawImage(part, fx, fy);
        }
      } catch (err) { useStill(); return; } // file:// taints the canvas; show the pre-keyed still
      frame = 0; target = LAST; draw(); run(); // the first salute: arm rises and holds
      window.addEventListener("scroll", onScroll, { passive: true });
      if (figure) figure.addEventListener("click", function () { frame = 0; target = LAST; looping = false; run(); });
    };
    img.onerror = useStill;
    img.src = "assets/brand/salute-frames.jpg";

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        onScreen = es[0].isIntersecting;
        if (onScreen) run();
      }).observe(hero);
    }
  } else if (reduce) useStill();

  if (hero) {

    // Depth: with a mouse, the wordmark and the figure drift apart as the cursor crosses the hero
    if (!reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      hero.addEventListener("pointermove", function (e) {
        hero.style.setProperty("--px", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        hero.style.setProperty("--py", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      }, { passive: true });
      hero.addEventListener("pointerleave", function () { hero.style.setProperty("--px", 0); hero.style.setProperty("--py", 0); });
    }
  }

  // Reactions: three phone mockups, the front one plays (muted, looping) while the section is on
  // screen. Arrows, dots, swipe or a tap on a side phone bring it forward; a tap on the front one or
  // the toggle pauses. In RTL the "next" phone sits on the left.
  var phones = document.querySelector(".phones");
  if (phones) {
    var items = phones.querySelectorAll(".phone"), vids = phones.querySelectorAll(".phone__video");
    var dots = phones.querySelectorAll(".phones__dots button"), toggle = phones.querySelector(".phones__toggle");
    var n = items.length, active = 0, paused = reduce, inView = false, swiped = false, x0 = null;
    function playFront() {
      vids.forEach(function (v, i) {
        if (i === active && inView && !paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
      toggle.setAttribute("aria-pressed", paused ? "true" : "false");
      toggle.setAttribute("aria-label", paused ? "تشغيل الفيديو" : "إيقاف الفيديو مؤقتًا");
    }
    function render() {
      items.forEach(function (el, i) {
        var d = (i - active + n) % n;
        el.setAttribute("data-pos", d === 0 ? "0" : d === 1 ? "1" : "-1");
        el.setAttribute("aria-hidden", d === 0 ? "false" : "true");
      });
      dots.forEach(function (b, i) { b.setAttribute("aria-selected", i === active ? "true" : "false"); });
      playFront();
    }
    function go(i) { active = (i + n) % n; render(); }
    phones.querySelectorAll(".phones__btn").forEach(function (b) {
      b.addEventListener("click", function () { go(active + Number(b.getAttribute("data-step"))); });
    });
    dots.forEach(function (b, i) { b.addEventListener("click", function () { go(i); }); });
    toggle.addEventListener("click", function () { paused = !paused; playFront(); });
    items.forEach(function (el, i) {
      el.addEventListener("click", function () {
        if (swiped) { swiped = false; return; }
        if (i === active) { paused = !paused; playFront(); } else go(i);
      });
    });
    var track = phones.querySelector(".phones__track");
    track.addEventListener("pointerdown", function (e) { x0 = e.clientX; swiped = false; });
    track.addEventListener("pointerup", function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { swiped = true; go(active + (dx > 0 ? 1 : -1)); } // drag right pulls the left (next) phone in
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { inView = es[0].isIntersecting; playFront(); }, { threshold: 0.35 }).observe(phones);
    } else inView = true;
    document.addEventListener("visibilitychange", function () { if (document.hidden) vids.forEach(function (v) { v.pause(); }); else playFront(); });
    render();
  }

  // Last question: the radios drive the lever; tapping the lever itself throws it to the other side
  // (from upright it goes to "yes").
  var leverQ = document.querySelector(".lever-q");
  if (leverQ) {
    var radios = leverQ.querySelectorAll('input[name="lever"]');
    var answers = leverQ.querySelectorAll(".lever-q__answer");
    function setLever(val) {
      leverQ.setAttribute("data-state", val);
      radios.forEach(function (r) { r.checked = r.value === val; });
      answers.forEach(function (a) { a.hidden = a.getAttribute("data-for") !== val; });
    }
    radios.forEach(function (r) { r.addEventListener("change", function () { if (r.checked) setLever(r.value); }); });
    leverQ.querySelector(".lever__switch").addEventListener("click", function () {
      setLever(leverQ.getAttribute("data-state") === "yes" ? "no" : "yes");
    });
  }

  // "#top" points at the sticky top bar, which is always in view, so the browser never scrolls.
  // Scroll the page itself back to the very top instead.
  document.querySelectorAll('a[href="#top"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
    });
  });

  // Top bar border once scrolled
  var bar = document.querySelector(".topbar");
  function onScroll() { if (bar) bar.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // 1B+ counter: 0M -> 999M -> 1B+
  function runCounter(el) {
    var finalText = el.getAttribute("data-final") || "1B+";
    if (reduce) { el.textContent = finalText; return; }
    var dur = 1600, start = null;
    function step(ts) {
      if (start === null) start = ts;
      var t = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      if (t < 1) {
        el.textContent = Math.round(eased * 999) + "M";
        requestAnimationFrame(step);
      } else {
        el.textContent = finalText;
      }
    }
    requestAnimationFrame(step);
  }

  var counters = document.querySelectorAll(".js-count");
  var reveals = document.querySelectorAll(".reveal");

  if (!("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  reveals.forEach(function (el) { io.observe(el); });

  var co = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      runCounter(e.target);
      co.unobserve(e.target);
    });
  }, { threshold: 0.5 });
  counters.forEach(function (el) { co.observe(el); });
})();
