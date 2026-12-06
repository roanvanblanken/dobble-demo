# Dobble-demo

De leerlingroute gebruikt weer de oorspronkelijke opdrachten: kaarten ordenen, de buitenstaander en interactieve bewijsstappen, generaliseren en een eigen agent ontwerpen met blokken of Python-stijl. De vereenvoudigde zesstappenroute is vervangen. Navigatie is klikbaar en samenwerken staat in een popup.

Zie [de inhoudelijke herziening, differentiatie en tijdsplanning](docs/ONDERZOEK-HERSTEL.md). Browsercontrole: node ../dobble-workshop/tests/research.cjs. Voor een volledige les met bespreken is 35–45 minuten een werkvoorstel; de twintigminutenvariant vraagt begeleiding en selectie door de docent. Dit is geen gemeten leerlingtijd.

## Eerdere routes en voorzieningen

Onderstaande documentatie beschrijft de eerdere uitgebreide route. Die blijft beschikbaar.

## Openen

De gepubliceerde demo staat op **https://roanvanblanken.github.io/dobble-demo/**.

Lokaal: open deze map in een terminal en voer `npm start` uit (op Windows eventueel `npm.cmd start`). Open vervolgens **http://127.0.0.1:8000**. Alleen Node.js is nodig; er zijn geen applicatiedependencies en `npm install` is niet nodig. Je kunt ook een andere statische webserver gebruiken. Dubbelklikken op HTML ondersteunt de modules en trainingsworker niet betrouwbaar.

## Beoordelen

1. Start de leerlingroute. De naam is alvast fictief ingevuld.
2. Gebruik **Bekijk onderdeel** om alle wiskundeopdrachten, hints, visualisaties en het bewijs te bekijken. Deze navigatie omzeilt voortgangseisen zonder antwoorden automatisch goed te rekenen.
3. Open **Onderzoek: beloningspunten**. Probeer blokken en Python-stijl, noteer een verwachting en train een agent. Training gebeurt echt in een lokale Web Worker.
4. Open de vergelijkingen om de zes vooraf berekende voorbeeldtrainingen te bekijken. Ze gebruiken dezelfde kaartgenerator, training en evaluatie als de workshop. Voorbeelden worden toegevoegd zodra je vergelijken, reflectie of spelen opent; eigen runs blijven bewaard.
5. Open **Spelen**, kies een model en start een spel.
6. Bekijk het **Docentoverzicht**: drie fictieve groepjes, antwoorden, runs, filters en rubric. **Mijn demo-antwoorden bekijken** opent de actuele leerlingroute uit deze browser. Beoordelingen worden lokaal bewaard; JSON en CSV exporteren werkt ook.

De twee onderzoeken gaan over beloningspunten en 4/6/8 symbolen per kaart. Op één apparaat voer je alle varianten zelf uit; er wordt niet op groepsgenoten gewacht. De gewone antwoordcontroles blijven actief. Met het onderdelenmenu kun je altijd verder kijken.

## Demo-afspraken

- Fictieve sessies en voorbeeldantwoorden zijn herkenbaar gemarkeerd. Er zijn geen echte leerlinggegevens meegekopieerd.
- De zes voorbeeldmodellen zijn vooraf lokaal berekend: 1.500 trainingspotjes, seed 42, 350 evaluatiepotjes, evaluatieseed 981733. Voorbeeldsessies zijn fictief; er worden geen leerlingpogingen of trainingen achteraf als echte activiteit geregistreerd.
- Alles blijft in deze browser, onder `dobble-demo.v1.*`, los van de oorspronkelijke workshop. Je kunt je eigen werk downloaden.
- **Demo herstellen** wist alleen de lokale leerlingdemo, na bevestiging. Docentbeoordelingen hebben een eigen herstelknop.
- Live samenwerking tussen apparaten, aanmelden, herstelcodes en schoolopslag zijn in deze versie niet aangesloten. Een inzending wordt alleen lokaal afgerond.
- De demo gebruikt geen externe fonts, CDN, tracking of netwerk-API. Alleen statische bestanden en de lokale trainingsworker worden geladen. Een offline koude start is niet ingericht.

## Bestanden en controles

- `index.html` en `style.css`: startpagina met beoordelingsroutes.
- `workshop/`: bestaande leerlinginterface met lokale opslag en groepssimulatie.
- `docent/`: bestaande docentinterface met fictieve gegevens en lokale beoordelingen.
- `demo-data.js`: inbegrepen voorbeeldtrainingen en fictieve sessies.
- `npm run fixtures`: berekent de voorbeeldmodellen opnieuw; niet nodig om de demo te starten.
- `npm test`: browsercontrole van routes, training, spelen, opslag, docentoverzicht en ontbrekende netwerk-API. Hiervoor moet Playwright beschikbaar zijn: installeer eventueel met `npm install --no-save playwright`. Het testscript gebruikt Chrome; stel `PLAYWRIGHT_CHANNEL` in voor een ander geïnstalleerd kanaal.

De vormgeving blijft aansluiten op de workshop: donkerblauw `#102e51`, wit `#ffffff`, ijsblauw `#e3f2ff`, actieblauw `#22679f` en geel `#f8c75e` voor toetsenbordfocus. De startpagina gebruikt dezelfde lokale systeemlettertypes; de kaartillustratie is het visuele uitgangspunt.
