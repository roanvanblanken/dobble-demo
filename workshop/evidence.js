window.WorkshopEvidence = (() => {
  const h = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const number = (value) =>
    Number.isFinite(value)
      ? value.toLocaleString("nl-NL", { maximumFractionDigits: 2 })
      : "Onbekend";
  const percent = (value) =>
    Number.isFinite(value) ? number(100 * value) + "%" : "Onbekend";
  const strategies = [
    "Groot eerst",
    "Klein eerst",
    "Links naar rechts",
    "Zeldzaam eerst",
    "Bekend eerst",
    "Willekeurig",
  ];
  function metrics(run) {
    return (
      '<dl class="evidence-metrics"><div><dt>Testpotjes gewonnen</dt><dd>' +
      percent(run.evaluation?.rate) +
      "</dd></div><div><dt>Zoekstappen</dt><dd>" +
      number(run.evaluation?.avgSteps) +
      "</dd></div></dl>"
    );
  }
  function runDetails(run) {
    const choices = run.evaluation?.choices || [];
    return (
      "<p>Willekeurige bot: " +
      percent(run.baseline?.rate) +
      " gewonnen, " +
      number(run.baseline?.avgSteps) +
      " zoekstappen.</p><details><summary>Beloningen en strategiegebruik</summary><ul>" +
      run.params.rules
        .filter((r) => r.enabled !== false)
        .map(
          (r) =>
            "<li>" +
            h(r.label || DobbleProtocol.names[r.id]) +
            ": " +
            number(r.points) +
            "</li>",
        )
        .join("") +
      "</ul><table><caption>Keuzes op de testpotjes</caption><tbody>" +
      strategies
        .map(
          (name, i) =>
            '<tr><th scope="row">' +
            name +
            "</th><td>" +
            percent(choices[i]) +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table></details>"
    );
  }
  function sidebar(group, session) {
    const f = group.flow,
      tasks = f.tasks.filter((t) => t.experiment === f.experiment),
      all = [...(group.availableRuns || []), ...session.runs];
    return (
      "<h2>Jullie resultaten</h2><p>Onderzoek " +
      (DobbleProtocol.experiments(f).indexOf(f.experiment) + 1) +
      " van 2</p>" +
      (session.research?.ownDesign
        ? '<section class="evidence-task"><h3>Jouw eigen ontwerp</h3>' +
          (session.runs.findLast((r) => r.taskId === "own-design")
            ? metrics(session.runs.findLast((r) => r.taskId === "own-design")) +
              runDetails(
                session.runs.findLast((r) => r.taskId === "own-design"),
              )
            : "<p>Je kiest de beloningen zelf. Na de training verschijnen hier je meetresultaten.</p>") +
          "</section>"
        : "") +
      tasks
        .map((t) => {
          const selected = f.selected[t.id],
            run =
              selected?.run ||
              all.findLast(
                (r) =>
                  r.taskId === t.id &&
                  (!r.studentId || r.studentId === t.ownerId),
              );
          return (
            '<section class="evidence-task"><h3>' +
            h(DobbleProtocol.variants[t.variant]) +
            "</h3><p>" +
            h(
              group.members.find((m) => m.id === t.ownerId)?.name ||
                "Niet toegewezen",
            ) +
            " / " +
            (selected
              ? "Bevestigd"
              : f.waivers[t.id]
                ? "Vrijgegeven"
                : run
                  ? "Nog niet bevestigd"
                  : "Nog aan het onderzoeken") +
            "</p>" +
            (run
              ? metrics(run) + runDetails(run)
              : "<p>Er is nog geen afgeronde training.</p>") +
            "</section>"
          );
        })
        .join("") +
      "<button data-research-strategies>Vergelijk zoekstrategieën</button>" +
      "<button data-research-own>Eigen beloningsfunctie ontwerpen</button>" +
      (session.runs.filter((r) => r.taskId === "own-design").length
        ? "<details><summary>Mijn eigen ontwerp</summary>" +
          session.runs
            .filter((r) => r.taskId === "own-design")
            .map((r) => metrics(r) + runDetails(r))
            .join("") +
          "</details>"
        : "")
    );
  }
  function strategyView(api, seed) {
    const result = api?.compareStrategies(seed);
    if (!result)
      return "<p>De kaarten worden geladen. Probeer het zo opnieuw.</p>";
    const card = (items, label) =>
      "<section><h3>" +
      label +
      '</h3><div class="strategy-card">' +
      items
        .map(
          (s) =>
            '<span style="font-size:' +
            (18 + s.size * 6) +
            'px" title="' +
            h(s.name) +
            '">' +
            h(s.glyph) +
            "</span>",
        )
        .join("") +
      "</div></section>";
    return (
      '<h2 tabindex="-1">Vergelijk zoeken op dezelfde kaarten</h2><p>Welke strategie verwacht je dat dit paar het snelst doorzoekt? Vergelijk daarna de zoekvolgordes. De grootte en positie van de symbolen blijven voor iedere strategie hetzelfde.</p><div class="strategy-pair">' +
      card(result.card, "Kaart van de agent") +
      card(result.center, "Middenkaart") +
      '</div><details data-strategy-reveal><summary>Bekijk de zes zoekvolgordes</summary><table class="strategy-traces"><thead><tr><th>Strategie</th><th>Bekeken symbolen tot de match</th><th>Zoekstappen</th></tr></thead><tbody>' +
      result.traces
        .map(
          (t) =>
            '<tr><th scope="row">' +
            h(t.name) +
            "</th><td>" +
            t.symbols.map((x) => h(x.glyph)).join(" ") +
            "</td><td>" +
            t.steps +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table><p>Zeldzaam en bekend gebruiken de eerder geziene kaarten; dat geheugen is voor alle zes gelijk.</p></details><details><summary>Geheugen voor dit kaartenpaar</summary><ul>" +
      result.card
        .map(
          (s) =>
            "<li>" +
            h(s.glyph) +
            " " +
            h(s.name) +
            ": " +
            s.seen +
            " keer eerder gezien</li>",
        )
        .join("") +
      "</ul></details>"
    );
  }
  return { sidebar, metrics, runDetails, strategyView };
})();
