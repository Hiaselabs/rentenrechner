// Reine Rechenlogik ohne Oberfläche. Alle Alter und Zeiträume in Monaten.
// Rechtsstand Dezember 2026, Werte bei Änderungen nur hier anpassen.
const WERTE = {
  rentenwert: 42.52,          // € je Entgeltpunkt, 1.7.2026 bis 30.6.2027
  durchschnitt: 53452,        // vorläufiges Durchschnittsentgelt 2027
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

// Alter, ab dem der spätere Start insgesamt mehr gebracht hat: M × F ÷ (S − F)
function gleichstand(frueh, spaet) {
  const mehr = spaet.betrag - frueh.betrag;
  if (mehr < 0.005 || spaet.alter <= frueh.alter) return null;
  const monate = (spaet.alter - frueh.alter) * frueh.betrag / mehr;
  return { monate, alter: spaet.alter + monate };
}

// Summe aller Renten bis zu einem Alter
const summe = (r, bis) => r.betrag * Math.max(0, bis - r.alter);

// Rentenpunkte pro Jahr aus dem Monatsbrutto
const punkteAusBrutto = brutto =>
  Math.round(Math.min(brutto, WERTE.grenzeMonat) * 12 / WERTE.durchschnitt * 100) / 100;

if (typeof module !== 'undefined')
  module.exports = { WERTE, regelalter, fruehestens, abzugsmonate, rente, gleichstand, summe, punkteAusBrutto };
