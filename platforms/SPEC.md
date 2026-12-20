# Platforms – spec, version 1

## Idén i en mening
Ett modernt plattformsspel där du springer, hoppar, samlar mynt och undviker fiender för att nå målflaggan. Två banor finns från början, och fler kan man rita själv.

---

## Skärm och stil
- **Modern grafik** från Kenneys gratispaket **New Platformer Pack** (licens CC0, alltså fritt att använda).
- Banan är längre än skärmen, så **skärmen följer med figuren** när man springer.
- Mjuka rörelser: figuren rör sig fritt och inte ruta för ruta.
- Överst: mynt, liv, poäng och vilken bana man är på.

## Styrning
| Dator | Mobil | Vad händer |
|---|---|---|
| ← → | ◀ ▶ | Spring bakåt och framåt |
| ↑ eller Mellanslag | HOPPA | Hoppa |
| Tryck en gång till i luften | HOPPA igen | **Dubbelhopp**, för att hoppa högre eller längre |

- Man kan styra åt sidan medan man är i luften.
- Mobilen spelas liggande, med knappar på skärmen som i badmintonspelet.

## Mynt
- Mynt är utplacerade i banan och snurrar.
- **100 mynt = ett extra liv.**

## Fiender
| Fiende | Om man nuddar den | Om man hoppar på den |
|---|---|---|
| **Farlig fiende** (`E`) | Man förlorar ett liv | Fienden besegras och man studsar upp (+100 poäng) |
| **Frysfiende** (`F`) | Man **fryser i 2 sekunder** och tappar **hälften av sina mynt**. Mynten sprätter iväg runt figuren, så man hinner plocka upp några igen. | Går inte att besegra. Den måste man undvika. |

- Fienderna går fram och tillbaka på sin plattform.
- Efter att man har frusit är man osårbar en kort stund, så att man inte fryser igen direkt.

## Hål
- Ramlar man ner i ett hål förlorar man ett liv.

## Liv och kontrollpunkter
- Man har **3 liv**.
- Varje bana har en **kontrollpunkt** (en flagga mitt i banan). När man dör börjar man om från den senaste kontrollpunkten man har passerat.
- När alla liv är slut: **GAME OVER**.

## Banor
- **Bana 1:** lätt. Man lär sig springa, hoppa, samla mynt och hoppa på fiender. Några små hål och en frysfiende.
- **Bana 2:** svårare. Bredare hål där man behöver dubbelhopp, fler fiender och fler frysfiender.
- När man klarar bana 2 visas: *"Bana 3 – byggs av dig!"*

### Så ritar man en bana
Banorna ritas med tecken i filen `banor.js`. Varje rad är en rad i banan:

| Tecken | Blir i spelet |
|---|---|
| `=` | Mark (gräs överst, jord under) |
| `o` | Mynt |
| `E` | Farlig fiende |
| `F` | Frysfiende |
| `K` | Kontrollpunkt |
| `\|` | Målflagga |
| `@` | Start |
| mellanslag | Luft. Ett mellanrum i marken blir ett hål. |

En ny bana är en ny lista med rader i `banor.js`.

## Poäng
| Vad | Poäng |
|---|---|
| Mynt | 10 |
| Besegrad fiende | 100 |
| Klarad bana | Tidsbonus: ju snabbare, desto mer |

## Highscore
- **Topp 5** som sparas på datorn eller mobilen, med tre bokstäver, som i de andra spelen.

## Ljud
- Enkla ljud: hopp, mynt, hoppa på fiende, frysning, dö och målgång.

## I spelhallen
- Namn: **Platforms**

---

## Idéer till version 2 (inte nu)
- Fler banor, ritade av dig
- Nya tecken: studsmatta, rörliga plattformar, spikar, nycklar och dörrar
- Fler fiendetyper, till exempel en som flyger
- Musik
- En baneditor där man ritar banor med musen
