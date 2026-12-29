// =====================================================================
//  DART I MOBILEN: håll in, dra siktet och släpp för att kasta
//  Mobilen räknar själv ut var siktet är när man släpper, så att pilen
//  sitter precis där man såg det. Laddas efter kontroll.js.
// =====================================================================
(function () {
  const D = INST.dart, duk = $("dartDuk"), x = duk.getContext("2d");
  const FARG = ["#4fd8a4", "#ff86a6", "#5fb0ff", "#ffbe3d", "#bda4ff", "#eac7a4"];     // figurernas färger, som i rit.js
  let runda = 0, kvar = 0, summa = 0, pilar = [], besked = null;
  let finger = null, fore = null, mal = { x: 0, y: 0 }, borjan = 0, faser = [0, 0, 0, 0], tavla = null, matt = "";
  let R = 100, CX = 0, CY = 0, forra = 0;
  const pil = {};                                                 // piltangenterna

  const kanKasta = () => vy.s === "dart" && kvar > 0 && rum.vardTid() >= vy.start && rum.vardTid() < vy.slut;

  // Var siktet är just nu: dit man har dragit det, plus darret
  function sikte() {
    const t = (nu() - borjan) / 1000, d = D.darr, [a, b, c, e] = faser;
    const mjuk = (u) => { u = klamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const stort = d.start + (d.lugn - d.start) * mjuk(t / d.lugnEfter) + (d.mest - d.lugn) * mjuk((t - d.trottEfter) / 3);
    return {
      x: mal.x + stort * (Math.sin(t * 5.1 + a) * 0.7 + Math.sin(t * 8.7 + b) * 0.3),
      y: mal.y + stort * (Math.sin(t * 6.3 + c) * 0.7 + Math.sin(t * 9.9 + e) * 0.3),
    };
  }
  function nyttMal() {                                            // siktet börjar på ett nytt ställe för varje pil
    const v = Math.random() * Math.PI * 2;
    mal = { x: Math.cos(v) * 0.45, y: Math.sin(v) * 0.45 };
  }
  function borja(vem) {
    if (finger !== null || !kanKasta()) return false;
    finger = vem; borjan = nu();
    faser = faser.map(() => Math.random() * Math.PI * 2);
    return true;
  }
  function flytta(dx, dy) { mal.x = klamp(mal.x + dx, -1.2, 1.2); mal.y = klamp(mal.y + dy, -1.2, 1.2); }
  function avbryt() { finger = null; if (rum) rum.styr(0, 0); }
  function kasta() {
    const s = sikte(), lange = nu() - borjan, far = kanKasta();
    avbryt();
    if (!far || lange < 200) return;                              // en snabb tryckning råkade nog bara bli
    const p = { x: Math.round(s.x * 1000) / 1000, y: Math.round(s.y * 1000) / 1000 };
    rum.handelse({ t: "pil", r: runda, ...p });
    const ut = DARTTAVLA.poang(p.x, p.y);
    kvar--; summa += ut.p;
    pilar.push(p);
    besked = { rubrik: ut.namn, p: ut.p, tid: nu() };
    try { if (navigator.vibrate) navigator.vibrate(ut.p >= 40 ? [40, 40, 80] : 30); } catch (fel) {}
    nyttMal();
  }

  NYVY.dart = (v, innan) => {
    if (innan.s !== "dart" || v.runda !== runda) { runda = v.runda; kvar = v.kvar; summa = v.summa; pilar = []; besked = null; finger = null; nyttMal(); }
    else if (v.kvar <= kvar) { kvar = v.kvar; summa = v.summa; }   // den stora skärmen har räknat alla pilar
    $("poang").textContent = summa + " p";
    document.body.style.background = "#14513c";
  };
  SLAPP.push(() => { if (finger !== null) avbryt(); });

  duk.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (!borja(e.pointerId)) return;
    fore = { x: e.clientX, y: e.clientY };
    try { duk.setPointerCapture(e.pointerId); } catch (fel) {}
  });
  duk.addEventListener("pointermove", (e) => {
    if (e.pointerId !== finger) return;
    flytta((e.clientX - fore.x) * 1.15 / R, (e.clientY - fore.y) * 1.15 / R);
    fore = { x: e.clientX, y: e.clientY };
  });
  duk.addEventListener("pointerup", (e) => { if (e.pointerId === finger) kasta(); });
  duk.addEventListener("pointercancel", (e) => { if (e.pointerId === finger) avbryt(); });

  // Tangentbord: håll in mellanslag, styr med pilarna och släpp för att kasta
  TANGENT.dart = (t, ner) => {
    if (t.startsWith("Arrow")) pil[t] = ner;
    if (t === " ") { if (ner) borja("tangent"); else if (finger === "tangent") kasta(); }
  };

  function passa() {
    const b = duk.clientWidth, h = duk.clientHeight, tathet = Math.min(3, window.devicePixelRatio || 1);
    if (!b || !h || matt === [b, h, tathet].join()) return;
    matt = [b, h, tathet].join();
    duk.width = Math.round(b * tathet); duk.height = Math.round(h * tathet);
    const liggande = b > h * 1.2;
    R = Math.min(liggande ? b * 0.3 : b * 0.49 , (liggande ? h - 12 : h - 190) / 2) / 1.23;
    CX = liggande ? b * 0.62 : b / 2;
    CY = liggande ? h / 2 : 96 + (h - 190) / 2;
    tavla = document.createElement("canvas");
    tavla.width = duk.width; tavla.height = duk.height;
    const c = tavla.getContext("2d");
    c.scale(tathet, tathet);
    c.fillStyle = "#14513c"; c.fillRect(0, 0, b, h);
    DARTTAVLA.rita(c, CX, CY, R);
  }
  VARV.dart = (v) => {
    passa();
    if (!tavla) return;
    const b = duk.clientWidth, h = duk.clientHeight, liggande = b > h * 1.2, t = nu(), dt = Math.min(0.05, (t - forra) / 1000);
    forra = t;
    if (finger !== null && !kanKasta()) avbryt();                 // tiden tog slut
    if (finger === "tangent") flytta(((pil.ArrowRight ? 1 : 0) - (pil.ArrowLeft ? 1 : 0)) * dt * 0.9, ((pil.ArrowDown ? 1 : 0) - (pil.ArrowUp ? 1 : 0)) * dt * 0.9);

    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(tavla, 0, 0);
    x.scale(duk.width / b, duk.height / h);
    const farg = FARG[v.jag] || "#ffd23f";
    for (const p of pilar) DARTTAVLA.pil(x, CX + p.x * R, CY + p.y * R, Math.max(0.6, R / 230), farg);
    if (finger !== null) {
      const s = sikte();
      rum.styr(klamp(s.x / 1.6, -1, 1) || 0.01, klamp(s.y / 1.6, -1, 1));       // så att siktet syns på den stora skärmen
      DARTTAVLA.sikte(x, CX + s.x * R, CY + s.y * R, Math.max(11, R * 0.075), "#fff");
    }

    const text = (t, tx, ty, st, f = "#fff", max = b - 24) => { x.font = `900 ${st}px ui-rounded, system-ui, -apple-system, "Segoe UI", sans-serif`; x.textAlign = "center"; x.fillStyle = f; x.fillText(t, tx, ty, max); };
    const tid = klamp((v.slut - rum.vardTid()) / 1000 / D.rundTid, 0, 1);
    x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, 0, b, 10);
    x.fillStyle = tid < 0.3 ? "#ff6b6b" : "#ffd23f"; x.fillRect(0, 0, b * tid, 10);
    const vx = liggande ? (CX - R * 1.23) / 2 : b / 2, bred = liggande ? CX - R * 1.23 - 16 : b - 24;
    const nyss = besked && t - besked.tid < 1600;
    const redo = rum.vardTid() >= v.start;
    if (nyss) text(besked.rubrik + (besked.p && besked.rubrik !== String(besked.p) ? " = " + besked.p : ""), vx, liggande ? h * 0.4 : 60, 32, besked.p >= 40 ? "#ffd23f" : "#fff", bred);
    else text(!redo ? "Gör dig redo …" : kvar < 1 ? "Alla pilar kastade!" : finger === null ? "Håll in, dra och släpp!" : "Släpp för att kasta!", vx, liggande ? h * 0.4 : 60, liggande ? 22 : 26, "#fff", bred);
    text("Runda " + runda + " av " + v.av, vx, liggande ? h * 0.4 + 34 : h - 14, 17, "#bfe6d6", bred);
    for (let i = 0; i < kvar; i++) DARTTAVLA.pil(x, vx - 14 + (i - (kvar - 1) / 2) * 44, liggande ? h * 0.62 : h - 88, 1, farg);
  };
})();
