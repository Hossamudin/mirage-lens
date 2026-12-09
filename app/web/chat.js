/* Mirage Lens: optional AI Chat (OpenRouter or any OpenAI-compatible provider).
   The local server keeps the API key. This page only talks to /api/llm/* and /api/chat. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const ML = window.MirageLens;
  const { esc, toast } = ML;
  const T = (s, v) => (window.I18N ? window.I18N.t(s, v) : s);

  const AI = { cfg: null, models: [], modelsLoaded: false, history: [], streaming: false, controller: null };

  /* ---------------- config ---------------- */
  async function api(path, body) {
    const r = await fetch(path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);
    return j;
  }
  async function loadConfig() {
    AI.cfg = await api("/api/llm/config");
    renderConfig();
  }
  const needsKey = () => AI.cfg.provider === "openrouter" && !AI.cfg.has_key;
  const currentModel = () => AI.models.find((m) => m.id === AI.cfg?.model);

  function renderConfig() {
    const c = AI.cfg; if (!c) return;
    $("#chatSetup").hidden = !needsKey();
    $("#providerName").textContent = c.provider === "openrouter" ? "OpenRouter" : c.base_url;
    $("#modelName").textContent = currentModel()?.name || c.model;
    const m = currentModel();
    $("#modelBadges").innerHTML = m ? badges(m, true) : "";
    // dialog
    $$("input[name=provider]").forEach((r) => (r.checked = r.value === c.provider));
    $("#customUrlRow").hidden = c.provider !== "custom";
    $("#baseUrl").value = c.provider === "custom" ? c.base_url : "";
    $("#keyState").textContent = c.has_key ? T("· saved ({k})", { k: c.key_hint }) : T("· none saved");
    $("#removeKey").disabled = !c.has_key;
    $("#keyNote").hidden = c.provider !== "openrouter";
    $("#answerLang").value = c.answer_language || "auto";
    $("#fFree").closest("label").hidden = c.provider !== "openrouter";
    renderContext();
  }
  function badges(m, short) {
    const out = [];
    if (AI.cfg.provider === "openrouter") out.push(m.free ? `<span class="badge free">${T("FREE")}</span>` : `<span class="badge paid">${T("PAID")}</span>`);
    if (m.vision) out.push(`<span class="badge vision">👁${short ? "" : " " + T("PICTURES")}</span>`);
    if (!short && m.context) out.push(`<span class="badge">${m.context >= 1e6 ? (m.context / 1e6).toFixed(1).replace(".0", "") + "M" : Math.round(m.context / 1000) + "K"} ${T("context")}</span>`);
    return out.join("");
  }

  async function loadModels(force) {
    if (AI.modelsLoaded && !force) return;
    $("#modelList").innerHTML = `<div class="placeholder">${T("Loading models…")}</div>`;
    try {
      AI.models = (await api("/api/llm/models")).models || [];
      AI.modelsLoaded = true;
    } catch (e) {
      $("#modelList").innerHTML = `<div class="placeholder">${esc(e.message)}</div>`;
      return;
    }
    renderModels(); renderConfig();
  }
  function renderModels() {
    const q = $("#modelSearch").value.trim().toLowerCase();
    const freeOnly = $("#fFree").checked && AI.cfg.provider === "openrouter", vis = $("#fVision").checked;
    const list = AI.models.filter((m) => (!freeOnly || m.free) && (!vis || m.vision) && (!q || (m.name + " " + m.id).toLowerCase().includes(q)));
    $("#modelCount").textContent = T("· {n} shown", { n: list.length });
    $("#modelList").innerHTML = list.length ? list.slice(0, 300).map((m) => `
      <button class="model-item ${m.id === AI.cfg.model ? "selected" : ""}" data-id="${esc(m.id)}">
        <span class="top"><b>${esc(m.name)}</b>${badges(m)}</span>
        <span class="id">${esc(m.id)}</span>
        ${m.description ? `<span class="d">${esc(m.description)}</span>` : ""}
      </button>`).join("") : `<div class="placeholder">${T("No models match.")}</div>`;
    $$(".model-item").forEach((b) => b.addEventListener("click", () => chooseModel(b.dataset.id)));
  }
  async function chooseModel(id) {
    AI.cfg = await api("/api/llm/config", { model: id });
    renderModels(); renderConfig();
    toast(T("Model: {m}", { m: currentModel()?.name || id }));
  }

  /* ---------------- settings dialog ---------------- */
  function openSettings() { $("#aiDialog").showModal(); loadModels(); }
  $("#aiSettingsBtn").addEventListener("click", openSettings);
  $("#modelChip").addEventListener("click", openSettings);
  $("#setupOther").addEventListener("click", () => { openSettings(); $("input[name=provider][value=custom]").click(); });
  $("#aiClose").addEventListener("click", () => $("#aiDialog").close());
  $("#modelSearch").addEventListener("input", renderModels);
  $("#fFree").addEventListener("change", renderModels);
  $("#fVision").addEventListener("change", renderModels);
  $("#refreshModels").addEventListener("click", () => loadModels(true));
  $("#useCustomModel").addEventListener("click", () => { const v = $("#customModel").value.trim(); if (v) chooseModel(v); });
  $("#answerLang").addEventListener("change", async (e) => { AI.cfg = await api("/api/llm/config", { answer_language: e.target.value }); });

  $$("input[name=provider]").forEach((r) => r.addEventListener("change", async () => {
    if (r.value === "openrouter") {
      AI.cfg = await api("/api/llm/config", { base_url: "" }); AI.modelsLoaded = false; renderConfig(); loadModels(true);
    } else {
      $("#customUrlRow").hidden = false; $("#baseUrl").focus();
    }
  }));
  $("#saveUrl").addEventListener("click", async () => {
    const url = $("#baseUrl").value.trim();
    if (!url) return toast("Type the address, e.g. http://localhost:11434/v1");
    try { AI.cfg = await api("/api/llm/config", { base_url: url }); AI.modelsLoaded = false; renderConfig(); loadModels(true); toast("Provider saved"); }
    catch (e) { toast(e.message, true); }
  });
  async function saveKey(value) {
    if (!value) return toast("Paste your key first.");
    AI.cfg = await api("/api/llm/config", { api_key: value });
    renderConfig();
    const t = await api("/api/llm/test", {});
    if (t.ok) toast("✓ Key works. You can chat now.");
    else toast(t.error, true, 6000);
    loadModels(true);
  }
  $("#saveKey").addEventListener("click", async () => { await saveKey($("#apiKey").value.trim()); $("#apiKey").value = ""; });
  $("#setupSave").addEventListener("click", async () => { await saveKey($("#setupKey").value.trim()); $("#setupKey").value = ""; });
  $("#setupKey").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#setupSave").click(); });
  $("#testKey").addEventListener("click", async () => {
    const t = await api("/api/llm/test", {});
    toast(t.ok ? `${T("✓ Works")}${t.label ? ": " + t.label : ""}${t.free_tier ? " " + T("(free tier)") : ""}` : t.error, !t.ok, 5000);
  });
  $("#removeKey").addEventListener("click", async () => {
    if (!confirm(T("Delete the saved API key from this computer?"))) return;
    AI.cfg = await api("/api/llm/config", { clear_key: true }); renderConfig(); toast("Key removed");
  });

  /* ---------------- context ---------------- */
  function renderContext() {
    const S = ML.state, last = S.last;
    $("#ctxResultInfo").textContent = last ? `(${new Date(last.at).toLocaleTimeString()})` : T("(none yet)");
    $("#ctxResult").disabled = !last;
    const m = currentModel(), canSee = m ? m.vision : true; // unknown models: let the user try
    const hasPic = !!(S.source || S.lastFrame);
    $("#ctxImage").disabled = !canSee || !hasPic;
    $("#ctxImageWrap").classList.toggle("disabled", !canSee || !hasPic);
    if (!canSee) $("#ctxImage").checked = false;
    $("#ctxImageLabel").textContent = T(!canSee ? "Picture (this model can't see; pick one with 👁)" : "Send the picture too");
    $("#ctxTimelineWrap").hidden = !S.timeline.length;
    $("#ctxTlN").textContent = S.timeline.length;
    renderPrompts();
  }
  ML.onResult.push(() => renderContext());

  function renderPrompts() {
    const S = ML.state, p = [];
    if (S.last) p.push("Explain what it found in simple words", "Is anything unsafe or unusual here?", "Write a short social media caption for this");
    if (S.last?.result?.text?.length) p.push("Translate the text it found into Arabic");
    if (S.last?.result?.form) p.push("Explain these answers. How sure is it?");
    if (S.timeline.length > 1) p.push("Summarize what happened over time");
    if (!p.length) p.push("What can you help me with?");
    $("#quickPrompts").innerHTML = p.map((t) => `<button type="button">${esc(T(t))}</button>`).join("");
    $$("#quickPrompts button").forEach((b) => b.addEventListener("click", () => send(b.textContent)));
  }

  function resultForAI(entry) {
    // drop masks (large) and UI-only fields
    return JSON.stringify(entry.raw || entry.result, (k, v) => (k === "mask" || k === "_find" ? undefined : v));
  }
  function systemPrompt() {
    const S = ML.state, lang = AI.cfg.answer_language || "auto", parts = [];
    parts.push(
      "You are the friendly assistant inside Mirage Lens, a free community app. A small on-device vision model called Mirage looked at the user's photo, camera, screen or video and produced the results below. Help the user understand them and answer their questions.",
      "Rules:",
      "- Use simple, clear language for non-technical people. Be concise; use short lists when helpful.",
      "- Mirage is small and can be wrong; 'score' is its confidence (0-1). Say when something is uncertain.",
      "- Boxes are [x1, y1, x2, y2] on a 0-1000 grid of the image. Describe positions in words (left, top right…), not numbers, unless asked.",
      "- Form answers: 'value' null means Mirage was not sure; 'probabilities' shows its guesses ('-' = not sure).",
      "- If a picture is attached, trust the picture over the results when they disagree, and mention it.",
      "- If the answer is not in the results or the picture, say you can't tell. Never invent details.",
      lang === "auto" ? "- Reply in the same language the user writes in (for example Arabic if they write Arabic)." : `- Always reply in ${lang}.`,
    );
    if ($("#ctxResult").checked && S.last) {
      const when = S.last.videoTime != null ? `video time ${ML.timeLabel(S.last)}` : new Date(S.last.at).toLocaleTimeString();
      parts.push(`\nLatest Mirage result (mode: ${S.last.mode}, ${when}):\n${resultForAI(S.last)}`);
      if (S.last.result?._find) parts.push(`The user asked Mirage to look for: ${[...S.last.result._find.found, ...S.last.result._find.missing].join(", ")}. Found: ${S.last.result._find.found.join(", ") || "none"}.`);
    } else if (!S.last) parts.push("\nNo Mirage result yet.");
    if (!$("#ctxTimelineWrap").hidden && $("#ctxTimeline").checked) {
      parts.push(`\nTimeline of earlier checks (oldest first):\n` + S.timeline.slice(-80).map((e) => `${ML.timeLabel(e)}: ${e.summary}`).join("\n"));
    }
    return parts.join("\n");
  }

  /* ---------------- chat ---------------- */
  function md(text) {
    // tiny safe markdown: escape first, then format
    let h = esc(text);
    const blocks = [];
    h = h.replace(/```[\w-]*\n?([\s\S]*?)```/g, (_, c) => { blocks.push(`<pre><code>${c}</code></pre>`); return `\u0000${blocks.length - 1}\u0000`; });
    h = h.replace(/`([^`\n]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>")
      .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>")
      .replace(/^#{1,6}\s+(.+)$/gm, "<h4>$1</h4>");
    const lines = h.split("\n"), out = [];
    let list = null;
    for (const line of lines) {
      const ul = line.match(/^\s*[-*•]\s+(.*)/), ol = line.match(/^\s*\d+[.)]\s+(.*)/);
      const kind = ul ? "ul" : ol ? "ol" : null;
      if (kind) {
        if (list !== kind) { if (list) out.push(`</${list}>`); out.push(`<${kind}>`); list = kind; }
        out.push(`<li>${(ul || ol)[1]}</li>`);
      } else {
        if (list) { out.push(`</${list}>`); list = null; }
        out.push(line.trim() ? (line.startsWith("<h4>") || line.startsWith("\u0000") ? line : `<p>${line}</p>`) : "");
      }
    }
    if (list) out.push(`</${list}>`);
    return out.join("").replace(/\u0000(\d+)\u0000/g, (_, i) => blocks[+i]);
  }
  function hello() {
    if ($("#chatLog").children.length) return;
    $("#chatLog").innerHTML = `<div class="chat-hello">${T("Ask anything about what Mirage saw.")}<br>${T("The AI gets the results, and the picture too if you tick it.")}</div>`;
  }
  function bubble(cls, html) {
    $(".chat-hello")?.remove();
    const d = document.createElement("div"); d.className = "msg " + cls; d.dir = "auto"; d.innerHTML = html;
    $("#chatLog").appendChild(d); $("#chatLog").scrollTop = $("#chatLog").scrollHeight;
    return d;
  }
  function setStreaming(on) {
    AI.streaming = on; $("#sendBtn").hidden = on; $("#stopBtn").hidden = !on; $("#chatText").disabled = on;
  }

  async function send(text) {
    text = (text || "").trim();
    if (!text || AI.streaming) return;
    if (!AI.cfg) await loadConfig();
    if (needsKey()) { toast(T("Add your free OpenRouter key first (it takes a minute)."), true, 4000); $("#setupKey").focus(); return; }
    ML.switchTab("chat");
    const S = ML.state;
    const withPic = $("#ctxImage").checked && !$("#ctxImage").disabled;
    const pic = withPic ? ML.frame() : null;
    const ctxBits = [];
    if ($("#ctxResult").checked && S.last) ctxBits.push(T("results"));
    if (pic) ctxBits.push(T("picture"));
    if (!$("#ctxTimelineWrap").hidden && $("#ctxTimeline").checked) ctxBits.push(T("timeline ({n})", { n: S.timeline.length }));
    bubble("user", `${esc(text)}${ctxBits.length ? `<span class="ctx">📎 ${ctxBits.join(" + ")}</span>` : ""}`);
    $("#chatText").value = ""; autosize();

    const userContent = pic ? [{ type: "text", text }, { type: "image_url", image_url: { url: pic } }] : text;
    const messages = [{ role: "system", content: systemPrompt() }, ...AI.history, { role: "user", content: userContent }];
    AI.history.push({ role: "user", content: text }); // keep history text-only (pictures are sent once)

    const out = bubble("ai typing", "");
    let answer = "", via = "", raf = 0;
    const paint = () => { raf = 0; out.innerHTML = md(answer) || ""; $("#chatLog").scrollTop = $("#chatLog").scrollHeight; };
    setStreaming(true);
    AI.controller = new AbortController();
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages, model: AI.cfg.model }), signal: AI.controller.signal });
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).error || `Chat failed (${r.status})`);
      const reader = r.body.getReader(), dec = new TextDecoder();
      let buf = "";
      outer: while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!line.startsWith("data:")) continue; // skips ": OPENROUTER PROCESSING" keep-alives
          const data = line.slice(5).trim();
          if (data === "[DONE]") break outer;
          let j; try { j = JSON.parse(data); } catch { continue; }
          if (j.error) throw new Error(typeof j.error === "string" ? j.error : j.error.message || "AI error");
          if (j.model) via = j.model;
          const delta = j.choices?.[0]?.delta?.content;
          if (delta) { answer += delta; if (!raf) raf = requestAnimationFrame(paint); }
        }
      }
      paint();
      if (!answer.trim()) throw new Error(T("The AI sent an empty answer. Try again or pick another model."));
      AI.history.push({ role: "assistant", content: answer });
      out.insertAdjacentHTML("beforeend", via ? `<span class="via">${esc(T("via {m}", { m: via }))}</span>` : "");
      if (AI.history.length > 24) AI.history = AI.history.slice(-24);
    } catch (e) {
      if (e.name === "AbortError") { paint(); out.insertAdjacentHTML("beforeend", `<span class="via">${T("stopped")}</span>`); if (answer) AI.history.push({ role: "assistant", content: answer }); }
      else { if (!answer) out.remove(); bubble("err", esc(e.message)); AI.history.pop(); }
    } finally {
      out.classList.remove("typing"); setStreaming(false); AI.controller = null; $("#chatText").focus();
    }
  }

  function autosize() { const t = $("#chatText"); t.style.height = "auto"; t.style.height = Math.min(140, t.scrollHeight) + "px"; }
  $("#chatText").addEventListener("input", autosize);
  $("#chatText").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send($("#chatText").value); } });
  $("#chatForm").addEventListener("submit", (e) => { e.preventDefault(); send($("#chatText").value); });
  $("#stopBtn").addEventListener("click", () => AI.controller?.abort());
  $("#newChat").addEventListener("click", () => { AI.history = []; $("#chatLog").innerHTML = ""; hello(); });
  $("#askAiBtn").addEventListener("click", () => { ML.switchTab("chat"); renderContext(); $("#chatText").focus(); });
  $$(".tab").forEach((t) => t.addEventListener("click", () => { if (t.dataset.tab === "chat") { renderContext(); if (!AI.modelsLoaded) loadModels(); } }));

  window.addEventListener("langchange", () => {
    renderConfig(); if (AI.modelsLoaded) renderModels();
    const h = $(".chat-hello"); if (h) { h.remove(); hello(); }
  });

  hello();
  loadConfig().then(() => loadModels()).catch(() => {});
})();
