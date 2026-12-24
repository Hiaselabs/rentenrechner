// Start: node test/test.js
const a = require('assert'), fs = require('fs'), path = require('path');
const R = require('../rechner.js'), B = require('../beispiele.js');
const s = { jahr: 1970, rente: 2000, art: 0, abzug: 0.3, punkte: 0 };
const nah = (x, y, d = 0.01) => a(Math.abs(x - y) < d, `${x} statt ${y}`);
a.equal(R.regelalter(1960), 66 * 12 + 4);
a.equal(R.regelalter(1963), 66 * 12 + 10);
a.equal(R.regelalter(1964), 804);
nah(R.rente(s, 756).abzug, 0.144);                      // höchster Abzug
nah(R.rente({ ...s, art: 2 }, 744).abzug, 0.108);       // schwerbehindert
nah(R.rente({ ...s, art: 1 }, 780).abzug, 0);           // 45 Jahre mit 65
nah(R.rente({ ...s, art: 1 }, 779).abzug, 0.075);       // 45 Jahre, zu früh
nah(R.gleichstand(R.rente(s, 756), R.rente(s, 780)).monate, 285.33);
const sb = { ...s, art: 2 };
nah(R.gleichstand(R.rente(sb, 756), R.rente(sb, 780)).monate, 309.33);
a.equal(R.gleichstand(R.rente({ ...s, art: 1 }, 780), R.rente({ ...s, art: 1 }, 804)), null);
const g = R.gleichstand(R.rente(s, 756), R.rente(s, 804)); // beide Summen am Gleichstand gleich
nah(R.summe(R.rente(s, 756), g.alter), R.summe(R.rente(s, 804), g.alter));
nah(R.punkteAusBrutto(53452 / 12), 1);
nah(R.punkteAusBrutto(20000), 1.99);
for (const b of B) {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, '../beispiele', b.datei + '.json')));
  a.deepEqual(d.werte, b.werte);
  a(b.werte.start >= R.fruehestens(b.werte.jahr, b.werte.art) && b.werte.start <= R.regelalter(b.werte.jahr));
}
console.log('Alle Tests bestanden');
