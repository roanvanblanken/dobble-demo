# Dobble-demo

**Nieuwe schaalbare interface:** de korte route gebruikt de beschikbare vensterbreedte en -hoogte. Opdrachten en terugblikken worden over leesbare deelstappen verdeeld; fullscreen is niet nodig. Zie [de schermcontroles](docs/UI-RESPONSIEF.md).

**Editie 2:** de kaartstructuur, het telverband en de AI-proef staan samen centraal. De losse startkaart is geen afzonderlijk hoofddoel meer. De basisopmaak is in de leerlingpagina ingebed, zodat die blijft werken als een apart CSS-bestand niet wordt geladen. Eerder ingevulde pogingen behouden hun oorspronkelijke vragen.

**Nieuw: korte basisroute van 20 minuten.** De hoofdknop opent `workshop/basis/`: eerst gewone Dobble oefenen, dan zes kaarten indelen, het telverband verklaren en toepassen en één AI-proef met twee agents doen. De [leskaart](docent/leskaart.html) toont screenshots en het draaiboek. Via **Mijn demo-antwoorden bekijken** kan de docent ook deze korte route openen. De basisroute gebruikt eigen browseropslag onder zijn pad; de uitgebreide demo houdt zijn bestaande opslag. Er zijn geen netwerk-API's nodig. De tien persona's, testmethode en geschatte tijden staan in [het testrapport](docs/BASISROUTE-TESTS.md).

De beschrijving hieronder gaat over de uitgebreide beoordelingsroute, die als verdieping beschikbaar blijft.

Zelfstandige, klikbare beoordelingsversie van de Dobble-workshop. Geen API, backend, login, API-sleutel of schoolopslag nodig. Gebaseerd op `dobble-workshop` en `dobble-scoreboard`; die repositories worden niet gewijzigd.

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
