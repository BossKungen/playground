// =====================================================================
//  MENYN OCH MATCHEN MOT EN ANNAN SPELARE
//
//  Båda kör spelet på sin egen skärm, och ser planen från sin egen sida.
//  - Du styr din spelare och avgör själv om du träffar bollen.
//  - När du slår skickas bollens plats och fart till kompisen.
//  - Den som bollen flyger mot avgör var den landar.
//  - Allt vänds ett halvt varv på vägen: din högersida är kompisens vänster.
//
//  Skärmarna hittar varandra med en femsiffrig kod och två vägar samtidigt:
//  1. Direkt mellan enheterna (WebRTC, med PeerJS). Snabbast.
//  2. Via en öppen meddelandetjänst på internet (MQTT). Den fungerar även när
//     nätverket stoppar den direkta vägen, och är reserv om den bryts.
//  Det enda som skickas är spelet: platser, slag och poäng, och namnen i låst form.
// =====================================================================
const natverk = (function () {
  const VERSION = 5;               // båda måste ha samma, annars räknar spelen olika
  const SERVRAR = window.TESTSERVRAR || {
    peer: { config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }] } },
    mqtt: ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt"],
  };
  const $ = (id) => document.getElementById(id);
  const nu = () => performance.now();
  const CUP_TYST = 60000;          // i en cup vinner man om motståndaren har varit borta så länge (millisekunder)
  const slumpId = () => Math.random().toString(36).slice(2, 10);
  // Det som kommer från nätet litar vi inte på: bara vanliga tal inom rimliga gränser
  const tal = (v, max) => (Number.isFinite(v) ? Math.max(-max, Math.min(max, v)) : 0);

  // ===================================================================
  //  MENYN
  // ===================================================================
  const meny = $("meny");
  let harSpelat = false, sidan = "start";
  const cupen = () => (typeof cup === "undefined" ? null : cup);      // cup.js och tv.js laddas efter den här filen
  const stora = () => (typeof tv === "undefined" ? null : tv);
  function visaSida(namn) {
    sidan = namn;
    for (const d of meny.querySelectorAll("[data-sida]")) d.classList.toggle("visa", d.dataset.sida === namn);
    $("mFortsatt").style.display = harSpelat ? "" : "none";
    $("mCupFortsatt").style.display = cupen() && cup.kanFortsatta() ? "" : "none";
    const iCup = !!cupen() && cup.iMatch();
    $("mNamnrad").style.display = ["start", "kompis", "gast", "cupval", "lobby"].includes(namn) || (namn === "match" && !iCup) ? "" : "none";
    $("mMatchText").textContent = kompis ? "Du spelar mot " + datorn.namn + ". Matchen fortsätter medan menyn är öppen." : "Matchen väntar medan menyn är öppen.";
    if (iCup) $("mMatchText").textContent += " Lämnar du matchen vinner " + datorn.namn + ".";
    meny.classList.toggle("bred", namn === "cup");
  }
  function oppnaMeny(sida) {
    menyOppen = true;
    du.laddar = false;
    for (const t in tangenter) tangenter[t] = false;
    visaSida(sida);
    meny.classList.add("oppen");
    if (cupen()) cup.rita();
  }
  function stangMeny() {
    menyOppen = false;
    meny.classList.remove("oppen");
    if (document.activeElement) document.activeElement.blur();
  }
  // Länderna man kan spela för: namnet i menyn, och det som står på tröjan som i riktiga tävlingar
  const LANDER = {
    SE: ["Sverige", "SWEDEN"], AU: ["Australien", "AUSTRALIA"], BE: ["Belgien", "BELGIUM"], BR: ["Brasilien", "BRAZIL"], BG: ["Bulgarien", "BULGARIA"],
    DK: ["Danmark", "DENMARK"], EG: ["Egypten", "EGYPT"], EE: ["Estland", "ESTONIA"], PH: ["Filippinerna", "PHILIPPINES"], FI: ["Finland", "FINLAND"],
    FR: ["Frankrike", "FRANCE"], GR: ["Grekland", "GREECE"], HK: ["Hongkong", "HONG KONG"], IN: ["Indien", "INDIA"], ID: ["Indonesien", "INDONESIA"],
    IE: ["Irland", "IRELAND"], IS: ["Island", "ICELAND"], IL: ["Israel", "ISRAEL"], IT: ["Italien", "ITALY"], JP: ["Japan", "JAPAN"],
    CA: ["Kanada", "CANADA"], CN: ["Kina", "CHINA"], HR: ["Kroatien", "CROATIA"], LV: ["Lettland", "LATVIA"], LT: ["Litauen", "LITHUANIA"],
    MY: ["Malaysia", "MALAYSIA"], MX: ["Mexiko", "MEXICO"], NL: ["Nederländerna", "NETHERLANDS"], NG: ["Nigeria", "NIGERIA"], NO: ["Norge", "NORWAY"],
    NZ: ["Nya Zeeland", "NEW ZEALAND"], PL: ["Polen", "POLAND"], PT: ["Portugal", "PORTUGAL"], RO: ["Rumänien", "ROMANIA"], CH: ["Schweiz", "SWITZERLAND"],
    RS: ["Serbien", "SERBIA"], SG: ["Singapore", "SINGAPORE"], ES: ["Spanien", "SPAIN"], GB: ["Storbritannien", "GREAT BRITAIN"], ZA: ["Sydafrika", "SOUTH AFRICA"],
    KR: ["Sydkorea", "KOREA"], TW: ["Taiwan", "CHINESE TAIPEI"], TH: ["Thailand", "THAILAND"], CZ: ["Tjeckien", "CZECHIA"], TR: ["Turkiet", "TÜRKIYE"],
    DE: ["Tyskland", "GERMANY"], UA: ["Ukraina", "UKRAINE"], HU: ["Ungern", "HUNGARY"], US: ["USA", "USA"], VN: ["Vietnam", "VIETNAM"], AT: ["Österrike", "AUSTRIA"],
  };
  const riktigtLand = (l) => (typeof l === "string" && Object.hasOwn(LANDER, l) ? l : "SE");
  for (const l in LANDER) $("mLand").add(new Option(LANDER[l][0], l));

  // Den som startar matchen är gul och den som går med är blå, på båda skärmarna
  const GUL = du.farg, BLA = datorn.farg;
  function bytMotstandare(namn, blaDu = false, land = "DK") {
    datorn.namn = namn;
    datorn.land = land;
    du.farg = blaDu ? BLA : GUL;
    datorn.farg = blaDu ? GUL : BLA;
    if (modeller) modeller.lag(blaDu, du.namn.toUpperCase(), LANDER[du.land][1], namn.toUpperCase(), LANDER[land][1]);
  }

  // Ditt namn. Man får ett från början, till exempel Player31212, och kan byta det i menyn.
  const NAMNLANGD = 14;
  const stadaNamn = (t) => Array.from(String(t).replace(/[\p{C}\p{Z}\s]+/gu, " ").trim()).slice(0, NAMNLANGD).join("").trim();
  function sparaNamn(t, land) {
    du.land = riktigtLand(land);
    $("mLand").value = du.land;
    du.namn = stadaNamn(t) || "Player" + (10000 + Math.floor(Math.random() * 90000));
    $("mNamn").value = du.namn;
    try { localStorage.setItem("badminton3d-namn", du.namn); localStorage.setItem("badminton3d-land", du.land); } catch (fel) {}
    bytMotstandare(datorn.namn, du.farg === BLA, datorn.land);
    if (rum) rum.skickaNamn();
  }
  $("mNamn").onchange = $("mLand").onchange = () => sparaNamn($("mNamn").value, $("mLand").value);
  $("mNamnrad").onsubmit = (e) => { e.preventDefault(); $("mNamn").blur(); };

  $("menyKnapp").onclick = () => { $("menyKnapp").blur(); oppnaMeny((cupen() && cup.sida()) || (stora() && tv.sida()) || (kompis ? "match" : "start")); };
  $("mFortsatt").onclick = $("mTillbaka").onclick = stangMeny;
  const reprisknappar = meny.querySelectorAll(".reprisknapp");
  function visaRepris() { for (const k of reprisknappar) k.textContent = "Repriser: " + (repris.pa ? "på" : "av"); }
  for (const k of reprisknappar) k.onclick = () => { repris.vaxla(); visaRepris(); };
  visaRepris();
  $("mDatorn").onclick = () => {
    bytMotstandare("Datorn");
    harSpelat = true;
    nyMatch();
    stangMeny();
  };
  $("mKompis").onclick = () => visaSida("kompis");
  for (const k of meny.querySelectorAll("[data-till]")) {
    k.onclick = () => { stangRum(); if (stora()) tv.lamna(); visaSida(k.dataset.till); };
  }
  $("mStarta").onclick = () => oppnaRum(String(10000 + Math.floor(Math.random() * 90000)), true);
  $("mGaMed").onsubmit = (e) => {
    e.preventDefault();
    const kod = $("mKod").value.replace(/\D/g, "");
    if (kod.length !== 5) { $("mKod").focus(); return; }
    oppnaRum(kod, false);
  };
  $("mLamna").onclick = () => { if (cupen() && cup.iMatch()) { cup.geUpp(); return; } if (rum) rum.lamna(); visaSida("start"); };

  function visaStatus(t) { $("mVardStatus").textContent = $("mGastStatus").textContent = t; }

  // QR-koden är en länk till spelet med matchkoden i
  function ritaQR(kod, duk) {
    const adress = new URL(location.href);
    adress.hash = ""; adress.search = "?rum=" + kod;
    const q = qrcode(0, "M");
    q.addData(adress.href);
    q.make();
    const n = q.getModuleCount(), c = duk, x = c.getContext("2d");
    const ruta = Math.floor(c.width / (n + 6)), marg = Math.floor((c.width - ruta * n) / 2);
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "#000";
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(marg + k * ruta, marg + r * ruta, ruta, ruta);
  }

  // Biblioteken hämtas först när någon vill spela mot en kompis
  const hamtade = {};
  function hamta(fil) {
    return hamtade[fil] = hamtade[fil] || new Promise((klar, fel) => {
      const s = document.createElement("script");
      s.src = fil; s.onload = klar;
      s.onerror = () => { delete hamtade[fil]; fel(new Error(fil)); };
      document.head.append(s);
    });
  }

  // ===================================================================
  //  VÄG 1: DIREKT MELLAN ENHETERNA (PeerJS)
  // ===================================================================
  function direktVag(kod, vard, taEmot) {
    let peer = null, stangd = false, forsok = 0;
    const linor = new Set();
    const id = "badminton3d-" + kod;
    function lina(c) {
      c.on("open", () => linor.add(c));
      c.on("data", (d) => taEmot(d));
      c.on("close", () => { linor.delete(c); if (!vard) igen(); });
      c.on("error", () => { linor.delete(c); });
    }
    function igen() {                      // försök på nytt, lite glesare för varje gång
      if (stangd) return;
      clearTimeout(forsok);
      forsok = setTimeout(starta, 4000);
    }
    function starta() {
      if (stangd || linor.size) return;
      if (peer) peer.destroy();
      peer = vard ? new Peer(id, { debug: 0, ...SERVRAR.peer }) : new Peer({ debug: 0, ...SERVRAR.peer });
      if (vard) peer.on("connection", lina);
      else peer.on("open", () => { lina(peer.connect(id, { reliable: true, serialization: "json" })); igenOmTyst(); });
      peer.on("error", (e) => { if (e.type !== "webrtc") igen(); });
      peer.on("disconnected", () => { if (!stangd && peer && !peer.destroyed) setTimeout(() => { try { peer.reconnect(); } catch (fel) {} }, 1500); });
    }
    function igenOmTyst() { clearTimeout(forsok); forsok = setTimeout(() => { if (!linor.size) starta(); }, 12000); }
    hamta("lib/peerjs.min.js").then(starta).catch(() => {});
    return {
      oppen: () => linor.size > 0,
      framme: () => !!peer && peer.open,        // har kontakt med tjänsten som hittar kompisen
      skicka(text) { for (const c of linor) if (c.open) { try { c.send(text); } catch (fel) {} } },
      stang() { stangd = true; clearTimeout(forsok); if (peer) peer.destroy(); },
    };
  }

  // ===================================================================
  //  VÄG 2: VIA EN MEDDELANDETJÄNST (MQTT över WebSocket)
  // ===================================================================
  function omvag(adress, lyssna, sand, taEmot) {
    const kodare = new TextEncoder(), avkodare = new TextDecoder();
    let ws = null, oppen = false, stangd = false, puls = 0, vanta = 1500;
    const str = (t) => { const b = kodare.encode(t); return [b.length >> 8, b.length & 255, ...b]; };
    function paket(typ, innehall) {
      const langd = [];
      let n = innehall.length;
      do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; langd.push(b); } while (n);
      ws.send(new Uint8Array([typ, ...langd, ...innehall]));
    }
    function starta() {
      if (stangd) return;
      let rest = new Uint8Array(0);
      try { ws = new WebSocket(adress, "mqtt"); } catch (fel) { return; }
      ws.binaryType = "arraybuffer";
      ws.onopen = () => paket(0x10, [...str("MQTT"), 4, 2, 0, 60, ...str("b3d-" + slumpId() + slumpId())]);
      ws.onmessage = (e) => {
        const bit = new Uint8Array(e.data), allt = new Uint8Array(rest.length + bit.length);
        allt.set(rest); allt.set(bit, rest.length);
        let i = 0;
        while (i + 2 <= allt.length) {
          let langd = 0, gang = 1, j = i + 1, b;
          do { b = allt[j++]; langd += (b & 127) * gang; gang *= 128; } while (b & 128 && j < allt.length);
          if (b === undefined || b & 128 || j + langd > allt.length) break;     // resten kommer i nästa bit
          hantera(allt[i], allt.subarray(j, j + langd));
          i = j + langd;
        }
        rest = allt.slice(i);
      };
      ws.onclose = () => {
        oppen = false;
        clearInterval(puls);
        if (!stangd) { setTimeout(starta, vanta); vanta = Math.min(15000, vanta * 1.7); }
      };
    }
    function hantera(typ, d) {
      if (typ >> 4 === 2) {                                   // inloggad: börja lyssna
        if (d[1] !== 0) { ws.close(); return; }
        paket(0x82, [0, 1, ...str(lyssna), 0]);
      } else if (typ >> 4 === 9) {                            // lyssnar
        oppen = true;
        vanta = 1500;
        clearInterval(puls);
        puls = setInterval(() => { if (ws.readyState === 1) paket(0xc0, []); }, 25000);
      } else if (typ >> 4 === 3) {                            // ett meddelande
        const n = d[0] * 256 + d[1];
        taEmot(avkodare.decode(d.subarray(2 + n)));
      }
    }
    starta();
    return {
      oppen: () => oppen && ws.readyState === 1,
      skicka(text) { if (this.oppen()) paket(0x30, [...str(sand), ...kodare.encode(text)]); },
      stang() { stangd = true; clearInterval(puls); if (ws) ws.close(); },
    };
  }

  // ===================================================================
  //  RUMMET: två spelare med samma kod
  // ===================================================================
  let rum = null;
  function stangRum() { if (rum) { rum.stang(); rum = null; } }

  // De tre vägarna till dem som har samma kod
  function vagarna(kod, vard, taEmot) {
    const amne = "playground-badminton3d/" + kod + "/";
    return [direktVag(kod, vard, taEmot),
      ...SERVRAR.mqtt.map((a) => omvag(a, amne + (vard ? "vard" : "gast"), amne + (vard ? "gast" : "vard"), taEmot))];
  }
  function stangMatchen() {
    kompis = null;
    bollTakt = 1;
    stangRum();
    bytMotstandare("Datorn");
    nyMatch();
  }

  // Namnen låses innan de skickas, eftersom reservvägen är öppen för alla
  const EC = { name: "ECDH", namedCurve: "P-256" };
  const tillText = (b) => btoa(String.fromCharCode(...new Uint8Array(b)));
  const franText = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

  // iCup finns när matchen är en del av en cup, och är cupens svar på det som händer
  // viaTv är sant när en stor skärm har parat ihop två mobiler, se tv.js
  function oppnaRum(kod, vard, iCup = null, viaTv = false) {
    stangRum();
    const status = (t) => { if (iCup) iCup.status(/olika/.test(t) ? t : ""); else visaStatus(t); };
    if (!iCup) visaSida(vard && !viaTv ? "vard" : "gast");
    status(viaTv ? "Kopplar ihop er …" : vard ? "Kopplar upp …" : "Letar efter matchen " + kod + " …");
    if (vard && !iCup && !viaTv) {
      $("mRum").textContent = kod;
      hamta("lib/qrcode.js").then(() => ritaQR(kod, $("mQr"))).catch(() => { $("mQr").style.display = "none"; });
    }

    const jag = slumpId();
    let den = null;                        // kompisens id, när ni har hittat varandra
    let vagar = [];
    let stangd = false;
    const borjan = nu();

    // ---------- skicka och ta emot ----------
    function skicka(m, allaVagar = true) {
      const text = JSON.stringify({ f: jag, ...m });
      const oppna = vagar.filter((v) => v.oppen());
      for (const v of allaVagar ? oppna : oppna.slice(0, 1)) v.skicka(text);
    }
    // Viktiga händelser (slag och poäng) numreras. De skickas om tills kompisen
    // har svarat att de kommit fram, och hanteras alltid i rätt ordning.
    let utNr = 0, inNr = 0;
    let obekraftade = [];
    const vantande = new Map();
    function handelse(m) {
      m.nr = ++utNr;
      obekraftade.push({ m, tid: nu() });
      skicka(m);
    }

    let senastHort = 0, denGomd = false, ekoTid = 0, ekoNar = 0, tur = 0.1;
    let malbild = null, malbildNar = 0, malbildNr = 0, utBild = 0;

    function taEmot(text) {
      if (stangd || typeof text !== "string" || text.length > 2000) return;
      let m;
      try { m = JSON.parse(text); } catch (fel) { return; }
      if (!m || typeof m !== "object" || m.f === jag) return;

      if (m.t === "hej" && vard) {
        if (m.v !== VERSION) { skicka({ t: "version", till: m.f }); return; }
        if (den && den !== m.f && nu() - senastHort < 5000) { skicka({ t: "fullt", till: m.f }); return; }
        skicka({ t: "valkommen", till: m.f });
        if (den !== m.f) { den = m.f; borjaMatch(); }
        return;
      }
      if (!vard && m.till === jag && m.f !== den && (!den || (iCup && m.t === "valkommen"))) {
        if (m.t === "cup" && !iCup) { stangRum(); cup.gaMed(kod); return; }           // koden hörde till en cup
        if (m.t === "tv" && !iCup && stora()) { stangRum(); tv.gaMed(kod); return; }   // koden hörde till en stor skärm
        if (m.t === "valkommen") { den = m.f; borjaMatch(); }
        if (m.t === "fullt") status("Det spelar redan två i den matchen.");
        if (m.t === "version") status("Ni har olika versioner av spelet. Ladda om sidan på båda och försök igen.");
        return;
      }
      if (m.f !== den || !den) return;

      senastHort = nu();
      if (m.t === "bild") { taEmotBild(m); return; }
      if (Number.isInteger(m.nr) && m.nr > inNr && m.nr < inNr + 100) {
        vantande.set(m.nr, m);
        while (vantande.has(inNr + 1)) {
          const nasta = vantande.get(++inNr);
          vantande.delete(inNr);
          (HANDELSER[nasta.t] || (() => {}))(nasta);
        }
      }
    }

    // ---------- namnen ----------
    // Reservvägen är öppen för alla, så namnen låses med en nyckel som bara de två skärmarna kan räkna ut.
    // Kan webbläsaren inte låsa skickas inget namn, och då står det "Kompisen".
    const lasare = window.crypto && crypto.subtle;
    let minNyckel = null, delad = null;
    function bytNycklar() {
      delad = null;
      minNyckel = lasare ? lasare.generateKey(EC, false, ["deriveKey"]) : null;
      if (!minNyckel) return;
      const vem = den;
      minNyckel.then((n) => lasare.exportKey("raw", n.publicKey)).then((k) => { if (!stangd && den === vem) handelse({ t: "nyckel", k: tillText(k) }); }).catch(() => {});
    }
    async function skickaNamn() {
      if (!delad) return;
      const vem = den, iv = crypto.getRandomValues(new Uint8Array(12));
      try {
        const last = await lasare.encrypt({ name: "AES-GCM", iv }, await delad, new TextEncoder().encode(JSON.stringify({ n: du.namn, l: du.land }).padEnd(60)));
        if (!stangd && den === vem) handelse({ t: "namn", i: tillText(iv), d: tillText(last) });
      } catch (fel) {}
    }
    async function lasNamn(m) {
      const vem = den;
      try {
        const ren = await lasare.decrypt({ name: "AES-GCM", iv: franText(m.i) }, await delad, franText(m.d));
        const svar = JSON.parse(new TextDecoder().decode(ren));
        const namn = stadaNamn(svar.n);
        if (stangd || den !== vem || !namn) return;
        meddelande = meddelande.replace(datorn.namn, () => namn);
        bytMotstandare(namn, !vard, riktigtLand(svar.l));
      } catch (fel) {}
    }

    // ---------- matchen ----------
    let matchNr = 0;
    function borjaMatch() {
      utNr = inNr = 0; obekraftade = []; vantande.clear();
      malbild = null; malbildNr = 0; utBild = 0;
      matchNr = 1;
      repris.nollstall(true);
      senastHort = nu();
      if (iCup) { iCup.borjar(); bytMotstandare(iCup.namn, !vard, iCup.land); } else bytMotstandare("Kompisen", !vard, "SE");
      kompis = spel;
      bytNycklar();
      harSpelat = false;
      nyMatch(vard ? du : datorn);
      stangMeny();
    }
    function avsluta(text) {
      stangMatchen();
      if (stora()) tv.lamna();
      if (location.search) try { history.replaceState(null, "", location.pathname); } catch (fel) {}
      if (text) { $("mSlutText").textContent = text; oppnaMeny("slut"); }
    }

    // Kompisens plats, ungefär tjugo gånger i sekunden
    const r2 = (v) => Math.round(v * 1000) / 1000;
    function skickaBild() {
      const jagNu = repris.riktigDu || du;               // inte den som syns i reprisen
      skicka({
        t: "bild", n: ++utBild, ok: inNr, c: Math.round(nu()), e: ekoTid, h: Math.round(nu() - ekoNar), g: document.hidden,
        p: [jagNu.x, jagNu.z, jagNu.vx, jagNu.vz, jagNu.y, repris.riktigDu ? 0 : du.vy, jagNu.kastTimer, jagNu.liggTimer, jagNu.kastX, jagNu.kastZ, jagNu.slagTimer].map(r2),
        s: jagNu.harTraffat, k: jagNu.slagTyp === "smash",
      }, false);
    }
    function taEmotBild(m) {
      if (Number.isInteger(m.ok)) obekraftade = obekraftade.filter((o) => o.m.nr > m.ok);
      denGomd = m.g === true;
      if (!(m.n > malbildNr) || !Array.isArray(m.p) || m.p.length !== 11) return;
      malbildNr = m.n;
      ekoTid = tal(m.c, 1e12); ekoNar = nu();
      if (m.e) tur += (Math.max(0, Math.min(1, (nu() - tal(m.e, 1e12) - tal(m.h, 1e9)) / 1000)) - tur) * 0.15;
      const [x, z, vx, vz, y, vy, kast, ligg, kx, kz, slag] = m.p.map((v) => tal(v, 20));
      malbild = { x: -x, z: -z, vx: -vx, vz: -vz, y: Math.max(0, y), vy };
      malbildNar = nu();
      if (repris.aktiv) return;
      if (kast > 0 && datorn.kastTimer <= 0) ljud("kast");
      datorn.kastTimer = kast; datorn.liggTimer = ligg;
      datorn.kastX = -kx; datorn.kastZ = -kz;
      if (slag > 0 && !m.s && datorn.slagTimer <= 0) {        // hen har börjat svinga
        datorn.slagTimer = Math.min(slag, INST.slagTid);
        datorn.harTraffat = false; datorn.traff = null;
        datorn.slagTyp = m.k ? "smash" : "slag";
      }
    }

    const HANDELSER = {
      slag(m) {
        if (!Array.isArray(m.b) || m.b.length !== 6) return;
        if (lage !== "spel") {
          if (lage !== "serve") startaServe();
          lage = "spel"; meddelande = "";
        }
        const b = m.b.map((v) => tal(v, 95)), p = datorn;
        Object.assign(boll, { x: -b[0], y: Math.max(0, b[1]), z: -b[2], vx: -b[3], vy: b[4], vz: -b[5], iLuften: true, natFel: false });
        boll.spar.length = 0;
        p.slagTyp = ["smash", "raddning", "serve"].includes(m.typ) ? m.typ : "slag";
        p.traff = Array.isArray(m.r) && m.r.length === 3 ? m.r.map((v) => tal(v, 1)) : null;
        p.harTraffat = true;
        p.hoppslag = m.h === true;
        p.slagTimer = INST.slagTid * 0.6;
        senastSlog = p;
        duellSlag = Math.max(1, Math.round(tal(m.n, 1e5)));
        bollTakt = 1;
        const smash = p.slagTyp === "smash";
        traffRing = { x: boll.x, y: boll.y, z: boll.z, tid: 0.25, stor: smash };
        if (smash) {
          skakning = m.h ? 0.3 : 0.2;
          rop = { text: m.h ? "HOPPSMASH!" : "SMASH!", tid: 0.8, x: p.x, y: p.y + 2.5, z: p.z };
        } else if (p.slagTyp === "raddning") rop = { text: "RÄDDNING!", tid: 0.8, x: p.x, y: 1.6, z: p.z };
        raknaUtBanan();
        slagLjud(p.slagTyp, p.hoppslag, boll.landar ? Math.abs(boll.landar.z) : 5);
      },
      land(m) {                                               // bollen landade på kompisens sida
        if (lage !== "spel" || senastSlog !== du) return;
        boll.x = -tal(m.x, 20); boll.z = -tal(m.z, 20); boll.y = 0.06;
        boll.natFel = m.nat === true;
        boll.iLuften = false;
        bollTakt = 1;
        bollLandade();
      },
      match(m) { if (m.m === matchNr + 1) { matchNr++; nyMatch(vard ? du : datorn); } },
      nyckel(m) {
        if (!minNyckel || typeof m.k !== "string") return;
        delad = minNyckel.then((n) => lasare.importKey("raw", franText(m.k), EC, false, [])
          .then((k) => lasare.deriveKey({ name: "ECDH", public: k }, n.privateKey, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"])));
        delad.catch(() => {});
        skickaNamn();
      },
      namn(m) { if (delad && typeof m.i === "string" && typeof m.d === "string") lasNamn(m); },
      repris(m) { repris.kompisenKlar(m.n); },
      hejda() { if (iCup) { if (!iCup.slut()) iCup.lamnade(); } else avsluta(datorn.namn + " har lämnat matchen."); },
    };

    // Det här använder spelet i index.html
    const spel = {
      gast: !vard,
      slog(typ, hoppade) {
        handelse({ t: "slag", typ, h: hoppade, n: duellSlag, r: du.traff.map(r2), b: [boll.x, boll.y, boll.z, boll.vx, boll.vy, boll.vz].map((v) => Math.round(v * 1e4) / 1e4) });
        // Kompisens svar är framme lite efter att bollen är det. Bollen får flyga så mycket långsammare.
        const flyg = Math.max(0.3, boll.slagPunkt.tid - tid);
        bollTakt = Math.max(0.7, flyg / (flyg + tur));
      },
      reprisKlar(n) { handelse({ t: "repris", n }); },
      landade() { handelse({ t: "land", x: boll.x, z: boll.z, nat: boll.natFel }); },
      nyMatch() {
        matchNr++;
        handelse({ t: "match", m: matchNr });
        nyMatch(vard ? du : datorn);
      },
      styr(dt) {
        const p = datorn;
        fysikKast(p, dt);
        if (!malbild) { flytta(p, 0, 0, dt); return; }
        const alder = Math.min(0.25, (nu() - malbildNar) / 1000);
        const dx = malbild.x + malbild.vx * alder - p.x, dz = malbild.z + malbild.vz * alder - p.z;
        flytta(p, tal(malbild.vx + dx * 10, 14), tal(malbild.vz + dz * 10, 14), dt);
        p.y = Math.max(0, malbild.y + (malbild.y > 0 ? malbild.vy * alder - INST.hoppGravitation * alder * alder / 2 : 0));
      },
      vantar() {
        const tyst = nu() - senastHort;
        if (iCup && iCup.slut()) { $("vantar").textContent = ""; return false; }      // den andra kan redan ha gått vidare
        const vantar = denGomd || tyst > 2500;
        if (iCup && tyst > 8000) {                             // i en cup kan man inte vänta hur länge som helst
          const kvar = Math.ceil((CUP_TYST - tyst) / 1000);
          $("vantar").textContent = datorn.namn + " har tappat kontakten. Matchen väntar …" + (kvar < 45 ? " Du vinner om " + Math.max(0, kvar) + " sekunder." : "");
          if (kvar <= 0 && navigator.onLine !== false && vagar.some((v) => v.oppen())) iCup.lamnade();
          return true;
        }
        $("vantar").textContent = !vantar ? "" : tyst > 15000 ? datorn.namn + " verkar ha tappat kontakten. Tryck på ☰ för att lämna matchen." :
          denGomd ? datorn.namn + " tittar på något annat. Matchen väntar …" : "Väntar på " + datorn.namn + " …";
        if (!vantar && repris.vantarPaKompis()) $("vantar").textContent = datorn.namn + " tittar på reprisen …";
        return vantar;
      },
      // för felsökning
      info: () => ({ direkt: vagar[0].oppen(), omvagar: vagar.slice(1).filter((v) => v.oppen()).length, fordrojning: Math.round(tur * 1000), obekraftade: obekraftade.length }),
    };

    // ---------- takten ----------
    let varv = 0;
    const takt = setInterval(() => {
      varv++;
      const nagon = vagar.some((v) => v.oppen());
      if (!den) {
        if (varv % 14 === 0 && !vard) skicka({ t: "hej", v: VERSION });
        if (varv % 10 === 0) {
          const lang = nu() - borjan > 12000;
          // Visar vad som fungerar, så att man kan se varför en enhet inte kommer med
          const lage = lang ? " (Direkt: " + (vagar[0].framme() ? "ja" : "nej") + ", reserv: " + vagar.slice(1).filter((v) => v.oppen()).length + " av " + (vagar.length - 1) + ")" : "";
          if (viaTv) status("Kopplar ihop er …" + lage);
          else if (vard) status((nagon || vagar[0].framme() ? "Väntar på din kompis …" : lang ? "Får ingen kontakt med nätet. Kolla att du har internet." : "Kopplar upp …") + lage);
          else if (!/olika|redan/.test($("mGastStatus").textContent) && lang) {
            status((nagon || vagar[0].framme() ? "Hittar ingen match med koden " + kod + ". Kolla siffrorna, och att din kompis har kvar koden på skärmen." : "Får ingen kontakt med nätet. Kolla att du har internet.") + lage);
          }
        }
        return;
      }
      if (iCup && !vard && varv % 20 === 0 && nu() - senastHort > 4000) skicka({ t: "hej", v: VERSION });     // den andra kan ha laddat om sidan
      if (vagar[0].oppen() || varv % 2 === 0) skickaBild();       // hälften så ofta på omvägen
      for (const o of obekraftade) if (nu() - o.tid > 350) { o.tid = nu(); skicka(o.m); }
    }, 50);

    rum = {
      skickaNamn,
      sagHejda() { if (den) handelse({ t: "hejda" }); },
      lamna() { handelse({ t: "hejda" }); avsluta(""); },
      stang() {
        stangd = true;
        clearInterval(takt);
        $("vantar").textContent = "";
        const gamla = vagar;
        setTimeout(() => gamla.forEach((v) => v.stang()), 400);    // låt det sista meddelandet hinna iväg
      },
    };
    vagar = vagarna(kod, vard, taEmot);
  }

  // ===================================================================
  //  STARTA
  // ===================================================================
  let sparat = "", land = "";
  try { sparat = localStorage.getItem("badminton3d-namn") || ""; land = localStorage.getItem("badminton3d-land"); } catch (fel) {}
  sparaNamn(sparat, land);
  oppnaMeny("start");
  const inbjudan = new URLSearchParams(location.search).get("rum");      // kom hit via QR-koden
  if (/^\d{5}$/.test(inbjudan || "")) oppnaRum(inbjudan, false);

  // Det som cupen (cup.js) använder härifrån
  return {
    $, nu, VERSION, LANDER, EC, slumpId, stadaNamn, riktigtLand, bytMotstandare, tillText, franText,
    visaSida, oppnaMeny, stangMeny, oppnaRum, stangRum, stangMatchen, vagarna, ritaQR, hamta,
    sida: () => sidan,
    sagHejda() { if (rum) rum.sagHejda(); },
  };
})();
