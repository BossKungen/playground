// FÄRGFÖLJDEN: kom ihåg färgerna och tryck dem i rätt ordning. Missar du är du ute.
const FOLJDFARGER = ["#ff4d5e", "#3d8bff", "#ffd02e", "#2fc46b"];      // röd, blå, gul, grön
SPELEN.push({
  id: "foljd", namn: "Färgföljden", ikon: "🧠", farg: "#0d4a56",
  regler: ["Kom ihåg färgerna och tryck dem i rätt ordning.", "Missar du är du ute. Det blir en färg till för varje runda!"],
  skapa(spelarna, kaos) {
    const F = INST.fargfoljd;
    const lage = new Map(spelarna.map((s) => [s, { inne: true, ratt: 0, klarade: 0, fel: false }]));
    let langd = F.startLangd, rad = [], fas = "", kvar = 0, slut = 0, tid = 0, runda = 0;
    const inne = () => spelarna.filter((s) => lage.get(s).inne);

    function nyRunda() {
      runda++;
      rad = [];
      while (rad.length < langd) {                      // inte samma färg tre gånger i rad
        const f = Math.floor(Math.random() * 4), n = rad.length;
        if (n < 2 || rad[n - 1] !== f || rad[n - 2] !== f) rad.push(f);
      }
      fas = "visa";
      kvar = F.visaTid + F.visaTidPerFarg * langd;
      for (const s of inne()) { Object.assign(lage.get(s), { ratt: 0, fel: false }); kaos.visa(s, { s: "foljd", lage: "titta", langd }); }
      ljud("avslojar");
    }
    function nyFas() {
      if (fas === "visa") {
        fas = "tryck";
        kvar = F.tryckTid + F.tryckTidPerFarg * langd;
        slut = kaos.nu() + kvar * 1000;
        for (const s of inne()) kaos.visa(s, { s: "foljd", lage: "tryck", langd, runda, slut });
        ljud("start");
        return;
      }
      if (fas === "tryck") {
        fas = "facit";
        kvar = 2.6;
        for (const s of inne()) {
          const l = lage.get(s);
          if (l.ratt === langd) { l.klarade = langd; continue; }
          l.inne = false;
          if (!l.fel) kaos.visa(s, { s: "klar", rubrik: "Tiden är slut!", text: "Du är ute. Heja på de andra!" });
        }
        ljud(inne().length ? "ratt" : "fel");
        return;
      }
      const antal = inne().length;
      if (antal === 0 || (antal === 1 && spelarna.length > 1) || langd >= F.maxLangd) {
        fas = "slut";
        kaos.slut(spelarna.map((s) => {
          const l = lage.get(s);
          return { s, varde: l.klarade * 100 + (l.inne ? 99 : l.ratt), text: l.klarade ? "Klarade " + l.klarade + " färger" : l.ratt + " rätt av " + F.startLangd };
        }));
        return;
      }
      langd++;
      nyRunda();
    }
    nyRunda();
    return {
      handelse(s, m) {
        const l = lage.get(s);
        if (m.t !== "farg" || fas !== "tryck" || m.r !== runda || !l || !l.inne || l.fel || l.ratt >= langd) return;
        if (m.f === rad[l.ratt]) {
          l.ratt++;
          if (l.ratt === langd) { ljud("ratt"); kaos.visa(s, { s: "klar", rubrik: "Rätt!", text: "Snyggt. Vänta på de andra." }); }
        } else {
          l.fel = true;
          ljud("fel");
          kaos.vibrera(s, [200]);
          kaos.visa(s, { s: "klar", rubrik: "Fel färg!", text: "Du är ute. Heja på de andra!" });
        }
      },
      uppdatera(dt) {
        tid += dt;
        if (fas === "slut") return;
        kvar -= dt;
        // lite extra tid så att de sista trycken hinner fram
        if (kvar <= (fas === "tryck" ? -0.5 : 0) || (fas === "tryck" && inne().every((s) => lage.get(s).fel || lage.get(s).ratt === langd || kaos.borta(s)))) nyFas();
      },
      rita() {
        rit.bakgrund("#0d4a56");
        const visa = fas !== "tryck";
        rit.text(fas === "visa" ? "Kom ihåg!" : fas === "tryck" ? "Tryck nu!" : "Rätt svar", BREDD / 2, 95, 58, "#fff");
        rit.text(langd + " färger", BREDD / 2, 138, 28, "#8fd6df");
        const steg = Math.min(150, 1160 / langd), stor = steg * 0.84;
        rad.forEach((f, i) => {
          const x = BREDD / 2 + (i - (langd - 1) / 2) * steg;
          rit.ruta(x - stor / 2, 270 - stor / 2, stor, stor, stor * 0.24, visa ? FOLJDFARGER[f] : "#0a3a44");
          if (!visa) rit.text("?", x, 270 + stor * 0.18, stor * 0.5, "#2b7682");
        });
        if (fas === "tryck" || fas === "visa") {
          const hela = fas === "tryck" ? F.tryckTid + F.tryckTidPerFarg * langd : F.visaTid + F.visaTidPerFarg * langd;
          rit.ruta(240, 390, 800, 18, 9, "#0a3a44");
          rit.ruta(240, 390, Math.max(18, 800 * klamp(kvar / hela, 0, 1)), 18, 9, fas === "tryck" && kvar < 2 ? "#ff4d5e" : "#ffd23f");
        }
        const bredd = Math.min(200, 1180 / spelarna.length);
        spelarna.forEach((s, i) => {
          const l = lage.get(s), x = BREDD / 2 + (i - (spelarna.length - 1) / 2) * bredd;
          const ute = !l.inne || l.fel, klar = !ute && l.ratt === langd;
          rit.ruta(x - bredd / 2 + 6, 460, bredd - 12, 235, 18, klar ? "#167a63" : "#0a3a44");
          ctx.globalAlpha = ute ? 0.4 : 1;
          rit.figur(s, x, 590 - (klar ? Math.abs(Math.sin(tid * 7 + i)) * 14 : 0), 120, ute ? "hit" : "front");
          rit.text(s.namn, x, 622, 21, FARGER[s.nr].farg);
          ctx.globalAlpha = 1;
          if (ute) rit.text("Ute", x, 668, 28, "#ff9aa4");
          else if (klar) rit.text("Rätt!", x, 668, 28);
          else {                                        // en prick för varje färg man har tryckt
            const p = Math.min(18, (bredd - 40) / langd);
            for (let n = 0; n < langd; n++) rit.cirkel(x + (n - (langd - 1) / 2) * p, 658, p * 0.36, n < l.ratt ? "#ffd23f" : "#2b7682");
          }
        });
      },
    };
  },
});
