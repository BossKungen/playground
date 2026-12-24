// =====================================================================
//  REPRISERNA
//  Spelet minns de senaste sekunderna och spelar upp dem i slow motion:
//  - Hoppsmash som vann poängen: från sidan vid nätet
//  - Räddning på slutet av duellen, eller tidigare om räddaren vann poängen: lågt vid golvet
//  - Lång bollduell: en kamera som åker med bollen, de sista slagen
//  - Matchboll: först från sidan, sedan bakom vinnaren
//  Vanliga poäng får ingen repris, och aldrig två poäng i rad.
//  Med den tecknade grafiken visas samma repris från den vanliga vinkeln.
// =====================================================================
const repris = (function () {
  const MINNE = 14;                // så många sekunder kommer spelet ihåg
  const SISTA_SLAGEN = 4;          // en räddning bland så många sista slag får repris även om räddaren förlorade
  const LANG_DUELL = 15;           // så många slag räknas som en lång duell
  const DELAR_P = ["x", "y", "z", "vx", "vz", "steg", "slagTimer", "kastTimer", "liggTimer", "kastX", "kastZ", "hallTid"];
  const DELAR_B = ["x", "y", "z", "vx", "vy", "vz"];

  let film = [], traffar = [], forraSlag = 0;
  let nedrakning = 0, plan = null, forraFick = false;
  let scener = [], scen = null, riktigt = null, klocka = 0, sedanStart = 0, nastaTraff = 0;
  let nr = 0, jagKlar = 0, kompisKlar = 0, vantatTid = 0;
  let pa = true;
  try { pa = localStorage.getItem("badminton3d-repris") !== "av"; } catch (fel) {}

  // ---------- spela in ----------
  const kopia = (o, delar) => { const k = {}; for (const d of delar) k[d] = o[d]; return k; };
  function spelare(p) {
    const k = kopia(p, DELAR_P);
    k.harTraffat = p.harTraffat; k.traff = p.traff; k.slagTyp = p.slagTyp; k.laddar = p.laddar;
    return k;
  }
  function bildNu() {
    const b = kopia(boll, DELAR_B);
    b.iLuften = boll.iLuften; b.natFel = boll.natFel; b.landar = boll.landar; b.slagPunkt = boll.slagPunkt;
    return { tid, lage, senastSlog, hurra, du: spelare(du), datorn: spelare(datorn), boll: b };
  }
  function visaBild(a, b, t) {     // t = 0 är bild a och t = 1 är bild b
    const mellan = (till, x, y, delar) => { for (const d of delar) till[d] = x[d] + (y[d] - x[d]) * t; };
    for (const [p, namn] of [[du, "du"], [datorn, "datorn"]]) {
      Object.assign(p, a[namn]);
      mellan(p, a[namn], b[namn], ["x", "y", "z", "vx", "vz", "steg"]);
    }
    Object.assign(boll, a.boll);
    mellan(boll, a.boll, b.boll, DELAR_B);
    ({ lage, senastSlog, hurra } = a);
    tid = a.tid + (b.tid - a.tid) * t;
  }

  // Körs efter varje bildruta i spelet
  function efter(dt) {
    if (lage === "serve") { film.length = traffar.length = 0; forraSlag = 0; return; }
    film.push(bildNu());
    while (film.length && tid - film[0].tid > MINNE) film.shift();
    if (lage === "spel" && duellSlag !== forraSlag) {
      forraSlag = duellSlag;
      traffar.push({ tid, vem: senastSlog, typ: senastSlog.slagTyp, hopp: !!senastSlog.hoppslag, ljud: senasteSlagLjud, x: boll.x, y: boll.y, z: boll.z });
    }
    if (plan && (nedrakning -= dt) <= 0) starta();
  }

  // ---------- välj repris ----------
  function bollenLandade(vinnare) {
    nr++;
    const sista = traffar[traffar.length - 1];
    const val = valj(vinnare, sista);
    // Matchbollen får alltid repris, annars aldrig två gånger i rad
    plan = val && (lage === "slut" || !forraFick) ? val : null;
    forraFick = !!plan;
    nedrakning = lage === "slut" ? 1.1 : 0.9;
  }
  function valj(vinnare, sista) {
    if (!sista) return null;
    const slut = tid + 0.7;
    if (lage === "slut") {
      const fran = sista.tid - 0.8;
      return [{ vinkel: "sidan", fran, till: slut, traff: sista }, { vinkel: "bakom", fran, till: slut, traff: sista, vem: vinnare }];
    }
    if (sista.vem === vinnare && sista.typ === "smash" && sista.hopp) return [{ vinkel: "sidan", fran: sista.tid - 0.8, till: slut, traff: sista }];
    // En räddning bland de sista slagen får alltid repris. En tidigare får det om den gav poäng och finns kvar på filmen.
    const iFilmen = (t) => film.length && t.tid - 0.7 >= film[0].tid;
    const raddning = traffar.filter((t, i) => t.typ === "raddning" && iFilmen(t) && (i >= traffar.length - SISTA_SLAGEN || t.vem === vinnare)).pop();
    if (raddning) return [{ vinkel: "golvet", fran: raddning.tid - 0.7, till: Math.min(slut, raddning.tid + 1.5), traff: raddning, vem: raddning.vem }];
    if (duellSlag >= LANG_DUELL) {
      const t = traffar[Math.max(0, traffar.length - 3)];
      return [{ vinkel: "bollen", fran: t.tid - 0.4, till: slut, traff: t, fart: 0.65 }];
    }
    return null;
  }

  // ---------- spela upp ----------
  function starta() {
    scener = plan;
    plan = null;
    if (!pa) { klar(); return; }
    riktigt = { bild: bildNu(), skakning };
    api.riktigDu = riktigt.bild.du;
    api.aktiv = true;
    document.body.classList.add("repris");
    du.laddar = false;
    meddelandeDolt = meddelande;
    meddelande = "";
    rop = traffRing = null;
    skakning = 0;
    sedanStart = 0;
    nastaScen();
  }
  let meddelandeDolt = "";
  function nastaScen() {
    scen = scener.shift();
    klocka = Math.max(scen.fran, film[0].tid);
    scen.borjan = klocka;
    scen.till = Math.min(scen.till, film[film.length - 1].tid);
    nastaTraff = traffar.findIndex((t) => t.tid >= klocka);
    if (nastaTraff < 0) nastaTraff = traffar.length;
    scen.sida = scen.traff.x > 0 ? -1 : 1;                 // filma från motsatt sida, så att spelaren vänder sig mot kameran
    scen.titta = null;
  }
  function spela(dt) {
    sedanStart += dt;
    const vidTraff = Math.abs(klocka - scen.traff.tid) < 0.13;
    klocka += dt * (vidTraff ? 0.2 : scen.fart || 0.45);
    if (traffRing && (traffRing.tid -= dt * 0.5) <= 0) traffRing = null;
    let i = 0;
    while (i < film.length - 2 && film[i + 1].tid < klocka) i++;
    const a = film[i], b = film[Math.min(i + 1, film.length - 1)];
    visaBild(a, b, b.tid > a.tid ? Math.max(0, Math.min(1, (klocka - a.tid) / (b.tid - a.tid))) : 0);
    const t = traffar[nastaTraff];
    if (t && klocka >= t.tid) {
      nastaTraff++;
      ljud(t.ljud);
      traffRing = { x: t.x, y: t.y, z: t.z, tid: 0.25, stor: t.typ === "smash" };
    }
    if (klocka >= scen.till) { if (scener.length) nastaScen(); else slut(); }
  }
  function slut() {
    if (!api.aktiv) return;
    aterstall();
    pausTid = Math.max(0.3, Math.min(pausTid, 1.6));
    klar();
  }
  function aterstall() {
    api.aktiv = false;
    document.body.classList.remove("repris");
    visaBild(riktigt.bild, riktigt.bild, 0);
    du.laddar = false;
    skakning = 0; traffRing = null; hurra = 0;
    meddelande = meddelandeDolt;
    api.riktigDu = null;
    if (modeller) modeller.storlek();
  }

  // ---------- hoppa över, och vänta in kompisen ----------
  // Mot en kompis fortsätter matchen när båda är klara: man har tryckt eller sett hela.
  function klar() {
    if (!kompis || jagKlar === nr) return;
    jagKlar = nr;
    vantatTid = performance.now();
    kompis.reprisKlar(nr);
  }
  function hoppa() {
    if (!api.aktiv || sedanStart < 0.45) return;           // den som just slog ska inte råka hoppa över
    if (!kompis) { slut(); return; }
    klar();
    if (kompisKlar >= nr) slut();
  }
  function kompisenKlar(n) {
    if (!Number.isInteger(n)) return;
    kompisKlar = Math.max(kompisKlar, Math.min(n, nr + 1));
    if (api.aktiv && jagKlar === nr && kompisKlar >= nr) slut();
  }
  function vantarPaKompis() {
    return !!kompis && !api.aktiv && jagKlar === nr && nr > 0 && kompisKlar < nr && performance.now() - vantatTid < 20000;
  }
  function nollstall(helt) {
    if (api.aktiv) aterstall();
    plan = null; scener = []; film.length = traffar.length = 0; forraSlag = 0; forraFick = false;
    if (helt) nr = jagKlar = kompisKlar = 0;
  }
  const knappar = "#menyKnapp, #ljud, #vy, #helskarm, #meny, .tillbaka";
  addEventListener("pointerdown", (e) => {
    if (!api.aktiv || menyOppen || e.target.closest(knappar)) return;
    e.preventDefault(); e.stopPropagation();
    hoppa();
  }, true);
  addEventListener("keydown", (e) => {
    if (!api.aktiv || menyOppen || !["Enter", " ", bindningar.smash, "Escape"].includes(tangentNamn(e))) return;
    e.preventDefault(); e.stopPropagation();
    if (!e.repeat) hoppa();
  }, true);

  // ---------- kameran ----------
  // Svarar med var kameran står och vart den tittar, i spelets meter. dt är tiden sedan förra bilden.
  function kamera(dt) {
    const s = scen, t = s.traff, vem = s.vem || t.vem, efterTraff = klocka > t.tid;
    let plats, titta, mjuk = 5;
    if (s.vinkel === "sidan") {
      plats = [s.sida * 6.3, 1.75, t.z * 0.3];
      titta = efterTraff ? [boll.x * 0.6, boll.y * 0.6 + 0.5, boll.z * 0.85] : [t.vem.x * 0.8, t.vem.y * 0.7 + 1.35, t.vem.z * 0.85];
      mjuk = efterTraff ? 9 : 5;
    } else if (s.vinkel === "golvet") {
      const fram = vem.riktning, smal = bredd < hojd ? 1.3 : 1;      // längre bort på en stående skärm
      const z = Math.abs(t.z) < 3 ? t.z - fram * 3.4 * smal : t.z + fram * Math.min(3.2, Math.abs(t.z) - 0.5);    // håll kameran på rätt sida om nätet
      plats = [Math.max(-5.5, Math.min(5.5, t.x + s.sida * 2.4 * smal)), 0.7, z];
      titta = klocka > t.tid + 0.45 ? [(vem.x + boll.x) / 2, 0.7 + boll.y * 0.25, (vem.z * 2 + boll.z) / 3] : [vem.x * 0.65 + t.x * 0.35, 0.8, vem.z * 0.65 + t.z * 0.35];
    } else if (s.vinkel === "bakom") {
      const fram = vem.riktning;
      plats = [vem.x * 0.85 + 0.9 * fram, 2.15, vem.z - fram * 3.3];
      titta = [boll.x * 0.5 + vem.x * 0.3, 0.9 + boll.y * 0.3, vem.z * 0.35 + boll.z * 0.5];
    } else {                                                                // åker längs sidan med bollen
      plats = [s.sida * 5.6, 1.3 + boll.y * 0.3, boll.z * 0.9 - boll.vz * 0.05];
      titta = [boll.x * 0.8, boll.y * 0.85 + 0.2, boll.z];
    }
    const verklig = dt / 0.45, f = 1 - Math.exp(-mjuk * Math.min(0.1, verklig));
    if (!s.titta) { s.plats = plats; s.titta = titta; }
    s.plats = s.plats.map((v, i) => v + (plats[i] - v) * Math.min(1, f * 0.7));
    s.titta = s.titta.map((v, i) => v + (titta[i] - v) * f);
    return { plats: s.plats, titta: s.titta };
  }

  // ---------- det som syns ovanpå ----------
  function rita() {
    const kant = Math.min(46, hojd * 0.075);
    ctx.fillStyle = "#05080f";
    ctx.fillRect(0, 0, bredd, kant);
    ctx.fillRect(0, hojd - kant, bredd, kant);
    const y = kant + 26 * ui;
    if (sedanStart % 1 < 0.65) {
      ctx.fillStyle = "#ff4d4d";
      ctx.beginPath(); ctx.arc(66, y - 6 * ui, 6 * ui, 0, 7); ctx.fill();
    }
    text("REPRIS", 66 + 14 * ui, y, 18, "#fff", "left");
    const t = kompis && jagKlar === nr ? "Väntar på att " + datorn.namn + " också hoppar över" : "Tryck för att hoppa över";
    text(t, bredd / 2, hojd - kant / 2 + 5 * ui, 14, "#e8edf3");
    // mörk övergång mellan vinklarna, som också döljer när kroppen ställer sig rätt
    const m = 1 - (klocka - scen.borjan) / 0.16;
    if (m > 0) { ctx.fillStyle = "rgba(5,8,15," + Math.min(1, m * 1.6) + ")"; ctx.fillRect(0, 0, bredd, hojd); }
  }

  const api = {
    aktiv: false, riktigDu: null,
    efter, bollenLandade, spela, kamera, rita, hoppa, nollstall, kompisenKlar, vantarPaKompis,
    get pa() { return pa; },
    vaxla() {
      pa = !pa;
      try { localStorage.setItem("badminton3d-repris", pa ? "pa" : "av"); } catch (fel) {}
    },
    info: () => ({ nr, jagKlar, kompisKlar, plan: plan && plan[0].vinkel, vinkel: scen && scen.vinkel, bilder: film.length }),
  };
  return api;
})();
