window.WorkshopTeam = (() => {
  const h = (value) =>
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
  function create({ store, getSession, onChange }) {
    let group = null,
      available = [],
      busy = false,
      checking = false,
      error = "",
      signature = "",
      ownerId = "",
      mathTimer,
      mathTask,
      pendingMath;
    let leaveRequest;
    const v2 = () => group?.flow?.version === 2;
    const participant = () => getSession()?.participant;
    const mine = () => group?.members.find((member) => member.isYou);
    const locked = () =>
      Boolean(
        participant()?.groupId &&
          (v2()
            ? group.flow.phase === "math-individual" && mine()?.ready
            : busy ||
              !group ||
              (mine()?.ready &&
                !(group.phase === "together" && group.isLeader))),
      );
    function communicate() {
      store.pause(locked());
      onChange();
    }
    function setGroup(next) {
      group = next;
      const nextSignature = JSON.stringify(next);
      if (nextSignature !== signature) {
        signature = nextSignature;
        communicate();
      }
    }
    async function poll() {
      const p = participant();
      if (
        !p?.groupId ||
        checking ||
        busy ||
        document.hidden ||
        document.querySelector("#lesson").hidden
      )
        return;
      checking = true;
      const actorId = getSession()?.id;
      try {
        const result = await store.groupRequest("/groups/" + p.groupId);
        if (getSession()?.id !== actorId) return;
        error = "";
        if (
          result.group.flow?.version !== 2 &&
          result.group.phase === "together" &&
          result.group.isLeader &&
          getSession().names.length === 1
        ) {
          busy = true;
          store.pause(true);
          group = result.group;
          await store.load();
          busy = false;
          signature = "";
          setGroup(result.group);
        } else setGroup(result.group);
      } catch (cause) {
        error = cause.message;
        if (locked()) communicate();
      } finally {
        checking = false;
        busy = false;
        store.pause(locked());
      }
    }
    setInterval(poll, 3000);
    addEventListener("online", poll);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) poll();
    });
    function setup(session) {
      const p = session.participant;
      if (p.groupId)
        return (
          '<div class="team-confirm"><h3>' +
          h(group?.label || "Jouw groepje") +
          "</h3><p>" +
          h((group?.members || []).map((member) => member.name).join(" · ")) +
          "</p><p>Je werkt eerst op je eigen scherm.</p></div>"
        );
      const controls =
        '<div class="team-choice" role="group" aria-label="Een groepje kiezen"><button type="button" data-team-choice="create" aria-pressed="' +
        (p.choice === "create") +
        '">Nieuw groepje maken</button><button type="button" data-team-choice="join" aria-pressed="' +
        (p.choice === "join") +
        '">Groepje kiezen</button></div>';
      if (p.choice === "join")
        return (
          controls +
          '<div class="field"><label for="join-group">Welk groepje wil je joinen?</label><select id="join-group" data-team-select><option value="">Kies je groepje</option>' +
          available
            .map(
              (item) =>
                '<option value="' +
                item.id +
                '" ' +
                (p.selectedGroup === item.id ? "selected" : "") +
                ">" +
                h(
                  item.label +
                    " · " +
                    item.members.map((member) => member.name).join(", "),
                ) +
                "</option>",
            )
            .join("") +
          '</select></div><button type="button" class="quiet" data-team-refresh>Groepjes vernieuwen</button><p class="small">Gebruik dezelfde naam als de naam die de maker voor jou heeft ingevuld.</p>'
        );
      return (
        controls +
        '<div class="group-size"><span>Hoe groot is je groepje?</span>' +
        [2, 3, 4]
          .map(
            (size) =>
              '<button type="button" data-team-size="' +
              size +
              '" aria-pressed="' +
              (p.roster.length === size) +
              '">' +
              size +
              "</button>",
          )
          .join("") +
        '</div><div class="name-grid">' +
        p.roster
          .slice(1)
          .map(
            (name, index) =>
              '<div class="field"><label for="roster-' +
              index +
              '">Naam groepsgenoot ' +
              (index + 1) +
              '</label><input id="roster-' +
              index +
              '" data-roster="' +
              (index + 1) +
              '" maxlength="48" autocomplete="off" value="' +
              h(name) +
              '"></div>',
          )
          .join("") +
        '</div><p class="small">Alleen jij maakt het groepje aan. Je groepsgenoten kiezen het daarna op hun eigen scherm.</p>'
      );
    }
    async function refreshList() {
      available = (
        await store.groupRequest(
          "/groups?round=" + encodeURIComponent(store.round),
        )
      ).groups;
    }
    async function enroll() {
      const session = getSession(),
        p = participant();
      if (p.groupId) return;
      if (!session.names[0]?.trim()) throw Error("Vul eerst jouw naam in.");
      if (
        p.choice === "create" &&
        p.roster.slice(1).some((name) => !name.trim())
      )
        throw Error("Vul ook de namen van je groepsgenoten in.");
      if (p.choice === "join" && !p.selectedGroup)
        throw Error("Kies het groepje waar je bij hoort.");
      busy = true;
      try {
        const result = await store.groupRequest(
          p.choice === "create"
            ? "/groups"
            : "/groups/" + p.selectedGroup + "/join",
          "POST",
          { names: [session.names[0], ...p.roster.slice(1)] },
        );
        group = result.group;
        signature = JSON.stringify(group);
        store.adopt(result);
      } finally {
        busy = false;
        store.pause(locked());
      }
    }
    async function ready() {
      busy = true;
      communicate();
      // The last checked answer is flushed before the server marks this pupil ready.
      store.pause(false);
      try {
        const result = await store.groupRequest(
          "/groups/" + participant().groupId + "/ready",
          "POST",
          {},
        );
        group = result.group;
        if (
          group.flow?.version !== 2 &&
          group.phase === "together" &&
          group.isLeader
        )
          await store.load();
        busy = false;
        signature = "";
        setGroup(group);
      } catch (cause) {
        busy = false;
        store.pause(false);
        error = cause.message;
        communicate();
        throw cause;
      }
    }
    async function leave() {
      clearTimeout(mathTimer);
      if (!group?.closed && !getSession().lifecycle?.closed)
        await flushSharedMath();
      store.pause(false);
      if (leaveRequest?.actor !== getSession().id)
        leaveRequest = {
          actor: getSession().id,
          actionId: crypto.randomUUID(),
        };
      const body = { actionId: leaveRequest.actionId },
        result = await store.groupRequest(
          "/groups/" + participant().groupId + "/leave",
          "POST",
          body,
        );
      group = null;
      signature = "";
      pendingMath = null;
      store.adopt(result);
      store.pause(false);
      onChange();
    }
    async function act(kind, body = {}) {
      if (!v2()) throw Error("Dit groepje gebruikt de eerdere route.");
      const actionId = crypto.randomUUID();
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const result = await store.groupRequest(
            "/groups/" + group.id + "/research/" + kind,
            "POST",
            {
              ...structuredClone(body),
              route: "short",
              actionId,
              groupRevision: group.revision,
            },
          );
          setGroup(result.group);
          return result.group;
        } catch (cause) {
          if (cause.status !== 409 || attempt === 2) throw cause;
          const result = await store.groupRequest("/groups/" + group.id);
          setGroup(result.group);
        }
      }
    }
    function sharedMath() {
      const session = getSession();
      if (
        group?.isLeader &&
        session.flow?.sharedDirty &&
        session.flow.sharedDraft
      )
        return session.flow.sharedDraft;
      return group?.sharedMath;
    }
    function saveSharedMath(math) {
      const session = getSession();
      session.flow.sharedDraft = math;
      session.flow.sharedDirty = true;
      store.change(session);
      pendingMath = structuredClone(math);
      clearTimeout(mathTimer);
      mathTimer = setTimeout(
        () =>
          flushSharedMath().catch((cause) => {
            error = cause.message;
            onChange();
          }),
        1800,
      );
    }
    async function flushSharedMath() {
      const actorId = getSession()?.id;
      clearTimeout(mathTimer);
      await mathTask;
      if (!v2() || !group.isLeader || group.flow.phase !== "math-shared")
        return;
      if (!pendingMath && getSession().flow.sharedDirty)
        pendingMath = structuredClone(getSession().flow.sharedDraft);
      while (pendingMath) {
        const math = pendingMath;
        pendingMath = null;
        mathTask = act("math", { math });
        try {
          await mathTask;
          if (getSession()?.id !== actorId) return;
          if (!pendingMath) {
            getSession().flow.sharedDirty = false;
            store.change(getSession());
          }
        } catch (cause) {
          if (getSession()?.id === actorId) pendingMath = math;
          throw cause;
        } finally {
          mathTask = null;
        }
      }
    }
    function reset() {
      if (ownerId === getSession()?.id) return;
      ownerId = getSession()?.id;
      group = null;
      signature = "";
      available = [];
      pendingMath = null;
      clearTimeout(mathTimer);
    }
    function waiting() {
      if (!group)
        return (
          '<div class="welcome team-wait"><h2 tabindex="-1">Je groepje ophalen</h2><p>Even kijken wie er al klaar is…</p>' +
          (error
            ? '<p role="alert">' +
              h(error) +
              '</p><button type="button" data-team-poll>Opnieuw proberen</button>'
            : "") +
          "</div>"
        );
      const together = group.phase === "together";
      return (
        '<div class="welcome team-wait"><h2 tabindex="-1">' +
        (together
          ? "Ga verder op het scherm van " + h(group.leaderName)
          : "Help de rest van je groepje") +
        "</h2><p>" +
        (together
          ? "Vanaf hier maken jullie de opdrachten samen. Laat het scherm van " +
            h(group.leaderName) +
            " aanstaan. Je eigen antwoorden zijn bewaard."
          : "Jij bent klaar met het zelfstandige deel. Help je groepsgenoten en wacht tot iedereen bij dit onderdeel is.") +
        '</p><ul class="team-members">' +
        group.members
          .map(
            (member) =>
              "<li><strong>" +
              h(member.name) +
              (member.isYou ? " (jij)" : "") +
              '</strong><span class="' +
              (member.ready ? "ready" : "") +
              '">' +
              (member.ready
                ? "Klaar voor samen"
                : member.joined
                  ? "Nog zelfstandig bezig"
                  : "Nog niet aangemeld") +
              "</span></li>",
          )
          .join("") +
        "</ul>" +
        (error ? '<p role="alert">' + h(error) + "</p>" : "") +
        "</div>"
      );
    }
    return {
      setup,
      waiting,
      locked,
      poll,
      refreshList,
      enroll,
      ready,
      leave,
      act,
      sharedMath,
      saveSharedMath,
      flushSharedMath,
      reset,
      get v2() {
        return v2();
      },
      get group() {
        return group;
      },
      get busy() {
        return busy;
      },
      get isReady() {
        return Boolean(mine()?.ready);
      },
      get active() {
        return group?.phase === "together";
      },
      get isLeader() {
        return Boolean(group?.isLeader);
      },
    };
  }
  return { create };
})();
