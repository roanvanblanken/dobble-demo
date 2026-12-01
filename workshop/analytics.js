window.WorkshopEvents = (() => {
  "use strict";
  let getSession = () => null,
    changed = () => {},
    context = { taskId: "onboarding", scope: "individual" },
    last = performance.now(),
    running = false;
  function initialize(s, fromStart = false) {
    if (!s.analytics)
      s.analytics = {
        version: 2,
        fromStart,
        coverageFrom: new Date().toISOString(),
        legacyHints: fromStart ? [] : DobbleProtocol.hintRows(s),
        events: [],
        active: {},
      };
    return s.analytics;
  }
  function tick() {
    const now = performance.now(),
      s = getSession();
    if (
      s &&
      running &&
      !document.hidden &&
      !document.querySelector("dialog[open]")
    ) {
      const a = initialize(s);
      a.active[context.taskId] =
        (a.active[context.taskId] || 0) + Math.max(0, now - last);
    }
    last = now;
  }
  function record(type, taskId, payload = {}) {
    const s = getSession();
    if (!s || s.submittedAt) return null;
    tick();
    const a = initialize(s),
      scope = payload.scope || context.scope,
      id = payload.id || crypto.randomUUID();
    if (
      type === "hint" &&
      a.events.some(
        (e) =>
          e.type === "hint" &&
          e.scope === scope &&
          e.taskId === taskId &&
          e.hintId === payload.hintId,
      )
    )
      return null;
    if (a.events.some((e) => e.id === id))
      return a.events.find((e) => e.id === id);
    const event = {
      ...payload,
      id,
      type,
      taskId,
      scope,
      studentId: s.id,
      studentName: s.participant?.name || s.names[0],
      groupId: s.participant?.groupId || null,
      at: new Date().toISOString(),
      activeMs: Math.round(a.active[taskId] || 0),
    };
    if (type === "attempt") {
      event.attempt =
        a.events.filter(
          (e) =>
            e.type === "attempt" && e.taskId === taskId && e.scope === scope,
        ).length + 1;
      event.hintsBefore =
        DobbleProtocol.hintRows(s)
          ?.filter((h) => h.taskId === taskId)
          .map((h) => h.hintId) || [];
    }
    a.events.push(event);
    changed(type === "attempt" || type === "training");
    return event;
  }
  function open(taskId, scope = "individual", active = true) {
    tick();
    const different =
      context.taskId !== taskId ||
      context.scope !== scope ||
      context.studentId !== getSession()?.id;
    context = { taskId, scope, studentId: getSession()?.id };
    running = active;
    last = performance.now();
    if (different && active) record("open", taskId);
  }
  function hint(taskId, text) {
    return record("hint", taskId, { text, hintId: taskId + ":" + text });
  }
  document.addEventListener("visibilitychange", () => {
    tick();
    last = performance.now();
  });
  addEventListener("pagehide", tick);
  setInterval(tick, 1000);
  return {
    initialize,
    record,
    hint,
    open,
    tick,
    bind(get, save) {
      getSession = get;
      changed = save;
    },
    pause() {
      tick();
      running = false;
    },
    get context() {
      return context;
    },
  };
})();
