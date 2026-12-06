/* Basisroute: één apparaat per groepje, bestaande beveiligde opslag en echte lokale training. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), store = window.WorkshopStorage, C = globalThis.DobbleCore;
  const demo = Boolean(globalThis.DOBBLE_BASIS_DEMO);
  const titles = ['Start', 'Oefenrondje', 'Kaarten', 'Het telverband', 'Eén AI-proef', 'Terugblik'];
  const times = [1, 2, 4, 3, 6, 2]; // Twee minuten reserve binnen het tijdvak van twintig minuten.
  const icons = [
    ['Ster','#b45d00','<path d="m16 2 4 9 10 1-7.5 6.5 2 10L16 23l-8.5 5.5 2-10L2 12l10-1z"/>'],
    ['Maan','#6659a3','<path d="M23 3A13 13 0 1 0 29 24 12 12 0 0 1 23 3z"/>'],
    ['Hart','#b63866','<path d="M16 28 4 16C-6 4 10-2 16 8c6-10 22-4 12 8z"/>'],
    ['Zon','#a56b00','<circle cx="16" cy="16" r="8"/><path d="M16 1v4m0 22v4M1 16h4m22 0h4M5 5l3 3m16 16 3 3M5 27l3-3M24 8l3-3" fill="none" stroke="currentColor" stroke-width="2"/>'],
    ['Blad','#27774e','<path d="M4 28C-4 5 19 1 29 3c1 17-9 30-25 25z"/><path d="m5 27 17-16" stroke="white" stroke-width="2"/>'],
    ['Ruit','#156f91','<path d="m16 1 13 15-13 15L3 16z"/>'],
    ['Bloem','#8051a0','<path d="M16 11C0-3-3 15 11 16-3 32 15 35 16 21c16 14 19-4 5-5C35 0 17-3 16 11z"/>']
  ];
  const cards = [[0,3,4], [0,5,6], [1,3,5], [1,4,6], [2,3,6], [2,4,5]];
  const pairs = [[[0,1,2],[3,0,4],0], [[1,3,5],[6,2,1],1], [[2,4,6],[5,4,0],4]];
  const h = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stamp = () => new Date().toISOString();
  let session, worker, training=false, trainingGeneration=0, lastTick=performance.now(), lastSave=0;
  const state = () => session.compact;
  const locked = () => Boolean(store.readOnly || session?.submittedAt || session?.lifecycle?.closed || store.roundClosed);
  function create(id,workshopId) {
    const now=stamp();
    return {id,workshopId,version:'1.0',names:demo?['Demo-leerling','Medespeler']:['',''],informatics:[null,null],python:null,mode:'blocks',startedAt:now,updatedAt:now,page:0,furthest:0,progress:0,stage:'Basisroute · Start',timing:{},math:{answers:{},passed:[false,false,false,false],hints:[0,0,0,0],attempts:[0,0,0,0]},agent:null,runs:[],games:[],reflection:{questions:['Hoe helpt het groeperen om het aantal kaarten te bepalen?','Wat leert de agent en wat laat jullie proef zien?'],answers:{},selected:[]},submittedAt:null,isTest:new URLSearchParams(location.search).get('test')==='1',compact:{version:1,edition:2,step:0,matchRound:0,groups:{},groupChecked:false,formulaChecked:false,formula:{groups:'',perGroup:'',total:'',extra:''},prediction:'',change:6,conclusion:'',exit:[],hints:[],attempts:[],timing:[0,0,0,0,0,0],started:false,discussed:{},trainingStatus:'idle'}};
  }
  function message(t='') { $('message').textContent=t; WorkshopLayout.notice(t); }
  function save() {
    if(!session || locked())return;
    session.updatedAt=stamp();
    session.page=state().step;
    session.furthest=Math.max(session.furthest,session.page);
    session.progress=Math.round(state().step/6*100);
    session.stage='Basisroute · '+titles[state().step];
    store.change(session);
  }
  function icon(id,interactive=false,match=false) {
    const [label,color,path]=icons[id];
    const inside=`<svg viewBox="0 0 32 32" aria-hidden="true" style="color:${color};fill:currentColor">${path}</svg><span>${label}</span>`;
    return interactive?`<button class="symbol${match?' matched':''}" data-symbol="${id}" type="button" aria-label="${label}">${inside}</button>`:`<span class="symbol">${inside}</span>`;
  }
  const card = (ids,buttons=false) => `<div class="dobble-card">${ids.map(id=>icon(id,buttons)).join('')}</div>`;
  const field = (key,label,value,rows=2) => `<label for="${key}">${label}</label><textarea id="${key}" data-field="${key}" maxlength="3000" rows="${rows}">${h(value)}</textarea>`;
  const hint = (id,title,body) => `<details class="hint" data-hint="${id}"><summary>${title}</summary><p>${body}</p></details>`;
  function roles() {
    const names=session.names.filter(n=>n.trim()), step=state().step;
    const ns=names.length?names:['Leerling 1','Leerling 2'];
    const offset=Math.max(0,step-1)%ns.length;
    const items=[['Bediener','Leest de stap voor en klikt.'],['Uitlegger','Legt het antwoord hardop uit.'],['Checker','Vraagt: waarom klopt dit?']];
    return items.slice(0,ns.length===2?2:3).map(([role,task],i)=>`<span class="role"><strong>${h(ns[(offset+i)%ns.length])} · ${role}</strong><small>${task}${ns.length===2&&i===1?' Controleert ook het antwoord.':''}</small></span>`).join('')+(ns.length===4?`<span class="role"><strong>${h(ns[(offset+3)%4])} · Tijdbewaker</strong><small>Zorgt dat iedereen iets uitlegt.</small></span>`:'');
  }
  function render(focus=true) {
    if(!session)return;
    const s=state(), step=s.step;
    $('steps').innerHTML=titles.map((title,i)=>`<span ${i===Math.min(step,5)?'aria-current="step"':''}>${i+1}. ${title}</span>`).join('');
    $('guide').innerHTML=`<section><h2>Samen op één laptop</h2>${roles()}<p>Na elke stap wisselen de rollen vanzelf. Geef de laptop dan door.</p></section><section><h2>${step===0?'Jullie doel':'Nu doen'}</h2><p>${['Ontdek de structuur van de kaarten en onderzoek hoe een agent leert.','Zoek op beide kaarten hetzelfde symbool. Klik rechts.','Kies voor elke kaart één symbool van de startkaart.','Gebruik de groepjes om een telverband te verklaren en toe te passen.','Verander één beloning. Voorspel, train en vergelijk.','Iedere leerling geeft een eigen uitleg over het kaartonderzoek en de AI-proef.','Jullie werk is ingeleverd.'][step]}</p><p class="note">${step<6?`${times[step]} minuten richttijd voor deze stap.`:''} De tijd is een hulpmiddel. Geen aftrek of automatische stop.</p></section>`;
    const heads=[['Begrijpen','Kijk. Speel. Ontdek.'],['Begrijpen · 2 minuten','Probeer eerst gewone Dobble'],['Plan maken · 4 minuten','Zes kaarten, drie groepjes'],['Verklaren · 3 minuten',s.edition===2?'Van kaartpatroon naar telverband':'Eerdere poging · de telling'],['Onderzoeken · 6 minuten','Leer je agent met beloningspunten'],['Terugkijken · 2 minuten','Laat ieder zelf uitleggen'],['Afgerond','Jullie workshop is ingeleverd']];
    const [tag,title]=heads[step];
    const body=[start,practice,sorting,formula,agent,exit,finish][step]();
    $('task').innerHTML=`<p class="eyebrow">${tag}</p><h1>${title}</h1>${body}`;
    const stopped=Boolean(session.lifecycle?.closed||store.roundClosed);
    if(stopped)$('task').insertAdjacentHTML('afterbegin','<p class="status">De docent heeft deze workshop afgesloten. Jullie kunnen het werk bekijken en downloaden.</p>');
    if(locked()||training)$('task').querySelectorAll('input,textarea,select,button').forEach(el=>{el.disabled=true;});
    // Links, hints en de opslagbediening blijven bereikbaar in de leesweergave.
    $('next').hidden=step===6||stopped;
    $('back').hidden=step===0||step===6;
    $('back').disabled=training;
    $('next').disabled=locked()||training;
    $('next').textContent=['Begin met een oefenrondje','Naar het kaartonderzoek','Onderzoek het telverband','Naar de AI-proef','Naar de terugblik','Lever jullie werk in'][step]||'Afgerond';
    $('resume-control').hidden=!store.readOnly;
    $('task').querySelectorAll('[data-hint]').forEach(el=>el.addEventListener('toggle',()=>{
      if(el.open&&!locked()&&!s.hints.some(x=>x.id===el.dataset.hint)) {s.hints.push({id:el.dataset.hint,at:stamp(),step});save();}
    }));
    WorkshopLayout.mount(step, session, message);
    if(focus){$('task').focus({preventScroll:true});window.scrollTo(0,0);}
    updateClock();
  }
  function legacyStart() {
    return `<p class="lead">Aan het eind kunnen jullie <strong>de +1 in de Dobble-formule uitleggen</strong> en <strong>met metingen vertellen wat een andere beloning doet</strong>.</p><div class="goal"><p>Pak één laptop per groepje van 2–4 leerlingen. Programmeren is niet nodig. De docent doet het eerste oefenrondje op het bord voor.</p></div><div class="names">${Array.from({length:4},(_,i)=>`<label for="name-${i}">Leerling ${i+1}${i>1?' (optioneel)':''}<input id="name-${i}" data-name="${i}" maxlength="48" autocomplete="off" value="${h(session.names[i])}"></label>`).join('')}</div><div class="timeline"><div><strong>2 min</strong>Normaal spelen</div><div><strong>4 min</strong>Kaarten groeperen</div><div><strong>3 min</strong>De +1 verklaren</div><div><strong>6 min</strong>Één AI-proef</div><div><strong>2 min</strong>Eigen uitleg</div></div><p class="note">20 minuten, inclusief starten en reserve. Vast? Open een hint.</p><details class="hint"><summary>Zo zien de eerste twee stappen eruit</summary><div class="examples"><figure><img src="uitleg-speel.png" alt="Voorbeeld van het oefenrondje: zoek op beide kaarten de ster." width="720" height="470"><figcaption>Zoek hetzelfde symbool.</figcaption></figure><figure><img src="uitleg-onderzoek.png" alt="Voorbeeld van het kaartonderzoek: kies per kaart het gedeelde symbool." width="720" height="470"><figcaption>Deel kaarten in bij de startkaart.</figcaption></figure></div></details>`;
  }
  function start() {
    if(state().edition!==2)return legacyStart();
    return `<p class="lead">Hoe kunnen verschillende Dobble-kaarten toch steeds <strong>één symbool delen</strong>? En hoe leert een <strong>AI-agent slimmer zoeken</strong>?</p><div class="goal"><p>Jullie onderzoeken de kaartstructuur, gebruiken een telverband en vergelijken wat één andere beloning doet. Werk samen op één laptop. Programmeren is niet nodig.</p></div><div class="names">${Array.from({length:4},(_,i)=>`<label for="name-${i}">Leerling ${i+1}${i>1?' (optioneel)':''}<input id="name-${i}" data-name="${i}" maxlength="48" autocomplete="off" value="${h(session.names[i])}"></label>`).join('')}</div><div class="timeline"><div><strong>2 min</strong>Eerst spelen</div><div><strong>4 min</strong>Kaarten onderzoeken</div><div><strong>3 min</strong>Telverband verklaren</div><div><strong>6 min</strong>Een agent onderzoeken</div><div><strong>2 min</strong>Samen terugkijken</div></div><p class="note">20 minuten als richttijd, inclusief starten en reserve. De docent doet het eerste oefenpaar voor.</p><details class="hint"><summary>Zo zien de eerste twee stappen eruit</summary><div class="examples"><figure><img src="uitleg-speel.png" alt="Oefenrondje met twee kaarten: klik op het gedeelde symbool." width="720" height="470"><figcaption>Speel eerst een gewoon rondje.</figcaption></figure><figure><img src="uitleg-onderzoek.png" alt="Kaartonderzoek: vergelijk de kaarten met de startkaart en deel ze in." width="720" height="470"><figcaption>Onderzoek daarna hoe de kaarten samenhangen.</figcaption></figure></div></details>`;
  }
  function practice() {
    const i=Math.min(state().matchRound,2), [a,b]=pairs[i];
    return `<p class="lead"><strong>Klik rechts op het symbool dat ook links staat.</strong></p><p>De grootte en plek maken niet uit. Oefen zonder tijdsdruk.</p><div class="card-pair"><div class="card-wrap"><h2>Linkerkaart</h2>${card(a)}</div><div class="card-wrap"><h2>Rechterkaart · klik hier</h2>${card(b,state().matchRound<3)}</div></div><p class="${state().matchRound===3?'feedback':'muted'}">${state().matchRound===3?'Drie overeenkomsten gevonden. Jullie kennen nu de spelregel.':'Oefenronde '+(i+1)+' van 3. Probeer gerust opnieuw.'}</p>${hint('match','Een kleine hint','Noem de drie symbolen links hardop. Welke naam hoor je rechts opnieuw?')}`;
  }
  function sorting() {
    return `<p class="lead"><strong>Kies bij elke kaart het symbool dat ook op de startkaart staat.</strong></p><div class="card-pair"><div class="card-wrap"><h2>Startkaart · apart houden</h2>${card([0,1,2])}</div></div>${cards.map((ids,i)=>`<div class="sort-row"><div><strong>Kaart ${i+1}</strong><div class="small-card dobble-card">${ids.map(id=>icon(id)).join('')}</div></div><label for="group-${i}">Hoort bij<select id="group-${i}" data-group="${i}"><option value="">Kies een symbool</option>${[0,1,2].map(n=>`<option value="${n}" ${sValue(i)===String(n)?'selected':''}>${icons[n][0]}</option>`).join('')}</select></label></div>`).join('')}<div class="actions"><button id="check-groups" type="button">Controleer de groepjes</button></div>${state().groupChecked?'<p class="feedback">Goed gegroepeerd: drie groepjes met elk twee kaarten. De startkaart ligt nog apart.</p>':''}${hint('group1','Hint 1 · waar kijk je?','Vergelijk elke kaart alleen met de startkaart. Kies ster, maan of hart.')}${hint('group2','Hint 2 · doe één kaart samen','Kaart 1 heeft ster, zon en blad. Alleen de ster staat ook op de startkaart. Kaart 1 hoort dus bij ster.')}<label class="check"><input type="checkbox" data-discuss="groups" ${state().discussed.groups?'checked':''}>Iedereen heeft één kaart hardop toegelicht.</label>`;
  }
  function sValue(i){return String(state().groups[i]??'');}
  function legacyFormula() {
    const f=state().formula;
    return `<p class="lead"><strong>Tel de groepjes en de losse startkaart.</strong></p><div class="goal"><p>Jullie vonden: ster → 2 kaarten, maan → 2 kaarten, hart → 2 kaarten. De startkaart ligt apart.</p></div><div class="formula-fields"><label for="groups">Hoeveel groepjes?<input id="groups" data-formula="groups" inputmode="numeric" value="${h(f.groups)}"></label><label for="perGroup">Kaarten per groepje?<input id="perGroup" data-formula="perGroup" inputmode="numeric" value="${h(f.perGroup)}"></label></div><p class="formula">3 × 2 + 1 = 7 kaarten</p>${field('extra','Waarom +1? Schrijf één korte zin over de startkaart.',f.extra)}<button id="check-formula" type="button">Controleer de telling</button>${state().formulaChecked?'<p class="feedback">De telling klopt. Jullie uitleg blijft bewaard voor de docent.</p>':''}${hint('formula','Hint · de losse kaart','De zes kaarten zitten in de groepjes. Waar is de startkaart gebleven? Tel die één keer mee.')}<details class="hint"><summary>Van mini-Dobble naar S symbolen</summary><p>Elke andere kaart deelt één symbool met de startkaart: dat geeft S groepjes. Onder de voorwaarden hieronder passen er hoogstens S − 1 kaarten in elk groepje. Samen met de startkaart krijg je <strong>N ≤ S(S − 1) + 1</strong>. Als alle groepjes vol zijn, geldt gelijkheid. Bij S = 3 zijn dat 7 kaarten; bij S = 8 hoogstens 57.</p><p>Voorwaarden: S verschillende symbolen per kaart; elk kaartenpaar deelt precies één symbool; geen symbool staat op alle kaarten. Deze grens zegt niet dat een volle set voor elke S bestaat.</p><p>Verder bewijzen? Kies een kaart buiten een groepje. Die moet iedere kaart in het groepje via een ander symbool raken. Zo vind je de grens per groepje. Bespreek dit na de basisroute met de docent.</p></details><label class="check"><input type="checkbox" data-discuss="formula" ${state().discussed.formula?'checked':''}>Een andere leerling dan de bediener heeft de +1 uitgelegd.</label>`;
  }
  function formula() {
    if(state().edition!==2)return legacyFormula();
    const f=state().formula;
    return `<p class="lead"><strong>Gebruik jullie indeling om het aantal kaarten te bepalen.</strong> Leg ook uit welke spelregel de groepjes begrenst.</p><div class="goal"><p>Kaarten in dezelfde groep delen al ster, maan of hart. Als twee van die kaarten nóg een symbool delen, wat gebeurt er dan met de spelregel?</p></div><div class="formula-fields"><label for="groups">Hoeveel groepen heeft jullie mini-spel?<input id="groups" data-formula="groups" inputmode="numeric" maxlength="3" value="${h(f.groups)}"></label><label for="perGroup">Hoeveel kaarten zitten in iedere groep?<input id="perGroup" data-formula="perGroup" inputmode="numeric" maxlength="3" value="${h(f.perGroup)}"></label></div>${field('extra','Waarom mogen twee kaarten in één groep niet nóg een symbool delen? Eén zin is genoeg.',f.extra)}<details class="hint" open><summary>Van mini-spel naar meer symbolen</summary><p>Bij S symbolen verdeel je de kaarten over S groepen. Onder de voorwaarden hieronder passen er hoogstens S − 1 kaarten in elke groep. Met de startkaart erbij geeft dat <strong>N ≤ S(S − 1) + 1</strong>.</p><p>Voorwaarden: S verschillende symbolen per kaart; elk kaartenpaar deelt precies één symbool; geen symbool staat op alle kaarten. Gelijkheid geldt bij een volle set.</p></details><label for="total">Pas het verband toe: hoeveel kaarten heeft een volle set bij S = 4?<input id="total" data-formula="total" inputmode="numeric" maxlength="3" value="${h(f.total)}"></label><button id="check-formula" type="button">Controleer het telverband</button>${state().formulaChecked?'<p class="feedback">De aantallen kloppen. De docent beoordeelt jullie redenering over de gedeelde symbolen.</p>':''}${hint('formula','Hint · kijk naar de spelregel','In dezelfde groep is één symbool al gedeeld. Een tweede gedeeld symbool geeft twee overeenkomsten, terwijl er precies één mag zijn. Voor S = 4 reken je 4 × 3 + 1.') }<label class="check"><input type="checkbox" data-discuss="formula" ${state().discussed.formula?'checked':''}>We hebben de kaartstructuur en de berekening samen uitgelegd.</label><details class="hint"><summary>Verdieping · waarom hoogstens S − 1 per groep?</summary><p>Kies een kaart buiten de groep. Die bevat het groepssymbool niet en deelt één symbool met de startkaart. Er blijven S − 1 andere symbolen over om alle kaarten in de groep te raken. Die symbolen mogen niet worden hergebruikt: anders delen twee groepskaarten naast hun groepssymbool nog een symbool. Daarom passen er hoogstens S − 1 kaarten in de groep. Dit bewijst een bovengrens; een volle set bestaat niet noodzakelijk voor iedere S.</p></details>`;
  }
  const pct=v=>(v*100).toLocaleString('nl-NL',{maximumFractionDigits:1})+'%';
  const num=v=>v.toLocaleString('nl-NL',{maximumFractionDigits:2});
  function results() {
    const rs=session.runs.slice(-2);
    if(rs.length!==2)return '';
    const [a,b]=rs, diff=b.evaluation.rate-a.evaluation.rate;
    return `<div class="table-scroll"><table class="result-table"><caption>Gemeten op dezelfde 350 testpotjes</caption><thead><tr><th>Agent</th><th>Snelheidsbonus</th><th>Potjes gewonnen</th><th>Zoekstappen per ronde</th></tr></thead><tbody>${rs.map((r,i)=>`<tr><th>${i?'B · aangepast':'A · basis'}</th><td>${r.params.rules.find(x=>x.id==='quick').points} punten</td><td>${pct(r.evaluation.rate)} (${r.evaluation.wins}/350)</td><td>${num(r.evaluation.avgSteps)}</td></tr>`).join('')}</tbody></table></div><p class="note">B wint ${num(Math.abs(diff)*100)} procentpunt ${diff<0?'minder':diff>0?'meer':'verschillend van A (gelijk resultaat)'}. Minder zoekstappen betekent gemiddeld sneller zoeken. Dit is één simulatie; een andere beloning hoeft geen verbetering te geven.</p>`;
  }
  function agent() {
    const s=state(), done=session.runs.length>=2;
    const setup=`<div class="goal"><p>Gewonnen = +3, verloren = −3, binnen twee zoekstappen gevonden = +2 extra. Die extra punten zijn de snelheidsbonus.</p></div><label for="change">De snelheidsbonus van agent B<select id="change" data-change ${done?'disabled':''}><option value="6" ${s.change===6?'selected':''}>6 punten · meer belonen</option><option value="0" ${s.change===0?'selected':''}>0 punten · geen snelheidsbonus</option></select></label>${field('prediction','Voorspel kort: zoekt B sneller, langzamer of even snel? Waarom?',s.prediction)}<p class="note">A houdt +2. A en B oefenen elk 1.500 potjes met 4 symbolen per kaart. Verder blijft alles gelijk.</p>`;
    return `<p class="lead">Een agent leert welke zoekmanieren punten opleveren. <strong>${done?'Vergelijk nu A en B.':'Verander alleen de snelheidsbonus.'}</strong></p>${done?`<details class="hint"><summary>Jullie voorspelling en instellingen terugkijken</summary>${setup}</details>`:setup}<div class="actions"><button id="train" class="primary" type="button" ${done?'disabled':''}>${training?'Bezig met trainen…':done?'A en B zijn getraind':'Train A en B'}</button>${done?'<button id="reset-trial" type="button">Andere bonus proberen</button>':''}</div><p id="training-progress" class="status" role="status">${training?'De agent oefent. Je hoeft nu niets te klikken.':s.trainingStatus==='interrupted'?'Training onderbroken. Jullie voorspelling is bewaard. Klik op Train A en B om opnieuw te proberen.':done?'Training klaar. Lees de twee rijen en bespreek het verschil.':'Eerst voorspellen, dan trainen.'}</p>${results()}${done?field('conclusion','Eén korte conclusie: wat meet je en klopt de voorspelling?',s.conclusion):''}${hint('agent','Hint · wat leert de agent?','De zoekmanieren liggen al vast, bijvoorbeeld groot eerst of links naar rechts. De agent leert welke zoekmanier hij vaker kiest. Hij bedenkt geen nieuwe code.')}${done?hint('compare','Hint · de twee rijen vergelijken','Vergelijk de zoekstappen. A: 3,2 en B: 3,0 betekent dat B gemiddeld 0,2 stappen korter zocht. Gebruik jullie eigen getallen.'):''}<label class="check"><input type="checkbox" data-discuss="agent" ${s.discussed.agent?'checked':''}>De checker wijst de meting aan. De uitlegger verklaart de conclusie.</label><details class="hint"><summary>Extra uitdaging voor informatica</summary><p>Waarom moeten beide agents dezelfde testpotjes krijgen? Welke tweede trainingsseed zou je proberen om te onderzoeken hoe stabiel het verschil is?</p><pre>als ronde_gewonnen: punten += 3
als ronde_verloren: punten -= 3
als zoekstappen &lt;= 2: punten += snelheidsbonus</pre><p>Dit is pseudocode bij de beloningsregels. Een nieuwe zoekstrategie schrijven valt buiten deze korte proef.</p></details>`;
  }
  function legacyExit() {
    return `<p class="lead"><strong>Geef de laptop door. Iedereen vult een eigen korte uitleg in.</strong> De docent bespreekt jullie antwoorden.</p>${session.names.map((name,i)=>{const e=state().exit[i]||{};return `<section class="exit-card"><h2>${h(name)}</h2><label for="exit-math-${i}">Waarom +1? Eén korte eigen zin is genoeg.</label><textarea id="exit-math-${i}" data-exit="${i}" data-key="math" maxlength="1400">${h(e.math)}</textarea><label for="exit-ai-${i}">Wat leert de agent? Wat ligt vast? Antwoord kort.</label><textarea id="exit-ai-${i}" data-exit="${i}" data-key="ai" maxlength="1400">${h(e.ai)}</textarea><label for="exit-feedback-${i}">Waar liep je nog vast? (optioneel)</label><textarea id="exit-feedback-${i}" data-exit="${i}" data-key="feedback" maxlength="1400">${h(e.feedback)}</textarea></section>`;}).join('')}<p class="note">Korte eigen zinnen zijn genoeg. Invullen is geen automatische goedkeuring: de docent controleert de uitleg.</p>`;
  }
  function exit() {
    if(state().edition!==2)return legacyExit();
    return `<p class="lead"><strong>Geef de laptop door. Iedereen legt iets uit over beide onderzoeken.</strong></p>${session.names.map((name,i)=>{const e=state().exit[i]||{};return `<section class="exit-card"><h2>${h(name)}</h2><label for="exit-math-${i}">Hoe helpt indelen in groepen om het aantal kaarten te bepalen?</label><textarea id="exit-math-${i}" data-exit="${i}" data-key="math" maxlength="1400">${h(e.math)}</textarea><label for="exit-ai-${i}">Wat leert de agent, en welke meting uit jullie proef vertelt iets over de beloning?</label><textarea id="exit-ai-${i}" data-exit="${i}" data-key="ai" maxlength="1400">${h(e.ai)}</textarea><label for="exit-feedback-${i}">Wat was nog onduidelijk? (optioneel)</label><textarea id="exit-feedback-${i}" data-exit="${i}" data-key="feedback" maxlength="1400">${h(e.feedback)}</textarea></section>`;}).join('')}<p class="note">Eén korte zin per vraag is voldoende. De docent bespreekt jullie uitleg.</p>`;
  }
  function finish() {
    return `<p class="completion">De oefenrondjes, kaartindeling, telling, twee trainingen en ieders uitleg zijn bewaard.</p><p>De opslagstatus onderaan laat zien of de docent de inzending al online heeft ontvangen. Download bij lokale opslag jullie werk en lever dat bestand bij de docent in.</p>${results()}<p><a href="../">Terug naar de workshop</a></p><details class="hint"><summary>Verdieping na de basisroute</summary><p>Onderzoek de algemene bovengrens of train bij meer symbolen per kaart. Spreek hiervoor extra lestijd af met de docent.</p><a href="../index.html?uitgebreid=1">Open de uitgebreide route</a></details>`;
  }
  function move(delta) {
    if(training)return;
    message();
    const s=state();
    if(delta>0&&locked())return;
    if(delta>0) {
      if(s.step===0){
        const names=[...$('task').querySelectorAll('[data-name]')].map(e=>e.value.trim()).filter(Boolean);
        if(names.length<2)return message('Vul de namen van minimaal twee leerlingen in. Gebruik samen één laptop.');
        if(new Set(names.map(x=>x.toLowerCase())).size!==names.length)return message('Gebruik voor iedere leerling een herkenbare, verschillende naam.');
        session.names=names;session.informatics=names.map(()=>null);s.started=true;lastTick=performance.now();
      }
      if(s.step===1&&s.matchRound<3)return message('Klik in alle drie de oefenrondjes op het gedeelde symbool op de rechterkaart.');
      if(s.step===2&&(!s.groupChecked||!s.discussed.groups))return message('Controleer de groepjes en laat iedereen één kaart uitleggen. Vink daarna de bespreking aan.');
      if(s.step===3&&(!s.formulaChecked||!s.discussed.formula))return message('Controleer het telverband en bespreek welke spelregel de kaartgroepen begrenst.');
      if(s.step===4&&(session.runs.length<2||s.conclusion.trim().length<12||!s.discussed.agent))return message('Train A en B, beschrijf een meting en bespreek samen de conclusie.');
      if(s.step===5){
        const missing=session.names.findIndex((_,i)=>!s.exit[i]?.math?.trim()||!s.exit[i]?.ai?.trim());
        if(missing>=0){WorkshopLayout.reveal(`#exit-${!s.exit[missing]?.math?.trim()?'math':'ai'}-${missing}`);return message('Laat iedere leerling de twee eigen uitlegvragen beantwoorden.');}
        session.reflection.answers={'0':s.exit.map((e,i)=>session.names[i]+': '+e.math).join('\n'),'1':s.exit.map((e,i)=>session.names[i]+': '+e.ai).join('\n')};
        tick();s.step=6;session.page=17;session.furthest=17;session.progress=100;session.stage='Basisroute · Ingeleverd';session.submittedAt=stamp();session.updatedAt=stamp();store.change(session,true);render();return;
      }
    }
    tick();s.step=Math.max(0,Math.min(5,s.step+delta));save();render();
  }
  function params(change) {
    return {k:4,cards:13,overlap:1,games:1500,epsilon:.2,alpha:.12,seed:42,evaluationSeed:981733,evaluationN:350,rules:[{id:'win',label:'Ronde gewonnen',points:3,enabled:true},{id:'lose',label:'Ronde verloren',points:-3,enabled:true},{id:'quick',label:'Match binnen 2 zoekstappen',points:change,enabled:true}]};
  }
  function trainOne(p,label,generation) {
    return new Promise((resolve,reject)=>{
      worker=new Worker('../agent/trainer.js');
      worker.onerror=()=>{worker?.terminate();reject(Error('De training kon niet starten. Probeer opnieuw.'));};
      worker.onmessage=e=>{
        if(generation!==trainingGeneration)return;
        const d=e.data;
        if(d.type==='progress')$('training-progress').textContent=`Agent ${label} oefent: ${d.done} van ${d.total} trainingspotjes.`;
        if(d.type==='done'){
          worker.terminate();worker=null;
          resolve({id:crypto.randomUUID(),createdAt:stamp(),modelVersion:C.MODEL_VERSION,evaluationSeed:981733,params:p,q:d.q,series:d.series,evaluation:d.evaluation,baseline:d.baseline,source:{mode:'blocks',blocks:p.rules},prediction:state().prediction,studentName:session.names.join(', ')});
        }
      };
      worker.postMessage({params:p});
    });
  }
  async function train() {
    if(training||locked()||session.runs.length>=2)return;
    if(state().prediction.trim().length<8)return message('Voorspel eerst wat de bonus volgens jullie doet. Een korte zin is genoeg.');
    message();training=true;const generation=++trainingGeneration;state().trainingStatus='running';save();render(false);
    try{
      const a=await trainOne(params(2),'A',generation), b=await trainOne(params(state().change),'B',generation);
      if(generation!==trainingGeneration||locked())return;
      session.runs=[a,b];state().trainingStatus='complete';
    }catch(e){if(generation===trainingGeneration){state().trainingStatus='interrupted';message(e.message);}}
    finally{if(generation===trainingGeneration){training=false;save();render(false);}}
  }
  $('task').addEventListener('input',e=>{
    if(locked()||training)return;
    const t=e.target,s=state();
    if(t.dataset.name!==undefined){const i=+t.dataset.name;while(session.names.length<=i)session.names.push('');session.names[i]=t.value;session.informatics=Array.from({length:session.names.length},()=>null);}
    if(t.dataset.group!==undefined){s.groups[t.dataset.group]=t.value;s.groupChecked=false;s.formulaChecked=false;s.discussed.groups=false;s.discussed.formula=false;}
    if(t.dataset.formula){s.formula[t.dataset.formula]=t.value;s.formulaChecked=false;}
    if(t.dataset.field){if(t.dataset.field==='extra'){s.formula.extra=t.value;s.formulaChecked=false;}else s[t.dataset.field]=t.value;}
    if(t.hasAttribute('data-change'))s.change=Number(t.value);
    if(t.dataset.discuss)s.discussed[t.dataset.discuss]=t.checked;
    if(t.dataset.exit!==undefined){const i=+t.dataset.exit;s.exit[i]||={math:'',ai:'',feedback:''};s.exit[i][t.dataset.key]=t.value;}
    save();
  });
  $('task').addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t||locked()||training)return;
    const s=state();message();
    if(t.dataset.symbol!==undefined){
      if(+t.dataset.symbol===pairs[Math.min(2,s.matchRound)][2]){s.matchRound++;save();render(false);message(s.matchRound<3?'Goed gevonden. Probeer het volgende paar.':'Goed: steeds precies één gedeeld symbool. Ga verder naar het kaartonderzoek.');}
      else message('Dat symbool staat niet op beide kaarten. Vergelijk de namen links en rechts en probeer opnieuw.');
    }
    if(t.id==='check-groups'){
      const wrong=cards.map((c,i)=>sValue(i)!==String(c[0])?i+1:null).filter(Boolean);
      s.attempts.push({step:2,at:stamp(),correct:!wrong.length});
      if(wrong.length)message(`Kijk nog eens naar kaart ${wrong.join(', ')}. Welk symbool staat ook op de startkaart?`);
      else {s.groupChecked=true;render(false);$('task').querySelector('[data-discuss="groups"]').focus();}save();
    }
    if(t.id==='check-formula'){
      const ok=s.formula.groups.trim()==='3'&&s.formula.perGroup.trim()==='2'&&s.formula.extra.trim().length>=12&&(s.edition!==2||s.formula.total.trim()==='13');
      s.attempts.push({step:3,at:stamp(),correct:ok});
      if(ok){s.formulaChecked=true;session.math.answers=s.edition===2?{groups:'3',perGroup:'2',miniTotal:'7',formula:'S * (S - 1) + 1',example:'13',whyGroup:s.formula.extra}:{groups:'3',perGroup:'2',miniTotal:'7',formula:'3 * 2 + 1',proofTotal:s.formula.extra};session.math.passed=[true,false,false,false];render(false);$('task').querySelector('[data-discuss="formula"]').focus();message('De getallen kloppen. De docent controleert jullie redenering.');}
      else {WorkshopLayout.reveal(s.formula.groups.trim()!=='3'?'#groups':s.formula.perGroup.trim()!=='2'?'#perGroup':s.formula.extra.trim().length<12?'#extra':'#total');message(s.edition===2?'Controleer de drie groepjes met elk twee kaarten, leg de spelregel uit en bereken bij S = 4: 4 × 3 + 1.':'Tel de drie groepjes en de twee kaarten per groepje. Schrijf ook één eigen zin over de losse startkaart.');}save();
    }
    if(t.id==='train')train();
    if(t.id==='reset-trial'){session.runs=[];s.conclusion='';s.trainingStatus='idle';s.discussed.agent=false;save();render(false);}
  });
  function updateClock(){
    if(!session)return;
    const elapsed=state().timing.reduce((a,b)=>a+b,0), sec=Math.floor(elapsed/1000);
    $('clock').textContent=state().started?`Actieve tijd ${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')} · richttijd 20 min`:'Basisroute · 20 minuten';
  }
  function tick(){
    const now=performance.now(),delta=Math.max(0,Math.min(now-lastTick,2000));lastTick=now;
    if(session&&state().started&&!locked()&&!document.hidden&&!$('instructions').open&&state().step<6){state().timing[state().step]+=delta;if(now-lastSave>10000){save();lastSave=now;}}
    updateClock();
  }
  setInterval(tick,1000);
  document.addEventListener('visibilitychange',()=>{lastTick=performance.now();});
  let resizeTimer;
  addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(session)render(false);},150);});
  $('next').onclick=()=>{if(!WorkshopLayout.next())move(1);};$('back').onclick=()=>{if(!WorkshopLayout.back())move(-1);};
  $('help').onclick=()=>{$('instructions').showModal();};$('close-help').onclick=()=>{$('instructions').close();lastTick=performance.now();};
  $('download').onclick=()=>{if(session){save();store.download(session);}};
  $('retry').onclick=()=>store.retry();$('resume-control').onclick=()=>store.takeOver();
  function receive(next){
    const reset=session&&session.id!==next.id;
    session=next;
    upgradeEmptyStart();
    if((reset||locked())&&worker){trainingGeneration++;worker.terminate();worker=null;training=false;}
    render(false);
  }
  function upgradeEmptyStart(){
    if(session.compact.edition===undefined&&!session.submittedAt&&session.furthest===0&&!store.readOnly){
      session.compact.edition=2;session.compact.formula.total='';
      session.reflection.questions=['Hoe helpt het groeperen om het aantal kaarten te bepalen?','Wat leert de agent en wat laat jullie proef zien?'];
      save();
    }
  }
  store.start(create,(_kind,label,detail)=>{$('storage-status').textContent=label;$('storage-status').title=detail;},receive).then(s=>{
    session=s;
    upgradeEmptyStart();
    if(state().trainingStatus==='running'&&!session.submittedAt){state().trainingStatus='interrupted';save();}
    render();
  }).catch(e=>{message('Open de workshop via HTTPS of localhost. '+e.message);$('storage-status').textContent='Voortgang kon niet worden geopend';});
})();


