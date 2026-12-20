// =====================================================================
//  BANORNA I PLATFORMS
//  Varje bana ritas med tecken. Varje rad är en rad i banan (11 rader).
//
//    =  mark           o  mynt          @  start
//    E  farlig fiende  F  frysfiende    K  kontrollpunkt
//    |  målflagga      b  buske         g  gräs        m  svamp
//    mellanslag = luft (ett mellanrum i marken blir ett hål)
//
//  Ny bana? Kopiera en bana, ändra namnet och rita om den!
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
];
