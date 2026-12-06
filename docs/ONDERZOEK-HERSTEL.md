# De oorspronkelijke opdrachten hersteld

De route op /basis/ gebruikt vanaf 6 december 2026 weer de oorspronkelijke lesmotor. De eerdere compacte zesstappenroute is vervangen. Dit is een inhoudelijke herziening, geen nieuwe laag over die vereenvoudigde opdrachten.

| Onderdeel | Wat blijft van het origineel? | Wat is verbeterd? |
| --- | --- | --- |
| Spelen | De regel van precies één overeenkomst | Drie actieve oefenparen, wisselende paren en plaatsing, gerichte foutfeedback |
| Ordenen | Vier kaarten slepen of aanklikken, en uitleggen waarom elke kaart bij precies één groep hoort | Geschudde volgorde en symboolkeuze per poging, lege groepen bij de start, duidelijke controleknop |
| Groepsgrens | Buitenstaander, vijftien interactieve bewijsstappen en onderzoek van kaart A | Kaart kiezen, overlap controleren en redenering afmaken zijn aparte deelstappen |
| Generaliseren | Mini-Dobble, algemene bovengrens N ≤ S(S−1)+1, rekenvoorbeeld S=8 en drie bewijsdelen | Bewijsdelen in afzonderlijke tabbladen, feedback maakt de betreffende vraag zichtbaar |
| Informatica | Volledige blokkeneditor, Python-stijl, spelinstellingen, echte trainingsworker, evaluatie en spelen | Vooraf een RL-intro met codevoorbeeld, betekenis van beloningspunten, twee startregels; editorwissel behoudt betekenis |
| Differentiatie | Oorspronkelijke hints, algemeen bewijs, vrije code en spelvarianten | Leerlingen kiezen hun instap via programmeerervaring en kunnen altijd van editor wisselen |
| Samenwerken | Gezamenlijke redeneringen en eigen groepgegevens | Rollen in een popup; geen permanent zijpaneel; klikbare onderdelen en agenttabbladen |
| Terugkijken | Beide trainingen vergelijken, winkans, zoekstappen en vaste baseline, drie reflectievragen | Vergelijking en vragen apart; onvoltooide oorspronkelijke opdrachten verhinderen definitief inleveren |

## Tijd en feedback

De oorspronkelijke motor begroot 12 minuten voor het wiskundeonderzoek, 10 voor het agentonderzoek en 3 voor de reflectie. Kennismaken, het nieuwe oefenrondje, uitleg en overgangstijd komen daarbij. De volledige route is dus niet verantwoord als een gegarandeerde workshop van twintig minuten.

Praktisch: reserveer circa 35–45 minuten voor zelfstandig onderzoek en bespreken. Met twintig minuten kan de docent de bewijsanimatie voordoen, leerlingen één groepsredenering laten uitleggen en vervolgens één beloningsvergelijking laten uitvoeren. Bewaar onaf werk voor een volgende les. Beoordeel een gedeeltelijke route niet als een zelfstandig voltooid algemeen bewijs. Deze tijdsindeling is een lesvoorstel, geen gemeten leerlingtijd.

De feedback vraagt om duidelijke handelingen en bereikbare hulp, zonder de oorspronkelijke leerdoelen af te zwakken. De focus ligt daarom op ordenen, redeneren en experimenteren. De losse startkaart is een stap in het telbewijs, geen afzonderlijk hoofddoel.

## Controle en grenzen

Het commando node tests/research.cjs voert tien fictieve persona-scenario's uit met echte browserhandelingen en lokale agenttrainingen. Het verslag staat in test-results/research/results.json. De machine controleert gedrag, opslag en metingen. Zij kan niet vaststellen of een leerling de open bewijszin begrijpt; daarvoor blijft de docent nodig.

De scenario's zijn Noor (Wiskunde A, rekenfout), Sam (Wiskunde A, hints en lezen), Ilyas (Wiskunde A, gokken), Eva (Wiskunde A, herladen), Mila (Wiskunde A, toetsenbord), Daan (informatica, zelf code schrijven), Sofia (informatica, blokken/code), Luca (informatica, gestopte training), Bo (informatica, eerlijke vergelijking) en Jay (informatica, mobiel). Dit zijn scenario's, geen echte gebruikerstests.

Het commando node tests/research-layout.cjs controleert laptopvensters en grotere schermen. Op kleinere schermen of bij extra geopende toelichtingen blijft scrollen mogelijk om de tekst leesbaar te houden. Er wordt geen inhoud weggeknipt of met een schaaltransformatie verkleind.

## Opslag en synchronisatie

De herstelde route heeft een eigen opslagnaam met .onderzoek, zodat oude compacte antwoorden niet aan andere vragen worden gekoppeld. De schoolroute gebruikt de bestaande proxy en oorspronkelijke sessiestructuur. De demo bewaart alleen lokaal en doet geen API-verzoeken. Het demo-scoreboard kan de nieuwe lokale poging openen. Eerdere gegevens en inleveringen blijven bewaard.

Synchroniseer via node scripts/sync-research.cjs (of de compatibele ingang sync-basis.cjs). Beide routes laden dezelfde oorspronkelijke wiskunde en agent. De oudere documentatie over de compacte route beschrijft de eerdere uitvoering en is geen bewijs voor deze herziening.
