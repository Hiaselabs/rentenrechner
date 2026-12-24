// Reine Rechenlogik ohne Oberfläche. Alle Alter und Zeiträume in Monaten.
// Rechtsstand Dezember 2026, Werte bei Änderungen nur hier anpassen.
const WERTE = {
  rentenwert: 42.52,          // € je Entgeltpunkt, 1.7.2026 bis 30.6.2027
  durchschnitt: 53452,        // vorläufiges Durchschnittsentgelt 2027
  beitragssatz: 0.186,        // Beitragssatz der Rentenversicherung
  grenzeMonat: 8850,          // Beitragsbemessungsgrenze 2027, € im Monat
  abzugHeute: 0.3,            // % je Monat, § 77 SGB VI
  abzugEntwurf: 0.4           // % je Monat, Reformentwurf, nicht beschlossen
};
// Rentenart: 0 = 35 Jahre versichert, 1 = 45 Jahre versichert, 2 = schwerbehindert
const FREI = 24;              // so viel früher geht es bei Art 1 und 2 ohne Abzug

// Regelaltersgrenze: Jahrgang 1959 bis 1963 je 2 Monate mehr, ab 1964 fest 67
const regelalter = jahr => jahr >= 1964 ? 804 : 792 + (jahr - 1958) * 2;
const fruehestens = (jahr, art) => art === 2 ? regelalter(jahr) - 60 : 756;

// Monate, für die abgezogen wird. Mit 45 Jahren sind genau 2 Jahre frei;
// wer noch früher geht, fällt auf die 35-Jahre-Regel mit vollem Abzug zurück.
function abzugsmonate(frueher, art) {
  if (art === 1) return frueher <= FREI ? 0 : frueher;
  if (art === 2) return Math.max(0, frueher - FREI);
  return frueher;
}

// Rente bei Start im Alter `alter`
function rente(s, alter, art = s.art) {
  const regel = regelalter(s.jahr), frueher = regel - alter;
  const monate = abzugsmonate(frueher, art);
  const abzug = Math.min(1, s.abzug / 100 * monate);
  const basis = Math.max(0, s.rente - s.punkte * WERTE.rentenwert * frueher / 12);
  return { alter, frueher, monate, abzug, basis, betrag: basis * (1 - abzug) };
}

// Alter, ab dem der spätere Start insgesamt mehr gebracht hat: M × F ÷ (S − F).
// zins: Realzins in % pro Jahr, mit dem früher erhaltenes Geld weiterarbeitet (0 = einfache Summe).
function gleichstand(frueh, spaet, zins = 0) {
  const mehr = spaet.betrag - frueh.betrag, M = spaet.alter - frueh.alter;
  if (mehr < 0.005 || M <= 0) return null;
  let monate = M * frueh.betrag / mehr;
  if (zins) {
    const k = Math.log(1 + zins / 100) / 12, rest = (spaet.betrag - frueh.betrag * Math.exp(k * M)) / mehr;
    if (rest <= 0) return null;
    monate = -Math.log(rest) / k;
  }
  return { monate, alter: spaet.alter + monate };
}

// Summe aller Renten bis zu einem Alter, bei Zins bewertet zum Zeitpunkt `bezug`
function summe(r, bis, zins = 0, bezug = r.alter) {
  if (bis <= r.alter) return 0;
  if (!zins) return r.betrag * (bis - r.alter);
  const k = Math.log(1 + zins / 100) / 12;
  return r.betrag * (Math.exp(-k * (r.alter - bezug)) - Math.exp(-k * (bis - bezug))) / k;
}

// Einmalzahlung, die den Abzug ausgleicht (§ 187a SGB VI): verlorene Punkte × Preis ÷ Zugangsfaktor
const ausgleich = r => r.basis * r.abzug / WERTE.rentenwert * WERTE.durchschnitt * WERTE.beitragssatz / (1 - r.abzug);

// Rentenpunkte pro Jahr aus dem Monatsbrutto
const punkteAusBrutto = brutto =>
  Math.round(Math.min(brutto, WERTE.grenzeMonat) * 12 / WERTE.durchschnitt * 100) / 100;

if (typeof module !== 'undefined')
  module.exports = { WERTE, regelalter, fruehestens, abzugsmonate, rente, gleichstand, summe, ausgleich, punkteAusBrutto };
