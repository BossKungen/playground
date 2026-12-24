// LOG DODGE: hoppa över stockar på marken och ducka för dem som flyger. En träff och du är ute.
SPELEN.push({
  id: "stockar", namn: "Log Dodge", ikon: "🪵", farg: "#2e6b3f",
  regler: ["Rullar stocken på marken: HOPPA! Flyger den i huvudhöjd: DUCKA! Tryck när den är i den ljusa zonen.", "Det går snabbare och snabbare. En träff och du är ute. Sist kvar vinner."],
  skapa(spelarna, kaos) {
    const L = INST.stockar, fx = effekter(), start = nedrakning();
    const VANTA = 0.15;                       // döm lite efter stocken, så att trycken hinner fram från mobilen
    // Allt ses från sidan. Alla har var sin rad, och samma stock kommer till alla samtidigt.
    const TOPP = 92, HOG = (HOJD - TOPP) / spelarna.length, STOR = Math.min(150, HOG * 0.72), PX = 250;
    const figurer = spelarna.map((s, i) => ({ s, mark: TOPP + (i + 1) * HOG - HOG * 0.12, gjort: [], ute: 0, uteTid: 0 }));
    let klocka = 0, stockar = [], antal = 0, nasta = 0.4, rad = 0, forra = "", slutOm = 0;
    for (const f of figurer) kaos.visa(f.s, { s: "stock" });

    function nyStock() {
      let typ = Math.random() < 0.5 ? "lag" : "hog";
      if (typ === forra && ++rad >= 3) typ = typ === "lag" ? "hog" : "lag";       // aldrig fler än tre likadana i rad
      if (typ !== forra) { rad = 0; forra = typ; }
      const resa = Math.max(L.resaMinst, L.resa * Math.pow(0.975, antal));
      stockar.push({ typ, nr: ++antal, resa, fram: klocka + resa, domd: false });
      nasta = Math.max(L.mellanMinst, L.mellan * Math.pow(L.snabbare, antal));
    }
    function dom(st) {
      st.domd = true;
      let nagon = false;
      for (const f of figurer) {
        if (f.ute) continue;
        const ratt = st.typ === "lag" ? "hopp" : "duck";
        if (f.gjort.some((g) => g.typ === ratt && g.tid <= st.fram + 0.05 && g.tid + L.aktion >= st.fram - 0.03)) continue;
        f.ute = st.nr; f.uteTid = klocka; nagon = true;
        fx.stank(PX, f.mark - STOR * 0.5, "#ffd23f", 14, 260);
        fx.text("AJ!", PX + 90, f.mark - STOR * 0.6, "#ff8b8b", 44);
        kaos.vibrera(f.s, [250]);
        kaos.visa(f.s, { s: "klar", rubrik: "Träffad!", text: st.typ === "lag" ? "Den skulle du ha hoppat över." : "Den skulle du ha duckat för.", farg: "#7a2c12" });
      }
      if (nagon) ljud("traff");
      const kvar = figurer.filter((f) => !f.ute).length;
      if (!kvar || (kvar === 1 && spelarna.length > 1) || st.nr >= L.antal) slutOm = 1.8;
    }
    return {
      handelse(s, m) {
        const f = figurer.find((g) => g.s === s);
        if (!f || f.ute || start.pagar || slutOm || (m.typ !== "hopp" && m.typ !== "duck")) return;
        let t = klocka - klamp((kaos.nu() - (Number(m.v) || 0)) / 1000, 0, 0.4);       // när man tryckte på riktigt
        const sist = f.gjort[f.gjort.length - 1];
        if (sist && t < sist.tid + L.aktion) { if (sist.tid + L.aktion - t > 0.15) return; t = sist.tid + L.aktion; }
        f.gjort.push({ typ: m.typ, tid: t });
        if (f.gjort.length > 4) f.gjort.shift();
        ljud(m.typ === "hopp" ? "hopp" : "duck");
      },
      uppdatera(dt) {
        fx.uppdatera(dt);
        if (start.pagar) { start.tick(dt); return; }
        klocka += dt;
        if (slutOm) {
          if (slutOm !== Infinity && (slutOm -= dt) <= 0) {
            slutOm = Infinity;
            kaos.slut(figurer.map((f) => ({ s: f.s, varde: f.ute || antal + 1, text: f.ute ? f.ute - 1 + " stockar" : "Sist kvar!" })));
          }
          return;
        }
        if (antal < L.antal && (nasta -= dt) <= 0) nyStock();
        for (const st of stockar) if (!st.domd && klocka >= st.fram + VANTA) { dom(st); if (slutOm) break; }
        stockar = stockar.filter((st) => klocka < st.fram + 0.6);
      },
      rita() {
        rit.bakgrund("#8fd3ee");
        const nasta = stockar.find((st) => st.fram > klocka);
        const zon = nasta ? (BREDD + 60 - PX) / nasta.resa * L.aktion * 0.85 : 0;      // så långt fram kan man trycka
        figurer.forEach((f, i) => {
          const y = TOPP + i * HOG, kvar = !f.ute;
          ctx.fillStyle = i % 2 ? "#a5dcf2" : "#93d5ef"; ctx.fillRect(0, y, BREDD, HOG);
          for (let k = 0; k < 9; k++) rit.cirkel(k * 165 + (i % 2) * 80, f.mark + 6, STOR * 0.3, "#7cc48a");         // buskar
          if (kvar && zon) { ctx.fillStyle = "rgba(255,255,255,.38)"; ctx.fillRect(PX, y, zon, f.mark - y); }
          ctx.fillStyle = "#4f9a4a"; ctx.fillRect(0, f.mark, BREDD, y + HOG - f.mark);
          ctx.fillStyle = "#3b7d38"; ctx.fillRect(0, y + HOG - 4, BREDD, 4);

          const g = f.gjort.find((a) => klocka >= a.tid && klocka < a.tid + L.aktion), u = g ? (klocka - g.tid) / L.aktion : 0;
          const hopp = g && g.typ === "hopp" ? Math.sin(u * Math.PI) * STOR * 0.62 : 0, duck = g && g.typ === "duck";
          ctx.fillStyle = "rgba(20,50,20,.3)"; ctx.beginPath(); ctx.ellipse(PX, f.mark + 3, STOR * 0.3 * (1 - hopp / STOR / 2), STOR * 0.06, 0, 0, 7); ctx.fill();
          ctx.save(); ctx.translate(PX, f.mark + 4 - hopp);
          if (f.ute) { ctx.globalAlpha = 0.5; ctx.rotate(-Math.min(1.45, (klocka - f.uteTid) * 7)); }
          if (duck) ctx.scale(1.2, 0.48);
          rit.figur(f.s, 0, 0, STOR, f.ute ? "hit" : "front");
          ctx.restore(); ctx.globalAlpha = 1;

          if (kvar || klocka - f.uteTid < 0.4) for (const st of stockar) {
            const lag = st.typ === "lag", r = STOR * 0.2;
            const x = PX + (st.fram - klocka) / st.resa * (BREDD + 60 - PX), sy = lag ? f.mark - r : f.mark - STOR * 0.76;
            if (lag) { ctx.fillStyle = "rgba(20,50,20,.3)"; ctx.fillRect(x - r, f.mark, r * 2, 5); }
            else { ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 3; for (const d of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(x + r * 1.4, sy + d * r); ctx.lineTo(x + r * 3, sy + d * r); ctx.stroke(); } }
            ctx.save(); ctx.translate(x, sy); ctx.rotate(-klocka * (lag ? 9 : 16));
            rit.cirkel(0, 0, r, lag ? "#6b3f1a" : "#b83a16"); rit.cirkel(0, 0, r * 0.78, lag ? "#d9a566" : "#ffb27a");
            ctx.strokeStyle = lag ? "#a8713a" : "#e0672c"; ctx.lineWidth = Math.max(2, r * 0.1);
            for (const k of [0.52, 0.26]) { ctx.beginPath(); ctx.arc(0, 0, r * k, 0, 5.4); ctx.stroke(); }
            ctx.restore();
          }
          rit.kanttext(f.s.namn, 20, y + Math.min(34, HOG * 0.4), Math.min(28, HOG * 0.26), FARGER[f.s.nr].farg, "left");
          if (f.ute) rit.kanttext("Ute efter " + (f.ute - 1), BREDD / 2, y + HOG * 0.55, Math.min(44, HOG * 0.4), "#fff");
        });
        ctx.fillStyle = "#2e6b3f"; ctx.fillRect(0, 0, BREDD, TOPP);
        rit.kanttext("Stock " + antal, 30, 62, 44, "#fff", "left");
        rit.kanttext("⬆ på marken   ⬇ i luften", BREDD / 2, 60, 32, "#fff");
        rit.kanttext(figurer.filter((f) => !f.ute).length + " kvar", BREDD - 30, 62, 44, "#ffd23f", "right");
        fx.rita();
        start.rita();
        if (slutOm) rit.kanttext("Slut!", BREDD / 2, 430, 130, "#ffd23f");
      },
      test: { get klocka() { return klocka; }, get stockar() { return stockar; }, figurer },
    };
  },
});
