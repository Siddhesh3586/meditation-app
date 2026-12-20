(function () {
  "use strict";

  var PATTERNS = [
    { id: "coherent", name: "Santulit (Coherent)", phases: [5, 0, 5, 0],
      desc: "Barabar andar, barabar bahar. Roz ki practice ke liye sabse santulit." },
    { id: "box", name: "Box Breathing", phases: [4, 4, 4, 4],
      desc: "Chaar, chaar, chaar, chaar. Focus aur shaanti ke liye — faujiyon ki pasand." },
    { id: "relax478", name: "4–7–8 Relax", phases: [4, 7, 8, 0],
      desc: "Lambi bahar wali saans. Neend se pehle aur tension mein kamaal." },
    { id: "calm46", name: "Shaant 4–6", phases: [4, 0, 6, 0],
      desc: "Bahar wali saans lambi, mann dheere dheere thanda. Ghabrahat ke liye." },
    { id: "energize", name: "Taazgi 6–2–4", phases: [6, 2, 4, 0],
      desc: "Andar lambi saans, taazgi aur jaag. Subah ke liye badhiya." },
    { id: "custom", name: "Apna pattern", phases: [4, 2, 6, 0],
      desc: "Slider se apni marzi ka andar, roko, bahar, roko set karo." }
  ];
  var PHASES = [
    { key: "in",    label: "Saans andar", hint: "Naak se, dheere dheere pet tak" },
    { key: "hold1", label: "Roko",        hint: "Bas thahro, zor mat lagao" },
    { key: "out",   label: "Saans bahar", hint: "Dheere se chhodo, kandhe dhile" },
    { key: "hold2", label: "Roko",        hint: "Khali pal mein aaram karo" }
  ];
  var PRESETS = {
    morning: { pattern: "coherent", min: 3, label: "Subah fresh" },
    sleep:   { pattern: "relax478", min: 5, label: "Neend se pehle" },
    break:   { pattern: "box",      min: 1, label: "Kaam break" },
    calm:    { pattern: "calm46",   min: 2, label: "Ghabrahat shaant" }
  };
  var LS_KEY = "saansdost.sessions.v1";
  var LS_PREF = "saansdost.pref.v1";

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    orb: $("orb"), ring: $("ringFg"), phase: $("phaseLabel"), count: $("phaseCount"),
    hint: $("phaseHint"), timeLeft: $("timeLeft"), cycles: $("cycleCount"),
    patternName: $("patternName"), bar: $("sessionBar"), start: $("startBtn"),
    reset: $("resetBtn"), done: $("doneNote"), bell: $("bellToggle"),
    ambient: $("ambientToggle"), patterns: $("patterns"), durations: $("durations"),
    customBox: $("customBox"), week: $("weekChart"), log: $("logList"),
    statToday: $("statToday"), statStreak: $("statStreak"), statTotal: $("statTotal"),
    toast: $("toast")
  };
  var sliders = { sIn: $("sIn"), sHold1: $("sHold1"), sOut: $("sOut"), sHold2: $("sHold2") };
  var sliderVals = { sIn: $("vIn"), sHold1: $("vHold1"), sOut: $("vOut"), sHold2: $("vHold2") };

  var state = {
    patternId: "coherent", minutes: 3,
    running: false, finished: false,
    phaseIdx: 0, phaseElapsed: 0, sessionElapsed: 0, cycles: 0,
    lastTick: null, timer: null, logged: false, presetLabel: ""
  };

  /* ---------- storage ---------- */
  function loadSessions() {
    try {
      var raw = JSON.parse(localStorage.getItem(LS_KEY) || "[]");
      return Array.isArray(raw) ? raw.filter(function (s) {
        return s && typeof s.ts === "number" && typeof s.min === "number";
      }) : [];
    } catch (e) { return []; }
  }
  function saveSessions(list) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(list.slice(0, 200))); } catch (e) {}
  }
  function savePref() {
    try {
      localStorage.setItem(LS_PREF, JSON.stringify({
        patternId: state.patternId, minutes: state.minutes,
        custom: customPhases(), bell: els.bell.checked
      }));
    } catch (e) {}
  }
  function loadPref() {
    try { return JSON.parse(localStorage.getItem(LS_PREF) || "null"); } catch (e) { return null; }
  }

  /* ---------- patterns ---------- */
  function customPhases() {
    return [ +sliders.sIn.value, +sliders.sHold1.value, +sliders.sOut.value, +sliders.sHold2.value ];
  }
  function currentPattern() {
    var p = PATTERNS.filter(function (x) { return x.id === state.patternId; })[0] || PATTERNS[0];
    return { id: p.id, name: p.name,
             phases: p.id === "custom" ? customPhases() : p.phases.slice() };
  }
  function patternNums(phases) {
    return phases.filter(function (n) { return n > 0; }).join(" – ");
  }
  function activePhases() {
    var ph = currentPattern().phases;
    var out = [];
    for (var i = 0; i < 4; i++) if (ph[i] > 0) out.push({ idx: i, dur: ph[i] });
    return out;
  }

  function renderPatterns() {
    els.patterns.innerHTML = "";
    PATTERNS.forEach(function (p) {
      var phases = p.id === "custom" ? customPhases() : p.phases;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "pattern" + (p.id === state.patternId ? " on" : "");
      b.setAttribute("aria-pressed", p.id === state.patternId ? "true" : "false");
      b.innerHTML = "<b></b><span class='nums'></span><small></small>";
      b.querySelector("b").textContent = p.name;
      b.querySelector(".nums").textContent = patternNums(phases);
      b.querySelector("small").textContent = p.desc;
      b.addEventListener("click", function () { selectPattern(p.id); });
      els.patterns.appendChild(b);
    });
    els.customBox.hidden = state.patternId !== "custom";
    els.patternName.textContent = patternNums(currentPattern().phases);
  }
  function selectPattern(id) {
    stopSession(false);
    state.patternId = id;
    state.presetLabel = "";
    renderPatterns(); resetStage(); savePref();
  }
  function selectDuration(min) {
    stopSession(false);
    state.minutes = min;
    Array.prototype.forEach.call(els.durations.children, function (b) {
      b.classList.toggle("on", +b.getAttribute("data-min") === min);
    });
    resetStage(); savePref();
  }

  /* ---------- stage rendering ---------- */
  function fmtTime(sec) {
    sec = Math.max(0, Math.ceil(sec));
    return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2);
  }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function orbScale(phaseIdx, progress) {
    var lo = 0.82, hi = 1.18, e = easeInOut(Math.min(1, Math.max(0, progress)));
    if (phaseIdx === 0) return lo + (hi - lo) * e;   /* inhale: grow */
    if (phaseIdx === 1) return hi;                    /* hold full */
    if (phaseIdx === 2) return hi - (hi - lo) * e;   /* exhale: shrink */
    return lo;                                        /* hold empty */
  }
  function paintOrb(phaseIdx, progress) {
    els.orb.style.transform = "scale(" + orbScale(phaseIdx, progress).toFixed(4) + ")";
    var CIRC = 930;
    els.ring.style.strokeDashoffset = String(CIRC * (1 - Math.min(1, Math.max(0, progress))));
  }
  function resetStage() {
    state.phaseIdx = 0; state.phaseElapsed = 0; state.sessionElapsed = 0;
    state.cycles = 0; state.finished = false; state.logged = false;
    els.phase.textContent = "Tayyaar ho?";
    els.count.textContent = "·";
    els.hint.textContent = "Pattern chuno aur Shuru karo dabao";
    els.timeLeft.textContent = fmtTime(state.minutes * 60);
    els.cycles.textContent = "0";
    els.bar.style.width = "0%";
    els.done.hidden = true;
    els.start.textContent = "▶ Shuru karo";
    paintOrb(0, 0);
  }

  /* ---------- audio (generated, no files) ---------- */
  var audioCtx = null, ambientNodes = null;
  function ensureAudio() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  function bell(freq, when, dur) {
    var ctx = ensureAudio(); if (!ctx) return;
    var t = ctx.currentTime + (when || 0);
    [freq, freq * 2.01].forEach(function (f, i) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(i === 0 ? 0.16 : 0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 1.6));
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + (dur || 1.6) + 0.05);
    });
  }
  function setAmbient(on) {
    var ctx = ensureAudio(); if (!ctx) return;
    if (on && !ambientNodes) {
      var g = ctx.createGain(); g.gain.value = 0;
      g.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 1.2);
      var oscs = [196, 294, 392].map(function (f) {
        var o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f;
        o.connect(g); o.start(); return o;
      });
      var lfo = ctx.createOscillator(), lfoG = ctx.createGain();
      lfo.frequency.value = 0.08; lfoG.gain.value = 0.012;
      lfo.connect(lfoG); lfoG.connect(g.gain); lfo.start();
      g.connect(ctx.destination);
      ambientNodes = { gain: g, oscs: oscs, lfo: lfo };
    } else if (!on && ambientNodes) {
      var nodes = ambientNodes; ambientNodes = null;
      nodes.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
      setTimeout(function () {
        nodes.oscs.forEach(function (o) { try { o.stop(); } catch (e) {} });
        try { nodes.lfo.stop(); } catch (e) {}
      }, 750);
    }
  }

  /* ---------- session engine ---------- */
  function announcePhase() {
    var list = activePhases();
    var cur = list[state.phaseIdx % list.length];
    var meta = PHASES[cur.idx];
    els.phase.textContent = meta.label;
    els.hint.textContent = meta.hint;
    if (els.bell.checked) bell(cur.idx === 0 ? 528 : cur.idx === 2 ? 396 : 462, 0, 1.4);
  }
  function tick(now) {
    if (!state.running) return;
    if (state.lastTick == null) state.lastTick = now;
    var dt = Math.min(0.25, (now - state.lastTick) / 1000);
    state.lastTick = now;
    state.phaseElapsed += dt;
    state.sessionElapsed += dt;

    var list = activePhases();
    var cur = list[state.phaseIdx % list.length];
    while (state.phaseElapsed >= cur.dur) {
      state.phaseElapsed -= cur.dur;
      state.phaseIdx += 1;
      if (state.phaseIdx % list.length === 0) state.cycles += 1;
      cur = list[state.phaseIdx % list.length];
      announcePhase();
    }
    var progress = cur.dur > 0 ? state.phaseElapsed / cur.dur : 0;
    paintOrb(cur.idx, progress);
    els.count.textContent = String(Math.max(1, Math.ceil(cur.dur - state.phaseElapsed)));
    els.cycles.textContent = String(state.cycles);
    var total = state.minutes * 60;
    els.timeLeft.textContent = fmtTime(total - state.sessionElapsed);
    els.bar.style.width = Math.min(100, (state.sessionElapsed / total) * 100) + "%";

    if (state.sessionElapsed >= total) { finishSession(); return; }
    state.timer = requestAnimationFrame(tick);
  }
  function startSession() {
    ensureAudio();
    if (state.finished) resetStage();
    state.running = true; state.lastTick = null;
    els.start.textContent = "⏸ Ruko";
    els.done.hidden = true;
    announcePhase();
    state.timer = requestAnimationFrame(tick);
  }
  function pauseSession() {
    state.running = false;
    if (state.timer) cancelAnimationFrame(state.timer);
    els.start.textContent = "▶ Aage badho";
    els.hint.textContent = "Ruke hue ho — jab mann kare, aage badho";
  }
  function stopSession(keepStage) {
    state.running = false;
    if (state.timer) cancelAnimationFrame(state.timer);
    if (!keepStage) resetStage();
  }
  function finishSession() {
    state.running = false; state.finished = true;
    if (state.timer) cancelAnimationFrame(state.timer);
    els.phase.textContent = "Ho gaya ✨";
    els.count.textContent = "✓";
    els.hint.textContent = "Ek gehri saans, phir aankhein kholo";
    els.timeLeft.textContent = "0:00";
    els.bar.style.width = "100%";
    els.start.textContent = "▶ Phir se karo";
    els.done.hidden = false;
    paintOrb(2, 1);
    if (els.bell.checked) { bell(528, 0, 2); bell(660, 0.45, 2); bell(792, 0.9, 2.4); }
    if (!state.logged) {
      state.logged = true;
      var list = loadSessions();
      list.unshift({
        ts: Date.now(), min: state.minutes,
        pattern: currentPattern().name,
        label: state.presetLabel || currentPattern().name,
        cycles: state.cycles
      });
      saveSessions(list);
      renderStats(); renderWeek(); renderLog();
      toast(state.minutes + " min poore — streak mein jud gaya 🌿");
    }
  }

  /* ---------- stats, week, log ---------- */
  function dayKey(ts) {
    var d = new Date(ts);
    return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate();
  }
  function countUp(el, target) {
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || target === 0) { el.textContent = String(target); return; }
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / 800);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function renderStats() {
    var list = loadSessions();
    var today = dayKey(Date.now());
    var todayMin = list.reduce(function (s, x) {
      return s + (dayKey(x.ts) === today ? x.min : 0);
    }, 0);
    var days = {};
    list.forEach(function (x) { days[dayKey(x.ts)] = true; });
    var streak = 0, cursor = new Date();
    if (!days[dayKey(cursor.getTime())]) cursor.setDate(cursor.getDate() - 1);
    while (days[dayKey(cursor.getTime())]) {
      streak += 1; cursor.setDate(cursor.getDate() - 1);
    }
    countUp(els.statToday, todayMin);
    countUp(els.statStreak, streak);
    countUp(els.statTotal, list.length);
  }
  function renderWeek() {
    var list = loadSessions();
    var names = ["Rav", "Som", "Man", "Budh", "Guru", "Shukr", "Shani"];
    var days = [], max = 1;
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var key = dayKey(d.getTime());
      var mins = list.reduce(function (s, x) {
        return s + (dayKey(x.ts) === key ? x.min : 0);
      }, 0);
      max = Math.max(max, mins);
      days.push({ name: names[d.getDay()], mins: mins, today: i === 0 });
    }
    els.week.innerHTML = "";
    days.forEach(function (d) {
      var wrap = document.createElement("div");
      wrap.className = "day" + (d.today ? " today" : "");
      var mins = document.createElement("span"); mins.className = "mins";
      mins.textContent = d.mins > 0 ? d.mins + "m" : "·";
      var col = document.createElement("div"); col.className = "col";
      col.style.height = Math.max(4, (d.mins / max) * 92) + "px";
      col.title = d.mins + " min";
      var name = document.createElement("span"); name.className = "dname";
      name.textContent = d.today ? "Aaj" : d.name;
      wrap.appendChild(mins); wrap.appendChild(col); wrap.appendChild(name);
      els.week.appendChild(wrap);
    });
  }
  function renderLog() {
    var list = loadSessions();
    els.log.innerHTML = "";
    if (!list.length) {
      els.log.innerHTML = "<div class='empty'><span aria-hidden='true'>🌱</span>" +
        "Abhi koi session nahi. Pehla wala upar se shuru karo — 1 minute bhi kaafi hai.</div>";
      return;
    }
    list.slice(0, 8).forEach(function (s, i) {
      var row = document.createElement("div");
      row.className = "log-row";
      var when = new Date(s.ts);
      var dateStr = when.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) +
        " · " + when.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
      row.innerHTML = "<span class='ic' aria-hidden='true'>🧘</span>" +
        "<div class='what'><b></b><small></small></div>" +
        "<button type='button' class='del'>Hatao</button>";
      row.querySelector("b").textContent = s.label + " — " + s.min + " min";
      row.querySelector("small").textContent =
        dateStr + " · " + s.pattern + (s.cycles ? " · " + s.cycles + " saans cycle" : "");
      row.querySelector(".del").addEventListener("click", function () {
        var all = loadSessions();
        all.splice(i, 1);
        saveSessions(all);
        renderStats(); renderWeek(); renderLog();
        toast("Session hata diya");
      });
      els.log.appendChild(row);
    });
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.hidden = true; }, 3200);
  }

  /* ---------- wiring ---------- */
  els.start.addEventListener("click", function () {
    if (state.running) pauseSession(); else startSession();
  });
  els.reset.addEventListener("click", function () {
    stopSession(false);
    toast("Reset ho gaya — nayi shuruaat");
  });
  Array.prototype.forEach.call(els.durations.children, function (b) {
    b.addEventListener("click", function () {
      state.presetLabel = "";
      selectDuration(+b.getAttribute("data-min"));
    });
  });
  document.querySelectorAll("[data-preset]").forEach(function (b) {
    b.addEventListener("click", function () {
      var p = PRESETS[b.getAttribute("data-preset")];
      if (!p) return;
      stopSession(false);
      state.patternId = p.pattern;
      state.minutes = p.min;
      state.presetLabel = p.label;
      renderPatterns();
      Array.prototype.forEach.call(els.durations.children, function (d) {
        d.classList.toggle("on", +d.getAttribute("data-min") === p.min);
      });
      resetStage(); savePref();
      toast(p.label + " tayyaar — " + p.min + " min, Shuru karo dabao");
      document.querySelector(".stage").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  Object.keys(sliders).forEach(function (key) {
    sliders[key].addEventListener("input", function () {
      sliderVals[key].textContent = sliders[key].value + "s";
      stopSession(false);
      renderPatterns(); resetStage(); savePref();
    });
  });
  els.bell.addEventListener("change", savePref);
  els.ambient.addEventListener("change", function () { setAmbient(els.ambient.checked); });
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (e.code === "Space" && tag !== "INPUT" && tag !== "BUTTON" && tag !== "TEXTAREA") {
      e.preventDefault();
      if (state.running) pauseSession(); else startSession();
    }
  });

  /* ---------- init ---------- */
  var pref = loadPref();
  if (pref) {
    if (PATTERNS.some(function (p) { return p.id === pref.patternId; })) state.patternId = pref.patternId;
    if ([1, 2, 3, 5, 10, 15].indexOf(pref.minutes) >= 0) state.minutes = pref.minutes;
    if (Array.isArray(pref.custom) && pref.custom.length === 4) {
      sliders.sIn.value = pref.custom[0]; sliders.sHold1.value = pref.custom[1];
      sliders.sOut.value = pref.custom[2]; sliders.sHold2.value = pref.custom[3];
    }
    if (typeof pref.bell === "boolean") els.bell.checked = pref.bell;
  }
  Object.keys(sliders).forEach(function (key) {
    sliderVals[key].textContent = sliders[key].value + "s";
  });
  Array.prototype.forEach.call(els.durations.children, function (b) {
    b.classList.toggle("on", +b.getAttribute("data-min") === state.minutes);
  });
  renderPatterns();
  resetStage();
  renderStats(); renderWeek(); renderLog();

  /* staggered reveal */
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var items = document.querySelectorAll(".reveal");
  if (reduced || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry, i) {
        if (!entry.isIntersecting) return;
        entry.target.style.transitionDelay = Math.min(i, 4) * 90 + "ms";
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });
    items.forEach(function (el) { io.observe(el); });
  }
})();
