(()=>{
 const $=id=>document.getElementById(id);
 // The demo deliberately allows every lesson screen without completing answers.
 let seed=361;const original=Math.random;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 try{maths.reset();setStep1Scenario();resetS1b();resetStep2();resetStep3()}finally{Math.random=original}
 students=['Alex','Bo','Charlie'];canProgramPython=false;
 const routes=[['welcome','Start'],['informatics','Informatica-achtergrond'],['python','Python-ervaring'],['dobble-question','Ken je Dobble?'],['workshop','Spelregels'],['planning','Planning'],['research','Vereenvoudigen'],['personal','Zelfstandig werken'],['step1b','Kaarten groeperen'],['step1a','Aantal groepen'],...[1,2,3,4,5,6,7].map(n=>['step2-'+n,'Onderzoeken '+n]),['count-three','Totaal bij S = 3'],['teamwork','Samenwerken'],...[1,2,3].map(n=>['step3-'+n,'Algemeen bewijs '+n]),...['Oefenen','Vast of geleerd?','Agent programmeren','Trainingsresultaten','Voorspellen','Theorie toetsen','Samen bespreken','Duel'].map((s,i)=>['ai:'+i,s])];
 const bar=document.createElement('nav');bar.id='demo-nav';bar.setAttribute('aria-label','Demonavigatie');bar.innerHTML='<strong>DEMO</strong><label for="demo-screen">Ga naar</label><select id="demo-screen">'+routes.map(([id,title])=>`<option value="${id}">${title}</option>`).join('')+'</select><label><input id="demo-python" type="checkbox"> Python</label><a href="docent/">Docentdemo ↗</a>';document.body.append(bar);
 function jump(id){document.querySelectorAll('dialog[open]').forEach(d=>d.close());if(id.startsWith('ai:'))aiLesson.jump(Number(id.split(':')[1]));else show($(id));$('demo-screen').value=id}
 $('demo-screen').onchange=e=>jump(e.target.value);$('demo-python').onchange=e=>{canProgramPython=e.target.checked;if(!$('ai').hidden)aiLesson.jump(2)};
 $('open-teacher').onclick=()=>location.href='docent/';
 const pairs={'personal-next':'step1b','s1b-continue':'step1a','step1a-continue':'step2-1','step2-1-continue':'step2-2','step2-2-continue':'step2-3','step2-3-continue':'step2-4','step2-4-continue':'step2-5','step2-5-continue':'step2-6','step2-6-continue':'step2-7','step2-7-continue':'count-three','count-next':'teamwork','team-next':'step3-1','step3-1-continue':'step3-2','step3-2-continue':'step3-3','step3-3-continue':'ai:0','game-continue':'workshop'};
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(pairs[b.id]){e.preventDefault();e.stopImmediatePropagation();jump(pairs[b.id]);return}if(b.id==='ai-next'){e.preventDefault();e.stopImmediatePropagation();const pages=['discover','distinguish','editor','results','predict','theory','conclusion','arena'];const current=pages.indexOf(aiLesson.snapshot().page);jump('ai:'+Math.min(7,current+1));}},true);
 const unlock=()=>{for(const id of Object.keys(pairs))if($(id)){$(id).disabled=false;$(id).hidden=false}if($('ai-next'))$('ai-next').disabled=false};
 new MutationObserver(unlock).observe(document.querySelector('main'),{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','hidden']});unlock();
})();
