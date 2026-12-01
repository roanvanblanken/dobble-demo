document.addEventListener('DOMContentLoaded', async () => {
  const bar = document.createElement('nav');
  bar.className = 'demo-toolbar'; bar.setAttribute('aria-label', 'Demonavigatie');
  const parts = {names:'Kennismaken',background:'Informatica-achtergrond',python:'Python-ervaring',rules:'Spelregels',start:'Startkaart',order:'Kaarten ordenen',outsider:'Buitenstaander',symbols:'Gedeelde symbolen',cardA:'Kaart A',mini:'Mini-Dobble',generalise:'Generaliseren',proof:'Bewijs',intro:'Uitleg van de agent',rewards:'Onderzoek: beloningspunten',compareRewards:'Vergelijk: beloningspunten',cards:'Onderzoek: symbolenaantal',compareCards:'Vergelijk: symbolenaantal',reflection:'Reflectie',play:'Spelen',free:'Vrij experimenteren'};
  bar.innerHTML = '<a href="../">Dobble-demo</a><label for="demo-parts">Bekijk onderdeel</label><select id="demo-parts">' + Object.entries(parts).map(([key,title]) => `<option value="${key}">${title}</option>`).join('') + '</select><a href="../docent/">Docentoverzicht</a><button type="button" id="demo-reset">Demo herstellen</button>';
  document.body.prepend(bar);
  const note = document.createElement('p'); note.className = 'demo-note';
  note.textContent = 'Beoordelingsdemo · Vrij navigeren via het menu. Voorbeeldtrainingen zijn vooraf lokaal berekend; antwoorden en wijzigingen blijven in deze browser.';
  document.querySelector('#lesson .topbar').before(note);
  document.getElementById('demo-parts').onchange = e => DobbleDemo.open(e.target.value);
  document.getElementById('demo-reset').onclick = () => document.getElementById('demo-reset-dialog').showModal();
  document.getElementById('demo-reset-confirm').onclick = () => DobbleDemo.reset();
  document.getElementById('identity-open').hidden = true;
  const target = new URLSearchParams(location.search).get('onderdeel');
  await DobbleDemo.open(target);
  if (target) history.replaceState(null, '', location.pathname);
});
