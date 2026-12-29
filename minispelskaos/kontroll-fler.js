// =====================================================================
//  MOBILEN I LOG DODGE, TYST SOM EN MUS, DRAG RACE, HOT POTATO OCH PENGUIN SUMO
//  Laddas efter kontroll.js och lägger till sig själv i listorna där.
// =====================================================================
(function () {
Object.assign(NYVY, {
  mus(v) { $("musText").textContent = v.fast ? "Katten såg dig! Släpp och börja om." : "Håll in för att smyga. Släpp när katten vänder sig om!"; },
  drag(v) {
    vaxlat = false;
    $("dragVaxel").textContent = v.vaxel < 0 ? "Startboost!" : v.langd ? "Växel " + (v.vaxel + 1) : "Full gas!";
    $("dragText").textContent = v.vaxel < 0 && v.langd ? "Tryck på grönt för raketstart" : v.sa || "";
    $("vaxla").textContent = v.vaxel < 0 ? "GASA" : "VÄXLA";
    $("vaxla").disabled = !v.langd;
  },
  potatis(v, forra) {
    $("siktRad").classList.add("doljd");
    $("friKnopp").style.opacity = 1;
    $("friKnopp").textContent = v.har ? "🥔" : "";
    $("friText").textContent = v.har ? "DU HAR DEN! Spring på någon!" : "Spring undan från potatisen!";
    document.body.style.background = v.har ? "#c0301a" : "";
    if (forra.s !== "potatis") slappSpaken();
  },
  sumo(v, forra) {
    const siktar = v.fas === "sikta";
    $("siktRad").classList.toggle("doljd", !siktar);
    $("friKnopp").textContent = "🐧";
    $("friKnopp").style.opacity = siktar ? 1 : 0.4;
    $("friText").textContent = siktar ? "Dra för att sikta och ladda. Längre = hårdare!" : v.fas === "glid" ? "Håll i dig!" : "Gör dig redo …";
    if (forra.s !== "sumo" || (siktar && forra.n !== v.n)) slappSpaken();
  },
});
SIDA.potatis = SIDA.sumo = "fri";              // samma stora styrspak i båda
HORN.potatis = (v) => "❤".repeat(v.liv);

// ---------- LOG DODGE ----------
const gor = (typ) => { if (vy.s === "stock") rum.handelse({ t: "gor", typ, v: Math.round(rum.vardTid()) }); };
tryckbar($("hoppa"), () => gor("hopp"));
tryckbar($("ducka"), () => gor("duck"));

// ---------- TYST SOM EN MUS ----------
let smyger = false;
function smyg(pa) {
  if (pa === smyger || (pa && vy.s !== "mus")) return;
  smyger = pa;
  if (rum) rum.handelse({ t: "ga", pa });
}
tryckbar($("smyg"), () => smyg(true), () => smyg(false));

// ---------- DRAG RACE ----------
const MATARE = 1.15;                         // så långt visar varvmätaren
let vaxlat = false;
{
  const D = INST.drag, lagg = (id, [a, b]) => { $(id).style.left = a / MATARE * 100 + "%"; $(id).style.width = (b - a) / MATARE * 100 + "%"; };
  lagg("varvOrange", D.orange); lagg("varvGult", D.gult); lagg("varvGront", D.gront);
}
const varvtal = () => (vy.langd ? (rum.vardTid() - vy.start) / 1000 / vy.langd : 0);
function vaxla() {
  if (vy.s !== "drag" || !vy.langd || vaxlat) return;
  const p = varvtal();
  if (p < 0.05) return;
  vaxlat = true;
  rum.handelse({ t: "vaxla", n: vy.vaxel, p });
  $("vaxla").disabled = true;
  const [farg, text] = { gron: ["#16b84e", "TURBO!!"], gul: ["#c79a00", "Okej"], orange: ["#d0571c", "Svagt …"], miss: ["#c4202b", "FEL!"] }[dragFalt(p)];
  const b = $("blixt");                      // hela mobilen blinkar, så att man ser hur det gick
  b.style.background = farg; b.textContent = text;
  b.classList.remove("pa"); void b.offsetWidth; b.classList.add("pa");
}
tryckbar($("vaxla"), vaxla);

// ---------- SPAKEN: Hot Potato styr med den, Penguin Sumo siktar med den ----------
const RADIE = 105;
let laddar = 0, spakId = null, spakStart = { x: 0, y: 0 }, drag = [0, 0];
function placeraSpak(p, dx = 0, dy = 0) {
  const r = $("friYta").getBoundingClientRect();
  p = p || { x: r.width / 2, y: r.height * 0.55 };
  $("friSpak").style.left = p.x + "px"; $("friSpak").style.top = p.y + "px";
  $("friKnopp").style.transform = `translate(${dx}px, ${dy}px)`;
}
function sikta(x, y) {
  const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; }
  drag = [x, y];
  if (rum) rum.styr(x, y);
}
function slappSpaken() { spakId = null; laddar = 0; sikta(0, 0); placeraSpak(); }
// I sumo ligger siktet kvar när man släpper, och går att ändra tills tiden är slut
function slapp() {
  spakId = null;
  if (vy.s === "sumo") placeraSpak(null, drag[0] * RADIE, drag[1] * RADIE); else slappSpaken();
}
const farStyra = () => vy.s === "potatis" || (vy.s === "sumo" && vy.fas === "sikta");
$("friYta").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (spakId !== null || !farStyra()) return;
  const r = $("friYta").getBoundingClientRect();
  spakId = e.pointerId;
  spakStart = { x: e.clientX - r.left, y: e.clientY - r.top };
  try { $("friYta").setPointerCapture(spakId); } catch (fel) {}
  placeraSpak(spakStart);
});
$("friYta").addEventListener("pointermove", (e) => {
  if (e.pointerId !== spakId || !farStyra()) return;
  const r = $("friYta").getBoundingClientRect();
  sikta((e.clientX - r.left - spakStart.x) / RADIE, (e.clientY - r.top - spakStart.y) / RADIE);
  placeraSpak(spakStart, drag[0] * RADIE, drag[1] * RADIE);
});
for (const h of ["pointerup", "pointercancel"]) $("friYta").addEventListener(h, (e) => { if (e.pointerId === spakId) slapp(); });
addEventListener("resize", () => { if (spakId === null) placeraSpak(); });

SLAPP.push(() => { if (spakId !== null) slappSpaken(); smyg(false); });

// ---------- TANGENTBORD, om man spelar på en dator ----------
//  Log Dodge: pil upp eller W, pil ner eller S.  Mus och Drag Race: mellanslag.
//  Hot Potato: pilar eller WASD.  Sumo: pilarna siktar, håll in mellanslag för att ladda.
const nere = {};
const PIL = { ArrowUp: "u", w: "u", ArrowDown: "n", s: "n", ArrowLeft: "v", a: "v", ArrowRight: "h", d: "h" };
// Pilarna minns vi även mellan spelen, så att ingen fastnar nedtryckt
for (const h of ["keydown", "keyup"]) addEventListener(h, (e) => { const p = PIL[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (p) nere[p] = h === "keydown"; }, true);
TANGENT.stock = (t, ner) => { if (ner && (PIL[t] === "u" || t === " ")) gor("hopp"); else if (ner && PIL[t] === "n") gor("duck"); };
TANGENT.mus = (t, ner) => { if (t === " ") smyg(ner); };
TANGENT.drag = (t, ner) => { if (ner && t === " ") vaxla(); };
TANGENT.potatis = (t) => {
  if (!PIL[t]) return;
  sikta((nere.h ? 1 : 0) - (nere.v ? 1 : 0), (nere.n ? 1 : 0) - (nere.u ? 1 : 0));
  placeraSpak(null, drag[0] * RADIE, drag[1] * RADIE);
};
TANGENT.sumo = (t, ner) => { if (t === " ") laddar = ner && farStyra() ? nu() : 0; };
function siktaMedPilar() {                    // körs varje bild när man laddar med mellanslag
  const x = (nere.h ? 1 : 0) - (nere.v ? 1 : 0), y = (nere.n ? 1 : 0) - (nere.u ? 1 : 0), l = Math.hypot(x, y);
  if (!l) return;
  const k = klamp((nu() - laddar) / 1200, 0.15, 1) / l;
  sikta(x * k, y * k);
  placeraSpak(null, drag[0] * RADIE, drag[1] * RADIE);
}

// ---------- VARJE BILD ----------
VARV.drag = () => { $("nal").style.left = klamp(varvtal() / MATARE, 0, 1) * 100 + "%"; };
VARV.sumo = (v) => {
  if (laddar && farStyra()) siktaMedPilar();
  if (v.fas === "sikta") $("siktTid").style.transform = `scaleX(${klamp((v.slut - rum.vardTid()) / 1000 / INST.sumo.siktTid, 0, 1)})`;
};
})();
