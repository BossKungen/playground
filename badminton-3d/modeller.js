// =====================================================================
//  3D-MODELLERNA
//  Reglerna, styrningen och bollens flykt finns i index.html. Den här
//  filen bygger hallen, spelarna och bollen som riktiga 3D-modeller
//  och visar dem med biblioteket Three.js.
//
//  I spelet är z framåt. I Three.js är z bakåt, så här byter z tecken.
// =====================================================================
(function () {
  const iRepris = () => typeof repris !== "undefined" && repris.aktiv;
  if (typeof THREE === "undefined") { ingaModeller(); return; }

  const duk = document.createElement("canvas");
  duk.id = "modeller";
  let motor;
  try {
    motor = new THREE.WebGLRenderer({ canvas: duk, antialias: true, powerPreference: "high-performance" });
  } catch (fel) { ingaModeller(); return; }
  canvas.before(duk);                       // text och mätare ritas på den vanliga duken ovanpå
  motor.outputColorSpace = THREE.SRGBColorSpace;
  motor.toneMapping = THREE.ACESFilmicToneMapping;
  motor.toneMappingExposure = 1.05;
  motor.shadowMap.enabled = true;
  motor.shadowMap.type = THREE.PCFSoftShadowMap;
  duk.addEventListener("webglcontextlost", (e) => { e.preventDefault(); duk.style.display = "none"; ingaModeller(); });

  const scen = new THREE.Scene();
  scen.background = new THREE.Color("#0d1424");
  scen.fog = new THREE.Fog("#0d1424", 26, 48);
  const kam = new THREE.PerspectiveCamera(40, 1, 1.5, 60);

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const klamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Går mjukt från a mot b. Samma fart oavsett hur snabb skärmen är.
  const mjukt = (a, b, fart, dt) => a + (b - a) * (1 - Math.exp(-fart * dt));

  // ===================================================================
  //  MATERIAL OCH SMÅ HJÄLPARE
  // ===================================================================
  function mat(farg, strav = 0.7, extra = {}) {
    return new THREE.MeshStandardMaterial({ color: farg, roughness: strav, metalness: 0, envMapIntensity: 0.5, ...extra });
  }
  function sak(form, material, foralder = scen, skugga = true) {
    const m = new THREE.Mesh(form, material);
    m.castShadow = skugga;
    m.receiveShadow = true;
    foralder.add(m);
    return m;
  }
  // En bild som målas med kod och läggs på en yta
  function bild(b, h, mala) {
    const c = document.createElement("canvas");
    c.width = b; c.height = h;
    mala(c.getContext("2d"), b, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, motor.capabilities.getMaxAnisotropy());
    return t;
  }
  let fro = 11;
  const slump = () => (fro = (fro * 16807) % 2147483647) / 2147483647;

  // ===================================================================
  //  LJUSET
  // ===================================================================
  // Ett litet rum med lysande lampor ger blänk i golv, hud och racket
  (function () {
    const rum = new THREE.Scene();
    const lada = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), new THREE.MeshBasicMaterial({ color: "#26324a", side: THREE.BackSide }));
    rum.add(lada);
    for (const x of [-5, 0, 5]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(2, 0.2, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 9, 8.4) }));
      l.position.set(x, 4.8, 0);
      rum.add(l);
    }
    const golv = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 20), new THREE.MeshBasicMaterial({ color: "#5c4630" }));
    golv.position.y = -4.8;
    rum.add(golv);
    const p = new THREE.PMREMGenerator(motor);
    scen.environment = p.fromScene(rum, 0.03).texture;
    p.dispose();
  })();
  scen.add(new THREE.HemisphereLight("#dfe9ff", "#6b5238", 0.55));
  const sol = new THREE.DirectionalLight("#fff4e0", 2.4);
  sol.position.set(-3.5, 13, 3.5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -6.5, right: 6.5, top: 10.5, bottom: -10.5, near: 2, far: 24 });
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.02;
  sol.shadow.radius = 4;
  scen.add(sol, sol.target);

  // ===================================================================
  //  HALLEN
  // ===================================================================
  const VAGG_X = 13, VAGG_Z = 16.5;

  // trägolvet
  const tra = bild(1024, 1024, (c, b, h) => {
    const rad = 32;
    for (let y = 0; y < h; y += rad) {
      let x = -slump() * 300;
      while (x < b) {
        const l = 200 + slump() * 260, ton = 46 + slump() * 9;
        c.fillStyle = "hsl(" + (25 + slump() * 5) + ",46%," + ton + "%)";
        c.fillRect(x, y, l, rad);
        c.fillStyle = "rgba(70,35,10,0.05)";
        for (let i = 0; i < 5; i++) c.fillRect(x, y + slump() * rad, l, 1.5);
        c.fillStyle = "rgba(50,25,8,0.5)";
        c.fillRect(x, y, 1.5, rad);
        x += l;
      }
      c.fillStyle = "rgba(50,25,8,0.45)";
      c.fillRect(0, y, b, 1.5);
    }
  });
  tra.wrapS = tra.wrapT = THREE.RepeatWrapping;
  tra.repeat.set(6, 6);
  tra.center.set(0.5, 0.5);
  tra.rotation = Math.PI / 2;
  const golv = sak(new THREE.PlaneGeometry(40, 44), mat("#cdb7a0", 0.42, { map: tra, envMapIntensity: 0.16 }), scen, false);
  golv.rotation.x = -Math.PI / 2;
  // Golvet, mattan och linjerna ligger nästan i samma höjd. De ritas därför först, i ordning
  // nedifrån och upp, i stället för att kortet får gissa vilken som är överst.
  golv.renderOrder = -100;
  golv.material.depthWrite = false;

  // en platt ruta på golvet, "hojd" millimeter upp så att den inte flimrar mot det under
  function matta(b, l, x, z, mm, material) {
    const m = sak(new THREE.PlaneGeometry(b, l), material, scen, false);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, mm / 1000, z);
    m.renderOrder = mm - 100;
    material.depthWrite = false;
    return m;
  }
  const knottra = bild(256, 256, (c, b, h) => {
    c.fillStyle = "#fff"; c.fillRect(0, 0, b, h);
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = "rgba(0,0,0," + slump() * 0.07 + ")";
      c.fillRect(slump() * b, slump() * h, 2, 2);
    }
  });
  knottra.wrapS = knottra.wrapT = THREE.RepeatWrapping;
  knottra.repeat.set(5, 10);
  matta(8.4, 16.2, 0, 0, 6, mat("#114b34", 0.55, { map: knottra, envMapIntensity: 0.12 }));
  matta(SIDLINJE * 2, BASLINJE * 2, 0, 0, 12, mat("#1c7a50", 0.5, { map: knottra, envMapIntensity: 0.12 }));
  const vit = mat("#ffffff", 0.6, { envMapIntensity: 0.3 });
  const L = 0.045;
  for (const s of [-1, 1]) {
    matta(L, BASLINJE * 2 + L, s * SIDLINJE, 0, 18, vit);
    matta(SIDLINJE * 2, L, 0, s * BASLINJE, 18, vit);
    matta(SIDLINJE * 2, L, 0, s * SERVE_LINJE, 18, vit);
    matta(L, BASLINJE - SERVE_LINJE, 0, s * (BASLINJE + SERVE_LINJE) / 2, 18, vit);
  }

  // väggar, tak och lampor
  const vaggMat = mat("#2a3c5e", 0.95);
  const bakvagg = sak(new THREE.PlaneGeometry(VAGG_X * 2, 12), vaggMat, scen, false);
  bakvagg.position.set(0, 6, -VAGG_Z);
  for (const s of [-1, 1]) {
    const v = sak(new THREE.PlaneGeometry(40, 12), vaggMat, scen, false);
    v.position.set(s * VAGG_X, 6, 0);
    v.rotation.y = -s * Math.PI / 2;
  }
  const balk = mat("#3a4a68", 0.6), lampa = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.55, 1.4) });
  for (const z of [-14, -9, -4]) {
    const b = sak(new THREE.BoxGeometry(VAGG_X * 2, 0.25, 0.25), balk, scen, false);
    b.position.set(0, 9.2, z);
    for (const x of [-8, -4, 0, 4, 8]) {
      const l = sak(new THREE.BoxGeometry(1.5, 0.1, 0.5), lampa, scen, false);
      l.position.set(x, 9, z);
    }
  }

  // reklamskyltarna runt planen
  function skylt(text, bredd, farg, textfarg) {
    return mat("#ffffff", 0.7, { map: bild(1024, 128, (c, b, h) => {
      c.fillStyle = farg; c.fillRect(0, 0, b, h);
      c.fillStyle = textfarg;
      c.font = "bold 84px system-ui, sans-serif";
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(text, b / 2, h / 2 + 6, b * 0.92);
    }) });
  }
  const skyltar = [skylt("FALK OPEN", 5, "#16213c", "#ffb627"), skylt("God Jul", 5, "#ffb627", "#16213c"), skylt("HELLO", 5, "#b8325f", "#ffffff")];
  function stallSkylt(i, x, z, vrid) {
    const g = new THREE.Group();
    const kant = mat("#101828", 0.8);
    const m = sak(new THREE.BoxGeometry(5.2, 0.72, 0.1), [kant, kant, kant, kant, skyltar[i % 3], kant], g);
    m.position.y = 0.4;
    m.rotation.x = -0.12;
    g.position.set(x, 0, z);
    g.rotation.y = vrid;
    scen.add(g);
  }
  for (let i = -1; i <= 1; i++) stallSkylt([1, 0, 2][i + 1], i * 5.4, -9.4, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stallSkylt(i + (s > 0 ? 1 : 2), s * 7.6, -6 + i * 5.6, -s * Math.PI / 2);

  // tv-apparaterna vid de bortre hörnen visar ställningen
  const tvBild = bild(512, 288, () => {});
  const tvSkarm = new THREE.MeshBasicMaterial({ map: tvBild, toneMapped: false });
  const tvLada = mat("#0b0e14", 0.45), tvStativ = mat("#2a3242", 0.5, { metalness: 0.4 });
  function stallTv(x, z, vrid, storlek, hogre) {
    const g = new THREE.Group();
    const lada = sak(new THREE.BoxGeometry(1.7, 1, 0.1), tvLada, g);
    lada.position.y = 1.12 + hogre;
    const skarm = sak(new THREE.PlaneGeometry(1.6, 0.9), tvSkarm, g, false);
    skarm.position.set(0, 1.12 + hogre, 0.052);
    sak(new THREE.CylinderGeometry(0.045, 0.045, 0.62 + hogre, 10), tvStativ, g).position.y = 0.31 + hogre / 2;
    sak(new THREE.BoxGeometry(0.8, 0.05, 0.5), tvStativ, g).position.y = 0.025;
    g.position.set(x, 0, z);
    g.rotation.y = vrid;
    g.scale.setScalar(storlek);
    scen.add(g);
  }
  for (const s of [-1, 1]) stallTv(s * 5.2, -7.9, -s * 0.18, 1.25, 0.35);
  let tvVisar = "";
  function visaTv() {
    const s = stallning(), nyckel = JSON.stringify(s);
    if (nyckel === tvVisar) return;                           // rita bara om när något har ändrats
    tvVisar = nyckel;
    const c = tvBild.image.getContext("2d"), b = 512, antal = s.rader[0].tal.length, kol = 96;
    c.fillStyle = "#0a1226"; c.fillRect(0, 0, b, 288);
    if (s.pagar) { c.fillStyle = "#1f3157"; c.fillRect(b - kol - 6, 0, kol + 6, 288); }
    c.textBaseline = "middle";
    s.rader.forEach((r, i) => {
      const y = 76 + i * 136;
      c.fillStyle = r.farg; c.fillRect(0, y - 52, 14, 104);
      c.fillStyle = "#ffffff";
      c.font = "bold 62px system-ui, sans-serif"; c.textAlign = "left";
      c.fillText(r.namn, 30, y + 4, b - 46 - antal * kol);
      c.font = "bold 84px system-ui, sans-serif"; c.textAlign = "center";
      r.tal.forEach((t, k) => c.fillText(t, b - 6 - (antal - k - 0.5) * kol, y + 6, kol - 22));
    });
    tvBild.needsUpdate = true;
  }

  // ===================================================================
  //  LÄKTARNA OCH PUBLIKEN
  // ===================================================================
  const publik = [];
  const steg1 = mat("#223250", 0.9), steg2 = mat("#1a2842", 0.9);
  for (let rad = 0; rad < 6; rad++) {
    const h = 0.55 + rad * 0.55, z = -11 - rad * 0.9;
    const t = sak(new THREE.BoxGeometry(VAGG_X * 2, h, 0.9), rad % 2 ? steg1 : steg2, scen, false);
    t.position.set(0, h / 2, z);
    for (let x = -11.6; x <= 11.6; x += 0.72) if (slump() > 0.14) publik.push([x + slump() * 0.14, h, z, 0]);
  }
  for (const s of [-1, 1]) for (let rad = 0; rad < 5; rad++) {
    const h = 0.5 + rad * 0.5, x = s * (8.9 + rad * 0.85);
    const t = sak(new THREE.BoxGeometry(0.85, h, 19), rad % 2 ? steg1 : steg2, scen, false);
    t.position.set(x, h / 2, -0.4);
    for (let z = -9.4; z <= 6.5; z += 0.78) if (slump() > 0.16) publik.push([x, h, z + slump() * 0.14, -s * Math.PI / 2]);
  }
  const antal = publik.length;
  const pMat = mat("#ffffff", 0.9, { envMapIntensity: 0.3 });
  const kroppar = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.19, 0.34, 2, 7), pMat, antal);
  const huvuden = new THREE.InstancedMesh(new THREE.SphereGeometry(0.125, 8, 6), pMat, antal);
  const frisyrer = new THREE.InstancedMesh(new THREE.SphereGeometry(0.138, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.52), pMat, antal);
  const armar = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.05, 0.46, 5), pMat, antal * 2);
  const TROJOR = ["#ff5d8f", "#ffb627", "#4fc3f7", "#e8edf3", "#66bb6a", "#b388ff", "#ef5350", "#26a69a", "#5c6bc0"];
  const HY = ["#f2c9a0", "#d9a074", "#8d5a3a", "#f7d9bd", "#6b4226"], HAR = ["#2b1b12", "#5a3a22", "#c89b5a", "#1a1a1f", "#8a4a2a", "#b9b9bd"];
  publik.forEach((p, i) => {
    const troja = new THREE.Color(TROJOR[Math.floor(slump() * TROJOR.length)]).multiplyScalar(0.42);
    kroppar.setColorAt(i, troja);
    armar.setColorAt(i * 2, troja); armar.setColorAt(i * 2 + 1, troja);
    huvuden.setColorAt(i, new THREE.Color(HY[Math.floor(slump() * HY.length)]).multiplyScalar(0.5));
    frisyrer.setColorAt(i, new THREE.Color(HAR[Math.floor(slump() * HAR.length)]));
    p.push(slump() * 6.28, 0.8 + slump() * 0.5);          // egen takt och hur glad man är
  });
  for (const m of [kroppar, huvuden, frisyrer, armar]) { m.frustumCulled = false; scen.add(m); }

  const docka = new THREE.Object3D();
  let publikStilla = false;
  function flyttaPublik(jubel) {
    if (jubel <= 0 && publikStilla) return;                // sitter de still behövs inget räknas om
    publikStilla = jubel <= 0;
    const kraft = LUGNT ? 0 : Math.min(1, jubel * 1.5);
    publik.forEach(([x, h, z, vrid, takt, glad], i) => {
      const hopp = Math.abs(Math.sin(tid * 7 * glad + takt)) * 0.24 * kraft * glad;
      const y = h + hopp;
      docka.rotation.set(0, vrid, 0); docka.scale.set(1, 1, 1);
      docka.position.set(x, y + 0.32, z); docka.updateMatrix(); kroppar.setMatrixAt(i, docka.matrix);
      docka.position.y = y + 0.8; docka.updateMatrix(); huvuden.setMatrixAt(i, docka.matrix);
      docka.position.y = y + 0.82; docka.updateMatrix(); frisyrer.setMatrixAt(i, docka.matrix);
      for (const s of [0, 1]) {
        const sida = s ? 1 : -1, c = Math.cos(vrid), si = Math.sin(vrid);
        const ut = sida * 0.23, upp = kraft > 0.1 ? 0.78 : 0.34;
        docka.position.set(x + ut * c, y + upp, z - ut * si);
        docka.rotation.set(0, vrid, kraft > 0.1 ? -sida * (0.25 + 0.25 * Math.sin(tid * 9 + takt)) : sida * 0.12);
        docka.updateMatrix(); armar.setMatrixAt(i * 2 + s, docka.matrix);
      }
    });
    for (const m of [kroppar, huvuden, frisyrer, armar]) m.instanceMatrix.needsUpdate = true;
  }

  // Bakom din egen sida finns också en läktare. Den syns bara i repriserna, annars står kameran i vägen.
  const narsida = new THREE.Group();
  (function () {
    const v = sak(new THREE.PlaneGeometry(VAGG_X * 2, 12), vaggMat, narsida, false);
    v.position.set(0, 6, -VAGG_Z);
    const bakre = publik.map((p, i) => [p, i]).filter(([p]) => p[3] === 0);
    for (let rad = 0; rad < 6; rad++) {
      const h = 0.55 + rad * 0.55;
      sak(new THREE.BoxGeometry(VAGG_X * 2, h, 0.9), rad % 2 ? steg1 : steg2, narsida, false).position.set(0, h / 2, -11 - rad * 0.9);
    }
    flyttaPublik(0);
    const m = new THREE.Matrix4(), f = new THREE.Color();
    for (const [kalla, per] of [[kroppar, 1], [huvuden, 1], [frisyrer, 1], [armar, 2]]) {
      const ny = new THREE.InstancedMesh(kalla.geometry, pMat, bakre.length * per);
      ny.frustumCulled = false;
      bakre.forEach(([, i], j) => {
        for (let k = 0; k < per; k++) {
          kalla.getMatrixAt(i * per + k, m); ny.setMatrixAt(j * per + k, m);
          kalla.getColorAt(i * per + k, f); ny.setColorAt(j * per + k, f);
        }
      });
      narsida.add(ny);
    }
    narsida.rotation.y = Math.PI;
    narsida.visible = false;
    scen.add(narsida);
  })();

  // ===================================================================
  //  NÄTET
  // ===================================================================
  const stal = mat("#d5dbe3", 0.35, { metalness: 0.5 });
  for (const s of [-1, 1]) {
    const st = sak(new THREE.CylinderGeometry(0.035, 0.04, NAT_TOPP, 12), stal);
    st.position.set(s * (SIDLINJE + 0.05), NAT_TOPP / 2, 0);
    const fot = sak(new THREE.BoxGeometry(0.34, 0.1, 0.6), mat("#26324a", 0.7));
    fot.position.set(s * (SIDLINJE + 0.12), 0.05, 0);
  }
  const maskor = bild(128, 128, (c, b, h) => {
    c.clearRect(0, 0, b, h);
    c.strokeStyle = "rgba(235,240,246,1)";
    c.lineWidth = 9;
    c.strokeRect(0, 0, b, h);
  });
  maskor.wrapS = maskor.wrapT = THREE.RepeatWrapping;
  maskor.repeat.set(76, 9);
  const nat = sak(new THREE.PlaneGeometry(SIDLINJE * 2 + 0.06, 0.76),
    new THREE.MeshStandardMaterial({ map: maskor, transparent: true, opacity: 0.85, side: THREE.DoubleSide, roughness: 1, depthWrite: false }), scen, false);
  nat.position.y = NAT_TOPP - 0.38;
  const band = sak(new THREE.BoxGeometry(SIDLINJE * 2 + 0.08, 0.075, 0.03), mat("#ffffff", 0.7));
  band.position.y = NAT_TOPP - 0.035;

  // ===================================================================
  //  FJÄDERBOLLEN
  // ===================================================================
  const fjadrar = bild(512, 128, (c, b, h) => {
    c.clearRect(0, 0, b, h);
    const n = 16, w = b / n;
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? "#ffffff" : "#eef2f7";
      c.beginPath();                                   // rundad topp, smalt skaft
      c.moveTo(i * w + w * 0.4, h); c.lineTo(i * w + w * 0.03, h * 0.45);
      c.quadraticCurveTo(i * w + w * 0.5, -h * 0.18, i * w + w * 0.97, h * 0.45);
      c.lineTo(i * w + w * 0.6, h); c.fill();
      c.fillStyle = "#c3ccd6"; c.fillRect(i * w + w * 0.46, 8, w * 0.08, h);
    }
    c.fillStyle = "#e8505b"; c.fillRect(0, h * 0.72, b, 6);
  });
  const fjaderboll = new THREE.Group();                 // korken pekar mot +y
  const kjol = sak(new THREE.CylinderGeometry(0.05, 0.145, 0.27, 24, 1, true),
    mat("#ffffff", 0.8, { map: fjadrar, alphaTest: 0.4, side: THREE.DoubleSide, emissive: "#ffffff", emissiveIntensity: 0.32 }), fjaderboll, false);
  fjadrar.flipY = false;                                // korken är i den smala änden
  kjol.position.y = -0.16;
  const kork = sak(new THREE.SphereGeometry(0.062, 16, 12), mat("#fff3dc", 0.6, { emissive: "#ffffff", emissiveIntensity: 0.12 }), fjaderboll, false);
  kork.position.y = 0.0;
  const korkband = sak(new THREE.CylinderGeometry(0.06, 0.058, 0.03, 16), mat("#d62839", 0.6), fjaderboll, false);
  korkband.position.y = -0.03;
  scen.add(fjaderboll);

  // ===================================================================
  //  MARKERINGAR PÅ GOLVET
  // ===================================================================
  function markering(form, farg, styrka, mm) {
    const m = new THREE.Mesh(form, new THREE.MeshBasicMaterial({ color: farg, transparent: true, opacity: styrka, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = mm / 1000;
    m.visible = false;
    m.renderOrder = mm;
    scen.add(m);
    return m;
  }
  const serveruta = markering(new THREE.PlaneGeometry(SIDLINJE, BASLINJE - SERVE_LINJE), "#ffb627", 0.32, 22);
  const landRing = markering(new THREE.RingGeometry(0.36, 0.43, 40), "#ffb627", 1, 30);
  const landFyll = markering(new THREE.CircleGeometry(0.36, 40), "#ffb627", 0.28, 28);
  const krymp = markering(new THREE.RingGeometry(0.965, 1, 56), "#ffb627", 0.75, 32);
  const sikteRing = markering(new THREE.RingGeometry(0.38, 0.47, 40), "#ffb627", 1, 34);
  const sikteFyll = markering(new THREE.CircleGeometry(0.38, 40), "#ffb627", 0.35, 33);
  const bollSkugga = markering(new THREE.CircleGeometry(0.16, 24), "#04140c", 0.55, 36);
  const prickar = Array.from({ length: 16 }, () => markering(new THREE.PlaneGeometry(0.05, 0.22), "#ffb627", 0.9, 31));

  function lagg(m, x, z, farg, skala = 1) {
    m.visible = true;
    m.position.x = x; m.position.z = -z;
    m.scale.setScalar(skala);
    if (farg) m.material.color.set(farg);
  }

  function visaMarkeringar() {
    for (const m of [serveruta, landRing, landFyll, krymp, sikteRing, sikteFyll, ...prickar]) m.visible = false;
    if (iRepris()) { lagg(bollSkugga, boll.x, boll.z); return; }
    if (lage === "serve") lagg(serveruta, -serveSida() * SIDLINJE / 2, servare.riktning * (SERVE_LINJE + BASLINJE) / 2);

    if (lage === "spel" && boll.iLuften && boll.landar && !boll.natFel) {
      const { x, z } = boll.landar;
      const min = senastSlog === datorn && !(typeof tittar !== "undefined" && tittar);      // på den stora skärmen är ringen alltid vit
      const farg = !min ? "#ffffff" : iTraffzon(du) ? "#b6ff5c" : "#ffb627";
      lagg(landRing, x, z, farg, min ? 1 : 0.7);
      landRing.material.opacity = min ? 1 : 0.5;
      if (min) {
        lagg(landFyll, x, z, farg);
        const kvar = Math.max(0, (boll.slagPunkt.tid - tid) / (boll.slagPunkt.tid - boll.slagPunkt.start));
        if (kvar > 0) lagg(krymp, x, z, farg, 0.42 + kvar * 1.5);
      }
    }

    if (arLaddning()) {
      const vantar = du.hallTid === 0;
      const mal = vantar ? { x: du.sikteX, z: 4.5 } : siktePunkt();
      const farg = vantar ? "#ffffff" : laddFarg();
      lagg(sikteRing, mal.x, mal.z, farg);
      lagg(sikteFyll, mal.x, mal.z, farg);
      const vinkel = Math.atan2(mal.x - du.x, mal.z - du.z);
      prickar.forEach((p, i) => {
        const t = (i + 1) / (prickar.length + 1);
        lagg(p, du.x + (mal.x - du.x) * t, du.z + (mal.z - du.z) * t, farg);
        p.rotation.z = -vinkel;
      });
    }
    lagg(bollSkugga, boll.x, boll.z);
  }

  // ===================================================================
  //  SPELARNA
  //  Varje spelare byggs av delar: bål, huvud, armar, ben och racket.
  //  Händer och fötter får en plats, och så räknar koden ut hur
  //  armbågar och knän måste böjas för att det ska stämma.
  // ===================================================================
  const HOFT = 0.93, OVERARM = 0.27, UNDERARM = 0.27, LAR = 0.43, VAD = 0.43;

  // En rund kroppsdel längs y, från 0 till längden. Punkterna är [höjd, radie].
  function svarvad(punkter, material, foralder, delar = 16) {
    const kurva = new THREE.CatmullRomCurve3(punkter.map(([y, r]) => V(r, y, 0)));
    const linje = kurva.getPoints(punkter.length * 4).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y));
    return sak(new THREE.LatheGeometry(linje, delar, Math.PI), material, foralder);
  }

  function byggSpelare({ troja, trojaMork, shorts, hy, har, namn, land, skor }) {
    const rot = new THREE.Group();                      // står på golvet och vrids åt rätt håll
    const kropp = new THREE.Group();                    // lutas när man kastar sig
    rot.add(kropp);
    scen.add(rot);
    const hud = mat(hy, 0.55), tyg = mat(troja, 0.8), byxa = mat(shorts, 0.8), strumpa = mat("#f4f6fa", 0.9);
    const harMat = mat(har, 0.75), sko = mat("#fbfcff", 0.5), sula = mat(skor, 0.6);

    // bålen med namn och land på ryggen
    const bal = new THREE.Group();
    kropp.add(bal);
    let ryggnamn = namn, ryggland = land;
    // en rad mitt på ryggen, med mindre text när den är lång
    const ryggrad = (c, b, t, storlek, y) => {
      const typsnitt = (s) => (c.font = "bold " + s + "px system-ui, sans-serif");
      typsnitt(storlek);
      typsnitt(Math.min(storlek, storlek * 310 / c.measureText(t).width));
      c.fillText(t, b / 2, y);
    };
    const malaTroja = (c, b, h) => {
      c.fillStyle = troja; c.fillRect(0, 0, b, h);
      c.fillStyle = trojaMork;
      c.fillRect(b * 0.2, 0, b * 0.1, h); c.fillRect(b * 0.7, 0, b * 0.1, h);   // ränder i sidorna
      c.fillRect(0, h * 0.95, b, h * 0.05);
      c.fillStyle = "#ffffff"; c.textAlign = "center";
      ryggrad(c, b, ryggnamn, 104, h * 0.44);
      ryggrad(c, b, ryggland, 74, h * 0.62);
    };
    const tryck = bild(1024, 512, malaTroja);
    const brost = svarvad([[-0.07, 0.168], [0.02, 0.163], [0.14, 0.16], [0.28, 0.182], [0.39, 0.194], [0.47, 0.17], [0.53, 0.1], [0.56, 0.066]],
      mat("#ffffff", 0.78, { map: tryck }), bal, 28);
    brost.scale.z = 0.68;
    const hals = svarvad([[0.5, 0.06], [0.58, 0.052], [0.66, 0.055]], hud, bal, 12);
    hals.scale.z = 0.95;
    const krage = sak(new THREE.TorusGeometry(0.066, 0.013, 8, 20), mat(trojaMork, 0.8), bal);
    krage.rotation.x = Math.PI / 2; krage.position.y = 0.553;
    const byxTopp = svarvad([[-0.17, 0.12], [-0.12, 0.172], [-0.03, 0.18], [0.04, 0.168]], byxa, bal, 22);
    byxTopp.scale.z = 0.74;

    // huvudet
    const huvud = new THREE.Group();
    huvud.position.y = 0.75;
    bal.add(huvud);
    const skalle = sak(new THREE.SphereGeometry(0.125, 24, 18), hud, huvud);
    skalle.scale.set(0.9, 1.08, 0.98);
    const kak = sak(new THREE.SphereGeometry(0.082, 16, 12), hud, huvud);
    kak.position.set(0, -0.07, -0.032); kak.scale.set(0.95, 0.8, 0.95);
    const frisyr = sak(new THREE.SphereGeometry(0.135, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), harMat, huvud);
    frisyr.scale.set(0.93, 1.08, 1.02); frisyr.position.set(0, 0.012, 0.012); frisyr.rotation.x = 0.42;
    for (let i = 0; i < 9; i++) {                        // några tofsar så att håret inte är en boll
      const t = sak(new THREE.ConeGeometry(0.038, 0.085, 6), harMat, huvud);
      const v = -1.2 + i * 0.3;
      t.position.set(Math.sin(v) * 0.075, 0.125 + (i % 2) * 0.012, -0.055 + Math.cos(i * 2.1) * 0.05);
      t.rotation.set(-0.9 + (i % 3) * 0.35, 0, -v * 0.6);
    }
    const pannband = sak(new THREE.TorusGeometry(0.121, 0.014, 8, 28), mat("#ffffff", 0.8), huvud);
    pannband.rotation.x = Math.PI / 2 + 0.16; pannband.scale.set(0.95, 1.03, 1.5); pannband.position.y = 0.045;
    const vitt = mat("#ffffff", 0.3), svart = mat("#1c1512", 0.3);
    for (const s of [-1, 1]) {
      const ora = sak(new THREE.SphereGeometry(0.028, 10, 8), hud, huvud);
      ora.position.set(s * 0.115, -0.012, 0.008); ora.scale.set(0.5, 1.1, 0.8);
      const oga = sak(new THREE.SphereGeometry(0.021, 12, 10), vitt, huvud, false);
      oga.position.set(s * 0.043, 0.002, -0.108); oga.scale.set(1, 1.15, 0.6);
      const pupill = sak(new THREE.SphereGeometry(0.0125, 10, 8), svart, huvud, false);
      pupill.position.set(s * 0.042, 0.002, -0.119); pupill.scale.z = 0.6;
      const bryn = sak(new THREE.BoxGeometry(0.044, 0.01, 0.014), harMat, huvud, false);
      bryn.position.set(s * 0.044, 0.034, -0.115); bryn.rotation.z = -s * 0.14;
    }
    const nasa = sak(new THREE.SphereGeometry(0.017, 10, 8), hud, huvud);
    nasa.position.set(0, -0.026, -0.126); nasa.scale.set(0.85, 1.2, 1);
    const mun = sak(new THREE.TorusGeometry(0.026, 0.005, 6, 12, Math.PI), mat("#8c3b34", 0.6), huvud, false);
    mun.position.set(0, -0.058, -0.112); mun.rotation.z = Math.PI;

    // armar och ben
    const lem = (punkter, material) => svarvad(punkter, material, kropp, 14);
    const led = (r, material) => sak(new THREE.SphereGeometry(r, 14, 10), material, kropp);
    const arm = () => ({
      over: lem([[0, 0.052], [0.1, 0.05], [0.2, 0.042], [OVERARM, 0.04]], hud),
      arm: lem([[-0.02, 0.076], [0.05, 0.08], [0.15, 0.073], [0.165, 0.06]], tyg),
      axel: led(0.077, tyg),
      armbage: led(0.041, hud),
      under: lem([[0, 0.04], [0.07, 0.045], [0.18, 0.034], [UNDERARM, 0.028]], hud),
      hand: led(0.044, hud),
    });
    const ben = () => {
      const b = {
        lar: lem([[0, 0.088], [0.12, 0.086], [0.3, 0.066], [LAR, 0.055]], hud),
        byxben: lem([[-0.03, 0.098], [0.08, 0.112], [0.22, 0.112], [0.26, 0.108]], byxa),
        hoft: led(0.1, byxa),
        kna: led(0.056, hud),
        vad: lem([[0, 0.054], [0.1, 0.062], [0.24, 0.045], [VAD, 0.036]], hud),
        strumpa: lem([[0.2, 0.053], [0.3, 0.046], [0.4, 0.042], [VAD, 0.043]], strumpa),
        fot: new THREE.Group(),
      };
      const ov = sak(new THREE.SphereGeometry(0.06, 14, 10), sko, b.fot);
      ov.scale.set(0.82, 0.8, 1.9); ov.position.set(0, -0.026, -0.045);
      const hal = sak(new THREE.SphereGeometry(0.05, 12, 8), sko, b.fot);
      hal.scale.set(0.9, 1.1, 1); hal.position.set(0, 0, 0.022);
      const su = sak(new THREE.CapsuleGeometry(0.05, 0.125, 4, 12), sula, b.fot);
      su.rotation.x = Math.PI / 2; su.scale.z = 0.36; su.position.set(0, -0.064, -0.042);
      kropp.add(b.fot);
      return b;
    };

    // racketen, handtaget i handen och huvudet längs +y
    const racket = new THREE.Group();
    kropp.add(racket);
    const grepp = sak(new THREE.CylinderGeometry(0.016, 0.018, 0.17, 10), mat("#22262e", 0.9), racket);
    grepp.position.y = 0.0;
    const skaft = sak(new THREE.CylinderGeometry(0.006, 0.007, 0.28, 8), mat(trojaMork, 0.3, { metalness: 0.4 }), racket);
    skaft.position.y = 0.22;
    const ram = sak(new THREE.TorusGeometry(0.115, 0.0095, 8, 36), mat("#e53935", 0.3, { metalness: 0.3 }), racket);
    ram.scale.y = 1.24; ram.position.y = 0.495;
    const strangar = bild(256, 256, (c, b, h) => {
      c.clearRect(0, 0, b, h);
      c.strokeStyle = "#ffffff"; c.lineWidth = 3;
      for (let i = 8; i < b; i += 20) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.moveTo(0, i); c.lineTo(b, i); c.stroke(); }
      c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(0, 0, b, h);
    });
    const nat2 = sak(new THREE.CircleGeometry(0.113, 28), new THREE.MeshStandardMaterial({ map: strangar, transparent: true, side: THREE.DoubleSide, roughness: 0.5, depthWrite: false }), racket, false);
    nat2.scale.y = 1.24; nat2.position.y = 0.495;

    return {
      bytNamn(nytt, nyttLand) {
        if (nytt === ryggnamn && nyttLand === ryggland) return;
        ryggnamn = nytt; ryggland = nyttLand;
        malaTroja(tryck.image.getContext("2d"), tryck.image.width, tryck.image.height);
        tryck.needsUpdate = true;
      },
      rot, kropp, bal, huvud, racket, armar: { h: arm(), v: arm() }, ben: { h: ben(), v: ben() },
      // det som rör sig mjukt från bild till bild
      vrid: 0, lutning: 0, sidlut: 0, vridBal: 0, hopp: 0, kast: 0,
      hand: V(0.3, 1.2, -0.35), racketDit: V(0, 0.8, -0.5), vanster: V(-0.3, 1.1, -0.3), huvudX: 0, huvudY: 0,
    };
  }

  let modellDu = byggSpelare({ troja: "#f7a81b", trojaMork: "#1d2a4a", shorts: "#1d2a4a", hy: "#efc19a", har: "#4a2c1a", namn: "DU", land: "SWEDEN", skor: "#f7a81b" });
  let modellDatorn = byggSpelare({ troja: "#2f9fe0", trojaMork: "#0e3a63", shorts: "#f1f4f9", hy: "#b97b50", har: "#17120f", namn: "DATORN", land: "DENMARK", skor: "#2f9fe0" });

  // ---------- leder ----------
  const UPP = V(0, 1, 0), tQ = new THREE.Quaternion(), tV = V(), tV2 = V(), tM = new THREE.Matrix4();
  const X = V(), Y = V(), Z = V();
  // Lägger en kroppsdel med början i a och riktad mot b
  function rikta(del, a, b) {
    del.position.copy(a);
    del.quaternion.setFromUnitVectors(UPP, tV.subVectors(b, a).normalize());
  }
  // Var hamnar armbågen eller knäet? "at" säger åt vilket håll det böjs.
  function boj(a, mal, l1, l2, at, ut) {
    const d = tV.subVectors(mal, a);
    const langd = klamp(d.length(), 0.08, l1 + l2 - 0.002);
    d.normalize();
    mal.copy(a).addScaledVector(d, langd);               // når man inte ända fram sträcks armen helt
    const langs = (l1 * l1 - l2 * l2 + langd * langd) / (2 * langd);
    const ut2 = Math.sqrt(Math.max(0, l1 * l1 - langs * langs));
    const tvars = tV2.copy(at).addScaledVector(d, -at.dot(d)).normalize();
    return ut.copy(a).addScaledVector(d, langs).addScaledVector(tvars, ut2);
  }

  const axel = V(), mitt = V(), handV = V(), hoft = V(), fotV = V(), kna = V(), bojAt = V();
  function stallArm(a, axeln, handen, at) {
    boj(axeln, handen, OVERARM, UNDERARM, at, mitt);
    rikta(a.over, axeln, mitt); rikta(a.arm, axeln, mitt); rikta(a.under, mitt, handen);
    a.axel.position.copy(axeln); a.armbage.position.copy(mitt); a.hand.position.copy(handen);
  }

  // Racketarmens ställningar. Allt räknas från axeln: [åt höger, uppåt, framåt].
  const POSE = {
    redo:   { hand: [0.06, -0.2, 0.36],   racket: [-0.25, 0.8, 0.55],  vanster: [-0.04, -0.22, 0.33], vrid: 0.1 },
    bak:    { hand: [0.2, 0.14, -0.14],   racket: [0.15, 0.55, -0.75], vanster: [-0.08, 0.34, 0.34],  vrid: -0.75 },
    efter:  { hand: [-0.3, -0.3, 0.32],   racket: [-0.6, -0.6, 0.5],   vanster: [-0.16, -0.32, -0.1], vrid: 0.7 },
    serve:  { hand: [0.2, -0.46, -0.08],  racket: [0.25, -0.75, -0.3], vanster: null,                 vrid: -0.35 },
    vinst:  { hand: [0.12, 0.5, 0.06],    racket: [0.1, 1, 0],         vanster: [-0.14, 0.46, 0.1],   vrid: 0 },
    deppig: { hand: [0.08, -0.5, 0.06],   racket: [0.1, -0.8, 0.5],    vanster: [-0.06, -0.52, 0.04], vrid: 0 },
  };
  const blandaPose = (a, b, t) => ({
    hand: a.hand.map((v, i) => v + (b.hand[i] - v) * t), racket: a.racket.map((v, i) => v + (b.racket[i] - v) * t),
    vanster: (a.vanster || b.vanster).map((v, i) => v + ((b.vanster || a.vanster)[i] - v) * t), vrid: a.vrid + (b.vrid - a.vrid) * t,
  });

  function valjPose(p) {
    if (p.slagTimer > 0) {
      if (!p.harTraffat) return { pose: POSE.bak, fart: 26 };
      const t = 1 - p.slagTimer / INST.slagTid;           // 0.4 när racketen träffar, 1 när slaget är klart
      const d = p.traff || [0.15, 0.9, 0.45];
      const traff = { hand: d.map((v) => v * 0.52), racket: d, vanster: [-0.18, -0.12, 0.12], vrid: 0.15 };
      if (t < 0.5) return { pose: traff, fart: 60 };
      return { pose: blandaPose(traff, POSE.efter, klamp((t - 0.5) / 0.3, 0, 1)), fart: 30 };
    }
    if (lage === "serve" && servare === p) return { pose: POSE.serve, fart: 10 };
    if ((lage === "paus" || lage === "slut") && senastVinnare) return { pose: senastVinnare === p ? POSE.vinst : POSE.deppig, fart: 7 };
    // datorn drar racketen bakåt när bollen närmar sig, och du när du håller in SLÅ
    const pa = p === du ? du.laddar && bollTillDig() : lage === "spel" && senastSlog === du && boll.iLuften && boll.slagPunkt.tid - tid < 0.45;
    return pa ? { pose: POSE.bak, fart: 12 } : { pose: POSE.redo, fart: 9 };
  }

  let senastVinnare = null, harBytt = false;

  // ===================================================================
  //  DOMARNA
  //  Huvuddomaren sitter i en hög stol vid nätets ena ände och servedomaren mitt emot.
  //  Sex linjedomare sitter i linje med sin linje: en för varje baslinje och en för varje halv sidlinje.
  //  De visar tecken först när bollen har landat.
  // ===================================================================
  const domarMat = mat("#ffffff", 0.8, { vertexColors: true });
  // Slår ihop många färgade former till en enda, så att domarna är snabba att rita
  function slaIhop(delar) {
    const plats = [], normal = [], farg = [], ordning = [];
    for (const [form, f, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of delar) {
      const g = form.clone().applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
      const start = plats.length / 3, antal = g.attributes.position.count, c = new THREE.Color(f);
      plats.push(...g.attributes.position.array); normal.push(...g.attributes.normal.array);
      for (let i = 0; i < antal; i++) farg.push(c.r, c.g, c.b);
      for (const i of g.index.array) ordning.push(start + i);
    }
    const ut = new THREE.BufferGeometry();
    ut.setAttribute("position", new THREE.Float32BufferAttribute(plats, 3));
    ut.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
    ut.setAttribute("color", new THREE.Float32BufferAttribute(farg, 3));
    ut.setIndex(ordning);
    return ut;
  }
  const lada = (b, h, d) => new THREE.BoxGeometry(b, h, d), ror = (r1, r2, h) => new THREE.CylinderGeometry(r1, r2, h, 10);
  const klot = (r) => new THREE.SphereGeometry(r, 14, 10), kapsel = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
  const D_OVER = 0.27, D_UNDER = 0.27;
  const domargrupp = new THREE.Group();
  scen.add(domargrupp);

  // En sittande person som tittar åt minus z. "sits" är sitsens höjd.
  function byggDomare(x, z, vrid, sits, troja, hy, har, stol) {
    const byxa = "#1b2233", sko = "#0d1017", h = sits + 0.1;
    const delar = [...stol,
      [kapsel(0.15, 0.3), troja, 0, h + 0.28, 0], [kapsel(0.075, 0.26), troja, 0, h + 0.46, 0, 0, 0, Math.PI / 2],
      [ror(0.045, 0.05, 0.1), hy, 0, h + 0.58, 0], [klot(0.14), byxa, 0, h, 0]];
    for (const s of [-1, 1]) delar.push(
      [kapsel(0.075, 0.32), byxa, s * 0.1, h, -0.2, Math.PI / 2], [kapsel(0.058, 0.3), byxa, s * 0.1, h - 0.24, -0.42],
      [kapsel(0.045, 0.12), sko, s * 0.1, h - 0.43, -0.48, Math.PI / 2]);
    const rot = new THREE.Group();
    rot.position.set(x, 0, z);
    rot.rotation.y = vrid;
    domargrupp.add(rot);
    sak(slaIhop(delar), domarMat, rot);
    const huvud = sak(slaIhop([[klot(0.12), hy], [new THREE.SphereGeometry(0.129, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), har, 0, 0.012, 0.012, 0.42],
      [klot(0.022), hy, 0, -0.015, -0.12], [klot(0.017), "#1c1512", -0.042, 0.015, -0.108], [klot(0.017), "#1c1512", 0.042, 0.015, -0.108]]), domarMat, rot);
    huvud.position.set(0, h + 0.73, 0);
    const over = slaIhop([[kapsel(0.055, D_OVER - 0.02), troja, 0, D_OVER / 2, 0]]);
    const under = slaIhop([[kapsel(0.04, D_UNDER - 0.04), hy, 0, D_UNDER / 2, 0], [klot(0.055), hy, 0, D_UNDER + 0.02, 0]]);
    const arm = (s) => ({ s, over: sak(over, domarMat, rot), under: sak(under, domarMat, rot), axel: V(s * 0.2, h + 0.46, 0), hand: V(s * 0.11, h + 0.1, -0.33) });
    return { x, z, vrid, h, rot, huvud, armar: [arm(-1), arm(1)], tecken: "" };
  }
  const STAL = "#8d97a8", SITS = "#26324a";
  const lagStol = [[lada(0.46, 0.05, 0.44), SITS, 0, 0.42, 0], [lada(0.46, 0.4, 0.05), SITS, 0, 0.72, 0.21],
    ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [ror(0.018, 0.018, 0.42), STAL, a * 0.2, 0.21, b * 0.18]))];
  const hogStol = [[lada(0.6, 0.06, 0.5), SITS, 0, 1.52, 0], [lada(0.6, 0.5, 0.05), SITS, 0, 1.85, 0.25], [lada(0.6, 0.04, 0.3), SITS, 0, 1.02, -0.5],
    ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [ror(0.026, 0.026, 1.56), STAL, a * 0.34, 0.76, b * 0.32 - 0.08, b * -0.12, 0, a * 0.09])),
    ...[0.3, 0.62].map((y) => [ror(0.018, 0.018, 0.76), STAL, 0, y, -0.52 + y * 0.12, 0, 0, Math.PI / 2]),
    ...[-1, 1].map((a) => [lada(0.05, 0.04, 0.42), STAL, a * 0.31, 1.76, -0.02])];
  const BLA_TROJA = "#24508f", MORK = "#20242e";
  const huvuddomare = byggDomare(-4.35, 0, -Math.PI / 2, 1.55, MORK, "#e9b994", "#6d6f78", hogStol);
  const servedomare = byggDomare(4.35, 0, Math.PI / 2, 0.45, MORK, "#8d5a3a", "#17120f", lagStol);
  // Linjedomarna. z är spelets z, så plus är den bortre halvan när du är gul.
  const linjedomare = [];
  const HYER = ["#efc19a", "#b97b50", "#f7d9bd", "#6b4226", "#e0a87c", "#d9a074"], HARF = ["#2b1b12", "#c89b5a", "#5a3a22", "#17120f", "#8a4a2a", "#3b2a20"];
  function linjedomaren(linje, x, z, vrid) {
    const i = linjedomare.length;
    linjedomare.push(Object.assign(byggDomare(x, -z, vrid, 0.45, BLA_TROJA, HYER[i], HARF[i], lagStol), linje));
  }
  for (const s of [-1, 1]) {
    linjedomaren({ bas: s }, s * 4.35, s * BASLINJE, s * Math.PI / 2);
    for (const k of [-1, 1]) linjedomaren({ sida: k, halva: s }, k * SIDLINJE, s * 8.3, s > 0 ? Math.PI : 0);
  }

  const allaDomare = [huvuddomare, servedomare, ...linjedomare];
  let domslut = null;                                         // vad domarna visar, och hur länge sedan bollen landade
  function domaren() {                                        // körs en gång när bollen har landat
    const s = harBytt ? -1 : 1, x = boll.x * s, z = boll.z * s;
    const serveFel = duellSlag === 1 && senastVinnare !== senastSlog;
    const uteBas = Math.abs(z) > BASLINJE + 0.03, uteSida = Math.abs(x) > SIDLINJE + 0.03, halva = z < 0 ? -1 : 1;
    const minBas = linjedomare.find((d) => d.bas === halva), minSida = linjedomare.find((d) => d.halva === halva && d.sida === (x < 0 ? -1 : 1));
    const tecken = new Map();
    if (!boll.natFel) {
      if (uteBas) tecken.set(minBas, "ute");
      if (uteSida) tecken.set(minSida, "ute");
      // inne: den som sitter vid den närmaste linjen pekar på den
      if (!uteBas && !uteSida && !serveFel) tecken.set(BASLINJE - Math.abs(z) < SIDLINJE - Math.abs(x) ? minBas : minSida, "inne");
    }
    // huvuddomaren visar med armen vem som fick poängen
    tecken.set(huvuddomare, (senastVinnare === du) !== harBytt ? "hoger" : "vanster");
    domslut = { tecken, tid };
  }
  const dMal = V(), dBoj = V(), dMitt = V(), dBoll = V();
  function stallDomare(dt) {
    domargrupp.rotation.y = harBytt ? Math.PI : 0;            // samma domare på samma plats, sett från andra sidan
    if (lage !== "paus" && lage !== "slut") domslut = null;
    for (const d of allaDomare) {
      const gatt = domslut ? tid - domslut.tid : 0;
      const t = domslut && gatt > (d === huvuddomare ? 0.55 : 0.2) ? domslut.tecken.get(d) || "" : "";
      for (const a of d.armar) {
        dMal.set(a.s * 0.11, d.h + 0.1, -0.33);                                               // händerna i knät
        dBoj.set(a.s, -0.4, 0.3);
        if (t === "ute") { dMal.set(a.s * 0.78, d.h + 0.5, -0.03); dBoj.set(0, -1, 0); }       // båda armarna rakt ut
        if (t === "inne" && a.s > 0) { dMal.set(0.14, d.h + 0.3, -0.52); dBoj.set(1, -0.5, 0); } // pekar på linjen
        if (t === "hoger" && a.s > 0 || t === "vanster" && a.s < 0) { dMal.set(a.s * 0.76, d.h + 0.6, -0.12); dBoj.set(0, -1, 0); }
        a.hand.lerp(dMal, 1 - Math.exp(-14 * dt));
        dMal.copy(a.hand);
        boj(a.axel, dMal, D_OVER, D_UNDER, dBoj, dMitt);
        rikta(a.over, a.axel, dMitt); rikta(a.under, dMitt, dMal);
      }
      // huvudet följer bollen
      dBoll.set(boll.x, boll.y, -boll.z);
      d.rot.worldToLocal(dBoll).sub(d.huvud.position);
      d.huvud.rotation.set(klamp(Math.atan2(dBoll.y, Math.hypot(dBoll.x, dBoll.z)), -0.5, 0.6), klamp(Math.atan2(-dBoll.x, -dBoll.z), -1.2, 1.2), 0, "YXZ");
    }
  }
  function stallSpelare(m, p, dt) {
    const r = p.riktning;
    // farten och bollen sedda från spelaren: åt höger och framåt
    const hoger = p.vx * r, fram = p.vz * r, fart = Math.hypot(hoger, fram), spring = Math.min(1, fart / 3);
    const nereNu = nere(p);
    const { pose, fart: snabbt } = valjPose(p);

    // vrid kroppen lite åt det håll man springer, och helt när man kastar sig
    let vrid = fram > -1 ? Math.atan2(hoger, Math.max(1.5, Math.abs(fram))) * 0.62 * spring : -hoger * 0.05;
    if (nereNu) vrid = Math.atan2(p.kastX * r, p.kastZ * r);
    m.vrid = mjukt(m.vrid, vrid, nereNu ? 30 : 10, dt);
    let kast = 0;
    if (p.kastTimer > 0) kast = Math.min(1, (INST.kastTid - p.kastTimer) / 0.12);
    else if (p.liggTimer > 0) kast = Math.min(1, p.liggTimer / 0.22);
    m.kast = mjukt(m.kast, kast, 30, dt);
    const k = m.kast;

    m.rot.position.set(p.x, p.y, -p.z);
    m.rot.rotation.y = (r > 0 ? 0 : Math.PI) - m.vrid;
    m.kropp.rotation.x = -k * 1.47;
    m.kropp.position.y = k * 0.13;

    // höften och bålen
    const luft = p.y > 0.03, smash = p.slagTyp === "smash" && p.harTraffat && p.slagTimer > 0;
    const fram2 = klamp(fram, -4, 4), stax = lage === "serve" || spring > 0.5 ? 0.045 : 0.085;
    const huk = (luft ? 0 : stax + Math.abs(Math.sin(p.steg)) * -0.045 * spring + Math.sin(tid * 5.2) * 0.008) * (1 - k);
    const deppar = pose === POSE.deppig;
    m.lutning = mjukt(m.lutning, k > 0.2 ? -0.12 : deppar ? 0.42 : 0.17 + fram2 * 0.045 + (smash ? 0.32 : 0) + (pose === POSE.bak ? -0.2 : 0), 14, dt);
    m.sidlut = mjukt(m.sidlut, hoger * 0.035 + (p.slagTimer > 0 && p.traff && !nereNu ? p.traff[0] * 0.3 : 0), 14, dt);
    m.vridBal = mjukt(m.vridBal, nereNu ? 0 : pose.vrid, 18, dt);
    m.bal.position.set(0, HOFT - huk, 0);
    m.bal.rotation.set(-m.lutning, -m.vridBal * 0.75 + 0, -m.sidlut, "YXZ");
    m.bal.updateMatrix();

    // huvudet tittar på bollen
    const bx = (boll.x - p.x) * r, bz = (boll.z - p.z) * r, by = boll.y - p.y - 1.65;
    const hv = klamp(Math.atan2(bx, Math.max(0.4, bz)) - m.vrid + m.vridBal * 0.75, -1.1, 1.1);
    const hu = klamp(Math.atan2(by, Math.hypot(bx, bz)), -0.5, 0.7);
    m.huvudX = mjukt(m.huvudX, k > 0.2 ? 0.9 : deppar ? -0.35 : hu + m.lutning * 0.8, 12, dt);
    m.huvudY = mjukt(m.huvudY, k > 0.2 || deppar ? 0 : -hv, 12, dt);
    m.huvud.rotation.set(m.huvudX, m.huvudY, 0, "YXZ");

    // racketarmen
    axel.set(0.215, 0.445, 0).applyMatrix4(m.bal.matrix);
    let h = pose.hand, rd = pose.racket;
    if (nereNu) { h = [0.02, 0.53, 0.06]; rd = [0.02, 1, 0.12]; }
    else if (p.slagTimer > 0 && p.traff) {                // riktningen till bollen är från planen, inte från kroppen
      const c = Math.cos(m.vrid), s = Math.sin(m.vrid), vand = (v) => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c];
      h = vand(h); rd = vand(rd);
    }
    const f1 = 1 - Math.exp(-(nereNu ? 30 : snabbt) * dt);
    m.hand.lerp(tV.set(h[0], h[1], -h[2]), f1);
    m.racketDit.lerp(tV.set(rd[0], rd[1], -rd[2]).normalize(), f1);
    handV.copy(axel).add(m.hand);
    stallArm(m.armar.h, axel, handV, bojAt.set(0.75, -0.55, 0.45));
    // racketen ligger längs riktningen, med strängarna vända framåt
    Y.copy(m.racketDit).normalize();
    Z.set(0, 0, 1).addScaledVector(Y, -Y.z);
    if (Z.lengthSq() < 0.02) Z.set(0, 1, 0).addScaledVector(Y, -Y.y);
    Z.normalize(); X.crossVectors(Y, Z);
    m.racket.quaternion.setFromRotationMatrix(tM.makeBasis(X, Y, Z));
    m.racket.position.copy(handV).addScaledVector(Y, 0.03);

    // vänsterarmen håller balansen, eller bollen när man servar
    axel.set(-0.215, 0.445, 0).applyMatrix4(m.bal.matrix);
    if (nereNu) tV.set(-0.2, 0.36, -0.2);
    else if (pose.vanster) tV.set(pose.vanster[0], pose.vanster[1], -pose.vanster[2]);
    else tV.set(-0.33, 1.08, -0.42).sub(axel);
    if (spring > 0.3 && pose === POSE.redo) tV.z += Math.sin(p.steg) * 0.16 * spring;
    m.vanster.lerp(tV, 1 - Math.exp(-14 * dt));
    handV.copy(axel).add(m.vanster);
    stallArm(m.armar.v, axel, handV, bojAt.set(-0.75, -0.6, 0.35));

    // benen
    const c = Math.cos(m.vrid), s = Math.sin(m.vrid);
    const gx = fart > 0.1 ? (hoger * c - fram * s) / fart : 0, gz = fart > 0.1 ? (hoger * s + fram * c) / fart : 0;
    m.hopp = mjukt(m.hopp, luft ? 1 : 0, 16, dt);
    for (const sida of [-1, 1]) {
      const b = sida > 0 ? m.ben.h : m.ben.v;
      const svang = Math.sin(p.steg) * sida * 0.42 * spring, lyft = Math.max(0, Math.cos(p.steg) * sida) * 0.24 * spring;
      hoft.set(sida * 0.095, -0.06, 0).applyMatrix4(m.bal.matrix);
      const bred = 0.19 - 0.07 * spring;
      fotV.set(sida * bred + gx * svang, 0.09 + lyft, -gz * svang + (sida > 0 ? 0.07 : -0.09) * (1 - spring));
      if (m.hopp > 0.01) fotV.lerp(tV.set(sida * 0.14, sida > 0 ? 0.3 : 0.16, sida > 0 ? 0.34 : 0.12), m.hopp);
      if (k > 0.01) fotV.lerp(tV.set(sida * 0.15, sida > 0 ? 0.12 : 0.02, sida > 0 ? 0.2 : 0.02), k);
      boj(hoft, fotV, LAR, VAD, bojAt.set(sida * 0.22, 0, -1), kna);
      rikta(b.lar, hoft, kna); rikta(b.byxben, hoft, kna); rikta(b.vad, kna, fotV); rikta(b.strumpa, kna, fotV);
      b.hoft.position.copy(hoft); b.kna.position.copy(kna); b.fot.position.copy(fotV);
      b.fot.rotation.set(k > 0.3 ? -1.1 * k : -lyft * 2.2 - m.hopp * 0.7, -sida * 0.16, 0);
    }
  }

  // ===================================================================
  //  VISA ALLT
  // ===================================================================
  let kvalitet = Math.min(devicePixelRatio || 1, 2);

  // Samma kamera som i den tecknade vyn, så att styrningen känns likadan
  function storlek() {
    motor.setPixelRatio(kvalitet);
    motor.setSize(bredd, hojd, false);
    kam.near = 1.5;
    kam.aspect = bredd / hojd;
    kam.fov = 2 * Math.atan(hojd / 2 / kamera.skala) * 180 / Math.PI;
    kam.setViewOffset(bredd, hojd, 0, hojd / 2 - kamera.mittY, bredd, hojd);
    kam.updateProjectionMatrix();
  }

  // Går det trögt? Då blir bilden lite mindre skarp, och till sist stängs skuggorna av.
  let forra = 0, langsamma = 0, raknade = 0;
  function hallFarten() {
    const nu = performance.now(), ms = nu - forra;
    forra = nu;
    if (ms > 200) return;                                 // man bytte flik eller så
    raknade++;
    if (ms > 24) langsamma++;
    if (raknade < 90) return;
    if (langsamma > 40) {
      if (kvalitet > 0.8) { kvalitet = Math.max(0.75, kvalitet * 0.75); storlek(); }
      else if (motor.shadowMap.enabled) {
        motor.shadowMap.enabled = false;
        sol.castShadow = false;
        scen.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
      }
    }
    raknade = langsamma = 0;
  }

  // Kameran i repriserna. Den kan stå var som helst och räknar själv ut var saker hamnar på skärmen.
  const punkt = V();
  function reprisKamera(dt) {
    const k = repris.kamera(dt), sidled = bredd / hojd;
    kam.clearViewOffset();
    kam.near = 0.2;
    kam.aspect = sidled;
    kam.fov = sidled > 1.2 ? 42 : Math.min(72, 2 * Math.atan(Math.tan(0.44) / sidled) * 180 / Math.PI);
    kam.updateProjectionMatrix();
    kam.position.set(k.plats[0], k.plats[1], -k.plats[2]);
    kam.lookAt(k.titta[0], k.titta[1], -k.titta[2]);
    kam.updateMatrixWorld();
    // den som sitter precis framför kameran skulle skymma
    for (const d of allaDomare) { d.rot.getWorldPosition(punkt); d.rot.visible = Math.hypot(punkt.x - kam.position.x, punkt.z - kam.position.z) > 3; }
  }
  function projiceraRepris(x, y, z) {
    punkt.set(x, y, -z).applyMatrix4(kam.matrixWorldInverse);
    const djup = -punkt.z;
    if (djup < 0.3) return { x: -9999, y: 100, s: 1 };
    const s = hojd / 2 / Math.tan(kam.fov * Math.PI / 360) / djup;
    return { x: bredd / 2 + punkt.x * s, y: hojd / 2 - punkt.y * s, s };
  }

  let forraTid3d = 0, forraLage = "", iReprisen = false;
  const riktning = V();
  function rita3d() {
    const dt = klamp(tid - forraTid3d, 0, 0.1);
    forraTid3d = tid;
    if (forraLage !== lage && (lage === "paus" || lage === "slut")) { senastVinnare = servare; domaren(); }
    forraLage = lage;

    // kameran följer med lite i sidled, och skakar vid en smash
    kamera.x = mjukt(kamera.x, du.x * 0.22, 3, dt);
    const skak = LUGNT ? 0 : skakning;
    kam.position.set(kamera.x + Math.sin(tid * 90) * skak * 0.18, kamera.y + Math.cos(tid * 75) * skak * 0.14, -kamera.z);
    kam.rotation.set(-Math.atan2(kamera.sin, kamera.cos), 0, 0);
    if (iRepris()) reprisKamera(dt);
    if (iReprisen !== iRepris()) { iReprisen = iRepris(); narsida.visible = iReprisen; if (!iReprisen) { for (const d of allaDomare) d.rot.visible = true; storlek(); } }

    visaTv();
    stallDomare(dt);
    stallSpelare(modellDu, du, dt);
    stallSpelare(modellDatorn, datorn, dt);
    flyttaPublik(hurra);
    visaMarkeringar();

    // bollen: korken pekar i flygriktningen. Långt bort ritas den lite större så att den syns.
    fjaderboll.position.set(boll.x, Math.max(0.07, boll.y), -boll.z);
    riktning.set(boll.vx, boll.vy, -boll.vz);
    if (riktning.lengthSq() > 0.01) fjaderboll.quaternion.setFromUnitVectors(UPP, riktning.normalize());
    fjaderboll.scale.setScalar(iReprisen ? 0.8 : klamp(34 / projicera(boll.x, boll.y, boll.z).s, 1.1, 2));

    motor.render(scen, kam);

    // text, mätare och svans ovanpå
    ctx.clearRect(0, 0, bredd, hojd);
    ritaSvans();
    ritaTraffRing();
    ritaMatare();
    ritaRop();
    ritaPoang();
    ritaMeddelande();
    hallFarten();
  }

  modeller = {
    storlek,
    projicera: projiceraRepris,
    rita: rita3d,
    // Namnen på tröjorna. Med blaDu = true har du den blå spelaren och motståndaren den gula.
    lag(blaDu, mittNamn, mittLand, namn, land) {
      if (blaDu !== harBytt) { [modellDu, modellDatorn] = [modellDatorn, modellDu]; harBytt = blaDu; }
      modellDu.bytNamn(mittNamn, mittLand); modellDatorn.bytNamn(namn, land);
    },
    visa(pa) { duk.style.display = pa ? "block" : "none"; if (!pa) kamera.x = 0; raknade = langsamma = 0; },
    // till för den som vill titta närmare från konsolen
    kam, scen, motor,
    get modellDu() { return modellDu; }, get modellDatorn() { return modellDatorn; },
  };
  storlek();
  visaVy();
})();
