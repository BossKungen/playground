// =====================================================================
//  DARTTAVLAN: samma tavla på den stora skärmen och i mobilen
//  Platser räknas från mitten av tavlan. 1 = ytterkanten på dubbelringen.
// =====================================================================
const DARTTAVLA = {
  tal: [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5],     // medurs, 20 överst
  // Ringarna är bredare än på en riktig tavla, så att de går att träffa på en mobil
  mitten: 0.07, halvmitten: 0.16, trippel: [0.54, 0.65], dubbel: [0.89, 1],
  kant: 1.2,                                 // hela tavlan, med siffrorna

  // Vad ger en pil här? { p: poäng, namn, sort: "mitten", "trippel", "dubbel", "enkel" eller "miss" }
  poang(x, y) {
    const r = Math.hypot(x, y), T = DARTTAVLA;
    if (r <= T.mitten) return { p: 50, namn: "Mitt i prick!", sort: "mitten" };
    if (r <= T.halvmitten) return { p: 25, namn: "25", sort: "enkel" };
    if (r > 1) return { p: 0, namn: "Miss", sort: "miss" };
    const n = T.tal[Math.round((Math.atan2(x, -y) / (Math.PI * 2) * 20 + 20)) % 20];
    if (r >= T.dubbel[0]) return { p: n * 2, namn: "Dubbel " + n, sort: "dubbel" };
    if (r >= T.trippel[0] && r <= T.trippel[1]) return { p: n * 3, namn: "Trippel " + n, sort: "trippel" };
    return { p: n, namn: String(n), sort: "enkel" };
  },

  // Rita tavlan med mitten i (x, y). R är avståndet ut till dubbelringens kant.
  rita(c, x, y, R) {
    const T = DARTTAVLA, bit = Math.PI / 10;
    const cirkel = (r, farg) => { c.beginPath(); c.arc(x, y, r * R, 0, Math.PI * 2); c.fillStyle = farg; c.fill(); };
    cirkel(T.kant + 0.03, "#0b0d14"); cirkel(T.kant, "#1c1f2b");
    T.tal.forEach((n, i) => {
      const a = i * bit - Math.PI / 2 - bit / 2, jamn = i % 2 === 0;
      const falt = (r, farg) => { c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * R, a, a + bit); c.closePath(); c.fillStyle = farg; c.fill(); };
      const ljus = jamn ? "#23262f" : "#f6e7c6", stark = jamn ? "#e23b43" : "#1f9d5b";
      falt(T.dubbel[1], stark); falt(T.dubbel[0], ljus); falt(T.trippel[1], stark); falt(T.trippel[0], ljus);
    });
    c.strokeStyle = "rgba(214,220,232,.75)"; c.lineWidth = Math.max(1, R * 0.006);
    for (let i = 0; i < 20; i++) {
      const a = (i + 0.5) * bit;
      c.beginPath(); c.moveTo(x + Math.cos(a) * R * T.halvmitten, y + Math.sin(a) * R * T.halvmitten); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.stroke();
    }
    for (const r of [...T.dubbel, ...T.trippel]) { c.beginPath(); c.arc(x, y, r * R, 0, Math.PI * 2); c.stroke(); }
    cirkel(T.halvmitten, "#1f9d5b"); cirkel(T.mitten, "#e23b43");
    c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `900 ${R * 0.12}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    T.tal.forEach((n, i) => { const a = i * bit - Math.PI / 2; c.fillText(n, x + Math.cos(a) * R * 1.1, y + Math.sin(a) * R * 1.1); });
    c.textBaseline = "alphabetic";
  },

  // En pil som sitter i tavlan, med spetsen i (x, y). Pricken visar var den träffade.
  pil(c, x, y, st, farg) {
    c.save(); c.translate(x, y); c.scale(st, st); c.rotate(-0.6);
    c.lineCap = "round";
    c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(10, 34); c.stroke();
    c.strokeStyle = "#e8ecf5"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 14); c.stroke();
    c.strokeStyle = "#4b5266"; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, 27); c.stroke();
    c.fillStyle = farg; c.strokeStyle = "#14121f"; c.lineWidth = 2; c.lineJoin = "round";
    c.beginPath(); c.moveTo(0, 27); c.lineTo(11, 36); c.lineTo(11, 52); c.lineTo(0, 45); c.lineTo(-11, 52); c.lineTo(-11, 36); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, 0, 4.5, 0, Math.PI * 2); c.fill(); c.stroke();
    c.restore();
  },

  // Siktet
  sikte(c, x, y, r, farg) {
    for (const [bredd, f] of [[r * 0.42, "rgba(10,10,20,.8)"], [r * 0.2, farg]]) {
      c.strokeStyle = f; c.lineWidth = bredd; c.lineCap = "round";
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + a * r * 0.55, y + b * r * 0.55); c.lineTo(x + a * r * 1.5, y + b * r * 1.5); }
      c.stroke();
    }
    c.beginPath(); c.arc(x, y, r * 0.14, 0, Math.PI * 2); c.fillStyle = farg; c.fill();
  },
};
