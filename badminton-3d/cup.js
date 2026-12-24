// =====================================================================
//  CUPEN
//  Mot datorn: du och sju motståndare som är olika bra och spelar på olika sätt.
//  Med kompisar: två till åtta spelare på varsin skärm. Datorn fyller de tomma
//  platserna, så att det blir fyra eller åtta. Matcher i samma omgång kan spelas samtidigt.
//
//  Den som startar cupen är värd. Värdens skärm håller reda på lottningen och
//  resultaten, och skickar hela läget till alla en gång i sekunden. Därför gör
//  det inget om ett meddelande försvinner. Varje skärm berättar på samma sätt
//  vem den är och hur det går i dess match.
//  Själva matchen spelas i ett eget rum, precis som en vanlig match (se kompis.js).
//  Allt som skickas i cupen är låst med en nyckel som bara deltagarna har.
// =====================================================================
const cup = (function () {
  const { $, nu, VERSION } = natverk;
  const MAX = 8;                   // så många kompisar får plats
  const TYST = 15000;              // efter så lång tid utan livstecken står det att någon är borta
  const WALKOVER = 90000;          // så länge väntar en match på någon som är borta (millisekunder)
  const FARSK = 2 * 3600 * 1000;   // så länge går det att fortsätta en cup man har stängt

  // Datorns spelare. Stilen ändrar hur de spelar, se sattNiva.
  const DATORER = [
    ["Holm", "DK", "smash"], ["Wijaya", "ID", "smash"], ["Tanaka", "JP", "vagg"], ["Chen", "CN", "vagg"], ["Novak", "CZ", "sikt"],
    ["Dubois", "FR", "sikt"], ["Rao", "IN", "smash"], ["Garcia", "ES", "vagg"], ["Lim", "MY", "sikt"], ["Virtanen", "FI", "vagg"],
    ["Weber", "DE", "smash"], ["Kim", "KR", "sikt"],
  ];
  const STILAR = { smash: "smashar ofta", vagg: "missar nästan aldrig", sikt: "siktar dit du inte står" };

  let c = null;                    // cupen man är med i just nu

  // ===================================================================
  //  HUR BRA DATORN ÄR
  // ===================================================================
  const NIVADELAR = ["datornFart", "datornMissChans", "datornMissSpring", "datornUteChans", "datornSiktar", "datornSmashChans", "datornSmashLangt", "datornMissarSmash", "datornMissarHoppSmash", "datornSmashFart"];
  const VANLIG = Object.fromEntries(NIVADELAR.map((d) => [d, INST[d]]));
  function sattNiva(motstandare) {              // utan motståndare blir datorn som vanligt
    if (!motstandare) { Object.assign(INST, VANLIG); return; }
    const mellan = (lag, hog) => lag + (hog - lag) * motstandare.d;     // d går från 0 (lätt) till 1 (svår)
    Object.assign(INST, {
      datornFart: mellan(1.9, 3.2), datornMissChans: mellan(0.08, 0.005), datornMissSpring: mellan(0.06, 0.015), datornUteChans: mellan(0.13, 0.02),
      datornSiktar: mellan(0.1, 0.65), datornSmashChans: mellan(0.25, 0.8), datornSmashLangt: mellan(0.04, 0.22),
      datornMissarSmash: mellan(0.5, 0.2), datornMissarHoppSmash: mellan(0.78, 0.42), datornSmashFart: mellan(13, 16.5),
    });
    if (motstandare.t === "smash") { INST.datornSmashChans = Math.min(0.95, INST.datornSmashChans * 1.35); INST.datornSmashLangt *= 1.8; INST.datornUteChans *= 1.4; }
    if (motstandare.t === "vagg") { INST.datornMissChans *= 0.5; INST.datornUteChans *= 0.5; INST.datornSmashChans *= 0.4; }
    if (motstandare.t === "sikt") INST.datornSiktar = Math.min(0.85, INST.datornSiktar + 0.25);
  }

  // ===================================================================
  //  LOTTNINGEN OCH TRÄDET
  //  Matcherna ligger i en lista: först alla i första omgången, sedan nästa.
  //  Vinnaren i match i går vidare till match (antal spelare / 2) + i / 2.
  // ===================================================================
  const blanda = (lista) => { const l = [...lista]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const datorspelare = (antal, styrkor) => blanda(DATORER).slice(0, antal).map(([n, l, t], i) => ({ n, l, t, d: styrkor[i] }));

  function lotta(manniskor, motDatorn) {
    const antal = motDatorn || manniskor.length > 4 ? 8 : 4, par = antal / 2;
    const sp = [...manniskor], platser = Array.from({ length: par }, () => []);
    if (motDatorn) {                            // den första motståndaren är en av de lättare
      sp.push(...datorspelare(7, [0, 0.1, 0.2, 0.32, 0.45, 0.58, 0.7]));
      const forst = 1 + Math.floor(Math.random() * 3), resten = blanda([1, 2, 3, 4, 5, 6, 7].filter((i) => i !== forst));
      platser[0] = [0, forst];
      for (let p = 1; p < par; p++) platser[p] = resten.splice(0, 2);
    } else {                                    // en människa i varje par först, sedan fylls det på
      sp.push(...datorspelare(antal - sp.length, Array.from({ length: antal }, () => 0.35 + Math.random() * 0.25)));
      const ordning = [...blanda(manniskor.map((_, i) => i)), ...sp.map((_, i) => i).slice(manniskor.length)];
      ordning.forEach((s, i) => platser[i % par].push(s));
    }
    const m = [];
    for (let o = 0, n = par; n >= 1; o++, n /= 2) {
      for (let i = 0; i < n; i++) m.push({ o, a: null, b: null, v: null, s: [], k: natverk.slumpId() + natverk.slumpId() });
    }
    blanda(platser).forEach((p, i) => { [m[i].a, m[i].b] = blanda(p); });
    return { sp, m };
  }
  const omgangsnamn = (antal) => ({ 1: "Final", 2: "Semifinal", 4: "Kvartsfinal" })[antal];
  const omgangAv = (m) => omgangsnamn(c.stat.m.filter((x) => x.o === m.o).length);

  // Två datorspelare: den bättre vinner oftast
  function latsas(a, b) {
    const chans = 1 / (1 + Math.exp(-(a.d - b.d) * 5)), s = [];
    let va = 0, vb = 0;
    while (va < 2 && vb < 2) {
      const vann = Math.random() < chans, tatt = Math.random() < 0.2;
      const hog = tatt ? 6 + Math.floor(Math.random() * 3) : 5, lag = tatt ? hog - 2 : Math.floor(Math.random() * 4);
      s.push(vann ? [hog, lag] : [lag, hog]);
      if (vann) va++; else vb++;
    }
    return { s, avann: va > vb };
  }

  // ===================================================================
  //  VÄRDEN: håller reda på allt
  // ===================================================================
  function avgor(i, vinnare, s, walkover) {
    const m = c.stat.m[i];
    if (!m || m.v !== null) return;
    m.v = vinnare; m.s = s; m.w = !!walkover; delete m.q;
    if (i === c.stat.m.length - 1) c.stat.fas = "slut";
    else {
      const nasta = c.stat.m[(c.stat.m.length + 1) / 2 + (i >> 1)];
      if (i % 2 === 0) nasta.a = vinnare; else nasta.b = vinnare;
    }
    andrad();
  }
  function andrad() { spara(); skickaLaget(); rita(); }

  function steg() {
    const { stat } = c;
    for (const s of stat.sp) {                  // vem har vi inte hört av på ett tag?
      if (s.d !== undefined || s.b === 2) continue;
      const borta = s.id !== c.jag && nu() - (c.hort[s.id] || c.borjan) > TYST ? 1 : 0;
      if ((s.b || 0) !== borta) { s.b = borta; rita(); }
    }
    if (stat.fas !== "spel") return;
    const min = minMatch();
    stat.m.forEach((m, i) => {
      if (m.v !== null || m.a === null || m.b === null) return;
      const a = stat.sp[m.a], b = stat.sp[m.b];
      if (a.d !== undefined && b.d !== undefined) {
        // mot datorn får man veta hur det gick för de andra när ens egen match är klar
        if (c.typ === "dator" && min && min.m.o <= m.o) return;
        const r = latsas(a, b);
        avgor(i, r.avann ? m.a : m.b, r.s);
        return;
      }
      c.redo[i] = c.redo[i] || nu();
      const saknas = (s) => s.b === 2 || (s.b === 1 && nu() - Math.max(c.redo[i], c.hort[s.id] || c.borjan) > WALKOVER);
      if (saknas(a)) avgor(i, m.b, m.s, true);
      else if (saknas(b)) avgor(i, m.a, m.s, true);
    });
  }

  // En skärm berättar vem den är och hur det går
  function horFran(r) {
    const { stat } = c;
    if (typeof r.id !== "string" || r.id.length > 40) return;
    let nr = stat.sp.findIndex((s) => s.id === r.id);
    const namn = natverk.stadaNamn(r.n || "") || "Player", land = natverk.riktigtLand(r.l);
    if (nr < 0) {
      if (stat.fas !== "lobby" || r.hejda || stat.sp.length >= MAX) return;
      nr = stat.sp.push({ id: r.id, n: namn, l: land }) - 1;
      c.hort[r.id] = nu();
      andrad();
    }
    const s = stat.sp[nr];
    c.hort[r.id] = nu();
    if (r.hejda) {
      if (stat.fas === "lobby") stat.sp.splice(nr, 1); else s.b = 2;
      andrad();
      return;
    }
    if (s.b === 2) return;
    if (stat.fas === "lobby") { if (s.n !== namn || s.l !== land) { s.n = namn; s.l = land; andrad(); } return; }
    const m = stat.m[r.m];
    if (!m || m.v !== null || r.cup !== stat.id || (m.a !== nr && m.b !== nr)) return;
    if (riktigaSiffror(r.s)) m.s = r.s;
    if (r.r === m.a || r.r === m.b) avgor(r.m, r.r, m.s, r.w);
    else m.q = r.redo ? nr : undefined;         // väntar på att den andra ska trycka på Spela
  }
  const riktigaSiffror = (s) => Array.isArray(s) && s.length <= 3 && s.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isInteger(v) && v >= 0 && v < 100));

  // ===================================================================
  //  NÄTET: cupens egen kanal, med samma kod som man går med med
  // ===================================================================
  const AES = "AES-GCM";
  async function las(m) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const d = await crypto.subtle.encrypt({ name: AES, iv }, c.nyckel, new TextEncoder().encode(JSON.stringify(m)));
    return { t: "c", i: natverk.tillText(iv), d: natverk.tillText(d) };
  }
  async function lasUpp(m, nyckel) {
    return new Uint8Array(await crypto.subtle.decrypt({ name: AES, iv: natverk.franText(m.i) }, nyckel, natverk.franText(m.d)));
  }
  const delad = async (par, k) => crypto.subtle.deriveKey({ name: "ECDH", public: await crypto.subtle.importKey("raw", natverk.franText(k), natverk.EC, false, []) },
    par.privateKey, { name: AES, length: 256 }, false, ["encrypt", "decrypt"]);
  const cupnyckel = (raw) => crypto.subtle.importKey("raw", raw, AES, true, ["encrypt", "decrypt"]);

  function skicka(m) {
    const text = JSON.stringify({ f: c.jag, ...m });
    for (const v of c.vagar) if (v.oppen()) v.skicka(text);
  }
  async function skickaLast(m) {
    const denna = c;
    if (!c.nyckel) return;
    try { const l = await las(m); if (c === denna) skicka(l); } catch (fel) {}
  }
  function skickaLaget() { if (c.vard && c.typ === "kompis") skickaLast({ nr: c.nr = Math.max(Date.now(), c.nr + 1), stat: c.stat }); }

  async function taEmot(denna, text) {
    if (c !== denna || typeof text !== "string" || text.length > 9000) return;
    let m;
    try { m = JSON.parse(text); } catch (fel) { return; }
    if (!m || typeof m !== "object" || m.f === c.jag || typeof m.f !== "string") return;
    try {
      if (c.vard) {
        if (m.t === "hej") skicka(m.v === VERSION ? { t: "cup", till: m.f } : { t: "version", till: m.f });
        if (m.t === "cuphej" && c.nyckel) {
          const kand = c.stat.sp.some((s) => s.id === m.f && s.b !== 2);
          if (!kand && c.stat.fas !== "lobby") { skicka({ t: "cupnej", till: m.f, startad: true }); return; }
          if (!kand && c.stat.sp.length >= MAX) { skicka({ t: "cupnej", till: m.f }); return; }
          const iv = crypto.getRandomValues(new Uint8Array(12));
          const d = await crypto.subtle.encrypt({ name: AES, iv }, await delad(c.par, m.k), natverk.franText(c.raw));
          if (c === denna) skicka({ t: "cupnyckel", till: m.f, k: c.pub, i: natverk.tillText(iv), d: natverk.tillText(d) });
        }
        if (m.t === "c" && c.nyckel) {
          const r = JSON.parse(new TextDecoder().decode(await lasUpp(m, c.nyckel)));
          if (c === denna && r.id === m.f) horFran(r);
        }
        return;
      }
      if (m.t === "cupnej" && m.till === c.jag && !c.nyckel) c.text = m.startad ? "Cupen har redan startat." : "Cupen är full.";
      if (m.t === "cupnyckel" && m.till === c.jag && !c.nyckel) {
        const raw = await lasUpp(m, await delad(c.par, m.k)), nyckel = await cupnyckel(raw);
        if (c !== denna || c.nyckel) return;
        c.raw = natverk.tillText(raw); c.nyckel = nyckel; c.text = "";
        skickaLast(rapport());
      }
      if (m.t === "c" && c.nyckel) {
        const r = JSON.parse(new TextDecoder().decode(await lasUpp(m, c.nyckel)));
        if (c !== denna || !r.stat || !(r.nr > c.nr)) return;
        c.nr = r.nr;
        c.vardHort = nu();
        nyttLage(r.stat);
      }
    } catch (fel) {}
    rita();
  }

  function nyttLage(stat) {
    if (!Array.isArray(stat.sp) || stat.sp.length > MAX || !["lobby", "spel", "slut", "avbruten"].includes(stat.fas)) return;
    for (const s of stat.sp) { s.n = natverk.stadaNamn(s.n); s.l = natverk.riktigtLand(s.l); }
    c.stat = stat;
    if (c.resultat && (stat.id !== c.resultat.cup || stat.m[c.resultat.m].v !== null)) c.resultat = null;
    if (stat.fas === "avbruten") { const vem = stat.sp[0] ? stat.sp[0].n : "Värden"; avsluta(); $("mSlutText").textContent = vem + " har avslutat cupen."; natverk.oppnaMeny("slut"); return; }
    spara();
  }

  // Det som varje skärm skickar till värden en gång i sekunden
  function rapport() {
    const r = { id: c.jag, n: du.namn, l: du.land };
    if (c.resultat) return Object.assign(r, c.resultat);
    if (c.match) Object.assign(r, { cup: c.stat.id, m: c.match.i }, c.match.igang ? { s: siffror() } : { redo: true });
    return r;
  }

  function takt() {
    if (!c) return;
    if (c.vard) {
      horFran(rapport());
      if (c.resultat && c.stat.m[c.resultat.m].v !== null) c.resultat = null;
      steg();
      skickaLaget();
    }
    else if (c.nyckel) skickaLast(rapport());
    else if (c.pub) skicka({ t: "cuphej", v: VERSION, k: c.pub });
    rita();
  }

  // ===================================================================
  //  DIN MATCH
  // ===================================================================
  const jagNr = () => c.stat.sp.findIndex((s) => s.id === c.jag);
  function minMatch() {                         // nästa match du ska spela, även om motståndaren inte är klar
    const jag = jagNr(), i = c.stat.m ? c.stat.m.findIndex((m) => m.v === null && (m.a === jag || m.b === jag)) : -1;
    return i < 0 || jag < 0 ? null : { i, m: c.stat.m[i], mot: c.stat.sp[c.stat.m[i].a === jag ? c.stat.m[i].b : c.stat.m[i].a] };
  }
  const matchenSlut = () => !!c && !!c.match && c.match.igang && Math.max(vunnaSet.du, vunnaSet.datorn) >= INST.vinstSet;
  // Ställningen i alla set, med spelaren som står överst i trädet först
  function siffror() {
    const s = setSiffror.map((t) => t.split("–").map(Number));
    if (!setSlut && !matchenSlut()) s.push([poang.du, poang.datorn]);
    return c.match.jagA ? s : s.map(([a, b]) => [b, a]);
  }

  function spelaMatch() {
    const min = minMatch();
    if (!min || !min.mot || c.match) return;
    const { i, m, mot } = min, jagA = m.a === jagNr();
    c.match = { i, jagA, igang: false, klar: 0 };
    c.info = "";
    if (mot.d !== undefined) {
      natverk.bytMotstandare(mot.n, false, mot.l);
      sattNiva(mot);
      c.match.igang = true;
      nyMatch();
      natverk.stangMeny();
    } else {
      natverk.oppnaRum(m.k, jagA, {
        namn: mot.n, land: mot.l,
        borjar() { c.match.igang = true; },
        status(t) { c.info = t; },
        slut: matchenSlut,
        lamnade() {
          c.info = mot.n + " lämnade matchen. Du vinner!";
          c.resultat = { cup: c.stat.id, m: i, s: siffror(), r: jagNr(), w: true };
          tillTradet();
        },
      });
    }
    takt();
  }

  // Håller koll på när matchen är slut
  function vakta() {
    if (!c || !c.match) return;
    const { i, igang } = c.match, m = c.stat.m && c.stat.m[i];
    if (!m) { tillTradet(); return; }
    if (igang && matchenSlut() && !c.match.klar) {
      c.match.klar = nu();
      const vann = vunnaSet.du > vunnaSet.datorn;
      c.resultat = { cup: c.stat.id, m: i, s: siffror(), r: vann === c.match.jagA ? m.a : m.b };
      takt();
      return;
    }
    if (!c.match.klar && m.v !== null) {        // avgjord på något annat sätt, till exempel walkover
      if (m.w) c.info = m.v === jagNr() ? "Motståndaren är borta. Du vinner!" : "Du var borta för länge, så motståndaren vann.";
      tillTradet();
    } else if (c.match.klar && kompis && !repris.aktiv && nu() - c.match.klar > 14000) tillTradet();
  }

  function tillTradet() {
    c.match = null;
    natverk.stangMatchen();
    sattNiva(null);
    natverk.oppnaMeny("cup");
    takt();
  }
  function geUpp() {                            // lämnar matchen, så att motståndaren vinner
    const { i, jagA } = c.match, m = c.stat.m[i];
    c.resultat = { cup: c.stat.id, m: i, s: c.match.igang ? siffror() : [], r: jagA ? m.b : m.a, w: true };
    natverk.sagHejda();
    tillTradet();
  }

  // ===================================================================
  //  STARTA, GÅ MED, FORTSÄTT OCH LÄMNA
  // ===================================================================
  const PLATS = "badminton3d-cup";
  function spara() {
    if (!c.stat || c.stat.fas === "slut" || (c.typ === "kompis" && !c.raw)) return;
    const { typ, vard, kod, jag, raw, stat, resultat } = c;
    try { localStorage.setItem(PLATS, JSON.stringify({ typ, vard, kod, jag, raw, stat, resultat, tid: Date.now() })); } catch (fel) {}
  }
  function glom() { try { localStorage.removeItem(PLATS); } catch (fel) {} }
  function sparad() {
    try { const s = JSON.parse(localStorage.getItem(PLATS)); return s && s.stat && Date.now() - s.tid < FARSK ? s : null; } catch (fel) { return null; }
  }

  function ny(delar) {
    if (c) avsluta();
    c = { typ: "dator", vard: true, kod: "", jag: natverk.slumpId() + natverk.slumpId(), raw: "", nyckel: null, stat: { fas: "lobby", sp: [] },
      vagar: [], hort: {}, redo: {}, borjan: nu(), nr: 0, vardHort: nu(), match: null, resultat: null, text: "", info: "", sedd: "", visat: "", ...delar };
    c.klockor = [setInterval(takt, 1000), setInterval(vakta, 250)];
  }
  async function kopplaUpp() {
    const denna = c;
    if (!window.crypto || !crypto.subtle) { c.text = "Den här webbläsaren klarar tyvärr inte cup med kompisar."; rita(); return; }
    c.vagar = natverk.vagarna(c.kod, c.vard, (t) => taEmot(denna, t));
    const par = await crypto.subtle.generateKey(natverk.EC, false, ["deriveKey"]);
    const pub = natverk.tillText(await crypto.subtle.exportKey("raw", par.publicKey));
    if (denna.vard && !denna.raw) denna.raw = natverk.tillText(crypto.getRandomValues(new Uint8Array(32)));
    if (denna.raw) denna.nyckel = await cupnyckel(natverk.franText(denna.raw));
    denna.par = par; denna.pub = pub;
    if (c === denna) takt();
  }
  function startaMedKompisar() {
    ny({ typ: "kompis", kod: String(10000 + Math.floor(Math.random() * 90000)) });
    horFran(rapport());
    visaKoden();
    natverk.visaSida("lobby");
    kopplaUpp();
  }
  function gaMed(kod) {                         // koden hörde till en cup
    ny({ typ: "kompis", vard: false, kod, text: "Går med i cupen …" });
    if (location.search) try { history.replaceState(null, "", location.pathname); } catch (fel) {}
    natverk.oppnaMeny("lobby");
    kopplaUpp();
    rita();
  }
  function visaKoden() {
    $("cKod").textContent = c.kod;
    const kod = c.kod;
    natverk.hamta("lib/qrcode.js").then(() => natverk.ritaQR(kod, $("cQr"))).catch(() => { $("cQr").style.display = "none"; });
  }
  function borja() {                            // lottar och sätter i gång
    const manniskor = c.stat.sp.filter((s) => s.d === undefined && s.b !== 2 && (c.typ === "dator" || s.b !== 1)).map(({ id, n, l }) => ({ id, n, l }));
    c.stat = { fas: "spel", id: natverk.slumpId(), ...lotta(manniskor, c.typ === "dator") };
    c.redo = {};
    c.resultat = null;
    c.info = "";
    andrad();
    natverk.visaSida("cup");
  }
  function motDatorn() {
    ny({});
    horFran(rapport());
    borja();
  }
  function fortsatt() {
    const s = sparad();
    if (!s) return;
    ny({ typ: s.typ, vard: s.vard, kod: s.kod, jag: s.jag, raw: s.raw, stat: s.stat, resultat: s.resultat, sedd: s.stat.id });
    natverk.visaSida(s.stat.fas === "lobby" ? "lobby" : "cup");
    if (c.typ === "kompis") { if (c.vard) visaKoden(); kopplaUpp(); }
    rita();
  }
  function avsluta() {
    if (!c) return;
    const gammal = c;
    for (const k of c.klockor) clearInterval(k);
    if (c.match) { natverk.stangMatchen(); sattNiva(null); }
    c = null;
    glom();
    setTimeout(() => gammal.vagar.forEach((v) => v.stang()), 600);
  }
  async function lamna() {
    const denna = c;
    if (c.typ === "kompis") {
      if (c.vard) { c.stat.fas = "avbruten"; await skickaLast({ nr: Math.max(Date.now(), c.nr + 1), stat: c.stat }); }
      else await skickaLast({ id: c.jag, hejda: true });
    }
    if (c === denna) avsluta();
    natverk.visaSida("start");
  }

  // ===================================================================
  //  DET SOM SYNS
  // ===================================================================
  const el = (typ, klass, text) => { const e = document.createElement(typ); if (klass) e.className = klass; if (text !== undefined) e.textContent = text; return e; };

  function rita() {
    if (!c || !menyOppen) return;
    if (c.stat.fas === "lobby") ritaLobbyn(); else ritaCupen();
  }
  function ritaLobbyn() {
    if (natverk.sida() === "cup") natverk.visaSida("lobby");
    const { sp } = c.stat, tyst = !c.vard && c.nyckel && nu() - c.vardHort > TYST;
    $("cInbjudan").style.display = c.vard ? "" : "none";
    $("cLista").replaceChildren(...sp.map((s) => el("li", s.b ? "borta" : "", s.n + " · " + natverk.LANDER[s.l][0] + (s.id === c.jag ? " (du)" : s.b ? " (borta)" : ""))));
    const redo = sp.filter((s) => !s.b).length;
    $("cStarta").style.display = c.vard ? "" : "none";
    $("cStarta").disabled = redo < 2;
    const tomma = (redo > 4 ? 8 : 4) - redo;
    const natet = c.vagar.some((v) => v.oppen() || (v.framme && v.framme()));
    $("cStatus").textContent = c.text ? c.text :
      c.vard ? (!natet ? "Kopplar upp …" : redo < 2 ? "Väntar på att fler går med …" : tomma ? "Datorn fyller " + (tomma === 1 ? "den tomma platsen." : "de " + tomma + " tomma platserna.") : "Ni är " + redo + ". Då kan ni börja!") :
      !sp.length ? "Går med i cupen …" : tyst ? "Har tappat kontakten med " + sp[0].n + ". Väntar …" : "Du är med! Väntar på att " + sp[0].n + " startar cupen.";
  }

  function ritaCupen() {
    if (natverk.sida() === "lobby") natverk.visaSida("cup");
    const { stat } = c, jag = jagNr(), sista = stat.m[stat.m.length - 1];
    const lottning = c.sedd !== stat.id;
    if (lottning) { c.sedd = stat.id; c.visat = ""; c.lottas = nu() + (LUGNT ? 0 : stat.sp.length * 450 + 700); }
    const visarLottning = nu() < (c.lottas || 0);

    // trädet: en kolumn per omgång. Ritas bara om när något har ändrats, så att lottningen inte börjar om.
    const bild = JSON.stringify([stat.m, stat.sp]);
    if (bild !== c.visat) {
      c.visat = bild;
      const kolumner = [];
      stat.m.forEach((m, i) => {
        if (!kolumner[m.o]) {
          kolumner[m.o] = el("div", "omgang");
          kolumner[m.o].append(el("h3", "", omgangAv(m)));
        }
        const ruta = el("div", "cupmatch" + (m.v !== null ? " klar" : m.s.length ? " pagar" : ""));
        [m.a, m.b].forEach((nr, k) => {
          const s = nr === null ? null : stat.sp[nr];
          const rad = el("div", "cuprad" + (m.v !== null && m.v === nr ? " vann" : "") + (nr !== null && nr === jag ? " du" : "") + (s && s.b ? " borta" : ""));
          const namn = el("span", "namn", s ? s.n : "–");
          if (s) namn.title = s.n + ", " + natverk.LANDER[s.l][0];
          rad.append(namn, el("span", "siffror", m.w ? (m.v === nr ? "w.o." : "") : m.s.map((p) => p[k]).join(" ")));
          if (lottning && m.o === 0) { rad.classList.add("lottas"); rad.style.animationDelay = LUGNT ? "0s" : (i * 2 + k) * 0.45 + 0.3 + "s"; }
          ruta.append(rad);
        });
        kolumner[m.o].append(ruta);
      });
      $("cTrad").replaceChildren(...kolumner);
      $("cTrad").dataset.antal = kolumner.length;
    }

    const min = minMatch(), vinnare = stat.fas === "slut" ? stat.sp[sista.v] : null;
    const tyst = !c.vard && nu() - c.vardHort > TYST;
    let text = c.info, spela = "";
    if (vinnare) text = "🏆 " + (sista.v === jag ? "Du vann cupen!" : vinnare.n + " vann cupen!");
    else if (visarLottning) text = "Vem möter vem?";
    else if (c.match) text = min && min.mot && min.m.q !== undefined && min.m.q !== jag ? "Kopplar ihop er …" : "Väntar på att " + (min && min.mot ? min.mot.n : "motståndaren") + " trycker på Spela …";
    else if (c.resultat) text = "Skickar resultatet …";
    else if (!min) text = (text ? text + " " : "") + "Du är utslagen, men du kan följa resten här.";
    else if (!min.mot) text = (text ? text + " " : "Du är vidare! ") + "Väntar på din nästa motståndare …";
    else {
      const m = min.mot;
      text = (text ? text + " " : "") + "Du möter " + m.n + " från " + natverk.LANDER[m.l][0] + (m.d !== undefined ? ", som " + STILAR[m.t] : "") + "." +
        (min.m.q !== undefined && min.m.q !== jag ? " " + m.n + " väntar på dig!" : m.b ? " " + m.n + " är borta just nu." : "");
      spela = "Spela " + omgangAv(min.m).toLowerCase() + "en";
    }
    if (tyst && !vinnare) text += " (Har tappat kontakten med " + stat.sp.find((s) => s.id).n + ", som startade cupen.)";
    $("cRubrik").textContent = visarLottning ? "Lottningen" : vinnare ? "Cupen är slut" : "Cupen";
    $("cText").textContent = text;
    $("cText").classList.toggle("vinst", !!vinnare);
    $("cSpela").textContent = spela;
    $("cSpela").style.display = spela ? "" : "none";
    $("cNy").style.display = vinnare && c.vard ? "" : "none";
    $("cNy").textContent = c.typ === "dator" ? "Spela en ny cup" : "Kör en ny cup med samma spelare";
    if (!c.sakert) $("cLamna").textContent = vinnare ? "Till menyn" : "Lämna cupen";
    if (vinnare && c.jublat !== stat.id) { c.jublat = stat.id; ljud(sista.v === jag ? "storJubel" : "suck"); glom(); }
  }

  $("mCup").onclick = () => natverk.visaSida("cupval");
  $("cMotDatorn").onclick = motDatorn;
  $("cMedKompisar").onclick = startaMedKompisar;
  $("mCupFortsatt").onclick = fortsatt;
  $("cStarta").onclick = borja;
  $("cSpela").onclick = spelaMatch;
  $("cNy").onclick = () => {
    if (c.typ === "dator") { motDatorn(); return; }
    c.stat = { fas: "lobby", sp: c.stat.sp.filter((s) => s.d === undefined && s.b !== 2).map(({ id, n, l, b }) => ({ id, n, l, b })) };
    andrad();
  };
  $("cLobbyLamna").onclick = lamna;
  $("cLamna").onclick = () => {                 // fråga en gång till, så att ingen lämnar av misstag
    if (c.stat.fas === "slut" || c.sakert) { lamna(); return; }
    const denna = c;
    c.sakert = true;
    $("cLamna").textContent = c.vard && c.typ === "kompis" ? "Säkert? Då slutar cupen för alla. Tryck igen." : "Säkert? Tryck igen för att lämna.";
    setTimeout(() => { denna.sakert = false; rita(); }, 4000);
  };

  return {
    gaMed, geUpp,
    iMatch: () => !!c && !!c.match,
    // Sidan som ☰ öppnar när man är med i en cup
    sida: () => (!c ? "" : c.match && c.match.igang ? "match" : c.stat.fas === "lobby" ? "lobby" : "cup"),
    vidare() { vakta(); if (c.match && !repris.aktiv) tillTradet(); },
    kanFortsatta: () => !c && !!sparad(),
    rita,
    info: () => c && { ...c, vagar: c.vagar.filter((v) => v.oppen()).length },      // för felsökning
    sattNiva, latsas,
  };
})();
natverk.visaSida(natverk.sida());               // visar "Fortsätt cupen" om det finns en
