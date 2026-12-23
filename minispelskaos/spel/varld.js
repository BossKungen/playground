// =====================================================================
//  VÄRLDEN I KAPPLÖPNINGEN: banan, hoppen, slemmen och mynten
//  Reglerna för att springa och hoppa är desamma som i Platforms.
//  Mobilen kör världen för sin egen spelare. Den stora skärmen ritar den bara.
//  Hindren ligger i platforms/hinder.js och svamparna i platforms/flera.js.
// =====================================================================
const varld = (function () {
  const V = {
    gravitation: 2200, springFart: 340, hoppKraft: 950, dubbelHoppKraft: 820, maxFallFart: 1100,
    slemFart: 70, frysFart: 45, frysTid: 1.2, osarbarTid: 1.2, taggMynt: 3, ramlaTid: 1.1,
  };
  const RUTA = 64, HOJD = 720;

  // ---------- BILDER ----------
  const BILD = {};
  function hamtaBild(namn, mapp) { const b = new Image(); b.src = mapp + namn + ".png"; BILD[namn] = b; }
  const MARK = ["block", "block_top", "block_top_left", "block_top_right", "block_left", "block_right", "block_center", "horizontal_left", "horizontal_middle", "horizontal_right", "vertical_top", "vertical_middle"].map((n) => "terrain_grass_" + n);
  let hamtat = false;
  function hamta() {
    if (hamtat) return;
    hamtat = true;
    for (const n of [...MARK, "background_color_hills", "background_clouds", "coin_gold", "flag_off", "flag_yellow_a", "flag_yellow_b", "flag_green_a", "flag_green_b", "slime_normal_walk_a", "slime_normal_walk_b", "slime_normal_flat", "frys_walk_a", "frys_walk_b", "bush", "grass", "mushroom_red"]) hamtaBild(n, "../platforms/grafik/");
    for (const [f] of FLERA.FIGURER) for (const t of ["idle", "walk_a", "walk_b", "hit"]) hamtaBild(`character_${f}_${t}`, "grafik/");
  }
  const klara = () => hamtat && Object.values(BILD).every((b) => b.complete);
  const figur = (nr, typ) => BILD[`character_${FLERA.FIGURER[nr][0]}_${typ}`];

  // ---------- BANAN ----------
  function ladda(rader) {
    const kolumner = Math.max(...rader.map((r) => r.length)) + 1, karta = rader.map((r) => r.padEnd(kolumner, " "));
    const b = { karta, kolumner, rader: karta.length, bredd: kolumner * RUTA, ytaY: HOJD - karta.length * RUTA, mynt: [], fiender: [], kontroller: [], dekor: [], mal: null, start: { x: 2 * RUTA, y: 0 } };
    const fri = (k, r) => !arMark(b, k, r) && arMark(b, k, r + 1) && !"^S".includes(karta[r][k]);
    karta.forEach((rad, r) => {
      for (let k = 0; k < kolumner; k++) {
        const t = rad[k], x = k * RUTA + RUTA / 2, botten = b.ytaY + (r + 1) * RUTA;
        if (t === "o") b.mynt.push({ x, y: botten - RUTA / 2, tagen: false });
        if (t === "K") b.kontroller.push({ x, y: botten });
        if (t === "|") b.mal = { x, y: botten };
        if (t === "@") b.start = { x, y: botten };
        if ("bg".includes(t)) b.dekor.push({ bild: t === "b" ? "bush" : "grass", x: k * RUTA, y: botten - RUTA });
        if ("EF".includes(t)) {              // går fram och tillbaka på sin plattform
          let v = k, h = k;
          while (v > 0 && fri(v - 1, r)) v--;
          while (h < kolumner - 1 && fri(h + 1, r)) h++;
          b.fiender.push({ typ: t, y: botten, x0: x, fran: Math.max(v * RUTA + 28, x - 260), till: Math.min((h + 1) * RUTA - 28, x + 260), halvBredd: 25, hojd: t === "E" ? 36 : 50, platt: 0 });
        }
      }
    });
    HINDER.las(b);
    return b;
  }
  function arMark(b, k, r) {
    if (k < 0 || k >= b.kolumner) return true;
    if (r < 0 || r >= b.rader) return false;
    return b.karta[r][k] === "=";
  }
  // Fiendernas plats beror bara på tiden, så att de är på samma ställe för alla
  function fiendeLage(f, t) {
    const vag = f.till - f.fran;
    if (vag <= 0) return { x: f.fran, hoger: false };
    const p = (((f.x0 - f.fran) - t * (f.typ === "E" ? V.slemFart : V.frysFart)) % (2 * vag) + 2 * vag) % (2 * vag);
    return p > vag ? { x: f.fran + 2 * vag - p, hoger: true } : { x: f.fran + p, hoger: false };
  }

  // ---------- SPELAREN ----------
  function nySpelare(b, flagga = -1) {
    const p = b.kontroller[flagga] || b.start;
    return { x: p.x, y: p.y, vx: 0, vy: 0, halvBredd: 22, hojd: 72, paMarken: true, hoppKvar: 1, luftTid: 0, villHoppa: 0, riktning: 1,
      frusen: 0, osarbar: 0, knuff: 0, knuffVx: 0, snurrig: 0, ramlar: 0, gangTid: 0, flagga, mynt: 0, langst: p.x, iMal: false };
  }
  function flytta(b, o, dx, dy) {
    const steg = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 16));
    o.paMarken = false;
    for (let i = 0; i < steg; i++) {
      o.x += dx / steg;
      const topRad = Math.floor((o.y - o.hojd - b.ytaY) / RUTA), bottenRad = Math.floor((o.y - 1 - b.ytaY) / RUTA);
      if (dx) {
        const k = Math.floor((o.x + Math.sign(dx) * (o.halvBredd - 0.01)) / RUTA);
        for (let r = topRad; r <= bottenRad; r++) if (arMark(b, k, r)) { o.x = dx > 0 ? k * RUTA - o.halvBredd : (k + 1) * RUTA + o.halvBredd; break; }
      }
      o.y += dy / steg;
      const vK = Math.floor((o.x - o.halvBredd + 1) / RUTA), hK = Math.floor((o.x + o.halvBredd - 1) / RUTA);
      const r = Math.floor(((dy > 0 ? o.y - 0.01 : o.y - o.hojd) - b.ytaY) / RUTA);
      if (r >= 0) for (let k = vK; k <= hK; k++) if (arMark(b, k, r)) {
        if (dy > 0) { o.y = b.ytaY + r * RUTA; o.paMarken = true; } else o.y = b.ytaY + (r + 1) * RUTA + o.hojd;
        o.vy = 0;
        break;
      }
    }
  }
  const fast = (s) => s.frusen > 0 || s.knuff > 0 || s.snurrig > 0 || s.ramlar > 0 || s.iMal;
  function hoppa(s) { s.villHoppa = 0.12; }                // kommer trycket lite för tidigt hoppar man när man landar
  function forsokHoppa(s) {
    if (fast(s)) return;
    if (s.paMarken || s.luftTid < 0.1) { s.vy = -V.hoppKraft; s.hoppKvar = 1; s.luftTid = 1; } else if (s.hoppKvar > 0) { s.vy = -V.dubbelHoppKraft; s.hoppKvar = 0; } else return;
    s.villHoppa = 0;
  }
  // Ett litet steg framåt i tiden. nar(vad) berättar vad som hände.
  function steg(b, s, dt, t, hall, nar) {
    for (const k of ["osarbar", "frusen", "knuff", "snurrig", "villHoppa"]) if (s[k] > 0) {
      s[k] -= dt;
      if (s[k] <= 0 && (k === "frusen" || k === "snurrig")) s.osarbar = V.osarbarTid;
    }
    for (const f of b.fiender) if (f.platt > 0) f.platt -= dt;
    if (s.ramlar > 0) {                                    // börjar om från senaste flaggan
      s.vy += V.gravitation * dt; s.y += s.vy * dt; s.ramlar -= dt;
      if (s.ramlar <= 0) { const ny = nySpelare(b, s.flagga); Object.assign(s, ny, { mynt: s.mynt, langst: s.langst, osarbar: 1 }); }
      return;
    }
    if (s.villHoppa > 0) forsokHoppa(s);
    s.vx = s.knuff > 0 ? s.knuffVx : fast(s) ? 0 : hall * V.springFart;
    if (s.vx && !(s.knuff > 0)) s.riktning = Math.sign(s.vx);
    s.vy = Math.min(V.maxFallFart, s.vy + V.gravitation * dt);
    const foreY = s.y, ramla = () => { s.ramlar = V.ramlaTid; s.vy = -700; nar("ramlar"); };
    const tappa = () => { s.mynt = Math.max(0, s.mynt - V.taggMynt); s.osarbar = V.osarbarTid; };
    flytta(b, s, s.vx * dt, s.vy * dt);
    HINDER.uppdatera(b, s, foreY, dt, t, { studs() { nar("studs"); }, rasar() {}, bi() { nar("studs"); }, stungen: ramla, tagg() { tappa(); nar("aj"); } });
    if (s.ramlar > 0) return;
    if (s.paMarken) { s.luftTid = 0; s.hoppKvar = 1; if (s.vx) s.gangTid += dt; } else s.luftTid += dt;
    if (s.y - s.hojd > HOJD) { ramla(); s.vy = 0; return; }

    for (const f of b.fiender) {
      if (f.platt > 0) continue;
      const x = fiendeLage(f, t).x;
      if (Math.abs(s.x - x) >= s.halvBredd + f.halvBredd || s.y <= f.y - f.hojd || s.y - s.hojd >= f.y) continue;
      if (f.typ === "E" && s.vy > 0 && foreY <= f.y - f.hojd + 14) { f.platt = 5; s.vy = -650; s.hoppKvar = 1; s.luftTid = 1; nar("studs"); }
      else if (s.osarbar > 0 || s.frusen > 0) continue;
      else if (f.typ === "F") { s.frusen = V.frysTid; nar("frusen"); }
      else { s.knuff = HINDER.H.knuffTid; s.knuffVx = (s.x < x ? -1 : 1) * HINDER.H.knuffFart; s.vy = -480; tappa(); nar("aj"); }
    }
    for (const m of b.mynt) if (!m.tagen && Math.abs(m.x - s.x) < 40 && m.y > s.y - s.hojd - 20 && m.y < s.y + 10) { m.tagen = true; s.mynt++; nar("mynt"); }
    b.kontroller.forEach((k, i) => { if (i > s.flagga && s.x > k.x - 10) { s.flagga = i; nar("flagga"); } });
    s.langst = Math.max(s.langst, s.x);
    if (s.x > b.mal.x - 30) { s.iMal = true; nar("mal"); }
  }

  // ---------- RITA ----------
  function markBild(b, k, r) {
    const upp = r > 0 && b.karta[r - 1][k] === "=", ner = r >= b.rader - 1 || b.karta[r + 1][k] === "=";
    const v = arMark(b, k - 1, r), h = arMark(b, k + 1, r);
    if (!upp && !ner) return BILD["terrain_grass_" + (!v && !h ? "block" : !v ? "horizontal_left" : !h ? "horizontal_right" : "horizontal_middle")];
    if (!v && !h) return BILD["terrain_grass_vertical_" + (upp ? "middle" : "top")];
    return BILD["terrain_grass_block" + (upp ? (!v ? "_left" : !h ? "_right" : "_center") : !v ? "_top_left" : !h ? "_top_right" : "_top")];
  }
  // Ritar banan från kameraX, så brett som bredd. Duken ska vara skalad så att höjden är 720.
  function rita(ctx, b, kameraX, bredd, t, himmel = true) {
    if (himmel) for (const [bild, fart] of [[BILD.background_color_hills, 0.25], [BILD.background_clouds, 0.1]]) {
      for (let x = -((kameraX * fart) % HOJD); x < bredd; x += HOJD) ctx.drawImage(bild, x, 0, HOJD + 1, HOJD);
    }
    const k0 = Math.max(0, Math.floor(kameraX / RUTA) - 1), k1 = Math.min(b.kolumner - 1, Math.ceil((kameraX + bredd) / RUTA));
    for (const d of b.dekor) if (d.x > kameraX - RUTA && d.x < kameraX + bredd) ctx.drawImage(BILD[d.bild], d.x - kameraX, d.y, RUTA, RUTA);
    for (let r = 0; r < b.rader; r++) for (let k = k0; k <= k1; k++) if (b.karta[r][k] === "=") ctx.drawImage(markBild(b, k, r), k * RUTA - kameraX, b.ytaY + r * RUTA, RUTA + 0.6, RUTA + 0.6);
    const ab = Math.floor(t * 4) % 2 ? "b" : "a";
    for (const k of b.kontroller) ctx.drawImage(BILD["flag_yellow_" + ab], k.x - 32 - kameraX, k.y - RUTA, RUTA, RUTA);
    if (b.mal) {
      ctx.drawImage(BILD.flag_off, b.mal.x - 32 - kameraX, b.mal.y - RUTA, RUTA, RUTA);
      ctx.drawImage(BILD["flag_green_" + ab], b.mal.x - 32 - kameraX, b.mal.y - RUTA * 2, RUTA, RUTA);
    }
    HINDER.rita(ctx, b, kameraX, bredd, t);
    for (const m of b.mynt) {
      if (m.tagen || m.x < kameraX - RUTA || m.x > kameraX + bredd + RUTA) continue;
      const w = 60 * Math.max(0.15, Math.abs(Math.cos(t * 3 + m.x * 0.01)));
      ctx.drawImage(BILD.coin_gold, m.x - kameraX - w / 2, m.y - 30, w, 60);
    }
    for (const f of b.fiender) {
      if (f.till < kameraX - 100 || f.fran > kameraX + bredd + 100 || (f.platt > 0 && f.platt < 4.4)) continue;
      const l = fiendeLage(f, t);
      ctx.save();
      ctx.translate(l.x - kameraX, f.y);
      if (l.hoger) ctx.scale(-1, 1);
      ctx.drawImage(BILD[f.platt > 0 ? "slime_normal_flat" : (f.typ === "E" ? "slime_normal_walk_" : "frys_walk_") + ab], -32, -64, 64, 64);
      ctx.restore();
    }
  }
  function ritaSpelare(ctx, s, nr, kameraX, t) {
    if (s.osarbar > 0 && Math.floor(t * 12) % 2) return;
    const typ = fast(s) && !s.iMal ? "hit" : !s.paMarken ? "walk_a" : s.vx ? (Math.floor(s.gangTid * 9) % 2 ? "walk_a" : "walk_b") : "idle";
    ctx.save();
    ctx.translate(s.x - kameraX, s.y);
    if (s.riktning < 0) ctx.scale(-1, 1);
    ctx.drawImage(figur(nr, typ), -48, -96, 96, 96);
    ctx.restore();
    if (s.frusen > 0) { ctx.beginPath(); ctx.arc(s.x - kameraX, s.y - 46, 50, 0, Math.PI * 2); ctx.fillStyle = "rgba(155, 231, 255, 0.55)"; ctx.fill(); }
    if (s.snurrig > 0) FLERA.ritaStjarnor(ctx, s.x - kameraX, s.y, t);
  }
  return { V, RUTA, HOJD, BILD, hamta, klara, figur, ladda, arMark: (b) => (k, r) => arMark(b, k, r), nySpelare, hoppa, steg, fast, rita, ritaSpelare, fiendeLage };
})();
