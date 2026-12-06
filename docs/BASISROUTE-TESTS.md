**Historisch verslag van de eerdere compacte route.** Zie [de herstelde oorspronkelijke opdrachten](ONDERZOEK-HERSTEL.md) voor de huidige uitvoering en controles.

# Tien fictieve leerlingen: controle van editie 2

Uitgevoerd op 6 december 2026 met Chrome, tijdelijke browserprofielen en synthetische gegevens. Geen productieopslag is voor de browserproeven gebruikt.

## Wat is gecorrigeerd?

De eerste herziening legde ten onrechte veel nadruk op het verklaren van één term in de formule. De huidige editie 2 richt zich op de structuur van de kaarten, een telverband verklaren en toepassen en een gecontroleerde proef met een lerende agent. De terugblik gaat over beide onderzoeken. Het tellen van de startkaart komt alleen als onderdeel van het telverband terug.

Het screenshot zonder opmaak kon in een verse browser niet worden gereproduceerd: de bestaande online CSS laadde daar wel. Een oorzaak bij de gebruiker wordt daarom niet verondersteld. De opmaak is nu rechtstreeks in de HTML opgenomen. De browserproef blokkeert losse CSS-bestanden en controleert alsnog de berekende opmaak. Dit dekt uitval van een apart stylesheet af; een browser die alle opmaak uitschakelt valt daarbuiten. Een versieparameter bij het script voorkomt dat nieuw HTML met de eerder gecachte instructies wordt gecombineerd.

## Resultaat en beperking

Alle tien gescripte persona-routes slagen: **202 routecontroles**, plus **9 aanvullende controles**. De proxy heeft **19 geslaagde tests**, waaronder validatie van de nieuwe toepassing bij S = 4 en behoud van eerdere vragen bij bestaande antwoorden.

Deze persona's zijn fictief. Hun risicoprofielen sturen gescripte foutpaden; ze zijn geen echte of autonome menselijke deelnemers. De scripts controleren softwaregedrag, zichtbare instructies en gegevensbehoud. Zij bewijzen geen begrip, ervaren frustratie of didactische effectiviteit. Een groot aantal geslaagde controles bewijst dus niet dat de oorspronkelijke opdracht goed geïnterpreteerd was: de inhoudelijke correctie hierboven was alsnog nodig.

| Persona | Achtergrond | Verwachte kwetsbaarheid | Getest foutpad | Groep | Tijdmodel (min) |
|---|---|---|---|---:|---:|
| WA1 · Noor | Wiskunde A | sterk in rekenen, geen code-ervaring; verwart kaartgroepering met alleen getallen invullen | rekenfout | 2 | 15.7 |
| WA2 · Sam | Wiskunde A | langzame lezer; raakt lange instructies kwijt; heeft één voorgedane kaart nodig | hints | 2 | 18.9 |
| WA3 · Ilyas | Wiskunde A | begint meteen te klikken; gokt en slaat voorspellen over | gokken | 3 | 15.8 |
| WA4 · Eva | Wiskunde A | onzeker, wil bevestiging; werkt op kleine laptop en vergroot tekst | herladen | 2 | 17.5 |
| WA5 · Mila | Wiskunde A | stil in de groep; krijgt de rol uitlegger; bedient met toetsenbord | toetsenbord | 2 | 16.5 |
| IN1 · Daan | Informatica | Python-ervaring; zoekt meteen een code-editor; krijgt bonuskeuze en verdieping | bonus0 | 2 | 13.5 |
| IN2 · Sofia | Informatica | beginnende programmeur; verwart punten met winpercentage | vergelijking | 2 | 16.2 |
| IN3 · Luca | Informatica | veel programmeerervaring, weinig geduld; onderbreekt training door herladen | onderbreken | 2 | 12.9 |
| IN4 · Bo | Informatica | werkt precies; controleert eerlijke proef en probeert bonus opnieuw | herstart | 4 | 17.1 |
| IN5 · Jay | Informatica | weinig domeinkennis; kleine telefoon als noodapparaat; hulp en herstel nodig | mobiel | 2 | 18.3 |

Iedere route doorloopt namen, drie gewone oefenparen, indelen, het telverband toepassen, twee echte trainingen, een conclusie, uitleg van alle groepsleden, inleveren en herladen. Groepjes van twee, drie en vier worden gecontroleerd. De eerste persona schrijft via de echte proxycode naar tijdelijke geheugenopslag en opent het resultaat na docentlogin. Alle inhoudelijke docenttabbladen worden bekeken en feedback wordt opgeslagen.

## Controles die bij deze correctie horen

- Startdoelen en terugblik gaan over kaartstructuur en de AI-proef; zij stellen geen aparte vraag over de +1.
- De vormgeving blijft toegepast wanneer losse CSS-verzoeken worden geblokkeerd.
- Een fout antwoord van 12 bij S = 4 wordt niet als juiste toepassing geaccepteerd; 13 met de gevraagde redenering kan door. De docent beoordeelt de inhoud van de open uitleg.
- De nieuwe docentweergave toont kaartstructuur en telverband. Eerdere pogingen houden hun oorspronkelijke vraag en krijgen geen nieuwe interpretatie opgelegd.
- Er wordt geen volledig algemeen bewijs afgetekend. De kaartindeling, toepassing en uitleg zijn de leeractiviteiten van de korte route.

De overige routes dekken gerichte feedback bij fouten, hints, herladen, toetsenbordbediening van de oefenknoppen, een onderbroken training en een andere bonusproef. Aanvullend geslaagd:

- basisdemo opent met twee fictieve namen.
- hulp met echte screenshots en Escape.
- landscape zonder horizontale paginascroll.
- tekst op 200% zonder paginascroll.
- tweede tabblad alleen-lezen en expliciete overname.
- eigen basisdemo zichtbaar in demodashboard.
- basisdemo doet nul externe of API-verzoeken.
- offline blijft de oefenvoortgang lokaal bewaard.
- lokale wijzigingen na reconnect door server bevestigd.

## Wat wordt werkelijk getraind?

A en B krijgen elk 1.500 trainingspotjes met 4 symbolen, 13 kaarten en trainingsseed 42. A krijgt een snelheidsbonus van +2, B van 0 of +6. De overige parameters zijn gelijk. Evaluatie gebruikt 350 afzonderlijke testpotjes met seed 981733. De agent leert voorkeuren voor vaste zoekstrategieën. Een hogere bonus hoeft geen betere score op te leveren.

## Tijdmodel, geen gemeten leerlingtijd

De automatische browserduur is geen lesduur. De aparte berekening is:

`leesvolume / leestempo + schrijfvolume / typtempo + (denken/overleg + handelingen + gemeten training) / 60 + 3 minuten`

De drie minuten bevatten één minuut starten en twee minuten reserve. Het leesvolume omvat de waargenomen hoofdtekst, de nieuwe resultaten en 100 woorden voor rollen/zijbalk; bij de resultaten worden 42 toelichtende woorden meegerekend. Schrijfvolume komt uit de korte voorbeeldantwoorden die het script daadwerkelijk invoert, inclusief alle groepsleden. Bij alle profielen is 80 seconden voor handelingen gerekend.

| Persona | Lezen (woorden/min) | Typen (woorden/min) | Denken/overleg (sec) | Leesvolume | Schrijfvolume | Gemeten training |
|---|---:|---:|---:|---:|---:|---:|
| WA1 | 150 | 30 | 180 | 834 | 84 | 362 ms |
| WA2 | 115 | 23 | 220 | 834 | 84 | 373 ms |
| WA3 | 160 | 32 | 160 | 867 | 108 | 355 ms |
| WA4 | 130 | 25 | 200 | 834 | 84 | 875 ms |
| WA5 | 140 | 28 | 190 | 834 | 84 | 348 ms |
| IN1 | 180 | 42 | 150 | 834 | 84 | 343 ms |
| IN2 | 145 | 30 | 200 | 834 | 84 | 336 ms |
| IN3 | 190 | 45 | 140 | 834 | 84 | 460 ms |
| IN4 | 155 | 35 | 190 | 900 | 132 | 882 ms |
| IN5 | 125 | 23 | 220 | 834 | 84 | 341 ms |

De nieuwe modeluitkomsten zijn **12.9–18.9 minuten**. Dit blijft een schatting met gekozen aannamen. Extra lezen, lange antwoorden, opnieuw trainen of meer overleg kunnen alsnog tot uitloop leiden. Vijftig extra geschreven woorden kosten bij 23 woorden per minuut ongeveer 2,2 minuten. Twintig minuten is een richttijd, geen bewezen haalbare leerlingtijd.

## Echte pilot en herhalen

Test nog met twee echte groepjes, waaronder een langzame lezer en een groep van vier. Noteer tijden bij het startscherm, het telverband, de AI-proef en de inzending. Vraag iedere leerling welke eerste handeling onduidelijk was. De docent helpt rond minuut 10 bij het telverband zodat beide vakken aan bod komen. Pas de planning aan op de echte klas.

De vier repositories staan naast elkaar. Met Playwright en Chrome: vanuit `dobble-workshop` voer je `node tests/basis.cjs` uit; resultaten staan in het genegeerde `test-results/basis/`. Vanuit de proxy: `node --test tests/*.test.mjs`. De meegeleverde `BASISROUTE-PERSONAS.json` bevat de profielen, aannamen en afzonderlijke controlepunten.
