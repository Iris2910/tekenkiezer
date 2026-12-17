# Labelregels

Goedgekeurd na een proef met 50 pins.

Iris tekent het voorbeeld exact na. Het label zegt wat er op de afbeelding te zien is.

## Materiaal
- `fineliner`: alleen fineliners. Ook als de fineliner een kleur heeft (bijvoorbeeld helemaal groen of donkergroen). Grijze potloodschaduw mag.
- `fineliner-kleur`: fineliner met daarnaast kleur van alcohol- of acrylstiften. Ook dikke vlakken met zwart erbij horen hier.
- `acryl`: alleen kleur, zonder fineliner.
- `wit-op-zwart`: witte fineliner op zwart papier. Aparte groep.
- Welke stift gebruikt is, is op een foto niet altijd te zien. Zet dan `twijfel`.

## Tijd
Een schatting van de hoeveelheid handwerk, los van de moeilijkheid. Bij twijfel de langere.
- Grof werk gaat sneller. Veel kleine lijntjes en bolletjes duren lang, ook bij simpele herhaling.
- `kort` (tot 45 min): weinig vormen, grof, veel wit of strepen.
- `middel` (45 min tot 1,5 uur): redelijk vol.
- `lang` (meer dan 1,5 uur): vol met klein werk.

## Energie
Mentale moeite, los van tijd. Waar een tekening in een sectie van het bord staat, telt de sectie.
- `rustig` (sectie Rustig & toegankelijk): herhaling, weinig nadenken.
- `medium` (sectie Medium effort).
- `uitdagend` (sectie Uitdagend): veel verschillende onderdelen, schaduw of 3D, nauwkeurige opbouw.
- Staat een tekening in twee secties, dan telt de zwaarste.

## Voorrang
1. Wat bij de proef van 50 is goedgekeurd.
2. De secties (energie; `Acryl` en `Zwart papier` voor materiaal).
3. Het oordeel op de afbeelding.

## Meer tekeningen op één afbeelding
Elke tekening krijgt een eigen regel in `pins.json`: dezelfde afbeelding, `id` met `-1`, `-2` enz., en `uitsnede` `[links, boven, breedte, hoogte]` in beeldpunten.

## Niet opnemen
Video-stilbeelden van een onaffe tekening, patronen zonder volledig resultaat en overzichtsbladen met keuzes.
Al verwijderd (ook niet opnieuw toevoegen bij nieuwe pins): 465841155229335602, 465841155229442924, 465841155229442978, 465841155229436196, 465841155229477089, 465841155229477047, 465841155229281225, 465841155229477296, 465841155229289393, 465841155229281212, 465841155229281190, 465841155229602259, 465841155229602260, 465841155229602284, 465841155229701995.
Opgedeelde afbeeldingen herken je aan een `id` met een streepje; voeg het origineel niet opnieuw toe.

## Type
- `geometrisch`: rechte lijnen, cirkels, rasters.
- `herhalend-patroon`: één motief of golf dat steeds terugkomt.
- `bloemen-krullen`: bloemen, bladeren, krullen, mandala-achtig.
- `overig`: al het andere, zoals gemengde vakjes of een tafereel.

## Twijfel
`twijfel: true` bij een onzeker materiaal- of tijdlabel.

## Bijzondere pins
- Video-pin (stilstaand beeld): gewoon labelen op wat zichtbaar is. Is de tekening half af, schat dan het eindresultaat en zet `twijfel`.
- Kleine afbeelding: gewoon labelen; zet `twijfel` als details niet te zien zijn.
- Stappenplaatje (uitleg in vakjes): label het eindresultaat.
