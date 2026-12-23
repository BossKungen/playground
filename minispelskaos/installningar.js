// =====================================================================
//  MINISPELSKAOS – INSTÄLLNINGAR
//  Ändra en siffra, ladda om sidan och se vad som händer!
// =====================================================================
const INST = {
  maxSpelare: 6,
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
};
