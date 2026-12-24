// Schreibt die Beispieldateien neu
const fs = require('fs'), path = require('path');
for (const b of require('../beispiele.js'))
  fs.writeFileSync(path.join(__dirname, '../beispiele', b.datei + '.json'),
    JSON.stringify({ app: 'rentenrechner', version: 1, name: b.name, werte: b.werte }, null, 2) + '\n');
