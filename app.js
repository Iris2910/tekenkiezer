'use strict';

/* ---------- Vaste gegevens ---------- */

const APPVERSIE = new URL(document.currentScript.src).searchParams.get('v') || '1';
const SLEUTEL = 'tekenkiezer';
const TESTSLEUTEL = 'tekenkiezer-testdagen';
const OP_MAC = ['localhost', '127.0.0.1'].includes(location.hostname);
const AANTAL_MATCHES = 3;
const AANTAL_EXTRA = 2;

// Bij "meer" mag je meerdere vakjes aanvinken. Niets aangevinkt betekent: maakt niet uit.
const VRAGEN = {
  energie: {
    vraag: 'Hoeveel energie heb je?',
    meer: true,
    opties: [
      ['rustig', 'Rustig', ''],
      ['medium', 'Medium', ''],
      ['uitdagend', 'Uitdagend', ''],
    ],
  },
  tijd: {
    vraag: 'Hoeveel tijd heb je?',
    meer: true,
    opties: [
      ['kort', 'Kort', 'tot 45 min'],
      ['middel', 'Middel', '45–90 min'],
      ['lang', 'Lang', 'ruim 1,5 uur'],
    ],
  },
  materiaal: {
    vraag: 'Waar teken je mee?',
    opties: [
      ['fineliner', 'Alleen fineliners', ''],
      ['fineliner-kleur', 'Fineliners + kleurmarkers', ''],
      ['acryl', 'Alleen acrylmarkers', ''],
      ['wit-op-zwart', 'Wit op zwart papier', ''],
      ['alles', 'Maakt niet uit', ''],
    ],
  },
};

/* ---------- Bewaarde gegevens ----------
   uit:   tekeningen die voorgoed uit de stapel zijn: { id: { reden, datum } }
   avond: de voortgang van vanavond
   Verandert deze opbouw? Hoog dan VERSIE op en zet oude gegevens over. */

const VERSIE = 2;
let pins = [];
let pinMap = new Map();
let data;

// Een avond loopt door tot 05:00 uur 's ochtends.
function avondDatum(moment) {
  const d = new Date(moment);
  d.setHours(d.getHours() - 5);
  const twee = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${twee(d.getMonth() + 1)}-${twee(d.getDate())}`;
}

function testDagen() {
  return OP_MAC ? Number(localStorage.getItem(TESTSLEUTEL)) || 0 : 0;
}

function vandaag() {
  const nu = new Date();
  nu.setDate(nu.getDate() + testDagen());
  return avondDatum(nu);
}

function nieuweAvond() {
  return {
    datum: vandaag(),
    fase: 'start', // start, swipen, kiezen, klaar
    antwoorden: { energie: [], tijd: [], materiaal: 'alles' },
    huidig: null,
    overgeslagen: [],
    matches: [],
    aangevuld: false,
    extraGebruikt: false,
    voorstel: null, // wat "Kies jij maar" nu heeft gekozen
    voorgesteld: [], // alles wat de app vanavond al voorstelde
    keuze: null,
  };
}

// Versie 1 had geen energievraag en maar één antwoord bij tijd.
function zetOver(ruw) {
  const oud = ruw?.versie === 1 && ruw.avond?.antwoorden;
  if (!oud) return ruw;
  const tijd = oud.tijd === 'alles' ? [] : [oud.tijd];
  return { ...ruw, versie: 2, avond: { ...ruw.avond, antwoorden: { energie: [], tijd, materiaal: oud.materiaal } } };
}

// Controleert gegevens uit de opslag of een reservekopie. Geeft null als ze niet kloppen.
function controleer(ruw) {
  const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const isLijst = x => Array.isArray(x) && x.every(id => typeof id === 'string');
  const isDatum = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x);
  ruw = zetOver(ruw);
  if (!isObject(ruw) || ruw.app !== 'tekenkiezer' || ruw.versie !== VERSIE || !isObject(ruw.uit)) return null;
  for (const u of Object.values(ruw.uit)) {
    if (!isObject(u) || !['gemaakt', 'gekozen', 'verwijderd'].includes(u.reden) || !isDatum(u.datum)) return null;
  }
  const a = ruw.avond;
  const goed = isObject(a) && isDatum(a.datum)
    && ['start', 'swipen', 'kiezen', 'klaar'].includes(a.fase)
    && isObject(a.antwoorden)
    && Object.entries(VRAGEN).every(([v, { meer, opties }]) => {
      const bekend = x => opties.some(o => o[0] === x);
      return meer ? Array.isArray(a.antwoorden[v]) && a.antwoorden[v].every(bekend) : bekend(a.antwoorden[v]);
    })
    && isLijst(a.overgeslagen) && isLijst(a.matches)
    && (a.huidig === null || typeof a.huidig === 'string')
    && (a.keuze === null || typeof a.keuze === 'string')
    && (a.fase !== 'klaar' || a.keuze !== null);
  if (!goed) return null;
  return { app: 'tekenkiezer', versie: VERSIE, uit: ruw.uit, avond: a };
}

function laadGegevens() {
  const tekst = localStorage.getItem(SLEUTEL);
  let gelezen = null;
  if (tekst) {
    try { gelezen = controleer(JSON.parse(tekst)); } catch { /* onleesbaar */ }
    if (!gelezen) localStorage.setItem(SLEUTEL + '-onleesbaar', tekst); // nooit zomaar weggooien
  }
  data = gelezen || { app: 'tekenkiezer', versie: VERSIE, uit: {}, avond: nieuweAvond() };
}

function bewaar() {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify(data));
  } catch {
    meld('Bewaren lukt niet op dit apparaat.');
  }
}

/* ---------- Stapel ---------- */

let rij = [];              // de huidige kaart en de volgende twee
const kapot = new Set();   // afbeeldingen die nu niet laden
const geladen = new Map(); // id -> belofte van een afbeelding (of null)
let misluktOpRij = 0;
let laadfout = false;

function schud(lijst) {
  const l = [...lijst];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

// Alles wat bij de antwoorden past en niet voorgoed uit de stapel is.
function passend() {
  const { energie, tijd, materiaal } = data.avond.antwoorden;
  const past = (gekozen, label) => !gekozen.length || gekozen.includes(label);
  return pins
    .filter(p => past(energie, p.energie)
      && past(tijd, p.tijd)
      && (materiaal === 'alles' || p.materiaal === materiaal)
      && !data.uit[p.id])
    .map(p => p.id);
}

function ongezien() {
  const gezien = new Set([...data.avond.overgeslagen, ...data.avond.matches]);
  return passend().filter(id => !gezien.has(id));
}

function eerderOvergeslagen() {
  const over = new Set(data.avond.overgeslagen);
  return passend().filter(id => over.has(id) && !data.avond.matches.includes(id));
}

function laadAfbeelding(id) {
  if (!geladen.has(id)) {
    geladen.set(id, new Promise(klaar => {
      const img = new Image();
      const stop = setTimeout(() => klaar(null), 15000);
      img.onload = () => { clearTimeout(stop); klaar(img); };
      img.onerror = () => { clearTimeout(stop); klaar(null); };
      img.referrerPolicy = 'no-referrer';
      img.draggable = false;
      img.alt = 'Tekening';
      img.src = pinMap.get(id).afbeelding;
    }));
  }
  return geladen.get(id);
}

function vulRij() {
  const a = data.avond;
  const vrij = ongezien().filter(id => !kapot.has(id));
  const mag = new Set(vrij);
  rij = rij.filter(id => mag.has(id));
  if (a.huidig && mag.has(a.huidig)) rij = [a.huidig, ...rij.filter(id => id !== a.huidig)];
  if (rij.length < 3) {
    rij.push(...schud(vrij.filter(id => !rij.includes(id))).slice(0, 3 - rij.length));
  }
  a.huidig = rij[0] || null;
  for (const id of [...geladen.keys()]) if (!rij.includes(id)) geladen.delete(id);
  rij.forEach(laadAfbeelding);
}

// Bepaalt na elke handeling wat er nu moet gebeuren.
function gaVerder() {
  const a = data.avond;
  if (a.fase === 'swipen') {
    if (a.matches.length >= AANTAL_MATCHES) {
      a.fase = 'kiezen';
      a.huidig = null;
    } else {
      vulRij();
      if (!a.huidig) stapelIsOp();
    }
  }
  bewaar();
  teken();
}

function stapelIsOp() {
  const a = data.avond;
  const erbij = schud(eerderOvergeslagen()).slice(0, AANTAL_MATCHES - a.matches.length);
  if (erbij.length) a.aangevuld = true;
  a.matches.push(...erbij);
  if (a.matches.length) a.fase = 'kiezen';
  else if (ongezien().length) laadfout = true; // er is wel iets, maar het laadt niet
  else a.fase = 'start';
}

/* ---------- Handelingen ---------- */

let paneel = null;     // null, menu, uit, weg, kopie
let vergroot = null;   // tekening die groot bekeken wordt bij het kiezen
let kopie = null;      // ingelezen reservekopie die op bevestiging wacht
let bezig = false;
let ongedaan = null;   // laatste "Al gemaakt" of "Verwijderen"

// Is het intussen een nieuwe avond? Begin dan opnieuw.
function avondVoorbij() {
  if (data.avond.datum === vandaag()) return false;
  data.avond = nieuweAvond();
  rij = [];
  kapot.clear();
  laadfout = false;
  vergroot = null;
  ongedaan = null;
  meld('');
  bewaar();
  teken();
  return true;
}

// Voert een handeling uit, behalve als er net een nieuwe avond is begonnen.
const doe = actie => (...args) => {
  if (bezig || avondVoorbij()) return;
  actie(...args);
};

const beantwoord = doe((vraag, waarde) => {
  const oud = data.avond.antwoorden[vraag];
  let nieuw = waarde;
  if (VRAGEN[vraag].meer) {
    if (waarde === 'alles') nieuw = [];
    else nieuw = oud.includes(waarde) ? oud.filter(w => w !== waarde) : [...oud, waarde];
  }
  data.avond.antwoorden[vraag] = nieuw;
  bewaar();
  teken();
});

const begin = doe(() => {
  data.avond.fase = 'swipen';
  data.avond.huidig = null;
  rij = [];
  gaVerder();
});

// Alleen ná een keuze, voor wie nog een tekening wil maken.
// Wat je oversloeg blijft weg, de kanshebbers die je niet koos mogen terugkomen.
const nieuweRonde = doe(() => {
  const oud = data.avond;
  if (oud.fase !== 'klaar') return;
  data.avond = {
    ...nieuweAvond(),
    overgeslagen: oud.overgeslagen.filter(id => !oud.matches.includes(id)),
  };
  rij = [];
  meld('');
  bewaar();
  teken();
});

const wijzigAntwoorden = doe(() => {
  if (data.avond.matches.length) return;
  data.avond.fase = 'start';
  ongedaan = null;
  meld('');
  bewaar();
  teken();
});

function swipe(isMatch) {
  const kaart = document.querySelector('.kaart[data-klaar]');
  if (!kaart) return;
  bezig = true;
  const id = data.avond.huidig;
  kaart.classList.add('los');
  kaart.style.transform = `translateX(${isMatch ? 120 : -120}%) rotate(${isMatch ? 12 : -12}deg)`;
  kaart.style.opacity = '0';
  setTimeout(() => {
    bezig = false;
    if (avondVoorbij() || data.avond.huidig !== id) return;
    data.avond[isMatch ? 'matches' : 'overgeslagen'].push(id);
    data.avond.huidig = null;
    if (ongedaan) ongedaan.avond = null;
    gaVerder();
    if (data.avond.fase !== 'swipen') { ongedaan = null; meld(''); }
  }, 180);
}
const naarLinks = doe(() => swipe(false));
const naarRechts = doe(() => swipe(true));

const haalWeg = doe(reden => {
  if (!document.querySelector('.kaart[data-klaar]')) return;
  const id = data.avond.huidig;
  ongedaan = { id, avond: structuredClone(data.avond) };
  data.uit[id] = { reden, datum: vandaag() };
  data.avond.huidig = null;
  gaVerder();
  meld(reden === 'verwijderd' ? 'Verwijderd' : 'Uit de stapel', 'Ongedaan maken', maakOngedaan);
});

const maakOngedaan = doe(() => {
  if (!ongedaan) return;
  delete data.uit[ongedaan.id];
  if (ongedaan.avond) data.avond = ongedaan.avond; // niets anders gedaan sindsdien
  else data.avond.huidig = ongedaan.id;
  ongedaan = null;
  paneel = null;
  vergroot = null;
  meld('');
  gaVerder();
});

const kies = doe(id => {
  if (data.avond.fase !== 'kiezen') return;
  data.avond.keuze = id;
  data.avond.fase = 'klaar';
  data.uit[id] = { reden: 'gekozen', datum: vandaag() };
  vergroot = null;
  ongedaan = null;
  meld('');
  bewaar();
  teken();
});

// Wat de app nog niet heeft voorgesteld. Elke tekening komt maar één keer, zodat husselen ophoudt.
function nogVoorTeStellen() {
  const a = data.avond;
  // Gegevens van vóór deze lijst kennen alleen het laatste voorstel.
  const gehad = new Set([...(a.voorgesteld || []), a.voorstel]);
  return a.matches.filter(id => !gehad.has(id));
}

const kiesJijMaar = doe(() => {
  const a = data.avond;
  const [id] = schud(nogVoorTeStellen());
  if (!id) return;
  a.voorgesteld = [...(a.voorgesteld || []), a.voorstel, id].filter((x, i, l) => x && l.indexOf(x) === i);
  a.voorstel = id;
  vergroot = id;
  bewaar();
  teken();
});

const geefExtra = doe(async () => {
  const a = data.avond;
  if (a.extraGebruikt) return;
  bezig = true;
  ongedaan = null;
  meld('Even zoeken…');
  // Eerst tekeningen die je nog niet zag, daarna pas wat je oversloeg.
  const erbij = [];
  let mislukt = 0;
  for (const id of [...schud(ongezien()), ...schud(eerderOvergeslagen())]) {
    if (await laadAfbeelding(id)) erbij.push(id);
    else { geladen.delete(id); mislukt++; }
    if (erbij.length === AANTAL_EXTRA || mislukt === 5) break;
  }
  bezig = false;
  if (avondVoorbij() || data.avond !== a) return;
  if (!erbij.length) return meld('De afbeeldingen laden niet. Heb je internet?');
  a.matches.push(...erbij);
  a.extraGebruikt = true;
  meld('');
  bewaar();
  teken();
});

const zetTerug = doe(id => {
  delete data.uit[id];
  if (ongedaan && ongedaan.id === id) { ongedaan = null; meld(''); }
  bewaar();
  teken();
});

async function stuurNaarLaptop() {
  const url = new URL('tekening.html', location.href);
  url.search = '?id=' + encodeURIComponent(data.avond.keuze);
  url.hash = '';
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Tekening van vanavond', url: url.href });
      return;
    } catch (fout) {
      if (fout.name === 'AbortError') return; // deelmenu zelf gesloten
    }
  }
  try {
    await navigator.clipboard.writeText(url.href);
    meld('Delen kan hier niet. De link is gekopieerd.');
  } catch {
    meld(url.href, '', null, 20000);
  }
}

async function maakKopie() {
  const inhoud = JSON.stringify(data, null, 2);
  const bestand = new File([inhoud], `tekenkiezer-${vandaag()}.json`, { type: 'application/json' });
  const telefoon = matchMedia('(pointer: coarse)').matches;
  if (telefoon && navigator.canShare && navigator.canShare({ files: [bestand] })) {
    try {
      await navigator.share({ files: [bestand] });
      return;
    } catch (fout) {
      if (fout.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(bestand);
  a.download = bestand.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  meld('De reservekopie is gedownload.');
}

async function leesKopie(invoer) {
  const bestand = invoer.files[0];
  if (!bestand) return;
  try { kopie = controleer(JSON.parse(await bestand.text())); } catch { kopie = null; }
  if (!kopie) meld('Dit is geen goede reservekopie. Er is niets veranderd.');
  teken();
}

function zetKopieTerug() {
  data = kopie;
  kopie = null;
  paneel = null;
  herstart();
  meld('De reservekopie is ingeladen.');
}

/* ---------- Schermen ---------- */

// Klein hulpje om een stukje pagina te maken.
function el(soort, eigenschappen = {}, ...kinderen) {
  const e = document.createElement(soort);
  for (const [naam, waarde] of Object.entries(eigenschappen)) {
    if (naam.startsWith('on')) e.addEventListener(naam.slice(2), waarde);
    else if (waarde === true) e.setAttribute(naam, '');
    else if (waarde !== false && waarde != null) e.setAttribute(naam, waarde);
  }
  e.append(...kinderen.flat().filter(k => k != null && k !== false));
  return e;
}

const knop = (tekst, actie, klas = '', extra = {}) =>
  el('button', { type: 'button', class: klas, onclick: () => actie(), ...extra }, tekst);

// Staan er meer tekeningen op één afbeelding, dan toont de app alleen het stuk uit "uitsnede".
function uitgesneden(pin, alt) {
  const svg = (soort, eigenschappen) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', soort);
    for (const [naam, waarde] of Object.entries(eigenschappen)) e.setAttribute(naam, waarde);
    return e;
  };
  const [x, y, b, h] = pin.uitsnede;
  const buiten = svg('svg', { viewBox: `0 0 ${b} ${h}`, class: 'uitsnede', role: 'img', 'aria-label': alt });
  const venster = svg('svg', { width: b, height: h, viewBox: `${x} ${y} ${b} ${h}` });
  venster.append(svg('image', { href: pin.afbeelding, width: pin.breedte, height: pin.hoogte }));
  buiten.append(venster);
  return buiten;
}

function plaatje(id, alt = 'Tekening') {
  const pin = pinMap.get(id);
  if (!pin) return null;
  if (pin.uitsnede) return uitgesneden(pin, alt);
  return el('img', { src: pin.afbeelding, alt, draggable: 'false', referrerpolicy: 'no-referrer' });
}

let meldingKlok;
function meld(tekst, knoptekst = '', actie = null, duur = 6000) {
  clearTimeout(meldingKlok);
  const vak = document.getElementById('melding');
  vak.replaceChildren();
  if (!tekst) return;
  vak.append(el('span', {}, tekst));
  if (knoptekst) vak.append(knop(knoptekst, actie));
  meldingKlok = setTimeout(() => { vak.replaceChildren(); ongedaan = null; }, duur);
}

const openPaneel = naam => { paneel = naam; kopie = null; teken(); };
const menuKnop = () => knop('⋯', () => openPaneel('menu'), 'stil menu', { 'aria-label': 'Meer' });

function schermStart() {
  const a = data.avond;
  const niets = passend().length === 0;
  const optie = (vraag, waarde, naam, uitleg, aan) => el('button', {
    type: 'button', class: 'optie', 'aria-pressed': String(aan),
    onclick: () => beantwoord(vraag, waarde),
  }, naam, uitleg && el('small', {}, uitleg));
  const groepen = Object.entries(VRAGEN).map(([vraag, { vraag: titel, meer, opties }]) => {
    const antwoord = a.antwoorden[vraag];
    const knoppen = opties.filter(o => o[0] !== 'alles').map(([waarde, naam, uitleg]) =>
      optie(vraag, waarde, naam, uitleg, meer ? antwoord.includes(waarde) : antwoord === waarde));
    return el('fieldset', {},
      el('legend', {}, titel, meer && el('small', {}, ' meer mag')),
      el('div', { class: meer ? 'vakjes' : 'vakjes twee' }, knoppen),
      optie(vraag, 'alles', 'Maakt niet uit', '', meer ? !antwoord.length : antwoord === 'alles'));
  });
  return [
    el('div', { class: 'kop' }, el('h1', {}, 'Wat past vanavond?'), menuKnop()),
    el('div', { class: 'inhoud' }, groepen),
    el('div', { class: 'onder' },
      niets && el('p', { role: 'status' }, 'Hier past geen tekening bij. Pas een antwoord aan.'),
      knop('Begin', begin, 'hoofd', { disabled: niets })),
  ];
}

function schermSwipen() {
  const a = data.avond;
  const kop = el('div', { class: 'kop' },
    el('div', { class: 'teller', role: 'img', 'aria-label': `${a.matches.length} van ${AANTAL_MATCHES} matches` },
      Array.from({ length: AANTAL_MATCHES }, (_, i) => el('i', { class: i < a.matches.length ? 'vol' : '' }))),
    !a.matches.length && knop('Antwoorden wijzigen', wijzigAntwoorden, 'stil'),
    menuKnop());

  if (laadfout) {
    return [kop, el('div', { class: 'inhoud' },
      el('h1', {}, 'De afbeeldingen laden niet'),
      el('p', {}, 'Controleer je internet en probeer het opnieuw.'),
      knop('Probeer opnieuw', () => { herstelLaden(); gaVerder(); }, 'hoofd'))];
  }

  const vlak = el('div', { class: 'vlak' }, el('p', { class: 'zacht' }, 'Laden…'));
  const knoppen = [
    knop('Overslaan', naarLinks, '', { disabled: true }),
    knop('Match', naarRechts, 'hoofd', { disabled: true }),
    knop('Al gemaakt', () => haalWeg('gemaakt'), 'stil', { disabled: true }),
    knop('Verwijderen', () => haalWeg('verwijderd'), 'stil', { disabled: true }),
  ];
  toonKaart(a.huidig, vlak, knoppen);
  return [kop, vlak, el('div', { class: 'onder' }, el('div', { class: 'naast' }, knoppen[0], knoppen[1]), el('div', { class: 'naast' }, knoppen[2], knoppen[3]))];
}

async function toonKaart(id, vlak, knoppen) {
  const img = await laadAfbeelding(id);
  if (!vlak.isConnected || data.avond.huidig !== id) return;
  if (!img) {
    // Laadt niet: stil overslaan. Dit telt niet als overgeslagen.
    kapot.add(id);
    data.avond.huidig = null;
    if (++misluktOpRij >= 5) { laadfout = true; teken(); } else gaVerder();
    return;
  }
  misluktOpRij = 0;
  const pin = pinMap.get(id);
  const beeld = pin.uitsnede ? uitgesneden(pin, 'Tekening') : img;
  const kaart = el('div', { class: 'kaart', 'data-klaar': true }, beeld,
    el('span', { class: 'stempel ja' }, 'Match'), el('span', { class: 'stempel nee' }, 'Overslaan'));
  maakSleepbaar(kaart);
  vlak.replaceChildren(kaart);
  knoppen.forEach(k => { k.disabled = false; });
}

function maakSleepbaar(kaart) {
  const [ja, nee] = kaart.querySelectorAll('.stempel');
  let start = null;
  const zet = dx => {
    kaart.style.transform = dx ? `translateX(${dx}px) rotate(${dx / 25}deg)` : '';
    ja.style.opacity = Math.min(1, Math.max(0, dx / 80));
    nee.style.opacity = Math.min(1, Math.max(0, -dx / 80));
  };
  kaart.addEventListener('pointerdown', e => {
    if (bezig || start || e.button !== 0) return;
    start = { x: e.clientX, tijd: e.timeStamp, id: e.pointerId };
    kaart.setPointerCapture(e.pointerId);
    kaart.classList.remove('los');
  });
  kaart.addEventListener('pointermove', e => {
    if (start && e.pointerId === start.id) zet(e.clientX - start.x);
  });
  const los = e => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    const snel = Math.abs(dx) / Math.max(1, e.timeStamp - start.tijd) > 0.5;
    start = null;
    if (e.type === 'pointerup' && (Math.abs(dx) > 90 || (snel && Math.abs(dx) > 35))) {
      (dx > 0 ? naarRechts : naarLinks)();
    } else {
      kaart.classList.add('los');
      zet(0);
    }
  };
  kaart.addEventListener('pointerup', los);
  kaart.addEventListener('pointercancel', los);
}

function schermKiezen() {
  const a = data.avond;
  if (vergroot) {
    return [
      vergroot === a.voorstel && el('div', { class: 'kop' }, el('h1', {}, 'Ik kies deze')),
      el('div', { class: 'groot' }, plaatje(vergroot)),
      el('div', { class: 'onder' },
        knop('Deze wordt het', () => kies(vergroot), 'hoofd'),
        knop('Terug', () => { vergroot = null; teken(); }, 'stil')),
    ];
  }
  const extraKan = !a.extraGebruikt && (ongezien().length || eerderOvergeslagen().length);
  return [
    el('div', { class: 'kop' }, el('h1', {}, 'Welke wordt het?'), menuKnop()),
    el('div', { class: 'inhoud' },
      a.aangevuld && el('p', { class: 'zacht' }, 'De stapel was op. Ik heb aangevuld met tekeningen die je oversloeg.'),
      el('div', { class: 'rooster' }, a.matches.map((id, i) =>
        el('button', { type: 'button', class: 'tegel', onclick: () => { vergroot = id; teken(); } },
          plaatje(id, `Tekening ${i + 1}, bekijk groot`))))),
    el('div', { class: 'onder' },
      nogVoorTeStellen().length
        ? knop('Kies jij maar', kiesJijMaar, 'hoofd')
        : el('p', { class: 'zacht' }, 'Ik heb ze allemaal voorgesteld. Tik er zelf een aan.'),
      extraKan && knop('Geef me 2 extra opties', geefExtra)),
  ];
}

function schermKlaar() {
  return [
    el('div', { class: 'kop' }, el('h1', {}, 'Deze teken je vanavond'), menuKnop()),
    el('div', { class: 'groot' }, plaatje(data.avond.keuze, 'De gekozen tekening')
      || el('p', {}, 'Deze tekening staat niet meer in de lijst.')),
    el('div', { class: 'onder' },
      knop('Stuur naar laptop', stuurNaarLaptop, 'hoofd'),
      knop('Nog een tekening kiezen', nieuweRonde)),
  ];
}

const paneelKop = (titel, terug) => el('div', { class: 'kop' }, el('h1', {}, titel), knop('Terug', () => openPaneel(terug), 'stil'));

function schermMenu() {
  return [
    paneelKop('Meer', null),
    el('div', { class: 'onder' },
      knop('Uit de stapel', () => openPaneel('uit')),
      knop('Verwijderd', () => openPaneel('weg')),
      knop('Reservekopie', () => openPaneel('kopie'))),
  ];
}

// Twee lijstjes: wat je tekende, en wat je weg wilde hebben.
function schermUit(weg = false) {
  const lijst = Object.entries(data.uit).filter(([, u]) => (u.reden === 'verwijderd') === weg).sort((x, y) => y[1].datum.localeCompare(x[1].datum));
  const datum = d => new Date(d + 'T12:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  return [
    paneelKop(weg ? 'Verwijderd' : 'Uit de stapel', 'menu'),
    el('div', { class: 'inhoud' },
      lijst.length
        ? el('ul', { class: 'lijst' }, lijst.map(([id, u]) => {
          const img = plaatje(id, '');
          if (img) img.loading = 'lazy';
          return el('li', {}, img || el('span', { class: 'leeg' }),
            el('div', {}, { gekozen: 'Gekozen', gemaakt: 'Al gemaakt', verwijderd: 'Verwijderd' }[u.reden], el('small', {}, datum(u.datum))),
            knop('Zet terug', () => zetTerug(id), 'stil'));
        }))
        : el('p', { class: 'zacht' }, weg ? 'Hier komen de tekeningen die je hebt verwijderd.' : 'Hier komen de tekeningen die je hebt gekozen of al had gemaakt.')),
  ];
}

function schermKopie() {
  if (kopie) {
    const n = Object.keys(kopie.uit).length;
    return [
      paneelKop('Reservekopie', 'kopie'),
      el('div', { class: 'blok' },
        el('h2', {}, 'Deze kopie inladen?'),
        el('p', {}, `In de kopie: ${n} ${n === 1 ? 'tekening' : 'tekeningen'} uit de stapel. Dit vervangt alles wat nu op dit apparaat bewaard is.`),
        knop('Ja, inladen', zetKopieTerug, 'hoofd'),
        knop('Niet inladen', () => openPaneel('kopie'))),
    ];
  }
  const invoer = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => leesKopie(invoer) });
  return [
    paneelKop('Reservekopie', 'menu'),
    el('div', { class: 'inhoud' },
      el('div', { class: 'blok' },
        el('h2', {}, 'Opslaan'),
        el('p', {}, 'Bewaar je gegevens als bestand, voor als je telefoon ze kwijtraakt.'),
        knop('Reservekopie opslaan', maakKopie, 'hoofd')),
      el('div', { class: 'blok' },
        el('h2', {}, 'Inladen'),
        el('p', {}, 'Zet een eerder opgeslagen bestand terug.'),
        knop('Kies een bestand', () => invoer.click()), invoer)),
  ];
}

function teken() {
  const scherm = { menu: schermMenu, uit: () => schermUit(), weg: () => schermUit(true), kopie: schermKopie }[paneel]
    || { start: schermStart, swipen: schermSwipen, kiezen: schermKiezen, klaar: schermKlaar }[data.avond.fase];
  document.getElementById('app').replaceChildren(...scherm().filter(Boolean));
  tekenTestbalk();
}

function tekenTestbalk() {
  if (!OP_MAC) return;
  const balk = document.getElementById('testbalk');
  balk.hidden = false;
  balk.replaceChildren(
    el('span', {}, `Test: ${vandaag()}`),
    knop('Naar volgende dag', () => {
      localStorage.setItem(TESTSLEUTEL, testDagen() + 1);
      paneel = null;
      avondVoorbij();
    }),
    knop('Alles wissen', () => {
      localStorage.removeItem(SLEUTEL);
      localStorage.removeItem(TESTSLEUTEL);
      location.reload();
    }));
}

/* ---------- Opstarten ---------- */

function herstelLaden() {
  kapot.clear();
  geladen.clear();
  rij = [];
  misluktOpRij = 0;
  laadfout = false;
}

function herstart() {
  herstelLaden();
  vergroot = null;
  ongedaan = null;
  if (avondVoorbij()) return;
  const a = data.avond;
  // Tekeningen die niet meer in de lijst staan, kunnen niet gekozen worden.
  a.matches = a.matches.filter(id => pinMap.has(id));
  if (a.fase === 'kiezen' && !a.matches.length) a.fase = 'start';
  gaVerder();
}

document.addEventListener('keydown', e => {
  if (paneel || e.repeat || e.metaKey || e.ctrlKey || e.altKey || data?.avond.fase !== 'swipen') return;
  if (e.key === 'ArrowLeft') naarLinks();
  if (e.key === 'ArrowRight') naarRechts();
});

// De app weer in beeld: kijk of er een nieuwe avond is begonnen.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && data && pins.length && !bezig) avondVoorbij();
});

// Staat de app in twee tabbladen open? Neem dan de laatste stand over.
window.addEventListener('storage', e => {
  if (e.key !== SLEUTEL || !e.newValue || !pins.length) return;
  laadGegevens();
  rij = [];
  vergroot = null;
  ongedaan = null;
  teken();
});

async function start() {
  try {
    const antwoord = await fetch('pins.json?v=' + APPVERSIE);
    if (!antwoord.ok) throw new Error(antwoord.status);
    pins = await antwoord.json();
  } catch {
    document.getElementById('app').replaceChildren(
      el('h1', {}, 'De tekeningen laden niet'),
      el('p', {}, 'Controleer je internet en probeer het opnieuw.'),
      knop('Probeer opnieuw', () => location.reload(), 'hoofd'));
    return;
  }
  pinMap = new Map(pins.map(p => [p.id, p]));
  laadGegevens();
  herstart();
}

start();
