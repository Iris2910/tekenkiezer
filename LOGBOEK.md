# Logboek Tekenkiezer

## Waar we zijn
**Fase 3 (de Pinterest-lijst)** is klaar en staat online. `pins.json` bevat 1710 tekeningen van het bord "Doodles": 2036 pins, waarvan 326 dezelfde afbeelding hadden. Alle 1710 afbeeldingen werken. De labels (`tijd`, `materiaal`, `type`) zijn nog leeg, dus alleen "Maakt niet uit" levert tekeningen op.

**Volgende stap:** fase 4, labels testen met 50 pins.

## Beslissingen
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
Nog niets.
