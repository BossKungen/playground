// =====================================================================
//  BANORNA I KAPPLÖPNINGEN
//  De ritas med samma tecken som i Platforms, se platforms/banor.js.
//  Varje bana måste ha en start (@) och ett mål (|).
//
//  Banorna som läggs till i Platforms, från bana 3 och framåt, kommer
//  också med i kapplöpningen. Spelet slumpar vilken bana man får.
// =====================================================================
const LOPPBANOR = [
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
      "  @ b ooo  E   E     g   E   ^^    E  g     K  g S      ^^    ==     F   o          ^^^   E   K  b   xx          K  <          > K                ^^    E    | b",
      "=================   ===================   ==================================    ===================            =====            ====          ===================",
      "=================   ===================   ==================================    ===================            =====            ====          ===================",
    ],
  },
  ...BANOR.slice(2).filter((b) => b.karta.some((r) => r.includes("@")) && b.karta.some((r) => r.includes("|"))),
];
