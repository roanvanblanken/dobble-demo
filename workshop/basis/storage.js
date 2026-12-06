// Elk leerlingprofiel heeft eigen opslag en een eigen sessiebewijs. De schoolkey blijft op de proxy.
window.WorkshopStorage = (() => {
  "use strict";
  const url = new URL(location.href),
    round = /^[a-z0-9-]{1,48}$/.test(url.searchParams.get("ronde") || "")
      ? url.searchParams.get("ronde")
      : "standaard";
  const baseKey =
      "dobble-workshop.v1." +
      location.pathname.replace(/index\.html$/, "") +
      (globalThis.DOBBLE_SHARED_LAPTOP ? ".onderzoek" : "") +
      "." +
      round,
    activeKey = baseKey + ".active",
    vaultKey = baseKey + ".profiles",
    proxy = (globalThis.DOBBLE_PROXY || "").replace(/\/$/, "");
  const tabId = crypto.randomUUID(),
    hex = (b) => Array.from(b, (n) => n.toString(16).padStart(2, "0")).join(""),
    copy = (v) => structuredClone(v),
    same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let entry,
    resetTask,
    roundClosed = null,
    key = baseKey,
    timer,
    activeSync,
    working = false,
    writesHeld = 0,
    paused = false,
    suspended = false,
    conflict = false,
    readOnly = false,
    localOK = true,
    status = () => {},
    onRemote = () => {},
    createSession,
    lastSent = 0,
    syncProblem = "",
    lastStatus = "",
    failures = 0;
  const read = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  };
  function write(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  }
  const profileKey = (id) => baseKey + ".pupil." + id,
    leaseKey = (id) => baseKey + ".lease." + id;
  const resetKey = (id) => baseKey + ".reset." + id;
  function purgeProfile(id) {
    try {
      localStorage.removeItem(profileKey(id));
      localStorage.removeItem(leaseKey(id));
      if (read(baseKey)?.session?.id === id) localStorage.removeItem(baseKey);
      const vault = read(vaultKey);
      if (vault) {
        vault.profiles = vault.profiles.filter((p) => p.id !== id);
        if (vault.lastId === id)
          vault.lastId = vault.profiles.at(-1)?.id || null;
        write(vaultKey, vault);
      }
      if (sessionStorage.getItem(activeKey) === id)
        sessionStorage.removeItem(activeKey);
    } catch {}
  }
  async function resetDeleted(id) {
    if (entry?.session.id !== id) {
      purgeProfile(id);
      return;
    }
    if (resetTask) return resetTask;
    resetTask = (async () => {
      clearTimeout(timer);
      write(resetKey(id), { at: Date.now() });
      purgeProfile(id);
      paused = false;
      suspended = false;
      conflict = false;
      readOnly = false;
      roundClosed = null;
      await fresh();
      window.dispatchEvent(
        new CustomEvent("workshop-reset", { detail: { deletedId: id } }),
      );
    })().finally(() => {
      resetTask = null;
    });
    return resetTask;
  }
  function remember() {
    if (!entry) return;
    const v = read(vaultKey) || { profiles: [] };
    v.profiles = v.profiles.filter((p) => p.id !== entry.session.id);
    v.profiles.push({
      id: entry.session.id,
      name:
        entry.session.participant?.name ||
        entry.session.names[0] ||
        "Nieuwe leerling",
    });
    v.lastId = entry.session.id;
    write(vaultKey, v);
    try {
      sessionStorage.setItem(activeKey, entry.session.id);
    } catch {}
  }
  function persist() {
    if (!entry) return;
    localOK = write(key, entry);
    remember();
  }
  function show(state, label, detail) {
    const signature = JSON.stringify([state, localOK, label, detail]);
    if (signature === lastStatus) return;
    lastStatus = signature;
    status(
      state,
      localOK ? label : "Lokale opslag vol",
      localOK
        ? detail
        : "De browser kon de lokale kopie niet bewaren. Download je werk. " +
            detail,
    );
  }
  function describe() {
    if (!entry) return;
    if (readOnly)
      return show(
        "readonly",
        "Alleen-lezen",
        "Deze leerling wordt in een ander tabblad bewerkt. Resultaten bekijken en downloaden kan wel.",
      );
    if (conflict)
      return show(
        "error",
        "Versie controleren",
        "Er is een nieuwere versie. Synchroniseer om beide antwoordgeschiedenissen te bewaren.",
      );
    if (!proxy)
      return show(
        "local",
        "Lokaal opgeslagen",
        "Dit apparaat bewaart je werk. Download een back-up voor de docent.",
      );
    if (entry.deferredDraft)
      return show(
        "local",
        "Afgesloten; laatste concept lokaal",
        "De docent ziet de laatst bevestigde versie. Je latere concept is op dit apparaat bewaard en wordt bij heropenen hersteld. Je kunt ook een back-up downloaden.",
      );
    if (!entry.dirty)
      return show(
        "saved",
        "Alle wijzigingen opgeslagen",
        "De server heeft de wijzigingen bevestigd.",
      );
    if (working)
      return show(
        "syncing",
        "Bezig met opslaan",
        "De server bevestigt de wijzigingen.",
      );
    if (syncProblem)
      return show(
        "error",
        "Opslaan mislukt, opnieuw proberen",
        syncProblem + " Je werk en de wachtrij blijven lokaal bewaard.",
      );
    if (!navigator.onLine)
      return show(
        "local",
        "Offline, tijdelijk lokaal bewaard",
        "De nog niet bevestigde acties blijven in de lokale wachtrij en worden opnieuw verstuurd.",
      );
    show(
      "local",
      "Wijzigingen lokaal bewaard",
      "De server heeft deze wijzigingen nog niet bevestigd.",
    );
  }
  function acquire(force = false) {
    if (!entry) return;
    const id = entry.session.id,
      lease = read(leaseKey(id));
    readOnly =
      !force && lease && lease.tabId !== tabId && lease.until > Date.now();
    if (!readOnly) write(leaseKey(id), { tabId, until: Date.now() + 30000 });
    describe();
  }
  setInterval(() => {
    if (!entry) return;
    const before = readOnly;
    acquire();
    if (before !== readOnly) onRemote(entry.session);
  }, 6000);
  function schedule(delay = 1800) {
    clearTimeout(timer);
    if (
      entry?.session.participant &&
      entry.session.page === 0 &&
      !entry.session.participant.groupId
    )
      return;
    if (proxy && entry?.dirty && !suspended && !readOnly && !conflict)
      timer = setTimeout(sync, delay);
  }
  function change(session, immediate = false) {
    if (!entry || paused || suspended || readOnly) return;
    entry.session = session;
    entry.changeId = crypto.randomUUID();
    entry.generation = (entry.generation || 0) + 1;
    entry.dirty = true;
    persist();
    describe();
    schedule(immediate ? 0 : Math.max(1800, lastSent + 45000 - Date.now()));
  }
  function headers() {
    return {
      Authorization: "Bearer " + entry.token,
      "Content-Type": "application/json",
    };
  }
  const appendPaths = new Set([
    "runs",
    "games",
    "math.history",
    "analytics.events",
    "research.trainingAttempts",
    "recovery.backups",
  ]);
  function merge(base, mine, remote, path = "", differences = []) {
    if (same(mine, remote)) return copy(remote);
    if (same(mine, base)) return copy(remote);
    if (same(remote, base)) return copy(mine);
    if (appendPaths.has(path) && Array.isArray(mine) && Array.isArray(remote)) {
      const out = new Map(
        remote.map((x) => [x.id || JSON.stringify(x), copy(x)]),
      );
      for (const x of mine) {
        const id = x.id || JSON.stringify(x);
        if (!out.has(id)) out.set(id, copy(x));
        else if (
          path === "research.trainingAttempts" &&
          out.get(id).status === "running" &&
          x.status !== "running"
        )
          out.set(id, copy(x));
      }
      return [...out.values()];
    }
    if (
      mine &&
      remote &&
      typeof mine === "object" &&
      typeof remote === "object" &&
      !Array.isArray(mine) &&
      !Array.isArray(remote)
    ) {
      const out = {};
      for (const k of new Set([...Object.keys(mine), ...Object.keys(remote)]))
        out[k] = merge(
          base?.[k],
          mine[k],
          remote[k],
          path ? path + "." + k : k,
          differences,
        );
      return out;
    }
    if (path !== "updatedAt")
      differences.push({ path, mine: mine ?? null, stored: remote ?? null });
    return copy(remote);
  }
  async function reconcile() {
    const identityId = entry.session.id;
    const res = await fetch(proxy + "/sessions/" + entry.session.id, {
      headers: headers(),
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (entry.session.id !== identityId) return;
    if (res.status === 410) {
      await resetDeleted(identityId);
      return;
    }
    if (!res.ok) throw Error("De opgeslagen versie kon niet worden opgehaald.");
    const remote = await res.json();
    if (entry.session.id !== identityId) return;
    const differences = [];
    let next = merge(
      entry.baseSession,
      entry.session,
      remote.session,
      "",
      differences,
    );
    if (
      remote.session.submittedAt ||
      remote.session.lifecycle?.closed ||
      remote.session.lifecycle?.left
    ) {
      if (
        remote.session.lifecycle?.closed &&
        !remote.session.lifecycle?.left &&
        !remote.session.submittedAt
      )
        entry.deferredDraft = {
          session: copy(entry.session),
          baseSession: copy(entry.baseSession),
        };
      entry.localBackups ||= [];
      entry.localBackups.push({
        id: crypto.randomUUID(),
        at: new Date().toISOString(),
        session: copy(entry.session),
      });
      entry.session = remote.session;
      entry.dirty = false;
    } else {
      if (differences.length) {
        next.recovery ||= { backups: [] };
        next.recovery.backups.push({
          id: crypto.randomUUID(),
          at: new Date().toISOString(),
          differences,
        });
      }
      entry.session = next;
      entry.dirty = !same(next, remote.session);
    }
    entry.baseSession = copy(remote.session);
    entry.revision = remote.revision;
    entry.pending = null;
    entry.changeId = crypto.randomUUID();
    entry.generation = (entry.generation || 0) + 1;
    if (!entry.dirty) entry.confirmedGeneration = entry.generation;
    conflict = false;
    persist();
    describe();
    onRemote(entry.session);
  }
  function sync(manual = false) {
    if (
      !proxy ||
      !entry?.dirty ||
      working ||
      suspended ||
      readOnly ||
      paused ||
      (writesHeld && !manual)
    )
      return activeSync;
    activeSync = send();
    return activeSync;
  }
  async function send() {
    working = true;
    lastSent = Date.now();
    show("syncing", "Bezig met opslaan", "De server bevestigt de wijzigingen.");
    if (!entry.pending)
      entry.pending = {
        session: copy(entry.session),
        revision: entry.revision,
        changeId: entry.changeId,
        generation: entry.generation || 0,
      };
    entry.pending.generation ??= 0;
    persist();
    const sending = copy(entry.pending);
    try {
      const res = await fetch(proxy + "/sessions/" + sending.session.id, {
        method: "PUT",
        headers: headers(),
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          session: sending.session,
          revision: sending.revision,
          changeId: sending.changeId,
        }),
      });
      if (entry.session.id !== sending.session.id) return;
      if (res.status === 410) {
        await resetDeleted(sending.session.id);
        return;
      }
      if (res.status === 409) {
        conflict = true;
        await reconcile();
        schedule(100);
        return;
      }
      if (!res.ok) {
        const problem = await res.json().catch(() => ({}));
        throw Error(problem.error || "Opslaan is niet bevestigd.");
      }
      const result = await res.json();
      if (!Number.isSafeInteger(result.revision))
        throw Error("Onbekend opslagantwoord.");
      entry.revision = result.revision;
      entry.baseSession = copy(sending.session);
      entry.confirmedGeneration = Math.max(
        entry.confirmedGeneration || 0,
        sending.generation,
      );
      entry.dirty = entry.changeId !== sending.changeId;
      entry.pending = null;
      failures = 0;
      syncProblem = "";
      persist();
      describe();
      schedule(entry.dirty ? 1800 : 45000);
    } catch (error) {
      failures++;
      syncProblem = error.message;
      show(
        "error",
        "Opslaan mislukt, opnieuw proberen",
        error.message + " Je werk en de wachtrij blijven lokaal bewaard.",
      );
      schedule(Math.min(90000, 5000 * failures));
    } finally {
      working = false;
      activeSync = undefined;
    }
  }
  async function flush() {
    if (!entry) return;
    if (
      !entry.revision &&
      entry.session.page === 0 &&
      !entry.session.participant?.groupId &&
      entry.session.names.every((n) => !n.trim())
    ) {
      persist();
      return;
    }
    const identityId = entry.session.id;
    // Confirm the work present at this click. Later timer updates must not keep
    // the barrier open forever; they retain their own dirty flag and queued save.
    entry.generation ??= entry.dirty ? 1 : 0;
    entry.confirmedGeneration ??= entry.dirty ? 0 : entry.generation;
    const targetGeneration = entry.generation;
    if (!proxy) {
      persist();
      if (!localOK)
        throw Error("Lokale opslag lukt niet. Download eerst je werk.");
      return;
    }
    if (readOnly && entry.dirty) throw Error("Dit tabblad is alleen-lezen.");
    clearTimeout(timer);
    await activeSync;
    if (entry.session.id !== identityId) return;
    for (
      let n = 0;
      entry.dirty &&
      (entry.confirmedGeneration || 0) < targetGeneration &&
      n < 3;
      n++
    ) {
      if (conflict) await reconcile();
      if (entry.session.id !== identityId) return;
      await sync(true);
      if (entry.session.id !== identityId) return;
    }
    if (entry.dirty && (entry.confirmedGeneration || 0) < targetGeneration)
      throw Error(
        syncProblem ||
          (paused
            ? "Bewaren is tijdelijk gepauzeerd tijdens de groepswissel. Probeer opnieuw zodra de groepsstatus is bijgewerkt."
            : "") ||
          "De server heeft je werk nog niet bevestigd. Probeer opnieuw opslaan.",
      );
  }
  function adopt(remote) {
    let restored;
    if (
      entry.deferredDraft &&
      !remote.session.submittedAt &&
      !remote.session.lifecycle?.closed &&
      !remote.session.lifecycle?.left
    ) {
      const differences = [];
      restored = merge(
        entry.deferredDraft.baseSession,
        entry.deferredDraft.session,
        remote.session,
        "",
        differences,
      );
      restored.lifecycle = copy(remote.session.lifecycle);
      if (differences.length) {
        restored.recovery ||= { backups: [] };
        restored.recovery.backups.push({
          id: crypto.randomUUID(),
          at: new Date().toISOString(),
          differences,
        });
      }
      delete entry.deferredDraft;
    }
    entry.session = remote.session;
    entry.revision = remote.revision;
    entry.baseSession = copy(remote.session);
    entry.pending = null;
    entry.dirty = false;
    if (restored && !same(restored, remote.session)) {
      entry.session = restored;
      entry.dirty = true;
      entry.changeId = crypto.randomUUID();
    }
    entry.generation = (entry.generation || 0) + 1;
    entry.confirmedGeneration = entry.dirty
      ? entry.generation - 1
      : entry.generation;
    conflict = false;
    persist();
    describe();
    onRemote(entry.session);
    if (entry.dirty) schedule(100);
  }
  async function load() {
    const identityId = entry.session.id;
    if (entry.dirty) await flush();
    if (entry.session.id !== identityId) return;
    if (entry.dirty) {
      await reconcile();
      return;
    }
    const res = await fetch(proxy + "/sessions/" + entry.session.id, {
      headers: headers(),
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (entry.session.id !== identityId) return;
    if (res.status === 410) {
      await resetDeleted(identityId);
      return;
    }
    if (!res.ok)
      throw Error("Je opgeslagen workshop kon niet worden opgehaald.");
    adopt(await res.json());
  }
  async function pollLifecycle() {
    if (!entry || !proxy || working || document.hidden) return;
    const identityId = entry.session.id;
    try {
      const state = await fetch(proxy + "/rounds/" + round + "/status", {
        headers: headers(),
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      });
      if (entry.session.id !== identityId) return;
      if (state.ok) {
        const { closed } = await state.json();
        if (JSON.stringify(closed) !== JSON.stringify(roundClosed)) {
          roundClosed = closed;
          onRemote(entry.session);
        }
      }
      const response = await fetch(proxy + "/sessions/" + entry.session.id, {
        headers: headers(),
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      });
      if (entry.session.id !== identityId) return;
      if (response.status === 410) {
        await resetDeleted(identityId);
        return;
      }
      if (!response.ok) return;
      const remote = await response.json();
      if (entry.session.id !== identityId) return;
      if (remote.revision === entry.revision) return;
      if (
        JSON.stringify(remote.session.lifecycle) !==
        JSON.stringify(entry.session.lifecycle)
      ) {
        if (entry.dirty) await reconcile();
        else adopt(remote);
      }
    } catch {}
  }
  setInterval(pollLifecycle, 6000);
  async function groupRequest(path, method = "GET", body) {
    const holdsWrites = method !== "GET";
    if (holdsWrites) writesHeld++;
    try {
      const identityId = entry.session.id;
      if (method !== "GET" || !entry.revision) await flush();
      if (entry.session.id !== identityId)
        throw Error("De docent heeft je poging gereset. Begin opnieuw.");
      const res = await fetch(proxy + path, {
        method,
        headers: headers(),
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(20000),
        ...(body
          ? { body: JSON.stringify({ ...body, revision: entry.revision }) }
          : {}),
      });
      const result = await res.json();
      if (entry.session.id !== identityId)
        throw Error("De docent heeft je poging gereset. Begin opnieuw.");
      if (res.status === 410) {
        await resetDeleted(identityId);
        throw Error("De docent heeft je poging gereset. Begin opnieuw.");
      }
      if (!res.ok) {
        const e = Error(result.error || "De groepsactie is niet gelukt.");
        e.status = res.status;
        throw e;
      }
      return result;
    } finally {
      if (holdsWrites) {
        writesHeld--;
        schedule();
      }
    }
  }
  async function retry() {
    if (conflict) await reconcile();
    await flush();
  }
  async function identity(token, remote) {
    const id = remote.session.id;
    key = profileKey(id);
    entry = {
      token,
      session: remote.session,
      revision: remote.revision,
      baseSession: copy(remote.session),
      dirty: false,
    };
    acquire();
    persist();
    describe();
    onRemote(entry.session);
    return entry.session;
  }
  async function recover(code) {
    if (!proxy)
      throw Error(
        "Herstellen op een ander apparaat vraagt om verbinding met de server.",
      );
    const token = String(code).replace(/[\s-]/g, "").toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(token))
      throw Error("Vul de volledige persoonlijke herstelcode in.");
    await flush();
    const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(token),
      ),
      id = hex(new Uint8Array(digest)).slice(0, 32);
    const res = await fetch(proxy + "/sessions/" + id, {
      headers: { Authorization: "Bearer " + token },
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok)
      throw Error(
        "De code is niet geldig of de opgeslagen sessie is niet beschikbaar.",
      );
    const remote = await res.json();
    if (remote.session.workshopId !== round)
      throw Error("Deze herstelcode hoort bij een andere workshopronde.");
    return identity(token, remote);
  }
  async function switchIdentity(id) {
    await flush();
    const next = read(profileKey(id));
    if (!next?.token)
      throw Error("Open deze leerling met de persoonlijke herstelcode.");
    const old = entry;
    try {
      key = profileKey(id);
      entry = next;
      acquire();
      if (proxy && !entry.dirty) await load();
      else {
        persist();
        describe();
        onRemote(entry.session);
      }
    } catch (e) {
      entry = old;
      key = profileKey(old.session.id);
      throw e;
    }
  }
  async function newIdentity() {
    await flush();
    return fresh();
  }
  async function fresh() {
    const token = hex(crypto.getRandomValues(new Uint8Array(32))),
      digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(token),
      ),
      id = hex(new Uint8Array(digest)).slice(0, 32);
    entry = {
      token,
      revision: 0,
      dirty: false,
      session: createSession(id, round),
    };
    key = profileKey(id);
    acquire();
    change(entry.session);
    onRemote(entry.session);
    pollLifecycle();
    return entry.session;
  }
  async function start(create, callback, remoteCallback) {
    createSession = create;
    status = callback;
    onRemote = remoteCallback;
    const legacy = read(baseKey),
      vault = read(vaultKey);
    let selected;
    try {
      selected = sessionStorage.getItem(activeKey);
    } catch {}
    selected ||= legacy?.session?.id || vault?.lastId;
    entry = selected ? read(profileKey(selected)) : null;
    if (!entry && legacy?.session?.id === selected) entry = legacy;
    if (entry?.session?.id && read(resetKey(entry.session.id))) {
      purgeProfile(entry.session.id);
      return fresh();
    }
    if (!entry?.token || !entry?.session?.id) return fresh();
    key = profileKey(entry.session.id);
    entry.pending ||= null;
    entry.generation ??= entry.dirty ? 1 : 0;
    entry.confirmedGeneration ??= entry.dirty ? 0 : entry.generation;
    acquire();
    persist();
    describe();
    if (proxy && !readOnly) {
      try {
        if (entry.dirty) await flush();
        if (entry.revision) await load();
      } catch {
        describe();
        schedule(3000);
      }
    }
    return entry.session;
  }
  async function discard() {
    suspended = true;
    clearTimeout(timer);
    try {
      await activeSync;
      if (readOnly)
        throw Error("Wissen kan niet vanuit een alleen-lezen tabblad.");
      if (proxy && !entry.session.submittedAt) {
        const res = await fetch(proxy + "/sessions/" + entry.session.id, {
          method: "DELETE",
          headers: headers(),
          credentials: "omit",
          redirect: "error",
          signal: AbortSignal.timeout(20000),
          body: JSON.stringify({
            confirm: entry.session.id,
            revision: entry.revision,
          }),
        });
        if (!res.ok) {
          const r = await res.json();
          throw Error(r.error || "Wissen is niet bevestigd.");
        }
      }
      if (entry.session.submittedAt && proxy && entry.dirty)
        throw Error("Bewaar de nog niet bevestigde inzending.");
      clear();
    } catch (e) {
      suspended = false;
      schedule();
      throw e;
    }
  }
  function clear() {
    clearTimeout(timer);
    if (entry) {
      try {
        localStorage.removeItem(key);
        localStorage.removeItem(leaseKey(entry.session.id));
        if (read(baseKey)?.session?.id === entry.session.id)
          localStorage.removeItem(baseKey);
        const vault = read(vaultKey);
        if (vault) {
          vault.profiles = vault.profiles.filter(
            (p) => p.id !== entry.session.id,
          );
          if (vault.lastId === entry.session.id)
            vault.lastId = vault.profiles.at(-1)?.id || null;
          write(vaultKey, vault);
        }
        sessionStorage.removeItem(activeKey);
      } catch {}
    }
  }
  function download(session) {
    const data = {
      ...session,
      ...(entry?.localBackups?.length
        ? {
            recovery: { ...session.recovery, localBackups: entry.localBackups },
          }
        : {}),
    };
    const u = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      ),
      a = Object.assign(document.createElement("a"), {
        href: u,
        download:
          "dobble-" +
          session.workshopId +
          "-" +
          session.id.slice(0, 8) +
          ".json",
      });
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  }
  addEventListener("online", () => {
    show(
      "syncing",
      "Synchronisatie wordt hervat",
      "De lokale wachtrij wordt opnieuw verstuurd.",
    );
    schedule(100);
  });
  addEventListener("offline", describe);
  addEventListener("storage", (e) => {
    if (!entry) return;
    if (e.key === resetKey(entry.session.id) && e.newValue) {
      resetDeleted(entry.session.id);
      return;
    }
    if (e.key === leaseKey(entry.session.id)) {
      const before = readOnly;
      acquire();
      if (before !== readOnly) onRemote(entry.session);
      return;
    }
    if (e.key !== key || !e.newValue) return;
    const next = read(key);
    if (next?.session?.id !== entry.session.id) return;
    if (readOnly) {
      entry = next;
      onRemote(entry.session);
      describe();
    }
  });
  addEventListener("pagehide", () => {
    if (!entry) return;
    const lease = read(leaseKey(entry.session.id));
    if (lease?.tabId === tabId)
      try {
        localStorage.removeItem(leaseKey(entry.session.id));
      } catch {}
  });
  return {
    get roundClosed() {
      return roundClosed;
    },
    start,
    change,
    flush,
    retry,
    adopt,
    load,
    groupRequest,
    discard,
    download,
    clear,
    recover,
    switchIdentity,
    newIdentity,
    proxy,
    round,
    pause(v) {
      paused = v;
    },
    profiles() {
      return (read(vaultKey)?.profiles || []).filter(
        (p) => !read(resetKey(p.id)) && read(profileKey(p.id))?.token,
      );
    },
    takeOver() {
      acquire(true);
      onRemote(entry.session);
    },
    get key() {
      return key;
    },
    get readOnly() {
      return !!readOnly;
    },
    get recoveryCode() {
      return entry?.token || "";
    },
    get dirty() {
      return !!entry?.dirty;
    },
    get conflict() {
      return conflict;
    },
    hasExisting() {
      return !!(read(baseKey)?.session || read(vaultKey)?.profiles?.length);
    },
  };
})();
