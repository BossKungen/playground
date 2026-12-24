// =====================================================================
//  ALLES MINISPELSKAOS – INSTÄLLNINGAR
//  Ändra en siffra, ladda om sidan och se vad som händer!
// =====================================================================
const INST = {
  minstSpelare: 2,
  maxSpelare: 6,
  introTid: 8,                 // sekunder som reglerna visas före varje spel
  tavlaTid: 12,                // sekunder som topplistan visas mellan spelen
  poang: [6, 5, 4, 3, 2, 1],   // poäng för plats 1, 2, 3 …
  sistaSpeletGanger: 2,        // sista spelet ger så många gånger poängen

  stockar: {                   // LOG DODGE
    antal: 40,                 // så många stockar kommer som mest
    mellan: 2.0,               // sekunder mellan stockarna i början …
    mellanMinst: 0.72,         // … och när det går som snabbast
    resa: 2.1,                 // sekunder en stock syns innan den är framme, i början …
    resaMinst: 1.1,            // … och när det går som snabbast
    snabbare: 0.945,           // varje stock kommer så här mycket tätare än den förra (1 = lika)
    aktion: 0.55,              // sekunder ett hopp eller en duckning varar
  },
  mus: {                       // TYST SOM EN MUS
    gangtid: 9,                // sekunder det tar att smyga hela vägen
    speltid: 60,
    efterVinnaren: 12,         // sekunder de andra får på sig efter den första
    bortvand: [1.1, 3.4],      // så länge tittar katten bort (minst, mest)
    varning: [0.45, 0.8],      // så länge vrider den på öronen innan den vänder sig om
    tittar: [1.1, 2.2],
    fint: 0.3,                 // chansen att katten bara låtsas vända sig om
    nad: 0.25,                 // sekunder man har på sig att stanna när den tittar
  },
  drag: {                      // DRAG RACE
    bana: 175,
    startTid: 4,               // sekunder nedräkningen tar
    vaxlar: [1.6, 1.8, 2.0, 2.2, 2.4],   // sekunder tills motorn varvar för högt, på växel 1, 2, 3 …
    // Fälten på varvmätaren (1 = för högt varv). Grönt är minst och ger mest kraft.
    orange: [0.66, 1.02],
    gult: [0.77, 0.95],
    gront: [0.84, 0.88],
    // Vad som händer: farten gånger så mycket, och sedan extra gas eller hackande motor i så många sekunder
    kraft: {
      gron:   { fart: 1.05, turbo: 1.0 },
      gul:    { fart: 1.0,  turbo: 0.25 },
      orange: { fart: 0.85, hack: 0.4 },
      miss:   { fart: 0.55, hack: 0.8 },
    },
    efterVinnaren: 14,
  },
  potatis: {                   // HOT POTATO
    stubin: [9, 18],           // sekunder tills den smäller (minst, mest)
    fart: 215,                 // hur snabbt man springer …
    fartMed: 250,              // … och med potatisen
    sas: 0.5,                  // farten i brunsåsen (1 = som vanligt)
    skydd: 1.2,                // sekunder man inte kan få tillbaka potatisen
    livVidFa: 2,               // liv när man är högst tre spelare. Annars har alla ett liv
  },
  sumo: {                      // PENGUIN SUMO
    ronder: 3,
    siktTid: 5,                // sekunder man har på sig att sikta och ladda
    fart: 640,                 // hur snabbt man skjuts iväg med full kraft
    is: 1.25,                  // hur trög isen är. Lägre = halare
    studs: 1.25,               // hur hårt man knuffas
    flak: 300,                 // isflakets storlek från början …
    smalter: 38,               // … och så mycket smälter efter varje skott
    visaPilar: false,          // true = alla ser varandras sikte på den stora skärmen
  },
};

// Drag Race: vilket fält stod nålen i? (samma på den stora skärmen och i mobilen)
function dragFalt(p) {
  const i = ([a, b]) => p >= a && p <= b;
  return i(INST.drag.gront) ? "gron" : i(INST.drag.gult) ? "gul" : i(INST.drag.orange) ? "orange" : "miss";
}
