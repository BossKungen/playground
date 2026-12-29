// =====================================================================
//  BOWLINGBANAN: måtten, käglorna och hur de ramlar. Används både på den
//  stora skärmen och i mobilen. Ett mått på 1 är halva banans bredd.
//  x = åt sidan (0 är mitten), y = framåt från linjen där man släpper klotet.
// =====================================================================
const BOWLINGBANA = (function () {
  const KLOT = 0.21, KAGLA = 0.115, FORSTA = 6, RANNA = 1.17, VAGG = 1.35, SLUT = 8.2;
  const platser = [];                                              // tio käglor i en triangel med spetsen mot spelaren
  for (let rad = 0; rad < 4; rad++) for (let i = 0; i <= rad; i++) platser.push({ x: (i - rad / 2) * 0.58, y: FORSTA + rad * 0.5 });

  // Ett kast. "star" säger vilka käglor som står, som en lista med true och false.
  function kast(star, x, lut, fart) {
    const langd = Math.hypot(lut, 1);
    const klot = { x, y: 0, vx: fart * lut / langd, vy: fart / langd, r: KLOT, m: 5, ranna: false, ute: false };
    const kaglor = platser.map((p, i) => ({ i, x: p.x, y: p.y, vx: 0, vy: 0, r: KAGLA, m: 1, star: star[i], borta: !star[i], v: 0, vv: 0 }));
    let tid = 0, framme = 0, smallar = 0;
    function krock(a, b, avstand) {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001;
      if (d >= avstand) return false;
      const nx = dx / d, ny = dy / d, mot = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (mot <= 0) return false;
      const j = 1.65 * mot / (1 / a.m + 1 / b.m);
      a.vx -= j / a.m * nx; a.vy -= j / a.m * ny;
      b.vx += j / b.m * nx; b.vy += j / b.m * ny;
      return true;
    }
    function valt(k) {
      if (!k.star) return;
      k.star = false; smallar++;
      const s = (Math.random() - 0.5) * 0.7;                       // en kägla ramlar aldrig exakt likadant
      [k.vx, k.vy] = [k.vx * Math.cos(s) - k.vy * Math.sin(s), k.vx * Math.sin(s) + k.vy * Math.cos(s)];
      k.vv = (Math.random() - 0.5) * 16;
      k.v = Math.atan2(k.vx, k.vy);
    }
    function steg(dt) {
      tid += dt;
      if (!klot.ute) {
        klot.x += klot.vx * dt; klot.y += klot.vy * dt;
        if (!klot.ranna && Math.abs(klot.x) > 1) { klot.ranna = true; klot.x = Math.sign(klot.x) * RANNA; klot.vx = 0; klot.vy = Math.max(klot.vy, 3); }
        if (klot.y > SLUT || klot.y < -1) klot.ute = true;
        if (klot.y > FORSTA - 0.4 && !framme) framme = tid;
      }
      for (const k of kaglor) {
        if (k.borta) continue;
        if (!klot.ranna && !klot.ute && krock(klot, k, KLOT + KAGLA)) valt(k);
        if (k.star) continue;
        k.x += k.vx * dt; k.y += k.vy * dt; k.v += k.vv * dt;
        const f = Math.hypot(k.vx, k.vy), brom = f ? Math.max(0, f - 4.5 * dt) / f : 0;
        k.vx *= brom; k.vy *= brom; k.vv *= 1 - 2 * dt;
        if (Math.abs(k.x) > VAGG - 0.1) { k.x = Math.sign(k.x) * (VAGG - 0.1); k.vx *= -0.5; }
        if (k.y > SLUT) k.borta = true;
        for (const n of kaglor) if (n.star && !n.borta && krock(k, n, 0.3)) valt(n);     // en liggande kägla når längre
      }
    }
    return {
      klot, kaglor,
      get ranna() { return klot.ranna; },
      get smallar() { return smallar; },
      uppdatera(dt) { for (let kvar = dt; kvar > 0; kvar -= 1 / 300) steg(Math.min(kvar, 1 / 300)); },
      get klart() { return tid > 8 || (framme && tid - framme > 0.7 && klot.ute && kaglor.every((k) => k.borta || k.star || Math.hypot(k.vx, k.vy) < 0.1)); },
    };
  }

  // En kägla med foten i (x, y) som är h hög. Med v snurrar den runt mitten, liggande.
  function rita(c, x, y, h, v) {
    c.save();
    c.translate(x, y);
    if (v !== undefined) { c.rotate(v); c.translate(0, h / 2); }
    else { c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(0, 0, h * 0.2, h * 0.08, 0, 0, Math.PI * 2); c.fill(); }
    c.scale(h, h);
    c.beginPath();
    c.moveTo(-0.09, 0);
    c.bezierCurveTo(-0.24, -0.3, -0.17, -0.48, -0.075, -0.66);
    c.bezierCurveTo(-0.06, -0.74, -0.12, -0.8, -0.1, -0.9);
    c.bezierCurveTo(-0.07, -1.03, 0.07, -1.03, 0.1, -0.9);
    c.bezierCurveTo(0.12, -0.8, 0.06, -0.74, 0.075, -0.66);
    c.bezierCurveTo(0.17, -0.48, 0.24, -0.3, 0.09, 0);
    c.closePath();
    c.fillStyle = "#fffdf6"; c.fill();
    c.lineWidth = 0.03; c.strokeStyle = "#8b7f9c"; c.stroke();
    c.fillStyle = "#e8313f"; c.fillRect(-0.075, -0.77, 0.15, 0.045); c.fillRect(-0.08, -0.69, 0.16, 0.045);
    c.restore();
  }
  function klot(c, x, y, r, farg, rull = 0) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = farg; c.fill();
    c.lineWidth = Math.max(1.5, r * 0.09); c.strokeStyle = "rgba(20,12,50,.6)"; c.stroke();
    const u = ((rull % 2) + 2) % 2 - 1;                            // hålen rullar runt med klotet
    if (Math.abs(u) < 0.8) { c.fillStyle = "rgba(20,12,50,.75)"; for (const [hx, hy] of [[-0.2, 0], [0.2, 0], [0, 0.28]]) { c.beginPath(); c.arc(x + hx * r, y + (hy - u) * r * 0.75, r * 0.11, 0, Math.PI * 2); c.fill(); } }
    c.beginPath(); c.arc(x - r * 0.35, y - r * 0.4, r * 0.2, 0, Math.PI * 2); c.fillStyle = "rgba(255,255,255,.5)"; c.fill();
  }
  return { KLOT, FORSTA, RANNA, VAGG, SLUT, platser, kast, rita, klot };
})();
