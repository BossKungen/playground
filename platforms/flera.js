// =====================================================================
//  FLERA PÅ SAMMA BANA: de andra spelarna och svamparna man lägger ut
//  Används både i Platforms och i Kapplöpningen i Minispelskaos.
//
//  Var och en springer på sin egen skärm. De andra syns som genomskinliga figurer.
//  En svamp fäller alla utom den som lade ut den. Man fastnar och blir snurrig en stund.
// =====================================================================
const FLERA = (function () {
  const F = {
    svampar: 3,            // så många svampar har varje spelare
    snurrTid: 1.5,         // sekunder man sitter fast
    osarbarTid: 1.5,       // sekunder man sedan inte kan fastna igen
    fri: 170,              // så nära start, flaggor och mål får man inte lägga en svamp
  };
  const RUTA = 64;
  const FIGURER = [["green", "#4fd8a4"], ["pink", "#ff86a6"], ["blue", "#5fb0ff"], ["yellow", "#ffbe3d"], ["purple", "#bda4ff"], ["beige", "#eac7a4"]];
  const BILDER = ["idle", "walk_b", "walk_a", "hit"];

  // Det som skickas om en spelare: [x, y, riktning, vad figuren gör]
  // 0 = står, 1 = springer, 2 = i luften, 3 = snurrig, fryst eller ramlar, 4 = i mål
  const lage = (s, vad) => [Math.round(s.x), Math.round(s.y), s.riktning, vad];
  const vadGor = (s) => (s.snurrig > 0 || s.frusen > 0 || s.knuff > 0 || s.ramlar > 0 ? 3 : !s.paMarken ? 2 : s.vx ? 1 : 0);

  // Får man lägga en svamp här? Bara på fast mark, och inte där någon börjar om.
  function kanLagga(s, b, arMark) {
    if (!s.paMarken) return false;
    const r = Math.floor((s.y + 2 - b.ytaY) / RUTA);
    if (!arMark(Math.floor(s.x / RUTA), r)) return false;
    return ![b.start, b.mal, ...b.kontroller].some((p) => p && Math.abs(p.x - s.x) < F.fri);
  }
  // Fastnade spelaren i någon annans svamp? tagna = de svampar man redan har suttit fast i
  function fastna(s, svampar, minNr, tagna) {
    if (s.osarbar > 0 || s.snurrig > 0) return null;
    for (const v of svampar) {
      if (v.nr === minNr || tagna.has(v.id) || Math.abs(v.x - s.x) > 40 || s.y < v.y - 42 || s.y - s.hojd > v.y) continue;
      tagna.add(v.id);
      s.snurrig = F.snurrTid;
      s.vx = 0;
      return v;
    }
    return null;
  }

  // De andra rör sig mjukt mellan de platser som kommer via nätet
  function nyaPlatser(andra, lista) {
    for (const [nr, x, y, riktning, vad] of lista) {
      const a = andra.get(nr) || { nr, x, y };
      if (Math.abs(a.x - x) > 500 || Math.abs(a.y - y) > 500) { a.x = x; a.y = y; }
      Object.assign(a, { malX: x, malY: y, riktning, vad });
      andra.set(nr, a);
    }
    for (const nr of [...andra.keys()]) if (!lista.some((l) => l[0] === nr)) andra.delete(nr);
  }
  function flyttaAndra(andra, dt) {
    const u = Math.min(1, dt * 11);
    for (const a of andra.values()) { a.x += (a.malX - a.x) * u; a.y += (a.malY - a.y) * u; }
  }

  // ---------- RITA ----------
  function ritaStjarnor(ctx, x, y, t) {
    ctx.fillStyle = "#ffd23f"; ctx.strokeStyle = "#8a5a00"; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const v = t * 7 + i * 2.1, sx = x + Math.cos(v) * 34, sy = y - 92 + Math.sin(v) * 9;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? 4 : 10, w = k * Math.PI / 5 - Math.PI / 2; ctx.lineTo(sx + Math.cos(w) * r, sy + Math.sin(w) * r); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  function ritaSvampar(ctx, svampar, tagna, bild, kameraX, bredd, t) {
    for (const v of svampar) {
      const x = v.x - kameraX;
      if (x < -80 || x > bredd + 80) continue;
      ctx.globalAlpha = tagna.has(v.id) ? 0.35 : 1;
      ctx.beginPath(); ctx.ellipse(x, v.y - 3, 38, 9, 0, 0, Math.PI * 2);      // i ägarens färg
      ctx.fillStyle = FIGURER[v.nr][1]; ctx.fill();
      ctx.strokeStyle = "#17324d"; ctx.lineWidth = 3; ctx.stroke();
      const s = 80 + Math.sin(t * 5 + v.x) * 3;
      ctx.drawImage(bild, x - s / 2, v.y - s, s, s);
      ctx.globalAlpha = 1;
    }
  }
  function ritaAndra(ctx, andra, bilder, namn, kameraX, bredd, t, alfa = 0.5) {
    for (const a of andra.values()) {
      const x = a.x - kameraX;
      if (x < -80 || x > bredd + 80) continue;
      const vad = a.vad === 1 && Math.floor(t * 8) % 2 ? 0 : a.vad === 4 ? 0 : a.vad;
      ctx.globalAlpha = alfa;
      ctx.save();
      ctx.translate(x, a.y);
      if (a.riktning < 0) ctx.scale(-1, 1);
      ctx.drawImage(bilder(a.nr, BILDER[vad] || "idle"), -48, -96, 96, 96);
      ctx.restore();
      if (a.vad === 3) ritaStjarnor(ctx, x, a.y, t);
      ctx.globalAlpha = Math.min(1, alfa + 0.3);
      if (namn[a.nr]) {
        ctx.font = "800 22px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.lineJoin = "round";
        ctx.lineWidth = 5; ctx.strokeStyle = "rgba(20, 30, 60, 0.85)"; ctx.strokeText(namn[a.nr], x, a.y - 100);
        ctx.fillStyle = FIGURER[a.nr][1]; ctx.fillText(namn[a.nr], x, a.y - 100);
      }
      ctx.globalAlpha = 1;
    }
  }
  return { F, FIGURER, lage, vadGor, kanLagga, fastna, nyaPlatser, flyttaAndra, ritaSvampar, ritaAndra, ritaStjarnor };
})();
