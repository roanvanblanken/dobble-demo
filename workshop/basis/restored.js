/* Antwoorden en beoordeling blijven bij de oorspronkelijke lesmotor. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const groups = [
    {label:'Kennismaken',from:0,to:2}, {label:'Spelen en ordenen',from:3,to:5},
    {label:'Onderzoek de grens',from:6,to:8}, {label:'Van voorbeeld naar bewijs',from:9,to:11},
    {label:'Leren door beloning',from:12,to:12}, {label:'Bouw en test je agent',from:13,to:15},
    {label:'Terugkijken',from:16,to:17},
  ];
  const hints = [
    'Vul jullie namen in. Kies daarna jullie ervaring. Dat bepaalt met welke editor je begint; wisselen kan altijd.',
    'Klik een kaart aan en kies daarna het groepssymbool. Slepen kan ook. Leg uit waarom een kaart bij precies één groep hoort. Klik dan rechtsonder op Controleer antwoord.',
    'Kies een buitenstaander. Onderzoek wat er misgaat als je een derde kaart in dezelfde groep probeert te stoppen. De animatie laat één denkstap tegelijk zien.',
    'Gebruik wat je over één groep hebt bewezen voor het hele spel. Werk eerst met drie symbolen, daarna met S symbolen. Een bovengrens bewijzen is nog geen constructie van een spel.',
    'De agent kiest uit zes vaste zoektactieken. Hij leert welke tactiek vaak beloning oplevert. Jullie programmeren de beloning, niet rechtstreeks zijn keuze.',
    'Begin bij ontwerpen. Noteer een voorspelling bij trainen. Train A, verander één regel en train B. Vergelijk beide trainingen bij Terugkijken, inclusief de zoekstappen en de vaste baseline.',
    'Gebruik jullie eigen metingen en redeneringen. Ook een onverwachte uitkomst is een resultaat. Leg uit wat de agent heeft geleerd en wat al vaststond.',
  ];
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let current = 0, practice = {round:0,correct:false,wrong:false,pair:null};
  const partMemory = {};
  function parts(parent, labels, bundles, key) {
    const nav=document.createElement('nav');nav.className='study-parts';nav.setAttribute('aria-label','Deelopdrachten');
    const panes=bundles.map((nodes,i)=>{
      const pane=document.createElement('section');pane.dataset.studyPane=i;pane.dataset.studyKey=key;
      nodes.filter(Boolean).forEach(n=>pane.append(n));parent.append(pane);return pane;
    });
    parent.prepend(nav);
    nav.innerHTML=labels.map((n,i)=>`<button data-study-part="${i}">${n}</button>`).join('');
    function choose(i){partMemory[key]=i;parent.dataset.activePart=i;panes.forEach((p,j)=>p.hidden=i!==j);nav.querySelectorAll('button').forEach((b,j)=>{if(j===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});updateAction();}
    nav.onclick=e=>{const b=e.target.closest('[data-study-part]');if(b)choose(+b.dataset.studyPart);};
    parent.showStudyPart=choose;choose(partMemory[key]||0);
    return panes;
  }
  function reveal(selector) {
    const el=document.querySelector(selector);const pane=el?.closest('[data-study-pane]');
    if(pane)pane.parentElement.showStudyPart?.(+pane.dataset.studyPane);
    const proofStep={groups:0,perGroup:1,formula:2,example:2}[el?.dataset.answer];
    if(proofStep!==undefined)$('slide').querySelector('.proof-parts')?.showStudyPart?.(proofStep);
  }
  function fitMath(index) {
    const host=$('slide').querySelector('[data-math-slide]');if(!host)return;
    if(index===5) {
      const visual=host.querySelector('.visual'),bar=host.querySelector('.trialbar'),reason=host.querySelector('.trial-explanation');
      const guided=host.querySelector('.guided-proof'),hint=guided?.nextElementSibling,details=[...host.children].find(n=>n.tagName==='DETAILS'&&!n.classList.contains('math-rule-reference'));
      const workspace=document.createElement('div');workspace.className='trial-workspace';
      host.querySelector('p').after(workspace);
      const empty=document.createElement('p');empty.textContent='Kies eerst een mogelijkheid bij Onderzoek kaart A. Vergelijk daarna de kaarten.';
      parts(workspace,['Onderzoek kaart A','Controleer de overlap','Je redenering afmaken'],[[bar],[reason||empty],[guided,hint,details]],'trial');
      workspace.append(visual);
    }
    if(index===8) {
      const body=host.querySelector('.proof-parts');const nodes=[...body.children];
      const feedback=body.querySelector('[data-math-feedback]');if(feedback)host.append(feedback);
      parts(body,['Groepen','Grens per groep','Totaal bewijzen'],[nodes.slice(0,2),nodes.slice(2,4),nodes.slice(4).filter(n=>n!==feedback)],'proof');
      if(feedback)body.append(feedback);
    }
  }
  function updateAction() {
    if(current===8) $('next').textContent=globalThis.DobbleLesson?.session?.math.passed[1] && (partMemory.trial||0)===2
      ? 'Verder naar het totaal'
      : ['Controleer je keuze','Naar de redenering','Controleer je redenering'][partMemory.trial||0];
    if(current===5) $('next').textContent=globalThis.DobbleLesson?.session?.math.passed[0]?'Verder naar het onderzoek':'Controleer de groepjes en uitleg';
  }
  function modal(id,title,content) {
    let d=$(id);
    if (!d) {d=document.createElement('dialog');d.id=id;d.setAttribute('aria-labelledby',id+'-title');document.body.append(d);}
    d.innerHTML=`<button class="dialog-x" aria-label="Sluiten">×</button><h2 id="${id}-title">${title}</h2>${content}<form method="dialog"><button class="primary">Verder onderzoeken</button></form>`;
    d.querySelector('.dialog-x').onclick=()=>d.close();d.showModal();
  }
  function people() {
    const names=(globalThis.DobbleLesson?.session?.names||[]).filter(Boolean);
    const offset=Math.max(0,current-3)%Math.max(1,names.length);
    const ordered=names.map((_,i)=>names[(i+offset)%names.length]);
    modal('people-dialog','Samen onderzoeken', `<p>Wissel bij een nieuw onderdeel van rol. Iedereen redeneert mee.</p><div class="role-list">${ordered.map((n,i)=>`<p><strong>${esc(n)}</strong><span>${['Bedient de laptop en leest de opdracht voor.','Legt de redenering uit en controleert het antwoord.','Zoekt een tegenvoorbeeld en controleert de spelregels.','Vat samen wat jullie hebben ontdekt.'][i]}</span></p>`).join('') || '<p>Vul eerst jullie namen in.</p>'}</div><p>Bespreek eerst jullie plan. Laat daarna iemand anders het antwoord uitleggen voordat je controleert.</p>`);
  }
  function help() {
    const g=groups.findIndex(g=>current>=g.from&&current<=g.to);
    modal('help-dialog','Wat doen we hier?',`<p>${hints[g]}</p><h3>Jullie onderzoek</h3><p>Je onderbouwt een bovengrens voor het aantal Dobble-kaarten. Daarna ontwerp je een beloningsfunctie en onderzoek je met metingen wat de agent leert.</p><h3>Kies de diepte</h3><p>Hulp nodig? Gebruik de hints bij de opdracht. Verdieping zit in de algemene bewijsopdracht, de Python-stijl editor en het vergelijken van spelvarianten.</p><h3>Met de beschikbare tijd</h3><p>De oorspronkelijke route heeft circa 25 minuten werktijd, plus kennismaken en bespreken. In een workshop van 20 minuten kan de docent de bewijsanimatie voordoen en tijd vrijhouden voor één agentvergelijking. Bewaar onaf werk om later verder te gaan.</p>`);
  }
  function initShell() {
    const bar=document.querySelector('.topbar');if ($('lesson-map')) return;
    $('progress').hidden=true;
    const tools=document.createElement('div');tools.className='lesson-tools';
    tools.innerHTML='<button id="group-open" aria-haspopup="dialog">Samenwerken</button><button id="help-open" aria-haspopup="dialog">Hoe werkt dit?</button>';
    bar.insertBefore(tools,$('exit-workshop'));$('group-open').onclick=people;$('help-open').onclick=help;
    const nav=document.createElement('nav');nav.id='lesson-map';nav.setAttribute('aria-label','Onderdelen van jullie onderzoek');bar.after(nav);
    nav.innerHTML=groups.map((g,i)=>`<button data-section="${i}">${g.label}</button>`).join('');
    nav.onclick=e=>{const b=e.target.closest('[data-section]');if(b)globalThis.DobbleLesson.go(groups[+b.dataset.section].from);};
    $('identity-open').hidden=true;
    $('next').addEventListener('click',e=>{
      if(current===8&&(partMemory.trial||0)<2){e.stopImmediatePropagation();$('slide').querySelector('.trial-workspace').showStudyPart((partMemory.trial||0)+1);}
    },true);
  }
  function shuffle(a) { return a.map(v=>({v,r:Math.random()})).sort((a,b)=>a.r-b.r).map(x=>x.v); }
  function makePair() {
    const deck=[[0,1,2],[0,3,4],[0,5,6],[1,3,5],[1,4,6],[2,3,6],[2,4,5]];
    const [a,b]=shuffle(deck).slice(0,2);return {a:shuffle(a),b:shuffle(b),match:a.find(x=>b.includes(x))};
  }
  const symbols=[['ster','★','#d99312'],['hart','♥','#d54e75'],['maan','☾','#7960b3'],['klaver','♣','#2b896e'],['zon','☀','#da8c24'],['ruit','◆','#2b86a3'],['bloem','✿','#b455a9']];
  function practiceCard(ids,active=false) {
    return `<div class="practice-card">${ids.map((id,i)=>{
      const [n,g,c]=symbols[id],rot=(id*17+practice.round*11)%49-24;
      return `<button ${active?'':'disabled'} data-symbol="${id}" aria-label="${n}" style="--symbol-color:${c};--turn:${rot}deg;--size:${i===1?'1.16':'1'}">${g}<span>${n}</span></button>`;
    }).join('')}</div>`;
  }
  function playIntro() {
    practice.pair ||= makePair();
    const host=$('slide').querySelector('[data-math-slide]');if(!host)return;
    host.innerHTML=`<div class="practice-intro"><header><h2>Eerst zelf Dobble spelen</h2><p>Op twee kaarten staat precies één symbool dat hetzelfde is. Vind het en klik erop op de rechterkaart.</p></header><div class="practice-desk"><section><h3>Vergelijk met deze kaart</h3>${practiceCard(practice.pair.a)}</section><section><h3>Klik het gedeelde symbool</h3>${practiceCard(practice.pair.b,true)}</section><div class="practice-note" role="status"><strong>${practice.round+1} van 3</strong><p>${practice.correct?'Gevonden! Kijk hoe dezelfde symbolen op een andere plek staan.':practice.wrong?'Deze staat niet op beide kaarten. Vergelijk de symbolen één voor één.':'De grootte en de richting mogen verschillen. Het blijft hetzelfde symbool.'}</p>${practice.correct?'<button id="practice-next" class="primary">'+(practice.round===2?'Bekijk onze onderzoeksvraag':'Nieuw kaartpaar')+'</button>':''}</div></div><p class="practice-outcome">Daarna onderzoeken jullie hoeveel kaarten aan deze spelregel kunnen voldoen, en hoe een computer het gedeelde symbool leert zoeken.</p></div>`;
    host.querySelectorAll('[data-symbol]:enabled').forEach(b=>b.onclick=()=>{
      if(practice.correct)return;practice.correct=+b.dataset.symbol===practice.pair.match;practice.wrong=!practice.correct;playIntro();
    });
    host.querySelector('#practice-next')?.addEventListener('click',()=>{
      if(practice.round===2) {
        const s=globalThis.DobbleLesson.session;s.research ||= {version:2,drafts:{},trainingAttempts:[]};s.research.drafts.practiceSeen=true;
        globalThis.DobbleLesson.save();globalThis.DobbleLesson.go(3);
      } else {practice={round:practice.round+1,correct:false,wrong:false,pair:makePair()};playIntro();}
    });
    $('next').disabled=true;$('next').textContent='Speel eerst de drie kaartparen';
  }
  function aiIntro() {
    $('slide').innerHTML=`<div class="rl-intro"><header><h2>Hoe leert een agent zoeken?</h2><p>Reinforcement learning betekent leren door proberen en beloning. Hier leert een agent kiezen tussen zes vooraf gemaakte zoektactieken.</p></header><div class="rl-content"><section><div class="learning-loop"><div><img src="./robot.svg" alt=""><strong>Agent kiest een tactiek</strong></div><span aria-hidden="true">→</span><div><img src="./cards.svg" alt=""><strong>Zoekt op twee kaarten</strong></div><span aria-hidden="true">→</span><div><strong>Beloning ontvangen</strong><p>Jullie regels bepalen de punten.</p></div></div><h3>Wat wordt er geleerd?</h3><p>Na een potje wordt de geschatte opbrengst van de gekozen tactiek bijgewerkt. Bij volgende potjes kiest de agent vaker voor tactieken die veel opleveren. Af en toe probeert hij iets anders.</p><p>De symbolen herkennen en de zes zoektactieken liggen al vast. Dit is een eenvoudig banditmodel van leren door beloning.</p></section><section class="reward-example"><h3>Jij schrijft de beloning</h3><pre><code>if win:\n    punten += 3\nif lose:\n    punten -= 3</code></pre><p>Een gewonnen potje geeft in dit voorbeeld 3 beloningspunten. Een verloren potje kost 3 punten. Dit zijn trainingssignalen; ze veranderen de spelregels niet.</p><h3>Jullie experiment</h3><p>Train eerst met je regels. Verander daarna één regel en train opnieuw. Vergelijk winkans én zoekstappen bij dezelfde spelinstellingen.</p><p class="small">Kies blokken of Python-stijl. Gebruik de rondleiding in de editor als je hulp wilt.</p></section></div></div>`;
  }
  function update() {
    initShell();current=globalThis.DobbleLesson.session.page;const s=globalThis.DobbleLesson.session;
    $('lesson').dataset.page=current;
    $('lesson-map').querySelectorAll('button').forEach((b,i)=>{
      const g=groups[i];if(current>=g.from&&current<=g.to)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
    });
    if(current===3&&!s.research?.drafts?.practiceSeen)playIntro();
    if(current===12){aiIntro();$('slide').querySelector('.reward-example>.small').remove();$('next').textContent='Ontwerp je beloningsfunctie';}
    if(current===16) {
      const r=$('slide').querySelector('.reflection');
      const compare=r.querySelector('.experiment-compare'),fields=[...r.children].filter(n=>n.classList.contains('field')),extra=r.querySelector('details');
      const workspace=document.createElement('div');workspace.className='reflection-workspace';r.append(workspace);
      parts(workspace,['Metingen vergelijken','Beloningskeuze','Winkans en zoekstappen','Wat is geleerd?'],[[compare],[fields[0]],[fields[1]],[fields[2],extra]],'reflection');
    }
    if(current===5)$('next').textContent=s.math.passed[0]?'Verder naar het onderzoek':'Controleer de groepjes en uitleg';
    if(current>=13&&current<=15) {
      let tabs=$('agent-tabs');if(!tabs){tabs=document.createElement('nav');tabs.id='agent-tabs';tabs.setAttribute('aria-label','Agentwerkruimte');$('work-area').prepend(tabs);}
      tabs.innerHTML=[['Ontwerpen',13],['Trainen',14],['Spelen',15]].map(([n,p])=>`<button data-agent-page="${p}" ${current===p?'aria-current="page"':''}>${n}</button>`).join('');
      tabs.onclick=e=>{const b=e.target.closest('[data-agent-page]');if(b)globalThis.DobbleLesson.go(+b.dataset.agentPage);};
    } else $('agent-tabs')?.remove();
    updateAction();
  }
  document.addEventListener('dobble-render',update);
  document.addEventListener('dobble-math-paint',e=>{fitMath(e.detail.index);queueMicrotask(updateAction);});
  document.addEventListener('dobble-math-feedback',()=>reveal('#slide [aria-invalid="true"]'));
  document.addEventListener('dobble-reveal',e=>reveal(e.detail.selector));
})();
