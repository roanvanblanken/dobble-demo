(()=>{
 const $=id=>document.getElementById(id);
 // De vrije demo toont dezelfde stappen. De onderste balk blijft onafhankelijk van de lesroute.
 let seed=361;const original=Math.random;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 try{maths.reset();setStep1Scenario();resetS1b();resetStep2();resetStep3()}finally{Math.random=original}
 students=['Alex','Bo','Charlie'];canProgramPython=false;
 const aiPages=[
  ['intro','Zelf · Informatica'],['example','Voorbeeld met punten'],['discover','Controleren of gokken?'],
  ['distinguish','Wat leert de agent?'],['editor','Punten kiezen'],['results','Twee agents vergelijken'],
  ['predict','Voorspelling'],['theory','Drie en acht symbolen'],['team','Samen · Informatica'],
  ['conclusion','Samen bespreken'],['arena','Duel']
 ];
 const aiIds={intro:'intro',example:'example',discover:0,distinguish:1,editor:2,results:3,predict:4,theory:5,team:'team',conclusion:6,arena:7};
 const aiKey=name=>'ai:'+aiIds[name];
 const routes=[
  ['welcome','Start'],['next','Namen'],['informatics','Informatica-achtergrond'],['python','Python-ervaring'],['dobble-question','Ken je Dobble?'],
  ['workshop','Spelvoorwaarden'],['planning','Planning'],['personal','Zelf · Wiskunde'],['research','Tien kaarten'],
  ['step1b','Kaarten groeperen'],['step1a','Aantal groepen'],...[1,2,3,4,5,6,7].map(n=>['step2-'+n,'Onderzoeken '+n]),
  ['count-three','Totaal bij S = 3'],['teamwork','Samen · Wiskunde'],...[1,2,3].map(n=>['step3-'+n,'Algemeen bewijs '+n]),
  ...aiPages.map(([id,text])=>[aiKey(id),text])
 ];
 const bar=document.createElement('nav');bar.id='demo-nav';bar.setAttribute('aria-label','Demonavigatie');
 bar.innerHTML='<strong>DEMO</strong><label for="demo-screen">Ga naar</label><select id="demo-screen">'+routes.map(([id,title])=>`<option value="${id}">${title}</option>`).join('')+'</select><label><input id="demo-python" type="checkbox"> Python</label><a href="docent/index.html">Docentdemo →</a>';document.body.append(bar);
 function jump(id){
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  if(id.startsWith('ai:'))aiLesson.jump(aiPages.find(([name])=>aiKey(name)===id)[0]);
  else{if(!$('ai').hidden)aiLesson.suspend();show($(id))}
 }
 $('demo-screen').onchange=e=>jump(e.target.value);
 $('demo-python').onchange=e=>{canProgramPython=e.target.checked;if(!$('ai').hidden)aiLesson.jump('editor',true)};
 $('open-teacher').onclick=()=>location.href='docent/index.html';
 document.addEventListener('dobble:screen',({detail})=>{
  const id=detail==='ai'?aiKey($('ai').dataset.page):detail;
  if(routes.some(([key])=>key===id))$('demo-screen').value=id;
  if(detail==='ai')$('demo-python').checked=aiLesson.snapshot().mode==='python';
 });
 // De normale knoppen behouden hun feedback en nakijkmodel. Alleen een lege demo-opgave mag je overslaan.
 const free=['s1b-continue','step1a-continue','step2-3-continue','step2-5-continue','step2-7-continue','count-next','step3-1-continue','step3-2-continue','step3-3-continue'];
 const unlock=()=>{
  for(const id of free)if($(id).disabled)$(id).disabled=false;
  const n=$('ai-next');
  if(n?.disabled&&!n.hidden)n.disabled=false;
 };
 new MutationObserver(unlock).observe(document.querySelector('main'),{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','hidden']});unlock();
 document.addEventListener('click',e=>{
  if(!e.target.closest('#ai-next'))return;
  const {page,notes}=aiLesson.snapshot();
  const skip=page==='distinguish'&&(notes.draftSort||notes.sort||[]).filter(v=>v!=null).length<3
   ||page==='editor'&&(!$('reward-code')&&!Array.from(document.querySelectorAll('[data-value]')).some(x=>x.value.trim())||$('reward-code')&&!$('reward-code').value.trim())
   ||['results','predict','theory'].includes(page)&&!$('ai').querySelector('[data-note]')?.value.trim();
  if(skip){e.preventDefault();e.stopImmediatePropagation();aiLesson.jump(aiPages[aiPages.findIndex(([id])=>id===page)+1][0])}
 },true);
})();
