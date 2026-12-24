# Platforms – spec, version 1

## Idén i en mening
Ett modernt plattformsspel där du springer, hoppar, samlar mynt och undviker fiender för att nå målflaggan. Tre banor finns från början, och fler kan man rita själv.

---

## Skärm och stil
- **Modern grafik** från Kenneys gratispaket **New Platformer Pack** (licens CC0, alltså fritt att använda).
- Banan är längre än skärmen, så **skärmen följer med figuren** när man springer.
- Mjuka rörelser: figuren rör sig fritt och inte ruta för ruta.
- Överst: mynt, liv, poäng och vilken bana man är på, till exempel "Bana 1/3".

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
- **Bana 3, Svampskogen:** svårast. Här finns alla de svårare hindren: rasande plattor, studsmatta, rörlig plattform, taggar och bin.
- När man klarar bana 3 visas: *"Bana 4 – byggs av dig!"*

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

En ny bana är en ny lista med rader i `banor.js`. Den måste ha en start `@` och ett mål `|`.

### Välja bana
På startsidan väljer man vilken bana man börjar på, med ← och → eller genom att trycka på pilarna. Sedan fortsätter spelet med nästa bana. Valet finns kvar när sidan laddas om, så att det går snabbt att testa en egen bana.

### Svårare hinder
| Tecken | Blir i spelet |
|---|---|
| `x` | **Rasande platta:** skakar när man landar och faller efter en halv sekund. Kommer tillbaka efter tre |
| `S` | **Studsmatta:** hoppa eller gå på den för att flyga högt |
| `<` och `>` | **Rörlig plattform** som åker fram och tillbaka mellan tecknen |
| `^` | **Taggar:** man kastas bakåt och tappar tre mynt |
| `B` | **Flygande bi:** landa ovanpå för att studsa långt. Från sidan förlorar man ett liv |

Hindren finns i `hinder.js`, med sina inställningar högst upp.

## Spela med kompisar
- Upp till **sex spelare** på samma bana, **var och en på sin egen skärm**. En startar ett rum, och de andra skannar QR-koden eller skriver de fem siffrorna.
- **Bara mobiler:** välj **Visa bara banan här** på datorn. Då spelar en till sex på mobilerna, och datorn visar banan, följer den som leder och har ett streck högst upp med hur långt alla har kommit. Fienderna och mynten på datorn är bara till för syns skull, eftersom varje mobil har sina egna.
- Man väljer mellan alla banor. **Svampskogen** (bana 3) finns också i Minispelskaos.
- De andra syns som genomskinliga figurer. Man springer igenom varandra.
- Alla har **tre svampar** att lägga ut (S på tangentbordet). De andra fastnar och blir snurriga i 1,5 sekunder.
- Liven räknas inte. Ramlar man börjar man om från den senaste flaggan.
- Först i mål får 6 poäng, sedan 5, 4, 3, 2 och 1. Poängen läggs ihop bana för bana.
- Koden finns i `kompisar.js` och `flera.js`, och nätverket är samma som i Minispelskaos.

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
- Nya tecken: nycklar och dörrar
- Fler fiendetyper
- Musik
- En baneditor där man ritar banor med musen
