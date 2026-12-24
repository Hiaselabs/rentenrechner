// Kleine Kurven-Bibliothek: zeichnen, ziehen, Sprechblase. Ohne Fremdcode.
// machKurve(id, { name, zeichnen(g), ziehen(x-Wert, tippen, y-Pixel), taste(richtung, schritt), stand() })
function machKurve(id, o) {
  const box = document.getElementById(id);
  box.innerHTML = '<svg aria-hidden="true"></svg><div class="blase"></div>';
  const [svg, blase] = box.children;
  Object.entries({ tabindex: 0, role: 'slider', 'aria-label': o.name }).forEach(([k, v]) => box.setAttribute(k, v));
  let skala = null, aktiv = false;
  const neu = () => {
    const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
    const r = o.zeichnen(W, H); skala = r.skala; svg.innerHTML = r.svg;
    blase.textContent = r.blase.wert;
    if (r.blase.text) { const t = document.createElement('small'); t.textContent = r.blase.text; blase.prepend(t); }
    const b = blase.offsetWidth, x = Math.max(0, Math.min(W - b, r.blase.x - b / 2));
    blase.style.transform = `translate(${x}px,${Math.max(0, r.blase.y - blase.offsetHeight)}px)`;
    const a = o.stand();
    for (const [k, v] of [['min', a.min], ['max', a.max], ['now', a.wert], ['text', a.text]]) box.setAttribute('aria-value' + k, v);
  };
  const zu = (e, tippen) => { const r = box.getBoundingClientRect(); if (skala) o.ziehen(skala.zurueck(e.clientX - r.left), tippen, e.clientY - r.top); };
  let von = null;
  box.addEventListener('pointerdown', e => { if (e.button) return; aktiv = true; von = [e.clientX, e.clientY]; try { box.setPointerCapture(e.pointerId); } catch {} if (e.pointerType === 'mouse') zu(e, false); });
  box.addEventListener('pointermove', e => { if (aktiv && Math.abs(e.clientX - von[0]) > 3) zu(e, false); });
  box.addEventListener('pointerup', e => { if (aktiv && Math.hypot(e.clientX - von[0], e.clientY - von[1]) < 6) zu(e, true); aktiv = false; });
  box.addEventListener('pointercancel', () => { aktiv = false; });
  box.addEventListener('keydown', e => {
    const r = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -12, PageUp: 12 }[e.key];
    if (r) { e.preventDefault(); o.taste(r); }
  });
  new ResizeObserver(neu).observe(box);
  return neu;
}
// Lineare Achse mit Rückweg
const achse = (a, b, p, q) => { const f = v => p + (v - a) / (b - a || 1) * (q - p); f.zurueck = x => a + (x - p) / (q - p) * (b - a); return f; };
const pfad = pkt => pkt.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join('');
const txt = (x, y, t, anker = 'middle', k = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anker}" class="${k}">${t}</text>`;
