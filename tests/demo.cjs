/* Integratietest met echte browser en training. Alleen tijdelijke browseropslag. */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
let chromium;
try { ({chromium} = require('playwright')); }
catch { try { ({chromium} = require('../../.tools/ui-review/node_modules/playwright')); }
catch { throw Error('Installeer Playwright voor de browsercontrole: npm install --no-save playwright'); } }
const server = require('../scripts/serve.cjs');
(async () => {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL || 'chrome',headless:true});
  const context = await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'});
  const page = await context.newPage(), errors = [], forbidden = [], failures = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  context.on('request', r => {
    if (!r.url().startsWith(origin) || ['fetch','xhr','websocket','eventsource'].includes(r.resourceType())) forbidden.push(r.url());
  });
  context.on('response', r => { if (r.status()>=400) failures.push(r.status() + ' ' + r.url()); });
  try {
    await page.goto(origin);
    assert.match(await page.title(),/Dobble-demo/);
    await page.getByRole('link',{name:'Open de uitgebreide leerlingroute'}).click();
    await page.locator('#your-name').waitFor();
    assert.equal(await page.locator('#your-name').inputValue(),'Demo-leerling');
    await page.locator('#demo-parts').selectOption('rewards');
    const agent = page.frameLocator('#agent');
    await agent.locator('#codeMode').click();
    await agent.locator('#blocksMode').click();
    await page.locator('[data-research-view="train"]').click();
    await agent.locator('#prediction').fill('Ik verwacht dat de basisregels een vaste voorkeur voor snelle zoekstrategieën opleveren.');
    await agent.locator('#trainBtn').click();
    await page.locator('[data-research-select]').waitFor({timeout:30000});
    let s = await page.evaluate(() => JSON.parse(localStorage.getItem('dobble-demo.v1.workshop')).session);
    assert.equal(s.runs.length,1);
    assert.equal(s.runs[0].params.games,1500);
    assert.equal(s.runs[0].evaluation.n,350);
    assert.equal(s.research.trainingAttempts[0].status,'complete');
    await page.locator('[data-research-select]').click();
    await page.getByRole('heading',{name:'Jouw opdracht is klaar'}).waitFor();
    await page.reload();
    await page.getByRole('heading',{name:'Jouw opdracht is klaar'}).waitFor();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('dobble-demo.v1.workshop')).session.runs.length),1);
    await page.locator('#demo-parts').selectOption('compareRewards');
    await page.locator('[data-conclusion="0"]').fill('De drie beloningskeuzes geven meetbare verschillen in winkans en gemiddeld aantal zoekstappen.');
    await page.locator('[data-conclusion="1"]').fill('De punten beïnvloeden welke vooraf ingestelde zoekstrategie de agent vaker kiest.');
    await page.locator('[data-research-conclusion]').click();
    await page.getByRole('heading',{name:'Train met 4 symbolen per kaart'}).waitFor();
    await page.locator('#demo-parts').selectOption('compareCards');
    await page.locator('[data-conclusion="0"]').fill('Bij meer symbolen vergelijken we ook het aandeel bekeken symbolen.');
    await page.locator('[data-conclusion="1"]').fill('De kaartsets verschillen, dus het aantal symbolen is niet de enige eigenschap van de kaarten.');
    await page.locator('[data-research-conclusion]').click();
    await page.locator('[data-final-reflection="0"]').fill('De meetresultaten zijn nodig om de beloningskeuzes te vergelijken.');
    await page.locator('[data-final-reflection="1"]').fill('De strategieën liggen vast. Alleen de voorkeuren veranderen door de punten.');
    await page.locator('[data-research-reflection]').click();
    await agent.locator('#playRun').waitFor();
    const runId = await agent.locator('#playRun option:not([value=""])').first().getAttribute('value');
    assert(runId); await agent.locator('#playRun').selectOption(runId);
    await agent.locator('#startGame').click();
    await agent.locator('#pauseGame:not([disabled])').waitFor();
    await agent.locator('#pauseGame').click();
    assert.equal(await agent.locator('#pauseGame').innerText(),'Hervat');
    await page.locator('[data-research-submit]').click();
    await page.locator('#confirm-submit').click();
    await page.getByRole('heading',{name:'Jullie workshop is afgerond'}).waitFor();
    s = await page.evaluate(() => JSON.parse(localStorage.getItem('dobble-demo.v1.workshop')).session);
    assert(s.submittedAt); assert.equal(s.demoGroup.flow.phase,'complete');
    const targets = await page.locator('#demo-parts option').evaluateAll(options => options.map(o=>o.value));
    for (const target of targets) {
      await page.locator('#demo-parts').selectOption(target);
      await page.waitForTimeout(100);
      assert(await page.locator('#slide h2').count() || await page.locator('#agent:not([hidden])').count(),target);
    }
    await page.locator('#demo-parts').selectOption('order');
    await page.screenshot({path:path.join(__dirname,'../test-results/workshop.png'),fullPage:true});
    await page.getByRole('link',{name:'Docentoverzicht',exact:true}).click();
    await page.getByRole('button',{name:'Voorbeeldgroep A',exact:true}).click();
    const tabs = await page.locator('[data-tab]').count();
    for(let i=0;i<tabs;i++) await page.locator(`[data-tab="${i}"]`).click();
    await page.locator('[data-tab]').last().click();
    await page.locator('[data-grade="feedback"]').fill('Demo-beoordeling: de conclusies gebruiken concrete metingen.');
    await page.locator('[data-action="save-grade"]').click();
    await page.reload();
    await page.getByRole('button',{name:'Voorbeeldgroep A',exact:true}).click();
    await page.locator('[data-tab]').last().click();
    assert.match(await page.locator('[data-grade="feedback"]').inputValue(),/Demo-beoordeling/);
    await page.getByRole('button',{name:'Mijn demo-antwoorden bekijken'}).click();
    await page.getByRole('heading',{name:'Demo-leerling',level:1}).waitFor();
    const ownTabs = await page.locator('[data-tab]').count();
    for (let i=0;i<ownTabs;i++) await page.locator(`[data-tab="${i}"]`).click();
    for (let i=0;i<4;i++) {
      await page.locator('[data-action="back"]').click();
      await page.locator(`[data-page="${i}"]`).click();
      if(i<3) await page.getByRole('button',{name:'Mijn demo-antwoorden bekijken'}).click();
    }
    await page.locator('[data-page="3"]').click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[data-action="all-csv"]').click()
    ]);
    assert.match(download.suggestedFilename(),/\.csv$/);
    await page.locator('[data-page="0"]').click();
    await page.screenshot({path:path.join(__dirname,'../test-results/docent.png'),fullPage:true});
    await page.setViewportSize({width:390,height:844});
    for (const url of ['/', '/docent/', '/workshop/?onderdeel=rules','/workshop/?onderdeel=rewards','/workshop/?onderdeel=play']) {
      await page.goto(origin+url); await page.waitForTimeout(200);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),'Horizontale overflow: '+url);
      if(url.includes('rewards') || url.includes('play')) {
        assert(await page.locator('#work-area').evaluate(el => el.getBoundingClientRect().width > 320),'Werkruimte te smal op mobiel');
      }
    }
    await page.screenshot({path:path.join(__dirname,'../test-results/mobile.png'),fullPage:true});
    await page.locator('#demo-reset').click();
    await page.locator('#demo-reset-confirm').click();
    await page.locator('#your-name').waitFor();
    s = await page.evaluate(() => JSON.parse(localStorage.getItem('dobble-demo.v1.workshop')).session);
    assert.equal(s.runs.length,0); assert.equal(s.submittedAt,null);
    assert.deepEqual(errors,[],'Browserfouten'); assert.deepEqual(forbidden,[],'Netwerk-API of extern verzoek'); assert.deepEqual(failures,[],'Ontbrekende bestanden');
    console.log('Geslaagd: alle onderdelen, echte training, resultaatkeuze, beide conclusies, reflectie, spelen/pauzeren, afronden, herladen, rubric, eigen antwoorden, CSV, mobiel, herstel en nul API-verzoeken.');
  } catch(e) { await page.screenshot({path:path.join(__dirname,'../test-results/failure.png'),fullPage:true}); throw e; }
  finally { await context.close(); await browser.close(); await new Promise(resolve=>server.close(resolve)); }
})().catch(e=>{console.error(e);process.exitCode=1;});
