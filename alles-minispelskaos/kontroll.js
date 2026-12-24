// =====================================================================
//  HANDKONTROLLEN I MOBILEN
//  Den stora skärmen bestämmer vad som visas. Mobilen mäter det som måste
//  gå på hundradelen: när man tryckte och hur länge man höll in.
// =====================================================================
const $ = (id) => document.getElementById(id);
const nu = natverk.nu;
const klamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FIGURER = ["green", "pink", "blue", "yellow", "purple", "beige"];                          // samma ordning som i rit.js

let rum = null, vy = { s: "" };

// ---------- GÅ MED ----------
const spara = (lager, k, v) => { try { lager.setItem(k, v); } catch (fel) {} };
const hamta = (lager, k) => { try { return lager.getItem(k); } catch (fel) { return null; } };
$("kod").value = (new URLSearchParams(location.search).get("rum") || hamta(window.sessionStorage, "alles-minispelskaos-rum") || "").replace(/\D/g, "").slice(0, 5);
$("namn").value = hamta(window.localStorage, "alles-minispelskaos-namn") || "";
function besked(t) { $("besked").textContent = t; }

// Samma id om sidan laddas om, så att man får tillbaka sin figur och sina poäng
let id = hamta(window.sessionStorage, "alles-minispelskaos-id");
if (!/^[a-z0-9]{10}$/.test(id || "")) { id = natverk.slumpId(); spara(window.sessionStorage, "alles-minispelskaos-id", id); }

function lamna(text) {
  if (rum) rum.stang();
  rum = null;
  vy = { s: "" };
  $("kontroll").classList.add("doljd");
  $("tappad").classList.add("doljd");
  $("gamed").classList.remove("doljd");
  $("gaMed").disabled = false;
  document.body.style.background = "";
  besked(text);
}
function gaMed(kod, namn) {
  if (rum) rum.stang();
  $("gaMed").disabled = true;
  besked("Letar efter den stora skärmen …");
  let harVarit = false;
  const denna = rum = natverk.gast(kod, id, {
    vy(ny) {
      if (denna !== rum) return;
      if (!harVarit) {
        harVarit = true;
        spara(window.sessionStorage, "alles-minispelskaos-rum", kod);
        $("gamed").classList.add("doljd");
        $("kontroll").classList.remove("doljd");
        if (document.activeElement) document.activeElement.blur();
        hallVaken();
      }
      visaVy(ny);
    },
    namn(n) { if (denna === rum) { namnen = n; visaNamnet(); } },
    vibrera(m) { try { if (navigator.vibrate) navigator.vibrate(m); } catch (fel) {} },
    nej(varfor) {
      if (denna !== rum) return;
      lamna({ fullt: "Det är redan sex spelare med.", version: "Ni har olika versioner av spelet. Ladda om sidan på båda och försök igen.", borta: "Du är inte med längre. Tryck på Gå med för att komma tillbaka." }[varfor] || "");
    },
    kontakt(finns) { if (denna === rum && harVarit) { $("tappad").classList.toggle("doljd", finns); if (!finns) slappAllt(); } },
  });
  rum.byttNamn(namn);
}
$("gamed").onsubmit = (e) => {
  e.preventDefault();
  const kod = $("kod").value.replace(/\D/g, ""), namn = natverk.stadaNamn($("namn").value);
  if (kod.length !== 5) { besked("Koden är fem siffror. Den står på den stora skärmen."); $("kod").focus(); return; }
  if (!namn) { besked("Skriv ditt namn först."); $("namn").focus(); return; }
  spara(window.localStorage, "alles-minispelskaos-namn", namn);
  gaMed(kod, namn);
};
setInterval(() => {                          // hjälp om det tar tid
  if (!rum || rum.inne() || rum.lange() < 10000) return;
  const l = rum.laget();
  $("gaMed").disabled = false;
  besked((l.hittar || l.reserv ? "Hittar inte den stora skärmen. Kolla koden, och att spelet är öppet där." : "Får ingen kontakt med nätet. Kolla att du har internet.")
    + ` (Direkt: ${l.hittar ? "ja" : "nej"}, reserv: ${l.reserv} av ${l.antal})`);
}, 1000);
async function hallVaken() { try { await navigator.wakeLock.request("screen"); } catch (fel) {} }
document.addEventListener("visibilitychange", () => { if (!document.hidden && rum) hallVaken(); });
// Laddades sidan om mitt i spelet? Gå tillbaka in direkt.
addEventListener("load", () => { if ($("kod").value && $("namn").value && hamta(window.sessionStorage, "alles-minispelskaos-rum") === $("kod").value) gaMed($("kod").value, $("namn").value); });

// ---------- VAD SOM VISAS ----------
const TEXTVYER = {
  lobby: () => ({ figur: true, rubrik: "Du är med!", text: "Kolla på den stora skärmen. Spelet startar när alla är med." }),
  intro: (v) => ({ ikon: v.ikon, rubrik: v.namn, text: (v.regler || [])[0] }),
  vanta: () => ({ figur: true, rubrik: "Snart din tur", text: "Du är med från nästa spel." }),
  klar: (v) => ({ figur: true, rubrik: v.rubrik, text: v.text, farg: v.farg }),
};
let namnen = {};
function visaNamnet() { $("mittNamn").textContent = namnen[vy.jag] || $("namn").value; }
function visaVy(ny) {
  const forra = vy;
  vy = ny;
  $("minFigur").src = $("tFigur").src = `grafik/character_${FIGURER[vy.jag] || "green"}_front.png`;
  visaNamnet();
  const text = TEXTVYER[vy.s] && TEXTVYER[vy.s](vy), sida = text ? "text" : vy.s === "sumo" || vy.s === "potatis" ? "spak" : vy.s;
  for (const v of document.querySelectorAll(".vy")) v.classList.toggle("doljd", v.dataset.s !== sida);
  document.body.style.background = (text && text.farg) || "";
  $("poang").textContent = vy.s === "potatis" ? "❤".repeat(vy.liv) : "";
  if (vy.s !== forra.s) slappAllt();
  if (text) {
    $("tIkon").textContent = text.ikon || "";
    $("tIkon").classList.toggle("doljd", !text.ikon);
    $("tFigur").classList.toggle("doljd", !text.figur);
    $("tRubrik").textContent = text.rubrik || "";
    $("tText").textContent = text.text || "";
  }
  if (NYVY[vy.s]) NYVY[vy.s](vy, forra);
}
const NYVY = {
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
    $("knopp").style.opacity = 1;
    $("knopp").textContent = v.har ? "🥔" : "";
    $("spakText").textContent = v.har ? "DU HAR DEN! Spring på någon!" : "Spring undan från potatisen!";
    document.body.style.background = v.har ? "#c0301a" : "";
    if (forra.s !== "potatis") slappSpaken();
  },
  sumo(v, forra) {
    const siktar = v.fas === "sikta";
    $("siktRad").classList.toggle("doljd", !siktar);
    $("knopp").textContent = "🐧";
    $("knopp").style.opacity = siktar ? 1 : 0.4;
    $("spakText").textContent = siktar ? "Dra för att sikta och ladda. Längre = hårdare!" : v.fas === "glid" ? "Håll i dig!" : "Gör dig redo …";
    if (forra.s !== "sumo" || (siktar && forra.n !== v.n)) slappSpaken();
  },
  tavla(v) {
    $("rSpel").textContent = v.spel;
    $("rPlats").textContent = v.plats ? v.plats + (v.plats < 3 ? ":a" : ":e") : "–";
    $("rText").textContent = v.text || "";
    $("rPoang").textContent = "+" + v.poang + " poäng";
    $("rTotal").textContent = v.sista && v.totalPlats === 1 ? `Du vann hela kaoset med ${v.total} poäng!` : `Sammanlagt ${v.total} poäng. Du ligger på plats ${v.totalPlats} av ${v.av}.`;
  },
};
function tryckbar(knapp, ner, upp) {
  let finger = null;
  knapp.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (knapp.disabled || finger !== null) return;
    finger = e.pointerId;
    try { knapp.setPointerCapture(finger); } catch (fel) {}
    knapp.classList.add("nere");
    ner();
  });
  for (const h of ["pointerup", "pointercancel", "lostpointercapture"]) knapp.addEventListener(h, (e) => {
    if (e.pointerId !== finger) return;
    finger = null;
    knapp.classList.remove("nere");
    if (upp) upp();
  });
}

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
  const r = $("spakYta").getBoundingClientRect();
  p = p || { x: r.width / 2, y: r.height * 0.55 };
  $("spak").style.left = p.x + "px"; $("spak").style.top = p.y + "px";
  $("knopp").style.transform = `translate(${dx}px, ${dy}px)`;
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
$("spakYta").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (spakId !== null || !farStyra()) return;
  const r = $("spakYta").getBoundingClientRect();
  spakId = e.pointerId;
  spakStart = { x: e.clientX - r.left, y: e.clientY - r.top };
  try { $("spakYta").setPointerCapture(spakId); } catch (fel) {}
  placeraSpak(spakStart);
});
$("spakYta").addEventListener("pointermove", (e) => {
  if (e.pointerId !== spakId || !farStyra()) return;
  const r = $("spakYta").getBoundingClientRect();
  sikta((e.clientX - r.left - spakStart.x) / RADIE, (e.clientY - r.top - spakStart.y) / RADIE);
  placeraSpak(spakStart, drag[0] * RADIE, drag[1] * RADIE);
});
for (const h of ["pointerup", "pointercancel"]) $("spakYta").addEventListener(h, (e) => { if (e.pointerId === spakId) slapp(); });
addEventListener("resize", () => { if (spakId === null) placeraSpak(); });

function slappAllt() { if (spakId !== null) slappSpaken(); smyg(false); }

// ---------- TANGENTBORD, om man spelar på en dator ----------
//  Log Dodge: pil upp eller W, pil ner eller S.  Mus och Drag Race: mellanslag.
//  Hot Potato: pilar eller WASD.  Sumo: pilarna siktar, håll in mellanslag för att ladda.
const nere = {};
const PIL = { ArrowUp: "u", w: "u", ArrowDown: "n", s: "n", ArrowLeft: "v", a: "v", ArrowRight: "h", d: "h" };
function tangent(e) {
  if (e.target.tagName === "INPUT" || !rum || !vy.s) return;
  const ner = e.type === "keydown", t = e.key.length === 1 ? e.key.toLowerCase() : e.key, pil = PIL[t];
  if (pil || t === " ") e.preventDefault();
  if (ner && e.repeat) return;
  if (pil) nere[pil] = ner;
  if (vy.s === "stock" && ner && (pil === "u" || t === " ")) gor("hopp");
  if (vy.s === "stock" && ner && pil === "n") gor("duck");
  if (t === " " && (vy.s === "mus" || !ner)) smyg(ner);
  if (vy.s === "drag" && ner && t === " ") vaxla();
  if (vy.s === "potatis" && pil) {
    const x = (nere.h ? 1 : 0) - (nere.v ? 1 : 0), y = (nere.n ? 1 : 0) - (nere.u ? 1 : 0);
    sikta(x, y);
    placeraSpak(null, drag[0] * RADIE, drag[1] * RADIE);
  }
  if (vy.s === "sumo" && t === " ") laddar = ner && farStyra() ? nu() : 0;
}
function siktaMedPilar() {                    // körs varje bild när man laddar med mellanslag
  const x = (nere.h ? 1 : 0) - (nere.v ? 1 : 0), y = (nere.n ? 1 : 0) - (nere.u ? 1 : 0), l = Math.hypot(x, y);
  if (!l) return;
  const k = klamp((nu() - laddar) / 1200, 0.15, 1) / l;
  sikta(x * k, y * k);
  placeraSpak(null, drag[0] * RADIE, drag[1] * RADIE);
}
addEventListener("keydown", tangent);
addEventListener("keyup", tangent);

// ---------- RITA ----------
function varv() {
  if (rum && vy.s) {
    if (vy.s === "drag") $("nal").style.left = klamp(varvtal() / MATARE, 0, 1) * 100 + "%";
    if (vy.s === "sumo") {
      if (laddar && farStyra()) siktaMedPilar();
      if (vy.fas === "sikta") $("siktTid").style.transform = `scaleX(${klamp((vy.slut - rum.vardTid()) / 1000 / INST.sumo.siktTid, 0, 1)})`;
    }
  }
  requestAnimationFrame(varv);
}
addEventListener("load", () => requestAnimationFrame(varv));
window.kontroll = { get vy() { return vy; }, get rum() { return rum; } };
