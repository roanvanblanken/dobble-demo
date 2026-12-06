**Historisch verslag van de eerdere compacte route.** Zie [de herstelde oorspronkelijke opdrachten](ONDERZOEK-HERSTEL.md) voor de huidige uitvoering en controles.

# Dobble als schaalbare werktafel

De basisroute gebruikt nu de beschikbare breedte en hoogte van het browservenster. Fullscreen is geen voorwaarde. De inhoud wordt over korte deelstappen verdeeld; tekst wordt niet met een algemene zoomfactor verkleind.

## Vormgeving en leesbaarheid

De werktafel gebruikt een donkere bovenbalk (#1d2c49), een lichte achtergrond (#edf1f8), wit voor de opdracht, indigo (#4653b5) voor de hoofdactie en gedempte tekst (#52647b). Het merkbeeld gebruikt twee overlappende Dobble-kaarten. Trebuchet MS geeft de koppen een ronde vorm; Segoe UI en lokale systeemfonts houden de opdrachten leesbaar. Er zijn geen externe fonts of beeldbibliotheken nodig.

De gewone opdrachttekst is minimaal 16 CSS-pixels; ondersteunende knoppen en labels zijn doorgaans 14 pixels. Op grotere vensters groeien de lettergrootte en kaarten beperkt mee. Knoppen hebben duidelijkere vormen en zichtbare focus. De hoofdactie en terugknop staan steeds onder de opdracht.

## Wat verandert in de indeling?

- Start: uitleg en deelnemers staan naast elkaar.
- Spelen: beide kaarten blijven tegelijk zichtbaar.
- Kaarten: de startkaart staat naast het kaartonderzoek. In smallere of lagere vensters worden de overige kaarten over korte pagina's verdeeld.
- Telverband: kaartpatroon en toepassing hebben elk een eigen deelstap. Ook eerdere opgeslagen pogingen krijgen een passende indeling, met behoud van hun eigen vragen.
- AI-proef: instellingen, resultaten en conclusie worden op het relevante moment getoond. Extra uitleg en een nieuwe bonusproef blijven bereikbaar via Hints en uitleg.
- Terugblik: één leerling tegelijk, met eigen tabknoppen en behoud van ieders antwoorden.
- Hints, voorwaarden en optionele feedback openen in een leesvenster. Op smalle schermen staan ook de groepsrollen daar.

Foutmeldingen vervangen tijdelijk de korte instructieregel. Daardoor duwen zij de opdracht of navigatie niet uit beeld. De oorspronkelijke statusregio blijft beschikbaar voor schermlezers.

## Controle met echte browsermaten

`node tests/layout.cjs` controleert alle zes stappen en de afsluiting, nieuwe en eerdere telopdrachten, de deelstappen, vier leerlingen, gecontroleerde en ongecontroleerde antwoorden en een foutmelding. Het script meet documentbreedte en -hoogte en controleert of zichtbare velden en teksten binnen de opdracht passen. Alleen een scrollbalk verbergen zou deze controle niet laten slagen.

Getest in Chrome zonder fullscreen, met bruikbare browserruimte van:

| Browserruimte in CSS-pixels | Situatie |
|---|---|
| 1280 × 630 | Laptopreferentie; schermafbeeldingen op 150% apparaatschaling zijn 1920 × 945 fysieke pixels |
| 1366 × 600 | Laag laptopvenster met browserbalken erboven |
| 1440 × 760 | Ruimer venster |
| 1920 × 940 | Groot beeldscherm met ruimte voor browserbalken |
| 2560 × 1300 | Groot werkvlak |
| 1024 × 600 | Smal laptopvenster |
| 375 × 812 | Mobiel |

Bij deze maten passen de gecontroleerde opdrachten, knoppen en velden zonder verticale of horizontale paginascroll en zonder overlap van de opdrachtinhoud. Hulp en instructies passen ook in hun vensters. Vergroten naar 1920 × 940 en terugzetten naar de laptopmaat behoudt het ingevulde antwoord. De JavaScript-indeling wordt bij een vensterwijziging opnieuw berekend.

De zeven geteste browsermaten zijn geen garantie voor ieder willekeurig klein venster of iedere browserinstelling. Browserbalken en de Windows-taakbalk vallen buiten de webviewport; de laptopreferentie reserveert daar juist ruimte voor. Er is geen fullscreen-aanroep nodig.

De tien gesimuleerde leerlingroutes zijn opnieuw uitgevoerd met bediening van de deelstappen en hintvensters. Dit is een controle van de interface en gegevensverwerking, geen nieuwe meting van leerlingtijd of begrip.

## Onderhouden

`basis/layout.js` verzorgt de presentatie. De bestaande gegevens en controles blijven in `basis/basis.js` en de opslaglaag. `node scripts/sync-basis.cjs` werkt de ingebedde opmaak en de zelfstandige demokopie bij. Screenshots en meetrapporten worden onder het genegeerde `test-results/layout/` bewaard.
