# Früher in Rente

<img src="icon.svg" width="72" alt="Logo">

Zieh am Punkt und sieh sofort, was dir bleibt: ein Rentenrechner mit Kurven zum Anfassen, in großer Schrift und einfacher Sprache.

**Website:** https://hiaselabs.github.io/rentenrechner/

## Was er kann

- **Rechner:** Startalter ziehen, Rente und Abzug sofort sehen, auf den Monat genau
- **Geld:** Kurve mit dem Gleichstand, also dem Alter, ab dem sich ein späterer Start rentiert
- **Zeit:** Lebenserwartung, fitte Jahre und wie viele von 100 den Gleichstand erleben, mit Quellen
- **Helfer:** fünf kurze Fragen
- **Für Experten:** Abzug, Rentenpunkte und Realzins einstellen, alle Startalter als Kurven, Tabelle mit CSV-Ausgabe, Formeln
- **Beispiele:** sechs erfundene Personen, auch als Dateien in [`beispiele/`](beispiele)

## Formel

Gleichstand in Monaten nach dem späteren Start = M × F ÷ (S − F)

- M: Monate zwischen den beiden Startaltern
- F: Rente beim früheren Start
- S: Rente beim späteren Start

Rente = (volle Rente − fehlende Punkte × Rentenwert) × (1 − 0,003 × Monate mit Abzug)

## Aufbau

| Datei | Inhalt |
|---|---|
| `rechner.js` | Rentenformeln und gesetzliche Werte |
| `leben.js` | Lebenszeit-Statistik |
| `kurven.js` | Kurven zum Ziehen, ohne fremde Bibliotheken |
| `app.js` | Oberfläche |

`index.html` im Browser öffnen genügt. Tests: `node test/test.js`

Der Rentenwert ändert sich jedes Jahr zum 1. Juli, das Durchschnittsentgelt zum 1. Januar. Beides steht oben in `rechner.js` (Stand Dezember 2026), zwei der Werte auch als Text in `index.html` und `app.js`.

## Hinweise

Schätzung, keine Rentenberatung. Steuern, Krankenversicherung und entgangenes Gehalt sind nicht eingerechnet. Verbindlich ist nur die Deutsche Rentenversicherung.

Alle Eingaben bleiben im Browser. Die Schrift Inter liegt unter der SIL Open Font License bei (`schrift/`).
