// DUELLEN: en turnering i prickskytte med kvartsfinal, semifinal och final.
// Alla dueller i en omgång skjuts samtidigt. Datorspelare fyller de tomma platserna.
SPELEN.push({
  id: "duell", namn: "Duellen", ikon: "🔫", farg: "#1d2f6f",
  regler: ["Dra siktet mot prickens mitt och tryck på SKJUT! Du har tre skott, och mitt i prick ger 10 poäng.", "Flest poäng går vidare: kvartsfinal, semifinal och final. Datorspelare tar de tomma platserna."],
  skapa(spelarna, kaos) {
    const D = INST.duell, M = DUELLMAL, fx = effekter();
    const FARG_DATOR = ["#ff7a45", "#d3dbea", "#4fe0e0", "#c6e84a", "#ff9ee8", "#e8c15a", "#9fb0ff"];
    const NAMN_DATOR = ["Robo-Rut", "Plåt-Pelle", "Sikt-Sven", "Prick-Berit", "Skruv-Sara", "Darr-Doris", "Bult-Bosse"];
    const blanda = (l) => l.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);

    // Lottningen sprider ut spelarna, så att de möts så sent som möjligt
    const stol = Array(8).fill(null), datornamn = blanda(NAMN_DATOR);
    const nyDeltagare = (d) => ({ vunna: 0, summa: 0, skott: [], sikte: null, skjutit: false, ...d });
    blanda(spelarna).forEach((s, i) => { stol[[0, 4, 2, 6, 1, 5, 3, 7][i]] = nyDeltagare({ s, namn: s.namn, farg: FARGER[s.nr].farg }); });
    for (let i = 0, n = 0; i < 8; i++) if (!stol[i]) { stol[i] = nyDeltagare({ s: null, namn: datornamn[n], farg: FARG_DATOR[n], skicklig: slump(0.85, 1.2) }); n++; }

    const omgangar = [stol];                 // vilka som är med i kvartsfinal, semifinal, final, och till sist vinnaren
    let runda = 0, dueller = [], fas = "", kvar = 0, pass = 0, extra = false, tid = 0, start = 0, slutTid = 0, klart = false;

    const manniskor = (lista) => lista.filter((d) => d.s);
    const alla = () => dueller.flatMap((d) => d.par);
    const antal = () => (extra ? 1 : D.skott);
    const visa = (d) => kaos.visa(d.s, { s: "duell", r: pass, runda, extra, kvar: antal() - d.skott.length, summa: d.summa, start, slut: slutTid });

    // ---------- turneringens gång ----------
    function visaTradet() {
      fas = "trad"; kvar = runda ? D.tradTid : D.tradTid + 1;
      if (runda < 3) {
        dueller = [];
        const med = omgangar[runda];
        for (let i = 0; i < med.length; i += 2) dueller.push({ par: [med[i], med[i + 1]], vinnare: null, klar: false });
        for (const d of med) { d.summa = 0; d.skott = []; d.sikte = null; }
        for (const duell of dueller) duell.par.forEach((d, i) => {
          if (d.s) kaos.visa(d.s, { s: "klar", rubrik: M.rundor[runda] + "!", text: "Du möter " + (duell.par[1 - i].s ? "en annan spelare" : "en datorspelare") + ". Gör dig redo att sikta!", farg: "#1d2f6f" });
        });
      }
      ljud("intro");
    }
    function borjaSkjuta(sarskilj) {
      extra = sarskilj; pass++; tid = 0; fas = "skjut";
      kvar = extra ? D.extraTid : D.rundTid;
      start = Math.round(kaos.nu()); slutTid = Math.round(start + kvar * 1000);
      for (const duell of dueller) {
        if (duell.klar) continue;
        for (const d of duell.par) {
          d.skott = []; d.sikte = null;
          if (d.s) visa(d); else datornSiktar(d);
        }
      }
      ljud("start");
    }
    function slutSkjutet() {
      const d0 = (d) => (d.skott[0] ? Math.hypot(d.skott[0].x, d.skott[0].y) : 99);
      for (const duell of dueller) {
        if (duell.klar) continue;
        const [a, b] = duell.par;
        // Lika: ett skott till var. Då avgör vem som är närmast mitten.
        let skillnad = extra ? d0(b) - d0(a) : a.summa - b.summa;
        if (extra && !skillnad) skillnad = Math.random() - 0.5;
        if (!skillnad) continue;
        duell.klar = true;
        duell.vinnare = skillnad > 0 ? a : b;
        duell.vinnare.vunna++;
      }
      fas = "visa"; kvar = D.visaTid;
      for (const duell of dueller) for (const d of duell.par) {
        d.sikte = null;
        if (!d.s) continue;
        const vann = duell.vinnare === d, resultat = duell.par.map((p) => p.summa), stallning = duell.par[0] === d ? resultat : resultat.reverse();
        kaos.visa(d.s, !duell.klar ? { s: "klar", rubrik: "Lika!", text: "Ett skott till var. Närmast mitten vinner!", farg: "#8a5a00" }
          : { s: "klar", rubrik: vann ? (runda === 2 ? "Du vann turneringen!" : "Du är vidare!") : "Du åkte ut", text: stallning.join("–") + " i " + M.rundor[runda].toLowerCase() + "en.", farg: vann ? "#1c7a4d" : "#1d2f6f" });
      }
      ljud("ratt");
    }
    function nastaOmgang() {
      omgangar.push(dueller.map((d) => d.vinnare));
      runda++;
      // Är bara datorspelare kvar avgörs resten direkt
      while (runda < 3 && !manniskor(omgangar[runda]).length) {
        const med = omgangar[runda], vidare = [];
        for (let i = 0; i < med.length; i += 2) { const v = valj([med[i], med[i + 1]]); v.vunna++; vidare.push(v); }
        omgangar.push(vidare);
        runda++;
      }
      visaTradet();
      if (runda === 3) { kvar = 4; ljud("fanfar"); }
    }

    // ---------- skotten ----------
    function traff(d, x, y) {
      const skott = { x, y, p: M.poang(x, y), fro: Math.random() * 6 };
      d.skott.push(skott);
      d.sikte = null;
      if (!extra) d.summa += skott.p;
      d.skjutit = true;
      const y0 = yta(dueller.findIndex((q) => q.par.includes(d))), m = M.plats(runda, tid);
      const px = y0.x + (m.x + x) * y0.R, py = y0.y + (m.y + y) * y0.R;
      ljud("traff");
      fx.stank(px, py, d.farg, skott.p === 10 ? 18 : 7, skott.p === 10 ? 260 : 130);
      fx.text(skott.p === 10 ? "MITT I PRICK!" : skott.p ? String(skott.p) : "Bom", px, py - 24, d.farg, skott.p === 10 ? 38 : 30);
      if (skott.p === 10) ljud("ratt");
    }
    const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.random() * Math.PI * 2);
    function datornSiktar(d) {
      const spridning = D.datorSpridning[runda] * d.skicklig, v = Math.random() * 7;
      d.plan = { fran: { x: Math.cos(v), y: Math.sin(v) * 0.8 }, till: { x: klamp(normal() * spridning, -1.4, 1.4), y: klamp(normal() * spridning, -1.2, 1.2) }, borjan: tid + 0.4, langd: slump(2, 4.2) };
    }
    function datornSkjuter(d) {
      if (d.skott.length >= antal()) return;
      const p = d.plan, u = klamp((tid - p.borjan) / p.langd, 0, 1), k = u * u * (3 - 2 * u), m = M.plats(runda, tid), darr = 0.16 * (1 - u);
      if (u >= 1) { traff(d, p.till.x, p.till.y); datornSiktar(d); return; }
      d.sikte = { x: m.x + p.fran.x + (p.till.x - p.fran.x) * k + darr * Math.sin(tid * 5), y: m.y + p.fran.y + (p.till.y - p.fran.y) * k + darr * Math.sin(tid * 6.3) };
    }

    // ---------- var saker ritas ----------
    function yta(i) {                        // mitten av tavlan och tavlans storlek för duell nummer i
      if (runda === 0) return { x: i % 2 ? 960 : 320, y: i < 2 ? 224 : 548, R: 122, bredd: 624, hojd: 312 };
      if (runda === 1) return { x: i ? 960 : 320, y: 316, R: 165, bredd: 624, hojd: 640 };
      return { x: 640, y: 386, R: 210, bredd: 1264, hojd: 640 };
    }
    function gubbe(d, x, y, st, bild) {      // fötterna i (x, y)
      if (d.s) { rit.figur(d.s, x, y, st, bild); return; }
      const b = st * 0.62;
      ctx.fillStyle = "#8d99b8"; ctx.fillRect(x - st * 0.025, y - st * 0.92, st * 0.05, st * 0.2);
      rit.cirkel(x, y - st * 0.92, st * 0.07, d.farg);
      rit.ruta(x - b * 0.38, y - st * 0.3, b * 0.76, st * 0.3, st * 0.06, "#8d99b8");
      rit.ruta(x - b / 2, y - st * 0.76, b, st * 0.48, st * 0.11, d.farg);
      rit.ruta(x - b * 0.38, y - st * 0.66, b * 0.76, st * 0.26, st * 0.07, "#14121f");
      const glad = bild === "hit" ? 0.35 : 1;
      for (const o of [-1, 1]) { ctx.fillStyle = "#fff"; ctx.fillRect(x + o * b * 0.18 - st * 0.035, y - st * 0.53 - st * 0.05 * glad, st * 0.07, st * 0.1 * glad); }
    }
    function ritaDuell(duell, i) {
      const o = yta(i), vx = o.x - o.bredd / 2, hogt = runda === 1;
      rit.ruta(vx, runda ? 72 : o.y - 156, o.bredd, o.hojd, 24, "#16245a");
      const m = M.plats(runda, tid), mx = o.x + m.x * o.R, my = o.y + m.y * o.R;
      if (runda) { ctx.strokeStyle = "#33468f"; ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(o.x, hogt ? 520 : 690); ctx.stroke(); }
      M.rita(ctx, mx, my, o.R);
      for (const d of duell.par) for (const s of d.skott) M.flack(ctx, mx + s.x * o.R, my + s.y * o.R, Math.max(9, o.R * 0.06), d.farg, s.fro);
      if (fas === "skjut") for (const d of duell.par) if (d.sikte) DARTTAVLA.sikte(ctx, o.x + d.sikte.x * o.R, o.y + d.sikte.y * o.R, runda === 2 ? 18 : 13, d.farg);

      duell.par.forEach((d, j) => {
        const st = runda === 2 ? 190 : 96, kant = runda === 2 ? 150 : 82, x = j ? vx + o.bredd - kant : vx + kant;
        const golv = hogt ? 650 : runda === 2 ? 440 : o.y + 6, forlorat = fas === "visa" && duell.klar && duell.vinnare !== d;
        const vann = fas === "visa" && duell.vinnare === d;
        ctx.globalAlpha = forlorat ? 0.45 : 1;
        gubbe(d, x, golv, st, forlorat ? "hit" : "front");
        const tx = hogt ? (j ? x - 68 : x + 68) : x, just = hogt ? (j ? "right" : "left") : "center", ty = golv + (hogt ? -62 : 0);
        rit.text(d.namn, tx, ty + (runda === 2 ? 40 : 28), runda === 2 ? 34 : 22, d.farg, just, 900, runda === 2 ? 260 : 148);
        rit.text(String(d.summa), tx, ty + (runda === 2 ? 122 : 82), runda === 2 ? 84 : 52, vann ? "#ffd23f" : "#fff", just);
        const n = D.skott, steg = runda === 2 ? 58 : 40, sy = hogt ? golv + 32 : ty + (runda === 2 ? 168 : 112);
        for (let k = 0; k < n; k++) {
          const s = d.skott[k], sx = x + (k - (n - 1) / 2) * steg, r = runda === 2 ? 25 : 17;
          if (extra && !duell.klar && k) continue;
          rit.cirkel(sx, sy, r, s ? (s.p === 10 ? "#ffd23f" : d.farg) : "rgba(255,255,255,.14)");
          if (s) rit.text(String(s.p), sx, sy + r * 0.38, r * 1.1, "#14121f");
        }
        ctx.globalAlpha = 1;
        if (vann) rit.kanttext(runda === 2 ? "VINNER!" : "VIDARE!", x, golv - st - 8 , runda === 2 ? 44 : 26, "#ffd23f");
      });
      if (fas === "visa" && !duell.klar) rit.kanttext("LIKA! Skiljeskott", o.x, o.y + 14, 44, "#ffd23f");
      if (fas === "skjut" && extra && duell.klar) rit.kanttext("Klar", o.x, o.y + 14, 44, "#fff");
    }
    function ritaTradet() {
      rit.kanttext(runda < 3 ? M.rundor[runda] : omgangar[3][0].namn + " vann turneringen!", BREDD / 2, 66, 56, "#ffd23f");
      const B = 272, H = 56, X = [28, 346, 664, 982], Y = (r, i) => 104 + 75 * (i * 2 ** r + (2 ** r - 1) / 2);
      ctx.strokeStyle = "#4a62bd"; ctx.lineWidth = 4;
      for (let r = 0; r < 3; r++) for (let i = 0; i < 8 / 2 ** r; i++) {
        const x = X[r] + B, y = Y(r, i) + H / 2, y2 = Y(r + 1, i >> 1) + H / 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 23, y); ctx.lineTo(x + 23, y2); ctx.lineTo(X[r + 1], y2); ctx.stroke();
      }
      for (let r = 0; r < 4; r++) for (let i = 0; i < 8 / 2 ** r; i++) {
        const d = omgangar[r] && omgangar[r][i], y = Y(r, i), ute = d && d.vunna < r + (r < runda ? 1 : 0) && r < 3;
        rit.ruta(X[r], y, B, H, 16, !d ? "#16245a" : r === 3 ? "#ffd23f" : r === runda ? "#3a56c4" : "#243682");
        if (!d) { rit.text(r === 3 ? "🏆" : "?", X[r] + B / 2, y + 38, 28, "#5f77cf"); continue; }
        ctx.globalAlpha = ute ? 0.4 : 1;
        gubbe(d, X[r] + 36, y + 52, 50, "front");
        rit.text(d.namn, X[r] + 70, y + 37, 25, r === 3 ? "#14121f" : d.farg, "left", 900, B - 84);
        ctx.globalAlpha = 1;
      }
    }

    visaTradet();
    return {
      handelse(s, m) {
        const duell = dueller.find((q) => q.par.some((d) => d.s === s)), d = duell && duell.par.find((q) => q.s === s);
        if (!d || m.t !== "skott" || fas !== "skjut" || duell.klar || m.r !== pass || d.skott.length >= antal()) return;
        if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
        traff(d, klamp(m.x, -2, 2), klamp(m.y, -1.6, 1.6));
        visa(d);
      },
      uppdatera(dt) {
        fx.uppdatera(dt);
        if (klart) return;
        const forut = Math.ceil(kvar);
        kvar -= dt;
        if (fas === "trad") {
          if (kvar > 0) return;
          if (runda < 3) { borjaSkjuta(false); return; }
          klart = true;
          kaos.slut(manniskor(stol).map((d) => ({
            s: d.s, varde: d.vunna * 1000 + d.summa, inget: !d.skjutit,
            text: d.vunna === 3 ? "Vann turneringen" : !d.skjutit ? "Inga skott" : ["Kvartsfinal", "Semifinal", "Tvåa"][d.vunna] + ", " + d.summa + " p",
          })));
          return;
        }
        if (fas === "visa") {
          if (kvar <= 0) { if (dueller.every((d) => d.klar)) nastaOmgang(); else borjaSkjuta(true); }
          return;
        }
        tid = (kaos.nu() - start) / 1000;    // samma klocka som i mobilerna, så att tavlan är på samma ställe
        if (kvar < 5 && kvar > 0 && Math.ceil(kvar) !== forut) ljud("tick");
        for (const duell of dueller) {
          if (duell.klar) continue;
          for (const d of duell.par) {
            if (!d.s) { datornSkjuter(d); continue; }
            const [x, y] = kaos.spak(d.s), pa = d.skott.length < antal() && (x || y);     // 0, 0 = siktar inte
            if (!pa) d.sikte = null;
            else if (!d.sikte) d.sikte = { x: x * 1.6, y: y * 1.6 };
            else { const k = Math.min(1, dt * 12); d.sikte.x += (x * 1.6 - d.sikte.x) * k; d.sikte.y += (y * 1.6 - d.sikte.y) * k; }
          }
        }
        // vänta in de sista skotten från mobilerna
        if (kvar < -0.6 || dueller.every((q) => q.klar || q.par.every((d) => d.skott.length >= antal() || (d.s && kaos.borta(d.s))))) slutSkjutet();
      },
      rita() {
        rit.bakgrund("#1d2f6f");
        if (fas === "trad") ritaTradet();
        else {
          rit.kanttext(M.rundor[runda] + (extra ? ": skiljeskott" : ""), 24, 48, 38, "#fff", "left");
          if (fas === "skjut") rit.kanttext(String(Math.max(0, Math.ceil(kvar))), BREDD - 24, 52, 46, kvar < 5 ? "#ff8b8b" : "#ffd23f", "right");
          dueller.forEach(ritaDuell);
        }
        fx.rita();
      },
      test: { omgangar, get dueller() { return dueller; }, get fas() { return fas; }, get runda() { return runda; }, get extra() { return extra; } },
    };
  },
});
