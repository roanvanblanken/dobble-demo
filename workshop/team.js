/* De beoordelaar bedient alle varianten op één apparaat. */
window.WorkshopTeam = {
  create({store, getSession, onChange}) {
    function ensure() {
      const s = getSession(); if (!s) return null;
      if (!s.demoGroup) s.demoGroup = {
        id:'demo-group', label:'Demo-groep', isLeader:true, leaderId:s.id, leaderName:s.names[0],
        members:[{id:s.id, sessionId:s.id, name:s.names[0], isYou:true, ready:false, joined:true}],
        individuals:[], sharedMath:structuredClone(s.math), availableRuns:[],
        flow:{version:2, plan:[2,3], phase:'math-individual', experiment:2, condition:'quick', tasks:DobbleProtocol.tasks([{sessionId:s.id}], [2,3]), selected:{}, waivers:{}, conclusions:{}, log:[]}
      };
      const g = s.demoGroup;
      g.flow.exceptions ||= [];
      g.availableRuns = s.runs; g.leaderName = s.names[0]; g.members[0].name = s.names[0]; return g;
    }
    function save() { store.change(getSession()); }
    function announce() { save(); onChange(); }
    async function act(kind, body = {}) {
      const s = getSession(), g = ensure(), f = g.flow;
      if (kind === 'math') g.sharedMath = structuredClone(body.math);
      else if (kind === 'math-complete') f.phase = 'experiment-individual';
      else if (kind === 'select') {
        const run = s.runs.find(r => r.id === body.runId), task = f.tasks.find(t => t.id === body.taskId);
        if (!run || !task || run.taskId !== task.id) throw Error('Kies een training van deze variant.');
        f.selected[task.id] = {studentId:s.id, runId:run.id, run:structuredClone(run)};
        if (f.tasks.filter(t => t.experiment === f.experiment).every(t => f.selected[t.id])) f.phase = 'experiment-shared';
      } else if (kind === 'conclusion') {
        f.conclusions[f.experiment] = {answers:body.answers, selected:structuredClone(f.selected)};
        if (f.experiment === 2) { f.experiment = 3; f.phase = 'experiment-individual'; } else f.phase = 'reflection';
      } else if (kind === 'reflection') { f.reflection = body; f.phase = 'play'; }
      else if (kind === 'submit') { f.phase = 'complete'; s.submittedAt = new Date().toISOString(); }
      else throw Error('Onbekende demo-actie: ' + kind);
      announce(); return g;
    }
    return {
      reset:ensure, get group() { return ensure(); }, get v2() { return Boolean(getSession()); },
      get active() { return ['math-shared','experiment-individual','experiment-shared','reflection','play','complete'].includes(ensure()?.flow.phase); },
      get isLeader() { return true; }, get isReady() { return false; }, busy:false, locked:() => false,
      setup:() => '<p>Je bedient in deze demo het hele groepje op één apparaat. Andere leerlingen of een login zijn niet nodig.</p>',
      waiting:() => '', poll:async () => {}, refreshList:async () => {},
      async enroll() { ensure(); getSession().participant.groupId = 'demo-group'; save(); },
      async ready() {
        const g = ensure(), s = getSession();
        g.individuals = [{id:s.id, name:s.names[0], math:structuredClone(s.math)}];
        g.sharedMath = structuredClone(s.math); g.flow.phase = 'math-shared'; announce();
      },
      async leave() { await store.newIdentity(); }, act,
      sharedMath:() => ensure().sharedMath,
      saveSharedMath(math) { ensure().sharedMath = math; save(); }, flushSharedMath:async () => { save(); }
    };
  }
};
