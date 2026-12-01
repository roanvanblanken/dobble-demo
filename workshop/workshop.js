(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const store = window.WorkshopStorage;
  const questions = [
    "Welke beloningsregels werkten goed voor jullie agent? Leg uit waarom.",
    "Welke regels werkten minder goed? Waaraan zagen jullie dat?",
    "Welke zoekstrategie koos jullie agent het vaakst? Hoe verklaren jullie dat?",
    "Bekijkt de agent met het hoogste winpercentage ook de minste symbolen? Gebruik jullie resultaten.",
    "Wat veranderde er toen jullie de spelinstellingen aanpasten?",
    "Werkt dezelfde beloningsfunctie even goed bij verschillende spelvarianten? Vergelijk jullie resultaten.",
    "Wat leert jullie agent tijdens de training en wat ligt van tevoren vast?",
  ];
  const stages = [
    "Namen",
    "Informatica-achtergrond",
    "Python-ervaring",
    "Spelregels",
    "Startkaart",
    "Kaarten ordenen",
    "Buitenstaander",
    "Gedeelde symbolen",
    "Kaart A",
    "Mini-Dobble",
    "Generaliseren",
    "Bewijs",
    "Van wiskunde naar AI",
    "Agent ontwerpen",
    "Agent trainen",
    "Spelen",
    "Reflectie",
    "Ingeleverd",
  ];
  const agentViews = { 13: "design", 14: "train", 15: "play" };
  const exitKey =
    "dobble-workshop-exit." + location.pathname + "." + store.round;
  const coreReflection = [0, 3, 6];
  const timedParts = [
    { key: "ordering", from: 3, to: 5, name: "Kaarten ordenen", minutes: 4 },
    {
      key: "groups",
      from: 6,
      to: 8,
      name: "Grootte van een groep",
      minutes: 4,
    },
    {
      key: "total",
      from: 9,
      to: 11,
      name: "Totaal aantal kaarten",
      minutes: 4,
    },
    { key: "agent", from: 12, to: 15, name: "Agentonderzoek", minutes: 10 },
    { key: "reflection", from: 16, to: 16, name: "Reflectie", minutes: 3 },
  ];
  let session,
    frameReady = false,
    visiblePage = -1,
    saveDetail = "",
    exported = false,
    discarding = false;
  let clockTick = performance.now(),
    clockPart = null,
    clockRunning = false,
    lastClockSave = 0;
  const frame = $("agent"),
    slide = $("slide");
  let teamBlocked = false,
    switchingIdentity = false,
    enrolling = false,
    resolvingCompletion = false,
    lastFlowView = "";
  const stopped = () =>
    Boolean(
      session?.lifecycle?.closed ||
        session?.lifecycle?.left ||
        team.group?.closed ||
        store.roundClosed,
    );
  function flowView() {
    const f = team.group.flow;
    return JSON.stringify([
      f.phase,
      f.experiment,
      team.group.leaderId,
      f.tasks.map((t) => [t.id, t.ownerId]),
      f.waivers,
      Object.entries(f.selected)
        .filter(([, v]) => v.studentId === session.id)
        .map(([id, v]) => [id, v.runId]),
    ]);
  }
  const team = WorkshopTeam.create({
    store,
    getSession: () => session,
    onChange: () => {
      if (!session || $("lesson").hidden) return;
      if (team.group?.closed && !session.lifecycle?.closed) {
        store.pause(false);
        if (!resolvingCompletion) {
          resolvingCompletion = true;
          store
            .load()
            .catch((error) => notify(error.message))
            .finally(() => (resolvingCompletion = false));
        }
        render(false);
        return;
      }
      if (
        team.v2 &&
        team.group.flow.phase === "complete" &&
        !session.submittedAt
      ) {
        if (!resolvingCompletion) {
          resolvingCompletion = true;
          store
            .load()
            .catch((error) => notify(error.message))
            .finally(() => (resolvingCompletion = false));
        }
        return;
      }
      if (team.v2) {
        const target = phasePage();
        const authority = flowView();
        if (
          authority !== lastFlowView ||
          target !== session.page ||
          (target < 12 && !slide.contains(document.activeElement))
        )
          render(false);
        else research.refreshEvidence();
        return;
      }
      if (team.locked() || teamBlocked || session.page === 0) render(false);
    },
  });
  const research = WorkshopResearch.create({
    getSession: () => session,
    team,
    store,
    frame,
    slide,
    save,
    notify,
    render,
  });
  WorkshopEvents.bind(() => session, save);
  function phasePage() {
    const f = team.group?.flow;
    if (!f || session.page < 3) return session.page;
    if (f.phase === "math-individual") return session.page;
    if (f.phase === "math-shared")
      return session.page >= 10 && session.page <= 11 ? session.page : 10;
    if (f.phase === "complete") return 17;
    if (f.phase === "play") return 15;
    if (f.phase === "reflection") return 16;
    if (!session.research?.introSeen) return 12;
    return 13;
  }
  function mathState() {
    return team.v2 && team.group.flow.phase === "math-shared"
      ? team.sharedMath()
      : session.math;
  }
  const escape = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char],
    );
  const percent = (value) =>
    Number.isFinite(value)
      ? (value * 100).toLocaleString("nl-NL", { maximumFractionDigits: 1 }) +
        "%"
      : "—";
  const stamp = () => new Date().toISOString();
  function clockState(part) {
    let timings = (session.timing ||= {});
    if (part.research) {
      session.research ||= { version: 2, drafts: {}, trainingAttempts: [] };
      timings = session.research.timing ||= {};
    }
    return (timings[part.key] ||= { elapsed: 0, notified: false });
  }
  function updateClock(prompt = true) {
    const now = performance.now();
    let changed = false;
    if (session && clockPart && clockRunning && !session.submittedAt) {
      const state = clockState(clockPart);
      state.elapsed = Math.min(
        604800000,
        state.elapsed + Math.max(0, now - clockTick),
      );
      changed = true;
    }
    clockTick = now;
    clockPart =
      session &&
      timedParts.find(
        (part) => session.page >= part.from && session.page <= part.to,
      );
    if (team.v2 && session.page >= 12) {
      const f = team.group.flow;
      clockPart =
        f.phase === "experiment-individual" || f.phase === "experiment-shared"
          ? {
              key: "e" + f.experiment + "-" + f.phase,
              research: true,
              name:
                "Onderzoek " +
                (DobbleProtocol.experiments(f).indexOf(f.experiment) + 1) +
                (f.phase === "experiment-individual"
                  ? " zelfstandig"
                  : " vergelijken"),
              minutes: f.phase === "experiment-individual" ? 4 : 3,
            }
          : f.phase === "reflection"
            ? timedParts.at(-1)
            : null;
    }
    clockRunning = Boolean(
      clockPart &&
        !$("lesson").hidden &&
        !document.hidden &&
        !document.querySelector("dialog[open]") &&
        !discarding &&
        !stopped() &&
        !team.locked() &&
        !store.readOnly,
    );
    const display = $("workshop-clock");
    display.hidden = !clockPart || team.locked();
    if (!clockPart) return changed;
    const state = clockState(clockPart);
    const remaining = Math.max(
      0,
      Math.ceil((clockPart.minutes * 60000 - state.elapsed) / 1000),
    );
    display.textContent =
      String(Math.floor(remaining / 60)).padStart(2, "0") +
      ":" +
      String(remaining % 60).padStart(2, "0");
    display.title =
      clockPart.name +
      " · " +
      clockPart.minutes +
      " minuten richttijd. Je kunt verder werken.";
    display.setAttribute(
      "aria-label",
      clockPart.name + ", resterende richttijd " + display.textContent,
    );
    display.dataset.expired = remaining === 0;
    const touring =
      frameReady && frame.contentDocument?.querySelector("#tourLayer[open]");
    if (prompt && clockRunning && !remaining && !state.notified && !touring) {
      state.notified = true;
      $("time-description").textContent =
        "De richttijd voor " +
        clockPart.name.toLocaleLowerCase("nl-NL") +
        " is voorbij. Rond jullie laatste antwoord af en ga daarna verder. Je mag nog doorwerken.";
      $("phase-status").hidden = false;
      $("phase-status").textContent = $("time-description").textContent;
      save();
    } else if (changed && now - lastClockSave >= 15000) {
      lastClockSave = now;
      save();
    }
    return changed;
  }
  setInterval(() => updateClock(), 1000);
  function checkpointClock() {
    if (updateClock(false) && !session.submittedAt && !discarding) save();
  }
  document.addEventListener("visibilitychange", checkpointClock);
  addEventListener("pagehide", checkpointClock);
  function create(id, workshopId) {
    const value = {
      id,
      workshopId,
      version: "1.0",
      names: ["Demo-leerling"],
      informatics: [true],
      python: null,
      mode: "blocks",
      flow: { version: 2 },
      participant: {
        name: "Demo-leerling",
        groupId: null,
        roster: ["", "", ""],
        choice: "create",
        selectedGroup: "",
        individualNotice: false,
        sharedNotice: false,
      },
      startedAt: stamp(),
      updatedAt: stamp(),
      page: 0,
      furthest: 0,
      progress: 0,
      stage: stages[0],
      timing: {},
      math: WorkshopMath.create(),
      agent: null,
      runs: [],
      games: [],
      reflection: { questions, answers: {}, selected: [] },
      submittedAt: null,
      isTest: new URLSearchParams(location.search).get("test") === "1",
    };
    value.demo = true;
    WorkshopEvents.initialize(value, true);
    return value;
  }
  function save(immediate = false) {
    if (!session || store.readOnly || team.locked() || stopped()) return;
    session.updatedAt = stamp();
    session.progress = Math.round(
      (100 * session.furthest) / (stages.length - 1),
    );
    store.change(session, immediate);
  }
  function notify(message) {
    if (
      $("notice").textContent === (message || "") &&
      $("notice").hidden === !message
    )
      return;
    $("notice").hidden = !message;
    $("notice").textContent = message || "";
    if (message) $("notice").scrollIntoView({ block: "nearest" });
  }
  function heading(title, description) {
    return '<h2 tabindex="-1">' + title + "</h2><p>" + description + "</p>";
  }
  function binary(field, value, code = false) {
    return (
      '<div class="binary ' +
      (code ? "code-choice" : "") +
      '">' +
      [true, false]
        .map(
          (v) =>
            '<button type="button" class="' +
            (v ? "yes" : "no") +
            '" data-choice="' +
            field +
            '" data-value="' +
            v +
            '" aria-pressed="' +
            (value === v) +
            '">' +
            (code ? "&lt; " : "") +
            (v ? "Ja" : "Nee") +
            (code ? " /&gt;" : "") +
            "</button>",
        )
        .join("") +
      "</div>"
    );
  }
  function onboarding(page) {
    let content;
    if (session.participant) {
      if (page === 0)
        content =
          heading(
            "Wat is jouw naam?",
            "Gebruik een fictieve naam om de leerlingroute te proberen. Alles blijft in deze browser.",
          ) +
          '<div class="field"><label for="your-name">Jouw naam</label><input id="your-name" data-name="0" type="text" maxlength="48" autocomplete="given-name" ' +
          (session.participant.groupId ? "readonly" : "") +
          ' value="' +
          escape(session.participant.name || session.names[0]) +
          '"></div>' +
          team.setup(session);
      else if (page === 1)
        content =
          heading(
            "Volg jij informatica?",
            "Beantwoord deze vraag voor jezelf.",
          ) + binary(0, session.informatics[0]);
      else
        content =
          '<div class="code-mark" aria-hidden="true">&lt;/&gt;</div>' +
          heading(
            "Kun jij programmeren in Python?",
            "Je eigen ervaring bepaalt de eerste editor. Je kunt later wisselen tussen blokken en Python-stijl.",
          ) +
          binary("python", session.python, true);
      return '<div class="welcome">' + content + "</div>";
    }
    if (page === 0) {
      content =
        heading(
          "Wat zijn jullie namen?",
          "Gebruik jullie voornamen of de namen die jullie met de docent hebben afgesproken.",
        ) +
        '<div class="group-size"><span>Groepsgrootte</span>' +
        [2, 3, 4]
          .map(
            (size) =>
              '<button data-size="' +
              size +
              '" aria-label="' +
              size +
              ' leerlingen" aria-pressed="' +
              (size === session.names.length) +
              '">' +
              size +
              "</button>",
          )
          .join("") +
        "</div>" +
        '<div class="name-grid">' +
        session.names
          .map(
            (name, i) =>
              '<div class="field"><label for="name-' +
              i +
              '">Leerling ' +
              (i + 1) +
              '</label><input type="text" id="name-' +
              i +
              '" data-name="' +
              i +
              '" maxlength="48" autocomplete="off" value="' +
              escape(name) +
              '"></div>',
          )
          .join("") +
        "</div>";
    } else if (page === 1) {
      content =
        heading(
          "Volg je informatica?",
          "Geef voor iedereen in jullie groep een antwoord.",
        ) +
        session.names
          .map(
            (name, i) =>
              '<div class="member" role="group" aria-label="' +
              escape(name) +
              '"><strong>' +
              escape(name) +
              "</strong>" +
              binary(i, session.informatics[i]) +
              "</div>",
          )
          .join("");
    } else {
      content =
        '<div class="code-mark" aria-hidden="true">&lt;/&gt;</div>' +
        heading(
          "Kunnen jullie programmeren in Python?",
          "Kies Ja om jullie beloningsregels in code te schrijven. Kies Nee om met blokken te werken.",
        ) +
        binary("python", session.python, true);
    }
    return '<div class="welcome">' + content + "</div>";
  }
  function transition() {
    return (
      heading(
        "Hoe slim wordt jullie Dobble-agent?",
        "Een Dobble-agent is een computertegenstander. Hij kiest een zoektactiek om het gedeelde symbool te vinden.",
      ) +
      "<p>Jullie bepalen waarvoor hij punten krijgt. Door te oefenen leert hij welke tactiek het meeste oplevert. Onderzoek samen wat andere beloningen en spelregels doen met zijn winkans en de speelervaring.</p>" +
      '<div class="visual transition-art"><div><img src="./cards.svg" alt="Drie Dobble-kaarten"><h3>Verander het spel</h3></div><svg class="tiny-arrow" aria-hidden="true" viewBox="0 0 50 28" fill="none" stroke="#7199ca" stroke-width="2.5"><path d="M2 14h43M34 4l11 10-11 10"/></svg><div><img src="./robot.svg" alt=""><h3>Test jullie agent</h3></div></div>' +
      '<div class="goal">Jullie uitdaging is om een agent te maken die zo veel mogelijk potjes Dobble wint.</div>'
    );
  }
  function comparison() {
    const runs = session.runs;
    if (!runs.length)
      return "<p>Na jullie eerste training verschijnen hier de resultaten.</p>";
    const selected = session.reflection.selected;
    const pick = (index) => {
      const desired =
        selected[index] ||
        runs[Math.max(0, runs.length - 2 + index)]?.id ||
        runs.at(-1).id;
      return runs.find((run) => run.id === desired) || runs[0];
    };
    const pair = runs.length > 1 ? [pick(0), pick(1)] : [pick(0)];
    session.reflection.selected = pair.map((run) => run.id);
    const selectors = pair
      .map(
        (run, i) =>
          "<label>Training " +
          (i ? "B" : "A") +
          '<select data-compare="' +
          i +
          '">' +
          runs
            .map(
              (item, j) =>
                '<option value="' +
                escape(item.id) +
                '" ' +
                (run.id === item.id ? "selected" : "") +
                ">Training " +
                (j + 1) +
                "</option>",
            )
            .join("") +
          "</select></label>",
      )
      .join("");
    const rows = [
      [
        "Spelvariant",
        (r) =>
          r.params.cards +
          " kaarten · " +
          r.params.k +
          " symbolen · " +
          r.params.overlap +
          " overlap",
      ],
      ["Trainingspotjes", (r) => r.params.games],
      ["Gewonnen bij evaluatie", (r) => percent(r.evaluation.rate)],
      [
        "Gemiddelde zoekstappen",
        (r) =>
          Number(r.evaluation.avgSteps).toLocaleString("nl-NL", {
            maximumFractionDigits: 2,
          }),
      ],
      ["Winkans vaste baseline", (r) => percent(r.baseline.rate)],
    ];
    return (
      '<div class="experiments">' +
      selectors +
      '</div><div class="comparison"><table><thead><tr><th scope="col">Resultaat</th>' +
      pair
        .map((_, i) => '<th scope="col">Training ' + (i ? "B" : "A") + "</th>")
        .join("") +
      "</tr></thead><tbody>" +
      rows
        .map(
          ([name, fn]) =>
            '<tr><th scope="row">' +
            name +
            "</th>" +
            pair.map((run) => "<td>" + escape(fn(run)) + "</td>").join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table></div>"
    );
  }
  function reflection() {
    const answerField = (i) =>
      '<div class="field"><label for="reflect-' +
      i +
      '">' +
      questions[i] +
      '</label><textarea id="reflect-' +
      i +
      '" data-reflect="' +
      i +
      '" maxlength="6000">' +
      escape(session.reflection.answers[i]) +
      "</textarea></div>";
    return (
      '<div class="reflection">' +
      heading(
        "Wat hebben jullie ontdekt?",
        "Leg jullie antwoorden uit met resultaten uit jullie eigen experimenten.",
      ) +
      '<section class="experiment-compare"><h3>Vergelijk jullie trainingen</h3><div id="compare">' +
      comparison() +
      '</div><button class="quiet" data-design>Verder experimenteren</button></section>' +
      coreReflection.map(answerField).join("") +
      "<details><summary>Verder onderzoeken als er tijd over is</summary>" +
      questions
        .map((_, i) => i)
        .filter((i) => !coreReflection.includes(i))
        .map(answerField)
        .join("") +
      "</details></div>"
    );
  }
  function finish() {
    const confirmed = store.proxy && !store.dirty;
    return (
      '<div class="welcome">' +
      heading(
        confirmed
          ? "Jullie workshop is ingeleverd"
          : "Jullie workshop is afgerond",
        confirmed
          ? "De schoolopslag heeft jullie inzending ontvangen. De docent kan jullie antwoorden en experimenten bekijken."
          : store.proxy
            ? "De ontvangst is nog niet bevestigd. Houd deze pagina open of geef jullie JSON-bestand aan de docent."
            : "Download jullie antwoorden en geef het JSON-bestand aan de docent om in te leveren.",
      ) +
      '<div class="finish-actions"><button data-download>Download jullie antwoorden</button><button class="quiet" data-new>Nieuw groepje starten</button></div></div>'
    );
  }
  function nav() {
    const p = session.page;
    if (team.v2 && p >= 12 && p < 17) {
      if (session.research?.ownDesign || session.research?.inspectStrategies) {
        $("work-mode").textContent = "Zelfstandig";
        $("work-mode").className = "individual";
      }
      $("back").hidden = true;
      $("next").hidden = p !== 12;
      $("next").textContent = "Begin het onderzoek →";
      return;
    }
    $("next").hidden = $("back").hidden = p === 17 || team.locked();
    $("back").disabled = false;
    if (session.participant && team.active && p === 10)
      $("back").disabled = true;
    $("next").textContent =
      p >= 3 && p <= 11
        ? WorkshopMath.nextLabel?.(p - 3, session.math) || "Volgende →"
        : {
            12: "Maak jullie agent →",
            13: "Naar trainen →",
            14: "Naar spelen →",
            15: "Naar de reflectie →",
            16: "Workshop inleveren",
          }[p] || "Volgende →";
  }
  function showFrame() {
    const api = frame.contentWindow.agentWorkshop;
    if (!frameReady || !api) return;
    if (team.v2 && session.page >= 12 && session.page < 17) {
      research.reset();
      research.render();
      return;
    }
    if (session.agent) api.restore(session.agent);
    session.mode ||= session.python ? "code" : "blocks";
    api.open(
      $("lesson").hidden ? "inactive" : agentViews[session.page] || "inactive",
      session.mode,
    );
  }
  frame.addEventListener("load", () => {
    frameReady = true;
    showFrame();
  });
  function render(focus = true, reloadAgent = false) {
    $("research-sidebar").hidden = true;
    session.mode ||= session.python ? "code" : "blocks";
    team.reset();
    if (stopped()) {
      renderStopped();
      return;
    }
    if (team.v2) {
      lastFlowView = flowView();
      session.page = phasePage();
      session.furthest = Math.max(session.furthest, session.page);
      session.stage = stages[session.page];
    }
    const page = session.page,
      blocked = team.locked(),
      view = blocked ? null : agentViews[page];
    if (blocked || page < 3 || page > 11) WorkshopMath.unmount();
    teamBlocked = blocked;
    if (agentViews[visiblePage] && !view && frameReady)
      frame.contentWindow.agentWorkshop?.open("inactive");
    $("lesson").hidden = false;
    document.body.classList.add("learning");
    document.dispatchEvent(new Event("workshop-screen"));
    $("section-name").textContent =
      "Dobble · " +
      (page < 3
        ? "Kennismaken"
        : page < 12
          ? "Wiskunde"
          : page < 16
            ? "Informatica"
            : page === 16
              ? "Reflectie"
              : "Workshop");
    if (page >= 3 && page <= 11) {
      $("section-name").textContent =
        "Dobble · " +
        (page <= 5
          ? "Kaarten ordenen"
          : page <= 8
            ? "Grootte van een groep"
            : "Totaal aantal kaarten");
    }
    $("work-mode").textContent =
      team.v2 && team.group.flow.phase === "experiment-individual"
        ? "Zelfstandig"
        : blocked
          ? "Samen"
          : page >= 3 && page <= 9
            ? "Zelfstandig"
            : page >= 10 && page <= 16
              ? "Samen"
              : "";
    $("work-mode").className =
      $("work-mode").textContent === "Samen" ? "together" : "individual";
    $("work-mode").hidden = !$("work-mode").textContent;
    updateClock();
    $("counter").textContent = page + 1 + " / " + stages.length;
    $("progress").innerHTML = stages
      .map(
        (_, i) =>
          '<span class="' +
          (i === page ? "current" : i < page ? "done" : "") +
          '"></span>',
      )
      .join("");
    slide.hidden = Boolean(view);
    frame.hidden = !view;
    notify(team.v2 ? session.research?.actionError || "" : "");
    slide.classList.remove("research-compact");
    $("identity-status").hidden = !store.readOnly;
    $("identity-status").textContent =
      "Alleen-lezen: dit profiel is actief in een ander tabblad. Via Leerling wisselen / herstellen kun je hier verder bewerken.";
    $("identity-open").textContent =
      (session.participant?.name ||
        session.names.filter(Boolean).join(", ") ||
        "Leerling") + " · Wisselen / herstellen";
    slide.inert = store.readOnly;
    frame.inert = store.readOnly;
    $("next").disabled = store.readOnly;
    if (blocked) {
      if (frameReady) frame.contentWindow.agentWorkshop?.open("inactive");
      $("section-name").textContent = "Dobble · Samen verder";
      slide.innerHTML = team.waiting();
    } else if (page < 3) slide.innerHTML = onboarding(page);
    else if (page <= 11) {
      const state = mathState();
      WorkshopEvents.open(
        [
          "rules",
          "ordering",
          "ordering",
          "groups",
          "groups",
          "groups",
          "mini",
          "generalise",
          "generalise",
        ][page - 3],
        team.v2 && page >= 10 ? "shared" : "individual",
        !store.readOnly,
      );
      if (team.v2 && page >= 10 && !team.isLeader) {
        WorkshopMath.review(slide, page - 3, state);
        slide.insertAdjacentHTML(
          "afterbegin",
          '<p class="goal">Bespreek het bewijs op het scherm van ' +
            escape(team.group.leaderName) +
            ". Je kunt hier het opgeslagen werk bekijken.</p>",
        );
      } else
        WorkshopMath.render(slide, page - 3, state, (change) => {
          if (team.v2 && page >= 10) team.saveSharedMath(state);
          else save(Boolean(change?.checked));
          nav();
        });
      if (team.v2 && page >= 10) appendReview();
      if (team.v2 && page === 3) {
        const plan = slide.querySelector(".workshop-plan");
        if (plan) {
          plan.querySelector("h3").textContent = "Jullie onderzoeksroute";
          plan.querySelector("p").textContent =
            "Eerst onderzoek je het spel. Daarna onderzoek je beloningspunten en het aantal symbolen.";
          plan.querySelector("div").innerHTML =
            "<span><strong>12 min</strong>Wiskunde</span><span><strong>14 min</strong>Twee onderzoeken</span><span><strong>3 min</strong>Terugkijken</span>";
        }
      }
    } else if (team.v2 && page === 12) {
      frame.hidden = true;
      slide.hidden = false;
      slide.innerHTML = research.intro();
    } else if (team.v2 && page < 17) research.render();
    else if (page === 12) slide.innerHTML = transition();
    else if (view) {
      if (!frame.hasAttribute("src")) frame.src = "./agent/index.html";
      else if (frameReady) {
        if (reloadAgent) showFrame();
        else frame.contentWindow.agentWorkshop.open(view, session.mode);
      }
    } else if (page === 16) slide.innerHTML = reflection();
    else slide.innerHTML = finish();
    nav();
    if (page !== visiblePage) slide.scrollTop = 0;
    if (focus) {
      if (view) frame.focus({ preventScroll: true });
      else slide.querySelector("h2")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    visiblePage = page;
    showPhase();
    if (team.v2 && page >= 10 && page <= 11 && !team.isLeader)
      $("next").hidden = true;
  }
  function renderStopped() {
    $("research-sidebar").hidden = true;
    WorkshopMath.unmount();
    WorkshopEvents.pause();
    clockRunning = false;
    if (frameReady) frame.contentWindow.agentWorkshop?.stop();
    frame.hidden = true;
    slide.hidden = false;
    slide.inert = false;
    slide.classList.remove("research-compact");
    $("lesson").hidden = false;
    document.body.classList.add("learning");
    const left = session.lifecycle?.left,
      closed =
        session.lifecycle?.closed || team.group?.closed || store.roundClosed;
    $("section-name").textContent =
      "Dobble · " + (left ? "Groepje verlaten" : "Afgesloten");
    $("identity-open").textContent =
      (session.participant?.name || session.names.join(", ")) +
      " · Wisselen / herstellen";
    $("workshop-clock").hidden = true;
    $("work-mode").hidden = true;
    $("phase-status").hidden = true;
    $("identity-status").hidden = true;
    $("next").hidden = true;
    $("back").hidden = true;
    slide.innerHTML =
      '<h2 tabindex="-1">' +
      (left
        ? "Je bent uit het groepje gestapt"
        : "Deze workshop is afgesloten") +
      "</h2><p>" +
      escape(
        closed?.reason ||
          (left
            ? "Je werk bij dit groepje blijft bewaard."
            : "De docent heeft het werken aan deze workshop gestopt."),
      ) +
      '</p><p>Je kunt je eerdere werk bekijken en downloaden. Een afsluiting maakt onafgemaakte opdrachten niet automatisch af.</p><div class="finish-actions"><button data-new-attempt>Nieuwe poging / ander groepje</button><button data-download class="quiet">Download mijn werk</button></div><details><summary>Mijn eerdere werk bekijken</summary><label>Wiskundeopdracht<select data-stopped-math>' +
      [
        "Spelvoorwaarden",
        "Startkaart",
        "Kaarten ordenen",
        "Buitenstaander",
        "Gedeelde symbolen",
        "Kaart A",
        "Mini-Dobble",
        "Generaliseren",
        "Bewijs",
      ]
        .map((x, i) => '<option value="' + i + '">' + x + "</option>")
        .join("") +
      "</select></label><div data-stopped-review></div><h3>Opgeslagen trainingen</h3><ul>" +
      session.runs
        .map(
          (r, i) =>
            "<li>Training " +
            (i + 1) +
            ": " +
            percent(r.evaluation.rate) +
            "</li>",
        )
        .join("") +
      "</ul></details>";
    if (store.roundClosed)
      slide.querySelector("[data-new-attempt]").hidden = true;
    const review = () =>
      WorkshopMath.review(
        slide.querySelector("[data-stopped-review]"),
        Number(slide.querySelector("[data-stopped-math]").value),
        session.math,
      );
    slide.querySelector("[data-stopped-math]").onchange = review;
    slide.querySelector("details").ontoggle = (event) => {
      if (event.target.open) review();
    };
    document.dispatchEvent(new Event("workshop-screen"));
    visiblePage = -1;
  }
  function appendReview() {
    const members = team.group.individuals || [];
    const panel = document.createElement("details");
    panel.className = "earlier-work";
    panel.innerHTML =
      "<summary>Bekijk jullie eerdere antwoorden</summary><label>Leerling<select data-review-pupil>" +
      members
        .map(
          (m, i) => '<option value="' + i + '">' + escape(m.name) + "</option>",
        )
        .join("") +
      "</select></label><label>Opdracht<select data-review-page>" +
      [
        "Spelvoorwaarden",
        "Startkaart",
        "Kaarten ordenen",
        "Buitenstaander",
        "Gedeelde symbolen",
        "Kaart A met nieuw symbool",
        "Mini-Dobble",
      ]
        .map((name, i) => '<option value="' + i + '">' + name + "</option>")
        .join("") +
      "</select></label><div data-review-content></div>";
    const show = () => {
      const member =
        members[Number(panel.querySelector("[data-review-pupil]").value)];
      if (!member) return;
      WorkshopMath.review(
        panel.querySelector("[data-review-content]"),
        Number(panel.querySelector("[data-review-page]").value),
        member.math,
      );
    };
    panel
      .querySelector("summary")
      .insertAdjacentHTML(
        "afterend",
        '<div class="comparison"><table><thead><tr><th>Leerling</th><th>Groepen</th><th>Maximaal per groep</th><th>Maximaal totaal</th><th>Eigen uitleg</th></tr></thead><tbody>' +
          members
            .map(
              (m) =>
                "<tr><td>" +
                escape(m.name) +
                "</td>" +
                ["startGroups", "limit", "miniTotal", "whyGroup"]
                  .map(
                    (k) =>
                      "<td>" +
                      escape(m.math.answers[k] || "Niet ingevuld") +
                      "</td>",
                  )
                  .join("") +
                "</tr>",
            )
            .join("") +
          "</tbody></table></div>",
      );
    panel.onchange = show;
    panel.addEventListener("toggle", () => {
      if (panel.open) show();
      else render(false);
    });
    slide.append(panel);
  }
  function showPhase() {
    $("phase-status").hidden =
      session.page < 3 ||
      session.page === 17 ||
      (team.v2 &&
        (session.research?.ownDesign ||
          session.research?.inspectStrategies ||
          ["experiment-individual", "experiment-shared"].includes(
            team.group.flow.phase,
          )));
    if (!$("phase-status").hidden)
      $("phase-status").textContent = team.v2
        ? team.group.flow.phase === "math-individual"
          ? "Zelfstandig: maak je eigen antwoorden. Daarna overleg je met je groep."
          : team.group.flow.phase === "math-shared"
            ? "Samen: " + team.group.leaderName + " bewaart jullie bewijs."
            : team.group.flow.phase === "experiment-individual"
              ? "Zelfstandig: voer jouw variant uit en kies een opgeslagen resultaat."
              : "Samen: bespreek de resultaten en onderbouw jullie conclusie."
        : session.page <= 9
          ? "Werk zelfstandig aan je antwoorden."
          : "Werk samen en gebruik jullie eerdere resultaten.";
  }
  function go(page) {
    if (session.submittedAt && page !== 17) return;
    updateClock(false);
    session.page = page;
    session.stage = stages[page];
    session.furthest = Math.max(page, session.furthest);
    render();
    save(page === 17);
  }
  async function next() {
    if (enrolling || team.locked() || store.readOnly || stopped()) return;
    const page = session.page;
    if (team.v2 && page === 12) {
      session.research ||= { version: 2, drafts: {}, trainingAttempts: [] };
      session.research.introSeen = true;
      go(13);
      return;
    }
    if (page === 0 && session.names.some((n) => !n.trim())) {
      notify("Vul voor elke leerling een naam in.");
      slide
        .querySelector(
          '[data-name="' + session.names.findIndex((n) => !n.trim()) + '"]',
        )
        .focus();
      return;
    }
    if (page === 1 && session.informatics.some((v) => typeof v !== "boolean"))
      return notify("Kies bij elke naam Ja of Nee.");
    if (page === 2 && session.python === null)
      return notify("Kies met jullie groep Ja of Nee.");
    if (page === 0 && session.participant && !session.participant.groupId) {
      enrolling = true;
      $("next").disabled = true;
      try {
        save(true);
        await team.enroll();
        go(1);
      } catch (error) {
        notify(error.message);
      } finally {
        enrolling = false;
        $("next").disabled = false;
      }
      return;
    }
    if (page >= 3 && page <= 11 && !WorkshopMath.next(page - 3, mathState())) {
      nav();
      return;
    }
    if (team.v2 && page >= 10 && page <= 11) {
      if (!team.isLeader) return;
      team.saveSharedMath(mathState());
      try {
        await team.flushSharedMath();
        if (page === 11) {
          await team.act("math-complete");
          go(12);
        } else go(11);
      } catch (error) {
        notify(error.message);
      }
      return;
    }
    if (page === 9 && session.participant?.groupId) {
      try {
        await team.ready();
      } catch (error) {
        notify(error.message);
      }
      return;
    }
    if (page === 14 && !frame.contentWindow.agentWorkshop?.canPlay())
      return notify(
        "Train jullie agent eerst met deze spelinstellingen. Daarna kunnen jullie tegen hem spelen.",
      );
    if (page === 16) {
      const missing =
        coreReflection.find((i) => !session.reflection.answers[i]?.trim()) ??
        -1;
      if (missing !== -1) {
        notify("Vul de reflectievraag nog in voordat jullie inleveren.");
        $("reflect-" + missing).focus();
        return;
      }
      $("submit-dialog").showModal();
      return;
    }
    go(page + 1);
  }
  slide.addEventListener("input", (event) => {
    if (session.submittedAt) return;
    const el = event.target;
    if (el.dataset.name !== undefined) {
      session.names[Number(el.dataset.name)] = el.value;
      if (session.participant) {
        session.participant.name = el.value;
        session.participant.roster[0] = el.value;
      }
    } else if (el.dataset.roster !== undefined)
      session.participant.roster[Number(el.dataset.roster)] = el.value;
    else if (el.dataset.reflect !== undefined)
      session.reflection.answers[el.dataset.reflect] = el.value;
    else return;
    notify("");
    save();
  });
  slide.addEventListener("change", (event) => {
    if (event.target.hasAttribute("data-team-select")) {
      session.participant.selectedGroup = event.target.value;
      save();
      return;
    }
    if (event.target.dataset.compare === undefined) return;
    session.reflection.selected[Number(event.target.dataset.compare)] =
      event.target.value;
    $("compare").innerHTML = comparison();
    save();
  });
  slide.addEventListener("click", (event) => {
    const b = event.target.closest("button");
    if (!b) return;
    if (b.dataset.teamChoice) {
      session.participant.choice = b.dataset.teamChoice;
      save();
      render(false);
      if (b.dataset.teamChoice === "join")
        team
          .refreshList()
          .then(() => render(false))
          .catch((error) => notify(error.message));
      return;
    }
    if (b.dataset.teamSize) {
      session.participant.roster = Array.from(
        { length: Number(b.dataset.teamSize) },
        (_, i) => session.participant.roster[i] || "",
      );
      save();
      render(false);
      return;
    }
    if (b.hasAttribute("data-team-refresh")) {
      team
        .refreshList()
        .then(() => render(false))
        .catch((error) => notify(error.message));
      return;
    }
    if (b.hasAttribute("data-team-poll")) {
      team.poll();
      return;
    }
    if (b.hasAttribute("data-download")) {
      store.download(session);
      exported = true;
      return;
    }
    if (b.hasAttribute("data-new-attempt")) {
      newAttempt().catch((e) => notify(e.message));
      return;
    }
    if (b.hasAttribute("data-new")) {
      if ((!store.proxy || store.dirty) && !exported)
        return notify("Download eerst jullie antwoorden voor de docent.");
      store.clear();
      location.reload();
      return;
    }
    if (session.submittedAt) return;
    if (b.hasAttribute("data-design")) {
      go(13);
      return;
    }
    if (b.dataset.size) {
      const count = Number(b.dataset.size);
      session.names = Array.from(
        { length: count },
        (_, i) => session.names[i] || "",
      );
      session.informatics = Array.from(
        { length: count },
        (_, i) => session.informatics[i] ?? null,
      );
    } else if (b.dataset.choice !== undefined) {
      const value = b.dataset.value === "true";
      if (b.dataset.choice === "python") {
        session.python = value;
        session.mode = value ? "code" : "blocks";
      } else session.informatics[Number(b.dataset.choice)] = value;
    } else return;
    const { choice, size, value } = b.dataset;
    render(false);
    save();
    slide
      .querySelector(
        size
          ? '[data-size="' + size + '"]'
          : '[data-choice="' + choice + '"][data-value="' + value + '"]',
      )
      ?.focus();
  });
  window.addEventListener("agentchange", ({ detail }) => {
    if (
      !session ||
      session.submittedAt ||
      discarding ||
      switchingIdentity ||
      team.locked() ||
      stopped() ||
      store.readOnly ||
      !detail?.snapshot
    )
      return;
    research.changed(detail);
  });
  function status(state, label, detail) {
    $("save-status").textContent = label;
    $("storage-info").dataset.state = state;
    saveDetail = detail;
    $("storage-detail").textContent = detail;
    $("retry").hidden = !store.proxy || state === "saved";
    $("retry").textContent = store.conflict
      ? "Laad de opgeslagen versie"
      : "Nu synchroniseren";
    if (session?.submittedAt && visiblePage === 17) slide.innerHTML = finish();
  }
  $("next").onclick = next;
  $("exit-workshop").onclick = () => {
    updateClock(false);
    if (frameReady) frame.contentWindow.agentWorkshop?.stop();
    $("exit-leave").hidden =
      !session.participant?.groupId ||
      Boolean(session.lifecycle?.left) ||
      store.readOnly;
    $("exit-discard").hidden =
      Boolean(
        session.participant?.groupId &&
          !session.submittedAt &&
          (team.active ||
            team.group?.members.filter((m) => m.joined).length !== 1),
      ) ||
      stopped() ||
      store.readOnly;
    $("exit-description").textContent = session.submittedAt
      ? store.proxy && !store.dirty
        ? "Jullie inzending blijft bij de docent. Bewaar deze afronding of begin straks met een nieuw groepje."
        : "Jullie inlevering is nog niet bevestigd. Bewaar jullie werk of download de antwoorden via Jullie voortgang."
      : "Bewaar jullie werk om later verder te gaan, of wis deze poging voor een nieuwe start.";
    if (session.participant?.groupId && !session.submittedAt)
      $("exit-description").textContent =
        "Bewaar en sluit af om later in hetzelfde groepje verder te werken, of verlaat het groepje. Je eerdere werk blijft dan bij dit groepje bewaard.";
    $("exit-discard").textContent = session.submittedAt
      ? "Nieuw groepje na afsluiten"
      : "Wissen en afsluiten";
    $("exit-error").hidden = true;
    $("exit-dialog").returnValue = "";
    $("exit-dialog").showModal();
    updateClock(false);
  };
  function leaveWorkshop() {
    try {
      sessionStorage.setItem(exitKey, "1");
    } catch {}
    document.body.classList.remove("learning");
    $("lesson").hidden = true;
    $("start").textContent = "Verdergaan";
    updateClock(false);
    document.dispatchEvent(new Event("workshop-screen"));
    $("start").focus({ preventScroll: true });
  }
  $("exit-save").onclick = async () => {
    $("exit-save").disabled = true;
    updateClock(false);
    if (!session.submittedAt) save(true);
    try {
      if (!stopped()) {
        await team.flushSharedMath();
        await store.flush();
      }
    } catch (error) {
      $("save-status").textContent = "Lokaal bewaard; nog niet bevestigd";
      saveDetail =
        error.message +
        " Open later op dit apparaat om verder te synchroniseren.";
    }
    $("exit-save").disabled = false;
    $("exit-dialog").close("saved");
    leaveWorkshop();
  };
  $("exit-leave").onclick = () => {
    $("exit-dialog").close("saved");
    $("leave-error").hidden = true;
    $("leave-dialog").showModal();
  };
  $("confirm-leave").onclick = async () => {
    const button = $("confirm-leave");
    button.disabled = true;
    try {
      if (frameReady) frame.contentWindow.agentWorkshop?.stop();
      save(true);
      await team.leave();
      $("leave-dialog").close();
      await newAttempt();
      notify("Je bent uit het groepje gestapt. Kies een nieuw groepje.");
    } catch (error) {
      $("leave-error").textContent = error.message;
      $("leave-error").hidden = false;
    } finally {
      button.disabled = false;
    }
  };
  async function newAttempt() {
    const name = session.participant?.name || "";
    await store.newIdentity();
    if (name && session.participant) {
      session.names[0] = name;
      session.participant.name = name;
      session.participant.roster[0] = name;
      save();
    }
    render();
  }
  $("exit-discard").onclick = async () => {
    discarding = true;
    const buttons = [...$("exit-dialog").querySelectorAll("button")];
    buttons.forEach((button) => (button.disabled = true));
    const label = $("exit-discard").textContent;
    $("exit-discard").textContent = "Bezig met afsluiten…";
    $("exit-error").hidden = true;
    try {
      await store.discard();
      // Reload also clears the embedded editor, training worker and all in-memory answers.
      try {
        sessionStorage.removeItem(exitKey);
      } catch {}
      session = undefined;
      location.reload();
    } catch (error) {
      discarding = false;
      $("exit-error").textContent = error.message;
      $("exit-error").hidden = false;
      $("exit-discard").textContent = label;
      buttons.forEach((button) => (button.disabled = false));
    }
  };
  $("exit-dialog").addEventListener("cancel", (event) => {
    if (discarding) event.preventDefault();
  });
  for (const id of ["exit-dialog", "time-dialog", "phase-dialog"])
    $(id).addEventListener("close", () => {
      if (
        discarding ||
        $("lesson").hidden ||
        (id === "exit-dialog" && $("exit-dialog").returnValue === "saved")
      )
        return;
      if (frameReady && agentViews[session.page])
        frame.contentWindow.agentWorkshop?.open(
          agentViews[session.page],
          session.mode,
        );
      updateClock(false);
    });
  $("back").onclick = () => {
    if (session.participant && team.active && session.page <= 10) return;
    if (session.page > 0) go(session.page - 1);
    else {
      leaveWorkshop();
      if (!session.submittedAt) save(true);
    }
  };
  $("storage-info").onclick = () => {
    $("storage-detail").textContent = saveDetail;
    $("storage-dialog").showModal();
  };
  $("export").onclick = () => {
    store.download(session);
    exported = true;
  };
  $("retry").onclick = async () => {
    $("retry").disabled = true;
    try {
      await store.retry();
    } catch (error) {
      $("storage-detail").textContent = error.message;
      notify(error.message);
    } finally {
      $("retry").disabled = false;
    }
  };
  document
    .querySelectorAll("[data-close]")
    .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
  $("confirm-submit").onclick = () => {
    $("submit-dialog").close();
    if (team.v2) {
      research.submit();
      return;
    }
    session.submittedAt = stamp();
    go(17);
  };
  function received(remote) {
    const different = session?.id !== remote.id;
    if (different) {
      switchingIdentity = true;
      try {
        if (frameReady) {
          const api = frame.contentWindow.agentWorkshop;
          if (api?.reset) api.reset();
          else api?.stop();
        }
      } finally {
        switchingIdentity = false;
      }
      WorkshopEvents.pause();
      clockPart = null;
      clockTick = performance.now();
    }
    clockRunning = false;
    session = remote;
    if (store.readOnly && frameReady) frame.contentWindow.agentWorkshop?.stop();
    if (different) {
      team.reset();
      research.reset();
      store.pause(false);
    }
    WorkshopEvents.initialize(session);
    if (different && !store.readOnly) research.interrupt();
    if (!$("lesson").hidden) render(false, different);
    if (session.participant?.groupId) team.poll();
  }
  addEventListener("workshop-reset", () => {
    for (const dialog of document.querySelectorAll("dialog[open]"))
      dialog.close();
    try {
      sessionStorage.removeItem(exitKey);
    } catch {}
    render(false);
    notify(
      "De docent heeft je groepje en poging verwijderd. Je begint opnieuw.",
    );
  });
  $("identity-open").onclick = () => {
    if (frameReady) frame.contentWindow.agentWorkshop?.stop();
    $("identity-name").textContent = session.names.join(", ");
    $("recovery-code").textContent = store.recoveryCode;
    $("profile-list").innerHTML = store
      .profiles()
      .map(
        (p) =>
          '<option value="' +
          p.id +
          '" ' +
          (p.id === session.id ? "selected" : "") +
          ">" +
          escape(p.name) +
          "</option>",
      )
      .join("");
    $("identity-error").textContent = "";
    $("take-profile").hidden = !store.readOnly;
    $("identity-dialog").showModal();
  };
  async function identityAction(fn, method) {
    try {
      if (frameReady) frame.contentWindow.agentWorkshop?.stop();
      save(true);
      await fn();
      if (method && session.participant?.groupId) {
        WorkshopEvents.record("recovery", "identity", { method });
        save(true);
        await store.flush();
      }
      $("recover-input").value = "";
      $("identity-dialog").close();
      render(false);
      if (session.participant?.groupId) team.poll();
    } catch (e) {
      $("identity-error").textContent = e.message;
    }
  }
  $("switch-profile").onclick = () =>
    identityAction(
      () => store.switchIdentity($("profile-list").value),
      "Wisselen naar lokaal geautoriseerd profiel",
    );
  $("new-profile").onclick = () => identityAction(() => store.newIdentity());
  $("recover-profile").onclick = () =>
    identityAction(
      () => store.recover($("recover-input").value),
      "Herstel met persoonlijke code",
    );
  $("take-profile").onclick = () =>
    identityAction(() => {
      store.takeOver();
      research.interrupt();
    });
  $("copy-recovery").onclick = () =>
    navigator.clipboard
      .writeText(store.recoveryCode)
      .then(() => {
        $("copy-recovery").textContent = "Gekopieerd";
      })
      .catch(() => {
        $("identity-error").textContent =
          "Selecteer de code en kopieer deze zelf.";
      });
  async function start() {
    $("start").disabled = true;
    try {
      session = await store.start(create, status, received);
      WorkshopEvents.initialize(session);
      research.interrupt();
      render();
      if (session.participant?.groupId) team.poll();
    } catch {
      $("start").textContent = "Opnieuw openen";
      $("start").title = "Open de workshop via HTTPS of localhost.";
    } finally {
      $("start").disabled = false;
    }
  }
  window.DobbleDemo = {
    async open(target) {
      if (!session) await start();
      if (!session) return;
      if (!target) { render(false); return; }
      frame.contentWindow?.agentWorkshop?.stop();
      session.submittedAt = null;
      const g = team.group, f = g.flow;
      session.research ||= {version:2, drafts:{}, trainingAttempts:[]};
      Object.assign(session.research, {free:false, ownDesign:false, inspectStrategies:false, optionalStudy:false, actionError:''});
      const parts = {
        names:[0,'math-individual'], background:[1,'math-individual'], python:[2,'math-individual'],
        rules:[3,'math-individual'], start:[4,'math-individual'], order:[5,'math-individual'],
        outsider:[6,'math-individual'], symbols:[7,'math-individual'], cardA:[8,'math-individual'], mini:[9,'math-individual'],
        generalise:[10,'math-shared'], proof:[11,'math-shared'], intro:[12,'experiment-individual'],
        rewards:[13,'experiment-individual',2], compareRewards:[13,'experiment-shared',2],
        cards:[13,'experiment-individual',3], compareCards:[13,'experiment-shared',3],
        reflection:[16,'reflection'], play:[15,'play'], free:[13,'play']
      };
      const part = parts[target] || parts.names;
      f.phase = part[1]; f.experiment = part[2] || f.experiment;
      if (part[0] >= 13) {
        session.research.introSeen = true;
        for (const sample of part[1] !== 'experiment-individual' ? globalThis.DobbleDemoRuns || [] : []) {
          if (part[1] === 'experiment-shared' && sample.experimentId !== f.experiment) continue;
          if (!session.runs.some(r => r.id === sample.id)) session.runs.push(structuredClone(sample));
        }
        if (part[1] !== 'experiment-individual') for (const t of f.tasks) {
          if (part[1] === 'experiment-shared' && t.experiment !== f.experiment) continue;
          if (f.selected[t.id]) continue;
          const run = session.runs.find(r => r.taskId === t.id);
          if (run) f.selected[t.id] = {studentId:session.id, runId:run.id, run:structuredClone(run), demo:true};
        }
      }
      if (part[1] === 'experiment-individual' && part[0] === 13) {
        const t = f.tasks.find(t => t.experiment === f.experiment);
        session.research.activeTask = t.id;
        session.research.drafts[t.id] ||= {};
        session.research.drafts[t.id].step = 'design';
        session.research.editConfirmed = t.id;
      }
      if (target === 'free') session.research.free = true;
      research.reset(); visiblePage = -1; go(part[0]);
      document.getElementById('demo-parts').value = target in parts ? target : 'names';
    },
    reset() { store.clear(); location.href = './index.html'; }
  };
  $("start").onclick = () => {
    try {
      sessionStorage.removeItem(exitKey);
    } catch {}
    if (session) render();
    else start();
  };
  let exited = false;
  try {
    exited = sessionStorage.getItem(exitKey) === "1";
  } catch {}
  if (store.hasExisting()) {
    if (exited) $("start").textContent = "Verdergaan";
    else start();
  }
})();
