// =====================================================================
//  HINDREN: rasande plattor, studsmattor, rörliga plattformar, taggar och bin
//  Används både i Platforms och i Kapplöpningen i Minispelskaos.
//
//  Tecknen i banorna:
//    x       rasande platta (skakar när man landar, och faller sedan)
//    S       studsmatta (hoppa eller gå på den för att flyga högt)
//    <   >   en rörlig plattform åker fram och tillbaka mellan < och >
//    ^       taggar
//    B       flygande bi (landa ovanpå för att studsa långt)
// =====================================================================
const HINDER = (function () {
  // ---------- INSTÄLLNINGAR ----------
  const H = {
    skakTid: 0.5,          // sekunder en platta skakar innan den faller
    borta: 3,              // sekunder innan den kommer tillbaka
    studsKraft: 1550,      // hur högt studsmattan skickar en
    biStuds: 1100,         // hur högt man studsar på ett bi
    biHojd: 44,            // hur mycket biet guppar upp och ner
    plattformFart: 150,    // den rörliga plattformens fart
    plattformBredd: 170,
    knuffFart: 330,        // hur hårt taggarna kastar en bakåt
    knuffTid: 0.4,
  };
  const RUTA = 64;

  // Läser hindren ur banans karta
  function las(b) {
    const h = b.hinder = { plattor: [], mattor: [], plattformar: [], taggar: [], bin: [] };
    b.karta.forEach((rad, r) => {
      for (let k = 0; k < rad.length; k++) {
        const x = k * RUTA + RUTA / 2, topp = b.ytaY + r * RUTA, botten = topp + RUTA;
        if (rad[k] === "x") h.plattor.push({ x, y: topp, tid: 0 });
        if (rad[k] === "S") h.mattor.push({ x, y: botten, tryckt: 0 });
        if (rad[k] === "^") h.taggar.push({ x, y: botten });
        if (rad[k] === "B") h.bin.push({ x, y0: topp + RUTA / 2, fas: k * 0.7, vila: 0 });
        if (rad[k] === "<") {
          const slut = rad.indexOf(">", k);
          if (slut > k) h.plattformar.push({ fran: k * RUTA + H.plattformBredd / 2, till: Math.max(k * RUTA + H.plattformBredd / 2, (slut + 1) * RUTA - H.plattformBredd / 2), y: topp });
        }
      }
    });
  }

  // Var plattformar och bin är beror bara på tiden, så de är på samma ställe på alla skärmar
  function plattformX(p, t) {
    const vag = p.till - p.fran;
    if (vag <= 0) return p.fran;
    return p.fran + vag * (0.5 - 0.5 * Math.cos(Math.PI * t * H.plattformFart / vag));
  }
  const biY = (b, t) => b.y0 + Math.sin(t * 2.4 + b.fas) * H.biHojd;
  const plattaFinns = (p) => p.tid < H.skakTid;

  // Körs efter att spelaren har flyttats. foreY är var fötterna var innan.
  // nar innehåller det som ska hända: nar.studs(), nar.rasar(), nar.bi(), nar.tagg(), nar.stungen()
  function uppdatera(b, s, foreY, dt, t, nar) {
    const h = b.hinder;
    const over = (x, halv) => Math.abs(s.x - x) < s.halvBredd + halv;
    const landar = (topp) => s.vy >= 0 && foreY <= topp + 4 && s.y >= topp;
    const sta = (topp) => { s.y = topp; s.vy = 0; s.paMarken = true; };

    for (const p of h.plattor) {
      if (p.tid > 0) { p.tid += dt; if (p.tid > H.skakTid + H.borta) p.tid = 0; }
      if (plattaFinns(p) && over(p.x, RUTA / 2 - 4) && landar(p.y)) {
        sta(p.y);
        if (!p.tid) { p.tid = 0.001; nar.rasar(); }
      }
    }
    for (const p of h.plattformar) {
      const x = plattformX(p, t);
      if (over(x, H.plattformBredd / 2 - 8) && landar(p.y)) { sta(p.y); s.x += x - plattformX(p, t - dt); }      // åk med
    }
    for (const m of h.mattor) {
      if (m.tryckt > 0) m.tryckt -= dt;
      const landarPa = s.vy > 0 && foreY <= m.y - 30 && s.y >= m.y - 40;
      const garPa = s.paMarken && s.y > m.y - 40 && s.y <= m.y;       // man studsar även om man bara går på den
      if (over(m.x, 18) && (landarPa || garPa)) {
        s.y = m.y - 40; s.vy = -H.studsKraft; s.paMarken = false; s.hoppKvar = 1; s.luftTid = 1;
        m.tryckt = 0.25;
        nar.studs();
      }
    }
    for (const f of h.bin) {
      if (f.vila > 0) { f.vila -= dt; continue; }
      const y = biY(f, t);
      if (!over(f.x, 26) || s.y < y - 24 || s.y - s.hojd > y + 20) continue;
      if (s.vy > 0 && foreY <= y + 6) {
        s.vy = -H.biStuds; s.paMarken = false; s.hoppKvar = 1; s.luftTid = 1;
        f.vila = 0.5;
        nar.bi();
      } else if (!(s.osarbar > 0)) { nar.stungen(); return; }
    }
    if (!(s.osarbar > 0)) for (const g of h.taggar) {
      if (over(g.x, 18) && s.y > g.y - 30 && s.y - s.hojd < g.y) {
        s.knuff = H.knuffTid;
        s.knuffVx = (s.vx > 0 || (s.vx === 0 && s.x < g.x) ? -1 : 1) * H.knuffFart;
        s.vy = -480; s.paMarken = false;
        nar.tagg();
        return;
      }
    }
  }

  // ---------- RITA ----------
  function rita(ctx, b, kameraX, bredd, t) {
    const h = b.hinder, syns = (x) => x > kameraX - 200 && x < kameraX + bredd + 200;
    ctx.save();
    ctx.lineJoin = "round";
    for (const p of h.plattformar) {
      if (p.till + 100 < kameraX || p.fran - 100 > kameraX + bredd) continue;
      ctx.strokeStyle = "rgba(61, 38, 112, 0.35)"; ctx.lineWidth = 4; ctx.setLineDash([4, 12]);
      ctx.beginPath(); ctx.moveTo(p.fran - kameraX, p.y + 13); ctx.lineTo(p.till - kameraX, p.y + 13); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.roundRect(plattformX(p, t) - H.plattformBredd / 2 - kameraX, p.y, H.plattformBredd, 26, 10);
      ctx.fillStyle = "#8b5bd6"; ctx.fill();
      ctx.strokeStyle = "#3d2670"; ctx.lineWidth = 3; ctx.stroke();
    }
    for (const p of h.plattor) {
      if (!syns(p.x)) continue;
      const faller = p.tid - H.skakTid;
      if (faller > 0.8 && p.tid < H.skakTid + H.borta - 0.4) continue;
      const tillbaka = faller > 0.8;
      const x = p.x - kameraX + (p.tid > 0 && faller < 0 ? Math.sin(p.tid * 70) * 3 : 0);
      const y = p.y + (faller > 0 && !tillbaka ? 1100 * faller * faller : 0);
      ctx.globalAlpha = tillbaka ? 0.35 : 1;
      ctx.beginPath(); ctx.roundRect(x - 30, y, 60, 32, 6);
      ctx.fillStyle = "#d9a066"; ctx.fill();
      ctx.strokeStyle = "#6b4423"; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x + 2, y + 12); ctx.lineTo(x - 5, y + 20); ctx.lineTo(x + 7, y + 32); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (const m of h.mattor) {
      if (!syns(m.x)) continue;
      const x = m.x - kameraX, hojd = m.tryckt > 0.12 ? 18 : 30;
      ctx.fillStyle = "#3c4a5c"; ctx.fillRect(x - 28, m.y - 8, 56, 8);
      ctx.strokeStyle = "#8593a5"; ctx.lineWidth = 5;
      ctx.beginPath();
      for (let i = 0; i <= 5; i++) ctx[i ? "lineTo" : "moveTo"](x + (i % 2 ? 15 : -15), m.y - 8 - i * (hojd - 8) / 5);
      ctx.stroke();
      ctx.beginPath(); ctx.roundRect(x - 32, m.y - hojd - 12, 64, 14, 7);
      ctx.fillStyle = "#ff4d5e"; ctx.fill();
    }
    ctx.lineWidth = 3;
    for (const g of h.taggar) {
      if (!syns(g.x)) continue;
      for (const d of [-32, 0]) {
        const x = g.x - kameraX + d;
        ctx.beginPath(); ctx.moveTo(x + 1, g.y); ctx.lineTo(x + 16, g.y - 40); ctx.lineTo(x + 31, g.y); ctx.closePath();
        ctx.fillStyle = "#d3dce6"; ctx.fill();
        ctx.strokeStyle = "#3c4a5c"; ctx.stroke();
      }
    }
    for (const f of h.bin) {
      if (!syns(f.x)) continue;
      ctx.save();
      ctx.translate(f.x - kameraX, biY(f, t) + (f.vila > 0 ? 14 : 0));
      ctx.strokeStyle = "#3c4a5c"; ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      const slag = Math.sin(t * 40) * 6;
      for (const v of [-12, 10]) { ctx.beginPath(); ctx.ellipse(v, -26, 11, 17 + slag, v / 50, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(0, 0, 32, 23, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#ffc928"; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = "#3c4a5c"; ctx.fillRect(-2, -30, 9, 60); ctx.fillRect(16, -30, 9, 60); ctx.restore();
      ctx.stroke();
      ctx.beginPath(); ctx.arc(-18, -5, 4, 0, Math.PI * 2); ctx.fillStyle = "#17324d"; ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  return { H, las, uppdatera, rita, biY, plattformX };
})();
