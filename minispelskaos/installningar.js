// =====================================================================
//  MINISPELSKAOS – INSTÄLLNINGAR
//  Ändra en siffra, ladda om sidan och se vad som händer!
// =====================================================================
const INST = {
  maxSpelare: 6,          // några spel kräver minst två, det står i spelets egen fil (minst: 2)
  introTid: 7,            // sekunder som reglerna visas före varje spel
  tavlaTid: 12,           // sekunder som topplistan visas mellan spelen
  poang: [6, 5, 4, 3, 2, 1],   // poäng för plats 1, 2, 3 …
  sistaSpeletGanger: 2,   // sista spelet ger så många gånger poängen

  klockan: {
    mal: 5,               // klockan ska stoppas på så många sekunder
    syns: 2,              // siffrorna syns så här länge
    max: 10,              // den som inte har tryckt då har missat
  },
  fargfoljd: {
    startLangd: 4,        // så många färger i första rundan
    maxLangd: 12,
    visaTid: 1.2,         // sekunder färgerna visas …
    visaTidPerFarg: 0.4,  // … plus så här mycket för varje färg
    tryckTid: 2,          // sekunder man har på sig att trycka …
    tryckTidPerFarg: 0.9, // … plus så här mycket för varje färg
  },
  rulla: {
    forsok: 3,
    matarTid: 1.6,        // sekunder innan mätaren är full
    forsokTid: 8,         // sekunder man har på sig att rulla
    bana: 200,            // hur lång banan är i centimeter
  },
  fargjakt: {
    rundor: 6,
    klurigaRundor: 2,     // så många av de sista rundorna har ord i fel färg
    snabbast: 100,        // poäng om man skulle trycka direkt …
    langsammast: 20,      // … och om man trycker i sista stund
    fel: -50,
    malTid: 1.6,          // sekunder den rätta färgen visas
  },
  kapplopp: {
    maxTid: 75,           // sekunder innan loppet tar slut …
    efterVinnaren: 20,    // … eller så lång tid efter att den första har gått i mål
    myntTid: 0.5,         // så många sekunder drar varje mynt av från tiden
  },
  snoboll: {
    speltid: 45,
    antalMynt: 10,
    mynt: 1,              // poäng för ett mynt
    traff: 2,             // poäng för att träffa någon
    tappar: 3,            // så många mynt tappar den som blir träffad
    losTid: 7,            // sekunder innan tappade mynt försvinner
    fart: 230,            // hur snabbt figurerna springer
    snobollFart: 560,
    kastPaus: 1.5,        // sekunder mellan kasten
    yrTid: 1,             // sekunder man är yr efter en träff
    skyddTid: 1.5,        // sekunder man sedan inte kan bli träffad
  },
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
  dart: {                      // DART
    rundor: 3,
    pilar: 3,                  // pilar per runda
    rundTid: 16,               // sekunder man har på sig att kasta dem
    darr: {                    // hur mycket siktet darrar (1 = halva tavlan)
      start: 0.2,              // direkt när man håller in …
      lugn: 0.055,             // … och som minst
      lugnEfter: 1.1,          // sekunder tills handen är stadig
      trottEfter: 2.8,         // sekunder tills man blir trött och darrar igen
      mest: 0.32,
    },
  },
  bowling: {                   // BOWLING
    rundor: 3,                 // två kast i varje runda
    rundTid: 22,               // sekunder man har på sig för båda kasten
    strike: 10,                // extra poäng när alla ramlar på första kastet …
    sparr: 5,                  // … och när resten ramlar på det andra
    snett: 0.5,                // hur mycket ett snett svep märks. Lägre = lättare
  },
  duell: {                     // DUELLEN
    skott: 3,                  // skott var i varje duell
    rundTid: 18,               // sekunder man har på sig att skjuta dem
    extraTid: 8,               // sekunder för skiljeskottet när det är lika
    laddTid: 0.6,              // sekunder mellan två skott
    tradTid: 4,                // sekunder som turneringsträdet visas
    visaTid: 3,                // sekunder som resultatet visas
    rorelse: [                 // så rör sig tavlan i kvartsfinal, semifinal och final (1 = halva tavlan)
      { sidled: 0, hojdled: 0, varv: 5 },          // varv = sekunder fram och tillbaka
      { sidled: 0.35, hojdled: 0, varv: 5 },
      { sidled: 0.4, hojdled: 0.14, varv: 5 },
    ],
    datorSpridning: [0.3, 0.24, 0.19],             // mindre = datorspelarna skjuter bättre
    darr: {                    // hur mycket siktet darrar, som i Dart
      start: 0.2, lugn: 0.07, lugnEfter: 1.4, trottEfter: 5, mest: 0.25,
    },
  },
};

// Drag Race: vilket fält stod nålen i? (samma på den stora skärmen och i mobilen)
function dragFalt(p) {
  const i = ([a, b]) => p >= a && p <= b;
  return i(INST.drag.gront) ? "gron" : i(INST.drag.gult) ? "gul" : i(INST.drag.orange) ? "orange" : "miss";
}
