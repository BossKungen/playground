// =====================================================================
//  TRUMMAN – nivå 1
//  Ett nytt instrument? Kopiera den här filen, byt namn och innehåll,
//  och lägg till en <script>-rad i index.html.
//
//  Musiken räknas i åttondelar. En takt = 8 tecken.
// =====================================================================
window.INSTRUMENT = window.INSTRUMENT || {};

INSTRUMENT.trumma = {
  namn: "Trumman",
  ikon: "🥁",
  bpm: 112,                 // musikens fart

  // x = här ska man slå, . = vila. En rad är fyra takter.
  slag: [
    "x...x...", "x...x...", "x.x.x...", "x.x.x...",
    "x.x.x.x.", "x.x.x...", "x.x.x.x.", "x...x...",
    "x.xxx...", "x.x.x.x.", "x.xxx...", "x.x.x...",
    "xxx.x...", "x.x.xxx.", "xxx.x...", "x...x...",
    "x..x..x.", "x..x..x.", "x.x.x.x.", "x.xxx...",
    "xxx.xxx.", "x.x.x.x.", "x..x..x.", "x.xxx.x.",
    "xxx.xxx.", "x..x..x.", "xxxxxxx.", "x.......",
  ],

  // Ackorden, ett per takt. De spelas om från början när de tar slut.
  ackord: ["C", "G", "Am", "F", "C", "G", "F", "C"],

  // Trumpetens melodi, åtta takter. - betyder paus.
  melodi: [
    "E5 -  G5 -  C6 -  G5 - ", "D5 -  G5 -  B5 A5 G5 - ",
    "C5 -  E5 -  A5 -  E5 - ", "F5 A5 G5 F5 E5 -  D5 - ",
    "E5 G5 -  G5 C6 -  B5 - ", "D6 -  B5 -  G5 -  D5 - ",
    "A5 -  F5 A5 G5 -  D5 - ", "C5 -  E5 G5 C6 -  -  - ",
  ],

  // Så låter det när Larry slår. "l" är spelets ljudlåda.
  traff(l, perfekt) {
    l.brus("highpass", 1500, perfekt ? 0.55 : 0.3, 0.13);
    l.ton("triangle", perfekt ? 240 : 190, 120, 0.6, 0.11);
  },
};
