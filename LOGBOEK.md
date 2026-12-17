# Logboek Tekenkiezer

## Waar we zijn
**Fase 5 (alle pins labelen)** is klaar en staat online. `pins.json` bevat 1730 tekeningen met energie, tijd en materiaal; de afspraken staan in `LABELREGELS.md`. Een steekproef is nagekeken en de correcties zijn verwerkt (15 afbeeldingen verwijderd, 6 verzamelbladen opgedeeld). De tijd werd eerder te lang dan te kort geschat.

Nieuw op het startscherm: een vraag naar energie, en bij energie en tijd mag je meerdere vakjes aanvinken. Gegevens van de oude versie worden overgezet.

**Volgende stap:** fase 6, een week gebruiken en daarna alleen oplossen wat in de weg zat.

## Beslissingen
- **"Verwijderen" staat los van "Al gemaakt"** (staat online). Het haalt de tekening alleen uit de app op dat apparaat; uit `pins.json` halen kan later met de reservekopie.
- **Energie en tijd zijn twee vragen.** Een makkelijke tekening kan toch lang duren.
- **Filters zijn precies.** "Middel" toont alleen middel; "Fineliners + kleurmarkers" toont geen tekeningen met alleen fineliner.
- **2 extra opties bij te weinig ongeziene tekeningen:** aanvullen met wat die avond is overgeslagen. Is er niets over, dan is de knop er niet.
- **Antwoorden wijzigen vóór de eerste match:** overgeslagen tekeningen blijven die avond weg.
- **"Maakt niet uit" staat vooraf aan** bij beide vragen, zodat één tik op "Begin" genoeg is.
- **Een tekening aantikken bij het kiezen** toont hem eerst groot, met "Deze wordt het" en "Terug".
- **"Kies jij maar" doet een voorstel** dat Iris bevestigt. Na "Terug" stelt de app een andere voor, maar elke tekening maar één keer per avond. Daarna verdwijnt de knop en kiest Iris zelf (gewijzigd na gebruik op de telefoon).
- **Laden 5 afbeeldingen achter elkaar niet**, dan vraagt de app om het internet te controleren.

- **Meer rondes op één avond:** na de keuze staat er "Nog een tekening kiezen", omdat Iris soms meer tekeningen maakt. Overgeslagen blijft weg, niet-gekozen matches mogen terugkomen. Elke ronde heeft weer de 2 extra opties. Tijdens een ronde kan ze niet opnieuw beginnen.

## Goed om te weten
- Open de app op de telefoon altijd via het icoon: de browser en het icoon bewaren hun gegevens apart.
- Online bijwerken: vastleggen in git en `git push`. GitHub Pages toont de nieuwe versie meestal na een paar minuten.
- De gele testbalk verschijnt alleen op de Mac (`localhost`), niet online.
- Bij elke update: hoog in `index.html` het nummer achter `?v=` op, op beide regels.
- Het Pinterest-bestand staat in `bron/pinterest/`. Het bord herkennen op "Board Id": bij oudere pins ontbreekt de bordnaam.
- Afbeeldingsadres = `https://i.pinimg.com/736x/` + de eerste drie paren tekens van het veld "Image" als mappen + de hele code + `.jpg`.
- 63 van de tekeningen komen van een video-pin (stilstaand beeld). 57 zijn smaller dan 400 beeldpunten. Beide nakijken bij het labelen.
- `CLAUDE.md` en `.claude/` blijven op de Mac en gaan niet mee naar GitHub.
- De Mac heeft een eigen sleutel die alleen bij dit GitHub-project kan. Git gebruikt een anoniem GitHub-mailadres.

## Later
- Video-beelden en twijfelgevallen nalopen op onaffe tekeningen.
- Filteren op liggend formaat (er is een sectie voor). Niet in versie 1.
