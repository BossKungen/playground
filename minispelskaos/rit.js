// =====================================================================
//  RITVERKTYG, FIGURER OCH LJUD som alla minispelen använder
//  Spelen ritas alltid på en yta som är 1280 × 720, oavsett skärm.
// =====================================================================
const BREDD = 1280, HOJD = 720;
const FARGER = [
  { namn: "green",  farg: "#4fd8a4" },
  { namn: "pink",   farg: "#ff86a6" },
  { namn: "blue",   farg: "#5fb0ff" },
  { namn: "yellow", farg: "#ffbe3d" },
  { namn: "purple", farg: "#bda4ff" },
  { namn: "beige",  farg: "#eac7a4" },
];
const TYPSNITT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, -apple-system, "Segoe UI", sans-serif';

const duk = document.getElementById("spel"), ctx = duk.getContext("2d");
function passaDuken() {
  const r = duk.getBoundingClientRect(), skarpa = Math.min(2, window.devicePixelRatio || 1);
  duk.width = Math.max(640, Math.round(r.width * skarpa));
  duk.height = Math.round(duk.width * HOJD / BREDD);
}
addEventListener("resize", passaDuken);
passaDuken();

const BILD = {};
function ladda(namn) { const b = new Image(); b.src = "grafik/" + namn + ".png"; BILD[namn] = b; }
for (const f of FARGER) for (const t of ["front", "idle", "walk_a", "walk_b", "hit"]) ladda(`character_${f.namn}_${t}`);
ladda("coin_gold"); ladda("star");

const rit = {
  bakgrund(farg) { ctx.fillStyle = farg; ctx.fillRect(0, 0, BREDD, HOJD); },
  text(t, x, y, storlek, farg = "#fff", just = "center", tjock = 900, maxBredd) {
    ctx.font = `${tjock} ${storlek}px ${TYPSNITT}`;
    ctx.textAlign = just;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = farg;
    ctx.fillText(t, x, y, maxBredd);
  },
  // text som syns mot vilken bakgrund som helst
  kanttext(t, x, y, storlek, farg = "#fff", just = "center") {
    ctx.font = `900 ${storlek}px ${TYPSNITT}`;
    ctx.textAlign = just;
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(3, storlek / 5);
    ctx.strokeStyle = "rgba(20, 12, 50, 0.85)";
    ctx.strokeText(t, x, y);
    ctx.fillStyle = farg;
    ctx.fillText(t, x, y);
  },
  ruta(x, y, b, h, radie, farg) {
    ctx.beginPath(); ctx.roundRect(x, y, b, h, radie);
    ctx.fillStyle = farg; ctx.fill();
  },
  cirkel(x, y, r, farg) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); ctx.fillStyle = farg; ctx.fill(); },
  // figuren står med fötterna i (x, y)
  figur(s, x, y, storlek, bild = "front", vand = false) {
    ctx.save();
    ctx.translate(x, y);
    if (vand) ctx.scale(-1, 1);
    ctx.drawImage(BILD[`character_${FARGER[s.nr].namn}_${bild}`], -storlek / 2, -storlek * 0.965, storlek, storlek);
    ctx.restore();
  },
};

const klamp = (v, a, b) => Math.max(a, Math.min(b, v));
const slump = (a, b) => a + Math.random() * (b - a);
const valj = (lista) => lista[Math.floor(Math.random() * lista.length)];
const svTal = (v, decimaler) => v.toFixed(decimaler).replace(".", ",").replace("-", "−");

// ---------- LJUD (görs i webbläsaren, inga ljudfiler) ----------
const ljud = (function () {
  let ac = null, pa = true;
  function vack() {                          // webbläsaren kräver ett tryck först
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume(); } catch (fel) {}
  }
  function ton(fran, till, langd, { typ = "triangle", volym = 0.2, om = 0 } = {}) {
    if (!ac || !pa || ac.state !== "running") return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + om;
    o.type = typ;
    o.frequency.setValueAtTime(fran, t);
    o.frequency.exponentialRampToValueAtTime(till, t + langd);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volym, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + langd);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + langd + 0.02);
  }
  const lat = (toner, steg, langd = 0.2) => toner.forEach((f, i) => ton(f, f, langd, { om: i * steg }));
  const LJUD = {
    med: () => lat([523, 784], 0.09),
    intro: () => lat([392, 523, 659, 784], 0.1),
    tick: () => ton(880, 880, 0.08, { volym: 0.12 }),
    start: () => ton(1047, 1047, 0.35),
    tryck: () => ton(600, 700, 0.07, { volym: 0.12 }),
    ratt: () => lat([659, 988], 0.07, 0.14),
    fel: () => ton(220, 110, 0.3, { typ: "sawtooth", volym: 0.1 }),
    mynt: () => lat([988, 1319], 0.05, 0.1),
    kast: () => ton(700, 300, 0.12, { volym: 0.1 }),
    traff: () => ton(300, 90, 0.2, { typ: "square", volym: 0.1 }),
    rulla: () => ton(160, 90, 0.6, { volym: 0.15 }),
    faller: () => ton(700, 90, 0.8, { volym: 0.15 }),
    avslojar: () => ton(440, 520, 0.12),
    pil: () => { ton(240, 120, 0.09, { typ: "square", volym: 0.12 }); ton(1400, 500, 0.05, { volym: 0.06 }); },
    kaglor: () => { for (let i = 0; i < 6; i++) ton(slump(700, 1300), 380, 0.07, { typ: "square", volym: 0.07, om: i * 0.045 }); ton(200, 70, 0.25, { volym: 0.25 }); },
    boom: () => { ton(170, 30, 0.8, { typ: "sawtooth", volym: 0.3 }); ton(90, 25, 0.9, { volym: 0.4 }); },
    plask: () => { ton(600, 130, 0.3, { volym: 0.2 }); ton(900, 300, 0.15, { volym: 0.08, om: 0.08 }); },
    hopp: () => ton(300, 620, 0.16, { volym: 0.1 }),
    duck: () => ton(420, 210, 0.14, { volym: 0.1 }),
    glid: () => ton(420, 900, 0.18, { volym: 0.08 }),
    knuff: () => ton(260, 110, 0.12, { typ: "square", volym: 0.09 }),
    vaxla: () => ton(180, 380, 0.2, { typ: "sawtooth", volym: 0.09 }),
    turbo: () => ton(260, 1200, 0.4, { typ: "sawtooth", volym: 0.1 }),
    hmm: () => ton(300, 240, 0.25, { typ: "square", volym: 0.06 }),
    mjau: () => ton(520, 980, 0.35, { typ: "sawtooth", volym: 0.1 }),
    tavla: () => lat([523, 659, 784, 1047], 0.12, 0.3),
    fanfar: () => { lat([523, 523, 523, 698, 880], 0.14, 0.3); ton(1047, 1047, 0.8, { om: 0.72 }); },
  };
  for (const h of ["pointerdown", "keydown"]) addEventListener(h, vack);
  const spela = (namn) => LJUD[namn]();
  spela.vaxla = () => (pa = !pa);
  return spela;
})();

// ---------- SÅDANT SOM FLERA MINISPEL ANVÄNDER ----------
function effekter() {                        // stänk och texter som flyger upp
  let prickar = [], texter = [];
  return {
    stank(x, y, farg, antal, fart) { for (let i = 0; i < antal; i++) prickar.push({ x, y, vx: slump(-fart, fart), vy: slump(-fart, fart), tid: slump(0.25, 0.6), farg }); },
    text(t, x, y, farg, storlek = 28) { texter.push({ t, x, y, farg, storlek, tid: 1.1 }); },
    uppdatera(dt) {
      for (const p of prickar) { p.x += p.vx * dt; p.y += p.vy * dt; p.tid -= dt; }
      for (const t of texter) { t.y -= 40 * dt; t.tid -= dt; }
      prickar = prickar.filter((p) => p.tid > 0); texter = texter.filter((t) => t.tid > 0);
    },
    rita() {
      for (const p of prickar) { ctx.globalAlpha = Math.min(1, p.tid * 4); rit.cirkel(p.x, p.y, 5, p.farg); }
      for (const t of texter) { ctx.globalAlpha = Math.min(1, t.tid * 2); rit.kanttext(t.t, t.x, t.y, t.storlek, t.farg); }
      ctx.globalAlpha = 1;
    },
  };
}
function nedrakning(kvar = 3) {               // 3, 2, 1 …
  return {
    get pagar() { return kvar > 0; }, get kvar() { return kvar; },
    tick(dt) { const fore = Math.ceil(kvar); kvar -= dt; if (Math.ceil(kvar) !== fore) ljud(kvar > 0 ? "tick" : "start"); },
    rita() { if (kvar > 0) rit.kanttext(String(Math.ceil(kvar)), BREDD / 2, 440, 200, "#ffd23f"); },
  };
}

// ---------- MINISPELEN lägger till sig själva i den här listan ----------
//  { id, namn, ikon, farg, regler: ["…"], skapa(spelarna, kaos) }, och minst: 2 om man inte kan spela ensam.
//  skapa ger tillbaka { uppdatera(dt), rita(), handelse(spelare, m) }.
//  Spelet ropar på kaos.slut([{ s, varde, text }]) när det är klart. Högst varde vinner.
//  Den som inte fick något resultat alls har också inget: true, och får inga poäng.
const SPELEN = [];
