// TYST SOM EN MUS: smyg till osten när katten tittar bort, och stå blick stilla när den vänder sig om.
SPELEN.push({
  id: "mus", namn: "Tyst som en mus", ikon: "🐭", farg: "#4a3566",
  regler: ["Håll in SMYG för att gå. Släpp när katten vänder sig om!", "Rör du dig när den tittar får du börja om. Ibland låtsas den bara. Först till osten vinner."],
  skapa(spelarna, kaos) {
    const M = INST.mus, fx = effekter(), start = nedrakning(), fran = 150, till = 960;
    const moss = spelarna.map((s) => ({ s, x: 0, gar: false, sparr: false, mal: 0, gang: 0, fast: 0, fastNr: 0 }));
    let klocka = 0, kvar = M.speltid, katt = "bort", kattTid = 2, fint = false, tittTid = 0, slutOm = 0, antalMal = 0;
    const visa = (m) => kaos.visa(m.s, { s: "mus", fast: m.fastNr });
    moss.forEach(visa);

    function nastaKatt() {
      if (katt === "bort") { katt = "varning"; fint = Math.random() < M.fint; kattTid = slump(...M.varning); ljud("hmm"); }
      else if (katt === "varning" && !fint) { katt = "tittar"; kattTid = slump(...M.tittar); ljud("mjau"); }
      else { katt = "bort"; kattTid = slump(...M.bortvand); }
    }
    return {
      handelse(s, h) {
        const m = moss.find((x) => x.s === s);
        if (!m || h.t !== "ga") return;
        m.gar = !!h.pa;
        if (!m.gar) m.sparr = false;
      },
      uppdatera(dt) {
        fx.uppdatera(dt);
        if (start.pagar) { start.tick(dt); return; }
        klocka += dt;
        if (slutOm) {
          if (slutOm !== Infinity && (slutOm -= dt) <= 0) {
            slutOm = Infinity;
            kaos.slut(moss.map((m) => ({ s: m.s, varde: m.mal ? 1000 - m.mal : m.x, inget: !m.mal && m.x < 0.01, text: m.mal ? svTal(m.mal, 1) + " s" : Math.round(m.x * 100) + " % av vägen" })));
          }
          return;
        }
        const tittat = katt === "tittar" ? (tittTid += dt) : (tittTid = 0);
        if ((kattTid -= dt) <= 0) nastaKatt();
        const forut = Math.ceil(kvar);
        kvar -= dt;
        if (kvar < 5 && kvar > 0 && Math.ceil(kvar) !== forut) ljud("tick");
        for (const m of moss) {
          m.fast = Math.max(0, m.fast - dt);
          if (m.mal) continue;
          m.ror = m.gar && !m.sparr && !kaos.borta(m.s);
          if (!m.ror) continue;
          if (katt === "tittar" && tittat > M.nad) {                    // aj då, katten såg dig
            fx.stank(fran + m.x * (till - fran), m.y || 300, "#fff", 10, 200);
            fx.text("SEDD!", fran + m.x * (till - fran) + 30, (m.y || 300) - 50, "#ff8b8b", 34);
            m.x = 0; m.sparr = true; m.ror = false; m.fast = 1; m.fastNr++;
            ljud("fel"); kaos.vibrera(m.s, [250]); visa(m);
            continue;
          }
          m.gang += dt;
          m.x += dt / M.gangtid;
          if (m.x >= 1) {
            m.x = 1; m.mal = klocka; antalMal++;
            ljud("ratt"); fx.text("OST! 🧀", till, (m.y || 300) - 50, "#ffd23f", 36);
            kaos.visa(m.s, { s: "klar", rubrik: "Du fick osten!", text: "Plats " + antalMal + " på " + svTal(m.mal, 1) + " sekunder.", farg: "#8a6a10" });
            kvar = Math.min(kvar, M.efterVinnaren);
          }
        }
        if (kvar <= 0 || moss.every((m) => m.mal)) {
          slutOm = 1.8; ljud("start");
          for (const m of moss) if (!m.mal) kaos.visa(m.s, { s: "klar", rubrik: "Slut!", text: "Du kom " + Math.round(m.x * 100) + " % av vägen." });
        }
      },
      rita() {
        rit.bakgrund("#4a3566");
        ctx.fillStyle = "#3b2a54"; for (let x = 0; x < BREDD; x += 80) ctx.fillRect(x, 0, 40, 96);
        rit.ruta(0, 96, BREDD, 14, 0, "#7d5b3a");
        const h = (HOJD - 120) / moss.length;
        moss.forEach((m, i) => {
          const y = 118 + i * h, golv = y + h * 0.78, st = Math.min(1.25, h / 92);
          rit.ruta(0, y, BREDD, h - 6, 0, i % 2 ? "#a97c4e" : "#b78858");
          ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(till + 30, y, 6, h - 6);
          m.y = golv - 20;
          rit.kanttext(m.s.namn, 20, y + 28, 22, FARGER[m.s.nr].farg, "left");
          mus(fran + m.x * (till - fran), golv, st, FARGER[m.s.nr].farg, m.ror, m.gang, m.fast > 0);
          if (!m.mal) { ctx.font = `${44 * st}px ${TYPSNITT}`; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.fillText("🧀", till + 70, golv + 4); }
        });
        katten(1150, 470);
        fx.rita();
        rit.kanttext(String(Math.max(0, Math.ceil(kvar))), 40, 72, 54, kvar < 6 ? "#ff8b8b" : "#fff", "left");
        const lapp = katt === "tittar" ? ["STÅ STILL!", "#ff6b6b"] : katt === "varning" ? ["Hmm …?", "#ffd23f"] : ["Smyg!", "#9cf0a8"];
        if (!slutOm && !start.pagar) rit.kanttext(lapp[0], BREDD / 2, 72, 56, lapp[1]);
        start.rita();
        if (slutOm) rit.kanttext("Slut!", BREDD / 2, 430, 150, "#ffd23f");
      },
      test: { get katt() { return katt; }, moss },
    };

    function mus(x, y, st, farg, ror, gang, fast) {
      ctx.save(); ctx.translate(x, y - (ror ? Math.abs(Math.sin(gang * 14)) * 5 : 0)); ctx.scale(st, st);
      if (fast) ctx.rotate(Math.sin(klocka * 40) * 0.12);
      ctx.strokeStyle = "#f2a7b5"; ctx.lineWidth = 4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-26, -8); ctx.quadraticCurveTo(-52, -4, -56, -26 + Math.sin(gang * 10) * 5); ctx.stroke();
      ctx.fillStyle = farg; ctx.beginPath(); ctx.ellipse(0, -16, 32, 19, 0, 0, 7); ctx.fill();
      rit.cirkel(27, -24, 15, farg); rit.cirkel(20, -40, 11, farg); rit.cirkel(20, -40, 6, "#f2a7b5");
      rit.cirkel(33, -27, 3, "#1b1030"); rit.cirkel(42, -21, 3.5, "#f2607d");
      const b = ror ? Math.sin(gang * 14) * 6 : 0;
      rit.cirkel(-14 + b, 0, 5, "#f2a7b5"); rit.cirkel(14 - b, 0, 5, "#f2a7b5");
      ctx.restore();
    }
    function katten(x, y) {
      const ser = katt === "tittar", oro = katt === "varning";
      ctx.save(); ctx.translate(x, y); if (oro) ctx.rotate(Math.sin(klocka * 30) * 0.03);
      if (ser) { ctx.fillStyle = "rgba(255,240,120,.16)"; ctx.beginPath(); ctx.moveTo(-20, -110); ctx.lineTo(-1100, -360); ctx.lineTo(-1100, 240); ctx.fill(); }
      ctx.strokeStyle = "#e8852f"; ctx.lineWidth = 24; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(60, 100); ctx.quadraticCurveTo(140, 90, 100 + Math.sin(klocka * 3) * 14, 10); ctx.stroke();
      ctx.fillStyle = "#f59a3e"; ctx.beginPath(); ctx.ellipse(0, 40, 82, 100, 0, 0, 7); ctx.fill();
      if (ser) { ctx.fillStyle = "#ffe2bd"; ctx.beginPath(); ctx.ellipse(0, 56, 46, 70, 0, 0, 7); ctx.fill(); }
      for (const s of [-1, 1]) {
        const oron = oro ? Math.sin(klocka * 24) * 6 : 0;
        ctx.fillStyle = "#f59a3e"; ctx.beginPath(); ctx.moveTo(s * 66, -110); ctx.lineTo(s * 58 + oron, -196); ctx.lineTo(s * 12, -160); ctx.fill();
        if (ser) { ctx.fillStyle = "#ffc3b0"; ctx.beginPath(); ctx.moveTo(s * 56, -130); ctx.lineTo(s * 53, -176); ctx.lineTo(s * 26, -154); ctx.fill(); }
      }
      rit.cirkel(0, -110, 72, "#f59a3e");
      ctx.strokeStyle = "#c9661a"; ctx.lineWidth = 7;
      for (const d of [-22, 0, 22]) { ctx.beginPath(); ctx.moveTo(d, -176); ctx.lineTo(d * 0.8, -150); ctx.stroke(); }
      if (ser) {
        for (const s of [-1, 1]) { rit.cirkel(s * 28, -116, 20, "#fff27a"); ctx.fillStyle = "#1b1030"; ctx.beginPath(); ctx.ellipse(s * 28 - 6, -114, 5, 15, 0, 0, 7); ctx.fill(); }
        rit.cirkel(0, -88, 7, "#f2607d"); ctx.lineWidth = 5; ctx.strokeStyle = "#7a3b10"; ctx.beginPath(); ctx.arc(0, -62, 16, 3.5, 5.9); ctx.stroke();
      }
      ctx.restore();
    }
  },
});
