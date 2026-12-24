// Lebenszeit-Statistik. Quellen stehen auf der Website unter "Quellen".
// Überlebende von 100 Neugeborenen, Sterbetafel 2023/2025 (Statistisches Bundesamt)
const TAFEL = {
  alter: [60, 65, 70, 75, 80, 85, 90, 95, 100],
  m: [91.4, 86.4, 78.9, 68.8, 55.6, 38.8, 19.7, 5.4, 0.6],
  f: [95.1, 92.2, 87.8, 81.1, 70.9, 55.6, 33.8, 12.2, 2.0]
};
// Durchschnittlich erreichtes Alter, wenn man 65 geworden ist (18,0 und 21,1 weitere Jahre)
const SCHNITT = { m: 83.0, f: 86.1 };
// Jahre ab 65, in denen mehr als 1 km Gehen ganz ohne Einschränkung klappt
// (Deutscher Alterssurvey 2020/21, Nowossadeck u. a. 2024)
const FIT = { m: 12.5, f: 13.0 };

// Glatte, nie steigende Kurve durch die Tafelwerte (monotone kubische Interpolation)
function kurveDurch(xs, ys) {
  const n = xs.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return x => {
    let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, a = t * t, b = a * t;
    return (2 * b - 3 * a + 1) * ys[i] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * ys[i + 1] + (b - a) * h * m[i + 1];
  };
}
const TAFELKURVE = { m: kurveDurch(TAFEL.alter, TAFEL.m), f: kurveDurch(TAFEL.alter, TAFEL.f) };
const lebend = (g, a) => a >= 100 ? TAFELKURVE[g](100) * Math.exp(-0.5 * (a - 100)) : TAFELKURVE[g](a);

// Anteil (0 bis 1), der `bis` erlebt, wenn er `von` erreicht hat. g: 'm', 'f' oder 'b' (Mittelwert)
const erlebt = (g, von, bis) => bis <= von ? 1
  : g === 'b' ? (erlebt('m', von, bis) + erlebt('f', von, bis)) / 2
  : lebend(g, bis) / lebend(g, von);
const mittel = (o, g) => g === 'b' ? (o.m + o.f) / 2 : o[g];

if (typeof module !== 'undefined') module.exports = { TAFEL, SCHNITT, FIT, erlebt, mittel };
