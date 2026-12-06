/* Presentatie van de bestaande opdrachten; antwoorden en route blijven bij basis.js. */
globalThis.WorkshopLayout = (() => {
  const $ = id => document.getElementById(id);
  const positions = new Map();
  let pages = [], current = 0, key = '', stage = 0, session, say = () => {};
  const element = (tag, cls, nodes = []) => {
    const el = document.createElement(tag); el.className = cls;
    for (const node of nodes.flat()) if (node) el.append(node);
    return el;
  };
  const take = selector => $('task').querySelector(selector);
  const all = selector => [...$('task').querySelectorAll(selector)];
  const field = id => [take(`label[for="${id}"]`), $(id)].filter(Boolean);
  const action = (label, fn, cls = '') => {
    const b = element('button', cls); b.type = 'button'; b.textContent = label;
    b.addEventListener('click', fn); return b;
  };
  function page(label, children) {
    const el = element('section', 'screen-page', children);
    el.setAttribute('aria-label', label); el.dataset.pageLabel = label;
    pages.push(el); return el;
  }
  function dialog(title, nodes, label = title) {
    const d = element('dialog', 'context-dialog');
    const heading = element('h2', '', [document.createTextNode(title)]);
    heading.id = 'context-title-' + Math.random().toString(36).slice(2);
    d.setAttribute('aria-labelledby', heading.id);
    const close = action('Terug naar de opdracht', () => d.close(), 'primary');
    d.append(heading, element('div', 'context-content', nodes), close);
    $('task').append(d);
    return action(label, () => {
      d.querySelectorAll('details').forEach(el => { el.open = true; });
      d.showModal();
    }, 'hint-button');
  }
  function mount(step, value, notify) {
    stage = step; session = value; say = notify;
    const root = $('task'), s = value.compact;
    key = value.id + ':' + step + ':' + (step === 4 && value.runs.length >= 2 ? 'results' : 'edit');
    pages = [];
    root.dataset.stage = step;
    document.querySelectorAll('#steps span').forEach((el, i) => { el.dataset.short = i + 1; });
    const head = element('div', 'task-heading', [take('.eyebrow'), take('h1'), take('.lead')]);
    if (head.querySelector('h1')?.textContent.startsWith('Eerdere poging')) head.querySelector('h1').textContent = 'De telling van jullie kaarten';
    const foot = element('div', 'task-tools');
    const body = element('div', 'task-body');
    const grid = (...children) => element('div', 'pane-grid', children);
    const stack = (...children) => element('div', 'pane-stack', children);
    const check = name => take(`[data-discuss="${name}"]`)?.closest('label');
    const checkedFeedback = take('.feedback');
    // De algemene hulpschermen blijven leesbaar zonder de opdracht omlaag te duwen.
    const references = step === 3 ? all('details.hint').filter(d => d.open) : [];
    const hintDetails = all('details.hint').filter(d => !references.includes(d));
    const hintButtons = hintDetails.map(d => {
      const title = d.querySelector('summary').textContent;
      const b = dialog(title, [d], title.replace(/^Hint\s*\d*\s*[·:]\s*/i, 'Hint: '));
      if (d.dataset.hint) b.dataset.openHint = d.dataset.hint;
      return b;
    });

    if (step === 0) {
      const goal = take('.goal');
      const timeNote = take('.note');
      const timeline = take('.timeline');
      const compactStart = innerWidth < 1100 || innerHeight < 610;
      if (timeNote) hintButtons.push(dialog('Aanpak en tijd', [timeNote, ...(compactStart ? [timeline] : [])], 'Aanpak en tijd'));
      const intro = element('div', 'start-intro', [goal, ...(compactStart ? [] : [timeline])]);
      const names = element('section', 'start-names', [take('.names')]);
      names.prepend(element('h2', '', [document.createTextNode('Wie doen er mee?')]));
      body.append(page('Start', [grid(intro, names)]));
    } else if (step === 1) {
      const explanation = [...root.children].find(el => el.tagName === 'P');
      if (explanation) hintButtons.push(dialog('De spelregel', [explanation], 'De spelregel'));
      body.append(page('Zoek het gedeelde symbool', [take('.card-pair')]));
      const progress = take('p.feedback, p.muted'); if (progress) foot.append(progress);
    } else if (step === 2) {
      const board = element('div', 'sort-board', [take('.card-pair'), element('div', 'sort-grid', all('.sort-row'))]);
      body.append(page('Kaarten indelen', [board]));
      if (checkedFeedback) checkedFeedback.textContent = 'Indeling klopt';
      foot.append(...[take('.actions'), checkedFeedback, check('groups')].filter(Boolean));
    } else if (step === 3) {
      if (s.edition === 2) {
        const reasoningHelp = take('.goal');
        if (reasoningHelp) hintButtons.push(dialog('Denk aan de spelregel', [reasoningHelp], 'Denk aan de spelregel'));
        const explanation = stack(...field('extra'));
        const numbers = stack(take('.formula-fields'), element('div', 'mini-count', [document.createTextNode('3 groepen · 2 kaarten per groep · 1 startkaart')]));
        body.append(page('Het kaartpatroon', [grid(numbers, explanation)]));
        const ref = references[0];
        const paragraphs = ref ? [...ref.querySelectorAll('p')] : [];
        const reference = element('section', 'reference-box');
        reference.prepend(element('h2', '', [document.createTextNode('Van mini-spel naar S symbolen')]));
        reference.innerHTML += '<p>S groepen, elk hoogstens S − 1 kaarten. Tel de startkaart mee.</p><p class="formula">N ≤ S(S − 1) + 1</p>';
        hintButtons.push(dialog('Voorwaarden en uitleg', paragraphs, 'Voorwaarden en uitleg'));
        const application = stack(...field('total'));
        body.append(page('Het telverband toepassen', [grid(reference, application)]));
      } else {
        body.append(page('De kaarten tellen', [grid(stack(take('.goal'), take('.formula')), stack(take('.formula-fields')))]));
        body.append(page('Jullie uitleg', [stack(...field('extra'))]));
      }
      if (checkedFeedback) checkedFeedback.textContent = 'Getallen kloppen';
      const verify = take('#check-formula'); if (verify) verify.textContent = 'Controleer';
      const discussion = check('formula');
      if (discussion) [...discussion.childNodes].filter(n => n.nodeType === Node.TEXT_NODE).forEach(n => n.textContent = 'Samen uitgelegd en besproken.');
      foot.append(...[verify, checkedFeedback, discussion].filter(Boolean));
      foot.dataset.lastPage = 'true';
    } else if (step === 4) {
      if (value.runs.length < 2) {
        const context = stack(take('.goal'), take('.note'));
        context.prepend(element('h2', '', [document.createTextNode('Eén verschil tussen A en B')]));
        const settings = stack(take('label[for="change"]'), ...field('prediction'));
        if (innerWidth < 580) {
          body.append(page('Hoe de agent leert', [context]), page('Voorspel en train', [settings]));
          foot.dataset.lastPage = 'true';
        } else body.append(page('Voorspel en train', [grid(context, settings)]));
        foot.append(...[take('.actions'), take('#training-progress')].filter(Boolean));
        // De bespreking hoort bij de resultaten, niet bij het starten van een training.
        const discuss = check('agent'); if (discuss) discuss.hidden = true;
      } else {
        const table = take('.table-scroll');
        const note = take('.note');
        if (note) {
          hintButtons.push(dialog('De metingen lezen', [note.cloneNode(true)], 'De metingen lezen'));
          note.textContent = note.textContent.split('. ')[0] + '. Minder zoekstappen = sneller zoeken. Eén simulatie; verbetering is niet gegarandeerd.';
        }
        body.append(page('Vergelijk de metingen', [stack(table, note)]));
        const reset = take('#reset-trial'); if (reset) hintButtons.push(reset);
        const summary = element('section', 'reference-box');
        summary.innerHTML = '<h2>Wat valt jullie op?</h2><p>Noem een meting en vergelijk die met jullie voorspelling.</p>';
        const simple = element('div', 'result-summary');
        for (const [i, run] of value.runs.entries()) {
          const item = element('div', '');
          item.innerHTML = `<span>Agent ${i ? 'B' : 'A'}</span><strong>${(run.evaluation.rate * 100).toLocaleString('nl-NL', {maximumFractionDigits: 1})}%</strong><small>potjes gewonnen</small>`;
          simple.append(item);
        }
        summary.append(simple);
        const conclusion = stack(...field('conclusion'), check('agent'));
        if (innerWidth < 580) { hintButtons.push(dialog('De metingen terugkijken', [summary], 'De metingen terugkijken')); body.append(page('Jullie conclusie', [conclusion])); }
        else body.append(page('Bespreek jullie conclusie', [grid(summary, conclusion)]));
      }
    } else if (step === 5) {
      all('.exit-card').forEach((card, i) => {
        const feedbackLabel = card.querySelector(`label[for="exit-feedback-${i}"]`);
        const feedbackField = card.querySelector(`#exit-feedback-${i}`);
        if (feedbackField) {
          const button = dialog('Wat was nog onduidelijk?', [feedbackLabel, feedbackField], 'Feedback geven (optioneel)');
          button.dataset.forPage = i; foot.append(button);
        }
        card.querySelector('h2')?.remove();
        const math = [card.querySelector(`label[for="exit-math-${i}"]`), card.querySelector(`#exit-math-${i}`)];
        const ai = [card.querySelector(`label[for="exit-ai-${i}"]`), card.querySelector(`#exit-ai-${i}`)];
        const fields = grid(stack(...math), stack(...ai));
        card.append(fields);
        body.append(page(value.names[i], [card]));
      });
    } else {
      const completion = take('.completion'), resultNote = take('.note');
      const text = [...root.children].filter(el => el.tagName === 'P' && el !== completion && el !== resultNote);
      if (resultNote) hintButtons.push(dialog('De resultaten duiden', [resultNote], 'De resultaten duiden'));
      const finalText = stack(completion, ...text), finalResults = stack(take('.table-scroll'));
      if (innerWidth < 580) body.append(page('Ingeleverd', [finalText]), page('Resultaten terugkijken', [finalResults]));
      else body.append(page('Afgerond', [grid(finalText, finalResults)]));
    }

    // Alleen relevante inhoud blijft in de opdracht; hulp verhuist naar expliciete knoppen.
    const dialogs = [...root.querySelectorAll('dialog')].filter(d => d.parentElement === root);
    const remaining = [...root.children].filter(el => !dialogs.includes(el));
    for (const el of remaining) el.remove();
    const tabs = element('nav', 'part-tabs'); tabs.setAttribute('aria-label', 'Deelstappen van deze opdracht');
    pages.forEach((p, i) => tabs.append(action(p.dataset.pageLabel, () => show(i), 'part-tab')));
    $('layout-help').replaceChildren();
    if (innerWidth < 900) {
      const roles = $('guide').querySelector('section')?.cloneNode(true);
      if (roles) hintButtons.push(dialog('Wie doet wat?', [roles], 'Wie doet wat?'));
    }
    if (hintButtons.length) {
      const helpButton = dialog('Hints en uitleg', hintButtons, 'Hints en uitleg');
      helpButton.id = 'layout-hints';
      const picker = [...root.querySelectorAll('dialog')].at(-1);
      hintButtons.forEach(b => b.addEventListener('click', () => picker.close(), {capture: true}));
      $('layout-help').append(helpButton);
    }
    root.append(head, tabs, body, foot);
    current = Math.min(positions.get(key) || 0, pages.length - 1);
    show(current, false);
    $('guide').querySelectorAll('.role small').forEach(el => el.hidden = true);
    const roleNote = $('guide').querySelector('section > p');
    if (roleNote) roleNote.textContent = 'Geef de laptop na deze stap door.';
    // Schaalbare kaartindeling: bij smalle vensters verschijnen korte deelpagina's.
    paginateCards();
    notice($('message').textContent);
  }
  function show(index, focus = true) {
    current = Math.max(0, Math.min(index, pages.length - 1));
    positions.set(key, current);
    pages.forEach((p, i) => { p.hidden = i !== current; });
    document.querySelectorAll('.part-tab').forEach((b, i) => {
      if (i === current) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    const tabs = $('task').querySelector('.part-tabs');
    if (tabs) tabs.hidden = pages.length < 2;
    const tools = $('task').querySelector('.task-tools');
    if (tools) {
      tools.hidden = tools.dataset.lastPage === 'true' && current !== pages.length - 1;
      tools.querySelectorAll('[data-for-page]').forEach(el => { el.hidden = Number(el.dataset.forPage) !== current; });
    }
    $('back').hidden = stage === 0 || stage === 6;
    if (current > 0) { $('back').hidden = false; $('back').textContent = 'Vorige deelstap'; }
    else $('back').textContent = 'Vorige stap';
    const labels = ['Begin met een oefenrondje', 'Naar het kaartonderzoek', 'Onderzoek het telverband', 'Naar de AI-proef', 'Naar de terugblik', 'Lever jullie werk in'];
    if (stage < 6) $('next').textContent = current < pages.length - 1 ? (innerWidth < 580 ? (stage === 5 ? 'Volgende leerling' : 'Volgende deelstap') : 'Verder: ' + pages[current + 1].dataset.pageLabel) : labels[stage];
    if (focus) { $('task').focus({preventScroll: true}); say(''); }
  }
  function next() {
    if (current < pages.length - 1) { show(current + 1); return true; }
    return false;
  }
  function back() {
    if (current > 0) { show(current - 1); return true; }
    return false;
  }
  function reveal(selector) {
    const node = $('task').querySelector(selector);
    const i = pages.indexOf(node?.closest('.screen-page'));
    if (i >= 0) show(i, false);
    node?.focus({preventScroll: true});
  }
  function paginateCards() {
    const board = $('task').querySelector('.sort-board');
    if (!board || innerWidth >= 1100 && innerHeight >= 670) return;
    const grid = board.querySelector('.sort-grid');
    const rows = [...grid.children];
    const size = innerWidth < 580 ? 2 : 3;
    if (rows.length <= size) return;
    const bar = element('div', 'card-pages');
    let active = 0;
    const display = () => {
      rows.forEach((row, i) => row.hidden = Math.floor(i / size) !== active);
      bar.querySelector('span').textContent = `Kaarten ${active * size + 1}–${Math.min(rows.length, (active + 1) * size)} van ${rows.length}`;
      bar.querySelectorAll('button')[0].disabled = active === 0;
      bar.querySelectorAll('button')[1].disabled = (active + 1) * size >= rows.length;
    };
    bar.append(action('Vorige kaarten', () => { active--; display(); }), element('span', ''), action('Volgende kaarten', () => { active++; display(); }));
    board.append(bar); display();
  }
  function notice(text) {
    const head = $('task').querySelector('.task-heading'); if (!head) return;
    let panel = head.querySelector('.inline-notice');
    if (!panel) { panel = element('p', 'inline-notice'); head.append(panel); }
    panel.textContent = text; panel.hidden = !text;
    const lead = head.querySelector('.lead'); if (lead) lead.hidden = Boolean(text);
  }
  return {mount, next, back, reveal, notice};
})();
