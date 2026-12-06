/* Verdeel de oorspronkelijke uitvoer over drie leesbare weergaven.
   Modellen, metingen, training en broncode blijven bij de oorspronkelijke app. */
(() => {
  if(new URLSearchParams(location.search).get('lesson')!=='restored')return;
  const results=document.getElementById('trainingResults'),output=document.getElementById('outputPanel');
  const chartFrame=results.querySelector('.chart-frame'),scope=document.getElementById('trainScope');
  const details=document.getElementById('directStatistics'),strategies=details.querySelector('.inline-strategies');
  const prediction=document.getElementById('resultReflection');
  const nav=document.createElement('nav');nav.className='result-tabs';nav.setAttribute('aria-label','Trainingsresultaten');
  nav.innerHTML=['Leercurve','Eindmeting','Zoektactieken'].map((n,i)=>`<button data-result-tab="${i}">${n}</button>`).join('');
  output.querySelector('.panel-heading').append(nav);
  const saved=document.createElement('details');saved.className='saved-prediction';
  const summary=document.createElement('summary');summary.textContent='Opgeslagen voorspelling';saved.append(summary,prediction);
  const panes=[[chartFrame,scope],[details,saved],[strategies]].map((nodes,i)=>{
    const pane=document.createElement('section');pane.className='training-view';pane.dataset.resultView=i;
    nodes.filter(Boolean).forEach(n=>pane.append(n));results.append(pane);return pane;
  });
  function choose(i){panes.forEach((p,j)=>p.hidden=j!==i);nav.querySelectorAll('button').forEach((b,j)=>{if(j===i)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});}
  nav.onclick=e=>{const b=e.target.closest('[data-result-tab]');if(b)choose(+b.dataset.resultTab);};choose(0);
  const chart=document.getElementById('trainingChart');
  new ResizeObserver(()=>{
    if(!chartFrame.clientWidth||!chartFrame.clientHeight)return;
    const w=Math.round(chartFrame.clientWidth),h=Math.max(100,Math.round(chartFrame.clientHeight));
    if(chart.width!==w||chart.height!==h){chart.width=w;chart.height=h;drawChart(chart,window.agentWorkshop.snapshot().current?.series||[]);}
  }).observe(chartFrame);
})();
