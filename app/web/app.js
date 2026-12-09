/* Mirage Lens — browser side.
   The browser captures photos, camera, screen and video frames, sends a JPEG to the
   local server (/api/analyze), and draws Mirage's boxes, outlines and text on top. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const T = (s, v) => (window.I18N ? window.I18N.t(s, v) : s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const COLORS = ["#ffb547", "#4fd1c5", "#a78bfa", "#ff6a8a", "#5eb5ff", "#9ae66e", "#ff8f4f", "#f472d0", "#7dd3fc", "#fde047"];
  const MAX_SIDE = 1024;

  const S = {
    ready: false, source: null, stream: null, live: false, scanning: false, busy: false,
    last: null, lastFrame: null, highlight: null, timeline: [], cameras: [],
  };

  /* ---------------- branding ---------------- */
  const B = window.BRAND || {};
  $$("[data-brand]").forEach((el) => {
    const v = B[el.dataset.brand];
    if (v) el.textContent = v;
    if (el.dataset.brand === "author" && B.authorUrl) el.href = B.authorUrl;
  });
  if (B.appName) document.title = `${B.appName} · by ${B.author || ""}`;
  $("#brandLinks").innerHTML = (B.links || []).filter((l) => l.url && l.url !== "#")
    .map((l) => `<a href="${encodeURI(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join("");

  function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function toast(msg, alert = false, ms = 2600) {
    const t = $("#toast"); t.textContent = T(msg); t.className = "toast" + (alert ? " alert" : ""); t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), ms);
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pct = (x) => `${Math.round((x || 0) * 100)}%`;

  /* ---------------- model status ---------------- */
  async function pollStatus() {
    try {
      const r = await fetch("/api/status"); const s = await r.json();
      const el = $("#status"); el.className = "status " + s.status;
      $("#statusText").textContent = s.status === "ready" ? "Model ready" : s.message;
      el.title = s.message;
      const wasReady = S.ready;
      S.ready = s.status === "ready";
      if (S.ready && !wasReady && new URLSearchParams(location.search).has("example") && !S.source) $("#sampleBtn").click();
      updateButtons();
      setTimeout(pollStatus, S.ready ? 15000 : 1200);
    } catch {
      $("#status").className = "status error";
      $("#statusText").textContent = "App stopped. Start it again with start.bat";
      S.ready = false; updateButtons();
      setTimeout(pollStatus, 3000);
    }
  }

  /* ---------------- sources ---------------- */
  const photo = $("#photo"), video = $("#video"), overlay = $("#overlay"), ctx = overlay.getContext("2d");

  function stopStream() {
    if (S.stream) S.stream.getTracks().forEach((t) => t.stop());
    S.stream = null;
    stopLive();
    S.scanning = false;
    video.pause(); video.removeAttribute("src"); video.srcObject = null; video.load();
  }
  function showMedia(kind) {
    $("#emptyState").hidden = true; $("#media").hidden = false;
    photo.hidden = kind !== "photo"; video.hidden = kind === "photo";
    video.controls = kind === "video";
    clearOverlay(); S.last = null;
  }
  function setSource(name) {
    S.source = name;
    $$(".source").forEach((b) => b.classList.toggle("active", b.dataset.source === name));
    $("#cameraPicker").hidden = name !== "camera" || S.cameras.length < 2;
    updateButtons();
  }
  function closeMedia() {
    stopStream(); S.source = null; S.last = null;
    $("#media").hidden = true; $("#emptyState").hidden = false;
    $$(".source").forEach((b) => b.classList.remove("active"));
    $("#cameraPicker").hidden = true; updateButtons();
  }

  function openPhotoFile(file) {
    if (!file) return;
    stopStream();
    const url = URL.createObjectURL(file);
    photo.onload = () => { showMedia("photo"); setSource("photo"); fitOverlay(); if (S.ready) analyzeOnce(); };
    photo.src = url;
  }
  function openVideoFile(file) {
    if (!file) return;
    stopStream();
    video.src = URL.createObjectURL(file); video.muted = true;
    video.onloadedmetadata = () => { showMedia("video"); setSource("video"); fitOverlay(); video.currentTime = 0; };
  }
  async function startCamera(deviceId) {
    stopStream();
    try {
      const constraints = { video: deviceId ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } } : { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false };
      S.stream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch (e) {
      toast(e.name === "NotAllowedError" ? "Camera permission was blocked. Allow it in the browser's address bar." : T("Could not open the camera: {m}", { m: e.message }), true, 5000);
      return;
    }
    video.srcObject = S.stream; await video.play().catch(() => {});
    showMedia("camera"); setSource("camera"); fitOverlay();
    await listCameras(S.stream.getVideoTracks()[0]?.getSettings().deviceId);
  }
  async function listCameras(currentId) {
    const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
    S.cameras = devs;
    const sel = $("#cameraSelect");
    sel.innerHTML = devs.map((d, i) => `<option value="${esc(d.deviceId)}">${esc(d.label || T("Camera {n}", { n: i + 1 }))}</option>`).join("");
    if (currentId) sel.value = currentId;
    $("#cameraPicker").hidden = S.source !== "camera" || devs.length < 2;
  }
  async function startScreen() {
    if (!navigator.mediaDevices?.getDisplayMedia) return toast("This browser can't share the screen. Try Chrome or Edge.", true);
    stopStream();
    try { S.stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: false }); }
    catch { return toast("Screen sharing was cancelled."); }
    S.stream.getVideoTracks()[0].addEventListener("ended", () => { if (S.source === "screen") closeMedia(); });
    video.srcObject = S.stream; await video.play().catch(() => {});
    showMedia("screen"); setSource("screen"); fitOverlay();
  }
  function chooseSource(name) {
    if (name === "photo") $("#photoInput").click();
    else if (name === "video") $("#videoInput").click();
    else if (name === "camera") startCamera($("#cameraSelect").value || undefined);
    else if (name === "screen") startScreen();
  }

  $$("[data-source]").forEach((b) => b.addEventListener("click", () => chooseSource(b.dataset.source)));
  $("#photoInput").addEventListener("change", (e) => { openPhotoFile(e.target.files[0]); e.target.value = ""; });
  $("#videoInput").addEventListener("change", (e) => { openVideoFile(e.target.files[0]); e.target.value = ""; });
  $("#cameraSelect").addEventListener("change", (e) => startCamera(e.target.value));
  $("#closeMedia").addEventListener("click", closeMedia);

  // drag & drop + paste
  const stage = $("#stage");
  ["dragenter", "dragover"].forEach((ev) => stage.addEventListener(ev, (e) => { e.preventDefault(); $("#dropping").hidden = false; }));
  ["dragleave", "drop"].forEach((ev) => stage.addEventListener(ev, (e) => { e.preventDefault(); if (ev === "dragleave" && stage.contains(e.relatedTarget)) return; $("#dropping").hidden = true; }));
  stage.addEventListener("drop", (e) => {
    const f = e.dataTransfer.files[0]; if (!f) return;
    if (f.type.startsWith("image/")) openPhotoFile(f);
    else if (f.type.startsWith("video/")) openVideoFile(f);
    else toast("Please drop a photo or a video.");
  });
  window.addEventListener("paste", (e) => {
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
    if (item) openPhotoFile(item.getAsFile());
  });

  // example image drawn locally (no download needed)
  $("#sampleBtn").addEventListener("click", () => {
    const c = document.createElement("canvas"); c.width = 960; c.height = 640; const g = c.getContext("2d");
    const sky = g.createLinearGradient(0, 0, 0, 640); sky.addColorStop(0, "#9cc9ff"); sky.addColorStop(1, "#e8f2ff");
    g.fillStyle = sky; g.fillRect(0, 0, 960, 640);
    g.fillStyle = "#6b6f78"; g.fillRect(0, 470, 960, 170);
    g.fillStyle = "#fff"; for (let x = 20; x < 960; x += 120) g.fillRect(x, 548, 70, 10);
    g.fillStyle = "#555"; g.fillRect(262, 300, 16, 190);
    g.fillStyle = "#c8102e"; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(270 + 110 * Math.cos(a), 220 + 110 * Math.sin(a)); }
    g.closePath(); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 8; g.stroke();
    g.fillStyle = "#fff"; g.font = "bold 62px Arial"; g.textAlign = "center"; g.fillText("STOP", 270, 243);
    g.fillStyle = "#2b6cb0"; g.fillRect(560, 120, 300, 110); g.fillStyle = "#fff"; g.font = "bold 40px Arial"; g.fillText("MAIN ST", 710, 190);
    g.fillStyle = "#e53e3e"; g.fillRect(540, 400, 260, 80); g.fillRect(590, 355, 150, 55);
    g.fillStyle = "#1a202c"; g.beginPath(); g.arc(600, 485, 30, 0, 7); g.arc(745, 485, 30, 0, 7); g.fill();
    c.toBlob((b) => openPhotoFile(new File([b], "example.png", { type: "image/png" })));
  });

  /* ---------------- modes & questions ---------------- */
  const mode = () => $("input[name=mode]:checked").value;
  $$("input[name=mode]").forEach((r) => r.addEventListener("change", () => {
    $("#findBox").hidden = mode() !== "find";
    $("#askBox").hidden = mode() !== "ask";
    if (mode() === "ask" && !$("#questions").children.length) loadTemplate("quick");
    if (S.last && S.source === "photo" && S.ready && !S.busy) analyzeOnce();
  }));

  const TEMPLATES = {
    quick: { label: "Quick check", q: [{ question: "Is there a person?", type: "yesno" }, { question: "How many people are there?", type: "count", min: 0, max: 10 }] },
    room: { label: "Place & time", q: [{ question: "Is it indoors or outdoors?", type: "choice", choices: "indoors, outdoors" }, { question: "Is it day or night?", type: "choice", choices: "day, night" }] },
    safety: { label: "Safety check", q: [{ question: "Is the person wearing a helmet?", type: "yesno" }, { question: "Is the floor clear?", type: "yesno" }, { question: "How many people are there?", type: "count", min: 0, max: 20 }] },
    shelf: { label: "Shop shelf", q: [{ question: "How full is the shelf?", type: "choice", choices: "empty, half full, full" }, { question: "How many products are visible?", type: "count", min: 0, max: 40 }] },
    doc: { label: "Document type", q: [{ question: "What kind of document is this?", type: "choice", choices: "receipt, letter, form, screenshot, poster, other" }] },
    pet: { label: "Pets", q: [{ question: "Which animal is this?", type: "choice", choices: "dog, cat, bird, other, none" }] },
    custom: { label: "Start empty", q: [{ question: "", type: "yesno" }] },
  };
  $("#templateSelect").innerHTML = Object.entries(TEMPLATES).map(([k, t]) => `<option value="${k}">${esc(t.label)}</option>`).join("");
  $("#templateSelect").addEventListener("change", (e) => loadTemplate(e.target.value));
  $("#addQuestion").addEventListener("click", () => addQuestion({ question: "", type: "yesno" }, true));

  function loadTemplate(key) { $("#questions").innerHTML = ""; TEMPLATES[key].q.forEach((q) => addQuestion(q)); }
  function addQuestion(q, focus) {
    const row = document.createElement("div"); row.className = "q-row";
    row.innerHTML = `
      <div class="q-top"><input type="text" class="q-text" placeholder="Type your question…" maxlength="120"><button class="ghost q-del" title="Remove">✕</button></div>
      <select class="q-type">
        <option value="yesno">Yes / No</option><option value="choice">Pick one answer</option>
        <option value="count">How many (a number)</option><option value="text">Short text (experimental)</option>
      </select>
      <input type="text" class="q-choices" placeholder="Possible answers, e.g. red, blue, green">
      <div class="q-opts q-range"><input type="number" class="q-min" min="0" max="50" placeholder="From"><input type="number" class="q-max" min="1" max="50" placeholder="To"></div>
      <span class="exp q-exp">Short text answers are often wrong with this small model.</span>`;
    row.querySelector(".q-text").value = q.question || "";
    row.querySelector(".q-type").value = q.type || "yesno";
    row.querySelector(".q-choices").value = q.choices || "";
    row.querySelector(".q-min").value = q.min ?? 0;
    row.querySelector(".q-max").value = q.max ?? 10;
    const sync = () => {
      const t = row.querySelector(".q-type").value;
      row.querySelector(".q-choices").hidden = t !== "choice";
      row.querySelector(".q-range").hidden = t !== "count";
      row.querySelector(".q-exp").hidden = t !== "text";
    };
    row.querySelector(".q-type").addEventListener("change", sync); sync();
    row.querySelector(".q-del").addEventListener("click", () => row.remove());
    $("#questions").appendChild(row);
    if (focus) row.querySelector(".q-text").focus();
  }
  function readQuestions() {
    return $$(".q-row").map((r) => ({
      question: r.querySelector(".q-text").value.trim(), type: r.querySelector(".q-type").value,
      choices: r.querySelector(".q-choices").value, min: +r.querySelector(".q-min").value || 0, max: +r.querySelector(".q-max").value || 10,
    })).filter((q) => q.question);
  }

  /* ---------------- settings ---------------- */
  const confLabel = (v) => (v < 0.25 ? "Show more (less sure)" : v < 0.45 ? "Balanced" : v < 0.65 ? "Only fairly sure" : "Only very sure");
  $("#conf").addEventListener("input", (e) => ($("#confVal").textContent = T(confLabel(+e.target.value))));
  ["#showBoxes", "#showMasks", "#showText"].forEach((s) => $(s).addEventListener("change", () => drawOverlay()));
  function settings() {
    return { language: $("#language").value, conf: +$("#conf").value, text_conf: Math.max(0.1, +$("#conf").value - 0.1), keywords: $("#keywords").value };
  }

  /* ---------------- capture & analyze ---------------- */
  function frameSize() {
    if (S.source === "photo") return [photo.naturalWidth, photo.naturalHeight];
    return [video.videoWidth, video.videoHeight];
  }
  function grabFrame() {
    const [w, h] = frameSize(); if (!w || !h) return null;
    const k = Math.min(1, MAX_SIDE / Math.max(w, h));
    const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext("2d").drawImage(S.source === "photo" ? photo : video, 0, 0, c.width, c.height);
    return { canvas: c, dataUrl: c.toDataURL("image/jpeg", 0.88), w, h };
  }
  function thumb(canvas) {
    const t = document.createElement("canvas"); t.width = 160; t.height = Math.round(160 * canvas.height / canvas.width);
    t.getContext("2d").drawImage(canvas, 0, 0, t.width, t.height); return t.toDataURL("image/jpeg", 0.6);
  }

  async function analyzeOnce(opts = {}) {
    if (!S.ready) return toast("The model is still loading. One moment…");
    if (!S.source) return toast("First pick a photo, camera, screen or video.");
    if (S.busy) return;
    const m = mode();
    const questions = m === "ask" ? readQuestions() : null;
    if (m === "ask" && !questions.length) return toast("Add at least one question.");
    if (m === "find" && !$("#keywords").value.trim()) { toast("Type what to look for, e.g. phone, cup"); $("#keywords").focus(); return; }
    const frame = grabFrame(); if (!frame) return toast("No picture yet. Wait a second and try again.");
    S.busy = true; $("#busy").hidden = false; updateButtons();
    try {
      const r = await fetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: frame.dataUrl, mode: m, settings: settings(), questions }),
      });
      const out = await r.json();
      if (!r.ok || out.error) throw new Error(out.error || "Analysis failed");
      const result = m === "find" ? filterFind(out.result, $("#keywords").value) : out.result;
      const entry = { result, raw: out.result, mode: m, ms: out.ms, at: Date.now(), videoTime: S.source === "video" ? video.currentTime : null, questions, size: [frame.w, frame.h] };
      S.lastFrame = frame.dataUrl;
      showResult(entry);
      $("#metaText").textContent = T("Took {s} s · {t}", { s: (out.ms / 1000).toFixed(1), t: new Date().toLocaleTimeString() });
      if (S.live || S.scanning || opts.log) addTimeline(entry, thumb(frame.canvas));
      return entry;
    } catch (e) {
      toast(e.message, true, 4500);
      if (S.live) stopLive();
    } finally {
      S.busy = false; $("#busy").hidden = true; updateButtons();
    }
  }

  // "Look for something": keep only matching objects/text, and remember what was not found
  function filterFind(r, kw) {
    const words = kw.split(",").map((w) => w.trim().toLowerCase()).filter(Boolean);
    const match = (name) => { const n = (name || "").toLowerCase(); return words.find((w) => n.includes(w) || (n && w.includes(n))); };
    const objects = (r.objects || []).filter((o) => match(o.name));
    const regions = (r.regions || []).filter((o) => match(o.name));
    const text = (r.text || []).filter((t) => match(t.string));
    const found = new Set([...objects, ...regions].map((o) => match(o.name)).concat(text.map((t) => match(t.string))));
    return { ...r, objects, regions, text, scene: undefined, relations: [], events: [], reasoning: undefined,
      _find: { found: words.filter((w) => found.has(w)), missing: words.filter((w) => !found.has(w)) } };
  }

  /* ---------------- live & scan ---------------- */
  async function startLive() {
    if (S.live) return;
    S.live = true; $("#liveBadge").hidden = false; $("#liveBtn").classList.add("on"); $("#liveBtn").textContent = "■ Stop live";
    if (S.source === "video" && video.paused) video.play().catch(() => {});
    updateButtons();
    while (S.live) {
      const t0 = performance.now();
      const entry = await analyzeOnce();
      if (entry && $("#speakLive").checked) speak(summarize(entry), true);
      if (S.source === "video" && video.ended) break;
      const wait = (+$("#interval").value) * 1000 - (performance.now() - t0);
      if (wait > 0) await sleep(wait);
    }
    stopLive();
  }
  function stopLive() {
    S.live = false; $("#liveBadge").hidden = true;
    $("#liveBtn").classList.remove("on"); $("#liveBtn").textContent = "▶ Start live"; updateButtons();
  }
  $("#liveBtn").addEventListener("click", () => (S.live ? stopLive() : startLive()));

  async function scanVideo() {
    if (S.scanning) { S.scanning = false; return; }
    const step = +$("#scanStep").value, dur = video.duration;
    if (!isFinite(dur) || !dur) return toast("This video can't be scanned (unknown length).");
    S.scanning = true; video.pause(); $("#scanProgress").hidden = false; $("#scanBtn").textContent = "■ Stop scan"; updateButtons();
    switchTab("timeline");
    for (let t = 0; t <= dur && S.scanning; t += step) {
      await seek(Math.min(t, dur - 0.05));
      await analyzeOnce();
      $("#scanBar").style.width = pct(Math.min(1, (t + step) / dur));
    }
    S.scanning = false; $("#scanBtn").textContent = "🎞️ Scan whole video"; updateButtons();
    setTimeout(() => ($("#scanProgress").hidden = true), 800);
    toast("Scan finished. Click any moment in the Timeline to jump there.");
  }
  function seek(t) {
    return new Promise((res) => { const on = () => { video.removeEventListener("seeked", on); res(); }; video.addEventListener("seeked", on); video.currentTime = t; });
  }
  $("#scanBtn").addEventListener("click", scanVideo);
  $("#runBtn").addEventListener("click", () => analyzeOnce({ log: S.source !== "photo" }));

  function updateButtons() {
    const has = !!S.source, streamLike = ["camera", "screen", "video"].includes(S.source);
    $("#runBtn").disabled = !S.ready || !has || S.busy || S.live || S.scanning;
    $("#liveBtn").hidden = !streamLike; $("#liveBtn").disabled = !S.ready || S.scanning;
    $("#scanBtn").hidden = S.source !== "video"; $("#scanBtn").disabled = !S.ready || S.live;
    $("#snapBtn").disabled = !has;
  }

  /* ---------------- overlay drawing ---------------- */
  function fitOverlay() {
    const [w, h] = frameSize(); if (!w) return;
    overlay.width = w; overlay.height = h; drawOverlay();
  }
  video.addEventListener("loadedmetadata", fitOverlay);
  video.addEventListener("resize", fitOverlay);
  function clearOverlay() { ctx.clearRect(0, 0, overlay.width, overlay.height); }

  function polygons(mask) {
    if (!Array.isArray(mask) || !mask.length) return [];
    return Array.isArray(mask[0]) ? mask : [mask];
  }
  function drawOverlay() {
    clearOverlay();
    const r = S.last?.result; if (!r) return;
    const W = overlay.width, H = overlay.height, sx = W / 1000, sy = H / 1000;
    const lw = Math.max(2, Math.round(Math.max(W, H) / 400)), fs = Math.max(13, Math.round(Math.max(W, H) / 55));
    ctx.lineJoin = "round"; ctx.font = `600 ${fs}px Segoe UI, system-ui, sans-serif`;
    (r.objects || []).forEach((o, i) => {
      const col = COLORS[i % COLORS.length], hi = S.highlight === i, dim = S.highlight != null && !hi;
      ctx.globalAlpha = dim ? 0.25 : 1;
      if ($("#showMasks").checked) {
        polygons(o.mask).forEach((p) => {
          if (p.length < 6) return;
          ctx.beginPath(); for (let k = 0; k < p.length; k += 2) ctx.lineTo(p[k] * sx, p[k + 1] * sy); ctx.closePath();
          ctx.fillStyle = col + (hi ? "66" : "33"); ctx.fill();
          ctx.strokeStyle = col; ctx.lineWidth = lw * 0.75; ctx.stroke();
        });
      }
      if (o.bbox && $("#showBoxes").checked) {
        const [x1, y1, x2, y2] = o.bbox, x = x1 * sx, y = y1 * sy;
        ctx.strokeStyle = col; ctx.lineWidth = hi ? lw * 1.8 : lw; ctx.strokeRect(x, y, (x2 - x1) * sx, (y2 - y1) * sy);
        const label = `${o.name || "object"}${o.score != null ? " " + pct(o.score) : ""}`;
        const tw = ctx.measureText(label).width + 12, ly = y > fs + 8 ? y - fs - 8 : y;
        ctx.fillStyle = col; ctx.fillRect(x, ly, tw, fs + 8);
        ctx.fillStyle = "#111"; ctx.fillText(label, x + 6, ly + fs + 1);
      }
    });
    ctx.globalAlpha = 1;
    if ($("#showText").checked) {
      (r.text || []).forEach((t) => {
        if (!t.bbox) return;
        const [x1, y1, x2, y2] = t.bbox, x = x1 * sx, y = y1 * sy;
        ctx.setLineDash([lw * 3, lw * 2]); ctx.strokeStyle = "#4fb3ff"; ctx.lineWidth = lw; ctx.strokeRect(x, y, (x2 - x1) * sx, (y2 - y1) * sy); ctx.setLineDash([]);
        const tw = ctx.measureText(t.string).width + 12, ty = Math.min(H - fs - 8, y2 * sy + 4);
        ctx.fillStyle = "rgba(10,30,50,.85)"; ctx.fillRect(x, ty, tw, fs + 8);
        ctx.fillStyle = "#bfe3ff"; ctx.fillText(t.string, x + 6, ty + fs + 1);
      });
    }
  }

  /* ---------------- results panel ---------------- */
  function showResult(entry) {
    S.last = entry;
    const [w, h] = entry.size || frameSize();
    if (w && (overlay.width !== w || overlay.height !== h)) { overlay.width = w; overlay.height = h; }
    drawOverlay();
    renderSummary(entry); renderAnswers(entry);
    $("#json").textContent = JSON.stringify(entry.raw || entry.result, null, 2);
    if (entry.mode === "ask") switchTab("answers");
    else if (!S.scanning && !document.querySelector(".tab.active[data-tab=timeline]")) switchTab("summary");
    checkAlerts(entry);
  }

  function summarize(entry) {
    const r = entry.result, parts = [], sep = ", ";
    // in Arabic, keep each English list as one left-to-right block (Unicode isolate)
    const iso = (x) => (window.I18N?.lang === "ar" ? `⁨${x}⁩` : x);
    if (r.form) {
      for (const [q, a] of Object.entries(r.form)) parts.push(`${q} ${a.value == null ? T("Not sure") : a.value}.`);
      return parts.join(" ");
    }
    if (r._find) {
      const f = r._find, names = [...new Set((r.objects || []).map((o) => o.name))];
      if (f.found.length) parts.push(T("Found: {x}.", { x: iso((names.length ? names : f.found).join(sep)) }));
      if (f.missing.length) parts.push(T("Not found: {x}.", { x: iso(f.missing.join(sep)) }));
      return parts.join(" ");
    }
    const names = {};
    (r.objects || []).forEach((o) => { if (o.name) names[o.name] = (names[o.name] || 0) + 1; });
    (r.regions || []).forEach((o) => { if (o.name && !names[o.name]) names[o.name] = 1; });
    const list = Object.entries(names).map(([n, c]) => (c > 1 ? `${c} × ${n}` : n));
    if (list.length) parts.push(T("I can see {x}.", { x: iso(list.slice(0, 8).join(sep)) }));
    const texts = (r.text || []).map((t) => t.string).filter(Boolean);
    if (texts.length) parts.push(T("Text: {x}.", { x: iso(`"${texts.slice(0, 6).join('", "')}"`) }));
    if (r.scene && Object.keys(r.scene).length) parts.push(T("Scene: {x}.", { x: iso(Object.entries(r.scene).map(([k, v]) => `${k} ${fmt(v)}`).join(sep)) }));
    if (!parts.length) parts.push(T(entry.mode === "find" ? "I couldn't find what you asked for." : "I couldn't find anything clear. Try a sharper image or lower “How sure it must be”."));
    return parts.join(" ");
  }
  const fmt = (v) => (v && typeof v === "object" ? Object.entries(v).map(([k, x]) => `${k}: ${fmt(x)}`).join(", ") : String(v));

  function renderSummary(entry) {
    const r = entry.result;
    $("#summaryEmpty").hidden = true; $("#summary").hidden = false;
    $("#sayText").textContent = summarize(entry);
    const scene = r.scene || {};
    $("#sceneCard").hidden = !Object.keys(scene).length;
    $("#sceneBody").innerHTML = `<div class="kv">${Object.entries(scene).map(([k, v]) => `<span class="chip"><span class="k">${esc(k)}</span><b>${esc(fmt(v))}</b></span>`).join("")}</div>`;

    const objs = r.objects || [], regions = r.regions || [];
    $("#objectsCard").hidden = !objs.length && !regions.length;
    $("#objCount").textContent = objs.length ? `(${objs.length})` : "";
    $("#objList").innerHTML = objs.map((o, i) => `
      <li data-i="${i}"><span class="sw" style="background:${COLORS[i % COLORS.length]}"></span>
        <span>${esc(o.name || "object")}${o.position ? ` <span class="desc">${esc(o.position)}${o.description ? " · " + esc(fmt(o.description)) : ""}</span>` : ""}</span>
        <span class="score">${o.score != null ? pct(o.score) : ""}<span class="meter"><i style="width:${pct(o.score)}"></i></span></span></li>`).join("")
      + regions.map((o) => `<li><span class="sw" style="background:#4a5266"></span><span>${esc(o.name || "area")} <span class="desc">${esc(o.position || "")} ${T("(area, no box)")}</span></span><span></span></li>`).join("");
    $$("#objList li[data-i]").forEach((li) => {
      li.addEventListener("mouseenter", () => { S.highlight = +li.dataset.i; drawOverlay(); });
      li.addEventListener("mouseleave", () => { S.highlight = null; drawOverlay(); });
    });

    const texts = r.text || [];
    $("#textCard").hidden = !texts.length;
    $("#textList").innerHTML = texts.map((t) => `<li><span>${esc(t.string)}</span><span class="score">${t.score != null ? pct(t.score) : ""}</span></li>`).join("");

    const rel = [...(r.relations || []), ...(r.events || [])];
    $("#relCard").hidden = !rel.length;
    $("#relList").innerHTML = rel.map((x) => `<li>• ${esc(typeof x === "string" ? x : fmt(x))}</li>`).join("");

    $("#whyCard").hidden = !r.reasoning;
    $("#whyText").textContent = (r.reasoning || "").split("|").map((s) => s.trim()).filter((s) => !s.startsWith("lang:")).join(" · ");
  }

  const yn = (v) => (v === "yes" || v === "no" ? T(v) : v);
  function renderAnswers(entry) {
    const form = entry.result.form;
    $("#answersEmpty").hidden = !!form;
    if (!form) { $("#answers").innerHTML = ""; return; }
    $("#answers").innerHTML = Object.entries(form).map(([q, a]) => {
      const probs = a.probabilities ? Object.entries(a.probabilities).sort((x, y) => y[1] - x[1]) : null;
      const best = probs?.find(([k]) => k !== "-");
      const unsure = a.value == null;
      const head = unsure
        ? `<div class="a unsure">${T("Not sure")}${best ? ` · ${T("best guess")}: <b>${esc(best[0])}</b> (${pct(best[1])})` : ""}</div>`
        : `<div class="a">${esc(yn(a.value))}</div>`;
      const bars = probs ? `<div class="bars">${probs.slice(0, 8).map(([k, p]) => `
          <div class="row ${k === "-" ? "unsure" : ""}"><span>${k === "-" ? T("not sure") : esc(yn(k))}</span><span class="track"><i style="width:${pct(p)}"></i></span><span>${pct(p)}</span></div>`).join("")}</div>`
        : `<small class="note">${T("Confidence {p}. Short text answers are experimental.", { p: pct(a.probability) })}</small>`;
      return `<div class="answer"><div class="q">${esc(q)}</div>${head}${bars}</div>`;
    }).join("");
  }

  /* ---------------- timeline ---------------- */
  function addTimeline(entry, img) {
    entry.thumb = img; entry.summary = summarize(entry);
    S.timeline.push(entry); if (S.timeline.length > 500) S.timeline.shift();
    renderTimeline();
  }
  function timeLabel(e) {
    if (e.videoTime != null) { const t = Math.floor(e.videoTime); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; }
    return new Date(e.at).toLocaleTimeString();
  }
  function renderTimeline() {
    $("#tlEmpty").hidden = S.timeline.length > 0;
    $("#tlCount").textContent = S.timeline.length ? `(${S.timeline.length})` : "";
    $("#timeline").innerHTML = S.timeline.slice().reverse().map((e, i) => `
      <li data-i="${S.timeline.length - 1 - i}" class="${e.alert ? "alert" : ""}"><img src="${e.thumb}" alt="">
        <div><div class="t">${timeLabel(e)}${e.alert ? " · 🔔 " + esc(e.alert) : ""}</div><div class="s">${esc(e.summary)}</div></div></li>`).join("");
    $$("#timeline li").forEach((li) => li.addEventListener("click", async () => {
      const e = S.timeline[+li.dataset.i];
      if (e.videoTime != null && S.source === "video") { video.pause(); await seek(e.videoTime); }
      S.lastFrame = null; // the chat will grab the frame now on screen
      showResult({ ...e, _replay: true }); switchTab("summary");
    }));
  }
  function download(name, text, type) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  $("#exportJsonl").addEventListener("click", () => {
    if (!S.timeline.length) return toast("Nothing in the timeline yet.");
    download(`mirage-lens-${stamp()}.jsonl`, S.timeline.map((e) => JSON.stringify({ time: timeLabel(e), at: new Date(e.at).toISOString(), video_time: e.videoTime, mode: e.mode, alert: e.alert || null, summary: e.summary, result: e.result })).join("\n"), "application/json");
  });
  $("#exportCsv").addEventListener("click", () => {
    if (!S.timeline.length) return toast("Nothing in the timeline yet.");
    const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
    const rows = [["time", "mode", "objects", "text", "answers", "alert", "summary"].join(",")].concat(S.timeline.map((e) => [
      timeLabel(e), e.mode, (e.result.objects || []).map((o) => o.name).join("; "), (e.result.text || []).map((t) => t.string).join("; "),
      e.result.form ? Object.entries(e.result.form).map(([k, a]) => `${k}: ${a.value ?? "not sure"}`).join("; ") : "", e.alert || "", e.summary,
    ].map(q).join(",")));
    download(`mirage-lens-${stamp()}.csv`, "﻿" + rows.join("\n"), "text/csv");
  });
  $("#clearTl").addEventListener("click", () => { S.timeline = []; renderTimeline(); });
  $("#copyJson").addEventListener("click", async () => { await navigator.clipboard.writeText($("#json").textContent); toast("Copied"); });
  $("#downloadJson").addEventListener("click", () => download(`mirage-lens-${stamp()}.json`, $("#json").textContent, "application/json"));

  /* ---------------- alerts, speech, snapshot ---------------- */
  function checkAlerts(entry) {
    if (entry._replay) return;
    const words = $("#alertWords").value.split(",").map((w) => w.trim().toLowerCase()).filter(Boolean);
    if (!words.length) return;
    const r = entry.result;
    const hay = [...(r.objects || []).map((o) => o.name), ...(r.regions || []).map((o) => o.name), ...(r.text || []).map((t) => t.string)].join(" | ").toLowerCase();
    const hit = words.find((w) => hay.includes(w));
    if (hit) { entry.alert = hit; toast(T("🔔 Seen: {w}", { w: hit }), true, 4000); beep(); }
  }
  let audioCtx;
  function beep() {
    try {
      audioCtx = audioCtx || new AudioContext();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = 880; g.gain.setValueAtTime(0.15, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
      o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.4);
    } catch {}
  }
  function speak(text, skipIfBusy) {
    if (!("speechSynthesis" in window)) return toast("Reading aloud isn't supported in this browser.");
    if (skipIfBusy && speechSynthesis.speaking) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = window.I18N?.lang === "ar" ? "ar" : $("#language").value; speechSynthesis.speak(u);
  }
  $("#speakBtn").addEventListener("click", () => speak($("#sayText").textContent));

  $("#snapBtn").addEventListener("click", () => {
    const [w, h] = frameSize(); if (!w) return;
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
    g.drawImage(S.source === "photo" ? photo : video, 0, 0, w, h); g.drawImage(overlay, 0, 0, w, h);
    c.toBlob((b) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `mirage-lens-${stamp()}.png`; a.click(); });
  });

  /* ---------------- tabs, help, keys ---------------- */
  function switchTab(name) {
    $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
    $$(".tabpane").forEach((p) => p.classList.toggle("active", p.id === "tab-" + name));
  }
  $$(".tab").forEach((t) => t.addEventListener("click", () => switchTab(t.dataset.tab)));
  $("#helpBtn").addEventListener("click", () => $("#help").showModal());
  const params = new URLSearchParams(location.search);
  if (!localStorage.getItem("ml-seen-help") && !params.has("example")) { $("#help").showModal(); localStorage.setItem("ml-seen-help", "1"); }
  window.addEventListener("keydown", (e) => {
    if (e.code !== "Space" || e.target.closest("input, select, textarea, button, video") || $("#help").open) return;
    e.preventDefault(); if (!$("#runBtn").disabled) $("#runBtn").click();
  });

  // bridge for chat.js
  window.MirageLens = {
    state: S, summarize, timeLabel, switchTab, toast, esc,
    frame: () => S.lastFrame || (S.source ? grabFrame()?.dataUrl : null),
    onResult: [],
  };
  const _show = showResult;
  showResult = (entry) => { _show(entry); window.MirageLens.onResult.forEach((f) => f(entry)); };

  // language switch: redraw everything built from code
  window.addEventListener("langchange", () => {
    $("#confVal").textContent = T(confLabel(+$("#conf").value));
    if (S.last) { renderSummary(S.last); renderAnswers(S.last); }
    S.timeline.forEach((e) => (e.summary = summarize(e)));
    renderTimeline();
  });

  pollStatus(); updateButtons();
})();
