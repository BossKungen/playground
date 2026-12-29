// =====================================================================
//  BOWLING I MOBILEN: dra klotet i sidled och svep uppåt för att kasta
//  Sveper man snett rullar klotet snett. Laddas efter kontroll.js.
// =====================================================================
(function () {
  const I = INST.bowling, B = BOWLINGBANA, duk = $("bowlingDuk"), c = duk.getContext("2d");
  const FARG = ["#4fd8a4", "#ff86a6", "#5fb0ff", "#ffbe3d", "#bda4ff", "#eac7a4"];     // figurernas färger, som i rit.js
  let vilket = "", kastat = null, x = 0, fram = 0;                // vilket kast det gäller, klotet som rullar, var klotet ligger
  let finger = null, spar = [], fore = null, borjanY = 0, siktar = 0, forra = 0, S0 = 100;
  const pil = {};

  const kanKasta = () => vy.s === "bowling" && vy.lage === "redo" && !kastat && rum.vardTid() >= vy.start && rum.vardTid() < vy.slut;
  const flytta = (dx) => { x = klamp(x + dx, -0.79, 0.79); };
  const avrunda = (v) => Math.round(v * 1000) / 1000;
  function kasta(lut, fart) {
    if (!kanKasta()) return;
    kastat = { x, y: fram, lut: klamp(lut, -0.4, 0.4), fart: klamp(fart, 5, 12), tid: nu() };
    rum.handelse({ t: "klot", r: vy.runda, k: vy.kast, x: avrunda(x), l: avrunda(kastat.lut), f: avrunda(kastat.fart) });
    try { if (navigator.vibrate) navigator.vibrate(30); } catch (fel) {}
  }
  function slapp() { finger = null; fram = 0; spar = []; siktar = 0; }

  NYVY.bowling = (v, innan) => {
    const detta = v.runda + "/" + v.kast;
    if (innan.s !== "bowling" || detta !== vilket) { vilket = detta; kastat = null; x = 0; slapp(); }
    $("poang").textContent = v.summa + " p";
    document.body.style.background = "#3a1f5c";
  };
  SLAPP.push(() => { slapp(); for (const k in pil) pil[k] = false; });

  duk.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (finger !== null || !kanKasta()) return;
    finger = e.pointerId; fore = e.clientX; borjanY = e.clientY;
    spar = [{ x: e.clientX, y: e.clientY, t: nu() }];
    try { duk.setPointerCapture(e.pointerId); } catch (fel) {}
  });
  duk.addEventListener("pointermove", (e) => {
    if (e.pointerId !== finger) return;
    flytta((e.clientX - fore) / S0);
    fore = e.clientX;
    fram = klamp((borjanY - e.clientY) / S0 * 0.7, -0.2, 0.8);
    spar.push({ x: e.clientX, y: e.clientY, t: nu() });
    while (spar.length > 2 && nu() - spar[0].t > 120) spar.shift();     // bara det allra sista av svepet räknas
  });
  duk.addEventListener("pointerup", (e) => {
    if (e.pointerId !== finger) return;
    const a = spar[0], t = Math.max(0.016, (nu() - a.t) / 1000), upp = (a.y - e.clientY) / t, sida = (e.clientX - a.x) / t;
    if (upp > 220 && borjanY - e.clientY > 24) kasta(sida / upp * I.snett, 4 + upp / S0 * 0.7);
    slapp();
  });
  duk.addEventListener("pointercancel", (e) => { if (e.pointerId === finger) slapp(); });

  // Tangentbord: flytta med pilarna, håll in mellanslag så svänger siktet, släpp för att kasta
  const svang = () => Math.sin((nu() - siktar) / 1000 * 2.6) * 0.2;
  TANGENT.bowling = (t, ner) => {
    if (t.startsWith("Arrow")) pil[t] = ner;
    if (t !== " ") return;
    if (ner) { if (kanKasta()) siktar = nu(); } else if (siktar) { kasta(svang(), 9); siktar = 0; }
  };

  VARV.bowling = (v) => {
    const b = duk.clientWidth, h = duk.clientHeight, tathet = Math.min(3, window.devicePixelRatio || 1);
    if (!b || !h) return;
    const bp = Math.round(b * tathet), hp = Math.round(h * tathet), t = nu(), dt = Math.min(0.05, (t - forra) / 1000);
    if (duk.width !== bp || duk.height !== hp) { duk.width = bp; duk.height = hp; }
    forra = t;
    c.setTransform(bp / b, 0, 0, hp / h, 0, 0);

    // Banan ses bakifrån: ju längre bort, desto mindre
    const lag = h < 420, bas = h - (lag ? 50 : 120), bort = lag ? 105 : Math.min(190, h * 0.3), n = 1 / (1 + B.FORSTA * 0.2), hor = (bort - bas * n) / (1 - n);
    S0 = Math.max(20, Math.min(b * 0.48 / B.VAGG, (h - 90) * 0.42));
    const P = (px, py) => { const u = 1 / (1 + py * 0.2); return { x: b / 2 + px * S0 * u, y: hor + (bas - hor) * u, s: S0 * u }; };
    const falt = (x1, x2, y1, y2, farg) => { c.beginPath(); [[x1, y1], [x1, y2], [x2, y2], [x2, y1]].forEach(([px, py], i) => { const p = P(px, py); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); }); c.closePath(); c.fillStyle = farg; c.fill(); };
    const farg = FARG[v.jag] || "#ffd23f", NARA = -2.2;
    c.fillStyle = "#3a1f5c"; c.fillRect(0, 0, b, h);
    falt(-B.VAGG - 0.08, B.VAGG + 0.08, NARA, B.SLUT, farg);
    falt(-B.VAGG, B.VAGG, NARA, B.SLUT, "#4a3a35");
    falt(-1, 1, NARA, B.SLUT, "#e9b872");
    for (let k = 0; k < 8; k += 2) falt(-1 + k / 4, -0.75 + k / 4, NARA, B.SLUT, "rgba(150,90,30,.22)");
    falt(-1, 1, 0.4, 0.46, "#b5402f");
    for (const k of [-2, -1, 0, 1, 2]) {
      const y0 = 2.7 - Math.abs(k) * 0.25, a = P(k * 0.35, y0 + 0.35), d = P(k * 0.35 - 0.08, y0), e = P(k * 0.35 + 0.08, y0);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.fillStyle = "#b5402f"; c.fill();
    }

    const kan = kanKasta();
    if (kan && finger === null) flytta(((pil.ArrowRight ? 1 : 0) - (pil.ArrowLeft ? 1 : 0)) * dt * 0.8);
    if (!kan && finger !== null) slapp();
    if (!kan) siktar = 0;
    if (v.lage === "redo" && !kastat) rum.styr(x / 0.79, 0);      // så att klotet syns på den stora skärmen
    let k = null;
    if (kastat) {
      const vag = kastat.fart * (t - kastat.tid) / 1000 / Math.hypot(kastat.lut, 1);
      k = { x: kastat.x + kastat.lut * vag, y: kastat.y + vag };
      if (Math.abs(k.x) > 1) k.x = Math.sign(k.x) * B.RANNA;
      if (k.y > B.SLUT) k = null;
    } else if (v.lage === "redo") k = { x, y: fram };
    const ritaKlot = () => { const p = P(k.x, k.y); B.klot(c, p.x, p.y - B.KLOT * p.s * 0.6, B.KLOT * p.s, farg, k.y * 1.4); };
    let klotRitat = !k;
    for (let i = 9; i >= 0; i--) {
      const q = B.platser[i];
      if (!klotRitat && k.y > q.y) { ritaKlot(); klotRitat = true; }
      if (v.star[i] === "1") { const p = P(q.x, q.y); B.rita(c, p.x, p.y, p.s * 0.8); }
    }
    if (siktar) {
      const a = P(x, 0.5), d = P(x + svang() * 3, 3);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(d.x, d.y); c.lineWidth = 6; c.lineCap = "round"; c.strokeStyle = "#fff"; c.stroke();
    }
    if (!klotRitat) ritaKlot();

    const text = (s, ty, st, f = "#fff") => { c.font = `900 ${st}px ui-rounded, system-ui, -apple-system, "Segoe UI", sans-serif`; c.textAlign = "center"; c.lineJoin = "round"; c.lineWidth = 6; c.strokeStyle = "rgba(31,15,54,.9)"; c.strokeText(s, b / 2, ty, b - 24); c.fillStyle = f; c.fillText(s, b / 2, ty, b - 24); };
    const tid = klamp((v.slut - rum.vardTid()) / 1000 / I.rundTid, 0, 1);
    c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, 0, b, 10);
    c.fillStyle = tid < 0.3 ? "#ff6b6b" : "#ffd23f"; c.fillRect(0, 0, b * tid, 10);
    if (v.text) text(v.text, 52, v.bra ? 42 : 32, v.bra ? "#ffd23f" : "#fff");
    else text(rum.vardTid() < v.start ? "Gör dig redo …" : kastat || v.lage === "rullar" ? "Den rullar …" : kan ? "Dra i sidled och svep uppåt!" : "Tiden är ute!", 48, 25);
    text("Runda " + v.runda + " av " + v.av + (v.lage === "klar" ? "" : ", kast " + v.kast), h - 14, 17, "#e2d8ff");
  };
})();
