// =====================================================================
//  DUELLENS MÅLTAVLA: samma på den stora skärmen och i mobilen
//  Platser räknas från mitten av tavlan. 1 = tavlans ytterkant.
// =====================================================================
const DUELLMAL = {
  rundor: ["Kvartsfinal", "Semifinal", "Final"],

  // Tio ringar: 10 poäng mitt i prick, 1 poäng längst ut och 0 utanför
  poang(x, y) { return Math.max(0, 10 - Math.floor(Math.hypot(x, y) * 10)); },

  // Var tavlan är efter t sekunder. Stilla i kvartsfinalen, åt sidorna i semifinalen och i en åtta i finalen.
  plats(runda, t) {
    const r = INST.duell.rorelse[runda], v = Math.max(0, t) * Math.PI * 2 / r.varv;
    return { x: Math.sin(v) * r.sidled, y: Math.sin(v * 2) * r.hojdled };
  },

  rita(c, x, y, R) {
    const cirkel = (r, farg) => { c.beginPath(); c.arc(x, y, r * R, 0, Math.PI * 2); c.fillStyle = farg; c.fill(); };
    cirkel(1.05, "#0c1330");
    for (let i = 10; i >= 1; i--) cirkel(i / 10, i === 1 ? "#f0353f" : i > 6 ? (i % 2 ? "#e9e2cf" : "#fffaf0") : i % 2 ? "#26366f" : "#1b2857");
  },

  // En färgfläck med mitten i (x, y). Den ljusa pricken visar exakt var skottet tog.
  flack(c, x, y, r, farg, fro) {
    c.fillStyle = farg;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 7; i++) {
      const v = fro + i * 0.9, langt = r * (0.7 + 0.55 * Math.abs(Math.sin(fro * 7 + i * 2.3)));
      c.beginPath(); c.arc(x + Math.cos(v) * langt, y + Math.sin(v) * langt, r * (0.2 + 0.16 * Math.abs(Math.cos(fro * 3 + i))), 0, Math.PI * 2); c.fill();
    }
    c.beginPath(); c.arc(x, y, r * 0.3, 0, Math.PI * 2); c.fillStyle = "#fff"; c.fill();
    c.lineWidth = r * 0.12; c.strokeStyle = "#14121f"; c.stroke();
  },
};
