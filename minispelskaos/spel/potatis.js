// HOT POTATO: spring på någon för att bli av med potatisen innan den smäller.
//
//  Banan ritas med tecken. Alla rader måste vara lika långa (24 tecken).
//    #  vägg     .  golv     ~  brunsås, där går det trögt     1–6  startplatser
const POTATISBANA = [
  "########################",
  "#1.........5..........2#",
  "#..###....~~~~....###..#",
  "#..#................#..#",
  "#......##......##......#",
  "#.~~...#........#...~~.#",
  "#.~~.......##.......~~.#",
  "#.~~...#........#...~~.#",
  "#......##......##......#",
  "#..#................#..#",
  "#..###....~~~~....###..#",
  "#3.........6..........4#",
  "########################",
];
SPELEN.push({
  id: "potatis", minst: 2, namn: "Hot Potato", ikon: "🥔", farg: "#8a4b12",
  regler: ["Har du potatisen? Spring på någon annan så får den potatisen!", "Ingen vet när den smäller, men den tickar snabbare och snabbare. Akta brunsåsen, den är trög. Sist kvar vinner."],
  skapa(spelarna, kaos) {
    const P = INST.potatis, fx = effekter(), start = nedrakning();
    const RUTA = 48, KOL = POTATISBANA[0].length, RAD = POTATISBANA.length, OX = (BREDD - KOL * RUTA) / 2, OY = HOJD - RAD * RUTA - 10, HALV = 16;
    const liv = spelarna.length <= 3 ? P.livVidFa : 1;
    const tecken = (x, y) => (POTATISBANA[Math.floor((y - OY) / RUTA)] || "")[Math.floor((x - OX) / RUTA)] || "#";
    const iVagg = (x, y) => [[-HALV, -HALV], [HALV, -HALV], [-HALV, HALV], [HALV, HALV]].some(([a, b]) => tecken(x + a, y + b) === "#");
    const figurer = spelarna.map((s, i) => {
      const r = POTATISBANA.findIndex((rad) => rad.includes(String(i + 1))), k = POTATISBANA[r].indexOf(String(i + 1));
      return { s, x: OX + (k + 0.5) * RUTA, y: OY + (r + 0.5) * RUTA, hoger: k < 12, liv, ute: 0, small: 0, gang: 0, ror: false, skydd: 0 };
    });
    let klocka = 0, har = null, stubin = 0, hela = 1, tick = 0, paus = 0, flyg = null, slutOm = 0, uteNr = 0;
    const kvar = () => figurer.filter((f) => f.liv > 0);
    const visa = (f) => kaos.visa(f.s, { s: "potatis", har: f === har, liv: f.liv });
    figurer.forEach(visa);

    function ge(till) {
      const fran = har;
      har = till;
      if (fran) { fran.skydd = P.skydd; visa(fran); flyg = { x: fran.x, y: fran.y, u: 0 }; fx.text("Din!", till.x, till.y - 70, "#ffd23f", 34); ljud("kast"); }
      kaos.vibrera(till.s, [120]);
      visa(till);
    }
    function nyPotatis() {
      stubin = hela = slump(...P.stubin); tick = 0; har = null;
      for (const f of figurer) f.skydd = 0;
      ge(valj(kvar()));
      flyg = { x: BREDD / 2, y: 40, u: 0 };
    }
    function spring(f, dt) {
      const [x, y] = kaos.spak(f.s), l = Math.hypot(x, y);
      f.ror = l > 0.2;
      if (!f.ror) return;
      const fart = (f === har ? P.fartMed : P.fart) * (tecken(f.x, f.y + 10) === "~" ? P.sas : 1) * Math.min(1, l / 0.7) / l;
      if (Math.abs(x) > 0.1) f.hoger = x > 0;
      f.gang += dt;
      for (let i = 0; i < 3; i++) {                              // lite i taget, och glid längs väggarna
        const dx = x * fart * dt / 3, dy = y * fart * dt / 3;
        if (!iVagg(f.x + dx, f.y)) f.x += dx;
        if (!iVagg(f.x, f.y + dy)) f.y += dy;
      }
    }
    function small() {
      const f = har;
      har = null; flyg = null; f.liv--; f.small = 1.2;
      ljud("boom"); kaos.vibrera(f.s, [400]);
      fx.stank(f.x, f.y - 30, "#ffb02e", 26, 420); fx.stank(f.x, f.y - 30, "#ff4d3d", 20, 320);
      fx.text("PANG!", f.x, f.y - 80, "#ffd23f", 64);
      if (!f.liv) { f.ute = ++uteNr; kaos.visa(f.s, { s: "klar", rubrik: "Pang!", text: "Du är ute. Heja på någon annan!", farg: "#5a2408" }); }
      else visa(f);
      if (kvar().length <= 1) slutOm = 2.2; else paus = 1.8;
    }
    return {
      handelse() {},
      uppdatera(dt) {
        fx.uppdatera(dt);
        if (start.pagar) { start.tick(dt); return; }
        klocka += dt;
        for (const f of figurer) { f.small = Math.max(0, f.small - dt); f.skydd = Math.max(0, f.skydd - dt); }
        if (slutOm) {
          if (slutOm !== Infinity && (slutOm -= dt) <= 0) {
            slutOm = Infinity;
            kaos.slut(figurer.map((f) => ({ s: f.s, varde: f.ute || 99, text: f.ute ? "Smällde" : "Sist kvar!" })));
          }
          return;
        }
        const k = kvar();
        if (k.length <= 1) { slutOm = 1; return; }
        for (const f of k) if (!f.small) spring(f, dt);
        if (paus > 0) { if ((paus -= dt) <= 0) nyPotatis(); return; }
        if (!har) { nyPotatis(); return; }
        stubin -= dt; tick -= dt;
        if (flyg && (flyg.u += dt / 0.2) >= 1) flyg = null;
        if (tick <= 0) { tick = 0.12 + 0.5 * Math.max(0, stubin / hela); ljud("tick"); }
        if (stubin <= 0) { small(); return; }
        // den man precis fick potatisen av går inte att ta på en liten stund
        const nara = k.find((f) => f !== har && !f.skydd && Math.hypot(f.x - har.x, f.y - har.y) < 44);
        if (nara) ge(nara);
      },
      rita() {
        rit.bakgrund("#8a4b12");
        for (let r = 0; r < RAD; r++) for (let c = 0; c < KOL; c++) {
          const x = OX + c * RUTA, y = OY + r * RUTA, t = POTATISBANA[r][c];
          ctx.fillStyle = (r + c) % 2 ? "#f3e3c3" : "#e8d3a9"; ctx.fillRect(x, y, RUTA, RUTA);
          if (t === "~") { rit.ruta(x - 2, y - 2, RUTA + 4, RUTA + 4, 16, "#7a4a21"); rit.cirkel(x + 16, y + 16, 5, "#99632f"); }
        }
        for (let r = 0; r < RAD; r++) for (let c = 0; c < KOL; c++) if (POTATISBANA[r][c] === "#") {
          const x = OX + c * RUTA, y = OY + r * RUTA;
          rit.ruta(x + 1, y + 7, RUTA - 2, RUTA - 7, 7, "#6b2f1c"); rit.ruta(x + 1, y - 3, RUTA - 2, RUTA - 6, 7, "#c0583a");
        }
        const oro = har ? 1 - stubin / hela : 0;
        for (const f of [...figurer].sort((a, b) => a.y - b.y)) {
          if (!f.liv && !f.small) continue;
          const har_ = f === har, skak = har_ ? Math.sin(klocka * 50) * 3 * oro : 0;
          if (har_) rit.cirkel(f.x, f.y, 44 + Math.sin(klocka * 12) * 4, "rgba(255,70,30,.45)");
          ctx.fillStyle = "rgba(60,30,5,.3)"; ctx.beginPath(); ctx.ellipse(f.x, f.y + 20, 19, 7, 0, 0, 7); ctx.fill();
          rit.figur(f.s, f.x + skak, f.y + 24, 78, f.small ? "hit" : f.ror ? (Math.floor(f.gang * 9) % 2 ? "walk_a" : "walk_b") : "idle", !f.hoger);
          rit.kanttext(f.s.namn, f.x, f.y + 46, 18, FARGER[f.s.nr].farg);
        }
        if (har) {
          let x = har.x, y = har.y - 72;
          if (flyg) { const u = Math.min(1, flyg.u); x = flyg.x + (x - flyg.x) * u; y = flyg.y + (y - flyg.y) * u - Math.sin(u * Math.PI) * 40; }
          potatis(x, y, 0.72 + oro * 0.3 + Math.sin(klocka * (8 + oro * 30)) * 0.05, oro);
        }
        fx.rita();
        const steg = 1040 / figurer.length;                       // allas liv överst
        figurer.forEach((f, i) => {
          ctx.globalAlpha = f.liv ? 1 : 0.35;
          rit.figur(f.s, 100 + i * steg, 78, 66, f.liv ? "front" : "hit");
          rit.kanttext(f.liv ? "❤".repeat(f.liv) : "Ute", 140 + i * steg, 60, 28, f.liv ? "#ff6b7d" : "#fff", "left");
          ctx.globalAlpha = 1;
        });
        start.rita();
        if (slutOm) rit.kanttext((kvar()[0] ? kvar()[0].s.namn : "Ingen") + " klarade sig!", BREDD / 2, 420, 84, "#ffd23f");
      },
      test: { get har() { return har; }, figurer },
    };
    function potatis(x, y, st, oro) {
      ctx.save(); ctx.translate(x, y); ctx.scale(st, st); ctx.rotate(Math.sin(klocka * 9) * 0.15);
      ctx.fillStyle = `rgb(${190 + oro * 60}, ${135 - oro * 75}, ${70 - oro * 30})`; ctx.strokeStyle = "#5a3010"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 40, 29, 0.25, 0, 7); ctx.fill(); ctx.stroke();
      for (const [a, b] of [[-20, -8], [8, 14], [22, -6], [-6, 16]]) rit.cirkel(a, b, 3, "rgba(80,40,10,.5)");
      for (const s of [-1, 1]) { rit.cirkel(s * 11, -5, 7, "#fff"); rit.cirkel(s * 11 + 1, -4, 3.5, "#1b1030"); }
      ctx.strokeStyle = "#1b1030"; ctx.beginPath(); ctx.ellipse(0, 10, 6, 3 + oro * 5, 0, 0, 7); ctx.stroke();
      for (let i = 0; i < 3; i++) { const s = (klocka * 1.3 + i / 3) % 1; rit.cirkel(-18 + i * 18 + Math.sin(s * 6) * 5, -30 - s * 34, 6 * (1 - s), "rgba(255,255,255,.7)"); }
      ctx.restore();
    }
  },
});
