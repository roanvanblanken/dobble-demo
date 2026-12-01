importScripts("core.js");
const C = self.DobbleCore;
self.onmessage = (e) => {
  if (e.data.type === "compare") {
    const {a, b} = e.data;
    const seed = 812031;
    self.postMessage({
      a: C.validate(a.q, a.params, 400, seed),
      b: C.validate(b.q, b.params, 400, seed),
      baseline: C.validate({}, a.params, 400, seed, true)
    });
    return;
  }
  const { params: p } = e.data,
    q = Object.create(null),
    rand = C.rng(p.seed),
    series = [],
    total = p.games,
    interval = Math.max(1, Math.floor(total / 20));
  for (let i = 1; i <= total; i++) {
    C.game(q, p, rand, true);
    if (i % interval === 0 || i === total) {
      const v = C.validate(q, p, 90, 137901);
      const point = { games: i, rate: v.rate };
      series.push(point);
      self.postMessage({ type: "progress", done: i, total, point, evaluation: v });
    }
  }
  const evaluation = C.validate(q, p, 350, 981733),
    baseline = C.validate({}, p, 350, 981733, true);
  self.postMessage({ type: "done", q, series, evaluation, baseline });
};
