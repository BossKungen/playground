// =====================================================================
//  PLATFORMS MED KOMPISAR
//  Upp till sex spelare springer på samma bana, var och en på sin egen skärm.
//  En av dem startar rummet, och de andra går med via QR-koden eller siffrorna.
//  Spelet är detsamma som när man spelar ensam (index.html). Här finns det som är
//  gemensamt: rummet, starten, var de andra är, svamparna och resultatet.
//  Nätverket är samma som i Minispelskaos (../minispelskaos/natverk.js).
// =====================================================================
const kompisar = (function () {
  const K = {
    maxTid: 180,           // sekunder innan loppet tar slut …
    efterVinnaren: 40,     // … eller så lång tid efter att den första har gått i mål
    poang: [6, 5, 4, 3, 2, 1],
  };
  const NATET = "https://bosskungen.github.io/playground/platforms/index.html";
  const VAGAR = BANOR;
  const nu = natverk.nu, $ = (id) => document.getElementById(id), ruta = $("kompisRuta");
  const sv = (v) => v.toFixed(1).replace(".", ",");

  let nat = null, rum = null;            // nat = jag håller i rummet, rum = jag är med i någon annans
  let kod = "", minNr = 0, namnen = {}, mittNamn = "";
  let bara = false;                      // sant när den här skärmen bara visar banan och alla spelar på mobiler
  let oppen = false, lopp = null;        // lopp = det som pågår på min skärm
  let flaggor = 0;                       // så många flaggor jag har passerat
  let andra = new Map(), svampar = [], tagna = new Set(), minaSvampar = 0;

  // ---------- bilder för alla figurer ----------
  const FIG = {};
  function hamtaBilder() {
    if (FIG.green_idle) return;
    for (const [f] of FLERA.FIGURER) for (const t of ["idle", "walk_a", "walk_b", "hit", "front"]) { FIG[f + "_" + t] = new Image(); FIG[f + "_" + t].src = figurAdress(f, t); }
  }
  const figurAdress = (f, t) => `../minispelskaos/grafik/character_${f}_${t}.png`;
  const figur = (nr, t) => FIG[FLERA.FIGURER[nr][0] + "_" + t];

  // ---------- rutan ovanpå spelet ----------
  function el(tagg, egenskaper = {}, ...barn) { const e = Object.assign(document.createElement(tagg), egenskaper); e.append(...barn); return e; }
  const knapp = (text, gor, klass = "") => el("button", { textContent: text, className: klass, onclick: gor });
  const rad = (...barn) => el("div", { className: "rad" }, ...barn);
  function visa(...barn) {
    oppen = true;
    for (const t in tangenter) tangenter[t] = false;
    ruta.classList.remove("doljd");
    ruta.replaceChildren(...barn);
  }
  function stang() { oppen = false; ruta.classList.add("doljd"); ruta.replaceChildren(); if (document.activeElement) document.activeElement.blur(); }
  function vem(nr) {
    const e = el("span", { className: "vem" }, el("img", { src: figurAdress(FLERA.FIGURER[nr][0], "front"), alt: "" }), namnen[nr] || "Spelare " + (nr + 1));
    e.style.color = FLERA.FIGURER[nr][1];
    return e;
  }

  function sparaNamn(t) {
    mittNamn = natverk.stadaNamn(t);
    if (mittNamn) try { localStorage.setItem("minispelskaos-namn", mittNamn); } catch (fel) {}
    return !!mittNamn;
  }
  function visaVal(forslag = "", text = "") {
    hamtaBilder();
    let sparat = mittNamn;
    try { sparat = sparat || localStorage.getItem("minispelskaos-namn") || ""; } catch (fel) {}
    const namn = el("input", { value: sparat, maxLength: 12, placeholder: "Ditt namn", autocomplete: "off" });
    const siffror = el("input", { value: forslag, maxLength: 5, placeholder: "12345", inputMode: "numeric", autocomplete: "off" });
    namn.setAttribute("aria-label", "Ditt namn"); siffror.setAttribute("aria-label", "Rummets fem siffror");
    const besked = el("p", { textContent: text });
    const medNamn = (gor) => () => { if (sparaNamn(namn.value)) gor(); else { besked.textContent = "Skriv ditt namn först."; namn.focus(); } };
    const gaMed = medNamn(() => {
      const k = siffror.value.replace(/\D/g, "");
      if (k.length === 5) anslut(k); else { besked.textContent = "Skriv de fem siffrorna som står på din kompis skärm."; siffror.focus(); }
    });
    for (const f of [namn, siffror]) f.onkeydown = (e) => { if (e.key === "Enter" && (forslag || siffror.value)) gaMed(); };
    visa(el("h2", { textContent: "Spela med kompisar" }), el("p", { textContent: "Alla springer på samma bana, var och en på sin egen skärm. Upp till sex spelare." }), namn,
      ...(forslag ? [rad(knapp("Gå med", gaMed))] : [rad(knapp("Starta ett rum", medNamn(() => startaRum(false)))), rad(knapp("📺 Visa bara banan här, alla spelar på mobiler", () => startaRum(true), "lugn")), el("p", { textContent: "eller gå med i en kompis rum:" }), rad(siffror, knapp("Gå med", gaMed))]),
      besked, knapp("Tillbaka", lamna, "lugn"));
  }
  function lamna() {
    if (nat) { for (const s of spelarna) if (s.gast) nat.taBort(s.gast); nat.stang(); }
    if (rum) rum.stang();
    nat = rum = null;
    lopp = null; spelarna = []; namnen = {}; bara = false;
    document.body.classList.remove("flera", "skarm");
    if (location.search) try { history.replaceState(null, "", location.pathname); } catch (fel) {}
    stang();
    if (lage !== "laddar") visaStart();
  }

  // ===================================================================
  //  JAG HÅLLER I RUMMET
  // ===================================================================
  let spelarna = [];                     // { nr, namn, total, gast } där den första är jag, om jag spelar själv
  let vald = 0, loppet = null, resultat = null;
  function startaRum(baraVisa) {
    bara = baraVisa;
    kod = String(10000 + Math.floor(Math.random() * 90000));
    minNr = bara ? -1 : 0; loppet = null; resultat = null;
    spelarna = bara ? [] : [{ nr: 0, namn: mittNamn, total: 0, gast: null }];
    namnen = bara ? {} : { 0: mittNamn };
    nat = natverk.vard(kod, {
      nyGast(g) {
        const nr = FLERA.FIGURER.findIndex((_, i) => !spelarna.some((s) => s.nr === i));
        if (nr < 0) return false;
        const s = { nr, namn: "Spelare " + (nr + 1), total: 0, gast: g };
        spelarna.push(s);
        spridNamnen();
        visaVila(s);
        ritaRummet();
        return true;
      },
      namn(g, namn) { const s = spelarna.find((x) => x.gast === g); if (s) { s.namn = namn; spridNamnen(); ritaRummet(); } },
      handelse(g, m) { const s = spelarna.find((x) => x.gast === g); if (s) hande(s, m); },
    }, "platforms");
    ritaRummet();
  }
  function spridNamnen() { namnen = Object.fromEntries(spelarna.map((s) => [s.nr, s.namn])); nat.namn(namnen); }
  function visaVila(s) {
    if (!s.gast) return;
    if (loppet) nat.visa(s.gast, { s: "vanta", jag: s.nr });
    else if (resultat) nat.visa(s.gast, { s: "resultat", jag: s.nr, lista: resultat });
    else nat.visa(s.gast, { s: "lobby", jag: s.nr });
  }
  function ritaRummet() {
    if (!nat || loppet) return;
    if (resultat) { visaResultat(resultat); return; }
    const minst = bara ? 1 : 2;
    const adress = new URL(location.protocol === "file:" ? NATET : location.href);
    adress.hash = ""; adress.search = "?rum=" + kod;
    const qr = el("canvas", { width: 420, height: 420 });
    const q = qrcode(0, "M");
    q.addData(adress.href); q.make();
    const n = q.getModuleCount(), r = Math.floor(420 / (n + 6)), marg = Math.floor((420 - r * n) / 2), x = qr.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, 420, 420); x.fillStyle = "#000";
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (q.isDark(a, b)) x.fillRect(marg + b * r, marg + a * r, r, r);
    visa(rad(qr, el("div", {}, el("p", { textContent: "Skanna koden, eller öppna Platforms och skriv:" }), el("div", { className: "kod", textContent: kod }))),
      rad(...spelarna.map((s) => vem(s.nr))), banval(),
      rad(knapp(spelarna.length >= minst ? "Starta" : bara ? "Väntar på mobiler …" : "Väntar på kompisar …", startaLopp), knapp("Stäng rummet", lamna, "lugn")));
    ruta.querySelectorAll(".rad:last-child button")[0].disabled = spelarna.length < minst;
  }
  function banval() {
    return rad(...VAGAR.map((b, i) => { const k = knapp(b.namn, () => { vald = i; ritaRummet(); }, "lugn"); k.setAttribute("aria-pressed", String(i === vald)); return k; }));
  }
  function startaLopp() {
    if (spelarna.length < 1) return;
    loppet = { start: nu() + 3400, slut: K.maxTid, sandNar: 0, varv: 0, svampId: 0, svampar: [], med: new Map(spelarna.map((s) => [s, { x: 0, langst: 0, mal: null, flagga: -1, mynt: 0, svampar: 0, plats: null }])) };
    resultat = null;
    borja({ bana: vald, flagga: -1, mynt: 0, svampar: FLERA.F.svampar }, loppet.start);
    for (const s of spelarna) loppvy(s);
  }
  function loppvy(s) { const l = loppet.med.get(s); if (s.gast) nat.visa(s.gast, { s: "lopp", jag: s.nr, bana: vald, start: loppet.start, flagga: l.flagga, mynt: l.mynt, svampar: FLERA.F.svampar - l.svampar }); }
  const borta = (s) => s.gast && nat.tyst(s.gast) > 6000;

  // Något har hänt hos en spelare, mig eller någon annan
  function hande(s, m) {
    const l = loppet && loppet.med.get(s);
    if (!l || l.mal !== null) return;
    if (m.t === "flagga" && Number.isInteger(m.n) && m.n > l.flagga && bana.kontroller[m.n]) { l.flagga = m.n; l.mynt = Math.max(0, Math.min(999, m.m | 0)); loppvy(s); }
    if (m.t === "svamp" && l.svampar < FLERA.F.svampar && Number.isFinite(m.x) && Number.isFinite(m.y)) {
      l.svampar++;
      loppet.svampar.push([++loppet.svampId, s.nr, Math.round(m.x), Math.round(m.y)]);
      loppet.sandNar = 0;
      loppvy(s);
    }
    if (m.t === "mal" && Number.isFinite(m.v)) {
      l.mal = Math.max(1, Math.min(m.v, (nu() - loppet.start) / 1000 + 0.2));
      loppet.slut = Math.min(loppet.slut, (nu() - loppet.start) / 1000 + K.efterVinnaren);
      if (s.gast) nat.visa(s.gast, { s: "imal", jag: s.nr, tid: l.mal });
    }
  }
  function vardTakt() {
    if (!nat) return;
    if (!loppet) {
      const kvar = spelarna.filter((s) => !s.gast || nat.tyst(s.gast) < 30000);
      if (kvar.length !== spelarna.length) { spelarna = kvar; spridNamnen(); ritaRummet(); }
      return;
    }
    const t = (nu() - loppet.start) / 1000, lista = [];
    for (const [s, l] of loppet.med) {
      const p = s.gast ? nat.plats(s.gast) : minPlats();
      if (p && t > 0 && l.mal === null) { l.plats = p; l.langst = Math.max(l.langst, p[0]); }
      const q = l.mal !== null && bana.mal ? [bana.mal.x + 50 + s.nr * 14, bana.mal.y, -1, 4] : t > 0 && l.plats ? l.plats : [bana.start.x, bana.start.y, 1, 0];
      lista.push([s.nr, ...q]);
    }
    const m = { a: lista, v: loppet.svampar };
    sand(m);
    if (nu() - loppet.sandNar > 95) {
      loppet.sandNar = nu(); loppet.varv++;
      for (const s of loppet.med.keys()) if (s.gast && (nat.direkt(s.gast) || loppet.varv % 2)) nat.sand(s.gast, m);
    }
    if (t > loppet.slut || (t > 1 && [...loppet.med].every(([s, l]) => l.mal !== null || borta(s)))) avgor();
  }
  function avgor() {
    const vag = Math.max(1, bana.mal ? bana.mal.x - bana.start.x : 1);
    const varde = (l) => (l.mal !== null ? 1e6 - Math.round(l.mal * 10) : Math.round(l.langst));
    const ordning = [...loppet.med].filter(([s]) => spelarna.includes(s)).sort((a, b) => varde(b[1]) - varde(a[1]));
    resultat = ordning.map(([s, l]) => {
      const plats = 1 + ordning.findIndex(([, b]) => varde(b) === varde(l)), p = K.poang[plats - 1] || 0;
      s.total += p;
      return [s.nr, plats, l.mal, Math.max(0, Math.min(99, Math.floor((l.langst - bana.start.x) / vag * 100))), p, s.total];
    });
    loppet = null;
    vald = (vald + 1) % VAGAR.length;
    spelarna.forEach(visaVila);
    visaResultat(resultat);
  }

  // ===================================================================
  //  JAG ÄR MED I NÅGON ANNANS RUM
  // ===================================================================
  let id = null;
  try { id = sessionStorage.getItem("platforms-id"); } catch (fel) {}
  if (!/^[a-z0-9]{10}$/.test(id || "")) { id = natverk.slumpId(); try { sessionStorage.setItem("platforms-id", id); } catch (fel) {} }

  function anslut(k) {
    if (rum) rum.stang();
    kod = k;
    const besked = el("p", { textContent: "Letar efter rummet " + k + " …" });
    visa(el("h2", { textContent: "Går med" }), besked, knapp("Avbryt", lamna, "lugn"));
    let vyn = null;
    const denna = rum = natverk.gast(k, id, {
      vy(v) {
        if (denna !== rum) return;
        vyn = v; minNr = FLERA.FIGURER[v.jag] ? v.jag : 0;
        ritaVyn();
      },
      namn(n) { if (denna === rum) { namnen = n; if (vyn && vyn.s !== "lopp") ritaVyn(); } },
      sand(m) { if (denna === rum && lopp) sand(m); },
      vibrera() {},
      nej(varfor) {
        if (denna !== rum) return;
        lamna();
        visaVal(varfor === "borta" ? "" : k, { fullt: "Rummet är fullt. Det får plats sex spelare.", version: "Ni har olika versioner av spelet. Ladda om sidan på båda och försök igen.", borta: "Rummet är stängt." }[varfor] || "");
      },
      kontakt(finns) {
        if (denna !== rum || !vyn) return;
        if (finns) ritaVyn();
        else visa(el("h2", { textContent: "Tappade kontakten" }), el("p", { textContent: "Försöker hitta rummet igen …" }), knapp("Lämna", lamna, "lugn"));
      },
    }, "platforms");
    rum.byttNamn(mittNamn);
    const koll = setInterval(() => {
      if (denna !== rum || vyn) { clearInterval(koll); return; }
      if (denna.lange() > 10000) { const l = denna.laget(); besked.textContent = (l.hittar || l.reserv ? "Hittar inte rummet " + k + ". Kolla siffrorna, och att din kompis har kvar rummet på skärmen." : "Får ingen kontakt med nätet. Kolla att du har internet.") + ` (Direkt: ${l.hittar ? "ja" : "nej"}, reserv: ${l.reserv} av ${l.antal})`; }
    }, 1000);

    function ritaVyn() {
      if (vyn.s === "lopp" && VAGAR[vyn.bana]) { stang(); borja(vyn, nu() + (vyn.start - rum.vardTid())); return; }
      if (vyn.s === "imal") { stang(); if (lopp) lopp.mal = vyn.tid; return; }
      lopp = null;
      if (vyn.s === "resultat" && Array.isArray(vyn.lista)) visaResultat(vyn.lista);
      else visa(el("h2", { textContent: "Du är med!" }), rad(vem(minNr)), el("p", { textContent: vyn.s === "vanta" ? "Ett lopp pågår. Du är med från nästa." : "Väntar på att loppet startar. Du styr med mobilen liggande." }), knapp("Lämna", lamna, "lugn"));
    }
  }

  // ===================================================================
  //  LOPPET PÅ MIN SKÄRM
  // ===================================================================
  function borja(v, start) {
    if (lopp && Math.abs(lopp.start - start) < 1500) return;       // samma lopp, bara ett nytt besked
    hamtaBilder();
    lopp = { start, mal: null };
    andra = new Map(); svampar = []; tagna = new Set(); minaSvampar = v.svampar;
    laddaBana(-1, VAGAR[v.bana]);
    bana.kontroller.forEach((k, i) => { k.aktiv = i <= v.flagga; });
    const fran = bana.kontroller[v.flagga] || bana.start;
    atersta = { x: fran.x, y: fran.y };
    mynt = v.mynt; poang = 0; liv = 1; tappadeMynt = []; partiklar = []; flytText = [];
    placeraSpelare();
    spelare.paMarken = true;
    kameraX = Math.max(0, spelare.x - BREDD * 0.4);
    document.body.classList.add(bara ? "skarm" : "flera");
    visaSvampar();
    lage = "vantar";
    stang();
  }
  function sag(m) { if (nat) hande(spelarna[0], m); else if (rum) rum.handelse(m); }
  function minPlats() { return FLERA.lage(spelare, lage === "dor" ? 3 : FLERA.vadGor(spelare)); }
  function sand(m) {
    if (Array.isArray(m.a)) FLERA.nyaPlatser(andra, m.a.filter((l) => Array.isArray(l) && l[0] !== minNr && FLERA.FIGURER[l[0]]));
    if (Array.isArray(m.v)) svampar = m.v.filter((v) => Array.isArray(v) && FLERA.FIGURER[v[1]]).map(([sid, nr, x, y]) => ({ id: sid, nr, x, y }));
  }
  function visaSvampar() { $("kSvamp").textContent = "🍄 " + minaSvampar + (PEKSKARM ? "" : " (S)"); $("kSvamp").disabled = !minaSvampar; $("kSvamp").style.opacity = minaSvampar ? 1 : 0.4; }
  function laggSvamp() {
    if (!lopp || lage !== "spel" || !minaSvampar || spelare.snurrig > 0 || spelare.frusen > 0) return;
    if (!FLERA.kanLagga(spelare, bana, arMark)) { flytText.push({ text: spelare.paMarken ? "Inte här!" : "Stå på marken!", x: spelare.x, y: spelare.y - 110, tid: 1, farg: "#fff" }); return; }
    minaSvampar--;
    visaSvampar();
    spela("tappa", 0.4);
    sag({ t: "svamp", x: Math.round(spelare.x), y: Math.round(spelare.y) });
  }
  $("kSvamp").addEventListener("pointerdown", (e) => { e.preventDefault(); laggSvamp(); });

  function visaResultat(lista) {
    lopp = null;
    if (lage !== "laddar") visaStart();
    document.body.classList.remove("flera", "skarm");
    const tabell = el("table", {}, el("tr", {}, ...["", "", "", "", "Totalt"].map((t) => el("th", { textContent: t }))));
    for (const [nr, plats, mal, procent, p, total] of lista) if (FLERA.FIGURER[nr]) {
      tabell.append(el("tr", {}, el("td", { textContent: plats }), el("td", {}, vem(nr)), el("td", { textContent: mal !== null ? sv(mal) + " s" : procent + " %" }), el("td", { textContent: "+" + p }), el("td", { textContent: total })));
    }
    const etta = lista.filter((l) => l[1] === 1).map((l) => namnen[l[0]] || "Spelare " + (l[0] + 1));
    visa(el("h2", { textContent: etta.join(" och ") + " vann loppet!" }), tabell,
      ...(nat ? [el("p", { textContent: "Nästa bana:" }), banval(), rad(knapp("Kör!", startaLopp), knapp("Till rummet", () => { resultat = null; for (const s of spelarna) s.total = 0; spelarna.forEach(visaVila); ritaRummet(); }, "lugn"))]
        : [el("p", { textContent: "Väntar på nästa bana …" }), knapp("Lämna", lamna, "lugn")]));
  }

  // Den stora skärmen följer den som leder av dem som inte är i mål
  function foljLedaren() {
    const kvar = [...andra.values()].filter((a) => a.vad !== 4), forst = kvar.length ? Math.max(...kvar.map((a) => a.x)) : andra.size && bana.mal ? bana.mal.x : bana.start.x;
    spelare.x = forst - BREDD * 0.2;
  }
  // Ett streck högst upp visar hur långt alla har kommit
  function ritaVagen() {
    const v = 90, h = BREDD - 90, y = 104, slut = bana.mal ? bana.mal.x : bana.kolumner * RUTA;
    ctx.fillStyle = "rgba(20, 30, 60, 0.6)"; ctx.fillRect(v, y - 5, h - v, 10);
    ctx.fillStyle = "#ffe14d"; ctx.fillRect(h - 4, y - 16, 8, 32);
    for (const a of andra.values()) {
      const del = Math.max(0, Math.min(1, (a.x - bana.start.x) / Math.max(1, slut - bana.start.x)));
      ctx.drawImage(figur(a.nr, "front"), v + (h - v) * del - 24, y - 32, 48, 48);
    }
  }

  setInterval(vardTakt, 50);
  $("medKompisar").onclick = () => visaVal();
  const inbjudan = new URLSearchParams(location.search).get("rum");      // kom hit via QR-koden
  if (/^\d{5}$/.test(inbjudan || "")) visaVal(inbjudan);

  // Det här använder spelet i index.html
  return {
    spelar: () => !!lopp,
    tittar: () => !!lopp && bara,
    menyOppen: () => oppen,
    laggSvamp,
    uppdatera(dt) {
      const t = (nu() - lopp.start) / 1000;
      tid = Math.max(0, t);                                        // samma tid för alla, så att plattformarna är på samma ställe
      if (lage === "vantar" && t >= 0) { lage = bara ? "tittar" : "spel"; flaggor = bana.kontroller.filter((k) => k.aktiv).length; spela("kontroll", 0.6); }
      const n = bana.kontroller.filter((k) => k.aktiv).length;
      if (lage === "spel" && n > flaggor) { flaggor = n; sag({ t: "flagga", n: n - 1, m: mynt }); }
      FLERA.flyttaAndra(andra, dt);
      if (bara) foljLedaren();
      if (rum) rum.plats(minPlats());
    },
    svampkoll() {
      if (lage === "spel" && FLERA.fastna(spelare, svampar, minNr, tagna)) {
        spela("frys", 0.5);
        flytText.push({ text: "SNURRIG!", x: spelare.x, y: spelare.y - 120, tid: 1.2, farg: "#ffd23f" });
      }
    },
    iMal() {
      lage = "imal";
      spelare.vx = 0;
      lopp.mal = (nu() - lopp.start) / 1000;
      spela("klar", 0.7);
      sag({ t: "mal", v: lopp.mal });
    },
    minBild() {
      const s = spelare;
      return figur(minNr, lage === "dor" || s.frusen > 0 || s.snurrig > 0 || s.knuff > 0 ? "hit" : !s.paMarken ? "walk_a" : s.vx && lage === "spel" ? (Math.floor(s.gangTid * 9) % 2 ? "walk_a" : "walk_b") : "idle");
    },
    ritaAndra() {
      FLERA.ritaSvampar(ctx, svampar, tagna, BILD.mushroom_red, kameraX, BREDD, tid);
      FLERA.ritaAndra(ctx, andra, figur, namnen, kameraX, BREDD, tid, bara ? 1 : undefined);
      if (spelare.snurrig > 0) FLERA.ritaStjarnor(ctx, spelare.x - kameraX, spelare.y, tid);
    },
    ritaHud() {
      const t = (nu() - lopp.start) / 1000, fore = [...andra.values()].filter((a) => a.vad === 4 || a.x > spelare.x).length;
      if (bara) ritaVagen();
      else textMedKant(fore + 1 + (fore < 2 ? ":a" : ":e"), 80, 60, 44, "#ffe14d", "left");
      if (!bara) {
        ctx.drawImage(BILD.hud_coin, 180, 14, 56, 56);
        textMedKant("× " + mynt, 242, 56, 34, "#fff", "left");
      }
      textMedKant(bana.namn.toUpperCase(), BREDD / 2, 54, 30, "#fff");
      textMedKant(sv(Math.max(0, lopp.mal ?? t)) + " s", BREDD - 70, 56, 34, "#fff", "right");
      if (t < 0) textMedKant(String(Math.min(3, Math.ceil(-t))), BREDD / 2, 400, 220, "#ffe14d");
      else if (t < 0.8) textMedKant("SPRING!", BREDD / 2, 380, 130, "#ffe14d");
      if (lage === "imal") {
        textMedKant("I MÅL!", BREDD / 2, 300, 110, "#7ee081");
        textMedKant("Väntar på de andra …", BREDD / 2, 360, 34, "#fff");
      }
    },
  };
})();
