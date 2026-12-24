// Erfundene Beispiele. Jedes liegt auch als Datei in beispiele/ (erzeugt mit: node test/dateien.js)
const BEISPIELE = [
  { datei: 'handwerker-45-jahre', name: 'Handwerker, 45 Jahre gearbeitet', text: 'Geht mit 65 ohne Abzug', werte: { jahr: 1966, rente: 1700, art: 1, start: 780, abzug: 0.3, punkte: 0.9 } },
  { datei: 'buero-mit-63', name: 'Büro, so früh wie möglich', text: 'Geht mit 63 und voller Kürzung', werte: { jahr: 1967, rente: 2000, art: 0, start: 756, abzug: 0.3, punkte: 1.1 } },
  { datei: 'teilzeit-ein-jahr', name: 'Teilzeit, 1 Jahr früher', text: 'Kleine Rente, kurzer Vorsprung', werte: { jahr: 1965, rente: 1100, art: 0, start: 792, abzug: 0.3, punkte: 0.5 } },
  { datei: 'schwerbehindert-mit-62', name: 'Mit Schwerbehinderung', text: 'Geht mit 62, nur 3 Jahre mit Abzug', werte: { jahr: 1967, rente: 1500, art: 2, start: 744, abzug: 0.3, punkte: 0.8 } },
  { datei: 'jahrgang-1963', name: 'Jahrgang 1963', text: 'Reguläres Alter liegt noch unter 67', werte: { jahr: 1963, rente: 1800, art: 0, start: 768, abzug: 0.3, punkte: 1 } },
  { datei: 'reform-entwurf', name: 'Mit dem Reformentwurf', text: '0,4 % statt 0,3 % pro Monat', werte: { jahr: 1972, rente: 2000, art: 0, start: 768, abzug: 0.4, punkte: 1 } }
];
if (typeof module !== 'undefined') module.exports = BEISPIELE;
