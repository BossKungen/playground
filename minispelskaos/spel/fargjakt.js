// FÄRGJAKTEN: tryck snabbast när mobilen visar samma färg som den stora skärmen.
const JAKTFARGER = [
  { namn: "RÖD", farg: "#f0283c" }, { namn: "BLÅ", farg: "#1f6bff" }, { namn: "GUL", farg: "#ffd21f" },
  { namn: "GRÖN", farg: "#17b355" }, { namn: "LILA", farg: "#9a3df0" }, { namn: "VIT", farg: "#ffffff" },
];
SPELEN.push({
  id: "jakt", namn: "Färgjakten", ikon: "🎨", farg: "#22263f",
  regler: ["Tryck så fort mobilen visar samma färg som den stora skärmen.", "Fel färg ger minuspoäng. På slutet står det ett ord också. Då är det textens färg som gäller!"],
  skapa(spelarna, kaos) {
    const J = INST.fargjakt;
    const summa = new Map(spelarna.map((s) => [s, 0]));
    let runda = 0, fas = "", kvar = 0, tid = 0, mal = 0, ord = null, start = 0, malStart = 0, slut = 0, svar = new Map(), forra = -1;

    function nyRunda() {
      runda++;
      do mal = Math.floor(Math.random() * JAKTFARGER.length); while (mal === forra);
      forra = mal;
      const andra = JAKTFARGER.map((_, i) => i).filter((i) => i !== mal);
      ord = runda > J.rundor - J.klurigaRundor ? valj(andra) : null;
      // Alla mobiler bläddrar mellan samma färger på samma gång
      const rad = [];
      let t = 0;
      for (let n = 2 + Math.floor(Math.random() * 6); n > 0; n--) {
        // ordet i de kluriga rundorna dyker gärna upp som en fälla
        const f = ord !== null && n === 2 ? ord : valj(andra.filter((i) => i !== rad.at(-1)?.[0] && !(ord !== null && n === 3 && i === ord)));
        const langd = Math.round(slump(550, 1000));
        if (rad.at(-1)?.[0] === f) continue;
        rad.push([f, langd]);
        t += langd;
      }
      rad.push([mal, J.malTid * 1000]);
      start = kaos.nu() + 2200;
      malStart = start + t;
      slut = malStart + J.malTid * 1000;
      svar = new Map();
      fas = "jaga";
      for (const s of spelarna) kaos.visa(s, { s: "jakt", runda, start, rad });
      ljud("avslojar");
    }
    nyRunda();
    return {
      handelse(s, m) {
        if (m.t !== "jakt" || fas !== "jaga" || m.r !== runda || svar.has(s) || !summa.has(s)) return;
        // m.v = millisekunder efter att den rätta färgen kom fram. Ingen hinner reagera på under 0,1 sekund.
        const ratt = Number.isFinite(m.v) && m.v >= 100 && kaos.nu() > malStart - 300;
        const andel = ratt ? klamp(m.v / (J.malTid * 1000), 0, 1) : 0;
        const p = ratt ? Math.round(J.snabbast - (J.snabbast - J.langsammast) * andel) : J.fel;
        svar.set(s, { ratt, p, v: m.v });
        summa.set(s, summa.get(s) + p);
        ljud(ratt ? "ratt" : "fel");
        if (!ratt) kaos.vibrera(s, [200]);
        kaos.visa(s, { s: "klar", rubrik: ratt ? "+" + p : "−" + Math.abs(p), text: ratt ? svTal(m.v / 1000, 2) + " sekunder" : "Fel färg!", farg: ratt ? "#17b355" : "#f0283c" });
      },
      uppdatera(dt) {
        tid += dt;
        if (fas === "jaga") {
          const alla = spelarna.every((s) => svar.has(s) || kaos.borta(s));
          if ((alla && kaos.nu() > start) || kaos.nu() > slut + 600) {
            fas = "facit"; kvar = 2.2;
            for (const s of spelarna) if (!svar.has(s)) kaos.visa(s, { s: "klar", rubrik: "Missade!", text: "Inga poäng den här rundan." });
          }
        } else if (fas === "facit" && (kvar -= dt) <= 0) {
          if (runda < J.rundor) { nyRunda(); return; }
          fas = "slut";
          kaos.slut(spelarna.map((s) => ({ s, varde: summa.get(s), text: svTal(summa.get(s), 0) + " p" })));
        }
      },
      rita() {
        rit.bakgrund("#22263f");
        const f = JAKTFARGER[mal].farg;
        rit.text("Runda " + runda + " av " + J.rundor, 28, 58, 32, "#aab1d6", "left");
        rit.text(ord === null ? "Tryck när mobilen visar" : "Tryck på TEXTENS färg", BREDD / 2, 92, 40);
        if (ord === null) {
          rit.ruta(BREDD / 2 - 260, 125, 520, 290, 40, f);
        } else {
          rit.ruta(BREDD / 2 - 260, 125, 520, 290, 40, "#0d1020");
          rit.text(JAKTFARGER[ord].namn, BREDD / 2, 322, 150, f);
        }
        const bredd = Math.min(200, 1180 / spelarna.length);
        spelarna.forEach((s, i) => {
          const x = BREDD / 2 + (i - (spelarna.length - 1) / 2) * bredd, r = svar.get(s);
          rit.ruta(x - bredd / 2 + 6, 450, bredd - 12, 250, 18, !r ? "#181b30" : r.ratt ? "#125c38" : "#6b1a28");
          rit.figur(s, x, 575, 115, r && !r.ratt ? "hit" : "front");
          rit.text(s.namn, x, 606, 21, FARGER[s.nr].farg);
          rit.text(r ? (r.ratt ? "+" + r.p : "−" + Math.abs(r.p)) : fas === "jaga" ? "…" : "0", x, 645, 32, r ? "#fff" : "#aab1d6");
          rit.text("Totalt " + svTal(summa.get(s), 0), x, 682, 19, "#aab1d6", "center", 700);
        });
      },
    };
  },
});
