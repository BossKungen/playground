// DRAG RACE: tryck när nålen är i det lilla gröna fältet. Först i mål vinner.
SPELEN.push({
  id: "drag", namn: "Drag Race", ikon: "🏎️", farg: "#8a1f2d",
  regler: ["Tryck när nålen är i det lilla GRÖNA fältet i mitten. Det ger mest kraft! Gult är okej, resten bromsar dig.", "Första trycket kommer redan i nedräkningen: träffa grönt så får du raketstart."],
  skapa(spelarna, kaos) {
    const D = INST.drag, fx = effekter(), start = nedrakning(D.startTid), X0 = 170, X1 = 1130;
    const TEXT = { gron: ["TURBO!!", "#5fe07f", 54], gul: ["Okej", "#ffd23f", 30], orange: ["Svagt …", "#ff9d4a", 32], miss: ["MOTORSTOPP!", "#ff6b6b", 42] };
    const bilar = spelarna.map((s) => ({ s, x: 0, fart: 0, vaxel: -1, borjade: -D.startTid, turbo: 0, hack: 0, mal: 0, grona: 0, senast: "", startade: "", blink: 0, blinkFarg: "" }));
    let klocka = -D.startTid, kvar = 45, slutOm = 0, antalMal = 0;           // klockan är 0 när det står KÖR
    const langd = (b) => (b.vaxel < 0 ? D.startTid : D.vaxlar[b.vaxel] || 0);
    const visa = (b) => kaos.visa(b.s, { s: "drag", vaxel: b.vaxel, start: Math.round(kaos.nu() - (klocka - b.borjade) * 1000), langd: b.startade && b.vaxel < 0 ? 0 : langd(b), sa: b.senast });
    bilar.forEach(visa);
    const varvtal = (b) => (langd(b) ? (klocka - b.borjade) / langd(b) : 0.8);
    function kraft(b, hur) {                    // här märks det om man tryckte rätt
      const k = D.kraft[hur];
      b.fart = Math.max(1, b.fart * k.fart + (hur === "gron" ? 1 : 0));
      b.turbo = k.turbo || 0; b.hack = k.hack || 0;
      b.blink = 0.7; b.blinkFarg = TEXT[hur][1];
      fx.text(TEXT[hur][0], X0 + b.x / D.bana * (X1 - X0) + 50, (b.y || 300) - 40, TEXT[hur][1], TEXT[hur][2]);
      if (hur === "gron") fx.stank(X0 + b.x / D.bana * (X1 - X0) - 30, b.y || 300, "#5fe07f", 18, 300);
    }
    function sag(b, hur) {
      if (hur === "gron") b.grona++;
      b.senast = TEXT[hur][0];
      ljud(hur === "gron" ? "turbo" : hur === "gul" ? "vaxla" : "fel");
      if (hur === "gron") kaos.vibrera(b.s, [60]); else if (hur === "miss") kaos.vibrera(b.s, [250]);
    }
    return {
      handelse(s, m) {
        const b = bilar.find((x) => x.s === s);
        if (!b || m.t !== "vaxla" || slutOm || b.mal || m.n !== b.vaxel || !langd(b) || !Number.isFinite(m.p)) return;
        const hur = dragFalt(m.p);
        if (b.vaxel < 0) {                       // startboosten, trycket i nedräkningen
          if (b.startade) return;
          b.startade = hur; sag(b, hur);
          if (start.pagar) visa(b); else kraft(b, hur);
          return;
        }
        // mobilen mäter när man tryckte, så nästa växel börjar då och inte när trycket kom fram
        b.borjade = klamp(b.borjade + m.p * langd(b), klocka - 0.4, klocka);
        b.vaxel++;
        sag(b, hur); kraft(b, hur); visa(b);
      },
      uppdatera(dt) {
        fx.uppdatera(dt);
        if (start.pagar) {
          start.tick(dt);
          klocka = -Math.max(0, start.kvar);
          if (!start.pagar) for (const b of bilar) {
            klocka = 0; b.fart = 1.5; if (b.startade) kraft(b, b.startade);
            b.vaxel = 0; b.borjade = 0; visa(b);
          }
          return;
        }
        klocka += dt;
        if (slutOm) {
          if (slutOm !== Infinity && (slutOm -= dt) <= 0) {
            slutOm = Infinity;
            kaos.slut(bilar.map((b) => ({ s: b.s, varde: b.mal ? 10000 - Math.round(b.mal * 100) : b.x, text: b.mal ? svTal(b.mal, 2) + " s" + (b.grona ? " · " + b.grona + " gröna" : "") : Math.round(b.x / D.bana * 100) + " % av banan" })));
          }
          return;
        }
        kvar -= dt;
        for (const b of bilar) {
          if (b.mal) { b.x += b.fart * dt; continue; }
          const v = varvtal(b), sist = !D.vaxlar[b.vaxel]; b.blink = Math.max(0, b.blink - dt);
          b.turbo = Math.max(0, b.turbo - dt); b.hack = Math.max(0, b.hack - dt);
          let gas = 1.5 - b.vaxel * 0.1;
          if (b.turbo) gas += 1.8;                                             // raketfart
          if (b.hack) gas = -0.5;
          if (!sist && v > 1.02) gas = b.fart > 2 ? -1 : 0;                  // motorn varvar för högt och hackar
          b.fart = Math.max(1, b.fart + gas * dt);
          const fore = b.x;
          b.x += b.fart * dt;
          if (b.x >= D.bana) {
            b.mal = klocka - dt * (b.x - D.bana) / (b.x - fore || 1); antalMal++;
            kvar = Math.min(kvar, D.efterVinnaren);
            ljud("ratt"); fx.stank(X1, b.y || 300, "#ffd23f", 18, 260);
            kaos.visa(b.s, { s: "klar", rubrik: "I mål!", text: "Plats " + antalMal + " på " + svTal(b.mal, 2) + " sekunder.", farg: "#2e6b3f" });
          }
        }
        if (kvar <= 0 || bilar.every((b) => b.mal)) { slutOm = 2; for (const b of bilar) if (!b.mal) kaos.visa(b.s, { s: "klar", rubrik: "Slut!", text: "Du kom " + Math.round(b.x / D.bana * 100) + " % av banan." }); }
      },
      rita() {
        rit.bakgrund("#20242e");
        ctx.fillStyle = "#3a4152"; ctx.fillRect(0, 0, BREDD, 100);
        for (let i = 0; i < 64; i++) rit.cirkel(10 + i * 20, 74 + (i * 7) % 14 + Math.sin(klocka * 9 + i * 1.7) * 3, 10, FARGER[i % 6].farg);      // publiken
        ctx.fillStyle = "#c9ced9"; ctx.fillRect(0, 98, BREDD, 8);
        const h = (HOJD - 112) / bilar.length;
        bilar.forEach((b, i) => {
          const y = 110 + i * h, mitt = y + h * 0.6;
          rit.ruta(0, y, BREDD, h - 5, 0, "#4a4f5e");
          if (b.blink) { ctx.globalAlpha = b.blink * 0.7; rit.ruta(0, y, BREDD, h - 5, 0, b.blinkFarg); ctx.globalAlpha = 1; }
          const st = Math.min(1.2, h / 100);
          for (let r = 0; r < 6; r++) for (let k = 0; k < 3; k++) { ctx.fillStyle = (r + k) % 2 ? "#fff" : "#16181f"; ctx.fillRect(X1 + 34 + k * 12, y + r * (h - 5) / 6, 12, (h - 5) / 6); }
          ctx.fillStyle = "#8d93a3";                                         // fartstreck
          const flyt = (Math.max(0, b.x) * 46) % 160;
          for (let x = -flyt; x < BREDD; x += 160) if (x < X1 + 20 || x > X1 + 74) ctx.fillRect(x, y + h - 14, 70, 4);
          b.y = mitt;
          const x = X0 + Math.min(b.x, D.bana * 1.12) / D.bana * (X1 - X0) - 30;
          bil(x + (b.hack ? Math.sin(klocka * 60) * 3 : 0), mitt, st, FARGER[b.s.nr].farg, b);
          rit.kanttext(b.s.namn, 16, y + 28, 22, FARGER[b.s.nr].farg, "left");
          if (!b.mal && !start.pagar) rit.kanttext(Math.round(b.fart * 11) + " km/h", 16, y + h - 16, 22, b.turbo ? "#5fe07f" : b.hack ? "#ff8b8b" : "#fff", "left");
          if (!b.mal && langd(b)) {                                          // liten varvmätare
            const mx = 16, my = y + 38, mb = 128, falt = ([a, c], farg) => { ctx.fillStyle = farg; ctx.fillRect(mx + mb * a / 1.15, my, mb * (c - a) / 1.15, 12); };
            rit.ruta(mx, my, mb, 12, 3, "#16181f");
            falt(D.orange, "#e0672c"); falt(D.gult, "#ffd23f"); falt(D.gront, "#22c45a");
            ctx.fillStyle = "#fff"; ctx.fillRect(mx + mb * Math.min(1.15, varvtal(b)) / 1.15 - 2, my - 3, 4, 18);
          }
        });
        fx.rita();
        rit.kanttext(svTal(Math.max(0, klocka), 1) + " s", BREDD - 24, 60, 44, "#fff", "right");
        if (start.pagar) for (let i = 0; i < 3; i++) { rit.cirkel(BREDD / 2 - 90 + i * 90, 380, 44, "#16181f"); rit.cirkel(BREDD / 2 - 90 + i * 90, 380, 36, start.kvar <= 3 - i ? "#ff4d3d" : "#3a2020"); if (i === 2) rit.kanttext("Tryck på grönt för raketstart!", BREDD / 2, 480, 40, "#5fe07f"); }
        else if (klocka < 1) rit.kanttext("KÖR!", BREDD / 2, 420, 150, "#5fe07f");
        if (slutOm) rit.kanttext("Målgång!", BREDD / 2, 430, 130, "#ffd23f");
      },
      test: { bilar, varvtal },
    };
    function bil(x, y, st, farg, b) {
      ctx.save(); ctx.translate(x, y); ctx.scale(st, st);
      if (b.turbo) for (let i = 5; i >= 0; i--) rit.cirkel(-64 - i * 17 - Math.random() * 12, Math.random() * 6 - 1, 17 - i * 2.4, i < 2 ? "#fff3b0" : i < 4 ? "#ffb02e" : "#ff6a2e");
      if (b.hack) for (let i = 0; i < 5; i++) rit.cirkel(30 - i * 20 + Math.random() * 6, -24 - i * 10, 9 + i * 4, "rgba(60,60,70,.65)");
      rit.ruta(-58, -16, 116, 26, 11, farg);
      ctx.fillStyle = farg; ctx.beginPath(); ctx.moveTo(-30, -14); ctx.lineTo(-14, -38); ctx.lineTo(16, -38); ctx.lineTo(36, -14); ctx.fill();
      ctx.fillStyle = "#cfeaf3"; ctx.beginPath(); ctx.moveTo(-20, -15); ctx.lineTo(-9, -33); ctx.lineTo(12, -33); ctx.lineTo(26, -15); ctx.fill();
      rit.ruta(-64, -32, 22, 6, 2, "#16181f"); ctx.fillRect(-55, -30, 4, 16);
      rit.cirkel(54, -5, 4, "#fff6b0");
      for (const hx of [-34, 34]) { rit.cirkel(hx, 10, 14, "#16181f"); rit.cirkel(hx, 10, 6, "#c9ced9"); const v = b.x * 3; ctx.strokeStyle = "#16181f"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx, 10); ctx.lineTo(hx + Math.cos(v) * 6, 10 + Math.sin(v) * 6); ctx.stroke(); }
      ctx.restore();
    }
  },
});
