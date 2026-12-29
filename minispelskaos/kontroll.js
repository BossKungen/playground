// =====================================================================
//  HANDKONTROLLEN I MOBILEN
//  Den stora skärmen bestämmer vad som visas. Mobilen mäter det som måste
//  gå på hundradelen: när man tryckte och hur länge man höll in.
// =====================================================================
const $ = (id) => document.getElementById(id);
const nu = natverk.nu;
const klamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FIGURER = ["green", "pink", "blue", "yellow", "purple", "beige"];                          // samma ordning som i rit.js
const FOLJDFARGER = [["#ff4d5e", "Röd"], ["#3d8bff", "Blå"], ["#ffd02e", "Gul"], ["#2fc46b", "Grön"]];   // som i fargfoljd.js
const JAKTFARGER = ["#f0283c", "#1f6bff", "#ffd21f", "#17b355", "#9a3df0", "#ffffff"];           // som i fargjakt.js

let rum = null, vy = { s: "" };
// Varje minispel kan lägga till sig själv här. Se kontroll-fler.js och kontroll-dart.js.
const SIDA = {}, HORN = {}, VARV = {}, TANGENT = {}, SLAPP = [];   // sida i spelare.html, text uppe till höger, varje bild, tangentbord, släpp allt

// ---------- GÅ MED ----------
const spara = (lager, k, v) => { try { lager.setItem(k, v); } catch (fel) {} };
const hamta = (lager, k) => { try { return lager.getItem(k); } catch (fel) { return null; } };
$("kod").value = (new URLSearchParams(location.search).get("rum") || hamta(window.sessionStorage, "minispelskaos-rum") || "").replace(/\D/g, "").slice(0, 5);
$("namn").value = hamta(window.localStorage, "minispelskaos-namn") || "";
function besked(t) { $("besked").textContent = t; }

// Samma id om sidan laddas om, så att man får tillbaka sin figur och sina poäng
let id = hamta(window.sessionStorage, "minispelskaos-id");
if (!/^[a-z0-9]{10}$/.test(id || "")) { id = natverk.slumpId(); spara(window.sessionStorage, "minispelskaos-id", id); }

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
        spara(window.sessionStorage, "minispelskaos-rum", kod);
        $("gamed").classList.add("doljd");
        $("kontroll").classList.remove("doljd");
        if (document.activeElement) document.activeElement.blur();
        hallVaken();
      }
      visaVy(ny);
    },
    namn(n) { if (denna === rum) { namnen = n; visaNamnet(); } },
    sand(m) { if (denna === rum && vy.s === "lopp") lopp.sand(m); },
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
  spara(window.localStorage, "minispelskaos-namn", namn);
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
addEventListener("load", () => { if ($("kod").value && $("namn").value && hamta(window.sessionStorage, "minispelskaos-rum") === $("kod").value) gaMed($("kod").value, $("namn").value); });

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
  if (vy.s !== "lopp") lopp.sluta();
  $("minFigur").src = $("tFigur").src = `grafik/character_${FIGURER[vy.jag] || "green"}_front.png`;
  visaNamnet();
  $("kontroll").classList.toggle("lopp", vy.s === "lopp");
  const text = TEXTVYER[vy.s] && TEXTVYER[vy.s](vy), sida = text ? "text" : SIDA[vy.s] || vy.s;
  for (const v of document.querySelectorAll(".vy")) v.classList.toggle("doljd", v.dataset.s !== sida);
  document.body.style.background = (text && text.farg) || "";
  $("poang").textContent = vy.s === "sno" ? vy.p : HORN[vy.s] ? HORN[vy.s](vy) : "";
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
  klockan() { $("stopp").disabled = true; stoppad = false; },
  foljd(v) {
    foljdSvar = [];
    ritaFoljd();
    $("foljdKnappar").style.opacity = v.lage === "tryck" ? 1 : 0.25;
  },
  rulla(v) {
    $("rullaText").textContent = v.lage === "redo" ? `Försök ${v.forsok} av ${v.av}. Håll in och släpp!` : "Den rullar …";
    if (v.lage === "redo") { laddar = null; rullad = false; $("matning").style.transform = "scaleY(0)"; }
    $("rullaKnapp").disabled = v.lage !== "redo";
    $("rullaKnapp").textContent = v.lage === "redo" ? "HÅLL IN" : "…";
  },
  lopp(v) { lopp.borja(v); },
  jakt() { jaktTryckt = false; jaktFarg = -1; malSags = null; },
  sno(v, forra) {
    $("yr").classList.toggle("doljd", !v.yr);
    if (forra.s !== "sno") { spakId = null; placeraSpak(); }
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

// ---------- STOPPA KLOCKAN ----------
let stoppad = false;
tryckbar($("stopp"), () => {
  if (vy.s !== "klockan" || stoppad) return;
  stoppad = true;
  rum.handelse({ t: "stopp", v: (rum.vardTid() - vy.start) / 1000 });
  $("stopp").disabled = true;
});

// ---------- FÄRGFÖLJDEN ----------
let foljdSvar = [];
FOLJDFARGER.forEach(([farg, namn], f) => {
  const b = document.createElement("button");
  b.style.background = farg;
  b.setAttribute("aria-label", namn);
  tryckbar(b, () => {
    if (vy.s !== "foljd" || vy.lage !== "tryck" || foljdSvar.length >= vy.langd) return;
    foljdSvar.push(f);
    rum.handelse({ t: "farg", r: vy.runda, f });
    ritaFoljd();
  });
  $("foljdKnappar").append(b);
});
function ritaFoljd() {
  $("foljdRad").replaceChildren(...Array.from({ length: vy.langd }, (_, i) => {
    const r = document.createElement("i");
    if (i < foljdSvar.length) r.style.background = FOLJDFARGER[foljdSvar[i]][0];
    return r;
  }));
}

// ---------- RULLA NÄRA KANTEN ----------
let laddar = null, rullad = false;
const matarkraft = () => klamp((nu() - laddar) / 1000 / INST.rulla.matarTid, 0, 1);
function slappBollen() {
  if (laddar === null || rullad) return;
  rullad = true;
  const p = matarkraft();
  $("matning").style.transform = `scaleY(${p})`;
  rum.handelse({ t: "slapp", n: vy.forsok, p });
}
tryckbar($("rullaKnapp"), () => {
  if (vy.s !== "rulla" || vy.lage !== "redo" || laddar !== null) return;
  laddar = nu();
  rum.handelse({ t: "ladda", n: vy.forsok });
}, () => { if (vy.s === "rulla") slappBollen(); });

// ---------- FÄRGJAKTEN ----------
let jaktTryckt = false, jaktFarg = -1, malSags = null;
$("jaktYta").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (vy.s !== "jakt" || jaktTryckt || jaktFarg < 0) return;
  jaktTryckt = true;
  rum.handelse({ t: "jakt", r: vy.runda, v: malSags === null ? -1 : Math.round(nu() - malSags) });
});
function ritaJakt() {
  let t = rum.vardTid() - vy.start, f = -1, n = -1;
  if (t >= 0) for (const [farg, langd] of vy.rad) { n++; f = farg; if ((t -= langd) < 0) break; }
  if (jaktTryckt) return;
  if (n === vy.rad.length - 1 && malSags === null) malSags = nu();       // räkna från när färgen verkligen syns
  jaktFarg = f;
  $("jaktYta").style.background = f < 0 ? "#22263f" : JAKTFARGER[f];
  $("jaktText").textContent = f < 0 ? "Kolla färgen på den stora skärmen!" : "";
}

// ---------- SNÖBOLLSKRIGET (spaken här går bara åt fyra håll) ----------
const RADIE = 56;
let spakId = null, spakStart = { x: 0, y: 0 }, kastKlar = 0;
function placeraSpak(p, dx = 0, dy = 0) {
  const r = $("spakYta").getBoundingClientRect();
  p = p || { x: r.width / 2, y: r.height * 0.55 };
  $("spak").style.left = p.x + "px"; $("spak").style.top = p.y + "px";
  $("knopp").style.transform = `translate(${dx}px, ${dy}px)`;
}
$("spakYta").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (spakId !== null) return;
  const r = $("spakYta").getBoundingClientRect();
  spakId = e.pointerId;
  spakStart = { x: e.clientX - r.left, y: e.clientY - r.top };
  try { $("spakYta").setPointerCapture(spakId); } catch (fel) {}
  placeraSpak(spakStart);
});
$("spakYta").addEventListener("pointermove", (e) => {
  if (e.pointerId !== spakId) return;
  const r = $("spakYta").getBoundingClientRect();
  let dx = e.clientX - r.left - spakStart.x, dy = e.clientY - r.top - spakStart.y;
  if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0;                   // bara fyra riktningar
  dx = klamp(dx, -RADIE, RADIE); dy = klamp(dy, -RADIE, RADIE);
  placeraSpak(spakStart, dx, dy);
  if (rum) rum.styr(dx / RADIE, dy / RADIE);
});
function slappSpaken() { spakId = null; if (rum) rum.styr(0, 0); placeraSpak(); }
for (const h of ["pointerup", "pointercancel"]) $("spakYta").addEventListener(h, (e) => { if (e.pointerId === spakId) slappSpaken(); });
addEventListener("resize", () => { if (spakId === null) placeraSpak(); });
tryckbar($("kasta"), () => {
  if (vy.s !== "sno" || vy.yr || nu() < kastKlar) return;
  kastKlar = nu() + vy.paus * 1000;
  rum.handelse({ t: "kasta" });
});
function slappAllt() { if (spakId !== null) slappSpaken(); for (const f of SLAPP) f(); }

// Med tangentbord, för att testa på en dator
const nere = {};
function tangent(e) {
  if (e.target.tagName === "INPUT" || !rum || !vy.s) return;
  const ner = e.type === "keydown";
  if (TANGENT[vy.s] && (e.key === " " || e.key.startsWith("Arrow"))) e.preventDefault();
  if (ner && e.repeat) return;
  nere[e.key] = ner;
  if (TANGENT[vy.s]) TANGENT[vy.s](e.key.length === 1 ? e.key.toLowerCase() : e.key, ner);
  if (vy.s === "lopp") lopp.tangent(e.key, ner);
  if (vy.s === "sno") {
    const x = (nere.ArrowRight ? 1 : 0) - (nere.ArrowLeft ? 1 : 0), y = x ? 0 : (nere.ArrowDown ? 1 : 0) - (nere.ArrowUp ? 1 : 0);
    if (e.key.startsWith("Arrow")) { rum.styr(x, y); placeraSpak(null, x * RADIE, y * RADIE); }
  }
}
addEventListener("keydown", tangent);
addEventListener("keyup", tangent);

// ---------- RITA ----------
function varv() {
  if (rum && vy.s) {
    if (vy.s === "klockan" && !stoppad) $("stopp").disabled = rum.vardTid() < vy.start;
    if (vy.s === "foljd") $("foljdTid").style.transform = `scaleX(${vy.lage === "tryck" ? klamp((vy.slut - rum.vardTid()) / 1000 / (INST.fargfoljd.tryckTid + INST.fargfoljd.tryckTidPerFarg * vy.langd), 0, 1) : 1})`;
    if (vy.s === "rulla" && laddar !== null && !rullad) $("matning").style.transform = `scaleY(${matarkraft()})`;
    if (vy.s === "jakt") ritaJakt();
    if (vy.s === "lopp") lopp.varv();
    if (VARV[vy.s]) VARV[vy.s](vy);
    if (vy.s === "sno") {
      const a = klamp(1 - (kastKlar - nu()) / 1000 / vy.paus, 0, 1) * 360;
      $("kasta").style.background = `conic-gradient(#fff ${a}deg, #7f9fc4 ${a}deg)`;
    }
  }
  requestAnimationFrame(varv);
}
addEventListener("load", () => requestAnimationFrame(varv));
window.kontroll = { get vy() { return vy; }, get rum() { return rum; } };
