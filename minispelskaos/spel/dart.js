// DART: alla kastar samtidigt på samma tavla. Man siktar i mobilen, och handen darrar. Flest poäng vinner.
SPELEN.push({
  id: "dart", namn: "Dart", ikon: "🎯", farg: "#14513c",
  regler: ["Håll in fingret och dra siktet dit du vill. Släpp för att kasta!", "Handen darrar, men lugnar sig efter en liten stund. Väntar du för länge blir du trött. Du har tre rundor med tre pilar."],
  skapa(spelarna, kaos) {
    const D = INST.dart, fx = effekter(), start = nedrakning(), R = 270, CX = BREDD / 2, CY = 382, FLYG = 0.22;
    const lag = spelarna.map((s) => ({ s, summa: 0, kastade: 0, pilar: [], sikte: null }));
    let runda = 0, fas = "", kvar = 0, klocka = 0, slutOm = 0;

    const tavla = document.createElement("canvas");              // tavlan ritas en gång och används som bild
    const TB = Math.ceil(R * 2.5);
    tavla.width = tavla.height = TB * 1.5;
    { const c = tavla.getContext("2d"); c.scale(1.5, 1.5); DARTTAVLA.rita(c, TB / 2, TB / 2, R); }

    const slutTid = () => Math.round(kaos.nu() + (Math.max(0, start.kvar) + kvar) * 1000);
    const visa = (l) => kaos.visa(l.s, { s: "dart", runda, av: D.rundor, kvar: D.pilar - l.pilar.length, summa: l.summa, start: l.start, slut: l.slut });
    function nyRunda() {
      runda++; fas = "kasta"; kvar = D.rundTid;
      for (const l of lag) { l.pilar = []; l.sikte = null; l.slut = slutTid(); l.start = l.slut - D.rundTid * 1000; visa(l); }
      if (runda > 1) ljud("start");
    }
    nyRunda();
    const rundSumma = (l) => l.pilar.reduce((a, p) => a + p.p, 0);
    return {
      handelse(s, m) {
        const l = lag.find((x) => x.s === s);
        if (!l || m.t !== "pil" || fas !== "kasta" || start.pagar || m.r !== runda || l.pilar.length >= D.pilar) return;
        if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
        const x = klamp(m.x, -1.6, 1.6), y = klamp(m.y, -1.25, 1.2);
        l.pilar.push({ x, y, tid: klocka, landat: false, ...DARTTAVLA.poang(x, y) });
        l.kastade++;
        l.summa += l.pilar[l.pilar.length - 1].p;
        l.sikte = null;
        ljud("kast");
        visa(l);
      },
      uppdatera(dt) {
        fx.uppdatera(dt);
        if (start.pagar) { start.tick(dt); return; }
        klocka += dt;
        for (const l of lag) {
          for (const p of l.pilar) if (!p.landat && klocka - p.tid >= FLYG) {
            p.landat = true;
            const x = CX + p.x * R, y = CY + p.y * R, bra = p.p >= 40, farg = FARGER[l.s.nr].farg;
            ljud(p.sort === "miss" ? "fel" : "pil");
            if (bra) { ljud("ratt"); fx.stank(x, y, farg, 16, 260); }
            fx.text(p.sort === "miss" ? "Miss" : p.sort === "mitten" ? "MITT I PRICK!" : String(p.p), x, y - 26, farg, bra ? 44 : 28);
            if (l.pilar.length === D.pilar && l.pilar.every((q) => q.landat) && rundSumma(l) >= 100) fx.text(rundSumma(l) + "!", CX, CY - 60, "#ffd23f", 90);
          }
          const [x, y] = kaos.spak(l.s), pa = fas === "kasta" && l.pilar.length < D.pilar && (x || y);     // 0, 0 = siktar inte
          if (!pa) l.sikte = null;
          else if (!l.sikte) l.sikte = { x: x * 1.6, y: y * 1.6 };
          else { const k = Math.min(1, dt * 12); l.sikte.x += (x * 1.6 - l.sikte.x) * k; l.sikte.y += (y * 1.6 - l.sikte.y) * k; }
        }
        if (slutOm) {
          if (slutOm !== Infinity && (slutOm -= dt) <= 0) {
            slutOm = Infinity;
            kaos.slut(lag.map((l) => ({ s: l.s, varde: l.summa, inget: !l.kastade, text: l.kastade ? l.summa + " p" : "Inga pilar" })));
          }
          return;
        }
        const forut = Math.ceil(kvar);
        kvar -= dt;
        if (fas === "kasta") {
          if (kvar < 5 && kvar > 0 && Math.ceil(kvar) !== forut) ljud("tick");
          // vänta in de sista pilarna från mobilerna
          if (kvar < -0.6 || lag.every((l) => l.pilar.length >= D.pilar || kaos.borta(l.s))) {
            fas = "visa"; kvar = 2.4;
            for (const l of lag) kaos.visa(l.s, { s: "klar", rubrik: rundSumma(l) + " poäng", text: runda < D.rundor ? "Runda " + (runda + 1) + " börjar snart. Du har " + l.summa + "." : "Sammanlagt " + l.summa + " poäng.", farg: "#14513c" });
          }
        } else if (kvar <= 0) { if (runda < D.rundor) nyRunda(); else { slutOm = 1.6; ljud("start"); } }
      },
      rita() {
        rit.bakgrund("#14513c");
        ctx.fillStyle = "#123f30"; for (let x = 0; x < BREDD; x += 128) ctx.fillRect(x, 0, 64, HOJD);
        ctx.drawImage(tavla, CX - TB / 2, CY - TB / 2, TB, TB);
        for (const l of lag) if (l.sikte) DARTTAVLA.sikte(ctx, CX + l.sikte.x * R, CY + l.sikte.y * R, 13, FARGER[l.s.nr].farg);
        for (const l of lag) for (const p of l.pilar) {
          const u = Math.min(1, (klocka - p.tid) / FLYG);         // pilen kommer flygande mot tavlan
          DARTTAVLA.pil(ctx, CX + p.x * R, CY + p.y * R + (1 - u) * 160, 0.85 + (1 - u) * 1.9, FARGER[l.s.nr].farg);
        }
        rit.kanttext("Runda " + runda + " av " + D.rundor, 24, 52, 38, "#fff", "left");
        if (fas === "kasta") rit.kanttext(String(Math.max(0, Math.ceil(kvar))), BREDD - 24, 58, 52, kvar < 5 ? "#ff8b8b" : "#ffd23f", "right");

        const mest = Math.max(1, ...lag.map((l) => l.summa));
        lag.forEach((l, i) => {                                    // varannan till vänster och till höger
          const x = i % 2 ? BREDD - 300 : 16, y = 84 + Math.floor(i / 2) * 208, farg = FARGER[l.s.nr].farg, leder = l.summa === mest;
          rit.ruta(x, y, 284, 196, 20, leder ? "#1f7a5a" : "#0d3325");
          rit.figur(l.s, x + 54, y + 106, 96);
          rit.text(l.s.namn, x + 104, y + 40, 24, farg, "left", 900, 170);
          rit.text(String(l.summa), x + 104, y + 98, 58, leder ? "#ffd23f" : "#fff", "left");
          for (let k = 0; k < D.pilar; k++) {
            const p = l.pilar[k], syns = p && p.landat;
            rit.ruta(x + 14 + k * 87, y + 122, 81, 58, 12, syns && p.p >= 40 ? "#ffd23f" : "rgba(255,255,255,.12)");
            if (syns) {
              const kort = { trippel: "T" + p.p / 3, dubbel: "D" + p.p / 2, mitten: "PRICK" }[p.sort], f = p.p >= 40 ? "#14121f" : "#fff";
              rit.text(p.sort === "miss" ? "–" : String(p.p), x + 54.5 + k * 87, y + (kort ? 150 : 161), kort ? 27 : 30, f);
              if (kort) rit.text(kort, x + 54.5 + k * 87, y + 171, 16, f, "center", 800);
            } else rit.cirkel(x + 54.5 + k * 87, y + 151, 6, farg);
          }
        });
        fx.rita();
        start.rita();
        if (slutOm) {
          const v = lag.filter((l) => l.summa === mest).map((l) => l.s.namn);
          rit.kanttext(v.length ? v.join(" och ") + (v.length > 1 ? " delar segern!" : " vann!") : "Slut!", CX, 400, v.length > 1 ? 54 : 84, "#ffd23f");
        }
      },
      test: { lag, get fas() { return fas; }, get runda() { return runda; }, get pagar() { return start.pagar; } },
    };
  },
});
