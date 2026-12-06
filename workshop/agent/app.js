"use strict";
const C = window.DobbleCore,
  S = window.DobbleSymbols,
  $ = (id) => document.getElementById(id);
const clone = (x) => JSON.parse(JSON.stringify(x));
const PAGES = ["design", "train", "play", "research"];
const fields = ["games", "epsilon", "alpha", "seed"];
let connected = false,
  restoring = false,
  tourSeen = false,
  lockedMode = null;
let semanticEditing = false;
let guided = null,
  ownWorkspace = false,
  availableRuns = [],
  selectedPlayId = "",
  pendingTraining = null;
const P = globalThis.DobbleProtocol;
const NAMES = Object.fromEntries(C.CONDITIONS.map(([id, name]) => [id, name]));
const EXPLAIN = [
  "Grote afbeeldingen eerst.",
  "Kleine afbeeldingen eerst.",
  "Rij voor rij zoeken.",
  "Weinig geziene afbeeldingen eerst.",
  "Vaak geziene afbeeldingen eerst.",
  "Een willekeurige zoekvolgorde.",
];
const number = new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 1 });
let settings = { k: 8, overlap: 1, cards: 57 },
  design = { mode: "blocks", blocks: [], code: "" },
  current = null,
  agents = { A: null, B: null },
  prediction = "",
  worker = null,
  comparisonWorker = null,
  play = null,
  roundTimer = null,
  roundToken = 0,
  pageId = "design",
  keyboard = false;
const restoredLesson = new URLSearchParams(location.search).get("lesson") === "restored";
const starterDesign = () => ({mode:"blocks", blocks:C.defaults().filter(r=>["win","lose"].includes(r.id)), code:"if win:\n    punten += 3\n\nif lose:\n    punten -= 3"});
if (restoredLesson) {
  design = starterDesign();
  semanticEditing = true;
  $("rulesCode").value = design.code;
  $("prediction").closest("details").open = true;
}
function validRules(rules) {
  return (
    Array.isArray(rules) &&
    rules.length <= 200 &&
    rules.every(
      (r) =>
        r &&
        Object.hasOwn(NAMES, r.id) &&
        Number.isFinite(r.points) &&
        typeof r.enabled === "boolean",
    )
  );
}
function validDesign(d) {
  return (
    d &&
    ["blocks", "code"].includes(d.mode) &&
    validRules(d.blocks) &&
    typeof d.code === "string" &&
    d.code.length <= 30000
  );
}
function validAgent(a) {
  try {
    return !!(
      a &&
      a.params &&
      validRules(a.params.rules) &&
      C.config(a.params.k, a.params.overlap, a.params.cards) &&
      a.q &&
      typeof a.q === "object" &&
      Object.values(a.q).every(
        (v) => Array.isArray(v) && v.length === 6 && v.every(Number.isFinite),
      ) &&
      [a.evaluation, a.baseline].every(
        (v) =>
          v &&
          Number.isFinite(v.rate) &&
          v.rate >= 0 &&
          v.rate <= 1 &&
          Number.isInteger(v.n) &&
          v.n > 0 &&
          Array.isArray(v.choices) &&
          v.choices.length === 6 &&
          v.choices.every((n) => Number.isFinite(n) && n >= 0 && n <= 1),
      ) &&
      Array.isArray(a.series) &&
      a.series.every(
        (p) =>
          Number.isFinite(p.games) &&
          p.games > 0 &&
          Number.isFinite(p.rate) &&
          p.rate >= 0 &&
          p.rate <= 1,
      )
    );
  } catch {
    return false;
  }
}
function snapshot() {
  const trainingSettings = Object.fromEntries(
    fields.map((id) => [id, $(id).value]),
  );
  return clone({
    settings,
    design,
    current,
    agents,
    prediction,
    trainingSettings,
    tourSeen,
  });
}
function persist(extra = {}) {
  if (!connected || restoring) return;
  window.parent.dispatchEvent(
    new CustomEvent("agentchange", {
      detail: { snapshot: snapshot(), ...extra },
    }),
  );
}
function icon(id) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
    use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", "#" + id);
  svg.append(use);
  return svg;
}
function option(el, id, label) {
  const o = document.createElement("option");
  o.value = id;
  o.textContent = label;
  el.append(o);
}
function switchPage(id, focus = false) {
  if (!PAGES.includes(id)) return;
  if (pageId === "play" && id !== "play" && play && !play.finished) pauseGame();
  pageId = id;
  document.body.dataset.page = id;
  document.querySelectorAll(".page").forEach((p) => {
    p.hidden = p.id !== id;
    p.classList.toggle("active", p.id === id);
  });
  document.querySelectorAll("[data-tab]").forEach((a) => {
    const active = a.dataset.tab === id;
    a.classList.toggle("active", active);
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (id === "train") refreshTraining();
  if (id === "research") refreshResearch();

  if (focus) {
    $(id).querySelector("h1").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
window.addEventListener("keydown", () => (keyboard = true), { capture: true });
window.addEventListener("pointerdown", () => (keyboard = false), {
  capture: true,
});
function stopTraining(message, reason = "interrupted") {
  if (worker) {
    worker.onmessage = null;
    worker.onerror = null;
    worker.terminate();
  }
  worker = null;
  if (pendingTraining) {
    const t = pendingTraining;
    pendingTraining = null;
    persist({
      training: {
        ...t,
        status: reason,
        endedAt: new Date().toISOString(),
        durationMs: Math.round(performance.now() - t.tick),
      },
    });
  }
  $("trainBtn").disabled = false;
  $("stopBtn").disabled = true;
  if (message) $("trainStatus").textContent = message;
}
function refreshSettings() {
  const cfg = C.config(settings.k, settings.overlap);
  $("symbolsValue").value = cfg.k;
  $("overlapValue").replaceChildren();
  for (let i = 1; i <= Math.min(3, Math.floor(cfg.k / 3)); i++)
    option($("overlapValue"), i, i);
  $("overlapValue").value = cfg.overlap;
  $("cardsValue").replaceChildren();
  for (let i = 3; i <= cfg.cards; i += 2) option($("cardsValue"), i, i);
  $("cardsValue").value = settings.cards ?? cfg.cards;
  $("deckPreview").textContent =
    `Deze constructie levert ${cfg.cards} kaarten. Je speelt met twee even grote stapels en één middenkaart.`;
}
function setSetting(k, overlap, cards) {
  const capacity = C.config(k, overlap).capacity;
  cards = Math.min(capacity, cards ?? capacity);
  C.config(k, overlap, cards);
  settings = { k, overlap, cards };
  stopTraining("Kaarten gewijzigd. Train opnieuw.");
  stopRound();
  play = null;
  current = null;
  $("trainingProgress").value = 0;
  clearBoard();
  refreshSettings();
  refreshTraining();
  refreshResearch();
  persist();
}
for (let i = 3; i <= 12; i++) option($("symbolsValue"), i, i);
$("symbolsValue").onchange = () => {
  const k = Number($("symbolsValue").value);
  setSetting(k, Math.min(settings.overlap, Math.floor(k / 3)));
};
$("overlapValue").onchange = () =>
  setSetting(settings.k, Number($("overlapValue").value));
$("cardsValue").onchange = () =>
  setSetting(settings.k, settings.overlap, Number($("cardsValue").value));
function sourceSignature(mode = design.mode) {
  return mode === "code"
    ? design.code
    : JSON.stringify(
        design.blocks.map(({ id, points, enabled }) => ({
          id,
          points,
          enabled,
        })),
      );
}
function sourceChanged() {
  if (worker) stopTraining("Ontwerp gewijzigd. Start opnieuw.");
  persist();
  refreshTraining();
}
function renderRules() {
  const wrap = $("blockEditor");
  wrap.replaceChildren();
  $("ruleCount").textContent =
    `${design.blocks.length} ${design.blocks.length === 1 ? "blok" : "blokken"}`;
  if (!design.blocks.length) {
    const empty = document.createElement("div");
    empty.className = "block-empty";
    const text = document.createElement("p");
    text.textContent = "Voeg hieronder je eerste beloning toe.";
    empty.append(icon("icon-add"), text);
    wrap.append(empty);
    return;
  }
  design.blocks.forEach((r, i) => {
    const row = document.createElement("div");
    row.className = "rule";
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = r.enabled;
    check.setAttribute("aria-label", `Blok ${i + 1} inschakelen`);
    check.onchange = () => {
      r.enabled = check.checked;
      sourceChanged();
    };
    const when = document.createElement("span");
    when.className = "rule-label";
    when.textContent = "Als";
    const condition = document.createElement("select");
    condition.setAttribute("aria-label", `Voorwaarde blok ${i + 1}`);
    C.CONDITIONS.forEach(([id, name]) => option(condition, id, name));
    condition.value = r.id;
    condition.onchange = () => {
      r.id = condition.value;
      r.label = NAMES[r.id];
      sourceChanged();
    };
    const then = document.createElement("span");
    then.className = "rule-label";
    then.textContent = "Punten";
    const points = document.createElement("input");
    points.type = "number";
    points.value = r.points;
    points.step = ".5";
    points.min = "-1000000";
    points.max = "1000000";
    points.setAttribute("aria-label", `Punten blok ${i + 1}`);
    points.onchange = () => {
      if (!points.validity.valid) {
        points.reportValidity();
        return;
      }
      r.points = Number(points.value) || 0;
      sourceChanged();
    };
    const del = document.createElement("button");
    del.className = "remove";
    del.setAttribute("aria-label", `Verwijder blok ${i + 1}`);
    del.append(icon("icon-close"));
    del.onclick = () => {
      design.blocks.splice(i, 1);
      renderRules();
      sourceChanged();
      const next = $("blockEditor").querySelector("button") || $("addRule");
      next.focus();
    };
    row.append(check, when, condition, then, points, del);
    wrap.append(row);
  });
}
function updateCodeLines() {
  const count = Math.min(200, design.code.split("\n").length);
  $("codeLineNumbers").textContent = Array.from(
    { length: count },
    (_, i) => i + 1,
  ).join("\n");
  if (design.mode === "code")
    $("ruleCount").textContent =
      `${design.code.trim() ? design.code.split("\n").length : 0} regels`;
}
function setMode(mode) {
  if (semanticEditing && !restoring && mode !== design.mode) {
    try {
      const rules =
        design.mode === "code" ? parseCode(design.code) : clone(design.blocks);
      if (mode === "blocks") design.blocks = rules;
      else {
        $("rulesCode").value = design.code = rules
          .filter((r) => r.enabled !== false)
          .map(
            (r) =>
              `if ${r.id}:\n    punten ${r.points < 0 ? "-=" : "+="} ${Math.abs(r.points)}`,
          )
          .join("\n\n");
      }
    } catch (error) {
      $("codeStatus").textContent = error.message;
      return;
    }
  }
  if (!["blocks", "code"].includes(mode)) return;
  if (mode !== design.mode && worker)
    stopTraining("Ontwerpmethode gewijzigd. Start opnieuw.");
  design.mode = mode;
  $("blocksMode").classList.toggle("selected", mode === "blocks");
  $("codeMode").classList.toggle("selected", mode === "code");
  $("blocksMode").setAttribute("aria-pressed", String(mode === "blocks"));
  $("codeMode").setAttribute("aria-pressed", String(mode === "code"));
  $("rulesView").hidden = mode !== "blocks";
  $("codeEditor").hidden = mode !== "code";
  if (mode === "blocks") renderRules();
  else updateCodeLines();
  $("trainingSource").textContent =
    mode === "blocks" ? "Train met blokken" : "Train met code";
  persist();
  refreshTraining();
}
$("blocksMode").onclick = () => setMode("blocks");
$("codeMode").onclick = () => setMode("code");
C.CONDITIONS.forEach(([id, name]) => option($("addCondition"), id, name));
$("addRule").onclick = () => {
  if (design.blocks.length >= 200) {
    $("rulesStatus").textContent = "Maximaal 200 blokken.";
    return;
  }
  const id = $("addCondition").value;
  design.blocks.push({ id, label: NAMES[id], points: 0, enabled: true });
  renderRules();
  sourceChanged();
  const fields = $("blockEditor").querySelectorAll("input[type=number]");
  fields[fields.length - 1].focus();
};
$("rulesCode").value = design.code;
$("rulesCode").oninput = () => {
  design.code = $("rulesCode").value;
  updateCodeLines();
  $("codeStatus").textContent = "";
  sourceChanged();
};
$("rulesCode").onscroll = () => {
  $("codeLineNumbers").scrollTop = $("rulesCode").scrollTop;
};
let leaveCodeWithTab = false;
$("rulesCode").addEventListener("keydown", (event) => {
  const editor = event.currentTarget;
  if (event.key === "Escape") {
    leaveCodeWithTab = true;
    return;
  }
  if (event.key === "Tab" && leaveCodeWithTab) {
    leaveCodeWithTab = false;
    return;
  }
  leaveCodeWithTab = false;
  if (event.key !== "Tab" && event.key !== "Enter") return;
  event.preventDefault();
  const start = editor.selectionStart,
    end = editor.selectionEnd;
  const lineStart = editor.value.lastIndexOf("\n", start - 1) + 1;
  if (event.key === "Enter") {
    const line = editor.value.slice(lineStart, start);
    const indentation = line.match(/^[ \t]*/)[0].replace(/\t/g, "    ");
    const extra = line.trimEnd().endsWith(":") ? "    " : "";
    editor.setRangeText("\n" + indentation + extra, start, end, "end");
  } else if (!event.shiftKey && start === end) {
    editor.setRangeText("    ", start, end, "end");
  } else {
    const stop = end > start && editor.value[end - 1] === "\n" ? end - 1 : end;
    const block = editor.value.slice(lineStart, stop);
    const indented = block
      .split("\n")
      .map((line) =>
        event.shiftKey ? line.replace(/^(?: {1,4}|\t)/, "") : "    " + line,
      )
      .join("\n");
    editor.setRangeText(
      indented,
      lineStart,
      stop,
      start === end ? "end" : "select",
    );
  }
  editor.dispatchEvent(new Event("input", { bubbles: true }));
});
function parseCode(text) {
  const lines = text
      .replace(/\r\n?/g, "\n")
      .replace(/\t/g, "    ")
      .replace(/\u00a0/g, " ")
      .split("\n")
      .map((text, i) => ({ text, number: i + 1 }))
      .filter((l) => l.text.trim() && !l.text.trim().startsWith("#")),
    parsed = [];
  for (let i = 0; i < lines.length; i += 2) {
    const first = lines[i],
      second = lines[i + 1],
      condition = first.text.match(/^\s*if\s+([a-z_]+):\s*$/);
    if (!condition || !Object.hasOwn(NAMES, condition[1]))
      throw Error(
        `Regel ${first.number}: gebruik een voorwaarde zoals if win:. Bekijk Codehulp voor de mogelijke voorwaarden.`,
      );
    if (!second) throw Error(`Regel ${first.number}: de beloning ontbreekt.`);
    const reward = second.text.match(
      /^\s*punten\s*([+-])=\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+))\s*$/,
    );
    if (
      reward &&
      second.text.match(/^ */)[0].length <= first.text.match(/^ */)[0].length
    )
      throw Error(
        `Regel ${second.number}: spring de beloning verder in dan de if-regel. Tab voegt vier spaties toe.`,
      );
    if (
      !reward ||
      !Number.isFinite(Number(reward[2])) ||
      Math.abs(Number(reward[2])) > 1000000
    )
      throw Error(
        `Regel ${second.number}: gebruik punten += 3 om punten te geven of punten -= 3 om punten af te trekken.`,
      );
    parsed.push({
      id: condition[1],
      label: NAMES[condition[1]],
      points: Number(reward[2]) * (reward[1] === "-" ? -1 : 1),
      enabled: true,
    });
  }
  if (parsed.length > 200) throw Error("Maximaal 200 beloningen.");
  return parsed;
}
$("applyCode").onclick = () => {
  try {
    const parsed = parseCode(design.code);
    $("codeStatus").textContent = parsed.length
      ? "Code geldig."
      : "Code is leeg.";
  } catch (e) {
    $("codeStatus").textContent = e.message;
  }
};
const conditions = document.createElement("dl");
for (const [key, label] of C.CONDITIONS) {
  const term = document.createElement("dt"),
    description = document.createElement("dd");
  term.textContent = key;
  description.textContent = label;
  conditions.append(term, description);
}
$("conditionReference").replaceChildren(conditions);
const strategies = $("strategies");
C.STRATEGIES.forEach((name, i) => {
  const d = document.createElement("div"),
    b = document.createElement("b"),
    small = document.createElement("small");
  b.textContent = name;
  small.textContent = EXPLAIN[i];
  d.append(b, small);
  strategies.append(d);
});
$("prediction").value = prediction;
$("prediction").oninput = () => {
  prediction = $("prediction").value;
  persist();
};
function params() {
  const rules =
    design.mode === "code" ? parseCode(design.code) : clone(design.blocks);
  if (!rules.some((r) => r.enabled && r.points !== 0))
    throw Error(
      design.mode === "code"
        ? "Schrijf eerst een beloning met punten."
        : "Voeg eerst een blok toe en kies beloningspunten.",
    );
  if (!validRules(rules)) throw Error("Controleer je beloningen.");
  for (const id of ["games", "epsilon", "alpha", "seed"])
    if (!$(id).checkValidity()) {
      $(id).reportValidity();
      throw Error("Controleer de trainingsinstellingen.");
    }
  const games = Number($("games").value),
    epsilon = Number($("epsilon").value),
    alpha = Number($("alpha").value),
    seed = Number($("seed").value);
  if (!Number.isInteger(games) || !Number.isInteger(seed))
    throw Error("Kies gehele aantallen voor potjes en startwaarde.");
  const result = {
    games,
    epsilon,
    alpha,
    seed,
    k: settings.k,
    overlap: settings.overlap,
    cards: settings.cards,
    rules,
  };
  if (guided) P.validateParameters(guided.task, result, guided.condition);
  return result;
}
$("trainBtn").onclick = () => {
  let p;
  try {
    if ((guided || ownWorkspace) && !prediction.trim())
      throw Error("Noteer eerst wat je verwacht van dit ontwerp en waarom.");
    p = params();
  } catch (e) {
    $("trainStatus").textContent = e.message;
    return;
  }
  stopTraining();
  const source = {
      mode: design.mode,
      signature: sourceSignature(),
      ...(design.mode === "code"
        ? { code: design.code }
        : { blocks: clone(design.blocks) }),
    },
    expectation = prediction;
  try {
    worker = new Worker("trainer.js");
  } catch {
    $("trainStatus").textContent =
      "Training kan niet starten. Open het spel via de webserver.";
    return;
  }
  pendingTraining = {
    id: crypto.randomUUID(),
    taskId: guided?.task.id || (ownWorkspace ? "own-design" : "free"),
    startedAt: new Date().toISOString(),
    tick: performance.now(),
    config: clone(p),
    source: clone(source),
    prediction: expectation,
  };
  persist({ training: { ...pendingTraining, status: "running" } });
  $("trainBtn").disabled = true;
  $("directStatistics").hidden = true;
  $("stopBtn").disabled = false;
  $("trainingProgress").value = 0;
  $("trainStatus").textContent = "Training gestart.";
  $("trainingEmpty").hidden = true;
  $("trainingResults").hidden = false;
  document.querySelector("#trainingResults .stat-strip").hidden = true;
  $("agentRate").textContent = "—";
  $("randomRate").textContent = "—";
  $("averageSteps").textContent = "—";
  $("trainScope").textContent =
    "Tijdens het oefenen testen we tussendoor steeds 90 potjes.";
  $("resultReflection").hidden = true;
  const points = [];
  drawChart($("trainingChart"), []);
  $("progressCaption").textContent = "0%";
  worker.onmessage = (e) => {
    const d = e.data;
    if (d.type === "progress") {
      $("trainStatus").textContent =
        `${number.format(d.done)} van ${number.format(d.total)} potjes`;
      $("trainingProgress").value = (100 * d.done) / d.total;
      $("progressCaption").textContent =
        Math.round((100 * d.done) / d.total) + "%";
      document.querySelector("#trainingResults .stat-strip").hidden = false;
      $("agentRate").textContent = percentage(d.evaluation.rate);
      $("averageSteps").textContent = number.format(d.evaluation.avgSteps);
      points.push(d.point);
      drawChart($("trainingChart"), points);
    } else if (d.type === "done") {
      current = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        evaluationSeed: 981733,
        modelVersion: C.MODEL_VERSION,
        q: d.q,
        params: p,
        series: d.series,
        evaluation: d.evaluation,
        baseline: d.baseline,
        source,
        prediction: expectation,
      };
      const attempt = pendingTraining;
      pendingTraining = null;
      current.attemptId = attempt?.id;
      current.durationMs = attempt
        ? Math.round(performance.now() - attempt.tick)
        : null;
      stopTraining("Training afgerond.");
      persist({
        run: clone(current),
        training: attempt
          ? {
              ...attempt,
              status: "complete",
              runId: current.id,
              endedAt: new Date().toISOString(),
              durationMs: current.durationMs,
            }
          : null,
      });
      refreshTraining();
      refreshResearch();
    }
  };
  worker.onerror = () => {
    stopTraining("Training mislukt. Probeer opnieuw.");
    refreshTraining();
  };
  worker.postMessage({ params: p });
};
$("stopBtn").onclick = () => {
  stopTraining("Training gestopt.", "cancelled");
  refreshTraining();
};
const percentage = (n) => number.format(n * 100) + "%";
function hasCurrent() {
  return (
    current &&
    current.params.k === settings.k &&
    current.params.overlap === settings.overlap &&
    (current.params.cards ?? C.config(settings.k, settings.overlap).cards) ===
      settings.cards
  );
}
function playableTraining() {
  return hasCurrent() && current.modelVersion === C.MODEL_VERSION;
}
function refreshTraining() {
  if (worker) return;
  const ready = hasCurrent();
  $("trainingEmpty").hidden = !!ready || !!worker;
  $("trainingResults").hidden = !ready && !worker;
  document.querySelector("#trainingResults .stat-strip").hidden = !!worker;
  $("trainingSource").textContent =
    design.mode === "code" ? "Train met code" : "Train met blokken";
  if (!worker) {
    $("trainingProgress").value = ready ? 100 : 0;
    $("progressCaption").textContent = ready
      ? number.format(current.params.games) + " potjes gespeeld"
      : "Nog niet gestart";
  }
  $("directStatistics").hidden = !ready || !!worker;
  if (!ready) return;
  $("completedGames").textContent = number.format(current.params.games);
  $("evaluationGames").textContent = number.format(current.evaluation.n);
  $("baselineSteps").textContent = number.format(current.baseline.avgSteps);
  $("evaluationWins").textContent = number.format(current.evaluation.wins);
  $("agentRate").textContent = percentage(current.evaluation.rate);
  $("randomRate").textContent = percentage(current.baseline.rate);
  $("averageSteps").textContent = Number.isFinite(current.evaluation.avgSteps)
    ? number.format(current.evaluation.avgSteps)
    : "Onbekend";
  const matches =
    current.source?.mode === design.mode &&
    current.source?.signature === sourceSignature();
  $("trainScope").textContent = !playableTraining()
    ? "Het zoekgedrag is aangepast. Train je bot opnieuw."
    : matches
      ? `Getest in ${current.evaluation.n} nieuwe potjes.`
      : "Je ontwerp is gewijzigd. Dit is de vorige training.";
  $("resultReflection").hidden = !current.prediction;
  $("resultReflection").textContent = current.prediction || "";
  if (!worker) drawChart($("trainingChart"), current.series);
}
function drawChart(el, points) {
  const ctx = el.getContext("2d");
  if (!ctx) return;
  const w = el.width,
    h = el.height,
    l = 60,
    r = 22,
    t = 18,
    b = 42;
  ctx.clearRect(0, 0, w, h);
  ctx.font = "14px Segoe UI";
  ctx.fillStyle = "#43627d";
  ctx.strokeStyle = "#d2e2f2";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = t + (i * (h - t - b)) / 4;
    ctx.beginPath();
    ctx.moveTo(l, y);
    ctx.lineTo(w - r, y);
    ctx.stroke();
    ctx.fillText(100 - i * 25 + "%", 9, y + 5);
  }
  let summary = "Nog geen training.";
  if (points?.length) {
    const max = points.at(-1).games;
    ctx.beginPath();
    points.forEach((p, i) => {
      const x = l + (p.games / max) * (w - l - r),
        y = t + (1 - p.rate) * (h - t - b);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.lineTo(w - r, h - b);
    ctx.lineTo(l + (points[0].games / max) * (w - l - r), h - b);
    ctx.closePath();
    const fill = ctx.createLinearGradient(0, t, 0, h - b);
    fill.addColorStop(0, "#347bbd26");
    fill.addColorStop(1, "#347bbd00");
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.beginPath();
    points.forEach((p, i) => {
      const x = l + (p.games / max) * (w - l - r),
        y = t + (1 - p.rate) * (h - t - b);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.strokeStyle = "#347bbd";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#43627d";
    ctx.fillText(number.format(max) + " potjes", w - 155, h - 12);
    summary = `Winstpercentage bij de eerste meting ${percentage(points[0].rate)}. Laatste meting ${percentage(points.at(-1).rate)}.`;
  }
  $(
    el.id === "trainingChart" ? "trainingChartSummary" : "chartSummary",
  ).textContent = summary;
}
function refreshResearch() {
  const ready = hasCurrent();
  $("statsModelStatus").hidden = !ready || !!playableTraining();
  $("statsModelStatus").textContent =
    ready && !playableTraining()
      ? "Dit zijn eerdere resultaten. Het zoekgedrag is aangepast; train je bot opnieuw."
      : "";
  $("statsEmpty").hidden = !!ready;
  $("statsResults").hidden = !ready;
  if (ready) {
    $("statsWinRate").textContent = percentage(current.evaluation.rate);
    $("statsSteps").textContent = Number.isFinite(current.evaluation.avgSteps)
      ? number.format(current.evaluation.avgSteps)
      : "Onbekend";
    $("statsGames").textContent = number.format(current.params.games);
    $("statsTests").textContent = current.evaluation.n;
    drawChart($("learningChart"), current.series);
    $("strategyStats").replaceChildren();
    current.evaluation.choices.forEach((v, i) => {
      const row = document.createElement("div");
      row.className = "strategy-row";
      const name = document.createElement("span");
      name.textContent = C.STRATEGIES[i];
      const bar = document.createElement("div");
      bar.className = "bar";
      bar.setAttribute("aria-hidden", "true");
      const fill = document.createElement("div");
      fill.style.width = v * 100 + "%";
      bar.append(fill);
      const result = document.createElement("span");
      result.textContent = percentage(v);
      row.append(name, bar, result);
      $("strategyStats").append(row);
    });
  }
  for (const id of ["A", "B"])
    $("agent" + id + "Info").textContent = agents[id]
      ? `${percentage(agents[id].evaluation.rate)} gewonnen na ${number.format(agents[id].params.games)} potjes`
      : "Niet bewaard";
}
function stopComparison() {
  comparisonWorker?.terminate();
  comparisonWorker = null;
  $("compareBtn").disabled = false;
}
function store(id) {
  stopComparison();
  if (!hasCurrent()) {
    $("compareResults").textContent = "Train eerst een bot.";
    return;
  }
  agents[id] = clone(current);
  persist();
  refreshResearch();
  $("compareResults").textContent = `Bot ${id} bewaard.`;
}
$("storeA").onclick = () => store("A");
$("storeB").onclick = () => store("B");
$("compareBtn").onclick = () => {
  const a = agents.A,
    b = agents.B;
  if (!a || !b) {
    $("compareResults").textContent = "Bewaar eerst bot A en bot B.";
    return;
  }
  if (
    a.modelVersion !== C.MODEL_VERSION ||
    b.modelVersion !== C.MODEL_VERSION
  ) {
    $("compareResults").textContent =
      "Het zoekgedrag is aangepast. Train beide bots opnieuw.";
    return;
  }
  if (
    a.params.k !== b.params.k ||
    a.params.overlap !== b.params.overlap ||
    C.config(a.params.k, a.params.overlap, a.params.cards).cards !==
      C.config(b.params.k, b.params.overlap, b.params.cards).cards
  ) {
    $("compareResults").textContent = "Kies voor beide bots dezelfde kaarten.";
    return;
  }
  stopComparison();
  try {
    comparisonWorker = new Worker("trainer.js");
  } catch {
    $("compareResults").textContent =
      "Open de workshop via een webserver om te vergelijken.";
    return;
  }
  $("compareBtn").disabled = true;
  $("compareResults").textContent = "De bots spelen hun testpotjes.";
  comparisonWorker.onerror = () => {
    stopComparison();
    $("compareResults").textContent =
      "De vergelijking is onderbroken. Probeer opnieuw.";
  };
  comparisonWorker.onmessage = ({ data }) => {
    stopComparison();
    const { a: aa, b: bb, baseline: base } = data;
    $("compareResults").innerHTML =
      `<table><caption>400 nieuwe testpotjes per bot</caption><thead><tr><th scope="col">Bot</th><th scope="col">Gewonnen</th><th scope="col">Zoekstappen</th></tr></thead><tbody><tr><td>A</td><td>${percentage(aa.rate)}</td><td>${number.format(aa.avgSteps)}</td></tr><tr><td>B</td><td>${percentage(bb.rate)}</td><td>${number.format(bb.avgSteps)}</td></tr><tr><td>Willekeurig</td><td>${percentage(base.rate)}</td><td>${number.format(base.avgSteps)}</td></tr></tbody></table>`;
    if (
      ["games", "epsilon", "alpha", "seed"].some(
        (k) => a.params[k] !== b.params[k],
      )
    ) {
      const p = document.createElement("p");
      p.textContent = "De trainingsinstellingen verschillen ook.";
      $("compareResults").append(p);
    }
  };
  comparisonWorker.postMessage({ type: "compare", a, b });
};
$("exportBtn").onclick = () => {
  const blob = new Blob(
      [
        JSON.stringify(
          { version: 4, settings, design, current, agents, prediction },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
    url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = "dobble-duel.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};
$("importFile").onchange = async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    if (file.size > 3e6) throw Error("Bestand is te groot.");
    const imported = JSON.parse(await file.text());
    if (![3, 4].includes(imported.version) || !imported.settings)
      throw Error("Kies een geëxporteerd experiment.");
    const cfg = C.config(
      imported.settings.k,
      imported.settings.overlap,
      imported.settings.cards,
    );
    let nextDesign = imported.design;
    if (imported.version === 3) {
      if (!validRules(imported.rules)) throw Error("Beloningen zijn ongeldig.");
      nextDesign = { mode: "blocks", blocks: imported.rules, code: "" };
    }
    if (!validDesign(nextDesign)) throw Error("Ontwerp is ongeldig.");
    if (lockedMode && nextDesign.mode !== lockedMode)
      throw Error(
        "Dit experiment gebruikt een andere programmeeromgeving dan jullie gekozen route.",
      );
    if (imported.current && !validAgent(imported.current))
      throw Error("Training is ongeldig.");
    for (const id of ["A", "B"])
      if (imported.agents?.[id] && !validAgent(imported.agents[id]))
        throw Error("Opgeslagen bot is ongeldig.");
    stopTraining();
    stopComparison();
    stopRound();
    play = null;
    settings = {
      k: Number(imported.settings.k),
      overlap: Number(imported.settings.overlap),
      cards: cfg.cards,
    };
    design = clone(nextDesign);
    current = imported.current || null;
    agents = { A: imported.agents?.A || null, B: imported.agents?.B || null };
    prediction =
      typeof imported.prediction === "string"
        ? imported.prediction.slice(0, 1200)
        : "";
    if (current && !current.source)
      current.source = {
        mode: "blocks",
        signature: JSON.stringify(
          current.params.rules.map(({ id, points, enabled }) => ({
            id,
            points,
            enabled,
          })),
        ),
      };
    $("rulesCode").value = design.code;
    $("prediction").value = prediction;
    renderRules();
    updateCodeLines();
    setMode(design.mode);
    refreshSettings();
    refreshTraining();
    refreshResearch();
    clearBoard();
    persist();
    $("dataStatus").textContent = "Experiment geïmporteerd.";
  } catch (error) {
    $("dataStatus").textContent = "Import mislukt. " + error.message;
  }
  e.target.value = "";
};
function positions(count) {
  const rows = {
      3: [2, 1],
      4: [2, 2],
      5: [2, 3],
      6: [3, 3],
      7: [2, 3, 2],
      8: [3, 2, 3],
      9: [3, 3, 3],
      10: [2, 3, 3, 2],
      11: [3, 3, 3, 2],
      12: [3, 3, 3, 3],
    }[count],
    out = [];
  rows.forEach((n, y) => {
    for (let x = 0; x < n; x++)
      out.push([
        50 + (x - (n - 1) / 2) * 25,
        rows.length === 2
          ? 34 + y * 32
          : rows.length === 3
            ? 25 + y * 25
            : 20 + y * 20,
      ]);
  });
  return out;
}
function showCard(el, card, interactive = false) {
  el.replaceChildren();
  if (!card) {
    const empty = document.createElement("span");
    empty.className = "card-empty";
    empty.append(icon("icon-stack"));
    el.append(empty);
    return;
  }
  const pos = positions(card.length);
  card.forEach((item, i) => {
    const data = S.get(item.id),
      b = document.createElement(interactive ? "button" : "span");
    if (interactive) b.type = "button";
    else b.setAttribute("role", "img");
    b.className = "symbol";
    b.dataset.id = item.id;
    b.dataset.index = i;
    b.textContent = data.glyph;
    b.style.left = pos[i][0] + "%";
    b.style.top = pos[i][1] + "%";
    b.style.width = (card.length <= 6 ? 25 : 21) + "%";
    b.style.height = (card.length <= 6 ? 25 : 19) + "%";
    b.style.fontSize = 7 + item.size * 1.5 + "cqw";
    b.setAttribute("aria-label", data.name);
    if (interactive) b.onclick = () => humanClick(item.id);
    el.append(b);
  });
}
function stopRound() {
  if (roundTimer !== null) clearTimeout(roundTimer);
  roundTimer = null;
  roundToken++;
  if (play) {
    if (play.active && play.tick)
      play.elapsedMs += Math.max(0, performance.now() - play.tick);
    play.tick = null;
    play.active = false;
  }
}
function status(text) {
  $("roundStatus").textContent = text;
}
function clearBoard() {
  for (const id of ["botCard", "centerCard", "humanCard"])
    showCard($(id), null);
  for (const id of [
    "botCount",
    "humanCount",
    "potCount",
    "roundNumber",
    "humanWins",
    "botWins",
    "humanMistakes",
  ])
    $(id).textContent = "0";
  for (const id of [
    "botStrategy",
    "botStep",
    "botThought",
    "humanFeedback",
    "potResult",
  ])
    $(id).textContent = "";
  $("pauseGame").disabled = true;
  $("pauseGame").textContent = "Pauzeer";
  $("nextRound").hidden = true;
  $("playBotInfo").textContent = playableTraining()
    ? "Getrainde bot"
    : "Nog geen getrainde agent";
  document.querySelector(".gameboard").classList.remove("paused");
  status("Start een nieuw spel.");
}
function refreshMatchStats() {
  if (!play) return;
  $("humanWins").textContent = play.humanWins;
  $("botWins").textContent = play.botWins;
  $("humanMistakes").textContent = play.mistakes;
  $("humanCount").textContent = play.human.length;
  $("botCount").textContent = play.bot.length;
  $("potCount").textContent = play.pot;
  $("roundNumber").textContent = play.round;
}
function drawGame() {
  if (!play) return;
  showCard($("botCard"), play.bot.at(-1));
  showCard($("centerCard"), play.center);
  showCard($("humanCard"), play.human.at(-1), !!(play.active && !play.paused));
  for (let i = 0; i < play.currentStep; i++) {
    const index = play.order?.[i],
      node = $("botCard").children[index];
    if (node)
      node.classList.add(
        i === play.currentStep - 1
          ? play.botFound
            ? "found"
            : "searching"
          : "inspected",
      );
  }
  if (play.between && play.match !== undefined) {
    $("centerCard")
      .querySelector(`[data-id="${play.match}"]`)
      ?.classList.add("found");
    if (play.winner === "human")
      $("humanCard")
        .querySelector(`[data-id="${play.match}"]`)
        ?.classList.add("found");
  }
  $("pauseGame").disabled = play.finished;
  $("pauseGame").textContent = play.paused ? "Hervat" : "Pauzeer";
  document.querySelector(".gameboard").classList.toggle("paused", play.paused);
  refreshMatchStats();
}
function startGame() {
  stopRound();
  const race = $("playMode").value === "race";
  const selected =
    availableRuns.find((r) => r.id === selectedPlayId) ||
    (!availableRuns.length ? current : null);
  if (
    race &&
    (!selected ||
      !validAgent(selected) ||
      selected.modelVersion !== C.MODEL_VERSION)
  ) {
    status(
      "Kies eerst een afgeronde training met een beschikbaar model. Met Oefenen kun je alvast spelen.",
    );
    return;
  }
  const seed = Date.now() >>> 0 || 42;
  const gameSettings = race
    ? {
        k: selected.params.k,
        overlap: selected.params.overlap,
        cards: selected.params.cards,
      }
    : clone(settings);
  const rand = C.rng(seed),
    g = C.setup(rand, gameSettings);
  play = {
    rand,
    known: C.knowledge(),
    human: g.a,
    bot: g.b,
    center: g.center,
    q: race ? clone(selected.q) : Object.create(null),
    race,
    seed,
    runId: race ? selected.id : null,
    gameSettings,
    gameId: crypto.randomUUID(),
    startedAt: new Date().toISOString(),
    elapsedMs: 0,
    searchSteps: 0,
    active: false,
    finished: false,
    paused: false,
    between: false,
    round: 0,
    pot: 1,
    humanWins: 0,
    botWins: 0,
    mistakes: 0,
    currentStep: 0,
    botFound: false,
  };
  $("playBotInfo").textContent = play.race
    ? selected.studentName || "Getrainde agent"
    : "Oefenstand";
  $("animationSpeed").disabled = !play.race;
  newRound();
}
$("startGame").onclick = startGame;
$("playMode").onchange = () => {
  stopRound();
  play = null;
  clearBoard();
  $("animationSpeed").disabled = $("playMode").value !== "race";
};
$("animationSpeed").onchange = () => {
  if (!play || !play.race || play.finished || play.between) return;
  if (play.currentStep === 0) play.readingRemaining = readingDelay();
  if (play.paused) return;
  stopRound();
  play.active = true;
  scheduleBot();
};
function newRound() {
  if (!play || play.finished) return;
  stopRound();
  play.paused = false;
  play.between = false;
  play.match = undefined;
  $("nextRound").hidden = true;
  $("humanFeedback").textContent = "";
  $("potResult").textContent = "";
  document.querySelector(".card-pile").classList.remove("won-human", "won-bot");
  if (!play.human.length || !play.bot.length) {
    play.finished = true;
    persist({
      game: {
        id: play.gameId,
        createdAt: new Date().toISOString(),
        runId: play.runId,
        mode: play.race ? "race" : "practice",
        winner: play.human.length ? "bot" : "human",
        humanWins: play.humanWins,
        botWins: play.botWins,
        mistakes: play.mistakes,
        seed: play.seed,
        settings: clone(play.gameSettings),
        durationMs: Math.round(play.elapsedMs),
        averageSteps: play.round ? play.searchSteps / play.round : 0,
      },
    });

    play.currentStep = 0;
    drawGame();
    status(play.human.length ? "De bot wint het spel." : "Jij wint het spel!");
    $("botThought").textContent = "";
    return;
  }
  play.round++;
  const card = play.bot.at(-1),
    action = C.choose(play.q, C.state(card, play.known), play.rand, 0),
    result = C.search(card, play.center, action, play.known, play.rand);
  play.order = result.ix;
  play.currentStep = 0;
  play.botFound = false;
  play.readingRemaining = play.race ? readingDelay() : 0;
  play.active = true;
  play.tick = performance.now();
  $("botStrategy").textContent = play.race ? C.STRATEGIES[action] : "";
  $("botStep").textContent = play.race ? `0 van ${card.length}` : "";
  $("botThought").textContent = play.race ? "Zoekt…" : "Wacht op jouw keuze";
  status("Zoek dezelfde afbeelding op jouw kaart en in het midden.");
  drawGame();
  if (play.race) scheduleBot();
  if (keyboard && pageId === "play")
    $("humanCard").querySelector("button")?.focus({ preventScroll: true });
}
function readingDelay() {
  return Number($("animationSpeed").selectedOptions[0].dataset.reading);
}
function scheduleBot() {
  const token = roundToken;
  if (play.readingRemaining > 0) {
    $("botThought").textContent =
      `Begint over ${Math.ceil(play.readingRemaining / 1000)} seconden`;
    const tick = Math.min(1000, play.readingRemaining);
    roundTimer = setTimeout(() => {
      if (!play?.active || play.paused || token !== roundToken) return;
      play.readingRemaining -= tick;
      scheduleBot();
    }, tick);
    return;
  }
  if (play.botFound) {
    roundTimer = setTimeout(() => {
      if (play?.active && !play.paused && token === roundToken)
        finish("bot", play.bot.at(-1)[play.order[play.currentStep - 1]].id);
    }, 550);
    return;
  }
  roundTimer = setTimeout(
    () => {
      roundTimer = null;
      if (!play?.active || play.paused || token !== roundToken) return;
      const index = play.order[play.currentStep++],
        item = play.bot.at(-1)[index],
        correct = C.intersection(play.bot.at(-1), play.center).includes(
          item.id,
        );
      $("botCard")
        .querySelectorAll(".searching")
        .forEach((n) => {
          n.classList.remove("searching");
          n.classList.add("inspected");
        });
      $("botCard").children[index]?.classList.add(
        correct ? "found" : "searching",
      );
      play.botFound = correct;
      $("botThought").textContent = correct
        ? `Match: ${S.get(item.id).name}`
        : `Bekijkt ${S.get(item.id).name}`;
      $("botStep").textContent =
        `${play.currentStep} van ${play.bot.at(-1).length}`;
      scheduleBot();
    },
    play.currentStep === 0 ? 0 : Number($("animationSpeed").value),
  );
}
function humanClick(id) {
  if (!play?.active || play.paused) return;
  const correct = C.intersection(play.human.at(-1), play.center).includes(id);
  if (!correct) {
    play.mistakes++;
    $("humanCard")
      .querySelectorAll(".wrong")
      .forEach((n) => n.classList.remove("wrong"));
    $("humanCard").querySelector(`[data-id="${id}"]`)?.classList.add("wrong");
    $("humanFeedback").textContent =
      `De ${S.get(id).name} staat niet op de middenkaart.`;
    refreshMatchStats();
    return;
  }
  finish("human", id);
}
function finish(winner, id) {
  if (
    !play?.active ||
    play.between ||
    play.finished ||
    !C.intersection(
      (winner === "human" ? play.human : play.bot).at(-1),
      play.center,
    ).includes(id)
  )
    return;
  play.searchSteps += play.currentStep;
  stopRound();
  C.observe(play.known, play.center);
  C.observe(play.known, play.bot.at(-1));
  play.between = true;
  play.winner = winner;
  play.match = id;
  if (winner === "human") play.humanWins++;
  else play.botWins++;
  drawGame();
  status(winner === "human" ? "Jij wint de ronde." : "De bot wint de ronde.");
  $("potResult").textContent =
    winner === "human" ? "Jouw kaart" : "Kaart van de bot";
  $("humanFeedback").textContent =
    winner === "human" ? `Match: ${S.get(id).name}` : "";
  document.querySelector(".card-pile").classList.add("won-" + winner);
  if (play.race) scheduleAdvance();
  else {
    $("nextRound").hidden = false;
    if (keyboard) $("nextRound").focus({ preventScroll: true });
  }
}
function scheduleAdvance() {
  const token = roundToken;
  roundTimer = setTimeout(() => {
    if (play && !play.paused && play.between && token === roundToken)
      advanceRound();
  }, 1200);
}
function advanceRound() {
  if (!play?.between || play.paused) return;
  play.center = (play.winner === "human" ? play.human : play.bot).pop();
  play.pot++;
  newRound();
}
$("nextRound").onclick = advanceRound;
function pauseGame() {
  if (!play || play.finished || play.paused) return;
  stopRound();
  play.paused = true;
  play.pausedThought = $("botThought").textContent;
  $("botThought").textContent = "Gepauzeerd";
  drawGame();
  status("Gepauzeerd");
}
$("pauseGame").onclick = () => {
  if (!play || play.finished) return;
  if (!play.paused) {
    pauseGame();
    return;
  }
  play.paused = false;
  $("botThought").textContent = play.pausedThought || "";
  play.active = !play.between;
  if (play.active) play.tick = performance.now();
  drawGame();
  if (play.between) {
    status(
      play.winner === "human" ? "Jij wint de ronde." : "De bot wint de ronde.",
    );
    if (play.race) scheduleAdvance();
  } else {
    status("Zoek dezelfde afbeelding op jouw kaart en in het midden.");
    if (play.race) scheduleBot();
  }
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && pageId === "play") pauseGame();
});
for (const id of fields) $(id).addEventListener("input", () => persist());
$("technicalStats").onclick = () => switchPage("research", true);
$("returnTrain").onclick = () => switchPage("train", true);

function restore(saved) {
  if (!saved || !validDesign(saved.design)) return;
  const cfg = C.config(
    saved.settings.k,
    saved.settings.overlap,
    saved.settings.cards,
  );
  restoring = true;
  try {
    stopTraining();
    stopComparison();
    stopRound();
    play = null;
    settings = { k: cfg.k, overlap: cfg.overlap, cards: cfg.cards };
    design = clone(saved.design);
    current = validAgent(saved.current) ? clone(saved.current) : null;
    agents = Object.fromEntries(
      ["A", "B"].map((key) => [
        key,
        validAgent(saved.agents?.[key]) ? clone(saved.agents[key]) : null,
      ]),
    );
    prediction = String(saved.prediction || "").slice(0, 1200);
    tourSeen = saved.tourSeen === true;
    for (const id of fields)
      if (saved.trainingSettings?.[id] != null)
        $(id).value = saved.trainingSettings[id];
    $("rulesCode").value = design.code;
    $("prediction").value = prediction;
    setMode(design.mode);
    refreshSettings();
    refreshResearch();
    clearBoard();
  } finally {
    restoring = false;
  }
}
function configureExperiment(spec) {
  ownWorkspace = false;
  semanticEditing = true;
  const old = guided?.task?.id;
  guided = clone(spec);
  const cfg = spec.config;
  if (spec.reset || (old !== spec.task.id && !spec.restored)) {
    restoring = true;
    try {
      const initialRules = spec.startFromReference ? P.base.rules : cfg.rules;
      design.blocks = clone(initialRules);
      design.code = initialRules
        .map(
          (r) =>
            `if ${r.id}:\n    punten ${r.points < 0 ? "-=" : "+="} ${Math.abs(r.points)}`,
        )
        .join("\n\n");
      $("rulesCode").value = design.code;
      current = null;
      prediction = "";
      $("prediction").value = "";
      $("trainStatus").textContent = "";
    } finally {
      restoring = false;
    }
  }
  document.body.classList.toggle("guided-workshop", Boolean(spec.focused));
  document.body.dataset.guidedVariant = spec.task.variant;
  if (spec.focused) $("prediction").closest("details").open = true;
  settings = { k: cfg.k, cards: cfg.cards, overlap: 1 };
  for (const id of fields) {
    $(id).value = cfg[id];
    $(id).disabled = true;
  }
  refreshSettings();
  for (const id of ["cardsValue", "symbolsValue", "overlapValue"])
    $(id).disabled = true;
  $("overlapValue").closest("label").hidden = true;
  renderRules();
  updateCodeLines();
  refreshTraining();
}
function freeExperiment() {
  guided = null;
  ownWorkspace = false;
  document.body.classList.remove("guided-workshop");
  delete document.body.dataset.guidedVariant;
  for (const id of fields) $(id).disabled = false;
  for (const id of ["cardsValue", "symbolsValue", "overlapValue"])
    $(id).disabled = false;
  $("overlapValue").closest("label").hidden = false;
}
function setRuns(runs) {
  availableRuns = clone(runs || []);
  const el = $("playRun");
  el.replaceChildren();
  option(el, "", "Kies een training");
  availableRuns.forEach((r, i) => {
    const title =
      (r.studentName || "Eigen training") +
      " / " +
      (r.experimentId
        ? "experiment " +
          r.experimentId +
          " / " +
          (P.variants[r.variant] || r.variant)
        : "vrije training " + (i + 1)) +
      " / " +
      percentage(r.evaluation?.rate) +
      " / " +
      r.params?.k +
      " symbolen";
    option(
      el,
      r.id,
      title +
        (!r.q
          ? " / model ontbreekt"
          : r.modelVersion !== C.MODEL_VERSION
            ? " / andere modelversie"
            : ""),
    );
    el.lastElementChild.disabled =
      !validAgent(r) || r.modelVersion !== C.MODEL_VERSION;
  });
  if (availableRuns.some((r) => r.id === selectedPlayId))
    el.value = selectedPlayId;
}
$("playRun").onchange = () => {
  selectedPlayId = $("playRun").value;
  stopRound();
  play = null;
  clearBoard();
  const r = availableRuns.find((r) => r.id === selectedPlayId);
  $("playRunStatus").textContent = r
    ? `${r.params.cards} kaarten met ${r.params.k} symbolen. Nieuw spel gebruikt deze training.`
    : "";
};
window.agentWorkshop = {
  open(view, mode) {
    connected = true;
    if (view === "inactive") {
      if (tour.active()) tour.end();
      pauseGame();
      return;
    }
    if (tour.active()) tour.end();
    if (view === "play" && !availableRuns.length && validAgent(current)) {
      setRuns([current]);
      selectedPlayId = current.id;
      $("playRun").value = current.id;
    }
    if (["code", "blocks"].includes(mode) && mode !== design.mode)
      setMode(mode);
    switchPage(view);
    window.scrollTo(0, 0);
    if (view === "design" && !tourSeen && !guided && !ownWorkspace &&
        new URLSearchParams(location.search).get("lesson") !== "restored")
      tour.start();
  },
  snapshot,
  reset() {
    semanticEditing = restoredLesson;
    freeExperiment();
    selectedPlayId = "";
    setRuns([]);
    restore({
      settings: { k: 8, overlap: 1, cards: 57 },
      design: restoredLesson ? starterDesign() : { mode: "blocks", blocks: [], code: "" },
      current: null,
      agents: { A: null, B: null },
      prediction: "",
      tourSeen: false,
      trainingSettings: Object.fromEntries(
        fields.map((id) => [id, $(id).defaultValue]),
      ),
    });
    $("trainStatus").textContent = "";
    $("codeStatus").textContent = "";
    $("compareResults").replaceChildren();
  },
  restore,
  configureExperiment,
  prepareOwnDesign(saved, mode) {
    if (saved) restore(saved);
    else {
      window.agentWorkshop.reset();
      setMode(mode);
    }
    freeExperiment();
    ownWorkspace = true;
    semanticEditing = false;
    settings = { k: 6, cards: 13, overlap: 1 };
    for (const id of fields) {
      $(id).value = P.base[id];
      $(id).disabled = true;
    }
    refreshSettings();
    for (const id of ["cardsValue", "symbolsValue", "overlapValue"])
      $(id).disabled = true;
    document.body.classList.add("guided-workshop");
    document.body.dataset.guidedVariant = "add";
    $("prediction").closest("details").open = true;
    refreshTraining();
  },
  compareStrategies(seed = 701) {
    const cfg = { k: 6, cards: 13, overlap: 1 },
      setup = C.setup(C.rng(seed), cfg),
      card = setup.a[0],
      center = setup.center,
      known = C.knowledge();
    for (const seen of setup.a.slice(1)) C.observe(known, seen);
    const symbols = (items) =>
      items.map((s) => ({ ...s, ...S.get(s.id), seen: known[s.id] || 0 }));
    return {
      card: symbols(card),
      center: symbols(center),
      traces: C.STRATEGIES.map((name, i) => {
        const trace = C.search(card, center, i, known, C.rng(seed + 99));
        return {
          name,
          steps: trace.steps,
          symbols: symbols(trace.ix.slice(0, trace.steps).map((n) => card[n])),
        };
      }),
    };
  },
  validateExperiment() {
    return params();
  },
  freeExperiment,
  setRuns,
  getCurrent() {
    return current ? clone(current) : null;
  },
  getRules() {
    return clone(
      design.mode === "code" ? parseCode(design.code) : design.blocks,
    );
  },
  stop() {
    stopTraining(
      worker || pendingTraining ? "Training onderbroken." : undefined,
    );
    pauseGame();
  },
  canPlay() {
    return Boolean(playableTraining());
  },
  startTour() {
    tour.start();
  },
};
const strategyPanel = $("strategyStats").closest(".panel");
$("directStatistics").append(strategyPanel);
strategyPanel.classList.add("inline-strategies");
renderRules();
updateCodeLines();
refreshSettings();
setMode(design.mode);
refreshResearch();
clearBoard();
switchPage("design");
if (parent === window) connected = true;
