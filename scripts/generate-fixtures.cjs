/* Bereken echte voorbeeldmodellen met de bestaande lokale agent. Geen API. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..');
require('../workshop/agent/core.js'); require('../workshop/protocol.js');
const mathContext = {window:{}, Math};
vm.runInNewContext(fs.readFileSync(path.join(root,'workshop/math.js'),'utf8'), mathContext);
const C = globalThis.DobbleCore, P = globalThis.DobbleProtocol;
const time = '2026-12-01T09:00:00.000Z';
const runs = P.tasks([{sessionId:'demo'}], [2,3]).map(task => {
  const params = P.configuration(task), q = {}, random = C.rng(params.seed), series = [];
  for (let i=1;i<=params.games;i++) {
    C.game(q,params,random,true);
    if (i%75 === 0) series.push({games:i,rate:C.validate(q,params,90,137901).rate});
  }
  return {
    id:'demo-' + task.id, taskId:task.id, experimentId:task.experiment, variant:task.variant,
    demo:true, studentName:'Voorbeeldagent', createdAt:time,
    modelVersion:C.MODEL_VERSION, evaluationSeed:981733, q, params, series,
    evaluation:C.validate(q,params,350,981733), baseline:C.validate({},params,350,981733,true),
    source:{mode:'blocks',blocks:params.rules}, prediction:'Voorbeeldverwachting: andere punten of meer symbolen kunnen de gekozen zoekstrategie en zoekstappen veranderen.'
  };
});
const sessions = ['Voorbeeldgroep A','Voorbeeldgroep B','Voorbeeldgroep C'].map((name,i) => {
  const math = mathContext.window.WorkshopMath.create();
  if (i!==2) {
    math.answers = {sort:'De kaarten zijn gegroepeerd op het symbool dat ze met de startkaart delen.', whyGroup:'Twee kaarten in dezelfde groep delen hun groepssymbool.', groupSymbols:'2', outsideStart:'0', groupOverlap:'1', availableSymbols:'4', limit:'2', whyLimit:'Een extra gedeeld symbool zou twee overeenkomsten geven.', miniTotal:'7', groups:'S', perGroup:'S - 1', formula:'S * (S - 1) + 1', example:'57', proofGroups:'Elke kaart deelt precies één symbool met de startkaart.', proofPerGroup:'De overige symbolen begrenzen het aantal kaarten in één groep.', proofTotal:'Tel de startkaart op bij de groepen.'};
    math.passed = [true,true,true,i===0];
  }
  return {
    id:'demo-group-' + i, workshopId:'demo', version:'1.0', demo:true, names:[name], informatics:[true], python:i===1,
    startedAt:time, updatedAt:time, stage:['Ingeleverd','Agentonderzoek','Kaarten ordenen'][i], progress:[100,72,25][i],
    submittedAt:i===0?time:null, math, runs:i===2?[]:runs, games:[],
    reflection:{questions:['Welke beloningskeuze werkte goed?','Hoe leert de agent?'], answers:i===0?{0:'We vergelijken de metingen met dezelfde spelinstellingen.',1:'De agent past zijn voorkeur voor vooraf bepaalde zoekstrategieën aan.'}:{},selected:[]},
    research:{version:2,drafts:{},trainingAttempts:[]}
  };
});
const data = {sessions,grades:{},rounds:[{id:'demo',name:'Beoordelingsdemo'}],models:{}};
fs.writeFileSync(path.join(root,'demo-data.js'), '// Fictieve sessies; agentmodellen zijn lokaal berekend.\nglobalThis.DobbleDemoRuns = ' + JSON.stringify(runs) + ';\nglobalThis.DobbleDemoData = ' + JSON.stringify(data) + ';\n');
console.log('Zes voorbeeldtrainingen en drie fictieve groepjes gegenereerd.');
