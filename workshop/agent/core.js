/* Dobble Duel: kaartgenerator en contextual bandit. */
(function (root) {
  "use strict";
  const MODEL_VERSION = 2;
  const STRATEGIES = [
    "Groot eerst",
    "Klein eerst",
    "Links naar rechts",
    "Zeldzaam eerst",
    "Bekend eerst",
    "Willekeurig",
  ];
  const CONDITIONS = [
    ["win", "Ronde gewonnen", 3],
    ["lose", "Ronde verloren", -3],
    ["quick", "Match binnen 2 zoekstappen", 2],
    ["slow", "Minstens 6 afbeeldingen bekeken", -2],
    ["streak", "3 rondes achter elkaar gewonnen", 1],
    ["big", "Gewonnen met minstens 3 grote afbeeldingen", 0.5],
    ["game", "Hele potje gewonnen", 2],
  ];
  const PRIMES = [2, 3, 5, 7, 11];
  const defaults = () =>
    CONDITIONS.map(([id, label, points]) => ({
      id,
      label,
      points,
      enabled: true,
    }));
  function rng(seed) {
    let a = Number(seed) >>> 0 || 1;
    return function () {
      a += 0x6d2b79f5;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, random) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function config(k = 8, overlap = 1, cardCount) {
    k = Number(k);
    overlap = Number(overlap);
    if (
      !Number.isInteger(k) ||
      k < 3 ||
      k > 12 ||
      !Number.isInteger(overlap) ||
      overlap < 1 ||
      overlap > 3 ||
      k < 3 * overlap
    )
      throw Error("Kies 3–12 symbolen en maximaal één overlap per 3 symbolen.");
    const q = PRIMES.filter((p) => overlap * (p + 1) <= k).at(-1);
    if (!q)
      throw Error("Voor deze combinatie is er geen geldige kaartconstructie.");
    const capacity = q * q + q + 1;
    const cards = cardCount == null ? capacity : Number(cardCount);
    if (!Number.isInteger(cards) || cards < 3 || cards > capacity || cards % 2 !== 1)
      throw Error("Kies een oneven aantal kaarten tussen 3 en " + capacity + ".");
    const
      privatePerCard = k - overlap * (q + 1),
      symbols = overlap * capacity + privatePerCard * capacity;
    return {
      k,
      overlap,
      q,
      capacity,
      cards,
      symbols,
      privatePerCard,
      perPlayer: Math.floor((cards - 1) / 2),
      exact: true,
    };
  }
  function plane(q) {
    const cards = [];
    for (let m = 0; m < q; m++)
      for (let b = 0; b < q; b++)
        cards.push([
          ...Array.from({ length: q }, (_, x) => q * x + ((m * x + b) % q)),
          q * q + m,
        ]);
    for (let x = 0; x < q; x++)
      cards.push([
        ...Array.from({ length: q }, (_, y) => q * x + y),
        q * q + q,
      ]);
    cards.push(Array.from({ length: q + 1 }, (_, i) => q * q + i));
    return cards;
  }
  function deck(settings) {
    const c = config(settings.k, settings.overlap, settings.cards),
      base = plane(c.q),
      n = c.capacity,
      layerSymbols = n,
      raw = base.map((line, i) => {
        const ids = [];
        for (let j = 0; j < c.overlap; j++)
          for (const sym of line) ids.push(sym + j * layerSymbols);
        for (let p = 0; p < c.privatePerCard; p++)
          ids.push(c.overlap * n + i * c.privatePerCard + p);
        return ids;
      });
    // Two parallel lines and one transversal prevent a symbol shared by the whole subset.
    if (c.cards < n) [raw[2], raw[c.q]] = [raw[c.q], raw[2]];
    return raw.slice(0, c.cards);
  }
  function setup(rand, settings) {
    const cfg = config(settings.k, settings.overlap, settings.cards);
    const raw = shuffle(deck(cfg), rand);
    const cards = raw.map((items) =>
      shuffle(
        items.map((id) => ({ id, size: 1 + Math.floor(rand() * 3) })),
        rand,
      ),
    );
    const n = cfg.perPlayer;
    return {
      a: cards.slice(0, n),
      b: cards.slice(n, 2 * n),
      center: cards[2 * n],
      unused: cards.slice(2 * n + 1),
    };
  }
  function intersection(a, b) {
    const ids = new Set(b.map((v) => (typeof v === "number" ? v : v.id)));
    return a
      .filter((v) => ids.has(typeof v === "number" ? v : v.id))
      .map((v) => (typeof v === "number" ? v : v.id));
  }
  function knowledge() {
    return Object.create(null);
  }
  function observe(known, card) {
    for (const s of card) known[s.id] = (known[s.id] || 0) + 1;
  }
  function state(card, known) {
    const big = card.filter((v) => v.size === 3).length;
    const familiar =
      card.reduce((sum, v) => sum + (known[v.id] || 0), 0) / card.length;
    return (
      Math.min(4, big) +
      "_" +
      (familiar < 1 ? "nieuw" : familiar < 3 ? "gemengd" : "bekend")
    );
  }
  function order(card, action, known, rand) {
    const ix = card.map((_, i) => i);
    if (action === 0) ix.sort((a, b) => card[b].size - card[a].size || a - b);
    if (action === 1) ix.sort((a, b) => card[a].size - card[b].size || a - b);
    if (action === 3)
      ix.sort(
        (a, b) => (known[card[a].id] || 0) - (known[card[b].id] || 0) || a - b,
      );
    if (action === 4)
      ix.sort(
        (a, b) => (known[card[b].id] || 0) - (known[card[a].id] || 0) || a - b,
      );
    if (action === 5) shuffle(ix, rand);
    return ix;
  }
  function search(card, center, action, known, rand) {
    const shared = new Set(intersection(card, center)),
      ix = order(card, action, known, rand),
      pos = ix.findIndex((i) => shared.has(card[i].id));
    return { steps: pos + 1, ix, matching: shared };
  }
  function choose(q, s, rand, eps = 0) {
    if (rand() < eps) return Math.floor(rand() * 6);
    const vals = q[s] || [0, 0, 0, 0, 0, 0],
      top = Math.max(...vals),
      best = vals.map((v, i) => (v === top ? i : -1)).filter((i) => i >= 0);
    return best[Math.floor(rand() * best.length)];
  }
  function flags(e) {
    return {
      win: e.won,
      lose: !e.won,
      quick: e.steps <= 2,
      slow: e.steps >= 6,
      streak: e.won && e.streak >= 3,
      big: e.won && e.big >= 3,
      game: e.gameWon === true,
    };
  }
  function reward(rules, event) {
    const f = flags(event);
    return rules.reduce(
      (s, r) => s + (r.enabled !== false && f[r.id] ? Number(r.points) : 0),
      0,
    );
  }
  function learn(q, s, a, r, alpha) {
    const scores = q[s] || (q[s] = Array(6).fill(0));
    scores[a] += alpha * (r - scores[a]);
  }
  function game(q, p, rand, training = false, baseline = false) {
    let { a, b, center } = setup(rand, p),
      known = knowledge(),
      opponentKnown = knowledge(),
      streak = 0,
      choices = Array(6).fill(0),
      rounds = 0,
      searchSteps = 0,
      totalReward = 0;
    while (a.length && b.length) {
      const ca = a.at(-1),
        cb = b.at(-1),
        roundCenter = center;
      const s = state(ca, known),
        action = baseline
          ? Math.floor(rand() * 6)
          : choose(q, s, rand, training ? p.epsilon : 0),
        x = search(ca, center, action, known, rand),
        y = search(cb, center, Math.floor(rand() * 6), opponentKnown, rand),
        won = x.steps < y.steps || (x.steps === y.steps && rand() < 0.5);
      streak = won ? streak + 1 : 0;
      choices[action]++;
      rounds++;
      searchSteps += x.steps;
      if (won) center = a.pop();
      else center = b.pop();
      const r = reward(p.rules, {
        won,
        steps: x.steps,
        streak,
        big: ca.filter((v) => v.size === 3).length,
        gameWon: a.length === 0,
      });
      totalReward += r;
      if (training) learn(q, s, action, r, p.alpha);
      // Tel deze ronde pas achteraf mee: het geheugen mag de match niet verraden.
      observe(known, roundCenter);
      observe(known, ca);
      observe(opponentKnown, roundCenter);
      observe(opponentKnown, cb);
    }
    return {
      won: a.length === 0,
      reward: totalReward,
      choices,
      rounds,
      searchSteps,
    };
  }
  function validate(q, p, n = 200, seed = 90111, baseline = false) {
    let wins = 0,
      totalSteps = 0,
      totalRounds = 0,
      total = 0;
    const choices = Array(6).fill(0);
    for (let i = 0; i < n; i++) {
      const x = game(q, p, rng(seed + i * 7919), false, baseline);
      wins += Number(x.won);
      total += x.reward;
      totalSteps += x.searchSteps;
      totalRounds += x.rounds;
      x.choices.forEach((v, j) => (choices[j] += v));
    }
    const sum = choices.reduce((a, b) => a + b, 0) || 1;
    return {
      rate: wins / n,
      wins,
      avgSteps: totalSteps / (totalRounds || 1),
      avgReward: total / n,
      choices: choices.map((v) => v / sum),
      n,
    };
  }
  root.DobbleCore = {
    MODEL_VERSION,
    STRATEGIES,
    CONDITIONS,
    defaults,
    rng,
    shuffle,
    config,
    plane,
    deck,
    setup,
    intersection,
    knowledge,
    observe,
    state,
    order,
    search,
    choose,
    flags,
    reward,
    learn,
    game,
    validate,
  };
})(globalThis);
