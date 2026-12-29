// =====================================================================
//  DEN STORA SKÄRMEN: lobby, regler, minispel och topplista i tur och ordning
//  Själva minispelen ligger i mappen spel/. Se SPEC.md för reglerna.
// =====================================================================
const $ = (id) => document.getElementById(id);
const nu = natverk.nu;
const ADRESS = "https://bosskungen.github.io/playground/minispelskaos/spelare.html";

let lage = "lobby";              // "lobby", "intro", "spel" eller "tavla"
let spelare = [];                // { id, nr, namn, total, gast }
let program = [];                // minispelen som ska spelas, i ordning
let programNr = 0, spelet = null, medspelare = [], fasSlut = 0, senaste = null;
const bortvalda = new Set();

const borta = (s) => !spelare.includes(s) || nat.tyst(s.gast) > 5000;

// ---------- RUMMET ----------
const kod = String(10000 + Math.floor(Math.random() * 90000));
const nat = natverk.vard(kod, {
  nyGast(g) {
    const nr = FARGER.findIndex((_, i) => !spelare.some((s) => s.nr === i));
    if (nr < 0 || spelare.length >= INST.maxSpelare) return false;
    const s = { id: g.id, nr, namn: "Spelare " + (nr + 1), total: 0, gast: g };
    spelare.push(s);
    ljud("med");
    visaVila(s);
    skickaNamnen();
    ritaLobby();
    return true;
  },
  namn(g, namn) {
    const s = spelare.find((x) => x.gast === g);
    if (!s) return;
    s.namn = namn;
    skickaNamnen();
    ritaLobby();
  },
  handelse(g, m) {
    const s = spelare.find((x) => x.gast === g);
    if (s && lage === "spel" && medspelare.includes(s)) spelet.handelse(s, m);
  },
});

function taBort(s) {
  spelare = spelare.filter((x) => x !== s);
  nat.taBort(s.gast);
  skickaNamnen();
  ritaLobby();
}
// Varje vy talar också om vilken figur man har. Namnen skickas för sig, låsta.
function skickaNamnen() { nat.namn(Object.fromEntries(spelare.map((s) => [s.nr, s.namn]))); }
function visa(s, vy) { if (spelare.includes(s)) nat.visa(s.gast, { ...vy, jag: s.nr }); }
// Det som mobilen visar när man inte spelar
function visaVila(s) {
  if (lage === "lobby") visa(s, { s: "lobby" });
  else if (lage === "intro") visa(s, { s: "intro", namn: program[programNr].namn, ikon: program[programNr].ikon, regler: program[programNr].regler });
  else if (lage === "tavla") visaPlacering(s);
  else visa(s, { s: "vanta" });
}

// ---------- LOBBYN ----------
function el(tagg, klass, text) {
  const e = document.createElement(tagg);
  if (klass) e.className = klass;
  if (text !== undefined) e.textContent = text;
  return e;
}
const figurBild = (s) => Object.assign(el("img"), { src: `grafik/character_${FARGER[s.nr].namn}_front.png`, alt: "" });

// De valda spelen. Några kräver minst två spelare och hoppas över om man är ensam.
const raknas = (sp) => spelare.length >= (sp.minst || 1);
const spelbara = () => SPELEN.filter((sp) => !bortvalda.has(sp.id) && raknas(sp));

let lobbyBild = "";
function ritaLobby() {
  const bild = JSON.stringify([spelare.map((s) => [s.id, s.namn, borta(s)]), [...bortvalda]]);
  if (bild === lobbyBild) return;
  lobbyBild = bild;
  $("platser").replaceChildren(...FARGER.slice(0, INST.maxSpelare).map((f, i) => {
    const s = spelare.find((x) => x.nr === i);
    if (!s) return el("div", "plats tom", "Ledig");
    const p = el("div", "plats" + (borta(s) ? " borta" : "")), n = el("span", "", s.namn), b = el("button", "", "×");
    n.style.color = f.farg;
    b.setAttribute("aria-label", "Ta bort " + s.namn);
    b.onclick = () => taBort(s);
    p.append(figurBild(s), n, b);
    return p;
  }));
  $("spelval").replaceChildren(...SPELEN.map((sp) => {
    const b = el("button", "", sp.ikon + " " + sp.namn);
    b.setAttribute("aria-pressed", String(!bortvalda.has(sp.id)));
    b.onclick = () => { if (!bortvalda.delete(sp.id)) bortvalda.add(sp.id); ritaLobby(); };
    return b;
  }));
  $("starta").disabled = !spelbara().length;
}
function ritaQR(text) {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount(), c = $("qr"), x = c.getContext("2d");
  const ruta = Math.floor(c.width / (n + 6)), marg = Math.floor((c.width - ruta * n) / 2);
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#000";
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(marg + k * ruta, marg + r * ruta, ruta, ruta);
}
{
  // Mobilerna kan inte öppna en fil på din dator, så då pekar koden på spelhallen på nätet
  const adress = new URL(location.protocol === "file:" ? ADRESS : "spelare.html", location.href);
  $("adress").textContent = (adress.host + adress.pathname);
  adress.search = "?rum=" + kod;
  $("adress").href = adress.href;
  $("kod").textContent = kod;
  ritaQR(adress.href);
}

// ---------- GÅ MELLAN SIDORNA ----------
function visaSida(namn) {
  for (const id of ["lobby", "intro", "tavla"]) $(id).classList.toggle("doljd", id !== namn);
  $("spel").classList.toggle("doljd", lage !== "spel");
  document.body.classList.toggle("spelar", lage === "spel" || lage === "intro");
  document.body.style.background = lage === "spel" || lage === "intro" ? program[programNr].farg : "";
  $("konfetti").classList.add("doljd");
}
function tillLobby() {
  lage = "lobby";
  visaSida("lobby");
  lobbyBild = "";
  ritaLobby();
  spelare.forEach(visaVila);
}
function startaKaoset() {
  if (!spelbara().length) return;
  program = spelbara();
  programNr = 0;
  for (const s of spelare) s.total = 0;
  hallVaken();
  startaIntro();
}
const arSista = () => programNr === program.length - 1;
const dubbelt = () => arSista() && program.length > 1;

function startaIntro() {
  lage = "intro";
  const sp = program[programNr];
  $("introNr").textContent = `Spel ${programNr + 1} av ${program.length}`;
  $("introIkon").textContent = sp.ikon;
  $("introNamn").textContent = sp.namn;
  $("introRegler").replaceChildren(...sp.regler.map((r) => el("p", "", r)));
  $("dubbelt").classList.toggle("doljd", !dubbelt());
  visaSida("intro");
  fasSlut = nu() + INST.introTid * 1000;
  ljud("intro");
  spelare.forEach(visaVila);
}
function startaSpelet() {
  medspelare = spelare.filter((s) => !borta(s));
  if (!medspelare.length) { fasSlut = nu() + 1000; return; }        // vänta tills någon är tillbaka
  lage = "spel";
  visaSida(null);
  passaDuken();
  for (const s of spelare) if (!medspelare.includes(s)) visa(s, { s: "vanta" });
  let klart = false;
  spelet = program[programNr].skapa(medspelare, {
    nu, borta, visa,
    plats: (s) => (spelare.includes(s) ? nat.plats(s.gast) : null),
    direkt: (s) => spelare.includes(s) && nat.direkt(s.gast),
    sand(s, m) { if (spelare.includes(s)) nat.sand(s.gast, m); },
    spak: (s) => (spelare.includes(s) ? nat.spak(s.gast) : [0, 0]),
    vibrera(s, m) { if (spelare.includes(s)) nat.vibrera(s.gast, m); },
    slut(resultat) { if (!klart) { klart = true; visaTavlan(resultat); } },
  });
}

// ---------- TOPPLISTAN ----------
// Lika resultat ger samma plats och samma poäng
function placera(lista, varde) {
  const ordning = [...lista].sort((a, b) => varde(b) - varde(a));
  return ordning.map((r) => ({ r, plats: 1 + ordning.findIndex((x) => varde(x) === varde(r)) }));
}
function visaTavlan(resultat) {
  const ganger = dubbelt() ? INST.sistaSpeletGanger : 1;
  const fore = placera(spelare, (s) => s.total);
  senaste = placera(resultat.filter((r) => spelare.includes(r.s)), (r) => r.varde).map(({ r, plats }) => ({ ...r, plats, poang: r.inget ? 0 : (INST.poang[plats - 1] || 0) * ganger }));
  for (const r of senaste) r.s.total += r.poang;
  const efter = placera(spelare, (s) => s.total);
  lage = "tavla";
  const sista = arSista(), sp = program[programNr];
  const vinnare = efter.filter((e) => e.plats === 1).map((e) => e.r.namn);
  $("tavlaRubrik").textContent = sista ? (vinnare.length > 1 ? "Delad seger: " + vinnare.join(" och ") + "!" : (vinnare[0] || "Ingen") + " vann hela kaoset!") : sp.ikon + " " + sp.namn;
  $("senastRubrik").textContent = sista ? sp.namn : "Resultat";
  if (ganger > 1) $("senastRubrik").textContent += " (dubbla poäng)";
  visaSida("tavla");

  const hojd = Math.round(Math.min(innerHeight * 0.088, 84));
  const flytta = (rad, i) => { rad.style.transform = `translateY(${i * hojd}px)`; };
  function rad(s, plats, liten, poang) {
    const r = el("div", "rad"), vem = el("div", "vem"), namn = el("b", "", s.namn);
    r.style.height = hojd - 6 + "px";
    namn.style.color = FARGER[s.nr].farg;
    vem.append(namn);
    if (liten) vem.append(el("small", "", liten));
    r.append(el("div", "nr", plats), figurBild(s), vem, el("div", "p", poang));
    r.classList.toggle("etta", plats === 1);
    return r;
  }
  for (const id of ["senast", "totalt"]) $(id).style.height = Math.max(1, spelare.length) * hojd + "px";
  $("senast").replaceChildren(...senaste.map((r, i) => { const e = rad(r.s, r.plats, r.text, "+" + r.poang); flytta(e, i); return e; }));

  // Sammanlagt visas först som det var, och sedan byter alla plats
  const rader = new Map(fore.map(({ r: s, plats }, i) => {
    const p = senaste.find((r) => r.s === s), e = rad(s, plats, "", s.total - (p ? p.poang : 0));
    flytta(e, i);
    return [s, e];
  }));
  $("totalt").replaceChildren(...rader.values());
  setTimeout(() => {
    if (lage !== "tavla") return;
    efter.forEach(({ r: s, plats }, i) => {
      const e = rader.get(s);
      if (!e) return;
      flytta(e, i);
      e.querySelector(".nr").textContent = plats;
      e.querySelector(".p").textContent = s.total;
      e.classList.toggle("etta", plats === 1);
    });
    if (sista) { ljud("fanfar"); konfetti(); } else ljud("tavla");
  }, 1600);

  $("vidare").textContent = sista ? "Spela igen" : "Nästa spel";
  $("tillLobby").classList.toggle("doljd", !sista);
  $("tavlaTidRad").classList.toggle("doljd", sista);
  fasSlut = sista ? Infinity : nu() + INST.tavlaTid * 1000;
  spelare.forEach(visaVila);
}
function visaPlacering(s) {
  const r = senaste.find((x) => x.s === s);
  const plats = placera(spelare, (x) => x.total).find((x) => x.r === s).plats;
  visa(s, { s: "tavla", spel: program[programNr].namn, plats: r && r.plats, poang: r ? r.poang : 0, text: r && r.text, total: s.total, totalPlats: plats, av: spelare.length, sista: arSista() });
}
function vidare() {
  if (arSista()) startaKaoset();
  else { programNr++; startaIntro(); }
}
$("starta").onclick = startaKaoset;
$("vidare").onclick = () => { if (lage === "tavla") vidare(); };
$("tillLobby").onclick = tillLobby;
$("ljudKnapp").onclick = () => { $("ljudKnapp").textContent = "Ljud: " + (ljud.vaxla() ? "på" : "av"); };
$("intro").onclick = () => { if (nu() > fasSlut - INST.introTid * 1000 + 1000) fasSlut = 0; };     // hoppa över reglerna
addEventListener("keydown", (e) => {
  if (e.repeat || (e.key !== " " && e.key !== "Enter") || document.activeElement !== document.body) return;
  if (lage === "lobby") startaKaoset(); else if (lage === "intro") $("intro").onclick(); else if (lage === "tavla") vidare();
});

function konfetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("konfetti"), x = c.getContext("2d");
  c.classList.remove("doljd");
  c.width = innerWidth; c.height = innerHeight;
  const bitar = Array.from({ length: 140 }, () => ({ x: slump(0, c.width), y: slump(-c.height, 0), v: slump(140, 320), s: slump(7, 14), r: slump(0, 6), farg: valj(FARGER).farg }));
  let fore = nu();
  const borjan = fore;
  (function steg() {
    const dt = Math.min(0.05, (nu() - fore) / 1000);
    fore = nu();
    x.clearRect(0, 0, c.width, c.height);
    if (lage !== "tavla" || nu() - borjan > 9000) { c.classList.add("doljd"); return; }
    for (const b of bitar) {
      b.y += b.v * dt; b.r += 4 * dt;
      x.save(); x.translate(b.x + Math.sin(b.r) * 20, b.y); x.rotate(b.r); x.fillStyle = b.farg;
      x.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); x.restore();
    }
    requestAnimationFrame(steg);
  })();
}

// Skärmen ska inte slockna mitt i spelet
async function hallVaken() { try { await navigator.wakeLock.request("screen"); } catch (fel) {} }
document.addEventListener("visibilitychange", () => { if (!document.hidden && lage !== "lobby") hallVaken(); });

// ---------- STATUS I LOBBYN ----------
setInterval(() => {
  if (lage !== "lobby") return;
  for (const s of [...spelare]) if (nat.tyst(s.gast) > 30000) taBort(s);      // borta länge: lämna platsen till någon annan
  const k = nat.kontakt(), nagon = k.direkt || k.reserv > 0;
  $("status").textContent = !nagon ? (nu() > 12000 ? "Får ingen kontakt med nätet. Kolla att du har internet." : "Kopplar upp …")
    : !spelare.length ? "Väntar på spelare …" : spelare.length === 1 ? "En spelare är med. " + SPELEN.filter((sp) => !raknas(sp)).map((sp) => sp.namn).join(" och ") + " kräver minst två." : spelare.length + " spelare är med.";
  ritaLobby();
}, 500);

// ---------- KLOCKAN SOM DRIVER ALLT ----------
let forraTid = nu();
function varv() {
  const t = nu(), dt = Math.min(0.05, (t - forraTid) / 1000);
  forraTid = t;
  if (lage === "intro") {
    $("introTid").style.transform = `scaleX(${klamp((fasSlut - t) / (INST.introTid * 1000), 0, 1)})`;
    if (t > fasSlut) startaSpelet();
  } else if (lage === "tavla") {
    if (fasSlut !== Infinity) $("tavlaTid").style.transform = `scaleX(${klamp((fasSlut - t) / (INST.tavlaTid * 1000), 0, 1)})`;
    if (t > fasSlut) vidare();
  }
  if (lage === "spel") {
    spelet.uppdatera(dt);
    if (lage === "spel") {
      ctx.setTransform(duk.width / BREDD, 0, 0, duk.height / HOJD, 0, 0);
      spelet.rita();
    }
  }
  requestAnimationFrame(varv);
}
ritaLobby();
visaSida("lobby");
requestAnimationFrame(varv);

// för tester i webbläsarens konsol
window.kaos = { get lage() { return lage; }, get spelare() { return spelare; }, get spelet() { return spelet; }, get senaste() { return senaste; }, kod, nat, INST };
