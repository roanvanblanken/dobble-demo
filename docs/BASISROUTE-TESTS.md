# Tien fictieve leerlingen: test- en tijdrapport

Uitgevoerd op 6 december 2026 met Chrome, echte browsertraining en uitsluitend tijdelijke synthetische gegevens. Geen echte leerlinggegevens zijn gebruikt of verwijderd.

## Uitkomst en betekenis

Alle tien gescripte persona-routes slagen: **162 routecontroles**, plus **9 aanvullende controles**. De proxy heeft daarnaast **18 geslaagde geautomatiseerde tests**, inclusief vier nieuwe tests voor compacte inzendingen en behoud van exportgegevens. De bestaande uitgebreide demo doorloopt ook zijn browserregressietest zonder netwerk-API's.

Dit is een gesimuleerde gebruikerstest: fictieve profielen bepalen welke foutpaden het browserscript doorloopt. Het zijn geen autonome menselijke deelnemers. De scripts controleren gedrag en gegevensbehoud; ze bewijzen geen begrip, ervaren frustratie of didactische effectiviteit. De persona's vertegenwoordigen vijf leerlingen wiskunde A zonder vereiste programmeerkennis en vijf leerlingen met informatica in 6 vwo.

## Persona's en resultaat

| Persona | Achtergrond | Verwachte kwetsbaarheid | Getest foutpad | Groepsgrootte | Tijdmodel (min) | Route |
|---|---|---|---|---:|---:|---|
| WA1 · Noor | Wiskunde A | sterk in rekenen, geen code-ervaring; legt de +1 eerst uit als gewone rekenregel | rekenfout | 2 | 14.6 | geslaagd |
| WA2 · Sam | Wiskunde A | langzame lezer; raakt lange instructies kwijt; heeft Ã©Ã©n voorgedane kaart nodig | hints | 2 | 17.5 | geslaagd |
| WA3 · Ilyas | Wiskunde A | begint meteen te klikken; gokt en slaat voorspellen over | gokken | 3 | 14.5 | geslaagd |
| WA4 · Eva | Wiskunde A | onzeker, wil bevestiging; werkt op kleine laptop en vergroot tekst | herladen | 2 | 16.2 | geslaagd |
| WA5 · Mila | Wiskunde A | stil in de groep; krijgt de rol uitlegger; bedient met toetsenbord | toetsenbord | 2 | 15.3 | geslaagd |
| IN1 · Daan | Informatica | Python-ervaring; zoekt meteen een code-editor; krijgt bonuskeuze en verdieping | bonus0 | 2 | 12.6 | geslaagd |
| IN2 · Sofia | Informatica | beginnende programmeur; verwart punten met winpercentage | vergelijking | 2 | 15.1 | geslaagd |
| IN3 · Luca | Informatica | veel programmeerervaring, weinig geduld; onderbreekt training door herladen | onderbreken | 2 | 12.1 | geslaagd |
| IN4 · Bo | Informatica | werkt precies; controleert eerlijke proef en probeert bonus opnieuw | herstart | 4 | 15.6 | geslaagd |
| IN5 · Jay | Informatica | weinig domeinkennis; kleine telefoon als noodapparaat; hulp en herstel nodig | mobiel | 2 | 17.0 | geslaagd |

Bij iedere persona is een volledige route doorlopen: namen, drie gewone oefenparen, indelen, telling/uitleg, twee echte trainingen, conclusie, uitleg van alle groepsleden, inleveren en herladen. Groepjes van twee, drie en vier worden getest. De persona is het profiel voor de risico's van de groep; de namen van medespelers zijn eveneens fictief.

## Technische controles

De routes controleren gerichte feedback bij een verkeerde match en een onvolledige kaartindeling. Verder: voorspellen vóór trainen, bespreken vóór verdergaan, eigen uitleg van ieder groepslid, herstel na herladen, onderbreken en opnieuw proberen van een training, een nieuwe bonusproef en bediening van de oefenknoppen met het toetsenbord.

De proxytest gebruikt de echte servercode met geheugenopslag. In de eerste persona wordt de route op meerdere tussenmomenten naar deze server geschreven, definitief ingeleverd en na docentlogin bekeken. De wiskunde-, informatica-, reflectie- en beoordelingsschermen openen; docentfeedback wordt opgeslagen. De drie beoordelingsdoelen horen bij de korte route. De volledige algemene bewijsopdracht wordt niet automatisch afgetekend.

Aanvullend geslaagd:

- basisdemo opent met twee fictieve namen.
- hulp met echte screenshots en Escape.
- landscape zonder horizontale paginascroll.
- tekst op 200% zonder paginascroll.
- tweede tabblad alleen-lezen en expliciete overname.
- eigen basisdemo zichtbaar in demodashboard.
- basisdemo doet nul externe of API-verzoeken.
- offline blijft de oefenvoortgang lokaal bewaard.
- lokale wijzigingen na reconnect door server bevestigd.

De gewone workshopopslag en de korte demo-opslag zijn bytegelijk; het demo-configuratiebestand schakelt de proxy uit. De uitgebreide demo houdt zijn eigen oorspronkelijke opslag. Screenshots in de instructie zijn gemaakt van de werkende korte route. Op mobiel staan de twee oefenkaarten naast elkaar, zodat vergelijken niet van het werkgeheugen afhankelijk wordt.

## Training en eerlijk vergelijken

Beide agents krijgen 1.500 trainingspotjes, 4 symbolen per kaart, 13 kaarten, dezelfde trainingsseed 42 en dezelfde leerinstellingen. Alleen de snelheidsbonus verschilt: A krijgt +2; B krijgt 0 of +6. Beide worden daarna op 350 afzonderlijke testpotjes met evaluatieseed 981733 beoordeeld. De tabel toont echte uitkomsten van de lokale simulatie. Een hogere beloning garandeert geen betere score. De vaste zoekstrategieën worden niet door de agent bedacht.

## Tijdmodel: geen gemeten leerlingtijd

De gemeten automatische browserduur is slechts enkele seconden per persona; dat is geen lesduur. Voor de lestijd is apart gerekend met:

`zichtbare woorden / leestempo + geschreven woorden / typtempo + (overleg/denken + handelingen + gemeten training) / 60 + 3 minuten`

De drie extra minuten zijn één minuut starten en twee minuten reserve. Het leesvolume omvat de waargenomen hoofdtekst, de nieuwe resultaatentabel en 100 woorden voor rollen/zijbalk; bij de resultaten zijn 42 woorden voor de nieuwe toelichting meegerekend. Instructies die opnieuw worden gelezen, extra hints en langdurig vastlopen zijn niet volledig te voorspellen. De schrijfomvang wordt berekend uit de daadwerkelijk ingevoerde korte voorbeeldantwoorden, inclusief de uitleg van alle groepsleden. Het zijn voorbeeldzinnen, geen gemeten leerlingantwoorden.

| Persona | Lezen (woorden/min) | Typen (woorden/min) | Denken/overleggen (sec) | Leesvolume (woorden) | Schrijfvolume (woorden) | Gemeten training |
|---|---:|---:|---:|---:|---:|---:|
| WA1 | 150 | 30 | 180 | 721 | 74 | 858 ms |
| WA2 | 115 | 23 | 220 | 721 | 74 | 863 ms |
| WA3 | 160 | 32 | 160 | 746 | 91 | 879 ms |
| WA4 | 130 | 25 | 200 | 721 | 74 | 909 ms |
| WA5 | 140 | 28 | 190 | 721 | 74 | 343 ms |
| IN1 | 180 | 42 | 150 | 721 | 74 | 364 ms |
| IN2 | 145 | 30 | 200 | 721 | 74 | 330 ms |
| IN3 | 190 | 45 | 140 | 721 | 74 | 1005 ms |
| IN4 | 155 | 35 | 190 | 771 | 108 | 888 ms |
| IN5 | 125 | 23 | 220 | 721 | 74 | 886 ms |

Voor handelingen is bij elk profiel 80 seconden gerekend. De modeluitkomsten lopen van **12.1 tot 17.5 minuten**. Dit ondersteunt een richttijd van twintig minuten, geen garantie. Vijftig extra geschreven woorden kosten een leerling die 23 woorden per minuut typt nog ongeveer 2,2 minuten. Extra overleg, traag lezen, schoolnetwerkvertraging of lange antwoorden kunnen dus alsnog uitloop geven.

Tijdens de eerste controle kwam de langzame lezer op circa 20,1 minuten uit, nog vóór alle nieuwe resultaattekst was meegerekend. Daarom zijn de hoofdteksten verder ingekort, de schrijfvragen tot korte zinnen beperkt en de instellingen na training ingeklapt. De definitieve berekening telt ook de resultaatentabel mee en past zich aan de groepsgrootte aan.

## Benodigde echte pilot

Test nog met twee echte groepjes, waarvan één met een langzame lezer en één met vier leerlingen. Noteer de tijd bij de start, de +1, het openen van de AI-proef en de inzending. Vraag iedere leerling achteraf welke eerste handeling onduidelijk was. Stuur de groep uiterlijk bij minuut 10 met hulp door naar de AI-proef. Een pilot moet uitwijzen of de lees-, schrijf- en overlegaannamen kloppen; dit rapport beweert dat niet.

## Herhalen

Plaats `dobble-workshop`, `dobble-demo`, `dobble-proxy` en `dobble-scoreboard` naast elkaar. Zorg voor Playwright en Chrome. Vanuit de workshoprepository: `node tests/basis.cjs`. De browsertest schrijft zijn rapporten en screenshots in het genegeerde `test-results/basis/` en wijzigt geen productieopslag. Vanuit de proxy: `node --test tests/*.test.mjs`. Vanuit de demo: `node tests/demo.cjs`.

De meegeleverde `BASISROUTE-PERSONAS.json` bevat de tien profielen, aannamen, gemeten trainingstijd en afzonderlijke controlepunten. Open uitleg wordt door de docent beoordeeld, niet door deze scripts.
