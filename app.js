{
const $ = id => document.getElementById(id);
const START = { jahr: 1970, rente: 2000, art: 0, start: 780, abzug: 0.3, punkte: 0, alter: 90, va: 756, vb: 780 };
const GRENZEN = { jahr: [1959, 2008], rente: [0, 20000], art: [0, 2], start: [732, 804], abzug: [0, 2], punkte: [0, 2.5], alter: [68, 100], va: [732, 804], vb: [732, 804] };
const GANZ = ['jahr', 'art', 'start', 'alter', 'va', 'vb'];
const KEY = 'rentenrechner';
let s = { ...START }, szen = [];

const n = (x, d = 0) => x.toLocaleString('de-DE', { maximumFractionDigits: d });
const eur = x => n(Math.round(x)) + ' €';
const kurz = m => { m = Math.round(m); return Math.floor(m / 12) + (m % 12 ? ` J. ${m % 12} M.` : ''); };
const dauer = m => {
  m = Math.round(m);
  const j = Math.floor(m / 12), r = m % 12;
  return [j ? `${j} Jahr${j > 1 ? 'e' : ''}` : '', r ? `${r} Monat${r > 1 ? 'e' : ''}` : ''].filter(Boolean).join(' und ') || '0 Monate';
};
const lang = m => Math.round(m) % 12 ? dauer(m) : String(Math.round(m) / 12);

// Nur bekannte, gültige Zahlen übernehmen (Datei, Speicher, Beispiele)
function uebernehmen(o) {
  let zahl = 0;
  if (o && typeof o === 'object') for (const [k, [min, max]] of Object.entries(GRENZEN)) {
    const v = o[k];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max || GANZ.includes(k) && v % 1) continue;
    s[k] = v; zahl++;
  }
  return zahl;
}

// Mögliche Startalter: frühestens, jedes volle Jahr dazwischen, regulär
function startalter(jahr = s.jahr, art = s.art) {
  const von = fruehestens(jahr, art), bis = regelalter(jahr), a = new Set([von, bis]);
  for (let m = Math.ceil(von / 12) * 12; m < bis; m += 12) a.add(m);
  if (art) a.add(bis - 24);
  return [...a].sort((x, y) => x - y);
}
const naechstes = (liste, w) => liste.reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a);

function kurve(r, regel, g) {
  const W = $('kurve').clientWidth, H = 270; if (!W) return;
  const L = 10, R = W - 14, T = 34, B = H - 30, ende = 1200, weg = regel.betrag - r.betrag;
  const vor = m => summe(r, m) - summe(regel, m);
  const top = vor(regel.alter) || 1, tief = Math.min(0, vor(ende));
  const x = m => L + (m - r.alter) / (ende - r.alter) * (R - L), y = v => T + (top - v) / (top - tief) * (B - T);
  const z = y(0), e = Math.min(g ? g.alter : ende, ende), mx = x(s.alter * 12), v = vor(s.alter * 12);
  let h = r.frueher ? `<path d="M${x(r.alter)} ${z}L${x(regel.alter)} ${y(top)}L${x(e)} ${y(vor(e))}L${x(e)} ${z}Z" fill="#5f83e0"/><text x="${x(regel.alter) + 6}" y="${T - 12}">${eur(top)} Vorsprung mit ${kurz(regel.alter)}</text>` : '';
  if (weg && e < ende) h += `<path d="M${x(e)} ${z}L${x(ende)} ${y(vor(ende))}L${x(ende)} ${z}Z" fill="#e0115f"/>`;
  h += `<line x1="${L}" x2="${R}" y1="${z}" y2="${z}" stroke="#fff" stroke-width="1.5"/>`;
  for (let a = 70; a <= 100; a += 10) h += `<text x="${x(a * 12)}" y="${H - 8}" text-anchor="${a === 100 ? 'end' : 'middle'}">${a}</text>`;
  h += `<line x1="${mx}" x2="${mx}" y1="${T}" y2="${B}" stroke="#fff" stroke-dasharray="3 4"/><circle cx="${mx}" cy="${y(v)}" r="6" fill="#fff"/>`;
  if (e < ende) h += `<circle cx="${x(e)}" cy="${z}" r="5" fill="#0b1f4b" stroke="#fff" stroke-width="2"/>`;
  $('kurve').innerHTML = h;
  $('alterL').textContent = Math.round(v) ? `Mit ${s.alter} Jahren: insgesamt ${eur(Math.abs(v))} ${v > 0 ? 'mehr' : 'weniger'} als beim regulären Start` : `Mit ${s.alter} Jahren: gleich viel wie beim regulären Start`;
}

const chips = (id, liste, an) => {
  const box = $(id), fokus = [...box.children].indexOf(document.activeElement);
  box.innerHTML = liste.map(([t, w]) => `<button type="button" data-w="${w}" aria-pressed="${an(w)}">${t}</button>`).join('');
  if (fokus >= 0) box.children[Math.min(fokus, box.children.length - 1)]?.focus({ preventScroll: true });
};

function zeigen(ohne) {
  const R = regelalter(s.jahr), von = fruehestens(s.jahr, s.art), wahl = startalter();
  s.start = Math.min(R, Math.max(von, s.start));
  s.va = naechstes(wahl.slice(0, -1), s.va);
  s.vb = naechstes(wahl.filter(a => a > s.va), s.vb);
  $('start').min = von; $('start').max = R;
  for (const [id, liste] of [['va', wahl.slice(0, -1)], ['vb', wahl.filter(a => a > s.va)]])
    $(id).innerHTML = liste.map(a => `<option value="${a}">${kurz(a)}</option>`).join('');
  for (const k of Object.keys(GRENZEN)) if (k !== ohne) $(k).value = s[k];

  const r = rente(s, s.start), regel = rente(s, R), weg = regel.betrag - r.betrag, g = gleichstand(r, regel), d = dauer(r.frueher);
  $('say').textContent = !r.frueher ? `Du gehst regulär mit ${lang(R)} in Rente, ohne Abzug.`
    : !g ? `${d} früher, also mit ${lang(s.start)}, und trotzdem gleich viel Rente.`
    : `${d} früher kostet dich ${eur(weg)} im Monat, lebenslang. ${g.alter > 1200 ? 'Insgesamt bekommst du trotzdem mehr, selbst wenn du 100 wirst.' : `Bis du ${lang(g.alter)} alt bist, hast du trotzdem insgesamt mehr bekommen.`}`;
  $('kNeu').textContent = eur(r.betrag);
  $('kWeg').textContent = (Math.round(weg) ? '−' : '') + eur(weg);
  $('kPct').textContent = `Verlust im Monat (${n(regel.betrag ? weg / regel.betrag * 100 : 0, 1)} %)`;
  $('kGleich').textContent = !g ? '–' : g.alter > 1200 ? 'über 100' : n(g.alter / 12, 1);
  $('startL').textContent = `Rente ab ${lang(s.start)}${r.frueher ? ` (${d} früher)` : ' (regulär)'}`;
  $('jahrS').textContent = `Reguläres Rentenalter: ${dauer(R)}.`;
  $('artS').textContent = ['Früher ab 63 möglich, jeder Monat kostet Abzug.', 'Zwei Jahre früher ohne Abzug. Wer noch früher geht, zahlt den vollen Abzug ab dem regulären Alter.', 'Zwei Jahre früher ohne Abzug, bis zu drei weitere Jahre mit Abzug. Auch hier sind 35 Versicherungsjahre nötig.'][s.art];
  chips('startC', wahl.map(a => [kurz(a), a]), w => w === s.start);
  chips('abzugC', [['0,3 heute', 0.3], ['0,4 Reformentwurf', 0.4]], w => w === s.abzug);
  [...$('bsp').querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', Object.entries(BEISPIELE[i].werte).every(([k, w]) => s[k] === w)));

  $('altH').textContent = `Rentenalter für Jahrgang ${s.jahr}`;
  $('alt').innerHTML = [['Regulär, ohne Abzug', R], ['45 Jahre versichert, ohne Abzug', R - 24], ['35 Jahre versichert, frühestens mit Abzug', 756], ['Schwerbehindert, ohne Abzug', R - 24], ['Schwerbehindert, frühestens mit Abzug', R - 60]].map(([t, a]) => `<div><dt>${t}</dt><dd>${kurz(a)}</dd></div>`).join('');
  $('reform').textContent = s.jahr >= 1968 ? 'Achtung, Reform geplant: Laut Entwurf soll das Rentenalter ab Jahrgang 1968 mit der Lebenserwartung steigen und die Rente nach 35 Jahren erst ab 64 möglich sein. Auch der Abzug soll auf 0,4 % pro Monat steigen. Beschlossen ist das nicht, der Rechner nutzt das geltende Recht (Stand Dezember 2026).'
    : s.jahr >= 1965 ? 'Reform geplant: Das reguläre Alter soll für deinen Jahrgang bei 67 bleiben. Wer nach dem 30. Juni 1965 geboren ist, soll aber bei Rentenbeginn ab Juli 2028 0,4 % statt 0,3 % Abzug pro Monat zahlen. Beschlossen ist das nicht (Stand Dezember 2026).'
    : 'Für deinen Jahrgang lässt der geplante Reformentwurf das reguläre Rentenalter unverändert (Stand Dezember 2026).';

  szen = [['Regulär in Rente', R, 0], ['1 Jahr früher', R - 12, 0], ['2 Jahre früher, 35 Jahre versichert', R - 24, 0], ['2 Jahre früher, 45 Jahre versichert', R - 24, 1], ['3 Jahre früher', R - 36, 0], ['So früh wie möglich mit 63', 756, 0], ['Schwerbehindert, so früh wie möglich', R - 60, 2]]
    .map(([t, a, art]) => { const k = rente(s, a, art); return { t, a, art, k, sum: summe(k, s.alter * 12) }; });
  const mx = Math.max(1, ...szen.map(z => z.sum)), fokus = [...$('sz').children].indexOf(document.activeElement);
  $('szL').textContent = `So viel Rente hast du bis ${s.alter} insgesamt bekommen. Das Alter änderst du ganz oben am Regler. Antippen übernimmt das Szenario.`;
  $('sz').innerHTML = szen.map((z, i) => `<button type="button" data-i="${i}" class="${z.sum === mx ? 'best' : ''}" aria-pressed="${s.start === z.a && s.art === z.art}"><b>${z.t}</b><b class="t">${eur(z.sum)}</b><small>ab ${kurz(z.a)}, ${eur(z.k.betrag)} im Monat</small><small>${z.sum === mx ? 'am meisten' : '−' + eur(mx - z.sum)}</small><span class="m"><i style="width:${z.sum / mx * 100}%"></i></span></button>`).join('');
  if (fokus >= 0) $('sz').children[fokus].focus({ preventScroll: true });

  const F = rente(s, s.va), S = rente(s, s.vb), v = gleichstand(F, S), M = s.vb - s.va, teil = S.betrag - F.betrag;
  $('vErg').textContent = v ? `Ab ${n(v.alter / 12, 1)} Jahren` : 'Nie';
  $('vText').textContent = v ? `Wer bis ${lang(s.vb)} arbeitet, bekommt ${eur(teil)} mehr im Monat. Nach ${dauer(v.monate).replace(/(Jahre|Monate)/g, '$1n')} Rente ist der Rückstand aufgeholt.${v.alter > 1200 ? ' Das erleben nur sehr wenige.' : ''}` : 'Die spätere Rente ist nicht höher. Rein von der Rente her bringt das längere Arbeiten nichts.';
  const zeile = x => `${eur(s.rente)}${s.punkte && x.frueher ? ` − ${n(s.punkte, 2)} × 42,52 € × ${n(x.frueher / 12, 2)}` : ''}${x.monate ? `, davon ${n((1 - x.abzug) * 100, 2)} %` : ''} = ${eur(x.betrag)}`;
  $('formel').innerHTML = [['F, Rente früher', zeile(F)], ['S, Rente später', zeile(S)], ['M, Monate dazwischen', M], ['Formel: M × F ÷ (S − F)', v ? `${M} × ${eur(F.betrag)} ÷ ${eur(teil)} = ${n(v.monate)} Monate nach ${kurz(s.vb)}` : 'S − F ist 0, es gibt keinen Gleichstand']].map(([t, w]) => `<div><dt>${t}</dt><dd>${w}</dd></div>`).join('');

  kurve(r, regel, g);
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}

// Eingaben
for (const k of Object.keys(GRENZEN)) {
  $(k).addEventListener('input', () => {
    const w = parseFloat($(k).value), [min, max] = GRENZEN[k];
    if (!Number.isFinite(w) || w < min || w > max || GANZ.includes(k) && w % 1) return;
    s[k] = w; zeigen(k);
  });
  $(k).addEventListener('change', () => zeigen());
}
for (const [box, k] of [['startC', 'start'], ['abzugC', 'abzug']])
  $(box).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { s[k] = +b.dataset.w; zeigen(); } });
$('sz').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { const z = szen[b.dataset.i]; s.art = z.art; s.start = z.a; zeigen(); } });

// Beispiele und Dateien. In der Claude-Vorschau sind Downloads gesperrt, dort wird kopiert.
const vorschau = !!window.claude || window.top !== window;
const melden = t => { $('meldung').textContent = t; };
$('bsp').innerHTML = BEISPIELE.map((b, i) => `<div><button type="button" class="karte" data-i="${i}"><b>${b.name}</b><small>${b.text}</small></button>${vorschau ? '' : `<a href="beispiele/${b.datei}.json" download><small>Beispieldatei herunterladen</small></a>`}</div>`).join('');
$('bsp').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { uebernehmen(BEISPIELE[b.dataset.i].werte); zeigen(); melden(`Beispiel „${BEISPIELE[b.dataset.i].name}“ geladen. Das Ergebnis steht ganz oben.`); } });
if (vorschau) $('sichern').textContent = 'Werte kopieren';
$('sichern').addEventListener('click', async () => {
  const text = JSON.stringify({ app: 'rentenrechner', version: 1, name: 'Meine Werte', werte: s }, null, 2);
  if (vorschau) { try { await navigator.clipboard.writeText(text); melden('Kopiert. Als Textdatei mit der Endung .json gespeichert, kannst du die Werte wieder laden.'); } catch { melden('Kopieren hat nicht geklappt.'); } return; }
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.href = url; a.download = 'meine-rente.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  melden('Gespeichert als meine-rente.json.');
});
$('laden').addEventListener('click', () => $('dateiwahl').click());
$('dateiwahl').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    if (f.size > 100000) throw 0;
    if (!uebernehmen(JSON.parse(await f.text()).werte)) throw 0;
    zeigen(); melden('Datei geladen. Das Ergebnis steht ganz oben.');
  } catch { melden('Diese Datei passt nicht. Erwartet wird eine Datei aus diesem Rechner.'); }
  e.target.value = '';
});
$('neu').addEventListener('click', () => { s = { ...START }; zeigen(); melden('Alles zurückgesetzt.'); });

// Helfer
let h = {}, schritt = 0;
const radios = (name, liste, wert) => `<fieldset class="wahl">${liste.map(([w, t, k]) => `<label><input type="radio" name="${name}" value="${w}"${w === wert ? ' checked' : ''}><span>${t}${k ? `<small>${k}</small>` : ''}</span></label>`).join('')}</fieldset>`;
const zahlfeld = (id, label, wert, hilfe) => `<div class="f"><label for="${id}">${label}</label><input type="number" id="${id}" inputmode="numeric" step="any" value="${wert}"><small>${hilfe}</small></div>`;
const FRAGEN = [
  { t: 'Wann bist du geboren?', html: () => zahlfeld('hw', 'Geburtsjahr', h.jahr, 'Daraus ergibt sich dein reguläres Rentenalter.'), pruef: w => w >= 1959 && w <= 2008 && w % 1 === 0 ? (h.jahr = w, '') : 'Bitte ein Jahr von 1959 bis 2008 eingeben.' },
  { t: 'Wie hoch ist deine volle Rente?', html: () => zahlfeld('hw', 'Monatsrente in € brutto', h.rente, 'Schau in den Brief „Renteninformation“. Nimm den Betrag, den du bekommst, wenn du bis zur Regelaltersgrenze weiter einzahlst. Ohne Brief reicht eine Schätzung.'), pruef: w => w > 0 && w <= 20000 ? (h.rente = w, '') : 'Bitte einen Betrag über 0 € eingeben.' },
  { t: 'Was trifft auf dich zu?', html: () => radios('hw', [[0, 'Mindestens 35 Jahre versichert', 'Der Normalfall. Auch Ausbildung und Kindererziehung zählen mit.'], [1, 'Mindestens 45 Jahre versichert', 'Dann gehst du 2 Jahre früher ohne Abzug.'], [2, 'Schwerbehindert, GdB ab 50', 'Und mindestens 35 Jahre versichert.']], h.art), pruef: w => (h.art = w, '') },
  { t: 'Wie viel verdienst du?', html: () => zahlfeld('hw', 'Monatsgehalt in € brutto', h.brutto, 'Wer früher aufhört, dem fehlen auch die Rentenpunkte aus diesen Jahren. Mit 0 bleibt das außen vor.'), pruef: w => w >= 0 && w <= 100000 ? (h.brutto = w, h.punkte = punkteAusBrutto(w), '') : 'Bitte einen Betrag ab 0 € eingeben.' },
  { t: 'Wann möchtest du in Rente gehen?', html: () => { const l = startalter(h.jahr, h.art); return radios('hw', l.map(a => { const r = rente({ ...h, abzug: s.abzug }, a); return [a, `Mit ${lang(a)}${a === regelalter(h.jahr) ? ' (regulär)' : ''}`, `${eur(r.betrag)} im Monat${r.monate ? `, Abzug ${n(r.abzug * 100, 1)} %` : ', ohne Abzug'}`]; }), naechstes(l, h.start)); }, pruef: w => (h.start = w, '') }
];
function frage() {
  const f = FRAGEN[schritt];
  $('hNr').textContent = `Frage ${schritt + 1} von ${FRAGEN.length}`;
  $('hBalken').style.width = (schritt + 1) / FRAGEN.length * 100 + '%';
  $('hT').textContent = f.t; $('hInhalt').innerHTML = f.html(); $('hFehler').textContent = '';
  $('hZ').textContent = schritt ? 'Zurück' : 'Abbrechen';
  $('hW').textContent = schritt === FRAGEN.length - 1 ? 'Ergebnis zeigen' : 'Weiter';
  ($('hw') || $('hInhalt').querySelector(':checked'))?.focus();
}
$('helfer').addEventListener('click', () => { h = { ...s, brutto: Math.round(s.punkte * WERTE.durchschnitt / 12) }; schritt = 0; $('dlg').showModal(); frage(); });
$('hZ').addEventListener('click', () => { if (schritt) { schritt--; frage(); } else $('dlg').close(); });
$('hForm').addEventListener('submit', e => {
  e.preventDefault();
  const w = parseFloat(($('hw') || $('hInhalt').querySelector(':checked')).value);
  const fehler = Number.isFinite(w) ? FRAGEN[schritt].pruef(w) : 'Bitte eine Zahl eingeben.';
  if (fehler) { $('hFehler').textContent = fehler; return; }
  if (++schritt < FRAGEN.length) return frage();
  const { brutto, ...werte } = h;
  uebernehmen(werte); $('dlg').close(); zeigen(); scrollTo(0, 0);
});

const hot = window.claude?.hot; hot?.snapshot?.(() => s);
const los = d => { try { uebernehmen(JSON.parse(localStorage.getItem(KEY))); } catch {} uebernehmen(d); zeigen(); };
hot?.ready ? hot.ready(los) : los(hot?.data);
const ro = new ResizeObserver(() => { const R = regelalter(s.jahr), r = rente(s, s.start), regel = rente(s, R); kurve(r, regel, gleichstand(r, regel)); });
ro.observe($('kurve'));
}
