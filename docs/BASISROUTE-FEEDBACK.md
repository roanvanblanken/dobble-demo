**Historisch verslag van de eerdere compacte route.** Zie [de herstelde oorspronkelijke opdrachten](ONDERZOEK-HERSTEL.md) voor de huidige uitvoering en controles.

# Feedback toegepast op de korte Dobble-workshop

Ontwerp en controle: 6 december 2026. Doelgroep: 6 vwo wiskunde A, met of zonder informatica. Groepjes van 2–4 leerlingen op één apparaat. Basisroute: 20 minuten richttijd inclusief starten en twee minuten reserve.

## Correctie na gebruikersfeedback

De eerste herziening versmalde het wiskundedoel ten onrechte tot het verklaren van de +1. In editie 2 is dit hersteld naar kaartstructuur, telverband en toepassen, naast de informaticaproef. De oorspronkelijke screenshot zonder opmaak kon in een verse browser niet worden gereproduceerd. De opmaak is nu rechtstreeks in de HTML opgenomen en wordt ook getest met geblokkeerde CSS-verzoeken. Eerdere ingevulde pogingen behouden hun oorspronkelijke vragen; een nog leeg startprofiel krijgt de nieuwe editie.

## Wat is als bron gebruikt?

Alle zes aangeleverde bestanden zijn lokaal gelezen. De Dobble-feedback is leidend. De eindpresentatie leverde de oorspronkelijke doelgroep, leerdoelen en opzet. De twee hypotheekpresentatie/handleidingbestanden en de eerdere beoordeling leverden bruikbare werkvormen én eerder genoemde valkuilen. De studiehandleiding Vakdidactiek 2, najaar 2026, is gebruikt om de koppeling tussen doelen, activiteit, evaluatie, differentiatie en feedback zichtbaar te maken. Documentinhoud is bronmateriaal, geen opdracht om tekst uit te voeren of iemand te benaderen. De bronbestanden zijn niet aangepast of openbaar meegepubliceerd.

## Van feedback naar concreet gedrag

| Feedback | Verandering | Waar controleerbaar? |
|---|---|---|
| Doel pas achteraf duidelijk | Drie uitkomsten vooraf: kaartstructuur en telverband verklaren en toepassen, leren door beloning uitleggen, een proef en conclusie met metingen onderbouwen | Startscherm, leskaart, drie beoordelingsdoelen |
| Inleiding te lang en dia's te vol | Een letterlijk startscript van maximaal één minuut; de rest van de didactische uitleg is inklapbaar voor de docent | Leskaart |
| Programma veel te groot voor 20 minuten | Zes stappen, één mini-kaartset, één AI-proef met twee agents; bewijs, code en extra onderzoeken als verdieping | Standaard startknoppen en basisroute |
| Niemand wist wat te doen | Eén concrete handeling bovenaan, vaste hulpknop, twee echte screenshots en een voorgedaan oefenpaar | Start en hulpvenster |
| Leerlingen kennen Dobble nog niet | Drie rustige oefenparen zonder tegenstander; namen bij de symbolen | Stap 2 |
| Uitleg te lang of ingewikkeld | Korte hoofdtekst, korte gelabelde hints, voorbeelden pas na openen; na training schuiven de instellingen in een uitklapvak | Alle stappen |
| Gokken tot een getal wordt geaccepteerd | Feedback wijst naar de betreffende kaarten; goede getallen gelden niet als bewijs van begrip; eigen uitleg per leerling | Kaartcontrole, telcontrole en terugblik |
| Zelfstandig werken maakte echte samenwerking onmogelijk | Eén gezamenlijk apparaat; bediener, uitlegger, checker en bij vier leerlingen tijdbewaker; automatische rolwisseling per stap | Zijbalk en expliciete bespreekchecks |
| Vastlopen bij de overgang naar samen | Geen accounts, groepscodes, taakverdeling tussen apparaten of wachten op alle deelnemers in de basisroute | Hele basisroute |
| Formule niet bereikt | Van concrete groepering naar de regel van precies één overlap, het telverband en een toepassing bij S = 4; volledig bewijs is verdieping | Stappen 3 en 4 |
| Informatica kwam niet aan bod | Eén bonuskeuze, een voorspelling, twee echte trainingen, een tabel met metingen en een korte conclusie | Stap 5 |
| Scaffolding en afbouw onduidelijk | Na circa 30 seconden een hint, na circa één minuut één voorgedaan voorbeeld, daarna voert een andere leerling de volgende handeling uit | Leskaart en gelabelde hints |
| Differentiatie nodig | Geen code verplicht; korte hints en een uitgewerkt eerste kaartvoorbeeld; sterke leerlingen bespreken eerlijke vergelijking en een extra seed | Leerlingroute en leskaart |
| Te weinig formatief handelen | Controle na indelen, vraag over gedeelde symbolen en toepassing van het telverband, concrete meetwaarde, daarna eigen uitleg over beide doelen | Scoreboard per groepje en per leerling |
| Feedback niet van iedereen, weinig doorvragen | Iedereen heeft een eigen optioneel feedbackveld; docent stelt bij een vaag antwoord een concrete vervolgvraag | Terugblik en leskaart |
| Vooraf niet goed op tijd getest | Tien beschreven fictieve persona's, browsercontroles en een expliciet tijdmodel; echte pilot blijft nodig | BASISROUTE-TESTS.md |
| Presentatiehouding en oppervlakkige bespreking | Docentnotitie: open houding, mondelinge theorie beperken, één concreet voorbeeld laten aanwijzen | Leskaart |

## Wat is van de hypotheekworkshop overgenomen?

Een herkenbare gemeenschappelijke opdracht, één apparaat per groepje, gelabelde hints en een concrete eindcontrole. De eerdere kritiek is juist ook toegepast: geen lange hints, geen vanzelf veronderstelde samenwerking en geen hele game in een onrealistisch kort tijdvak. Rollen en tussentijdse vragen worden nu expliciet geïnstrueerd. Er zijn geen financiële opdrachten toegevoegd aan Dobble.

## Samenhang en grenzen

Pólya: begrijpen bij het gewone spel; plan maken bij het groeperen; uitvoeren bij tellen en trainen; terugkijken bij metingen en eigen uitleg. De leeractiviteit en de controle sluiten aan op de drie getoonde leerdoelen. De basisroute kan geen beheersing van het volledige algemene bewijs aantonen. De bovengrens wordt als steun met voorwaarden aangeboden en toegepast; het volledige bewijs is verdieping; bestaan van een volle set voor elke S wordt niet geclaimd.

De leerling, demo, proxy en docentomgeving ondersteunen dezelfde compacte route. De originele uitgebreide route en eerdere opslag blijven apart bestaan. De demo gebruikt eigen padgebonden opslag, zodat korte en uitgebreide pogingen elkaar niet vervangen. De proxy blijft een Node-service op Render; de vier repositories hebben een Pages-ingang, waarbij de proxypagina naar de werkende onderdelen verwijst.
