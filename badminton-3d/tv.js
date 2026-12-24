// =====================================================================
//  TVÅ MOBILER OCH EN STOR SKÄRM
//
//  Datorn visar en kod. Två mobiler skannar den och spelar mot varandra som i en
//  vanlig match (se kompis.js), och datorn visar matchen.
//  - Datorn håller reda på de två platserna och bestämmer vilket rum mobilerna spelar i.
//  - Den som gick med först är gul. Den mobilen skickar läget till datorn 10–20 gånger i sekunden.
//  - Datorn räknar inte ut något själv. Den visar det som mobilen har skickat, en liten stund senare.
//  Namnen skickas låsta, precis som i en vanlig match.
// =====================================================================
let tittar = null;                 // finns när den här skärmen visar en match. Används av index.html och modeller.js
const tv = (function () {
  const { $, nu, VERSION, slumpId } = natverk;
  const TYST = 6000;               // efter så lång tid utan livstecken får någon annan ta platsen (millisekunder)
  const EFTER = 0.15;              // så många sekunder efter mobilen ligger bilden, så att den blir jämn
  const LAGEN = ["serve", "spel", "paus", "slut"], TYPER = ["slag", "smash", "raddning", "serve"];
  const ORSAKER = ["I nätet!", "Utanför serverutan!", "För kort!", "Ute!"];
  const tal = (v, max) => (Number.isFinite(v) ? Math.max(-max, Math.min(max, v)) : 0);
  const r3 = (v) => Math.round((v || 0) * 1000) / 1000;

  // ---------- låsta namn ----------
  const lasare = window.crypto && crypto.subtle, AES = "AES-GCM";
  async function nyttPar() {
    if (!lasare) return null;
    const par = await lasare.generateKey(natverk.EC, false, ["deriveKey"]);
    return { hemlig: par.privateKey, oppen: natverk.tillText(await lasare.exportKey("raw", par.publicKey)) };
  }
  const delad = async (par, k) => lasare.deriveKey({ name: "ECDH", public: await lasare.importKey("raw", natverk.franText(k), natverk.EC, false, []) },
    par.hemlig, { name: AES, length: 256 }, false, ["encrypt", "decrypt"]);

  function sand(l, m, alla = true) {
    const text = JSON.stringify({ f: l.jag, ...m }), oppna = l.vagar.filter((v) => v.oppen());
    for (const v of alla ? oppna : oppna.slice(0, 1)) v.skicka(text);
  }
  function las(text, l) {
    if (typeof text !== "string" || text.length > 3000) return null;
    try { const m = JSON.parse(text); return m && typeof m === "object" && typeof m.f === "string" && m.f.length < 40 && m.f !== l.jag ? m : null; } catch (fel) { return null; }
  }
  function stang(l) {
    clearInterval(l.takt);
    setTimeout(() => l.vagar.forEach((v) => v.stang()), 400);       // låt det sista meddelandet hinna iväg
  }

  // ===================================================================
  //  DATORN: två platser och en bild
  // ===================================================================
  let d = null;
  function starta() {
    avsluta();
    const kod = String(10000 + Math.floor(Math.random() * 90000));
    const denna = d = { jag: slumpId(), kod, platser: [null, null], rum: "", vagar: [], par: null, takt: 0, borjan: nu(), eget: { namn: du.namn, land: du.land }, ...tomFilm() };
    natverk.visaSida("tv");
    $("tKod").textContent = kod;
    natverk.hamta("lib/qrcode.js").then(() => natverk.ritaQR(kod, $("tQr"))).catch(() => { $("tQr").style.display = "none"; });
    d.vagar = natverk.vagarna(kod, true, (t) => { if (d === denna) horMobilen(las(t, d)); });
    d.takt = setInterval(() => { skickaLaget(); visaLobbyn(); }, 1000);
    nyttPar().then((p) => { denna.par = p; }).catch(() => {});
    visaLobbyn();
    if (navigator.wakeLock) navigator.wakeLock.request("screen").then((w) => { denna.vaken = w; if (d !== denna) w.release(); }).catch(() => {});
  }
  function avsluta() {
    if (!d) return;
    const gammal = d;
    stang(d);
    if (d.vaken) d.vaken.release().catch(() => {});
    slutaVisa();
    d = null;
    du.namn = gammal.eget.namn; du.land = gammal.eget.land;
    natverk.bytMotstandare("Datorn");
  }
  const tomFilm = () => ({ film: [], nr: 0, hort: 0, klocka: 0, bild: null });
  function skickaLaget() { sand(d, { t: "tvlage", rum: d.rum, p: d.platser.map((s) => (s ? s.id : "")), k: d.par ? d.par.oppen : "" }); }

  function horMobilen(m) {
    if (!m) return;
    if (m.t === "hej") { sand(d, { t: m.v === VERSION ? "tv" : "version", till: m.f }); return; }
    let i = d.platser.findIndex((s) => s && s.id === m.f);
    if (m.t === "tvhar") {
      if (i < 0) {
        i = d.platser.findIndex((s) => !s);
        if (i < 0) i = d.platser.findIndex((s) => nu() - s.hort > TYST);
        if (i < 0) return;
        d.platser[i] = { id: m.f, namn: "Spelare " + (i + 1), land: "SE", last: "" };
        nyttRum();
      }
      const s = d.platser[i];
      s.hort = nu();
      if (typeof m.d === "string" && m.d !== s.last && d.par) lasNamn(s, m);
      return;
    }
    if (i < 0) return;
    d.platser[i].hort = nu();
    if (m.t === "tvhejda") { d.platser[i] = null; nyttRum(); }
    if (m.t === "tvbild" && i === 0 && m.rum === d.rum && d.rum) taEmotBild(m);
  }
  // Så fort någon kommer eller går börjar allt om i ett nytt rum
  function nyttRum() {
    d.rum = d.platser.every(Boolean) ? slumpId() + slumpId() : "";
    slutaVisa();
    Object.assign(d, tomFilm());
    skickaLaget();
    visaLobbyn();
  }
  async function lasNamn(s, m) {
    s.last = m.d;
    try {
      const ren = await lasare.decrypt({ name: AES, iv: natverk.franText(m.i) }, await delad(d.par, m.k), natverk.franText(m.d));
      const svar = JSON.parse(new TextDecoder().decode(ren));
      s.namn = natverk.stadaNamn(svar.n) || s.namn;
      s.land = natverk.riktigtLand(svar.l);
      if (tittar) visaNamnen();
      visaLobbyn();
    } catch (fel) {}
  }
  function visaNamnen() {
    const [gul, bla] = d.platser;
    if (!gul || !bla) return;
    du.namn = gul.namn; du.land = gul.land;
    natverk.bytMotstandare(bla.namn, false, bla.land);
  }
  function visaLobbyn() {
    if (!d) return;
    $("tLista").replaceChildren(...d.platser.map((s, i) => {
      const rad = document.createElement("li");
      rad.textContent = (i ? "🔵 " : "🟡 ") + (s ? s.namn : "Väntar …");
      return rad;
    }));
    const natet = d.vagar.some((v) => v.oppen() || (v.framme && v.framme()));
    $("tStatus").textContent = d.rum ? (tittar ? "Matchen pågår." : "Kopplar ihop mobilerna …") : natet ? "" : nu() - d.borjan > 12000 ? "Får ingen kontakt med nätet. Kolla att du har internet." : "Kopplar upp …";
    $("tFortsatt").style.display = tittar ? "" : "none";
  }

  // ---------- bilderna från mobilen ----------
  function taEmotBild(m) {
    if (!(m.n > d.nr) || !Number.isInteger(m.n)) return;
    d.nr = m.n;
    d.hort = nu();
    if (m.vila) return;                          // mobilen visar en repris
    const tio = (l, n) => Array.isArray(l) && l.length === n;
    if (!tio(m.b, 6) || !Array.isArray(m.p) || m.p.length !== 2 || !m.p.every((p) => tio(p.t, 10)) || !tio(m.po, 2) || !tio(m.vs, 2) || !LAGEN[m.l]) return;
    const heltal = (v) => Math.max(0, Math.round(tal(v, 1e5)));
    const f = {
      c: tal(m.c, 1e12), lage: LAGEN[m.l], b: m.b.map((v) => tal(v, 95)), luft: m.luft === true, nat: m.nat === true,
      p: m.p.map((p) => ({ t: p.t.map((v) => tal(v, 20)), typ: TYPER[p.y] || "slag", har: p.h === true, hopp: p.o === true, traff: tio(p.r, 3) ? p.r.map((v) => tal(v, 1)) : null })),
      duell: heltal(m.d), langst: heltal(m.ld), slog: m.s === 0 ? du : m.s === 1 ? datorn : null, servare: m.v === 1 ? datorn : du,
      po: m.po.map(heltal), vs: m.vs.map(heltal), setSlut: m.sl === true, orsak: ORSAKER[m.r] || "",
      ss: Array.isArray(m.ss) ? m.ss.filter((s) => typeof s === "string" && /^\d{1,2}–\d{1,2}$/.test(s)).slice(0, 3) : [],
    };
    if (d.film.length && f.c <= d.film[d.film.length - 1].c) return;
    d.film.push(f);
    if (d.film.length > 200) d.film.shift();
    if (!tittar) borjaVisa(f);
  }
  function borjaVisa(f) {
    d.klocka = f.c - EFTER;
    d.bild = f;
    tittar = { spela };
    document.body.classList.add("tv");
    repris.nollstall(true);
    visaNamnen();
    nytt(f, null, true);
    natverk.stangMeny();
    visaLobbyn();
  }
  function slutaVisa() {
    if (!tittar) return;
    tittar = null;
    document.body.classList.remove("tv");
    $("vantar").textContent = "";
    repris.nollstall(true);
    Object.assign(du, { laddar: false, slagTimer: 0 }); datorn.slagTimer = 0;
    nyMatch();
    natverk.oppnaMeny("tv");
  }

  // Varje bildruta på datorn
  function spela(dt) {
    const sista = d.film.length ? d.film[d.film.length - 1] : d.bild;
    $("vantar").textContent = nu() - d.hort > 2500 ? "Väntar på mobilerna …" : "";
    if (repris.aktiv) {
      if (sista.lage === "serve" || sista.lage === "spel") repris.hoppa();     // mobilerna har gått vidare
      if (repris.aktiv) { repris.spela(dt); return; }
    }
    tid += dt;
    if (rop && (rop.tid -= dt) <= 0) rop = null;
    if (traffRing && (traffRing.tid -= dt) <= 0) traffRing = null;
    skakning = Math.max(0, skakning - dt);
    hurra = Math.max(0, hurra - dt);

    // klockan följer mobilens, men mjukt så att det inte rycker
    const fel = sista.c - EFTER - d.klocka, hopp = Math.abs(fel) > 0.7;
    d.klocka += hopp ? fel : dt + fel * Math.min(1, dt * 2);
    while (d.film.length && d.film[0].c <= d.klocka) {
      const f = d.film.shift(), forra = d.bild;
      d.bild = f;
      nytt(f, forra, hopp);
    }
    const a = d.bild, b = d.film[0] || a, t = b.c > a.c ? Math.max(0, Math.min(1, (d.klocka - a.c) / (b.c - a.c))) : 0;
    const nySida = a.lage !== "serve" && b.lage === "serve";                   // då flyttas alla till sina rutor på en gång
    const m = (x, y) => (nySida ? x : x + (y - x) * t);
    [du, datorn].forEach((p, i) => {
      const x = a.p[i].t, y = b.p[i].t, ner = (j) => (y[j] <= x[j] ? m(x[j], y[j]) : x[j]);      // tiderna räknar alltid nedåt
      Object.assign(p, { x: m(x[0], y[0]), y: m(x[1], y[1]), z: m(x[2], y[2]), vx: x[3], vz: x[4], kastTimer: ner(5), liggTimer: ner(6), kastX: x[7], kastZ: x[8], slagTimer: ner(9) });
      p.steg += Math.hypot(p.vx, p.vz) * dt * 3.2;
    });
    const B = a.b.map((v, i) => m(v, b.b[i]));
    Object.assign(boll, { x: B[0], y: B[1], z: B[2], vx: B[3], vy: B[4], vz: B[5] });
    if (lage === "spel") { boll.spar.push({ x: boll.x, y: boll.y, z: boll.z }); if (boll.spar.length > 12) boll.spar.shift(); }
    // den gula drar racketen bakåt när bollen närmar sig, på samma sätt som den blå
    du.laddar = lage === "spel" && senastSlog === datorn && boll.iLuften && !!boll.slagPunkt && boll.slagPunkt.tid - tid < 0.45;
    hejaFram(dt);
    repris.efter(dt);
  }

  // Något kan ha hänt sedan förra bilden: ett slag, en poäng eller en ny serve
  function nytt(f, forra, tyst) {
    const forraLage = forra ? forra.lage : "", slag = f.duell > 0 && (!forra || f.duell !== forra.duell) && !!f.slog;
    [du, datorn].forEach((p, i) => {
      const q = f.p[i];
      p.slagTyp = q.typ; p.harTraffat = q.har; p.hoppslag = q.hopp; p.traff = q.traff;
      if (!tyst && forra && q.t[5] > 0 && forra.p[i].t[5] <= 0) ljud("kast");
    });
    lage = f.lage; servare = f.servare; senastSlog = f.slog; duellSlag = f.duell; langstaDuell = f.langst; setSlut = f.setSlut;
    poang = { du: f.po[0], datorn: f.po[1] };
    vunnaSet = { du: f.vs[0], datorn: f.vs[1] };
    setSiffror = f.ss;
    if (!tyst && f.nat && !(forra && forra.nat)) ljud("nat");
    boll.iLuften = f.luft; boll.natFel = f.nat;
    if (f.nat) boll.landar = null;
    if (slag && lage === "spel") {
      const [x, y, z, vx, vy, vz] = f.b, p = senastSlog, smash = p.slagTyp === "smash";
      Object.assign(boll, { x, y, z, vx, vy, vz });
      boll.spar.length = 0;
      raknaUtBanan();
      if (!tyst) {
        slagLjud(p.slagTyp, p.hoppslag, Math.abs(boll.landar.z));
        traffRing = { x, y, z, tid: 0.25, stor: smash };
        if (smash) {
          skakning = p.hoppslag ? 0.3 : 0.2;
          rop = { text: p.hoppslag ? "HOPPSMASH!" : "SMASH!", tid: 0.8, x: f.p[p === du ? 0 : 1].t[0], y: 2.5, z: f.p[p === du ? 0 : 1].t[2] };
        } else if (p.slagTyp === "raddning") rop = { text: "RÄDDNING!", tid: 0.8, x, y: 1.6, z };
      }
    }
    if (forra && lage === forraLage) return;
    if (lage === "serve") {
      if (repris.info().plan) repris.nollstall();
      boll.landar = null;
      boll.spar.length = 0;
      meddelande = servare.namn + " servar";
    } else if (lage === "spel") meddelande = "";
    else {                                        // poäng. Den som vann bollen servar nästa.
      const vem = servare.namn, siffror = Math.max(...f.po) + "–" + Math.min(...f.po);
      meddelande = lage === "slut" ? vem + " vann matchen!" : setSlut ? vem + " vann set " + setSiffror.length + " med " + siffror + "!" : (f.orsak + " Poäng till " + vem + "!").trim();
      if (tyst || forraLage !== "spel") return;
      hurra = 1.4;
      ljud("golv");
      ljud(lage === "slut" ? "storJubel" : setSlut ? "setJubel" : "jubel");
      repris.bollenLandade(servare);
    }
  }

  // ===================================================================
  //  MOBILEN: går med, spelar som vanligt och skickar bilder
  // ===================================================================
  let g = null;
  function gaMed(kod) {                          // koden hörde till en stor skärm
    lamna();
    const denna = g = { jag: slumpId(), rum: "", gul: false, vagar: [], hort: nu(), n: 0, par: null, nyckel: "", namn: null, takt: 0, varv: 0 };
    natverk.oppnaMeny("gast");
    status("Går med …");
    g.vagar = natverk.vagarna(kod, false, (t) => { if (g === denna) horDatorn(las(t, g)); });
    g.takt = setInterval(mobilTakt, 50);
    nyttPar().then((p) => { denna.par = p; }).catch(() => {});
  }
  function lamna() {
    if (!g) return;
    sand(g, { t: "tvhejda" });
    stang(g);
    g = null;
  }
  const status = (t) => { $("mGastStatus").textContent = t; };
  function horDatorn(m) {
    if (!m || m.t !== "tvlage" || !Array.isArray(m.p) || typeof m.rum !== "string" || m.rum.length > 40) return;
    g.hort = nu();
    if (g.par && typeof m.k === "string" && m.k && (m.k !== g.nyckel || g.last !== du.namn + du.land)) lasNamnet(m.k);
    const plats = m.p.indexOf(g.jag);
    if (m.rum !== g.rum && (plats >= 0 || g.rum)) {
      g.rum = plats >= 0 ? m.rum : "";
      g.gul = plats === 0;
      if (kompis) natverk.stangMatchen(); else natverk.stangRum();
      natverk.oppnaMeny("gast");
      if (g.rum) { natverk.oppnaRum(g.rum, g.gul, null, true); return; }
    }
    if (!g.rum) status(plats >= 0 ? "Du är med! Väntar på nästa spelare …" : m.p.every(Boolean) ? "Det spelar redan två i den matchen." : "Går med …");
  }
  async function lasNamnet(k) {
    const denna = g, iv = crypto.getRandomValues(new Uint8Array(12));
    g.nyckel = k; g.last = du.namn + du.land;
    try {
      const d = await lasare.encrypt({ name: AES, iv }, await delad(denna.par, k), new TextEncoder().encode(JSON.stringify({ n: du.namn, l: du.land }).padEnd(60)));
      denna.namn = { k: denna.par.oppen, i: natverk.tillText(iv), d: natverk.tillText(d) };
    } catch (fel) {}
  }
  function mobilTakt() {
    g.varv++;
    if (g.varv % 20 === 1) {
      sand(g, { t: "tvhar", ...g.namn });
      if (!g.rum && nu() - g.hort > 8000) status("Får ingen kontakt med datorn. Kolla att den har kvar koden på skärmen.");
    }
    if (!g.gul || !kompis || !(g.vagar[0].oppen() || g.varv % 2 === 0)) return;       // hälften så ofta på reservvägen
    const m = { t: "tvbild", rum: g.rum, n: ++g.n };
    if (repris.aktiv) { sand(g, { ...m, vila: true }, false); return; }
    const spelare = (p) => ({ t: [p.x, p.y, p.z, p.vx, p.vz, p.kastTimer, p.liggTimer, p.kastX, p.kastZ, p.slagTimer].map(r3), y: TYPER.indexOf(p.slagTyp), h: p.harTraffat, o: !!p.hoppslag, r: p.traff && p.traff.map(r3) });
    sand(g, { ...m, c: r3(nu() / 1000), l: LAGEN.indexOf(lage), p: [spelare(du), spelare(datorn)], b: [boll.x, boll.y, boll.z, boll.vx, boll.vy, boll.vz].map(r3), luft: boll.iLuften, nat: !!boll.natFel,
      d: duellSlag, ld: langstaDuell, s: senastSlog === du ? 0 : senastSlog === datorn ? 1 : -1, v: servare === du ? 0 : 1, po: [poang.du, poang.datorn], vs: [vunnaSet.du, vunnaSet.datorn], ss: setSiffror, sl: setSlut,
      r: ORSAKER.findIndex((o) => meddelande.startsWith(o)) }, false);
  }

  $("mTv").onclick = starta;
  $("tFortsatt").onclick = natverk.stangMeny;
  $("tSluta").onclick = () => { avsluta(); natverk.visaSida("kompis"); };
  return {
    gaMed, lamna,
    // Sidan som ☰ öppnar när man är med här
    sida: () => (d ? "tv" : g && !kompis ? "gast" : ""),
    info: () => ({ d, g }),        // för felsökning
  };
})();
