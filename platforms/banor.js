// =====================================================================
//  BANORNA I PLATFORMS
//  Varje bana ritas med tecken. Varje rad är en rad i banan (11 rader).
//
//    =  mark           o  mynt          @  start
//    E  farlig fiende  F  frysfiende    K  kontrollpunkt
//    |  målflagga      b  buske         g  gräs        m  svamp
//
//  Svårare hinder (de finns i hinder.js):
//    x  rasande platta  S  studsmatta       ^  taggar
//    B  flygande bi     <    >  rörlig plattform som åker mellan < och >
//
//    mellanslag = luft (ett mellanrum i marken blir ett hål)
//
//  Ny bana? Kopiera en bana, ändra namnet och rita om den!
//  Banan måste ha en start @ och ett mål |, annars går den inte att klara.
//  Testa den direkt: välj banan med pilarna på startsidan i Platforms.
// =====================================================================
const BANOR = [
  {
    namn: "Bana 1",
    karta: [
      "",
      "",
      "",
      "",
      "",
      "                      oooo",
      "                      ====          ooo                   oo",
      "                oo                                        ==                 ooooooo",
      "  @   ooo  b g      g        E    b      K  mooo  F  g         boo  E     E  ====      ooo F   g |  b",
      "================  ==================   =================      ===================   ====================",
      "================  ==================   =================      ===================   ====================",
    ],
  },
  {
    namn: "Bana 2",
    karta: [
      "",
      "",
      "",
      "                                                                                                             oo",
      "                      oooo     ooogoo                                                                      oo",
      "            ooo       ====     ======                               o                                    oo",
      "           o   o               ======               ooo      ooo   ===   o o                     oooo        ==            ooo",
      "                               ======                        ===         ===         oo  oo                ====",
      "  @    b            E      F   ======   E ooo E  m                             K   F   E    F  b         ======    E   E         ooo F   |  b",
      "===========     ===================================     ===                   ===================    =====================     ===============",
      "===========     ===================================     ===                   ===================    =====================     ===============",
    ],
  },
  {
    namn: "Svampskogen",
    karta: [
      "",
      "                                                                             oo",
      "                                                     oooo    oo         oo         ooooo",
      "                                                     ====   ====   B   ====  xx   =======                                                 ooo",
      "",
      "                 ooo         oo                                                                          oo",
      "                                                                                                     oo                  oo             B",
      "                                                              ==                                         xx",
      "  @ b ooo  E   E     g   E   ^^    E  g     K  g  S     ^^    ==     F   o          ^^^   E   K  b   xx          K  <          > K                ^^    E    | b",
      "=================   ===================   ==================================    ===================            =====            ====          ===================",
      "=================   ===================   ==================================    ===================            =====            ====          ===================",
    ],
  },
];
