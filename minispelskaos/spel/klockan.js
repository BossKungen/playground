// STOPPA KLOCKAN: siffrorna försvinner efter två sekunder. Närmast fem sekunder vinner.
SPELEN.push({
  id: "klockan", namn: "Stoppa klockan", ikon: "⏱️", farg: "#3b1d7a",
  regler: ["Tryck på knappen när klockan står på exakt 5,00.", "Siffrorna försvinner efter två sekunder, så räkna i huvudet!"],
  skapa(spelarna, kaos) {
    const K = INST.klockan;
    const start = kaos.nu() + 1500;
    const tryck = new Map();
    let facit = null, visade = 0, tid = 0, klarOm = 2.8;
    for (const s of spelarna) kaos.visa(s, { s: "klockan", start });

    function visaFacit() {
      const lista = spelarna.map((s) => ({ s, v: tryck.get(s) }));
      // de som var längst ifrån visas först
      facit = lista.sort((a, b) => (b.v === undefined ? 1e9 : Math.abs(b.v - K.mal)) - (a.v === undefined ? 1e9 : Math.abs(a.v - K.mal)));
      tid = 0;
    }
    return {
      handelse(s, m) {
        if (m.t !== "stopp" || facit || tryck.has(s) || !Number.isFinite(m.v)) return;
        // mobilen mäter själv, så att ett långsamt nät inte stör. Tiden kan inte ligga i framtiden.
        const v = Math.min(m.v, (kaos.nu() - start) / 1000 + 0.1);
        if (v < 0.1 || v > K.max) return;
        tryck.set(s, Math.round(v * 100) / 100);
        ljud("tryck");
        kaos.visa(s, { s: "klar", rubrik: "Stopp!", text: "Kolla på den stora skärmen." });
      },
      uppdatera(dt) {
        tid += dt;
        if (!facit) {
          const t = (kaos.nu() - start) / 1000;
          if (spelarna.every((s) => tryck.has(s) || kaos.borta(s)) && t > 0.5 || t > K.max + 0.7) visaFacit();
          return;
        }
        const antal = Math.min(facit.length, Math.floor((tid - 0.5) / 0.7) + 1);
        if (antal > visade) { visade = antal; ljud(visade === facit.length ? "ratt" : "avslojar"); }
        if (visade === facit.length && (klarOm -= dt) <= 0) {
          kaos.slut(facit.map(({ s, v }) => ({ s, inget: v === undefined, varde: v === undefined ? -1e6 : -Math.round(Math.abs(v - K.mal) * 100), text: v === undefined ? "Inget tryck" : svTal(v, 2) + " s" })));
        }
      },
      rita() {
        const t = (kaos.nu() - start) / 1000;
        rit.bakgrund("#3b1d7a");
        ctx.save();                                     // urtavlan i bakgrunden
        ctx.translate(BREDD / 2, 270);
        rit.cirkel(0, 0, 225, "#4a2795");
        ctx.strokeStyle = "#6a3fc4"; ctx.lineCap = "round";
        for (let i = 0; i < 60; i++) {
          ctx.lineWidth = i % 5 ? 3 : 9;
          ctx.beginPath(); ctx.moveTo(0, i % 5 ? -205 : -194); ctx.lineTo(0, -212); ctx.stroke();
          ctx.rotate(Math.PI / 30);
        }
        ctx.restore();
        if (!facit) {
          rit.text("Stoppa på " + svTal(K.mal, 2), BREDD / 2, 160, 38, "#ffd23f");
          const syns = t < K.syns;
          ctx.globalAlpha = syns ? 1 : klamp(1 - (t - K.syns) * 3, 0, 1);
          rit.text(svTal(Math.max(0, t), 2), BREDD / 2, 318, 150);
          ctx.globalAlpha = syns ? 0 : klamp((t - K.syns) * 3 - 0.5, 0, 1);
          rit.text("?,??", BREDD / 2, 318, 150, "#a98be8");
          ctx.globalAlpha = 1;
          if (t < 0) rit.text("Gör dig redo …", BREDD / 2, 390, 34, "#d9caff");
        } else {
          const basta = facit[facit.length - 1], klart = visade === facit.length && basta.v !== undefined;
          rit.text(klart ? basta.s.namn : "Målet", BREDD / 2, 190, 44, klart ? FARGER[basta.s.nr].farg : "#ffd23f");
          rit.text(svTal(klart ? basta.v : K.mal, 2), BREDD / 2, 330, 150);
          if (klart) rit.text(basta.v === K.mal ? "PERFEKT!" : "närmast!", BREDD / 2, 395, 38, "#ffd23f");
        }
        const steg = Math.min(200, 1180 / spelarna.length);
        spelarna.forEach((s, i) => {
          const x = BREDD / 2 + (i - (spelarna.length - 1) / 2) * steg;
          const nr = facit ? facit.findIndex((f) => f.s === s) : -1, syns = facit && nr < visade;
          const vinner = syns && visade === facit.length && nr === facit.length - 1;
          rit.ruta(x - steg / 2 + 6, 535, steg - 12, 165, 18, vinner ? "#6a3fc4" : "#2c1460");
          rit.figur(s, x, 630 - (vinner ? Math.abs(Math.sin(tid * 7)) * 18 : 0), 110, syns && !vinner && tryck.get(s) === undefined ? "hit" : "front");
          rit.text(s.namn, x, 655, 20, FARGER[s.nr].farg);
          const v = tryck.get(s);
          rit.text(syns ? (v === undefined ? "Inget tryck" : svTal(v, 2)) : v !== undefined ? "Klar!" : facit ? "…" : "räknar …", x, 688, syns ? 28 : 20, syns || v !== undefined ? "#fff" : "#a98be8");
        });
      },
    };
  },
});
