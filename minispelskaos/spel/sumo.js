// PENGUIN SUMO: alla siktar och laddar samtidigt i fem sekunder. Sedan skjuts alla iväg på en gång!
SPELEN.push({
  id: "sumo", minst: 2, namn: "Penguin Sumo", ikon: "🐧", farg: "#145a86",
  regler: ["Du har fem sekunder på dig att sikta och ladda. Sedan skjuts ALLA iväg samtidigt!", "Knuffa de andra i vattnet, men ta inte i så att du själv åker i. Flest vunna ronder av tre vinner."],
  skapa(spelarna, kaos) {
    const U = INST.sumo, R = 30, CX = BREDD / 2, CY = 392, fx = effekter();
    const pingviner = spelarna.map((s) => ({ s, vunna: 0, extra: 0 }));
    let klocka = 0, rond = 0, start = null, flak = U.flak, flakMal = U.flak, fas = "", tid = 0, skott = 0, slutOm = 0, paus = 0, besked = "", uteNr = 0;
    const kvar = () => pingviner.filter((p) => !p.ute);
    const visa = (p) => kaos.visa(p.s, { s: "sumo", fas, n: rond * 100 + skott, slut: Math.round(kaos.nu() + tid * 1000) });
    function borjaSikta() {
      fas = "sikta"; tid = U.siktTid; skott++;
      if (skott > 1) flakMal = Math.max(45, flakMal - U.smalter);
      for (const p of kvar()) { p.vx = p.vy = 0; p.sikte = null; visa(p); }
    }
    function skjut() {
      fas = "glid"; tid = 4;
      for (const p of kvar()) {
        const [x, y] = kaos.spak(p.s);
        p.sikte = [x, y];
        if (Math.hypot(x, y) >= 0.1) { p.vx = x * U.fart; p.vy = y * U.fart; }
        kaos.vibrera(p.s, [80]); visa(p);
      }
      ljud("glid"); ljud("start");
    }
    function nyRond() {
      rond++; flak = flakMal = U.flak; tid = 0; skott = 0; fas = "vanta"; besked = ""; uteNr = 0; start = nedrakning();
      const vrid = slump(0, 7);
      pingviner.forEach((p, i) => {
        const v = vrid + i / pingviner.length * Math.PI * 2;
        Object.assign(p, { x: CX + Math.cos(v) * 190, y: CY + Math.sin(v) * 190, vx: 0, vy: 0, ute: 0, uteTid: 0, sikte: null });
        visa(p);
      });
    }
    function rondSlut() {
      const v = kvar()[0];
      fas = "";
      if (v) v.vunna++;
      const n = pingviner.length;
      for (const p of pingviner) p.extra += p.ute ? p.ute / (n + 1) : 1;         // avgör om flera har lika många ronder
      besked = v ? v.s.namn + " vann ronden!" : "Alla föll i!";
      ljud(v ? "fanfar" : "fel");
      for (const p of pingviner) kaos.visa(p.s, { s: "klar", rubrik: p === v ? "Du vann ronden!" : "Plask!", text: "Vunna ronder: " + p.vunna, farg: p === v ? "#2e6b3f" : "#0d3f61" });
      if (rond >= U.ronder || pingviner.some((p) => p.vunna > U.ronder / 2) || n < 2) slutOm = 2.6; else paus = 2.6;
    }
    nyRond();
    return {
      handelse() {},
      uppdatera(dt) {
        klocka += dt; fx.uppdatera(dt);
        if (slutOm) {
          if (slutOm !== Infinity && (slutOm -= dt) <= 0) {
            slutOm = Infinity;
            kaos.slut(pingviner.map((p) => ({ s: p.s, varde: Math.round((p.vunna * 100 + p.extra) * 100), text: p.vunna + (p.vunna === 1 ? " rond" : " ronder") })));
          }
          return;
        }
        if (paus > 0) { if ((paus -= dt) <= 0) nyRond(); return; }
        if (start.pagar) { start.tick(dt); return; }
        if (kvar().length <= 1) { rondSlut(); return; }
        if (fas === "vanta") borjaSikta();
        if (fas === "sikta") {
          const fore = Math.ceil(tid);
          tid -= dt;
          flak += (flakMal - flak) * Math.min(1, dt * 2);          // isen smälter medan man siktar
          if (tid > 0 && Math.ceil(tid) !== fore) ljud("tick");
          if (tid < -0.15) skjut();                                // vänta in de sista mobilerna
        } else {
          tid -= dt;
          if (tid < 3.5 && (tid <= 0 || kvar().every((p) => Math.hypot(p.vx, p.vy) < 22))) borjaSikta();
        }
        const steg = 4, h = dt / steg;
        for (let n = 0; n < steg; n++) {
          const lista = kvar();
          for (const p of lista) { const b = Math.exp(-U.is * h); p.vx *= b; p.vy *= b; p.x += p.vx * h; p.y += p.vy * h; }
          for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
            const a = lista[i], b = lista[j]; let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 0.01;
            if (d >= R * 2) continue;
            dx /= d; dy /= d;
            const ihop = (R * 2 - d) / 2, mot = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy;
            a.x -= dx * ihop; a.y -= dy * ihop; b.x += dx * ihop; b.y += dy * ihop;
            if (mot > 0) {                                       // den som träffas får farten, plus lite till
              const f = mot * (1 + U.studs) / 2;
              a.vx -= f * dx; a.vy -= f * dy; b.vx += f * dx; b.vy += f * dy;
              if (mot > 80) { ljud("knuff"); fx.stank((a.x + b.x) / 2, (a.y + b.y) / 2, "#fff", 8, 200); if (mot > 300) { kaos.vibrera(a.s, [60]); kaos.vibrera(b.s, [90]); } }
            }
          }
        }
        const foll = kvar().filter((p) => Math.hypot(p.x - CX, p.y - CY) > flak + 6);
        if (foll.length) {
          uteNr++;
          for (const p of foll) {
            p.ute = uteNr; p.uteTid = klocka;
            ljud("plask"); kaos.vibrera(p.s, [250]); fx.stank(p.x, p.y, "#bfe9ff", 22, 300); fx.text("PLASK!", p.x, p.y - 50, "#fff", 38);
            kaos.visa(p.s, { s: "klar", rubrik: "Plask!", text: "Du är med igen i nästa rond.", farg: "#0d3f61" });
          }
        }
        if (kvar().length <= 1) rondSlut();
      },
      rita() {
        rit.bakgrund("#1b78ad");
        ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 5; ctx.lineCap = "round";
        for (let i = 0; i < 26; i++) { const x = (i * 211 + klocka * 14) % 1400 - 60, y = (i * 137) % 720; ctx.beginPath(); ctx.arc(x, y, 24, 0.6, 2.5); ctx.stroke(); }
        const kant = (r, dy, farg) => { ctx.fillStyle = farg; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const v = i / 40 * Math.PI * 2, q = r + Math.sin(i % 40 * 2.4) * 5; ctx.lineTo(CX + Math.cos(v) * q, CY + dy + Math.sin(v) * q); } ctx.fill(); };
        kant(flak + 12, 16, "#5fb4d8"); kant(flak + 6, 0, "#e9f8ff");
        ctx.strokeStyle = "#c5e8f6"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(CX, CY, flak * 0.5, 0, 7); ctx.stroke();
        for (const p of pingviner) if (!p.ute && (fas === "sikta" && U.visaPilar || fas === "glid" && tid > 3.5)) {
          const [x, y] = p.sikte || kaos.spak(p.s), l = Math.hypot(x, y);
          if (l < 0.15) continue;                                                  // pilen visar sikte och kraft
          const v = Math.atan2(y, x), langd = 40 + Math.min(1, l) * 95;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(v); ctx.globalAlpha = 0.95; ctx.fillStyle = FARGER[p.s.nr].farg; ctx.strokeStyle = "#0d3f61"; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(34, -7); ctx.lineTo(langd, -7); ctx.lineTo(langd, -19); ctx.lineTo(langd + 26, 0); ctx.lineTo(langd, 19); ctx.lineTo(langd, 7); ctx.lineTo(34, 7); ctx.closePath(); ctx.stroke(); ctx.fill();
          ctx.restore(); ctx.globalAlpha = 1;
        }
        for (const p of [...pingviner].sort((a, b) => a.y - b.y)) {
          const s = p.ute ? klocka - p.uteTid : 0;
          if (s > 0.7) continue;
          ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1 - s, 1 - s); if (s) ctx.rotate(s * 8);
          pingvin(FARGER[p.s.nr].farg, Math.hypot(p.vx, p.vy), p.vx < 0); ctx.restore();
          if (!p.ute) {
            const klar = fas === "sikta" && Math.hypot(...kaos.spak(p.s)) >= 0.1;
            rit.kanttext(p.s.namn + (klar ? " ✔" : ""), p.x, p.y - 52, 20, FARGER[p.s.nr].farg);
          }
        }
        fx.rita();
        rit.kanttext("Rond " + rond + " av " + U.ronder, 30, 60, 40, "#fff", "left");
        pingviner.forEach((p, i) => {
          rit.kanttext(p.s.namn + "  " + "🏆".repeat(p.vunna), 30, 112 + i * 38, 25, FARGER[p.s.nr].farg, "left");
        });
        if (fas === "sikta") { rit.kanttext(String(Math.max(0, Math.ceil(tid))), BREDD - 90, 110, 110, tid < 2 ? "#ff8b8b" : "#ffd23f"); rit.kanttext("Sikta och ladda!", BREDD - 30, 160, 30, "#fff", "right"); }
        if (fas === "glid" && tid > 3.2) rit.kanttext("SKJUT!", BREDD - 30, 110, 72, "#5fe07f", "right");
        start.rita();
        if (besked) rit.kanttext(besked, CX, 400, 78, "#ffd23f");
      },
      test: { pingviner, get flak() { return flak; }, get fas() { return fas; }, CX, CY },
    };
    function pingvin(farg, fart, vand) {
      const v = Math.sin(klocka * 9) * (fart > 60 ? 0.5 : 0.12);
      ctx.fillStyle = "rgba(20,80,120,.25)"; ctx.beginPath(); ctx.ellipse(0, 28, 30, 9, 0, 0, 7); ctx.fill();
      if (vand) ctx.scale(-1, 1);
      if (fart > 200) ctx.rotate(0.25);
      ctx.fillStyle = "#f59a2e"; for (const s of [-12, 12]) { ctx.beginPath(); ctx.ellipse(s, 27, 11, 5, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#1d2740";
      for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 24, -4); ctx.rotate(-s * (0.35 + Math.abs(v))); ctx.beginPath(); ctx.ellipse(0, 10, 7, 18, 0, 0, 7); ctx.fill(); ctx.restore(); }
      ctx.beginPath(); ctx.ellipse(0, -2, 27, 31, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(3, 6, 19, 20, 0, 0, 7); ctx.fill();
      rit.cirkel(-3, -15, 8, "#fff"); rit.cirkel(10, -15, 8, "#fff"); rit.cirkel(-1, -14, 3, "#111"); rit.cirkel(11, -14, 3, "#111");
      ctx.fillStyle = "#f59a2e"; ctx.beginPath(); ctx.moveTo(-1, -9); ctx.lineTo(16, -6); ctx.lineTo(1, -1); ctx.fill();
      rit.ruta(-26, 9, 52, 9, 4, farg); rit.ruta(-6, 7, 14, 14, 4, farg);             // sumobältet
      ctx.strokeStyle = farg; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, -6, 26, 3.7, 5.7); ctx.stroke();
    }
  },
});
