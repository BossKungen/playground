// =====================================================================
//  DUELLEN I MOBILEN: dra siktet med ett finger och tryck på SKJUT
//  Mobilen räknar själv ut var skottet tar, så att det blir där man såg
//  siktet. Laddas efter kontroll.js.
// =====================================================================
(function () {
  const D = INST.duell, duk = $("duellDuk"), knapp = $("duellSkjut"), x = duk.getContext("2d");
  const FARG = ["#4fd8a4", "#ff86a6", "#5fb0ff", "#ffbe3d", "#bda4ff", "#eac7a4"];     // figurernas färger, som i rit.js
  let pass = 0, kvar = 0, summa = 0, skott = [], besked = null;
  let finger = null, fore = null, mal = { x: 0, y: 0 }, borjan = 0, faser = [0, 0, 0, 0], laddad = 0, forra = 0;
  const pil = {};                                                 // piltangenterna

  const kanSikta = () => vy.s === "duell" && kvar > 0 && rum.vardTid() >= vy.start && rum.vardTid() < vy.slut;
  const tavlan = () => DUELLMAL.plats(vy.runda, (Math.min(rum.vardTid(), vy.slut) - vy.start) / 1000);

  // Var siktet är just nu: dit man har dragit det, plus darret
  function sikte() {
    const t = (nu() - borjan) / 1000, d = D.darr, [a, b, c, e] = faser;
    const mjuk = (u) => { u = klamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const stort = d.start + (d.lugn - d.start) * mjuk(t / d.lugnEfter) + (d.mest - d.lugn) * mjuk((t - d.trottEfter) / 3);
    return {
      x: mal.x + stort * (Math.sin(t * 3.7 + a) * 0.7 + Math.sin(t * 6.1 + b) * 0.3),
      y: mal.y + stort * (Math.sin(t * 4.5 + c) * 0.7 + Math.sin(t * 7.3 + e) * 0.3),
    };
  }
  function nyttSikte() {                                          // siktet hoppar till ett nytt ställe efter varje skott
    const v = Math.random() * Math.PI * 2;
    mal = { x: Math.cos(v) * 0.9, y: Math.sin(v) * 0.9 };
    faser = faser.map(() => Math.random() * Math.PI * 2);
    borjan = nu();
  }
  function flytta(dx, dy) { mal.x = klamp(mal.x + dx, -1.45, 1.45); mal.y = klamp(mal.y + dy, -1.25, 1.25); }
  function skjut() {
    if (!kanSikta() || nu() < laddad) return;
    laddad = nu() + D.laddTid * 1000;
    const s = sikte(), m = tavlan(), tusen = (v) => Math.round(v * 1000) / 1000;
    const p = { x: tusen(s.x - m.x), y: tusen(s.y - m.y) }, ut = DUELLMAL.poang(p.x, p.y);
    rum.handelse({ t: "skott", r: pass, ...p });
    kvar--;
    if (!vy.extra) summa += ut;
    skott.push({ ...p, fro: Math.random() * 6 });
    besked = { p: ut, tid: nu() };
    $("poang").textContent = summa + " p";
    try { if (navigator.vibrate) navigator.vibrate(ut === 10 ? [40, 40, 80] : 30); } catch (fel) {}
    if (kvar < 1) rum.styr(0, 0);
    nyttSikte();
  }

  NYVY.duell = (v, innan) => {
    if (innan.s !== "duell" || v.r !== pass) { pass = v.r; kvar = v.kvar; summa = v.summa; skott = []; besked = null; laddad = 0; nyttSikte(); }
    else if (v.kvar <= kvar) { kvar = v.kvar; summa = v.summa; }   // den stora skärmen har räknat alla skott
    $("poang").textContent = summa + " p";
    document.body.style.background = "#1d2f6f";
  };
  SLAPP.push(() => { finger = null; for (const k in pil) pil[k] = false; if (rum) rum.styr(0, 0); });

  duk.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (finger !== null) return;
    finger = e.pointerId;
    fore = { x: e.clientX, y: e.clientY };
    try { duk.setPointerCapture(e.pointerId); } catch (fel) {}
  });
  duk.addEventListener("pointermove", (e) => {
    if (e.pointerId !== finger) return;
    if (kanSikta()) flytta((e.clientX - fore.x) * 1.15 / R, (e.clientY - fore.y) * 1.15 / R);
    fore = { x: e.clientX, y: e.clientY };
  });
  for (const h of ["pointerup", "pointercancel", "lostpointercapture"]) duk.addEventListener(h, (e) => { if (e.pointerId === finger) finger = null; });
  tryckbar(knapp, skjut);

  // Tangentbord: sikta med pilarna och skjut med mellanslag
  TANGENT.duell = (t, ner) => {
    if (t.startsWith("Arrow")) pil[t] = ner;
    if (t === " " && ner) skjut();
  };

  let R = 100, CX = 0, CY = 0;
  VARV.duell = (v) => {
    const b = duk.clientWidth, h = duk.clientHeight, tathet = Math.min(3, window.devicePixelRatio || 1);
    if (!b || !h) return;
    const bp = Math.round(b * tathet), hp = Math.round(h * tathet);
    if (duk.width !== bp || duk.height !== hp) { duk.width = bp; duk.height = hp; }
    const liggande = b > h * 1.2, t = nu(), dt = Math.min(0.05, (t - forra) / 1000);
    forra = t;
    // Stående: tavlan överst och knappen under. Liggande: tavlan till vänster och knappen till höger.
    const ytaB = liggande ? b * 0.68 : b, ytaH = liggande ? h : h - 170;
    R = Math.min(ytaB / 2 / 1.42, (ytaH - 80) / 2 / 1.15);
    CX = ytaB / 2; CY = 70 + (ytaH - 70) / 2;
    flytta(((pil.ArrowRight ? 1 : 0) - (pil.ArrowLeft ? 1 : 0)) * dt * 0.9, ((pil.ArrowDown ? 1 : 0) - (pil.ArrowUp ? 1 : 0)) * dt * 0.9);

    const kan = kanSikta(), m = tavlan(), mx = CX + m.x * R, my = CY + m.y * R, farg = FARG[v.jag] || "#ffd23f";
    x.setTransform(bp / b, 0, 0, hp / h, 0, 0);
    x.fillStyle = "#1d2f6f"; x.fillRect(0, 0, b, h);
    DUELLMAL.rita(x, mx, my, R);
    for (const s of skott) DUELLMAL.flack(x, mx + s.x * R, my + s.y * R, R * 0.06, farg, s.fro);
    if (kan) {
      const s = sikte();
      rum.styr(klamp(s.x / 1.6, -1, 1) || 0.01, klamp(s.y / 1.6, -1, 1));       // så att siktet syns på den stora skärmen
      DARTTAVLA.sikte(x, CX + s.x * R, CY + s.y * R, Math.max(14, R * 0.11), "#ffd23f");
    } else rum.styr(0, 0);
    knapp.disabled = !kan;
    knapp.style.opacity = kan && t < laddad ? 0.6 : 1;

    const text = (s, ty, st, f = "#fff") => { x.font = `900 ${st}px ui-rounded, system-ui, -apple-system, "Segoe UI", sans-serif`; x.textAlign = "center"; x.fillStyle = f; x.fillText(s, CX, ty, ytaB - 24); };
    const tid = klamp((v.slut - rum.vardTid()) / 1000 / (v.extra ? D.extraTid : D.rundTid), 0, 1);
    x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, 0, b, 10);
    x.fillStyle = tid < 0.3 ? "#ff6b6b" : "#ffd23f"; x.fillRect(0, 0, b * tid, 10);
    if (besked && t - besked.tid < 1300) text(besked.p === 10 ? "MITT I PRICK! 10" : besked.p ? besked.p + " poäng" : "Bom!", 50, 32, besked.p === 10 ? "#ffd23f" : "#fff");
    else text(kvar < 1 ? "Alla skott avlossade!" : v.extra ? "Skiljeskott!" : kvar === 1 ? "Ett skott kvar" : kvar + " skott kvar", 50, 26);
  };
})();
