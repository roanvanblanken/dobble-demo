window.WorkshopResearch = (() => {
  "use strict";
  const P = DobbleProtocol,
    h = (v) =>
      String(v ?? "").replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c],
      ),
    clone = structuredClone;
  const pct = (v) =>
    Number.isFinite(v)
      ? (100 * v).toLocaleString("nl-NL", { maximumFractionDigits: 1 }) + "%"
      : "Onbekend";
  const num = (v) =>
    Number.isFinite(v)
      ? v.toLocaleString("nl-NL", { maximumFractionDigits: 2 })
      : "Onbekend";
  const reflections = [
    "Welke beloningskeuze werkte volgens jullie het beste? Gebruik een resultaat en de gekozen zoekstrategie.",
    "Hoe leert de agent van jullie punten, en wat ligt vooraf vast in het programma?",
  ];
  const hintTexts = [
    "Controleer welke instelling je mag veranderen. Houd alle andere instellingen gelijk.",
    "Vergelijk de agent met de vaste baseline bij dezelfde spelvariant.",
    "Bekijk naast de winkans ook hoeveel symbolen de agent gemiddeld bekijkt. Een groter getal kan bij meer symbolen toch een kleiner aandeel zijn.",
  ];
  function create({
    getSession,
    team,
    store,
    frame,
    slide,
    save,
    notify,
    render,
  }) {
    let mounted = "",
      busy = false,
      lastEvidenceHTML = "";
    const s = () => getSession(),
      api = () => frame.contentWindow?.agentWorkshop;
    const sidebar = document.getElementById("research-sidebar");
    function init() {
      const a = s();
      a.research ||= { version: 2, drafts: {}, trainingAttempts: [] };
      a.research.drafts ||= {};
      a.research.trainingAttempts ||= [];
      return a.research;
    }
    const flow = () => team.group?.flow;
    const ownTasks = () =>
      flow()?.tasks.filter(
        (t) => t.experiment === flow().experiment && t.ownerId === s().id,
      ) || [];
    function task() {
      const r = init(),
        tasks = ownTasks();
      return (
        tasks.find((t) => t.id === r.activeTask) ||
        tasks.find((t) => !flow().selected[t.id] && !flow().waivers[t.id]) ||
        tasks[0]
      );
    }
    function mode() {
      return s().mode || (s().python ? "code" : "blocks");
    }
    function intro() {
      return '<h2 tabindex="-1">Hoe leert een Dobble-agent?</h2><p>Je ontwerpt beloningen en onderzoekt het effect op zijn zoekgedrag.</p><ol class="learning-cycle"><li><img src="./cards.svg" alt="">De agent krijgt twee kaarten.</li><li>Hij kiest uit zes zoekstrategieën.</li><li>Hij zoekt naar het gedeelde symbool.</li><li>Jouw regels geven punten voor wat er gebeurt.</li><li>Zijn voorkeur voor een strategie wordt bijgewerkt.</li></ol><p>Als meerdere beloningsregels gelden, tellen hun punten bij elkaar op. Je kiest welke gedragingen je positief of negatief waardeert en voorspelt het effect.</p><p>Iedere training begint opnieuw. Daarna test je de agent op aparte testpotjes en vergelijk je hem met een bot die willekeurig een zoekstrategie kiest.</p><details><summary>Wat bedoelen we met een zoekstrategie?</summary><p>Bijvoorbeeld grote afbeeldingen eerst of van links naar rechts. Je kunt de zes strategieën op hetzelfde kaartenpaar onderzoeken via het zijpaneel.</p></details>';
    }
    function hints(id) {
      return (
        "<details data-research-hints><summary>Hulp bij het onderzoek</summary>" +
        hintTexts
          .map(
            (text, i) =>
              '<details data-hint-id="' +
              h(id) +
              '" data-hint-text="' +
              h(text) +
              '"><summary>Hint ' +
              (i + 1) +
              "</summary><p>" +
              h(text) +
              "</p></details>",
          )
          .join("") +
        "<p>Wat verwacht je dat er verandert? Waardoor zou dat kunnen komen?</p></details>"
      );
    }
    function roster() {
      const f = flow();
      return (
        '<ul class="research-roster">' +
        f.tasks
          .filter((t) => t.experiment === f.experiment)
          .map(
            (t) =>
              "<li><strong>" +
              h(P.variants[t.variant]) +
              "</strong><span>" +
              h(
                team.group.members.find((m) => m.id === t.ownerId)?.name ||
                  "Niet toegewezen",
              ) +
              "</span><span>" +
              (f.selected[t.id]
                ? "Resultaat bevestigd"
                : f.waivers[t.id]
                  ? "Vrijgegeven door docent"
                  : "Nog geen resultaat gekozen") +
              "</span></li>",
          )
          .join("") +
        "</ul>"
      );
    }
    function taskTitle(t) {
      if (t.variant === "remove") return "Laat één beloning weg";
      if (t.variant === "add") return "Voeg één beloning toe";
      if (t.variant === "lower") return "Geef minder punten";
      if (t.variant === "higher") return "Geef meer punten";
      if (t.experiment === 3)
        return "Train met " + P.configuration(t).k + " symbolen per kaart";
      return t.variant === "repeat"
        ? "Herhaal de basistraining"
        : "Train de basisagent";
    }
    function taskHelp(t) {
      return (
        '<details class="research-help"><summary>Basisregels en taakverdeling</summary>' +
        "<p>De basisregels zijn: ronde gewonnen +3, ronde verloren −3 en match binnen twee zoekstappen +2. De overige instellingen staan vast.</p>" +
        roster() +
        hints(t.id) +
        "</details>"
      );
    }
    function individual() {
      const f = flow(),
        t = task(),
        r = init();
      if (!t) {
        hideFrame();
        slide.innerHTML =
          "<h2>Overleg met je groepje</h2>" +
          roster() +
          "<p>Er is nog geen variant aan jouw profiel toegewezen. De docent kan de taakverdeling aanpassen.</p>";
        return;
      }
      r.activeTask = t.id;
      const cfg = P.configuration(t, {}, f.condition),
        draft = (r.drafts[t.id] ||= {}),
        rs = s().runs.filter((x) => x.taskId === t.id),
        chosen = f.selected[t.id],
        pending = ownTasks().find(
          (x) => x.id !== t.id && !f.selected[x.id] && !f.waivers[x.id],
        ),
        selectedRun =
          rs.find((x) => x.id === draft.runId) ||
          rs.find((x) => x.id === chosen?.runId) ||
          rs.at(-1),
        step =
          draft.step === "result" && !selectedRun
            ? "design"
            : draft.step || (selectedRun ? "result" : "design");
      if (chosen || f.waivers[t.id]) {
        if (r.editConfirmed === t.id && !store.readOnly) {
          // A confirmed run stays available as evidence while a replacement is investigated.
        } else {
          hideFrame();
          slide.innerHTML =
            '<div class="research-finished"><h2 tabindex="-1">Jouw opdracht is klaar</h2>' +
            "<p>" +
            h(taskTitle(t)) +
            ": " +
            (chosen ? "resultaat bevestigd." : "vrijgegeven door de docent.") +
            "</p>" +
            (pending
              ? '<p>Je hebt nog één opdracht voor deze vergelijking.</p><button class="primary" data-research-next-task="' +
                h(pending.id) +
                '">Start je volgende opdracht</button>'
              : "<p>Wacht tot de anderen hun resultaat hebben bevestigd. Daarna vergelijken jullie samen.</p>") +
            "<div data-waiting-results>" +
            comparison(f.experiment) +
            "</div>" +
            (chosen && !store.readOnly
              ? "<button data-research-revise>Eigen proef aanpassen en opnieuw trainen</button>"
              : "") +
            taskHelp(t) +
            "</div>";
          return;
        }
      }
      slide.classList.add("research-compact");
      frame.hidden = store.readOnly || step === "result";
      slide.hidden = false;
      slide.innerHTML =
        '<div class="research-heading"><div><p class="research-stage">Onderzoek ' +
        (P.experiments(f).indexOf(f.experiment) + 1) +
        " van 2 / " +
        {
          design: "Stap 1: beloningen",
          train: "Stap 2: trainen",
          result: "Stap 3: resultaat",
        }[step] +
        '</p><h2 tabindex="-1">' +
        h(taskTitle(t)) +
        '</h2><p class="task-instruction">' +
        h(
          step === "design"
            ? instruction(t, f.condition)
            : step === "train"
              ? "Noteer wat je verwacht en klik op Start training. De agent oefent 1.500 potjes."
              : "Bekijk de uitkomst en bevestig het resultaat voor jullie vergelijking.",
        ) +
        '</p></div><div class="research-tools">' +
        (step === "design"
          ? '<button class="primary" data-research-view="train">Controleer en naar trainen</button>'
          : '<button class="research-back" data-research-view="design">Beloningen aanpassen</button>') +
        "<button data-research-restart>Opnieuw beginnen met deze proef</button>" +
        (draft.beforeRestart
          ? "<button data-research-undo-restart>Vorig ontwerp terugzetten</button>"
          : "") +
        '</div></div><p data-research-error role="alert" hidden></p>' +
        (step === "result" && selectedRun
          ? '<div class="research-outcome"><div><strong>' +
            pct(selectedRun.evaluation.rate) +
            "</strong><span>testpotjes gewonnen</span></div><div><strong>" +
            num(selectedRun.evaluation.avgSteps) +
            "</strong><span>gemiddelde zoekstappen</span></div></div>" +
            '<div class="research-result-actions"><button class="primary" data-research-select ' +
            (busy || store.readOnly ? "disabled" : "") +
            ">Bevestig dit resultaat</button>" +
            '<button data-research-view="train">Nog een keer trainen</button></div>' +
            (rs.length > 1
              ? '<details class="research-help"><summary>Eerdere trainingen</summary><label>Gebruik een andere training<select data-selected-run>' +
                rs
                  .map(
                    (x, i) =>
                      '<option value="' +
                      h(x.id) +
                      '" ' +
                      (selectedRun.id === x.id ? "selected" : "") +
                      ">Training " +
                      (i + 1) +
                      ": " +
                      pct(x.evaluation.rate) +
                      "</option>",
                  )
                  .join("") +
                "</select></label></details>"
              : "")
          : "") +
        taskHelp(t);
      slide.classList.toggle("research-summary", step === "result");
      WorkshopEvents.open(t.id, "individual", !store.readOnly);
      if (!frame.hasAttribute("src")) frame.src = "./agent/index.html";
      if (api() && mounted !== s().id + ":" + t.id) {
        api().stop();
        if (draft.snapshot) api().restore(draft.snapshot);
        api().configureExperiment({
          task: t,
          config: cfg,
          condition: f.condition,
          restored: Boolean(draft.snapshot),
          reset: !draft.snapshot,
          startFromReference: true,
          focused: true,
        });
        api().open(
          step === "design" ? "design" : "train",
          draft.snapshot?.design?.mode || mode(),
        );
        mounted = s().id + ":" + t.id;
      } else if (api()) api().open(step === "design" ? "design" : "train");
    }
    function instruction(t, condition) {
      if (t.variant === "reference" || t.variant === "repeat")
        return (
          "Dit is de basisagent voor de vergelijking. Laat de drie basisregels en hun punten ongewijzigd. " +
          (t.experiment === 3
            ? "De andere proeven veranderen het aantal symbolen."
            : t.experiment === 1
              ? "De andere proeven voegen een positieve regel toe of laten er één weg."
              : "De andere proeven passen de punten aan.")
        );
      if (t.experiment === 1) {
        if (t.variant === "remove")
          return "Kies zelf welke positieve basisvoorwaarde je weglaat. Voorspel wat dit doet met het zoekgedrag. Houd de andere regels gelijk.";
        if (t.variant === "add")
          return "Kies zelf één extra positieve voorwaarde en geef die +2 punten. Welke verandering verwacht je? Houd de basisregels gelijk.";
        return "Laat de drie beloningsregels hieronder staan. Klik op Controleer en naar trainen.";
      }
      if (t.experiment === 2)
        return (
          "Verander hieronder alleen de punten voor ‘" +
          (mode() === "code" ? "if " + condition + ":" : P.names[condition]) +
          (t.variant === "lower"
            ? "’: kies zelf een lager positief puntenaantal."
            : t.variant === "higher"
              ? "’: kies zelf een hoger puntenaantal."
              : "’: gebruik de basiswaarde.") +
          " Voorspel het effect en laat de andere regels gelijk."
        );
      return (
        "Gebruik " +
        P.configuration(t, {}, condition).k +
        " symbolen per kaart. Dit aantal is de toegewezen proefinstelling. Voorspel het effect, train en vergelijk daarna met de andere aantallen. De beloningen blijven gelijk."
      );
    }
    function hideFrame() {
      frame.hidden = true;
      slide.hidden = false;
      slide.classList.remove("research-compact", "research-summary");
      if (api()) api().open("inactive");
    }
    function comparison(e) {
      const f = flow(),
        ts = f.tasks.filter((t) => t.experiment === e),
        rows = ts.map((t) => ({ t, run: f.selected[t.id]?.run }));
      return (
        '<div class="comparison research-comparison"><table><caption>' +
        h(P.titles[e]) +
        '</caption><thead><tr><th scope="col">Opdracht</th><th scope="col">Testpotjes gewonnen</th><th scope="col">Gemiddelde zoekstappen</th>' +
        (e === 3 ? '<th scope="col">Aandeel symbolen bekeken</th>' : "") +
        "</tr></thead><tbody>" +
        rows
          .map(
            ({ t, run }) =>
              '<tr><th scope="row">' +
              h(
                P.variants[t.variant] === "Referentie"
                  ? "Basisagent"
                  : P.variants[t.variant],
              ) +
              "<small>" +
              h(
                team.group.members.find((m) => m.id === t.ownerId)?.name ||
                  "Niet toegewezen",
              ) +
              "</small></th>" +
              (run
                ? "<td>" +
                  pct(run.evaluation.rate) +
                  "</td><td>" +
                  num(run.evaluation.avgSteps) +
                  "</td>" +
                  (e === 3
                    ? "<td>" +
                      pct(run.evaluation.avgSteps / run.params.k) +
                      "</td>"
                    : "")
                : '<td colspan="' +
                  (e === 3 ? "3" : "2") +
                  '">' +
                  h(f.waivers[t.id]?.reason || "Nog geen resultaat") +
                  "</td>") +
              "</tr>",
          )
          .join("") +
        "</tbody></table></div>" +
        '<details class="research-help"><summary>Beloningsregels en leercurves bekijken</summary><div class="research-results">' +
        rows
          .map(
            ({ t, run }) =>
              "<article><h3>" +
              h(P.variants[t.variant]) +
              "</h3><p>" +
              h(team.group.members.find((m) => m.id === t.ownerId)?.name) +
              "</p>" +
              (run
                ? "<p>Willekeurige bot: " +
                  pct(run.baseline.rate) +
                  ". " +
                  run.params.k +
                  " symbolen, " +
                  run.params.cards +
                  " kaarten.</p><ul>" +
                  run.params.rules
                    .filter((x) => x.enabled !== false)
                    .map(
                      (x) =>
                        "<li>" +
                        h(x.label || P.names[x.id]) +
                        ": " +
                        num(x.points) +
                        "</li>",
                    )
                    .join("") +
                  "</ul>" +
                  curve(run.series)
                : "<p>Geen resultaat beschikbaar. " +
                  h(f.waivers[t.id]?.reason || "Nog niet gekozen.") +
                  "</p>") +
              "</article>",
          )
          .join("") +
        "</div></details>"
      );
    }
    function curve(series) {
      const ps = (series || [])
        .map(
          (p) => 10 + (280 * p.games) / P.base.games + "," + (95 - 80 * p.rate),
        )
        .join(" ");
      return (
        '<svg viewBox="0 0 300 115" role="img" aria-label="Winkans tijdens training, van 0 tot 100 procent, 0 tot 1500 potjes"><path d="M10 15V95H290" fill="none" stroke="#a3b4c5"/><polyline points="' +
        ps +
        '" fill="none" stroke="#145f9e" stroke-width="2"/><text x="10" y="110" font-size="9">0</text><text x="260" y="110" font-size="9">1500</text></svg>'
      );
    }
    function shared() {
      hideFrame();
      const f = flow(),
        r = init(),
        answers = r.shortComparisonDrafts?.[f.experiment] || ["", ""];
      slide.innerHTML =
        '<p class="research-stage">Onderzoek ' +
        (P.experiments(f).indexOf(f.experiment) + 1) +
        ' van 2 / Samen</p><h2 tabindex="-1">Vergelijk jullie resultaten</h2><p>' +
        h(P.questions[f.experiment]) +
        " Vergelijk jullie uitkomsten in de tabel.</p>" +
        comparison(f.experiment) +
        (team.isLeader
          ? (f.experiment === 3
              ? [
                  "Wat verandert er in winkans en zoekstappen bij meer symbolen? Gebruik ook het aandeel bekeken symbolen.",
                  "Hoe verklaar je de verschillen, en wat kun je uit deze proef niet concluderen?",
                ]
              : [
                  "Welke beloningskeuze maakten jullie en welk verschil zie je met de basisagent? Gebruik de metingen.",
                  "Hoe verklaar je dit vanuit de beloningen en de gekozen zoekstrategie?",
                ]
            )
              .map(
                (q, i) =>
                  '<label class="field">' +
                  q +
                  '<textarea data-conclusion="' +
                  i +
                  '" maxlength="6000">' +
                  h(answers[i]) +
                  "</textarea></label>",
              )
              .join("") +
            (f.experiment === 1 && P.experiments(f).includes(2)
              ? '<details class="research-help"><summary>Andere beloning kiezen voor experiment 2</summary><label>Welke beloning?<select data-weight-condition><option value="quick" ' +
                (r.condition !== "win" ? "selected" : "") +
                '>Match binnen twee zoekstappen (+2)</option><option value="win" ' +
                (r.condition === "win" ? "selected" : "") +
                ">Ronde gewonnen (+3)</option></select></label></details>"
              : "") +
            "<button data-research-conclusion " +
            (busy ? "disabled" : "") +
            ">Conclusie bewaren en verder</button>"
          : '<p class="goal">Bespreek de resultaten samen. ' +
            h(team.group.leaderName) +
            " bewaart jullie conclusie.</p>") +
        hints("comparison-" + f.experiment);
      WorkshopEvents.open(
        "comparison-" + f.experiment,
        "shared",
        team.isLeader && !store.readOnly,
      );
    }
    function ownDesign() {
      const r = init(),
        step = r.ownStep || "design",
        runs = s().runs.filter((x) => x.taskId === "own-design"),
        run = runs.at(-1);
      slide.hidden = false;
      slide.classList.add("research-compact");
      slide.classList.toggle("research-summary", step === "result");
      frame.hidden = store.readOnly || step === "result";
      slide.innerHTML =
        '<h2 tabindex="-1">Ontwerp je eigen agent</h2><p>Kies zelf welke gedragingen je beloont of bestraft en met hoeveel punten. Onderbouw je ontwerp, voorspel het zoekgedrag en test je agent tegen de willekeurige bot.</p>' +
        (step === "design"
          ? '<button class="primary" data-own-view="train">Controleer ontwerp en naar trainen</button>'
          : '<button data-own-view="design">Mijn ontwerp aanpassen</button>') +
        "<button data-own-restart>Opnieuw beginnen met dit ontwerp</button>" +
        '<p data-research-error role="alert" hidden></p>' +
        (step === "result" && run
          ? WorkshopEvidence.metrics(run) +
            WorkshopEvidence.runDetails(run) +
            '<button class="primary" data-own-done>Bewaar eigen ontwerp en verder</button>'
          : "") +
        '<details class="research-help"><summary>Denkvragen bij het ontwerpen</summary><p>Welk gedrag wil je stimuleren? Kunnen twee regels elkaar versterken of tegenwerken? Welke meting zou jouw verwachting ondersteunen of tegenspreken?</p></details>';
      slide.insertAdjacentHTML(
        "beforeend",
        "<button data-study-return>Terug naar de workshop</button>",
      );
      if (!frame.hasAttribute("src")) frame.src = "./agent/index.html";
      if (api()) {
        if (mounted !== "own:" + s().id) {
          api().stop();
          api().prepareOwnDesign(r.ownSnapshot, mode());
          mounted = "own:" + s().id;
        }
        api().open(step === "design" ? "design" : "train");
      }
      WorkshopEvents.open("own-design", "individual", !store.readOnly);
    }
    function strategyStudy() {
      hideFrame();
      const r = init();
      r.strategyStudy ||= { seed: 701, answer: "" };
      if (!frame.hasAttribute("src")) frame.src = "./agent/index.html";
      slide.innerHTML =
        WorkshopEvidence.strategyView(api(), r.strategyStudy.seed) +
        '<label class="field">Wat verklaart de verschillen in zoekstappen bij dit paar? Werkt jouw verklaring ook op een ander paar?<textarea data-strategy-answer rows="3" maxlength="6000">' +
        h(r.strategyStudy.answer) +
        "</textarea></label>" +
        '<button data-strategy-new>Ander kaartenpaar onderzoeken</button> <button class="primary" data-strategy-done>Vergelijking bewaren en verder</button><p data-research-error role="alert" hidden></p>';
      slide.insertAdjacentHTML(
        "beforeend",
        "<button data-study-return>Terug naar de workshop</button>",
      );
      WorkshopEvents.open("strategy-study", "individual", !store.readOnly);
    }
    function reflection() {
      hideFrame();
      const r = init();
      slide.innerHTML =
        '<h2 tabindex="-1">Wat hebben jullie ontdekt?</h2>' +
        [1, 2, 3]
          .filter((e) => flow().conclusions[e])
          .map(
            (e) =>
              "<details><summary>Vergelijking " +
              e +
              ": " +
              h(P.titles[e]) +
              "</summary>" +
              comparison(e) +
              "<ol>" +
              flow()
                .conclusions[e].answers.map((a) => "<li>" + h(a) + "</li>")
                .join("") +
              "</ol></details>",
          )
          .join("") +
        (team.isLeader
          ? reflections
              .map(
                (q, i) =>
                  '<label class="field">' +
                  q +
                  '<textarea data-final-reflection="' +
                  i +
                  '" maxlength="6000">' +
                  h(r.shortReflectionDraft?.[i]) +
                  "</textarea></label>",
              )
              .join("") +
            "<button data-research-reflection>Reflectie bewaren en naar spelen</button>"
          : "<p>Bespreek de reflectie op het scherm van " +
            h(team.group.leaderName) +
            ".</p>");
      WorkshopEvents.open(
        "final-reflection",
        "shared",
        team.isLeader && !store.readOnly,
      );
    }
    function play() {
      const r = init();
      slide.hidden = false;
      slide.classList.add("research-compact");
      frame.hidden = store.readOnly;
      slide.innerHTML =
        '<h2 tabindex="-1">Speel tegen een getrainde agent</h2><p>Kies hieronder een opgeslagen training. Je ziet de kaartenstapels en hoe de agent zoekt.</p><button data-research-free>Vrij verder onderzoeken</button>' +
        (team.isLeader
          ? "<button data-research-submit>Workshop inleveren</button>"
          : "<p>" +
            h(team.group.leaderName) +
            " kan jullie workshop inleveren.</p>");
      if (!frame.hasAttribute("src")) frame.src = "./agent/index.html";
      if (api()) {
        api().freeExperiment();
        api().setRuns([
          ...new Map(
            [
              ...(team.group.availableRuns || []),
              ...s().runs.map((x) => ({ ...x, studentName: s().names[0] })),
            ].map((x) => [x.id, x]),
          ).values(),
        ]);
        api().open("play");
      }
      WorkshopEvents.open("play", "individual", !store.readOnly);
    }
    function renderResearch() {
      init();
      if (flow()?.phase === "reflection" && !init().optionalStudy) {
        init().ownDesign = false;
        init().inspectStrategies = false;
      }
      sidebar.hidden = false;
      sidebar.inert = store.readOnly;
      refreshEvidence();
      if (init().actionError) notify(init().actionError);
      if (init().inspectStrategies) {
        strategyStudy();
        return;
      }
      if (init().ownDesign) {
        ownDesign();
        return;
      }
      if (init().free) {
        slide.hidden = false;
        slide.classList.add("research-compact");
        frame.hidden = store.readOnly;
        slide.innerHTML =
          "<h2>Vrij experimenteren</h2><p>Alle oorspronkelijke instellingen en vergelijkingen zijn hier beschikbaar. Deze runs tellen niet automatisch als een verplichte variant.</p><button data-research-return>Terug naar de workshop</button>";
        if (!frame.hasAttribute("src")) frame.src = "./agent/index.html";
        if (api() && mounted !== "free:" + s().id) {
          api().stop();
          if (s().agent) api().restore(s().agent);
          api().freeExperiment();
          api().open("design", mode());
          mounted = "free:" + s().id;
        }
        return;
      }
      const f = flow();
      if (!f) return;
      mounted = mounted.startsWith(s().id + ":") ? mounted : "";
      if (f.phase === "experiment-individual") individual();
      else if (f.phase === "experiment-shared") shared();
      else if (f.phase === "reflection") reflection();
      else if (f.phase === "play") play();
    }
    function changed(detail) {
      const r = init(),
        previousMode = s().mode,
        originalTaskId =
          detail.training?.taskId ||
          r.trainingAttempts.find((a) => a.id === detail.run?.attemptId)
            ?.taskId,
        t =
          !r.free && !r.ownDesign
            ? flow()?.tasks.find((t) => t.id === originalTaskId) ||
              (flow()?.phase === "experiment-individual" ? task() : null)
            : null;
      if (t) {
        r.drafts[t.id] ||= {};
        r.drafts[t.id].snapshot = detail.snapshot;
      } else if (r.ownDesign) r.ownSnapshot = detail.snapshot;
      else s().agent = detail.snapshot;
      s().mode = detail.snapshot.design.mode;
      if (detail.training) {
        const event = clone(detail.training);
        delete event.tick;
        let existing = r.trainingAttempts.find((x) => x.id === event.id);
        if (existing && existing.status !== "running") return;
        const idx = r.trainingAttempts.findIndex((x) => x.id === event.id);
        event.taskId = t?.id || event.taskId || "free";
        event.attempt =
          idx < 0
            ? r.trainingAttempts.filter((x) => x.taskId === event.taskId)
                .length + 1
            : r.trainingAttempts[idx].attempt;
        event.hintsBefore =
          P.hintRows(s())
            ?.filter((x) => x.taskId === event.taskId)
            .map((x) => x.hintId) || [];
        event.reference = clone(P.base);
        event.differences = Object.keys(P.base).filter(
          (k) => JSON.stringify(event.config[k]) !== JSON.stringify(P.base[k]),
        );
        if (idx < 0) r.trainingAttempts.push(event);
        else r.trainingAttempts[idx] = event;
        WorkshopEvents.record("training", event.taskId, {
          trainingId: event.id,
          status: event.status,
        });
      }
      if (detail.run && !s().runs.some((x) => x.id === detail.run.id)) {
        const run = clone(detail.run);
        if (t) {
          run.taskId = t.id;
          run.experimentId = t.experiment;
          run.variant = t.variant;
          r.drafts[t.id].step = "result";
          r.drafts[t.id].runId = run.id;
        } else if (r.ownDesign) {
          run.taskId = "own-design";
          r.ownStep = "result";
        }
        s().runs.push(run);
      }
      if (detail.game && !s().games.some((x) => x.id === detail.game.id))
        s().games.push(clone(detail.game));
      save(Boolean(detail.run || detail.training));
      if (detail.run || previousMode !== s().mode) render(false);
    }
    async function action(fn) {
      if (busy || store.readOnly) return;
      busy = true;
      init().actionError = "";
      const trigger = document.activeElement,
        label = trigger?.textContent;
      if (trigger?.tagName === "BUTTON") {
        trigger.disabled = true;
        trigger.textContent = "Bezig met bewaren…";
      }
      slide.setAttribute("aria-busy", "true");
      let failure;
      try {
        await fn();
      } catch (e) {
        failure = e.message;
        init().actionError =
          "Nog niet bevestigd: " +
          failure +
          " Je antwoorden zijn behouden. Probeer de groepsactie opnieuw.";
      } finally {
        busy = false;
        if (trigger?.tagName === "BUTTON") {
          trigger.disabled = false;
          trigger.textContent = label;
        }
        slide.removeAttribute("aria-busy");
        render(false);
        if (failure) notify(failure);
      }
    }
    slide.addEventListener("change", (e) => {
      const r = init(),
        el = e.target;
      if (el.matches("[data-research-task]")) {
        api()?.stop();
        r.activeTask = el.value;
        mounted = "";
        save();
        render(false);
      }
      if (el.matches("[data-selected-run]")) {
        const t = task();
        r.drafts[t.id] ||= {};
        r.drafts[t.id].runId = el.value;
        save();
        render(false);
      }
      if (el.matches("[data-weight-condition]")) {
        r.condition = el.value;
        save();
      }
    });
    slide.addEventListener("input", (e) => {
      const r = init(),
        el = e.target;
      if (el.dataset.conclusion !== undefined) {
        r.shortComparisonDrafts ||= {};
        r.shortComparisonDrafts[flow().experiment] ||= ["", ""];
        r.shortComparisonDrafts[flow().experiment][
          Number(el.dataset.conclusion)
        ] = el.value;
        save();
      }
      if (el.dataset.finalReflection !== undefined) {
        r.shortReflectionDraft ||= ["", ""];
        r.shortReflectionDraft[Number(el.dataset.finalReflection)] = el.value;
        save();
      }
      if (el.matches("[data-strategy-answer]")) {
        r.strategyStudy.answer = el.value;
        save();
      }
    });
    slide.addEventListener(
      "toggle",
      (e) => {
        const el = e.target;
        if (el.open && el.dataset.hintId)
          WorkshopEvents.hint(el.dataset.hintId, el.dataset.hintText);
        if (el.open && el.hasAttribute("data-strategy-reveal")) {
          init().strategyStudy.revealed = true;
          WorkshopEvents.record("open", "strategy-traces", {
            seed: init().strategyStudy.seed,
          });
          save();
        }
      },
      true,
    );
    const handleClick = (e) => {
      const b = e.target.closest("button");
      if (!b || !s()?.flow) return;
      const r = init();
      if (b.hasAttribute("data-own-restart")) {
        api()?.stop();
        if (r.ownSnapshot) r.ownBeforeRestart = clone(r.ownSnapshot);
        delete r.ownSnapshot;
        r.ownStep = "design";
        mounted = "";
        save();
        render(false);
      }
      if (
        b.hasAttribute("data-research-restart") ||
        b.hasAttribute("data-research-undo-restart")
      ) {
        const t = task(),
          draft = r.drafts[t.id];
        api()?.stop();
        if (b.hasAttribute("data-research-undo-restart")) {
          draft.snapshot = draft.beforeRestart;
          delete draft.beforeRestart;
        } else {
          if (draft.snapshot) draft.beforeRestart = clone(draft.snapshot);
          delete draft.snapshot;
        }
        draft.step = "design";
        if (flow().selected[t.id]) r.editConfirmed = t.id;
        mounted = "";
        save();
        render(false);
      }
      if (b.hasAttribute("data-study-return")) {
        api()?.stop();
        r.ownDesign = false;
        r.inspectStrategies = false;
        r.optionalStudy = false;
        mounted = "";
        save();
        render(false);
      }
      if (b.hasAttribute("data-research-revise")) {
        r.editConfirmed = task().id;
        r.drafts[task().id].step = "design";
        save();
        render(false);
      }
      if (b.hasAttribute("data-research-own")) {
        api()?.stop();
        r.inspectStrategies = false;
        r.ownDesign = true;
        r.optionalStudy = true;
        mounted = "";
        save();
        render(false);
      }
      if (b.hasAttribute("data-research-strategies")) {
        api()?.stop();
        r.ownDesign = false;
        r.inspectStrategies = true;
        r.optionalStudy = true;
        save();
        render(false);
      }
      if (b.hasAttribute("data-strategy-new")) {
        if (r.strategyStudy.answer?.trim()) {
          r.strategyStudy.observations ||= [];
          r.strategyStudy.observations.push({
            seed: r.strategyStudy.seed,
            answer: r.strategyStudy.answer,
          });
        }
        r.strategyStudy.seed++;
        r.strategyStudy.answer = "";
        r.strategyStudy.confirmed = false;
        r.strategyStudy.revealed = false;
        save();
        render(false);
      }
      if (b.hasAttribute("data-strategy-done"))
        action(async () => {
          if (!r.strategyStudy.revealed)
            throw Error(
              "Bekijk eerst de zes zoekvolgordes en vergelijk de uitkomsten.",
            );
          if (!r.strategyStudy.answer?.trim())
            throw Error(
              "Beschrijf eerst je verklaring bij de onderzochte kaarten.",
            );
          WorkshopEvents.record("attempt", "strategy-study", {
            answers: [r.strategyStudy.answer],
            seed: r.strategyStudy.seed,
            correct: null,
          });
          r.strategyStudy.confirmed = true;
          save(true);
          await store.flush();
          r.inspectStrategies = false;
          r.optionalStudy = false;
          save();
        });
      if (b.dataset.ownView) {
        try {
          if (b.dataset.ownView === "train") api().validateExperiment();
          else api()?.stop();
          r.ownStep = b.dataset.ownView;
          save();
          render(false);
        } catch (error) {
          const msg = slide.querySelector("[data-research-error]");
          msg.textContent = error.message;
          msg.hidden = false;
        }
      }
      if (b.hasAttribute("data-own-done"))
        action(async () => {
          save(true);
          await store.flush();
          r.ownDesignDone = true;
          r.ownDesign = false;
          r.optionalStudy = false;
          mounted = "";
          save();
        });
      if (b.dataset.researchView) {
        const t = task();
        if (b.dataset.researchView === "train") {
          try {
            if (!api())
              throw Error(
                "De werkruimte wordt nog geladen. Probeer het zo opnieuw.",
              );
            api().validateExperiment();
          } catch (error) {
            const message = slide.querySelector("[data-research-error]");
            message.textContent = error.message;
            message.hidden = false;
            return;
          }
        } else api()?.stop();
        r.drafts[t.id] ||= {};
        r.drafts[t.id].step = b.dataset.researchView;
        save();
        render(false);
      }
      if (b.hasAttribute("data-research-next-task")) {
        api()?.stop();
        r.activeTask = b.dataset.researchNextTask;
        mounted = "";
        save();
        render(false);
      }
      if (b.hasAttribute("data-research-select"))
        action(async () => {
          const t = task(),
            id =
              r.drafts[t.id]?.runId ||
              s()
                .runs.filter((x) => x.taskId === t.id)
                .at(-1)?.id;
          if (!id) throw Error("Rond eerst een training af.");
          save(true);
          await store.flush();
          await team.act("select", { taskId: t.id, runId: id });
          r.editConfirmed = null;
        });
      if (b.hasAttribute("data-research-conclusion"))
        action(async () => {
          const answers = r.shortComparisonDrafts?.[flow().experiment] || [];
          if (answers.length !== 2 || answers.some((x) => !x.trim()))
            throw Error("Beantwoord de twee vergelijkingsvragen.");
          WorkshopEvents.record("attempt", "comparison-" + flow().experiment, {
            scope: "shared",
            answers,
            correct: null,
            feedback: "Gezamenlijke conclusie ingediend",
          });
          await team.act("conclusion", {
            answers,
            condition: r.condition || "quick",
          });
          mounted = "";
        });
      if (b.hasAttribute("data-research-reflection"))
        action(async () => {
          const answers = r.shortReflectionDraft || [];
          if (answers.length !== 2 || answers.some((x) => !x.trim()))
            throw Error("Beantwoord de twee reflectievragen.");
          WorkshopEvents.record("attempt", "final-reflection", {
            scope: "shared",
            answers,
            correct: null,
            feedback: "Gezamenlijke reflectie ingediend",
          });
          await team.act("reflection", {
            answers,
            evidenceVersion: 2,
            questions: reflections,
          });
        });
      if (b.hasAttribute("data-research-free")) {
        r.free = true;
        mounted = "";
        save();
        render(false);
      }
      if (b.hasAttribute("data-research-return")) {
        api()?.stop();
        r.free = false;
        mounted = "";
        save();
        render(false);
      }
      if (b.hasAttribute("data-research-submit"))
        document.getElementById("submit-dialog").showModal();
    };
    slide.addEventListener("click", handleClick);
    sidebar.addEventListener("click", handleClick);
    function refreshEvidence() {
      if (sidebar.hidden) return;
      const waiting = slide.querySelector("[data-waiting-results]");
      if (waiting && !waiting.contains(document.activeElement)) {
        const html = comparison(flow().experiment);
        if (waiting.dataset.content !== html) {
          const opened = [...waiting.querySelectorAll("details")].map(
            (el) => el.open,
          );
          waiting.innerHTML = html;
          waiting.dataset.content = html;
          waiting
            .querySelectorAll("details")
            .forEach((el, i) => (el.open = Boolean(opened[i])));
        }
      }
      if (sidebar.contains(document.activeElement)) return;
      const html = WorkshopEvidence.sidebar(team.group, s());
      if (html === lastEvidenceHTML) return;
      const scroll = sidebar.scrollTop,
        open = [...sidebar.querySelectorAll("details")].map((el) => el.open);
      sidebar.innerHTML = html;
      lastEvidenceHTML = html;
      sidebar
        .querySelectorAll("details")
        .forEach((el, i) => (el.open = Boolean(open[i])));
      sidebar.scrollTop = scroll;
    }
    return {
      render: renderResearch,
      refreshEvidence,
      intro,
      changed,
      reset() {
        mounted = "";
      },
      interrupt() {
        const r = init();
        let changed = false;
        for (const a of r.trainingAttempts)
          if (a.status === "running") {
            a.status = "interrupted";
            a.endedAt = new Date().toISOString();
            a.interruption =
              "Sessie opnieuw geopend zonder actief trainingsproces";
            WorkshopEvents.record("training", a.taskId, {
              trainingId: a.id,
              status: "interrupted",
            });
            changed = true;
          }
        if (changed) save(true);
      },
      submit() {
        return action(async () => {
          await team.act("submit");
          await store.load();
        });
      },
    };
  }
  return { create };
})();
