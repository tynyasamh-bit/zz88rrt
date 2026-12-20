(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Year
  var y = document.querySelector(".js-year");
  if (y) y.textContent = new Date().getFullYear();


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

  // ---------------------------------------------------------------------------------------------
  // Chapters: a dotted globe (canvas) sits behind the page and glides to a new spot whenever a
  // different chapter reaches the middle of the screen; a thin bar shows reading progress and the
  // side dots mark the chapter you're in. Vanilla take on the "ScrollGlobe" landing component.
  var chapters = Array.prototype.slice.call(document.querySelectorAll(".ch"));
  var globe = document.querySelector(".globe");
  var progressBar = document.querySelector(".progress__bar");
  var dotLinks = document.querySelectorAll(".dots__item");
  var logo = document.querySelector(".logo-anim");
  var mqWide = window.matchMedia("(min-width: 900px)");
  // x, y in % of the viewport; s scale; o opacity. Chapter 0 sits behind the logo instead.
  var SPOTS = {
    wide: [null, { x: 50, y: 16, s: .62, o: .55 }, { x: 19, y: 54, s: 1.25, o: .95 }, { x: 50, y: 52, s: 1.9, o: .26 }],
    narrow: [null, { x: 50, y: 12, s: .55, o: .4 }, { x: 88, y: 22, s: .9, o: .35 }, { x: 50, y: 52, s: 1.4, o: .2 }]
  };
  var active = -1;

  function place(i) {
    if (!globe) return;
    var spot = (mqWide.matches ? SPOTS.wide : SPOTS.narrow)[i], x, y, s, o;
    if (!spot) {
      // where the logo sits on the page at the very top
      var r = logo.getBoundingClientRect();
      x = r.left + r.width / 2 + "px";
      y = (r.top + window.scrollY + r.height / 2) + "px";
      s = mqWide.matches ? 1.12 : .92; o = .95;
    } else { x = spot.x + "vw"; y = spot.y + "vh"; s = spot.s; o = spot.o; }
    globe.style.setProperty("--gx", x); globe.style.setProperty("--gy", y);
    globe.style.setProperty("--gs", s); globe.style.setProperty("--go", o);
  }
  function track() {
    var max = doc.scrollHeight - window.innerHeight;
    if (progressBar) progressBar.style.transform = "scaleX(" + (max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0) + ")";
    var mid = window.innerHeight / 2, best = 0, bestD = Infinity;
    chapters.forEach(function (c, i) {
      var r = c.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best !== active) {
      active = best;
      place(active);
      dotLinks.forEach(function (d, i) { d.classList.toggle("is-on", i === active); if (i === active) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); });
    }
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; track(); });
  }, { passive: true });
  window.addEventListener("resize", function () { sizeCanvas(); place(Math.max(active, 0)); track(); });
  dotLinks.forEach(function (d) {
    d.addEventListener("click", function (e) {
      var t = document.querySelector(d.getAttribute("href")); if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    });
  });

  // The globe itself: ~1500 dots on a sphere, lit from the front, with Riyadh pulsing in coral and
  // arcs flying out to a few cities.
  var cvs = document.querySelector(".globe__canvas"), ctx = cvs && cvs.getContext("2d");
  var size = 0, dpr = 1;
  function sizeCanvas() {
    if (!cvs) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = cvs.clientWidth;
    cvs.width = Math.round(size * dpr); cvs.height = Math.round(size * dpr);
  }
  var D2R = Math.PI / 180;
  function vec(lat, lon) { lat *= D2R; lon *= D2R; return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]; }
  var PTS = [], N = 1500, GA = Math.PI * (3 - Math.sqrt(5));
  for (var k = 0; k < N; k++) {
    var yy = 1 - (k / (N - 1)) * 2, rr = Math.sqrt(1 - yy * yy), th = GA * k;
    PTS.push([Math.cos(th) * rr, yy, Math.sin(th) * rr]);
  }
  var HOME = vec(24.71, 46.68);
  var CITIES = [[25.2, 55.27], [30.04, 31.24], [51.51, -0.13], [40.71, -74.0], [35.68, 139.69], [1.35, 103.82], [-33.87, 151.21]].map(function (c) { return vec(c[0], c[1]); });
  function slerp(a, b, t) {
    var dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], om = Math.acos(Math.min(Math.max(dot, -1), 1)), so = Math.sin(om);
    if (so < 1e-6) return a.slice();
    var p = Math.sin((1 - t) * om) / so, q = Math.sin(t * om) / so;
    return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
  }
  // the globe sways around Riyadh instead of spinning it out of view
  var BASE = -46.68 * D2R - 0.4, rot = BASE, tilt = -0.22;
  function proj(v, lift) {
    var cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(tilt), st = Math.sin(tilt);
    var x = v[0] * cr + v[2] * sr, z = -v[0] * sr + v[2] * cr;
    var y = v[1] * ct - z * st, z2 = v[1] * st + z * ct;
    var R = size * 0.44 * (lift || 1), c = size / 2;
    return [c + x * R, c - y * R, z2];
  }
  var t0 = performance.now();
  function frame(now) {
    if (!ctx || !size) return;
    var t = (now - t0) / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    // rim
    ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(214,219,234,.10)"; ctx.lineWidth = 1; ctx.stroke();
    var dot = Math.max(1.1, size / 330);
    for (var i = 0; i < N; i++) {
      var p = proj(PTS[i]);
      if (p[2] < 0) { ctx.fillStyle = "rgba(214,219,234,.07)"; }
      else { ctx.fillStyle = "rgba(214,219,234," + (0.18 + p[2] * 0.62).toFixed(3) + ")"; }
      ctx.fillRect(p[0] - dot / 2, p[1] - dot / 2, dot, dot);
    }
    // arcs from home
    CITIES.forEach(function (city, ci) {
      var dist = Math.acos(HOME[0] * city[0] + HOME[1] * city[1] + HOME[2] * city[2]);
      var lift = 0.06 + dist * 0.05, prev = null;
      ctx.lineWidth = 1.2;
      for (var s = 0; s <= 40; s++) {
        var u = s / 40, q = proj(slerp(HOME, city, u), 1 + Math.sin(Math.PI * u) * lift);
        if (prev && q[2] > -0.15 && prev[2] > -0.15) {
          ctx.strokeStyle = "rgba(241,91,74," + (0.25 + 0.5 * Math.max(q[2], 0)).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        }
        prev = q;
      }
      var u2 = (t * 0.22 + ci / CITIES.length) % 1, m = proj(slerp(HOME, city, u2), 1 + Math.sin(Math.PI * u2) * lift);
      if (m[2] > -0.15) { ctx.fillStyle = "#ffd2c4"; ctx.beginPath(); ctx.arc(m[0], m[1], 2.2, 0, Math.PI * 2); ctx.fill(); }
      var e = proj(city);
      if (e[2] > 0) { ctx.fillStyle = "rgba(241,91,74,.9)"; ctx.beginPath(); ctx.arc(e[0], e[1], 2.4, 0, Math.PI * 2); ctx.fill(); }
    });
    // home pulse
    var h = proj(HOME);
    if (h[2] > -0.1) {
      var ph = (t % 2) / 2;
      ctx.strokeStyle = "rgba(241,91,74," + (0.8 * (1 - ph)).toFixed(3) + ")"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(h[0], h[1], 4 + ph * 18, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#F15B4A"; ctx.beginPath(); ctx.arc(h[0], h[1], 4.2, 0, Math.PI * 2); ctx.fill();
    }
    if (!reduce) {
      rot = BASE + 0.55 * Math.sin(t * 0.16);
      if (!document.hidden) requestAnimationFrame(frame);
    }
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && !reduce) requestAnimationFrame(frame); });
  sizeCanvas();
  track();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(Math.max(active, 0)); });
  window.addEventListener("load", function () { if (active === 0) place(0); });
  requestAnimationFrame(frame);

  // ---------------------------------------------------------------------------------------------
  // Footer sign-off (vanilla port of the "Starburst Thanks Footer" component). Geometry first:
  // a single-stroke marker alphabet on a 10-unit cap height, a hand-cut star, and a pen loop.
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function rnd(v) { return Math.round(v * 100) / 100; }
  var GLYPHS = {
    A: [6, "M0 10L3 0L6 10M1.2 6.2L4.8 6.2"], B: [5.6, "M0 10L0 0L3.2 0Q5.2 0 5.2 2.4Q5.2 4.8 3 4.8L0 4.8M3 4.8Q5.6 4.8 5.6 7.4Q5.6 10 3 10L0 10"],
    C: [5.5, "M5.5 1.2Q4.6 0 3 0Q0 0 0 5Q0 10 3 10Q4.6 10 5.5 8.8"], D: [5.6, "M0 0L0 10L2.6 10Q5.6 10 5.6 5Q5.6 0 2.6 0Z"],
    E: [5, "M5 0L0 0L0 10L5 10M0 5L3.8 5"], F: [5, "M5 0L0 0L0 10M0 5L3.8 5"], G: [6, "M5.6 1.4Q4.6 0 3 0Q0 0 0 5Q0 10 3 10Q6 10 6 6L3.4 6"],
    H: [5.6, "M0 0L0 10M5.6 0L5.6 10M0 5L5.6 5"], I: [1, "M0.5 0L0.5 10"], J: [4.6, "M4.6 0L4.6 7Q4.6 10 2.3 10Q0 10 0 7.6"],
    K: [5.4, "M0 0L0 10M5.4 0L0 6.2M1.8 4.6L5.4 10"], L: [4.6, "M0 0L0 10L4.6 10"], M: [7, "M0 10L0.6 0L3.5 7L6.4 0L7 10"],
    N: [5.6, "M0 10L0 0L5.6 10L5.6 0"], O: [6, "M3 0Q0 0 0 5Q0 10 3 10Q6 10 6 5Q6 0 3 0Z"], P: [5.2, "M0 10L0 0L3 0Q5.2 0 5.2 2.7Q5.2 5.4 3 5.4L0 5.4"],
    Q: [6.4, "M3 0Q0 0 0 5Q0 10 3 10Q6 10 6 5Q6 0 3 0ZM3.6 7L6.4 10.6"], R: [5.4, "M0 10L0 0L3 0Q5.2 0 5.2 2.7Q5.2 5.4 3 5.4L0 5.4M2.4 5.4L5.4 10"],
    S: [5.2, "M5 1.2Q4.2 0 2.6 0Q0.2 0 0.2 2.5Q0.2 4.6 2.6 5Q5.2 5.5 5.2 7.6Q5.2 10 2.6 10Q0.8 10 0 8.6"], T: [6, "M0 0L6 0M3 0L3 10"],
    U: [5.6, "M0 0L0 7Q0 10 2.8 10Q5.6 10 5.6 7L5.6 0"], V: [6, "M0 0L3 10L6 0"], W: [8, "M0 0L1.9 10L4 2.6L6.1 10L8 0"],
    X: [5.6, "M0 0L5.6 10M5.6 0L0 10"], Y: [5.6, "M0 0L2.8 5L5.6 0M2.8 5L2.8 10"], Z: [5.4, "M0 0L5.4 0L0 10L5.4 10"],
    "!": [1, "M0.5 0L0.5 6.8M0.5 9.4L0.5 10"], ".": [1, "M0.5 9.4L0.5 10"], "'": [1, "M0.5 0L0.5 2.6"]
  };
  function layoutScript(text, seed) {
    var clean = String(text || "").toUpperCase(), glyphs = [], x = 0;
    for (var i = 0; i < clean.length; i++) {
      var g = GLYPHS[clean[i]];
      if (!g) { x += 3.2; continue; }
      glyphs.push({ d: g[1], x: rnd(x), w: g[0], dy: rnd((hash(i * 7.31 + seed * 13.7) - 0.5) * 1.1), rot: rnd((hash(i * 3.17 + seed * 5.3) - 0.5) * 8) });
      x += g[0] + 1.9;
    }
    var last = glyphs[glyphs.length - 1];
    return { glyphs: glyphs, width: last ? rnd(last.x + last.w) : 0 };
  }
  function starPath(points, outer, inner, wobble, seed) {
    var pts = [];
    for (var i = 0; i < points * 2; i++) {
      var a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      var r = i % 2 ? inner : outer * (1 + (hash(i * 9.7 + seed) - 0.5) * wobble);
      pts.push(rnd(Math.cos(a) * r) + " " + rnd(Math.sin(a) * r));
    }
    return "M" + pts.join("L") + "Z";
  }
  function loopPath() {
    var w = 100, h = 40, cx = w / 2, cy = h / 2, rx = w * 0.46, ry = h * 0.36, tr = (-5 * Math.PI) / 180, ct = Math.cos(tr), st = Math.sin(tr), pts = [];
    for (var i = 0; i <= 140; i++) {
      var u = i / 140, a = Math.PI * 0.92 + u * 1.1 * Math.PI * 2, k = 1 - 0.06 * u + 0.015 * Math.sin(a * 3);
      var x = Math.cos(a) * rx * k, yy = Math.sin(a) * ry * k * (1 + 0.04 * u);
      pts.push(rnd(cx + x * ct - yy * st) + " " + rnd(cy + x * st + yy * ct));
    }
    return "M" + pts.join("L");
  }
  var SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  // Writes the dash length of each path into --l so it can draw itself in. `screen` measures a
  // non-scaling stroke in screen pixels (with headroom in case the footer grows).
  function strokeLengths(svg, screen) {
    svg.querySelectorAll("path").forEach(function (p) {
      var total = p.getTotalLength(), len = total, m = screen ? p.getScreenCTM() : null;
      if (m) {
        len = 0; var prev = null;
        for (var i = 0; i <= 64; i++) { var q = p.getPointAtLength((i / 64) * total).matrixTransform(m); if (prev) len += Math.hypot(q.x - prev.x, q.y - prev.y); prev = q; }
        len *= 1.6;
      }
      p.style.setProperty("--l", String(Math.ceil(len) + 1));
    });
  }
  function script(text, opts) {
    var L = layoutScript(text, opts.seed || 1), vbW = L.width + 6, vbH = 14, cap = opts.cap;
    var svg = svgEl("svg", { "class": "stf-script", viewBox: "-3 -2 " + vbW + " " + vbH, "aria-hidden": "true", focusable: "false" });
    svg.style.height = (cap * vbH) / 10 + "em"; svg.style.width = (cap * vbW) / 10 + "em";
    var g = svgEl("g", { transform: "skewX(-12)" });
    L.glyphs.forEach(function (gl, i) {
      var p = svgEl("path", { d: gl.d, transform: "translate(" + gl.x + " " + gl.dy + ") rotate(" + gl.rot + " " + gl.w / 2 + " 5)" });
      p.style.animationDelay = (opts.delay || 0) + i * (opts.step || 0.06) + "s";
      g.appendChild(p);
    });
    svg.appendChild(g);
    return svg;
  }

  var stf = document.querySelector(".stf");
  if (stf) {
    var HAND = "M8 13V3.5A2 2 0 0 1 12 3.5V10.5A2 2 0 0 1 16 10.5V11.5A2 2 0 0 1 20 11.5V12.5A1.8 1.8 0 0 1 23.6 12.5V19Q23.6 27 16 27H13Q9.5 27 7.6 24L3 17.4Q2 15.6 3.6 14.8Q5 14.2 6.2 15.6L8 18Z";
    // film dust and two scratches
    var fx = stf.querySelector(".stf-fx");
    for (var di = 0; di < 22; di++) {
      var sp = document.createElement("span"), sz = rnd(1 + hash(di * 5.3 + 3) * 2.2);
      sp.className = "stf-dust";
      sp.style.cssText = "left:" + rnd(hash(di * 1.7 + 3) * 100) + "%;top:" + rnd(hash(di * 2.9 + 7) * 100) + "%;width:" + sz + "px;height:" + sz + "px;opacity:" + rnd(0.12 + hash(di * 8.1 + 3) * 0.4);
      fx.appendChild(sp);
    }
    [["81%", "64%", "9%", 14], ["13%", "22%", "6%", -8]].forEach(function (s) {
      var sc = document.createElement("span"); sc.className = "stf-scratch";
      sc.style.cssText = "left:" + s[0] + ";top:" + s[1] + ";height:" + s[2] + ";transform:rotate(" + s[3] + "deg)";
      fx.appendChild(sc);
    });
    // star, loop, separators
    stf.querySelector(".stf-star-svg path").setAttribute("d", starPath(10, 46, 20, 0.22, 2));
    var orbit = stf.querySelector(".stf-orbit");
    orbit.querySelector("path").setAttribute("d", loopPath());
    var sepD = starPath(8, 5.6, 1.5, 0, 0);
    stf.querySelectorAll(".stf-sep path").forEach(function (p) { p.setAttribute("d", sepD); });
    // hand lettering and pointing hands
    stf.querySelectorAll("[data-script]").forEach(function (el) {
      el.appendChild(script(el.getAttribute("data-script"), {
        seed: +el.getAttribute("data-seed") || 1, cap: +el.getAttribute("data-cap") || 0.78,
        delay: +el.getAttribute("data-delay") || 0, step: +el.getAttribute("data-step") || 0.06
      }));
    });
    stf.querySelectorAll(".stf-item.has-hand .stf-pillwrap").forEach(function (w) {
      var h = document.createElement("span"); h.className = "stf-hand"; h.setAttribute("aria-hidden", "true");
      h.innerHTML = '<svg viewBox="0 -5 26 33" focusable="false"><path class="stf-click" d="M10 0.2V-3.4M5.6 1.4L3.3-0.9M14.4 1.4L16.7-0.9"/><path class="stf-palm" d="' + HAND + '"/><path class="stf-knuckle" d="M12 10.5V15M16 11.5V15.5M20 12.5V16"/></svg>';
      w.appendChild(h);
    });
    stf.querySelectorAll(".stf-script").forEach(function (s) { strokeLengths(s, false); });

    // draw in once, when first seen
    function seen() { stf.classList.add("is-in"); strokeLengths(orbit, true); }
    if ("IntersectionObserver" in window) {
      var sio = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { seen(); sio.disconnect(); } }, { threshold: 0.2 });
      sio.observe(stf);
    } else seen();

    // tap the star: thanks in the next language, with sparks and a full spin
    var head = stf.querySelector(".stf-h"), words = head.getAttribute("data-words").split("|"), wi = 0;
    var star = stf.querySelector(".stf-star"), pop = stf.querySelector(".stf-star-pop");
    star.addEventListener("click", function () {
      wi = (wi + 1) % words.length;
      var w = document.createElement("span"), ar = /[\u0600-\u06FF]/.test(words[wi]);
      w.className = "stf-word"; w.textContent = words[wi];
      if (ar) w.setAttribute("lang", "ar"); else w.setAttribute("lang", "en");
      head.replaceChild(w, head.querySelector(".stf-word"));
      var old = star.querySelector(".stf-sparks"); if (old) old.remove();
      if (!reduce) {
        var sparks = document.createElement("span"); sparks.className = "stf-sparks"; sparks.setAttribute("aria-hidden", "true");
        for (var i = 0; i < 12; i++) { var s = document.createElement("span"); s.className = "stf-spark"; s.style.setProperty("--a", (i * 30 + 15) + "deg"); s.style.width = 62 * (i % 2 ? 0.7 : 1) + "%"; s.appendChild(document.createElement("i")); sparks.appendChild(s); }
        star.appendChild(sparks);
        if (pop.animate) pop.animate([{ transform: "scale(1) rotate(0deg)" }, { transform: "scale(1.25) rotate(200deg)", offset: 0.45 }, { transform: "scale(1) rotate(360deg)" }], { duration: 700, easing: "cubic-bezier(.2,.9,.25,1.1)" });
      }
    });
    stf.querySelector(".stf-word").setAttribute("lang", "ar");

    // the email pill copies the address (falls back to opening mail)
    var mail = stf.querySelector(".stf-email"), capC = stf.querySelector(".stf-cap-copied"), status = stf.querySelector(".stf-status"), ct;
    if (mail && navigator.clipboard) {
      mail.addEventListener("click", function (e) {
        var addr = mail.textContent.trim();
        navigator.clipboard.writeText(addr).then(function () {
          capC.innerHTML = ""; capC.appendChild(script("copied!", { seed: 11, cap: 0.78, step: 0.035 }));
          strokeLengths(capC.querySelector("svg"), false);
          status.textContent = "تم نسخ الإيميل";
          clearTimeout(ct); ct = setTimeout(function () { capC.innerHTML = ""; status.textContent = ""; }, 2400);
        }, function () { location.href = "mailto:" + addr; });
        e.preventDefault();
      });
    }

    // the star and loop lean toward a mouse pointer
    stf.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      var r = stf.getBoundingClientRect(); if (!r.width || !r.height) return;
      stf.style.setProperty("--stf-px", (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
      stf.style.setProperty("--stf-py", (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
    });
    stf.addEventListener("pointerleave", function () { stf.style.setProperty("--stf-px", "0"); stf.style.setProperty("--stf-py", "0"); });
  }

  // Reveal on scroll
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
})();
