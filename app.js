{
const $ = id => document.getElementById(id);
const START = { jahr: 1970, rente: 2000, art: 0, start: 780, abzug: 0.3, punkte: 0, zins: 0, alter: 85, va: 756, vb: 780, g: 'b', modus: 0, fein: 0, gr: 0 };
const GRENZEN = { jahr: [1959, 2008], rente: [0, 20000], art: [0, 2], start: [732, 804], abzug: [0, 2], punkte: [0, 2.5], zins: [0, 8], alter: [68, 100], va: [732, 804], vb: [732, 804], modus: [0, 1], fein: [0, 1], gr: [0, 2] };
const GANZ = ['jahr', 'art', 'start', 'alter', 'va', 'vb', 'modus', 'fein', 'gr'];
const FELDER = ['jahr', 'rente', 'abzug', 'punkte', 'zins', 'va', 'vb'];
const KEY = 'rentenrechner', ENDE = 1200;
const WER = { b: 'Menschen', m: 'Männern', f: 'Frauen' };
let s = { ...START }, szen = [], X = {};

// ---------- Texte und Zahlen ----------
const n = (x, d = 0) => x.toLocaleString('de-DE', { maximumFractionDigits: d });
const eur = x => n(Math.round(x)) + '\u00a0€';
const eins = m => (m / 12).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const kurz = m => { m = Math.round(m); return Math.floor(m / 12) + (m % 12 ? `\u00a0J. ${m % 12}\u00a0M.` : ''); };
const dauer = m => {
  m = Math.round(m);
  const j = Math.floor(m / 12), r = m % 12;
  return [j ? `${j} Jahr${j > 1 ? 'e' : ''}` : '', r ? `${r} Monat${r > 1 ? 'e' : ''}` : ''].filter(Boolean).join(' und ') || '0 Monate';
};
// Alter nach „mit“ oder „ab“: „65“ oder „66 Jahren und 4 Monaten“
const lang = m => Math.round(m) % 12 ? dauer(m).replace(/Jahre/, 'Jahren').replace(/Monate/, 'Monaten') : String(Math.round(m) / 12);

// Nur bekannte, gültige Werte übernehmen (Datei, Speicher, Beispiele)
function uebernehmen(o) {
  let zahl = 0;
  if (!o || typeof o !== 'object') return 0;
  for (const [k, [min, max]] of Object.entries(GRENZEN)) {
    const v = o[k];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max || GANZ.includes(k) && v % 1) continue;
    s[k] = v; zahl++;
  }
  if (['b', 'm', 'f'].includes(o.g)) s.g = o.g;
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
const vorsprung = (r, regel, m) => summe(r, m, s.zins, regel.alter) - summe(regel, m, s.zins, regel.alter);
const punkte = (von, bis, f) => { const a = []; for (let m = von; m < bis; m += 3) a.push([m, f(m)]); a.push([bis, f(bis)]); return a; };
const xTicks = (x, H, ab) => { let t = ''; for (let a = Math.ceil(ab / 120) * 10; a <= 100; a += 10) t += txt(x(a * 12), H - 6, a, a === 100 ? 'end' : 'middle'); return t; };

// ---------- Kurven ----------
const setzeStart = m => { m = Math.round(m); s.start = Math.max(X.von, Math.min(X.R, m)); zeigen(); };
const setzeAlter = a => { s.alter = Math.max(68, Math.min(100, Math.round(a))); zeigen(); };

const malStart = machKurve('kStart', {
  name: 'Startalter der Rente',
  stand: () => ({ min: X.von, max: X.R, wert: s.start, text: `mit ${lang(s.start)}, ${eur(X.r.betrag)} im Monat` }),
  taste: d => setzeStart(s.start + d),
  ziehen: m => setzeStart(naechstes([...X.wahl, Math.round(m)], m) === Math.round(m) && X.wahl.some(w => Math.abs(w - m) < 1.2) ? naechstes(X.wahl, m) : m),
  zeichnen(W, H) {
    const { von, R } = X, werte = [];
    for (let m = von; m <= R; m++) werte.push([m, rente(s, m).betrag]);
    const lo = Math.min(...werte.map(w => w[1])), hi = Math.max(...werte.map(w => w[1])), sp = hi - lo || hi * 0.2 || 1;
    const x = achse(von, R, 26, W - 26), y = achse(lo - sp * 0.12, hi, H - 48, 66);
    const p = werte.map(([m, w]) => [x(m), y(w)]), c = [x(s.start), y(X.r.betrag)], oben = y(X.regel.betrag);
    let g = `<path d="${pfad(p)}L${x(R)} ${oben}L${x(von)} ${oben}Z" fill="var(--orange)" opacity=".16"/>`;
    g += `<line x1="${x(von)}" x2="${x(R)}" y1="${oben}" y2="${oben}" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="2 5" stroke-linecap="round"/>`;
    g += `<path d="${pfad(p)}" fill="none" stroke="var(--blau)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    g += `<line x1="${c[0]}" x2="${c[0]}" y1="${oben}" y2="${H - 34}" stroke="var(--fein)" stroke-width="2"/>`;
    for (const a of X.wahl) if (a % 12 === 0 || X.wahl.length < 4) g += txt(x(a), H - 6, kurz(a), 'middle', a === s.start ? 'stark' : '');
    g += `<circle class="griff" cx="${c[0]}" cy="${c[1]}" r="14"/>`;
    return { svg: g, skala: x, blase: { x: c[0], y: oben - 12, wert: eur(X.r.betrag) } };
  }
});

const malGeld = machKurve('kGeld', {
  name: 'Alter, bis zu dem gezählt wird',
  stand: () => ({ min: 68, max: 100, wert: s.alter, text: $('geldA').textContent }),
  taste: d => setzeAlter(s.alter + Math.sign(d) * (Math.abs(d) > 1 ? 5 : 1)),
  ziehen: m => setzeAlter(m / 12),
  zeichnen(W, H) {
    const { r, regel, g } = X, am = s.alter * 12, x = achse(r.alter, ENDE, 12, W - 14);
    let svg = '', yb;
    if (s.modus) {
      const f = m => summe(r, m, s.zins, regel.alter), h = m => summe(regel, m, s.zins, regel.alter);
      const y = achse(0, Math.max(f(ENDE), h(ENDE)) || 1, H - 34, 76);
      svg += `<line x1="12" x2="${W - 14}" y1="${y(0)}" y2="${y(0)}" stroke="var(--fein)" stroke-width="2"/>`;
      svg += `<path d="${pfad(punkte(regel.alter, ENDE, h).map(([m, v]) => [x(m), y(v)]))}" fill="none" stroke="var(--soft)" stroke-width="3" stroke-linecap="round"/>`;
      svg += `<path d="${pfad(punkte(r.alter, ENDE, f).map(([m, v]) => [x(m), y(v)]))}" fill="none" stroke="var(--blau)" stroke-width="4" stroke-linecap="round"/>`;
      yb = y(f(am));
      svg += `<line x1="${x(am)}" x2="${x(am)}" y1="70" y2="${H - 30}" stroke="var(--grau)" stroke-width="2"/><circle cx="${x(am)}" cy="${y(h(am))}" r="6" fill="var(--soft)" stroke="var(--karte)" stroke-width="2"/>`;
      if (g && g.alter < ENDE) svg += `<circle cx="${x(g.alter)}" cy="${y(f(g.alter))}" r="7" fill="var(--karte)" stroke="var(--ink)" stroke-width="3"/>`;
      svg += `<circle class="griff" cx="${x(am)}" cy="${yb}" r="14"/>` + xTicks(x, H, r.alter);
      return { svg, skala: x, blase: { x: x(am), y: 60, wert: `${eur(f(am))}`, text: `Mit ${s.alter}, dein Weg` } };
    }
    const f = m => vorsprung(r, regel, m), p = punkte(r.alter, regel.alter, f).concat(punkte(regel.alter, ENDE, f));
    const hi = Math.max(1, ...p.map(q => q[1])), lo = Math.min(-hi * 0.18, ...p.map(q => q[1]));
    const y = achse(lo, hi, H - 34, 84), z = y(0), e = g ? Math.min(g.alter, ENDE) : ENDE;
    const fl = (a, b, farbe) => `<path d="${pfad(p.filter(q => q[0] >= a && q[0] <= b).map(([m, v]) => [x(m), y(v)]))}L${x(b)} ${z}L${x(a)} ${z}Z" fill="var(--${farbe})" opacity=".22"/>`;
    p.push([e, f(e)]); p.sort((a, b) => a[0] - b[0]);
    if (r.frueher) svg += fl(r.alter, e, 'blau') + (e < ENDE ? fl(e, ENDE, 'orange') : '');
    svg += `<line x1="12" x2="${W - 14}" y1="${z}" y2="${z}" stroke="var(--soft)" stroke-width="1.5"/>`;
    const li = (a, b, farbe) => `<path d="${pfad(p.filter(q => q[0] >= a && q[0] <= b).map(([m, v]) => [x(m), y(v)]))}" fill="none" stroke="var(--${farbe})" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    svg += li(r.alter, e, 'blau') + (e < ENDE ? li(e, ENDE, 'orange') : '');
    if (e < ENDE) svg += `<circle cx="${x(e)}" cy="${z}" r="7" fill="var(--karte)" stroke="var(--ink)" stroke-width="3"/>` + txt(Math.max(x(e) - 10, 150), z + 24, 'Gleichstand ' + eins(e), 'end', 'stark');
    yb = y(f(am));
    svg += `<line x1="${x(am)}" x2="${x(am)}" y1="70" y2="${H - 30}" stroke="var(--grau)" stroke-width="2"/><circle class="griff" cx="${x(am)}" cy="${yb}" r="14"/>` + xTicks(x, H, r.alter);
    const v = f(am);
    return { svg, skala: x, blase: { x: x(am), y: 60, wert: (Math.round(v) > 0 ? '+' : Math.round(v) < 0 ? '−' : '') + eur(Math.abs(v)), text: `Mit ${s.alter}` } };
  }
});

const malLeben = machKurve('kLeben', {
  name: 'Alter',
  stand: () => ({ min: 68, max: 100, wert: s.alter, text: $('lebenA').textContent }),
  taste: d => setzeAlter(s.alter + Math.sign(d) * (Math.abs(d) > 1 ? 5 : 1)),
  ziehen: m => setzeAlter(m / 12),
  zeichnen(W, H) {
    const { r, g } = X, am = s.alter * 12, x = achse(r.alter, ENDE, 12, W - 14), y = achse(0, 100, H - 34, 76);
    const f = m => erlebt(s.g, r.alter / 12, m / 12) * 100, p = punkte(r.alter, ENDE, f).map(([m, v]) => [x(m), y(v)]);
    let svg = `<path d="${pfad(p)}L${x(ENDE)} ${y(0)}L${x(r.alter)} ${y(0)}Z" fill="var(--blau)" opacity=".16"/>`;
    svg += `<line x1="12" x2="${W - 14}" y1="${y(50)}" y2="${y(50)}" stroke="var(--fein)" stroke-width="1.5"/>` + txt(14, y(50) + 18, '50 von 100', 'start');
    svg += `<line x1="12" x2="${W - 14}" y1="${y(0)}" y2="${y(0)}" stroke="var(--fein)" stroke-width="2"/>`;
    if (g && g.alter < ENDE) svg += `<line x1="${x(g.alter)}" x2="${x(g.alter)}" y1="${y(0)}" y2="${y(f(g.alter))}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/><circle cx="${x(g.alter)}" cy="${y(f(g.alter))}" r="7" fill="var(--karte)" stroke="var(--ink)" stroke-width="3"/>`;
    svg += `<path d="${pfad(p)}" fill="none" stroke="var(--blau)" stroke-width="4" stroke-linecap="round"/>`;
    svg += `<line x1="${x(am)}" x2="${x(am)}" y1="70" y2="${H - 30}" stroke="var(--grau)" stroke-width="2"/><circle class="griff" cx="${x(am)}" cy="${y(f(am))}" r="14"/>` + xTicks(x, H, r.alter);
    return { svg, skala: x, blase: { x: x(am), y: 60, wert: `${n(f(am))} von 100`, text: `Mit ${s.alter} leben noch` } };
  }
});

const malFaecher = machKurve('kFaecher', {
  name: 'Alter, alle Startalter im Vergleich',
  stand: () => ({ min: 68, max: 100, wert: s.alter, text: `Mit ${s.alter}` }),
  taste: d => setzeAlter(s.alter + Math.sign(d) * (Math.abs(d) > 1 ? 5 : 1)),
  ziehen(m, tippen, py) {
    if (!tippen || !X.fY) return setzeAlter(m / 12);
    const nah = X.faecher.map(k => [Math.abs(X.fY(vorsprung(k, X.regel, m)) - py), k.alter]).sort((a, b) => a[0] - b[0])[0];
    nah && nah[0] < 26 && m > X.von ? setzeStart(nah[1]) : setzeAlter(m / 12);
  },
  zeichnen(W, H) {
    const am = s.alter * 12, x = achse(X.von, ENDE, 12, W - 40);
    const linien = X.faecher.map(k => ({ k, p: punkte(k.alter, X.R, m => vorsprung(k, X.regel, m)).concat(punkte(X.R, ENDE, m => vorsprung(k, X.regel, m))) }));
    const alle = linien.flatMap(l => l.p.map(q => q[1])), y = X.fY = achse(Math.min(-1, ...alle), Math.max(1, ...alle), H - 34, 70);
    let svg = `<line x1="12" x2="${W - 40}" y1="${y(0)}" y2="${y(0)}" stroke="var(--soft)" stroke-width="1.5"/>`, letzte = [];
    for (const l of linien.sort((a, b) => (a.k.alter === s.start) - (b.k.alter === s.start))) {
      const an = l.k.alter === s.start;
      svg += `<path d="${pfad(l.p.map(([m, v]) => [x(m), y(v)]))}" fill="none" stroke="var(--${an ? 'blau' : 'grau'})" stroke-width="${an ? 4 : 2.5}" stroke-linecap="round" stroke-linejoin="round"/>`;
      letzte.push([y(l.p.at(-1)[1]), Math.floor(l.k.alter / 12) + (l.k.alter % 12 ? ',' + n(l.k.alter % 12 / 1.2) : ''), an]);
    }
    letzte.sort((a, b) => a[0] - b[0]).forEach((q, i, a) => { if (i) q[0] = Math.max(q[0], a[i - 1][0] + 17); svg += txt(W - 34, q[0] + 5, q[1], 'start', q[2] ? 'stark' : ''); });
    svg += `<line x1="${x(am)}" x2="${x(am)}" y1="58" y2="${H - 30}" stroke="var(--grau)" stroke-width="2"/>`;
    for (const l of linien) svg += `<circle cx="${x(am)}" cy="${y(vorsprung(l.k, X.regel, am))}" r="6" fill="var(--${l.k.alter === s.start ? 'blau' : 'soft'})" stroke="var(--karte)" stroke-width="2"/>`;
    svg += xTicks(x, H, X.von);
    return { svg, skala: x, blase: { x: x(am), y: 40, wert: `Mit ${s.alter}` } };
  }
});

// ---------- Alles anzeigen ----------
const fmtV = v => (Math.round(v) > 0 ? '+' : Math.round(v) < 0 ? '−' : '') + eur(Math.abs(v));
const mitFokus = (box, html) => { const i = [...box.children].indexOf(document.activeElement); box.innerHTML = html; if (i >= 0) box.children[Math.min(i, box.children.length - 1)]?.focus({ preventScroll: true }); };

function zeigen(ohne) {
  const R = regelalter(s.jahr), von = fruehestens(s.jahr, s.art), wahl = startalter();
  s.start = Math.min(R, Math.max(von, s.start));
  s.va = naechstes(wahl.slice(0, -1), s.va);
  s.vb = naechstes(wahl.filter(a => a > s.va), s.vb);
  const r = rente(s, s.start), regel = rente(s, R), g = gleichstand(r, regel, s.zins), weg = regel.betrag - r.betrag;
  X = { R, von, wahl, r, regel, g, faecher: wahl.filter(a => a < R).map(a => rente(s, a)), fY: X.fY };
  document.documentElement.dataset.gr = s.gr;

  for (const [id, liste] of [['va', wahl.slice(0, -1)], ['vb', wahl.filter(a => a > s.va)]]) $(id).innerHTML = liste.map(a => `<option value="${a}">${kurz(a)}</option>`).join('');
  for (const k of FELDER) if (k !== ohne) $(k).value = s[k];
  document.querySelectorAll('[data-feld]').forEach(b => [...b.children].forEach(k => k.setAttribute('aria-pressed', String(s[b.dataset.feld]) === k.value)));

  // Rechner
  $('startZ').textContent = s.start % 12 ? kurz(s.start) : s.start / 12;
  $('startZ').className = 'riesig' + (s.start % 12 ? ' lang' : '');
  $('startS').textContent = r.frueher ? `${dauer(r.frueher)} früher als regulär` : 'Das ist dein reguläres Rentenalter';
  $('frueher').disabled = s.start <= von; $('spaeter').disabled = s.start >= R;
  $('zRente').textContent = eur(r.betrag);
  $('zWeg').textContent = (Math.round(weg) ? '−' : '') + eur(weg);
  $('zWegS').textContent = Math.round(weg) ? `im Monat, lebenslang (${n(weg / regel.betrag * 100, 1)} %)` : 'kein Verlust';
  $('zZeit').textContent = r.frueher % 12 ? kurz(r.frueher) : `${r.frueher / 12} ${r.frueher === 12 ? 'Jahr' : 'Jahre'}`;
  $('artS').textContent = [`Früher geht es ab 63. Jeder Monat kostet ${n(s.abzug, 2)} %.`, `Ab ${lang(R - 24)} ohne Abzug. Wer noch früher geht, zahlt den vollen Abzug.`, `Mindestens 50 % Behinderung und 35 Jahre versichert. Ab ${lang(R - 24)} ohne Abzug, frühestens mit ${lang(R - 60)}.`][s.art];
  $('marke').textContent = $('marke').dataset.klein ? `Mit ${kurz(s.start)}: ${eur(r.betrag)}` : 'Früher in Rente';

  // Geld
  const spaet = g && g.alter > ENDE;
  $('geldH').textContent = !r.frueher ? 'Regulär in Rente. Kein Abzug.' : !g ? 'Früher gehen, nichts verlieren.' : spaet ? 'Im Plus, auch mit 100.' : `Im Plus, bis du ${Math.floor(g.alter / 12)} bist.`;
  $('geldS').innerHTML = !r.frueher ? 'Wähle oben ein früheres Alter, dann siehst du hier, wie sich das über die Jahre auswirkt.'
    : !g ? 'Du bekommst gleich viel im Monat und das auch noch länger. Der reguläre Start holt das nie auf.'
    : `Du bekommst zuerst ${dauer(r.frueher)} lang Rente, während andere noch warten. Dafür fehlen dir danach ${eur(weg)} im Monat. ${spaet ? 'Der Vorsprung hält trotzdem über den 100. Geburtstag hinaus.' : `Ausgeglichen ist das mit <b>${lang(g.alter)}</b>.`}`;
  const v = vorsprung(r, regel, s.alter * 12);
  $('geldA').innerHTML = Math.round(v) ? `Wirst du ${s.alter}, hast du insgesamt <b>${eur(Math.abs(v))} ${v > 0 ? 'mehr' : 'weniger'}</b> Rente bekommen als beim Start mit ${lang(R)}.` : `Wirst du ${s.alter}, hast du genauso viel Rente bekommen wie beim Start mit ${lang(R)}.`;
  $('geldL').innerHTML = s.modus ? `<span><i class="linie" style="background:var(--blau)"></i>Start mit ${kurz(s.start)}</span><span><i class="linie" style="background:var(--soft)"></i>Start mit ${kurz(R)}</span>` : '<span><i style="background:var(--blau)"></i>mehr als regulär</span><span><i style="background:var(--orange)"></i>weniger als regulär</span>';
  const zeile = q => `${eur(s.rente)}${s.punkte && q.frueher ? ` − ${n(s.punkte, 2)} Punkte × 42,52 € × ${n(q.frueher / 12, 2)} Jahre` : ''}${q.monate ? `, davon ${n((1 - q.abzug) * 100, 2)} %` : ''} = ${eur(q.betrag)}`;
  const formel = (F, S, w, titel) => [[titel[0], zeile(F)], [titel[1], zeile(S)], ['Monate früher × kleinere Rente ÷ Unterschied', w ? `${S.alter - F.alter} × ${eur(F.betrag)} ÷ ${eur(S.betrag - F.betrag)} = ${n((S.alter - F.alter) * F.betrag / (S.betrag - F.betrag))} Monate nach ${kurz(S.alter)}` : 'Kein Unterschied, also kein Gleichstand'], ...(w && s.zins ? [[`Mit ${n(s.zins, 2)} % Realzins`, `${n(w.monate)} Monate nach ${kurz(S.alter)}`]] : [])].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('formel').innerHTML = r.frueher ? formel(r, regel, g, [`Rente ab ${kurz(s.start)}`, `Rente ab ${kurz(R)}`]) : '';

  // Zeit
  const schnitt = mittel(SCHNITT, s.g) * 12, fit = (65 + mittel(FIT, s.g)) * 12, bisFit = a => Math.max(0, fit - a);
  $('zeitH').textContent = r.frueher ? `${dauer(r.frueher)} mehr Zeit für dich.` : 'So viel Zeit liegt vor dir.';
  $('zeitS').innerHTML = r.frueher ? `Rechnerisch bleiben dir <b>${eins(bisFit(s.start))} statt ${eins(bisFit(R))} Rentenjahre</b>, in denen man im Schnitt noch gut zu Fuß ist. ${Math.round(weg) ? `Dafür hast du ${eur(weg)} weniger im Monat.` : ''}` : `Ab ${lang(R)} bleiben im Schnitt ${eins(bisFit(R))} Jahre, in denen man noch gut zu Fuß ist.`;
  const reihe = a => {
    const teile = [[R > a && a !== R ? R - a : 0, 'f1'], [Math.max(0, fit - Math.max(a, R)), 'f2'], [schnitt - Math.max(fit, a), 'f3']], ges = schnitt - s.start;
    return `<div><p>Start mit ${lang(a)}</p><div class="b" role="img" aria-label="${eins(schnitt - a)} Rentenjahre, davon ${eins(bisFit(a))} gut zu Fuß">${a > s.start ? `<span class="leer" style="width:${(a - s.start) / ges * 100}%"></span>` : ''}${teile.filter(t => t[0] > 0).map(([m, k]) => `<span class="${k}" style="width:${m / ges * 100}%">${m / ges > 0.075 ? eins(m) : ''}</span>`).join('')}</div></div>`;
  };
  $('balken').innerHTML = reihe(s.start) + (r.frueher ? reihe(R) : '') + `<p class="klein" style="font-weight:400;margin:0">Alle Zahlen in Jahren, gerechnet bis zum Durchschnittsalter ${n(schnitt / 12, 1)}.</p>`;
  $('balkenL').firstElementChild.hidden = !r.frueher;
  const vonJ = s.start / 12, gl = g && !spaet ? Math.round(erlebt(s.g, vonJ, g.alter / 12) * 100) : 0;
  $('lebenH').textContent = g && !spaet ? `Von 100 ${WER[s.g]} erleben etwa ${gl} den Gleichstand.` : 'Wie viele werden wie alt?';
  const leb = Math.round(erlebt(s.g, vonJ, s.alter) * 100);
  $('lebenA').innerHTML = `Von 100 ${WER[s.g]}, die mit ${lang(s.start)} in Rente gehen, werden etwa <b>${leb}</b> mindestens ${s.alter} Jahre alt.${g && !spaet ? ` Für rund ${100 - gl} bringt der frühere Start am Ende mehr Rente, für rund ${gl} weniger. Das fehlende Gehalt ist nicht mitgezählt.` : ''}`;

  // Wege
  szen = [...wahl].reverse().map(a => { const k = rente(s, a); return { a, k, t: a === R ? 'Regulär' : `${dauer(R - a)} früher`, sum: summe(k, s.alter * 12, s.zins, R) }; });
  const mx = Math.max(...szen.map(z => z.sum));
  $('wegeS').innerHTML = `Rechts steht die Rente im Monat und darunter, was bis <b>${s.alter}</b> zusammenkommt. Tippe einen Weg an, um ihn zu übernehmen.`;
  mitFokus($('sz'), szen.map((z, i) => { const top = mx > 0 && z.sum === mx; return `<button type="button" data-i="${i}" aria-pressed="${s.start === z.a}"><i></i><b>${z.t}</b><b>${eur(z.k.betrag)}</b><small>mit ${kurz(z.a)}${z.k.monate ? `, Abzug ${n(z.k.abzug * 100, 1)} %` : ', ohne Abzug'}${top ? ', <span class="best">bringt am meisten</span>' : ''}</small><small class="${top ? 'best' : ''}">${eur(z.sum)}</small></button>`; }).join(''));
  $('altH').textContent = `Rentenalter für Jahrgang ${s.jahr}`;
  $('alt').innerHTML = [['Regulär', R], ['45 Jahre versichert, ohne Abzug', R - 24], ['35 Jahre versichert, frühestens mit Abzug', 756], ['Schwerbehindert, ohne Abzug', R - 24], ['Schwerbehindert, frühestens mit Abzug', R - 60]].map(([t, a]) => `<tr><td>${t}</td><td>${kurz(a)}</td></tr>`).join('');
  $('reform').textContent = s.jahr >= 1968 ? 'Laut Entwurf soll das Rentenalter ab Jahrgang 1968 mit der Lebenserwartung steigen. Die Rente nach 35 Jahren soll es erst ab 64 geben, und jeder Monat früher soll 0,4 % statt 0,3 % kosten. Beschlossen ist das nicht. Dieser Rechner nutzt das geltende Recht (Stand Dezember 2026).'
    : s.jahr >= 1965 ? 'Das reguläre Alter soll für deinen Jahrgang bei 67 bleiben. Wer nach dem 30. Juni 1965 geboren ist, soll aber bei Rentenbeginn ab Juli 2028 für jeden Monat früher 0,4 % statt 0,3 % zahlen. Beschlossen ist das nicht (Stand Dezember 2026).'
    : 'Für deinen Jahrgang lässt der Entwurf das reguläre Rentenalter unverändert (Stand Dezember 2026).';
  $('ausgl').innerHTML = r.monate ? `Um den Abzug von ${n(r.abzug * 100, 1)} % ganz auszugleichen, müsstest du ungefähr <b>${eur(Math.round(ausgleich(r) / 100) * 100)}</b> einzahlen (Werte für 2027). Dafür bekämst du ${eur(r.basis - r.betrag)} mehr im Monat.` : 'Bei deiner Auswahl gibt es keinen Abzug, den du ausgleichen müsstest.';

  // Experten
  $('faecherA').innerHTML = `Mit ${s.alter}: ` + X.faecher.map(k => `ab ${kurz(k.alter)} <b>${fmtV(vorsprung(k, regel, s.alter * 12))}</b>`).join(', ') + '.';
  X.tab = (s.fein ? Array.from({ length: R - von + 1 }, (_, i) => von + i) : wahl).map(a => { const k = rente(s, a), w = gleichstand(k, regel, s.zins); return { a, k, w, sum: summe(k, s.alter * 12, s.zins, R), p: w ? erlebt(s.g, a / 12, w.alter / 12) : null }; });
  $('tab').innerHTML = `<thead><tr><th>Start</th><th>Abzug</th><th>Rente</th><th>Gleichstand</th><th>erleben ihn</th><th>Summe bis ${s.alter}</th></tr></thead><tbody>${X.tab.map(t => `<tr${t.a === s.start ? ' aria-current="true"' : ''}><td>${kurz(t.a)}</td><td>${n(t.k.abzug * 100, 1)} %</td><td>${eur(t.k.betrag)}</td><td>${t.w ? eins(t.w.alter) : '–'}</td><td>${t.p === null ? '–' : t.p < 0.005 ? '< 1 %' : n(t.p * 100) + ' %'}</td><td>${eur(t.sum)}</td></tr>`).join('')}</tbody>`;
  const F = rente(s, s.va), S = rente(s, s.vb), w = gleichstand(F, S, s.zins);
  $('vErg').textContent = w ? `Rentiert sich ab ${eins(w.alter)} Jahren` : 'Rentiert sich nie';
  $('vText').textContent = w ? `Wer erst mit ${lang(s.vb)} geht, bekommt ${eur(S.betrag - F.betrag)} mehr im Monat. Von 100 ${WER[s.g]} erleben etwa ${Math.round(erlebt(s.g, s.va / 12, w.alter / 12) * 100)} diesen Punkt.` : 'Die spätere Rente holt den Rückstand rein rechnerisch nie auf.';
  $('vFormel').innerHTML = formel(F, S, w, [`Rente ab ${kurz(s.va)}`, `Rente ab ${kurz(s.vb)}`]);

  [...$('bsp').querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', Object.entries(BEISPIELE[i].werte).every(([k, q]) => s[k] === q)));
  malStart(); malGeld(); malLeben(); malFaecher();
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}

// ---------- Eingaben ----------
for (const k of FELDER) {
  $(k).addEventListener('input', () => {
    const w = parseFloat($(k).value), [min, max] = GRENZEN[k];
    if (!Number.isFinite(w) || w < min || w > max || GANZ.includes(k) && w % 1) return;
    s[k] = w; zeigen(k);
  });
  $(k).addEventListener('change', () => zeigen());
}
document.querySelectorAll('[data-feld]').forEach(b => b.addEventListener('click', e => {
  const k = e.target.closest('button'); if (!k) return;
  s[b.dataset.feld] = b.dataset.feld === 'g' ? k.value : +k.value; zeigen();
}));
document.querySelectorAll('[data-schritt]').forEach(b => b.addEventListener('click', () => {
  const [k, d] = b.dataset.schritt.split(':'), [min, max] = GRENZEN[k];
  s[k] = Math.max(min, Math.min(max, s[k] + +d)); zeigen();
}));
$('frueher').addEventListener('click', () => setzeStart(Math.max(...X.wahl.filter(a => a < s.start))));
$('spaeter').addEventListener('click', () => setzeStart(Math.min(...X.wahl.filter(a => a > s.start))));
$('sz').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { setzeStart(szen[b.dataset.i].a); } });
$('schrift').addEventListener('click', () => { s.gr = (s.gr + 1) % 3; zeigen(); });
new IntersectionObserver(([e]) => { const m = $('marke'); if (e.isIntersecting || e.boundingClientRect.top > 0) delete m.dataset.klein; else m.dataset.klein = 1; if (X.r) m.textContent = m.dataset.klein ? `Mit ${kurz(s.start)}: ${eur(X.r.betrag)}` : 'Früher in Rente'; }, { rootMargin: '-70px 0px 0px' }).observe($('rechner'));

// ---------- Beispiele, Dateien, Drucken ----------
// In der Claude-Vorschau sind Downloads und Drucken gesperrt, dort wird kopiert.
const vorschau = !!window.claude || window.top !== window;
const melden = (t, id = 'meldung2') => { $(id).textContent = t; };
$('bsp').innerHTML = BEISPIELE.map((b, i) => `<div><button type="button" data-i="${i}"><b>${b.name}</b><span>${b.text}</span><em>${eur(rente(b.werte, b.werte.start).betrag)} mit ${kurz(b.werte.start)}</em></button>${vorschau ? '' : `<a href="beispiele/${b.datei}.json" download>Als Datei laden</a>`}</div>`).join('');
$('bsp').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; uebernehmen({ ...BEISPIELE[b.dataset.i].werte, zins: 0 }); zeigen(); $('rechner').scrollIntoView({ block: 'start' }); melden(`„${BEISPIELE[b.dataset.i].name}“ ist geladen.`, 'meldung'); });
async function ausgeben(text, name, typ) {
  if (vorschau) { try { await navigator.clipboard.writeText(text); melden('Kopiert. Du kannst es jetzt irgendwo einfügen.'); return 'Kopiert'; } catch { melden('Kopieren hat nicht geklappt.'); return 'Fehler'; } }
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: typ }));
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  melden(`Gespeichert als ${name}.`); return 'Gespeichert';
}
if (vorschau) { $('sichern').textContent = 'Werte kopieren'; $('csv').textContent = 'Tabelle kopieren (CSV)'; $('drucken').hidden = true; }
$('sichern').addEventListener('click', () => ausgeben(JSON.stringify({ app: 'rentenrechner', version: 1, name: 'Meine Werte', werte: s }, null, 2), 'meine-rente.json', 'application/json'));
$('csv').addEventListener('click', async () => {
  const z = (x, d) => x.toFixed(d).replace('.', ','), alt = $('csv').textContent;
  const t = [['Start Jahre', 'Start Monate', 'Abzug %', 'Rente €', 'Gleichstand Alter', 'erleben Gleichstand %', `Summe bis ${s.alter} €`], ...X.tab.map(q => [Math.floor(q.a / 12), q.a % 12, z(q.k.abzug * 100, 1), z(q.k.betrag, 2), q.w ? z(q.w.alter / 12, 2) : '', q.p === null ? '' : z(q.p * 100, 1), z(q.sum, 0)])].map(q => q.join(';')).join('\r\n');
  $('csv').textContent = await ausgeben('\ufeff' + t, 'rentenalter.csv', 'text/csv'); setTimeout(() => { $('csv').textContent = alt; }, 1800);
});
$('drucken').addEventListener('click', () => print());
$('laden').addEventListener('click', () => $('dateiwahl').click());
$('dateiwahl').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    if (f.size > 100000) throw 0;
    if (!uebernehmen(JSON.parse(await f.text()).werte)) throw 0;
    zeigen(); melden('Datei geladen.');
  } catch { melden('Diese Datei passt nicht. Erwartet wird eine Datei aus diesem Rechner.'); }
  e.target.value = '';
});
$('neu').addEventListener('click', () => { s = { ...START, gr: s.gr }; zeigen(); melden('Alles zurückgesetzt.'); });

// ---------- Helfer ----------
let h = {}, schritt = 0;
const radios = (liste, wert) => `<fieldset class="wahl">${liste.map(([w, t, k]) => `<label><input type="radio" name="hw" value="${w}"${w === wert ? ' checked' : ''}><span>${t}${k ? `<small>${k}</small>` : ''}</span></label>`).join('')}</fieldset>`;
const zahlfeld = (label, wert, hilfe) => `<div class="feld"><label for="hw">${label}</label><input type="number" id="hw" inputmode="numeric" step="any" value="${wert}"><p class="klein">${hilfe}</p></div>`;
const FRAGEN = [
  { t: 'Wann bist du geboren?', html: () => zahlfeld('Geburtsjahr', h.jahr, 'Daraus ergibt sich dein reguläres Rentenalter.'), pruef: w => w >= 1959 && w <= 2008 && w % 1 === 0 ? (h.jahr = w, '') : 'Bitte ein Jahr von 1959 bis 2008 eingeben.' },
  { t: 'Wie hoch ist deine volle Rente?', html: () => zahlfeld('Rente im Monat, € brutto', h.rente, 'Steht im Brief „Renteninformation“: der Betrag, wenn du bis zur Regelaltersgrenze weiter einzahlst. Eine Schätzung reicht.'), pruef: w => w > 0 && w <= 20000 ? (h.rente = w, '') : 'Bitte einen Betrag über 0 € eingeben.' },
  { t: 'Was trifft auf dich zu?', html: () => radios([[0, 'Mindestens 35 Jahre versichert', 'Der Normalfall. Auch Ausbildung und Kindererziehung zählen mit.'], [1, 'Mindestens 45 Jahre versichert', 'Dann gehst du 2 Jahre früher ohne Abzug.'], [2, 'Schwerbehindert', 'Mindestens 50 % und 35 Jahre versichert.']], h.art), pruef: w => (h.art = w, '') },
  { t: 'Was verdienst du im Monat?', html: () => zahlfeld('Gehalt, € brutto', h.brutto, 'Wer früher aufhört, sammelt in diesen Jahren keine Rentenpunkte mehr. Mit 0 bleibt das außen vor.'), pruef: w => w >= 0 && w <= 100000 ? (h.brutto = w, h.punkte = punkteAusBrutto(w), '') : 'Bitte einen Betrag ab 0 € eingeben.' },
  { t: 'Wann möchtest du gehen?', html: () => { const l = startalter(h.jahr, h.art); return radios(l.map(a => { const r = rente({ ...h, abzug: s.abzug }, a); return [a, `Mit ${lang(a)}${a === regelalter(h.jahr) ? ' (regulär)' : ''}`, `${eur(r.betrag)} im Monat${r.monate ? `, Abzug ${n(r.abzug * 100, 1)} %` : ', ohne Abzug'}`]; }), naechstes(l, h.start)); }, pruef: w => (h.start = w, '') }
];
const feldJetzt = () => $('hw') || $('hInhalt').querySelector(':checked');
function frage() {
  const f = FRAGEN[schritt];
  $('hNr').textContent = `Frage ${schritt + 1} von ${FRAGEN.length}`;
  $('hBalken').style.width = (schritt + 1) / FRAGEN.length * 100 + '%';
  $('hT').textContent = f.t; $('hInhalt').innerHTML = f.html(); $('hFehler').textContent = '';
  $('hZ').textContent = schritt ? 'Zurück' : 'Abbrechen';
  $('hW').textContent = schritt === FRAGEN.length - 1 ? 'Ergebnis zeigen' : 'Weiter';
  feldJetzt()?.focus(); $('hw')?.select();
}
document.querySelectorAll('[data-helfer]').forEach(b => b.addEventListener('click', () => { h = { ...s, brutto: Math.round(s.punkte * WERTE.durchschnitt / 12) }; schritt = 0; $('dlg').showModal(); frage(); }));
$('hZ').addEventListener('click', () => { if (schritt) { schritt--; frage(); } else $('dlg').close(); });
$('hForm').addEventListener('submit', e => {
  e.preventDefault();
  const w = parseFloat(feldJetzt().value), fehler = Number.isFinite(w) ? FRAGEN[schritt].pruef(w) : 'Bitte eine Zahl eingeben.';
  if (fehler) { $('hFehler').textContent = fehler; return; }
  if (++schritt < FRAGEN.length) return frage();
  const { brutto, ...werte } = h;
  uebernehmen(werte); $('dlg').close(); zeigen(); $('rechner').scrollIntoView({ block: 'start' });
});

const hot = window.claude?.hot; hot?.snapshot?.(() => s);
const los = d => { try { uebernehmen(JSON.parse(localStorage.getItem(KEY))); } catch {} uebernehmen(d); zeigen(); };
hot?.ready ? hot.ready(los) : los(hot?.data);
}
