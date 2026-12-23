// SNÖBOLLSKRIGET: plocka mynt och träffa de andra med snöbollar.
SPELEN.push({
  id: "sno", namn: "Snöbollskriget", ikon: "☃️", farg: "#27508c",
  regler: ["Plocka mynt: 1 poäng. Träffa någon med en snöboll: 2 poäng.", "Den som blir träffad tappar mynt som andra kan ta!"],
  skapa(spelarna, kaos) {
    const S = INST.snoboll;
    const RUTA = 48, KOLUMNER = ARENA[0].length, RADER = ARENA.length;
    const OX = (BREDD - KOLUMNER * RUTA) / 2, OY = HOJD - RADER * RUTA - 12, HALV = 15;
    let tid = 0, kvar = S.speltid, nedrakning = 3, slutOm = 0;
    let mynt = [], bollar = [], prickar = [], texter = [];

    // ---------- arenan ----------
    const arVagg = (k, r) => r < 0 || r >= RADER || k < 0 || k >= KOLUMNER || ARENA[r][k] === "#";
    function iVagg(x, y, h) {
      const k0 = Math.floor((x - h - OX) / RUTA), k1 = Math.floor((x + h - OX) / RUTA);
      const r0 = Math.floor((y - h - OY) / RUTA), r1 = Math.floor((y + h - OY) / RUTA);
      for (let r = r0; r <= r1; r++) for (let k = k0; k <= k1; k++) if (arVagg(k, r)) return true;
      return false;
    }
    function flytta(o, dx, dy, h = HALV) {              // lite i taget, och stannar mot väggar
      const steg = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
      for (let i = 0; i < steg; i++) {
        o.x += dx / steg; if (iVagg(o.x, o.y, h)) o.x -= dx / steg;
        o.y += dy / steg; if (iVagg(o.x, o.y, h)) o.y -= dy / steg;
      }
    }
    const mitten = (k, r) => ({ x: OX + (k + 0.5) * RUTA, y: OY + (r + 0.5) * RUTA });
    function slumpPlats() {
      for (let n = 0; n < 400; n++) {
        const k = Math.floor(Math.random() * KOLUMNER), r = Math.floor(Math.random() * RADER), p = mitten(k, r);
        if (arVagg(k, r)) continue;
        const nara = (lista, d) => lista.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < d);
        if (n < 300 && (nara(figurer, 120) || nara(mynt, 60))) continue;
        return p;
      }
      return mitten(1, 1);
    }

    const figurer = spelarna.map((s, i) => {
      const r = ARENA.findIndex((rad) => rad.includes(String(i + 1)));
      const k = ARENA[r].indexOf(String(i + 1));
      return { s, ...mitten(k, r), riktning: { x: k < 12 ? 1 : -1, y: 0 }, hoger: k < 12, poang: 0, yr: 0, skydd: 0, kastKlar: 0, gang: 0, ror: false };
    });
    while (mynt.length < S.antalMynt) mynt.push({ ...slumpPlats(), fast: true });

    const slut = kaos.nu() + (nedrakning + S.speltid) * 1000;
    const visa = (f) => kaos.visa(f.s, { s: "sno", p: f.poang, yr: f.yr > 0, slut, paus: S.kastPaus });
    figurer.forEach(visa);

    function stank(x, y, farg, antal, fart) {
      for (let i = 0; i < antal; i++) prickar.push({ x, y, vx: slump(-fart, fart), vy: slump(-fart, fart), tid: slump(0.2, 0.45), farg });
    }
    function kasta(f) {
      if (nedrakning > 0 || slutOm || f.yr > 0 || tid < f.kastKlar - 0.12) return;
      f.kastKlar = tid + S.kastPaus;
      const r = f.riktning;
      bollar.push({ x: f.x + r.x * 18, y: f.y + r.y * 18, vx: r.x * S.snobollFart, vy: r.y * S.snobollFart, av: f });
      ljud("kast");
    }
    function traffad(f, av) {
      f.yr = S.yrTid;
      av.poang += S.traff;
      const tappar = Math.min(f.poang, S.tappar);
      f.poang -= tappar;
      for (let i = 0; i < tappar; i++) {
        const m = { x: f.x, y: f.y, tid: S.losTid, skydd: 0.7, agare: f }, v = slump(0, Math.PI * 2);
        flytta(m, Math.cos(v) * slump(50, 100), Math.sin(v) * slump(50, 100));
        mynt.push(m);
      }
      texter.push({ t: "+" + S.traff, x: av.x, y: av.y - 58, tid: 1, farg: "#fff" });
      if (tappar) texter.push({ t: "−" + tappar, x: f.x, y: f.y - 58, tid: 1, farg: "#ffb0b8" });
      stank(f.x, f.y - 10, "#fff", 16, 260);
      ljud("traff");
      kaos.vibrera(f.s, [250]);
      visa(f); visa(av);
    }

    function spring(f, dt) {
      if (f.yr > 0) { f.yr -= dt; f.ror = false; if (f.yr <= 0) { f.skydd = S.skyddTid; visa(f); } return; }
      if (f.skydd > 0) f.skydd -= dt;
      let [x, y] = kaos.spak(f.s);
      // bara fyra riktningar: den man drar mest åt vinner
      if (Math.abs(x) >= Math.abs(y)) y = 0; else x = 0;
      f.ror = Math.abs(x) + Math.abs(y) > 0.2;
      if (!f.ror) return;
      x = Math.sign(x); y = Math.sign(y);
      f.riktning = { x, y };
      if (x) f.hoger = x > 0;
      f.gang += dt;
      flytta(f, x * S.fart * dt, y * S.fart * dt);
      // glid mot mitten av gången, så att det är lätt att svänga in
      const h = S.fart * 0.6 * dt;
      if (x) flytta(f, 0, klamp(OY + (Math.floor((f.y - OY) / RUTA) + 0.5) * RUTA - f.y, -h, h));
      else flytta(f, klamp(OX + (Math.floor((f.x - OX) / RUTA) + 0.5) * RUTA - f.x, -h, h), 0);
    }

    return {
      handelse(s, m) { if (m.t === "kasta") { const f = figurer.find((g) => g.s === s); if (f) kasta(f); } },
      uppdatera(dt) {
        tid += dt;
        for (const p of prickar) { p.x += p.vx * dt; p.y += p.vy * dt; p.tid -= dt; }
        for (const t of texter) { t.y -= 40 * dt; t.tid -= dt; }
        prickar = prickar.filter((p) => p.tid > 0);
        texter = texter.filter((t) => t.tid > 0);
        if (slutOm) {
          if (slutOm !== Infinity && (slutOm -= dt) <= 0) { slutOm = Infinity; kaos.slut(figurer.map((f) => ({ s: f.s, varde: f.poang, text: f.poang + " p" }))); }
          return;
        }
        if (nedrakning > 0) {
          const fore = Math.ceil(nedrakning);
          nedrakning -= dt;
          if (Math.ceil(nedrakning) !== fore) ljud(nedrakning > 0 ? "tick" : "start");
          return;
        }
        const forut = Math.ceil(kvar);
        kvar -= dt;
        if (kvar < 5 && Math.ceil(kvar) !== forut && kvar > 0) ljud("tick");
        if (kvar <= 0) {
          kvar = 0; slutOm = 1.8; ljud("start");
          for (const f of figurer) { f.ror = false; kaos.visa(f.s, { s: "klar", rubrik: "Slut!", text: "Du fick " + f.poang + " poäng." }); }
          return;
        }

        for (const f of figurer) spring(f, dt);
        for (let i = 0; i < figurer.length; i++) for (let j = i + 1; j < figurer.length; j++) {     // knuffas isär
          const a = figurer[i], b = figurer[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01;
          if (d < 34) { const t = (34 - d) / 2; flytta(a, -dx / d * t, -dy / d * t); flytta(b, dx / d * t, dy / d * t); }
        }
        bollar = bollar.filter((b) => {
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (iVagg(b.x, b.y, 4)) { stank(b.x, b.y, "#fff", 8, 160); return false; }
          const f = figurer.find((g) => g !== b.av && Math.hypot(g.x - b.x, g.y - b.y) < 26);
          if (!f) return true;
          if (f.yr <= 0 && f.skydd <= 0) traffad(f, b.av); else stank(b.x, b.y, "#fff", 8, 160);
          return false;
        });
        mynt = mynt.filter((m) => {
          if (!m.fast) { m.tid -= dt; m.skydd -= dt; if (m.tid <= 0) return false; }
          const f = figurer.find((g) => g.yr <= 0 && !(m.agare === g && m.skydd > 0) && Math.hypot(g.x - m.x, g.y - m.y) < 32);
          if (!f) return true;
          f.poang += S.mynt;
          visa(f);
          ljud("mynt");
          kaos.vibrera(f.s, [30]);
          stank(m.x, m.y, "#ffd23f", 6, 140);
          if (m.fast) { Object.assign(m, slumpPlats()); return true; }
          return false;
        });
      },
      rita() {
        rit.bakgrund("#27508c");
        rit.ruta(OX, OY, KOLUMNER * RUTA, RADER * RUTA, 14, "#dcebf7");
        for (let r = 0; r < RADER; r++) for (let k = 0; k < KOLUMNER; k++) {
          const x = OX + k * RUTA, y = OY + r * RUTA;
          if (arVagg(k, r)) {
            rit.ruta(x + 1, y + 6, RUTA - 2, RUTA - 6, 10, "#5f93c9");
            rit.ruta(x + 1, y + 1, RUTA - 2, RUTA - 12, 10, "#a9cdec");
          } else if ((r + k) % 2) { ctx.fillStyle = "#d2e4f3"; ctx.fillRect(x, y, RUTA, RUTA); }
        }
        for (const m of mynt) {
          if (!m.fast && m.tid < 2 && Math.floor(tid * 10) % 2) continue;       // blinkar innan de försvinner
          const b = 40 * Math.max(0.2, Math.abs(Math.cos(tid * 3 + m.x)));
          ctx.drawImage(BILD.coin_gold, m.x - b / 2, m.y - 20, b, 40);
        }
        for (const f of [...figurer].sort((a, b) => a.y - b.y)) {
          ctx.beginPath(); ctx.ellipse(f.x, f.y + 17, 17, 6, 0, 0, Math.PI * 2); ctx.fillStyle = "rgba(20,50,90,.3)"; ctx.fill();
          if (!(f.skydd > 0 && Math.floor(tid * 12) % 2)) rit.figur(f.s, f.x, f.y + 19, 64, f.yr > 0 ? "hit" : f.ror ? (Math.floor(f.gang * 8) % 2 ? "walk_a" : "walk_b") : "idle", !f.hoger);
          if (f.yr > 0) for (let i = 0; i < 3; i++) ctx.drawImage(BILD.star, f.x + Math.cos(tid * 6 + i * 2.1) * 22 - 9, f.y - 44 + Math.sin(tid * 6 + i * 2.1) * 5, 18, 18);
          rit.kanttext(f.s.namn, f.x, f.y - 46, 17, FARGER[f.s.nr].farg);
        }
        for (const b of bollar) { rit.cirkel(b.x, b.y, 11, "#7fa9d4"); rit.cirkel(b.x, b.y, 9, "#fff"); }
        for (const p of prickar) { ctx.globalAlpha = Math.min(1, p.tid * 4); rit.cirkel(p.x, p.y, 4, p.farg); }
        for (const t of texter) { ctx.globalAlpha = Math.min(1, t.tid * 2); rit.kanttext(t.t, t.x, t.y, 28, t.farg); }
        ctx.globalAlpha = 1;
        const steg = 960 / figurer.length;
        figurer.forEach((f, i) => {
          rit.figur(f.s, OX + 26 + i * steg, 72, 62);
          rit.text(String(f.poang), OX + 58 + i * steg, 64, 38, FARGER[f.s.nr].farg, "left");
        });
        rit.text(String(Math.ceil(kvar)), BREDD - OX, 66, 52, kvar < 6 ? "#ffb0b8" : "#fff", "right");
        if (nedrakning > 0) rit.kanttext(String(Math.ceil(nedrakning)), BREDD / 2, 440, 200, "#ffd23f");
        if (slutOm) rit.kanttext("Slut!", BREDD / 2, 430, 150, "#ffd23f");
      },
    };
  },
});
