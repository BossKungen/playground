// RULLA NÄRA KANTEN: håll in så växer mätaren, släpp så rullar bollen. Bästa av tre försök.
const kraft = (sekunder) => klamp(sekunder / INST.rulla.matarTid, 0, 1);     // samma mätare på båda skärmarna
SPELEN.push({
  id: "rulla", namn: "Rulla nära kanten", ikon: "🎳", farg: "#7a2c12",
  regler: ["Håll in knappen så växer mätaren. Släpp för att rulla bollen.", "Närmast kanten vinner, men rullar du över räknas inte försöket. Du har tre försök."],
  skapa(spelarna, kaos) {
    const R = INST.rulla;
    const VANSTER = 235, KANT = 1080, LANGD = KANT - VANSTER;
    // Hur långt bollen rullar är olika varje gång man spelar, men lika för alla spelare
    const glid = slump(1.2, 1.6);
    const banor = new Map(spelarna.map((s) => [s, { basta: null }]));
    let forsok = 0, fas = "", kvar = 0, tid = 0;

    function nyttForsok() {
      forsok++;
      fas = "rulla";
      kvar = R.forsokTid;
      for (const s of spelarna) {
        Object.assign(banor.get(s), { laddat: null, kraft: null, mal: 0, start: 0, x: 0, stilla: false, foll: 0 });
        kaos.visa(s, { s: "rulla", lage: "redo", forsok, av: R.forsok });
      }
      ljud("start");
    }
    function rulla(s, p) {
      const b = banor.get(s);
      b.kraft = p;
      b.mal = p * glid;                      // 1 = precis på kanten
      b.start = tid;
      ljud("rulla");
      kaos.visa(s, { s: "rulla", lage: "rullar", forsok, av: R.forsok });
    }
    const avstand = (mal) => Math.round((1 - mal) * R.bana * 10) / 10;
    nyttForsok();
    return {
      handelse(s, m) {
        const b = banor.get(s);
        if (fas !== "rulla" || m.n !== forsok || !b || b.kraft !== null) return;
        if (m.t === "ladda") b.laddat = tid;
        if (m.t === "slapp" && Number.isFinite(m.p)) rulla(s, klamp(m.p, 0.02, 1));
      },
      uppdatera(dt) {
        tid += dt;
        if (fas === "slut") return;
        kvar -= dt;
        for (const s of spelarna) {
          const b = banor.get(s);
          if (b.kraft === null) {
            if (fas === "rulla" && kvar < -0.6) { b.kraft = 0; b.stilla = true; b.missat = true; kaos.visa(s, { s: "klar", rubrik: "För sent!", text: "Vänta på nästa försök." }); }
            continue;
          }
          if (b.stilla) continue;
          b.missat = false;
          const hela = 0.9 + b.mal * 1.5, u = klamp((tid - b.start) / hela, 0, 1);
          b.x = b.mal * (1 - (1 - u) ** 2.4);           // snabbt i början, långsamt på slutet
          if (b.x > 1) {
            if (!b.foll) { b.foll = tid; ljud("faller"); kaos.vibrera(s, [200]); kaos.visa(s, { s: "klar", rubrik: "Över kanten!", text: "Det försöket räknas inte." }); }
            if (tid - b.foll > 0.9) b.stilla = true;
          } else if (u === 1) {
            b.stilla = true;
            const a = avstand(b.mal);
            if (b.basta === null || a < b.basta) b.basta = a;
            ljud("ratt");
            kaos.visa(s, { s: "klar", rubrik: svTal(a, 1) + " cm", text: "från kanten" });
          }
        }
        if (fas === "rulla" && spelarna.every((s) => banor.get(s).stilla || (banor.get(s).kraft === null && kaos.borta(s)))) { fas = "paus"; kvar = 1.8; }
        else if (fas === "paus" && kvar <= 0) {
          if (forsok < R.forsok) { nyttForsok(); return; }
          fas = "slut";
          kaos.slut(spelarna.map((s) => { const a = banor.get(s).basta; return { s, inget: a === null, varde: a === null ? -1e6 : -Math.round(a * 10), text: a === null ? "Alltid över kanten" : svTal(a, 1) + " cm" }; }));
        }
      },
      rita() {
        rit.bakgrund("#24100a");                        // avgrunden
        const topp = 92, hojd = Math.min(150, (HOJD - topp - 14) / spelarna.length);
        rit.text("Försök " + forsok + " av " + R.forsok, 28, 62, 40, "#fff", "left");
        if (fas === "rulla") rit.text(String(Math.max(0, Math.ceil(kvar))), KANT, 62, 40, kvar < 3 ? "#ff8b5e" : "#ffd23f", "right");
        rit.text("Bäst", 1190, 62, 26, "#e2a88e");
        const ledare = Math.min(...spelarna.map((s) => banor.get(s).basta ?? Infinity));
        spelarna.forEach((s, i) => {
          const b = banor.get(s), y = topp + i * hojd, h = hojd - 10, mitt = y + h / 2, r = Math.min(26, h * 0.3);
          rit.ruta(0, y, KANT, h, [0, 10, 10, 0], "#c8743a");
          ctx.fillStyle = "#b9652e";                    // plankor
          for (let x = VANSTER; x < KANT - 20; x += 170) ctx.fillRect(x, y, 4, h);
          for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? "#fff" : "#ff4d5e"; ctx.fillRect(KANT - 16, y + 4 + k * (h - 8) / 4, 10, (h - 8) / 4); }
          rit.ruta(0, y, 176, h, [0, 12, 12, 0], "#7a2c12");
          rit.figur(s, 50, y + h * 0.95, Math.min(98, h * 1.05), b.foll ? "hit" : "front");
          rit.text(s.namn, 92, mitt + 7, 18, FARGER[s.nr].farg, "left", 900, 78);

          const laddar = b.laddat !== null && b.kraft === null, p = b.kraft ?? (laddar ? kraft(tid - b.laddat) : 0);
          rit.ruta(186, y + 6, 20, h - 12, 8, "#7a2c12");         // mätaren
          if (p > 0) { const mh = Math.max(8, (h - 12) * p); rit.ruta(186, y + h - 6 - mh, 20, mh, 8, "#ffd23f"); }

          const x = VANSTER + r + b.x * (LANGD - r), fall = b.foll ? tid - b.foll : 0;
          if (fall < 0.9) {
            const bx = b.foll ? KANT + r + fall * 60 : x, skala = b.foll ? 1 - fall : 1;
            if (!b.foll) { ctx.beginPath(); ctx.ellipse(bx, mitt + r * 0.85, r, r * 0.35, 0, 0, Math.PI * 2); ctx.fillStyle = "rgba(60,20,0,.35)"; ctx.fill(); }
            ctx.save();
            ctx.translate(bx, mitt + fall * fall * 40); ctx.scale(skala, skala); ctx.rotate(b.x * 14 + fall * 8);
            rit.cirkel(0, 0, r, FARGER[s.nr].farg);
            ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = r * 0.22;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.62, -0.7, 0.7); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 2.44, 3.84); ctx.stroke();
            ctx.restore();
          }
          if (b.stilla) {
            const t = b.foll ? "Över kanten!" : b.missat ? "För sent!" : svTal(avstand(b.mal), 1) + " cm";
            const hoger = !b.foll && !b.missat && b.x < 0.6;
            rit.kanttext(t, hoger ? x + r + 14 : b.foll || b.missat ? 640 : x - r - 14, mitt + 10, 30, "#fff", hoger ? "left" : b.foll || b.missat ? "center" : "right");
          }
          const leder = b.basta !== null && b.basta === ledare;
          rit.text(b.basta === null ? "–" : svTal(b.basta, 1) + " cm", 1190, mitt + 11, 32, leder ? "#ffd23f" : "#fff");
        });
      },
    };
  },
});
