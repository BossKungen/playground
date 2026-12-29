// BOWLING: alla kastar samtidigt på varsin bana. Tre rundor med högst två kast i varje. Flest poäng vinner.
SPELEN.push({
  id: "bowling", namn: "Bowling", ikon: "🎳", farg: "#3a1f5c",
  regler: ["Dra klotet i sidled och svep uppåt för att kasta!", `Du har tre rundor med två kast. Varje kägla ger 1 poäng. Strike ger ${INST.bowling.strike} extra och spärr ${INST.bowling.sparr} extra.`],
  skapa(spelarna, kaos) {
    const I = INST.bowling, B = BOWLINGBANA, fx = effekter(), start = nedrakning(), S = 58, LINJE = 556;
    const kol = Math.min(400, 1250 / spelarna.length);
    const lag = spelarna.map((s, i) => ({ s, cx: BREDD / 2 + (i - (spelarna.length - 1) / 2) * kol, summa: 0, kastade: 0, rundor: [], x: 0 }));
    let runda = 0, kvar = 0, paus = 0, slutOm = 0;
    const alla = () => B.platser.map(() => true);
    const farg = (l) => FARGER[l.s.nr].farg;

    // lage: "redo" (får kasta), "rullar", "visar" (käglorna plockas undan) eller "klar" (väntar på nästa runda)
    const visa = (l) => kaos.visa(l.s, { s: "bowling", runda, av: I.rundor, kast: l.kast, lage: l.lage, star: l.star.map(Number).join(""), summa: l.summa, text: l.text, bra: l.bra, start: l.start, slut: l.slut });
    function nyRunda() {
      runda++; kvar = I.rundTid; paus = 0;
      const slut = Math.round(kaos.nu() + (Math.max(0, start.kvar) + kvar) * 1000);
      for (const l of lag) {
        Object.assign(l, { kast: 1, lage: "redo", star: alla(), bana: null, text: "", bra: false, slut, start: slut - I.rundTid * 1000 });
        l.rundor.push({ slag: [], bonus: 0 });
        visa(l);
      }
      if (runda > 1) ljud("start");
    }
    nyRunda();

    function rakna(l) {                                            // alla käglor har stannat
      const r = l.rundor[runda - 1], ner = l.star.filter((x, i) => x && !l.bana.kaglor[i].star).length;
      l.star = l.bana.kaglor.map((k) => k.star);
      r.slag.push(ner);
      const rent = l.star.every((x) => !x), strike = rent && l.kast === 1;
      r.bonus = strike ? I.strike : rent ? I.sparr : 0;
      l.summa += ner + r.bonus;
      l.bra = rent;
      l.text = strike ? "STRIKE!" : rent ? "SPÄRR!" : ner ? ner + (ner === 1 ? " kägla" : " käglor") : l.bana.ranna ? "Rännan!" : "Miss!";
      fx.text(l.text, l.cx, 290, rent ? "#ffd23f" : "#fff", rent ? 46 : 32);
      if (rent) { ljud(strike ? "fanfar" : "ratt"); fx.stank(l.cx, 170, "#ffd23f", 26, 320); kaos.vibrera(l.s, [60, 40, 120]); }
      else if (!ner) ljud("fel");
      l.vanta = 1.2;
      l.lage = rent || l.kast === 2 ? "klar" : "visar";
      visa(l);
    }
    return {
      handelse(s, m) {
        const l = lag.find((x) => x.s === s);
        if (!l || m.t !== "klot" || paus || slutOm || start.pagar || l.lage !== "redo" || m.r !== runda || m.k !== l.kast) return;
        if (![m.x, m.l, m.f].every(Number.isFinite)) return;
        l.bana = B.kast(l.star, klamp(m.x, -0.79, 0.79), klamp(m.l, -0.4, 0.4), klamp(m.f, 5, 12));
        l.kastade++; l.lage = "rullar"; l.text = ""; l.smallar = 0;
        ljud("rulla");
        visa(l);
      },
      uppdatera(dt) {
        fx.uppdatera(dt);
        if (start.pagar) { start.tick(dt); return; }
        for (const l of lag) {
          if (l.lage === "redo") l.x += (kaos.spak(l.s)[0] * 0.79 - l.x) * Math.min(1, dt * 14);
          else if (l.lage === "rullar") {
            l.bana.uppdatera(dt);
            if (l.bana.smallar > l.smallar) { ljud(l.smallar ? "pil" : "kaglor"); l.smallar = l.bana.smallar; }
            if (l.bana.klart) rakna(l);
          } else if (l.vanta > 0 && (l.vanta -= dt) <= 0) {        // de fallna käglorna sopas undan
            l.bana = null;
            if (l.lage === "visar") { l.lage = "redo"; l.kast = 2; l.text = ""; l.x = 0; visa(l); }
          }
        }
        if (slutOm) {
          if (slutOm !== Infinity && (slutOm -= dt) <= 0) {
            slutOm = Infinity;
            kaos.slut(lag.map((l) => ({ s: l.s, varde: l.summa, inget: !l.kastade, text: l.kastade ? l.summa + " p" : "Inga kast" })));
          }
          return;
        }
        if (paus) {
          if ((paus -= dt) <= 0) { if (runda < I.rundor) nyRunda(); else { slutOm = 2.2; ljud("start"); } }
          return;
        }
        const forut = Math.ceil(kvar);
        kvar -= dt;
        if (kvar < 5 && kvar > 0 && Math.ceil(kvar) !== forut && lag.some((l) => l.lage === "redo")) ljud("tick");
        // när tiden är ute får klot som redan rullar rulla klart
        const over = kvar < -0.6;
        if (over) for (const l of lag) if (l.lage === "redo" || l.lage === "visar") { l.lage = "klar"; l.text = "Tiden är ute!"; l.bra = false; visa(l); }
        if (lag.every((l) => l.lage === "klar" || (l.lage !== "rullar" && kaos.borta(l.s)))) paus = 1.8;
      },
      rita() {
        rit.bakgrund("#3a1f5c");
        ctx.fillStyle = "#33194f"; for (let y = 0; y < HOJD; y += 96) ctx.fillRect(0, y, BREDD, 48);
        for (const l of lag) {
          const px = (x) => l.cx + x * S, py = (y) => LINJE - y * S, topp = py(B.SLUT), langd = LINJE + 14 - topp;
          rit.ruta(px(-B.VAGG) - 6, topp - 8, B.VAGG * 2 * S + 12, langd + 14, 12, farg(l));
          ctx.fillStyle = "#4a3a35"; ctx.fillRect(px(-B.VAGG), topp, B.VAGG * 2 * S, langd);
          ctx.fillStyle = "#e9b872"; ctx.fillRect(px(-1), topp, 2 * S, langd);
          ctx.fillStyle = "rgba(150,90,30,.22)"; for (let k = 0; k < 8; k += 2) ctx.fillRect(px(-1 + k / 4), topp, S / 4, langd);
          ctx.fillStyle = "#241052"; ctx.fillRect(px(-B.VAGG), topp, B.VAGG * 2 * S, 20);
          ctx.fillStyle = "#b5402f"; ctx.fillRect(px(-1), LINJE - S * 0.35, 2 * S, 4);
          for (const k of [-2, -1, 0, 1, 2]) {                     // pilarna att sikta efter
            const x = px(k * 0.35), y = py(2.7 - Math.abs(k) * 0.25);
            ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + 6, y + 6); ctx.lineTo(x - 6, y + 6); ctx.fillStyle = "#b5402f"; ctx.fill();
          }
          const k = l.bana && l.bana.klot, H = S * 0.72;
          if (l.bana) for (const p of l.bana.kaglor) if (!p.star && !p.borta) BOWLINGBANA.rita(ctx, px(p.x), py(p.y), H, p.v);
          const ritaKlot = () => B.klot(ctx, px(k.x), py(k.y), B.KLOT * S, farg(l), k.y * 1.4);
          // det som är längst bort ritas först
          let klotRitat = !k || k.ute;
          for (let i = 9; i >= 0; i--) {
            const p = B.platser[i];
            if (!klotRitat && k.y > p.y) { ritaKlot(); klotRitat = true; }
            if (l.bana ? l.bana.kaglor[i].star : l.star[i]) B.rita(ctx, px(p.x), py(p.y) + 4, H);
          }
          if (!klotRitat) ritaKlot();
          if (l.lage === "redo") B.klot(ctx, px(l.x), py(0), B.KLOT * S, farg(l));

          // resultattavlan under banan
          const b = Math.min(kol - 10, 270), x0 = l.cx - b / 2, ruta = (b - 16) / I.rundor;
          rit.ruta(x0, 582, b, 130, 16, "#1f0f36");
          rit.figur(l.s, x0 + 26, 624, 44);
          rit.text(l.s.namn, x0 + 50, 617, 22, farg(l), "left", 900, b - 118);
          rit.text(String(l.summa), x0 + b - 12, 621, 32, "#ffd23f", "right");
          for (let i = 0; i < I.rundor; i++) {
            const r = l.rundor[i], rx = x0 + 8 + i * ruta;
            rit.ruta(rx + 2, 634, ruta - 4, 70, 10, i === runda - 1 ? "#5b3590" : "#35205a");
            if (!r || !r.slag.length) continue;
            const strike = r.slag[0] === 10, sparr = !strike && r.bonus > 0;
            rit.text(strike ? "X" : (r.slag[0] || "–") + "  " + (r.slag.length < 2 ? "" : sparr ? "/" : r.slag[1] || "–"), rx + ruta / 2, 662, 24, strike || sparr ? "#ffd23f" : "#fff");
            rit.text(String(r.slag.reduce((a, c) => a + c, 0) + r.bonus), rx + ruta / 2, 694, 22, "#cdb9ee", "center", 800);
          }
        }
        rit.kanttext("Runda " + runda + " av " + I.rundor, 20, 46, 32, "#fff", "left");
        if (!paus && !slutOm) rit.kanttext(String(Math.max(0, Math.ceil(kvar))), BREDD - 20, 52, 46, kvar < 5 ? "#ff8b8b" : "#ffd23f", "right");
        fx.rita();
        start.rita();
        if (slutOm) {
          const mest = Math.max(1, ...lag.map((l) => l.summa)), v = lag.filter((l) => l.summa === mest).map((l) => l.s.namn);
          rit.kanttext(v.length ? v.join(" och ") + (v.length > 1 ? " delar segern!" : " vann!") : "Slut!", BREDD / 2, 380, v.length > 1 ? 54 : 84, "#ffd23f");
        }
      },
      test: { lag, get runda() { return runda; } },
    };
  },
});
