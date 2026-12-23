// =====================================================================
//  KAPPLÖPNINGEN I MOBILEN: här springer man på sin egen skärm
//  Mobilen räknar själv ut allt om den egna figuren, så hoppen kommer direkt.
//  Den stora skärmen får veta var man är, och skickar tillbaka var de andra är.
// =====================================================================
const lopp = (function () {
  const duk = $("loppDuk"), x = duk.getContext("2d");
  const STEG = 1 / 120;
  let bana = null, jag = null, start = 0, borjan = 0, forra = 0, rest = 0, kameraX = 0, slappt = 0;
  let andra = new Map(), svampar = [], tagna = new Set(), minaSvampar = 0, hall = 0, texter = [];

  function borja(v) {
    if (bana && start === v.start) return;                 // samma lopp, bara ett nytt besked
    varld.hamta();
    bana = varld.ladda(LOPPBANOR[v.bana].karta);
    jag = varld.nySpelare(bana, v.flagga);
    jag.mynt = v.mynt || 0;
    start = v.start;
    borjan = nu() + (start - rum.vardTid());               // loppets start på den här mobilens klocka
    forra = nu(); rest = 0; hall = 0; slappt = 0;
    andra = new Map(); svampar = []; tagna = new Set(); texter = [];
    minaSvampar = v.svampar;
    kameraX = 0;
    visaSvampar();
    requestAnimationFrame(passa);
  }
  function sluta() { bana = null; hall = 0; if (rum) rum.plats(null); }

  function passa() {
    if (!bana) return;
    const b = duk.parentElement.clientWidth, h = duk.parentElement.clientHeight;
    const liggande = matchMedia("(orientation: landscape) and (max-height: 560px)").matches;
    // stående: banan får plats ovanför knapparna, och man ser minst 12 rutor
    const hojd = liggande ? h : Math.min(h - 150, b * 720 / 800);
    const skarpa = Math.min(2, devicePixelRatio || 1);
    duk.style.height = hojd + "px";
    duk.width = Math.round(b * skarpa); duk.height = Math.round(hojd * skarpa);
  }
  addEventListener("resize", passa);

  function text(t, farg = "#fff") { texter.push({ t, x: jag.x, y: jag.y - 110, tid: 1.2, farg }); }
  function hande(vad) {
    if (vad === "flagga") { rum.handelse({ t: "flagga", n: jag.flagga, m: jag.mynt }); text("Flagga!", "#ffd23f"); }
    if (vad === "aj") { text("Aj!", "#ffb0b8"); skaka([150]); }
    if (vad === "ramlar") skaka([250]);
    if (vad === "frusen") text("Fryst!", "#9be7ff");
    if (vad === "mal") rum.handelse({ t: "mal", v: (nu() - borjan) / 1000, m: jag.mynt });
  }
  function skaka(m) { try { if (navigator.vibrate) navigator.vibrate(m); } catch (fel) {} }

  function sand(m) {
    if (!bana) return;
    if (Array.isArray(m.a)) FLERA.nyaPlatser(andra, m.a.filter((l) => Array.isArray(l) && l[0] !== vy.jag && FLERA.FIGURER[l[0]]));
    if (Array.isArray(m.v)) svampar = m.v.filter((v) => Array.isArray(v) && FLERA.FIGURER[v[1]]).map(([id, nr, sx, sy]) => ({ id, nr, x: sx, y: sy }));
  }

  // ---------- knapparna ----------
  function visaSvampar() { $("svampKnapp").textContent = "🍄 " + minaSvampar; $("svampKnapp").disabled = !minaSvampar; }
  function laggSvamp() {
    if (!bana || !minaSvampar || nu() < borjan || varld.fast(jag)) return;
    if (!FLERA.kanLagga(jag, bana, varld.arMark(bana))) { text(jag.paMarken ? "Inte här!" : "Stå på marken!"); return; }
    minaSvampar--;
    visaSvampar();
    rum.handelse({ t: "svamp", x: Math.round(jag.x), y: Math.round(jag.y) });
  }
  function ga(r) { hall = r; [...$("gaYta").children].forEach((b, i) => b.classList.toggle("nere", r === (i ? 1 : -1))); }
  let finger = null;
  const vart = (e) => { const r = $("gaYta").getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; };
  $("gaYta").addEventListener("pointerdown", (e) => { e.preventDefault(); finger = e.pointerId; try { $("gaYta").setPointerCapture(finger); } catch (fel) {} ga(vart(e)); });
  $("gaYta").addEventListener("pointermove", (e) => { if (e.pointerId === finger) ga(vart(e)); });
  for (const h of ["pointerup", "pointercancel"]) $("gaYta").addEventListener(h, (e) => { if (e.pointerId === finger) { finger = null; ga(0); } });
  const hopp = () => { if (bana && nu() > borjan) varld.hoppa(jag); };
  tryckbar($("hoppKnapp"), hopp);
  tryckbar($("svampKnapp"), laggSvamp);
  function tangent(knapp, ner) {                           // för den som spelar på en dator
    if (knapp === "ArrowLeft" || knapp === "ArrowRight") ga((nere.ArrowRight ? 1 : 0) - (nere.ArrowLeft ? 1 : 0));
    if (ner && (knapp === " " || knapp === "ArrowUp")) hopp();
    if (ner && (knapp === "s" || knapp === "ArrowDown")) laggSvamp();
  }

  // ---------- varje bild ----------
  function varv() {
    const t0 = nu(), dt = Math.min(0.1, (t0 - forra) / 1000), t = (t0 - borjan) / 1000;
    forra = t0;
    if (!bana) return;
    if (t > 0 && !jag.iMal) {
      rest += dt;
      const antal = Math.floor(rest / STEG);
      rest -= antal * STEG;
      for (let i = antal - 1; i >= 0 && !jag.iMal; i--) varld.steg(bana, jag, STEG, t - i * STEG, hall, hande);
      if (FLERA.fastna(jag, svampar, vy.jag, tagna)) { text("Snurrig!", "#ffd23f"); skaka([80, 60, 80, 60, 80]); }
    }
    FLERA.flyttaAndra(andra, dt);
    rum.plats(FLERA.lage(jag, jag.iMal ? 4 : FLERA.vadGor(jag)));

    if (!varld.klara() || !duk.width) return;
    const skala = duk.height / 720, bredd = duk.width / skala;
    const mal = klamp(jag.x - bredd * 0.36, 0, Math.max(0, bana.bredd - bredd));
    kameraX += (mal - kameraX) * Math.min(1, dt * 9);
    if (Math.abs(mal - kameraX) > 900) kameraX = mal;
    x.setTransform(skala, 0, 0, skala, 0, 0);
    varld.rita(x, bana, kameraX, bredd, Math.max(0, t));
    FLERA.ritaSvampar(x, svampar, tagna, varld.BILD.mushroom_red, kameraX, bredd, Math.max(0, t));
    FLERA.ritaAndra(x, andra, varld.figur, namnen, kameraX, bredd, t0 / 1000);
    varld.ritaSpelare(x, jag, vy.jag, kameraX, t0 / 1000);
    x.textAlign = "center"; x.lineJoin = "round"; x.strokeStyle = "rgba(20, 12, 50, .85)";
    const skriv = (s, px, py, st, farg) => { x.font = `900 ${st}px system-ui, sans-serif`; x.lineWidth = st / 5; x.strokeText(s, px, py); x.fillStyle = farg; x.fillText(s, px, py); };
    for (const s of texter) { s.tid -= dt; s.y -= 50 * dt; skriv(s.t, s.x - kameraX, s.y, 40, s.farg); }
    texter = texter.filter((s) => s.tid > 0);
    if (t < 0) skriv(String(Math.min(3, Math.ceil(-t))), bredd / 2, 380, 220, "#ffd23f");
    else if (t < 0.8) skriv("Spring!", bredd / 2, 360, 130, "#ffd23f");
    const fore = [...andra.values()].filter((a) => a.vad === 4 || a.x > jag.x).length;
    $("poang").textContent = `${fore + 1}${fore < 2 ? ":a" : ":e"} · 🪙 ${jag.mynt}`;
  }
  return { borja, sluta, sand, tangent, varv, get jag() { return jag; }, get bana() { return bana; }, get tid() { return (nu() - borjan) / 1000; }, laggSvamp, ga, hopp };
})();
