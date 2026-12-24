// =====================================================================
//  NÄTVERKET: en skärm som håller i spelet och upp till sex som är med
//  Används i Minispelskaos och i Platforms för flera spelare.
//
//  De hittar varandra med en femsiffrig kod och två vägar samtidigt:
//  1. Direkt mellan enheterna (WebRTC, med PeerJS). Snabbast.
//  2. Via en öppen meddelandetjänst på internet (MQTT). Den fungerar även när
//     nätverket stoppar den direkta vägen, och är reserv om den bryts.
//
//  Så här pratar de med varandra:
//  - Mobilen skickar en "puls" några gånger i sekunden, och direkt när något händer.
//    Händelser (tryck) följer med i varje puls tills den stora skärmen har svarat att de kommit fram.
//  - Den stora skärmen svarar med en "vy": det som mobilen ska visa just nu.
//    Tappar mobilen kontakten en stund får den alltid den senaste vyn när den är tillbaka.
//  - Svaret innehåller också den stora skärmens klocka. Mobilen räknar ut skillnaden mot sin egen,
//    så att tryck kan tidsstämplas rätt även när nätet är långsamt.
// =====================================================================
const natverk = (function () {
  const VERSION = 2;               // den stora skärmen och mobilen måste ha samma
  const SERVRAR = window.TESTSERVRAR || {
    peer: { config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }] } },
    mqtt: ["wss://broker.emqx.io:8084/mqtt", "wss://broker.hivemq.com:8884/mqtt"],
  };
  const nu = () => performance.now();
  const slumpId = () => Math.random().toString(36).slice(2, 12).padEnd(10, "0");
  const arObjekt = (m) => !!m && typeof m === "object";
  const tal = (v, max) => (Number.isFinite(v) ? Math.max(-max, Math.min(max, v)) : 0);
  function las(text) {
    if (typeof text !== "string" || text.length > 4000) return null;
    try { const m = JSON.parse(text); return arObjekt(m) ? m : null; } catch (fel) { return null; }
  }

  // Namnen låses innan de skickas, åt båda hållen, eftersom reservvägen är öppen för alla.
  // Kan webbläsaren inte låsa skickas inget namn, och då heter man "Spelare 1".
  const EC = { name: "ECDH", namedCurve: "P-256" };
  const lasare = window.crypto && crypto.subtle;
  const tillText = (b) => btoa(String.fromCharCode(...new Uint8Array(b)));
  const franText = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  async function nyttPar() {
    if (!lasare) return null;
    try {
      const par = await lasare.generateKey(EC, false, ["deriveKey"]);
      return { hemlig: par.privateKey, oppen: tillText(await lasare.exportKey("raw", par.publicKey)) };
    } catch (fel) { return null; }
  }
  async function delad(par, andras) {
    const k = await lasare.importKey("raw", franText(andras), EC, false, []);
    return lasare.deriveKey({ name: "ECDH", public: k }, par.hemlig, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function lasIn(nyckel, sak) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const last = await lasare.encrypt({ name: "AES-GCM", iv }, await nyckel, new TextEncoder().encode(JSON.stringify(sak).padEnd(64)));
    return { i: tillText(iv), d: tillText(last) };
  }
  async function lasUpp(nyckel, m) {
    return JSON.parse(new TextDecoder().decode(await lasare.decrypt({ name: "AES-GCM", iv: franText(m.i) }, await nyckel, franText(m.d))));
  }
  const NAMNLANGD = 12;
  const stadaNamn = (t) => Array.from(String(t).replace(/[\p{C}\p{Z}\s]+/gu, " ").trim()).slice(0, NAMNLANGD).join("").trim();

  // ===================================================================
  //  VÄG 1: DIREKT MELLAN ENHETERNA (PeerJS)
  // ===================================================================
  function direktVag(kod, vard, spel, taEmot) {
    let peer = null, stangd = false, forsok = 0;
    const linor = new Map();                 // lina → mobilens id
    const id = spel + "-" + kod;
    function lina(c) {
      c.on("open", () => linor.set(c, null));
      c.on("data", (text) => { const m = las(text); if (m) { if (vard && linor.has(c)) linor.set(c, m.f); taEmot(m); } });
      c.on("close", () => { linor.delete(c); if (!vard) igen(4000); });
      c.on("error", () => { linor.delete(c); });
    }
    function igen(om) { if (stangd) return; clearTimeout(forsok); forsok = setTimeout(starta, om); }
    function starta() {
      if (stangd || linor.size) return;
      if (peer) peer.destroy();
      peer = vard ? new Peer(id, { debug: 0, ...SERVRAR.peer }) : new Peer({ debug: 0, ...SERVRAR.peer });
      if (vard) peer.on("connection", lina);
      else peer.on("open", () => { lina(peer.connect(id, { reliable: true, serialization: "json" })); igen(12000); });
      peer.on("error", (e) => { if (e.type !== "webrtc") igen(4000); });
      const denna = peer;
      peer.on("disconnected", () => { setTimeout(() => { if (!stangd && peer === denna && !denna.destroyed) try { denna.reconnect(); } catch (fel) {} }, 1500); });
    }
    starta();
    return {
      framme: () => !!peer && peer.open,     // har kontakt med tjänsten som hittar de andra
      oppen: (till) => [...linor].some(([c, vem]) => c.open && (!vard || vem === till)),
      skicka(till, text) { for (const [c, vem] of linor) if (c.open && (!vard || vem === till)) { try { c.send(text); } catch (fel) {} } },
      stang() { stangd = true; clearTimeout(forsok); if (peer) peer.destroy(); },
    };
  }

  // ===================================================================
  //  VÄG 2: VIA EN MEDDELANDETJÄNST (MQTT över WebSocket)
  // ===================================================================
  function omvag(adress, lyssna, sandTill, taEmot) {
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
      ws.onopen = () => paket(0x10, [...str("MQTT"), 4, 2, 0, 60, ...str("msk-" + slumpId() + slumpId())]);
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
        const m = las(avkodare.decode(d.subarray(2 + d[0] * 256 + d[1])));
        if (m) taEmot(m);
      }
    }
    starta();
    return {
      framme: () => oppen,
      oppen: () => oppen && ws.readyState === 1,
      skicka(till, text) { if (this.oppen()) paket(0x30, [...str(sandTill(till)), ...kodare.encode(text)]); },
      stang() { stangd = true; clearInterval(puls); if (ws) ws.close(); },
    };
  }

  const amne = (spel, kod) => "playground-" + spel + "/" + kod + "/";
  function sandare(vagar, till, m, alla) {
    const text = JSON.stringify(m), oppna = vagar.filter((v) => v.oppen(till));
    for (const v of alla ? oppna : oppna.slice(0, 1)) v.skicka(till, text);
  }

  // ===================================================================
  //  DEN STORA SKÄRMEN
  //  svar.nyGast(gast) → false om det är fullt
  //  svar.namn(gast, namn), svar.handelse(gast, m)
  // ===================================================================
  function vard(kod, svar, spel = "alles-minispelskaos") {
    const gaster = new Map();
    const mittPar = nyttPar();
    const vagar = [];
    const skicka = (till, m, alla = false) => sandare(vagar, till, { till, ...m }, alla);

    function skickaVy(g, alla) { g.vySkickad = nu(); skicka(g.id, { t: "svar", h: nu(), ok: g.inNr, vn: g.vyNr, vy: g.vy, n: g.namnen }, alla); }

    async function lasNamn(g, m) {
      try {
        const namn = stadaNamn(await lasUpp(g.nyckel, m));
        if (namn && gaster.get(g.id) === g) svar.namn(g, namn);
      } catch (fel) {}
    }

    // Allas namn, låsta med den här mobilens nyckel
    let allaNamn = {};
    async function laddaNamnen(g) {
      if (!g.nyckel) return;
      const nyckel = g.nyckel, namn = allaNamn;
      try {
        const last = await lasIn(nyckel, namn);
        if (g.nyckel !== nyckel || allaNamn !== namn) return;
        g.namnen = last;
        g.vyNr++;
        skickaVy(g, true);
      } catch (fel) {}
    }

    async function hej(m) {
      if (typeof m.p !== "string") return;
      if (m.v !== VERSION) { skicka(m.f, { t: "nej", varfor: "version" }, true); return; }
      let g = gaster.get(m.f);
      if (!g) {
        g = { id: m.f, vy: null, vyNr: 0, vySkickad: 0 };
        gaster.set(m.f, g);
        if (!svar.nyGast(g)) { gaster.delete(m.f); skicka(m.f, { t: "nej", varfor: "fullt" }, true); return; }
      }
      if (g.sida !== m.p) {                  // sidan i mobilen är ny eller omladdad
        Object.assign(g, { sida: m.p, inNr: 0, fattVy: 0, spakTid: -Infinity, platsTid: -Infinity, spak: [0, 0], plats: null, nyckel: null, namnen: undefined });
        g.hord = nu();
      }
      const par = await mittPar;
      if (par && typeof m.k === "string" && !g.nyckel) { g.nyckel = delad(par, m.k); g.nyckel.catch(() => {}); laddaNamnen(g); }
      skicka(m.f, { t: "valkommen", p: m.p, k: par && par.oppen }, true);
    }

    function taEmot(m) {
      if (typeof m.f !== "string" || !/^[a-z0-9]{10}$/.test(m.f)) return;
      if (m.t === "hej") { hej(m); return; }
      if (m.t !== "puls") return;
      const g = gaster.get(m.f);
      if (!g || g.sida !== m.p) { skicka(m.f, { t: "vem", p: m.p }); return; }     // be mobilen säga hej igen
      g.hord = nu();
      if (Array.isArray(m.s) && m.c > g.spakTid) { g.spakTid = m.c; g.spak = [tal(m.s[0], 1), tal(m.s[1], 1)]; }
      if (Array.isArray(m.l) && m.l.length === 4 && !(m.c < g.platsTid)) { g.platsTid = m.c; g.plats = m.l.map((v) => Math.round(tal(v, 1e5))); }
      if (Number.isInteger(m.vn)) g.fattVy = Math.max(g.fattVy, m.vn);
      let nyaHandelser = false;
      if (Array.isArray(m.ut)) for (const h of m.ut) {
        if (!arObjekt(h) || h.nr !== g.inNr + 1) continue;
        g.inNr++;
        nyaHandelser = true;
        if (h.t === "namn") lasNamn(g, h); else svar.handelse(g, h);
      }
      const s = { t: "svar", e: m.c, h: nu(), ok: g.inNr, vn: g.vyNr };
      if (g.fattVy < g.vyNr && nu() - g.vySkickad > 250) { s.vy = g.vy; s.n = g.namnen; g.vySkickad = nu(); }
      skicka(g.id, s, nyaHandelser);
    }

    vagar.push(direktVag(kod, true, spel, taEmot),
      ...SERVRAR.mqtt.map((a) => omvag(a, amne(spel, kod) + "vard", (till) => amne(spel, kod) + "gast/" + till, taEmot)));

    // En vy som inte har kommit fram skickas igen, på alla vägar
    const takt = setInterval(() => {
      for (const g of gaster.values()) if (g.fattVy < g.vyNr && nu() - g.vySkickad > 300 && nu() - g.hord < 6000) skickaVy(g, true);
    }, 100);

    return {
      visa(g, vy) { g.vy = vy; g.vyNr++; skickaVy(g, false); },
      namn(alla) { allaNamn = alla; for (const g of gaster.values()) laddaNamnen(g); },
      sand(g, m) { skicka(g.id, { t: "sand", m }); },            // sådant som är gammalt om en stund skickas bara en gång
      plats: (g) => g.plats,
      stang() { clearInterval(takt); setTimeout(() => vagar.forEach((v) => v.stang()), 500); },
      vibrera(g, m) { skicka(g.id, { t: "vib", m }); },
      tyst: (g) => nu() - g.hord,
      spak: (g) => (nu() - g.hord < 1500 ? g.spak : [0, 0]),
      direkt: (g) => vagar[0].oppen(g.id),
      taBort(g) { gaster.delete(g.id); skicka(g.id, { t: "nej", varfor: "borta" }, true); },
      kontakt: () => ({ direkt: vagar[0].framme(), reserv: vagar.slice(1).filter((v) => v.framme()).length, antal: vagar.length - 1 }),
    };
  }

  // ===================================================================
  //  HANDKONTROLLEN I MOBILEN
  //  svar.vy(vy), svar.namn(namnen), svar.sand(m), svar.vibrera(m), svar.nej(varfor), svar.kontakt(true/false)
  // ===================================================================
  function gast(kod, id, svar, spel = "alles-minispelskaos") {
    let sida = slumpId();                    // nytt för varje gång man går med
    const borjan = nu();
    let vagar = [], stangd = false, inne = false, hord = 0, harKontakt = false;
    let ut = [], utNr = 0, vyNr = 0, spak = [0, 0], spakSkickad = "0,0", pulsad = 0, varv = 0;
    let nyckel = null, namnet = "", plats = null, senasteNamnen = "", senasteVy = "";
    const mittPar = nyttPar();

    // ---------- den stora skärmens klocka ----------
    let prov = [];                           // de senaste mätningarna: hur lång tid svaret tog, och skillnaden
    let skillnad = 0;
    function stall(e, h) {
      const tur = nu() - e;
      if (!(tur >= 0 && tur < 5000) || !Number.isFinite(h)) return;
      prov.push({ tur, skillnad: h + tur / 2 - nu() });
      if (prov.length > 20) prov.shift();
      skillnad = prov.reduce((a, b) => (b.tur < a.tur ? b : a)).skillnad;     // den snabbaste är säkrast
    }

    function skicka(m, alla) { sandare(vagar, "", { f: id, p: sida, ...m }, alla); }
    function puls(alla = false) {
      if (!inne) return;
      pulsad = nu();
      spakSkickad = spak.join();
      skicka({ t: "puls", c: nu(), vn: vyNr, s: spak, l: plats || undefined, ut: ut.slice(0, 12).map((h) => h.m) }, alla);
    }
    function handelse(m) {
      m.nr = ++utNr;
      ut.push({ m, tid: nu() });
      puls(true);
    }
    async function skickaNamn() {
      if (!nyckel || !namnet) return;
      try {
        const last = await lasIn(nyckel, namnet);
        if (!stangd) handelse({ t: "namn", ...last });
      } catch (fel) {}
    }
    async function hej() {
      const par = await mittPar;
      skicka({ t: "hej", v: VERSION, k: par && par.oppen }, true);
    }

    async function lasNamnen(m) {
      if (!nyckel || typeof m.d !== "string" || m.d === senasteNamnen) return;
      senasteNamnen = m.d;
      try { const n = await lasUpp(nyckel, m); if (!stangd && arObjekt(n) && svar.namn) svar.namn(n); } catch (fel) {}
    }

    async function taEmot(m) {
      if (stangd || m.till !== id) return;
      if (m.t === "nej") { svar.nej(m.varfor); return; }
      if (m.p && m.p !== sida) return;
      if (m.t === "vem") {                   // den stora skärmen känner inte igen oss längre
        if (!inne) return;
        inne = false;                        // börja om från början, som om sidan laddats om
        sida = slumpId();
        ut = []; utNr = 0; vyNr = 0; nyckel = null; senasteVy = "";
        hej();
        return;
      }
      if (m.t === "valkommen") {
        hord = nu();
        if (inne) return;
        inne = true;
        const par = await mittPar;
        if (par && typeof m.k === "string") { nyckel = delad(par, m.k); nyckel.catch(() => {}); }
        puls(true);
        skickaNamn();
        return;
      }
      if (!inne) return;
      hord = nu();
      if (m.t === "vib") svar.vibrera(m.m);
      if (m.t === "sand" && svar.sand && arObjekt(m.m)) svar.sand(m.m);
      if (m.t !== "svar") return;
      if (m.e) stall(m.e, m.h);
      if (Number.isInteger(m.ok)) ut = ut.filter((h) => h.m.nr > m.ok);
      if (!prov.length) return;              // vänta med vyn tills klockorna är ställda, den kommer igen
      if (m.vn > vyNr && arObjekt(m.n)) lasNamnen(m.n);
      if (m.vy && m.vn > vyNr) {
        vyNr = m.vn;
        const text = JSON.stringify(m.vy);          // samma vy kan komma igen med nya namn
        if (text !== senasteVy) { senasteVy = text; svar.vy(m.vy); }
        puls();
      }
    }

    vagar = [direktVag(kod, false, spel, taEmot),
      ...SERVRAR.mqtt.map((a) => omvag(a, amne(spel, kod) + "gast/" + id, () => amne(spel, kod) + "vard", taEmot))];

    const takt = setInterval(() => {
      varv++;
      if (!inne) { if (varv % 14 === 0) hej(); }
      else {
        const vantar = ut.length && nu() - ut[0].tid > 300, tyst = nu() - hord > 1200;
        if (spak.join() !== spakSkickad || nu() - pulsad > (plats ? 90 : spakSkickad !== "0,0" || vantar ? 200 : prov.length < 6 ? 120 : 400)) puls(vantar || tyst || varv % 40 < 8);
      }
      const k = inne && nu() - hord < 4000;
      if (k !== harKontakt) { harKontakt = k; svar.kontakt(k); }
    }, 50);

    return {
      handelse,
      styr(x, y) { spak = [Math.round(x * 100) / 100, Math.round(y * 100) / 100]; },
      plats(p) { plats = p; },             // [x, y, riktning, vad figuren gör], eller null
      byttNamn(n) { namnet = stadaNamn(n); if (inne) skickaNamn(); },
      vardTid: (t = nu()) => t + skillnad,
      inne: () => inne,
      lange: () => nu() - borjan,
      laget: () => ({ direkt: vagar[0].oppen(), hittar: vagar[0].framme(), reserv: vagar.slice(1).filter((v) => v.framme()).length, antal: vagar.length - 1, tur: prov.length ? Math.round(Math.min(...prov.map((p) => p.tur))) : null }),
      stang() { stangd = true; clearInterval(takt); vagar.forEach((v) => v.stang()); },
    };
  }

  return { vard, gast, nu, slumpId, stadaNamn };
})();
