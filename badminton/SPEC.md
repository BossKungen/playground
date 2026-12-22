# Badminton – spec, version 1

## Idén i en mening
Ett badmintonspel från sidan där du spelar mot datorn. Smasha, droppa och vinn till 21.

---

## Skärm och stil
- Planen syns **från sidan**: en badmintonhall med lampor i taket, grönt golv, vita linjer och ett nät i mitten.
- Spelplanen är **960 × 540 pixlar**.
- Modern, enkel grafik. Spelarna är ritade med kod: kropp, huvud, arm och racket.
- Poängtavla överst i mitten, och en räknare för bollduellen uppe till vänster.

## Spelarna
| | Du | Datorn |
|---|---|---|
| Färg | Gul tröja | Blå tröja |
| Sida | Vänster | Höger |
| Styrs av | Tangentbordet | Datorns "hjärna" |

Racketen svingar när man slår, så att man ser slaget.

## Fjäderbollen
- Korken pekar alltid **i flygriktningen**, som på en riktig fjäderboll.
- **Gravitation** drar bollen nedåt.
- **Luftmotståndet** växer med farten, så bollen bromsar in snabbt och faller nästan rakt ner på slutet, precis som en riktig fjäderboll.
- En skugga på golvet visar var bollen är.

## Styrning
| Tangent | Knapp på skärmen | Vad händer |
|---|---|---|
| ← → | ◀ ▶ | Spring |
| ↑ | HOPPA | Hoppa |
| Mellanslag | SLÅ | Håll in för att ladda, släpp för att slå |
| S | SMASH | **Smash** |
| Enter | Tryck på planen | Ny match (när matchen är slut) |

Medan man laddar visar en mätare, en ring på golvet och en pil var bollen kommer att landa.
- **Gult:** bollen går över nätet och hamnar inne.
- **Rött i början:** för kort, bollen når inte över nätet. Ju längre bak man står, desto större är det här området.
- **Rött i slutet:** för långt, bollen går ut. Ju närmare nätet man står, desto större är det här området.

Mätaren går snabbt upp till det gula, saktar in vid ett långt slag och väntar där en stund. Därför är långa slag lättast att träffa rätt.

När datorn smashar räcker ett kort tryck, eftersom bollen är så hård att den studsar tillbaka.

Man träffar bollen om den är inom räckhåll för racketen när man slår.

## Slagen
Spelet räknar själv ut hur hårt bollen ska slås för att landa där man siktar.

| Slag | Hur | Var bollen landar |
|---|---|---|
| **Kort boll (dropp)** | Släpp precis när mätaren blivit gul | Precis bakom nätet |
| **Lång boll (lyra)** | Håll in längre, men släpp före det röda | Ju längre man håller, desto längre bak |
| **Smash** | S | Hårt och så brant nedåt som går. Är bollen för låg går den oftast i nät. |
| **Hoppsmash** | Hoppa + S | Hårdare än en vanlig smash, och svårare för datorn |
| **Serve** | Håll in Mellanslag och släpp när det är din serve | En hög boll, vars längd man styr. Man måste stå bakom servelinjen. |
| **Räddning** | Slå när bollen är precis utom räckhåll | Spelaren kastar sig. Bollen går högt, men man ligger kvar en kort stund. |

## Datorns hjärna
- Datorn **räknar ut var bollen kommer att landa** och springer dit.
- Går bollen ut låter datorn den gå.
- Den väljer slag själv: oftast lyra, ibland dropp, och smash när bollen är hög och den står nära nätet.
- Datorn **missar ibland** (6 % av slagen), så att den går att slå. En smash missar den oftare (40 %), och en hoppsmash ännu oftare (65 %).

## Poäng och regler
| Vad som händer | Poäng till |
|---|---|
| Bollen landar inne på din planhalva | Datorn |
| Bollen landar inne på datorns planhalva | Dig |
| Bollen landar utanför linjerna ("Ute!") | Den som **inte** slog sist |
| Bollen fastnar i nätet ("I nätet!") | Den som **inte** slog sist |

- Den som vann bollen servar nästa gång.
- Man spelar till **21**, och man måste vinna med **två poängs marginal**. Vid 30 vinner den som först når 30.
- **Bollduell** räknar hur många slag den pågående bollen har, och **Längsta** visar rekordet i matchen.

## Inställningar
Högst upp i koden finns `INST`, där allt viktigt kan ändras:

| Inställning | Vad den gör |
|---|---|
| `gravitation` | Hur hårt bollen dras nedåt |
| `luftmotstand` | Hur mycket bollen bromsar in |
| `spelarFart` | Hur snabbt du springer |
| `hoppKraft` | Hur högt du hoppar |
| `slagTid` | Hur länge ett racketslag pågår |
| `laddTillNat`, `laddTillLang` | Hur snabbt man laddar till över nätet, och sedan till ett långt slag |
| `laddMarginal` | Hur länge ett långt slag väntar innan det blir för långt |
| `slagLangd` | Hur långt bollen går när mätaren är full |
| `smashFart`, `hoppSmashFart` | Hur hårda smasharna är |
| `kastFart`, `kastTid` | Hur långt man kommer när man kastar sig |
| `liggTid` | Hur länge man ligger kvar efteråt |
| `datornFart` | Hur snabb datorn är |
| `datornSmashFart` | Hur hård datorns smash är |
| `datornMissChans` | Hur ofta datorn missar |
| `datornMissarSmash`, `datornMissarHoppSmash` | Hur ofta datorn missar en smash |
| `vinstPoang` | Hur många poäng man spelar till |

---

## Idéer till version 2 (inte nu)
- Ljud när man slår och när bollen landar
- Två spelare på samma tangentbord
- Olika svårighetsgrader på datorn (lätt, medel, svår)
- Riktiga serveregler (serva diagonalt, servelinjer)
- Egna färger, namn och klubbtröjor
- Highscore för längsta bollduell, som sparas
- **Styr spelet med handen framför webbkameran**
