# Früher in Rente

<img src="icon.svg" width="72" alt="Logo">

Rechner für die Frage: Was kostet es, früher in Rente zu gehen, und ab welchem Alter rentiert sich längeres Arbeiten?

**Website:** https://hiaselabs.github.io/rentenrechner/

## Was er kann

- **Helfer** mit fünf kurzen Fragen
- **Rentenalter** nach Geburtsjahr (ab Jahrgang 1959), auch für 45 Versicherungsjahre und Schwerbehinderung
- **Szenarien** im Vergleich, mit der gesamten Rente bis zu einem Alter deiner Wahl
- **Zwei Startalter vergleichen** und sehen, ab wann sich das spätere rentiert
- **Beispieldateien** in [`beispiele/`](beispiele), eigene Werte lassen sich speichern und laden

## Formel

Monate nach dem späteren Start = M × F ÷ (S − F)

- M: Monate zwischen den beiden Startaltern
- F: Rente beim früheren Start
- S: Rente beim späteren Start

Rente = (volle Rente − fehlende Punkte × Rentenwert) × (1 − 0,003 × Monate mit Abzug)

## Selbst starten

`index.html` im Browser öffnen, mehr braucht es nicht. Tests: `node test/test.js`

Gesetzliche Werte stehen oben in `rechner.js` (Stand Dezember 2026). Der Rentenwert ändert sich jedes Jahr zum 1. Juli, das Durchschnittsentgelt zum 1. Januar.

## Hinweise

Schätzung, keine Rentenberatung. Rentenerhöhungen, Steuern, Krankenversicherung und entgangenes Gehalt sind nicht eingerechnet. Verbindlich ist nur die Deutsche Rentenversicherung.

Alle Eingaben bleiben im Browser. Die Schrift Red Hat liegt unter der SIL Open Font License bei (`schrift/`).
