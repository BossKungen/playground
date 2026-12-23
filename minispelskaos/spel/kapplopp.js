// KAPPLÖPNINGEN: var och en springer på sin egen skärm. Den stora skärmen visar loppet som en tv-sändning.
SPELEN.push({
  id: "lopp", namn: "Kapplöpningen", ikon: "🏁", farg: "#1c4d2e",
  regler: ["Spring på din egen skärm. Först till flaggan vinner!", `Varje mynt drar av en halv sekund. Lägg ut dina ${FLERA.F.svampar} svampar så att de andra fastnar och blir snurriga.`],
  skapa(spelarna, kaos) {
    const K = INST.kapplopp;
    varld.hamta();
    const banaNr = Math.floor(Math.random() * LOPPBANOR.length), bana = varld.ladda(LOPPBANOR[banaNr].karta);
    const start = kaos.nu() + 3400, vag = bana.mal.x - bana.start.x;
    const lopare = new Map(spelarna.map((s) => [s, { nr: s.nr, x: bana.start.x, langst: bana.start.x, mal: null, flagga: -1, mynt: 0, svampar: 0 }]));
    const andra = new Map();
    let svampar = [], svampId = 0, slutTid = K.maxTid, slutOm = 0, kameraX = 0, sandNar = 0, karta = null, ropat = "", ropTid = 0, varv = 0, raknat = 4;

    const visaLoppet = (s) => { const l = lopare.get(s); kaos.visa(s, { s: "lopp", bana: banaNr, start, flagga: l.flagga, mynt: l.mynt, svampar: FLERA.F.svampar - l.svampar }); };
    spelarna.forEach(visaLoppet);
    const tid = () => (kaos.nu() - start) / 1000;
    // I mål går före alla andra, sedan räknas hur långt man har kommit
    const varde = (l) => (l.mal !== null ? 1e6 - Math.round(l.mal * 10) : Math.round(l.langst));
    const ordning = () => [...lopare].sort((a, b) => varde(b[1]) - varde(a[1]));
    const procent = (l) => Math.min(99, Math.max(0, Math.floor((l.langst - bana.start.x) / vag * 100)));
    function ropa(t) { ropat = t; ropTid = 2.5; }

    return {
      handelse(s, m) {
        const l = lopare.get(s);
        if (!l || l.mal !== null || slutOm) return;
        const mynt = Number.isFinite(m.m) ? klamp(Math.floor(m.m), 0, bana.mynt.length) : 0;
        if (m.t === "flagga" && bana.kontroller[m.n] && m.n > l.flagga) { l.flagga = m.n; l.mynt = mynt; visaLoppet(s); }
        if (m.t === "svamp" && l.svampar < FLERA.F.svampar && Number.isFinite(m.x) && Number.isFinite(m.y)) {
          l.svampar++;
          svampar.push({ id: ++svampId, nr: s.nr, x: klamp(m.x, 0, bana.bredd), y: klamp(m.y, 0, HOJD) });
          sandNar = 0;
          ljud("kast");
          visaLoppet(s);
        }
        if (m.t === "mal" && Number.isFinite(m.v)) {
          const t = klamp(m.v, 5, Math.max(5, tid() + 0.2));
          l.mal = Math.max(0, t - mynt * K.myntTid);
          l.langst = bana.mal.x;
          if ([...lopare.values()].filter((a) => a.mal !== null).length === 1) { slutTid = Math.min(K.maxTid, tid() + K.efterVinnaren); ropa(s.namn + " är först i mål!"); }
          ljud("tavla");
          kaos.visa(s, { s: "klar", rubrik: "I mål!", text: `${svTal(t, 1)} s och ${mynt} mynt ger tiden ${svTal(l.mal, 1)} s.` });
        }
      },
      uppdatera(dt) {
        const t = tid();
        if (t < 0) { const n = Math.ceil(-t); if (n < raknat) { raknat = n; ljud("tick"); } } else if (raknat) { raknat = 0; ljud("start"); }
        if (ropTid > 0) ropTid -= dt;
        const lista = [];
        for (const [s, l] of lopare) {
          const p = kaos.plats(s);
          if (p && t > 0 && l.mal === null) { l.x = klamp(p[0], 0, bana.bredd); l.langst = Math.max(l.langst, Math.min(l.x, bana.mal.x)); }
          if (l.mal !== null) lista.push([s.nr, Math.round(bana.mal.x + 60 + s.nr * 12), bana.mal.y, -1, 4]);
          else if (p && t > 0) lista.push([s.nr, l.x, klamp(p[1], -500, 1200), p[2] < 0 ? -1 : 1, klamp(p[3], 0, 3)]);
          else lista.push([s.nr, bana.start.x, bana.start.y, 1, 0]);
        }
        FLERA.nyaPlatser(andra, lista);
        FLERA.flyttaAndra(andra, dt);
        // berätta för mobilerna var de andra är, lite mer sällan för dem som går via reservvägen
        if (kaos.nu() - sandNar > 100) {
          sandNar = kaos.nu(); varv++;
          for (const s of spelarna) if (kaos.direkt(s) || varv % 2) kaos.sand(s, { a: lista, v: svampar.map((v) => [v.id, v.nr, v.x, v.y]) });
        }
        if (slutOm) { if (slutOm !== Infinity && (slutOm -= dt) <= 0) { slutOm = Infinity; kaos.slut(ordning().map(([s, l]) => ({ s, varde: varde(l), text: l.mal !== null ? svTal(l.mal, 1) + " s" : procent(l) + " % av banan" }))); } return; }
        if (t > slutTid || [...lopare].every(([s, l]) => l.mal !== null || kaos.borta(s))) {
          slutOm = 2.5; ljud("start");
          for (const [s, l] of lopare) if (l.mal === null) kaos.visa(s, { s: "klar", rubrik: "Loppet är slut!", text: `Du kom ${procent(l)} % av banan.` });
        }
      },
      rita() {
        rit.bakgrund("#1c4d2e");
        if (!varld.klara()) { rit.text("Laddar banan …", BREDD / 2, 360, 50); return; }
        const t = Math.max(0, tid()), rad = ordning(), H = 500, skala = H / HOJD, bredd = BREDD / skala;

        // bilden som följer ledaren
        const ledare = rad.find(([, l]) => l.mal === null) || rad[0], la = andra.get(ledare[0].nr);
        const mal = klamp((la ? la.x : bana.start.x) - bredd * 0.55, 0, bana.bredd - bredd);
        kameraX += (mal - kameraX) * 0.08;
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, BREDD, H); ctx.clip();
        ctx.scale(skala, skala);
        varld.rita(ctx, bana, kameraX, bredd, t);
        FLERA.ritaSvampar(ctx, svampar, new Set(), varld.BILD.mushroom_red, kameraX, bredd, t);
        FLERA.ritaAndra(ctx, andra, varld.figur, Object.fromEntries(spelarna.map((s) => [s.nr, s.namn])), kameraX, bredd, t, 1);
        ctx.restore();
        rit.kanttext(tid() < 0 ? String(Math.min(3, Math.ceil(-tid()))) : String(Math.max(0, Math.ceil(slutTid - t))), tid() < 0 ? BREDD / 2 : BREDD - 24, tid() < 0 ? 330 : 62, tid() < 0 ? 200 : 52, slutTid - t < 10 ? "#ffb0b8" : tid() < 0 ? "#ffd23f" : "#fff", tid() < 0 ? "center" : "right");
        if (ropTid > 0) rit.kanttext(ropat, BREDD / 2, 150, 64, "#ffd23f");
        if (slutOm) rit.kanttext("Loppet är slut!", BREDD / 2, 280, 110, "#ffd23f");

        // hela banan som karta
        const ks = (BREDD - 40) / bana.bredd, ky = 598;
        if (!karta) {
          karta = document.createElement("canvas");
          karta.width = (BREDD - 40) * 2; karta.height = Math.ceil(HOJD * ks * 2);
          const kx = karta.getContext("2d");
          kx.scale(ks * 2, ks * 2);
          for (const m of bana.mynt) m.tagen = true;                    // de blir bara prickar på kartan
          varld.rita(kx, bana, 0, bana.bredd, 0, false);
          for (const m of bana.mynt) m.tagen = false;
        }
        rit.ruta(10, H + 6, BREDD - 20, 112, 14, "#a9dcef");
        ctx.drawImage(karta, 20, ky - HOJD * ks + 14, BREDD - 40, HOJD * ks);
        for (const v of svampar) rit.cirkel(20 + v.x * ks, ky + 14 + (v.y - HOJD) * ks - 3, 4, "#ff4d5e");
        for (const [s] of [...rad].reverse()) { const a = andra.get(s.nr); if (a) { rit.cirkel(20 + a.x * ks, ky - 4 + (Math.min(a.y, HOJD) - HOJD) * ks, 17, "rgba(255,255,255,.8)"); rit.figur(s, 20 + a.x * ks, ky + 14 + (Math.min(a.y, HOJD) - HOJD) * ks, 38); } }

        // ställningen
        const b = Math.min(208, 1240 / spelarna.length);
        rad.forEach(([s, l], i) => {
          const x = BREDD / 2 + (i - (rad.length - 1) / 2) * b;
          rit.ruta(x - b / 2 + 4, 628, b - 8, 82, 14, l.mal !== null ? "#3b8f55" : "#12351f");
          rit.text(String(i + 1), x - b / 2 + 16, 682, 34, "#ffd23f", "left");
          rit.figur(s, x - b / 2 + 62, 700, 70);
          rit.text(s.namn, x - b / 2 + 92, 662, 20, FARGER[s.nr].farg, "left", 900, b - 104);
          rit.text(l.mal !== null ? svTal(l.mal, 1) + " s" : procent(l) + " %", x - b / 2 + 92, 692, 24, "#fff", "left");
        });
      },
    };
  },
});
