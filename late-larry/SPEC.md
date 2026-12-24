# Late Larry – spec, version 1

## Idén i en mening
Larry är sen till konserten och springer genom stan. Slå undan allt i vägen i takt med musiken, så hinner han fram.

## Styrning
| Tangent | På skärmen | Vad händer |
|---|---|---|
| Mellanslag | Tryck var som helst | Slå |
| Esc | ⏸ | Paus |
| M | 🔊 | Ljud av eller på |

## Så fungerar det
- Banan är en minut: klockan går från 18:59 till 19:00. Musikens klocka styr allt, så slagen ligger alltid på takten.
- Saker kommer mot Larry. Slå när de är i ringen: **perfekt**, **nästan** eller **miss**.
- Larry börjar 12 sekunder sen. Bra slag tar igen tid, och missar tappar tid. Slag i luften kostar också lite.
- **Orkestern:** trumman hörs alltid. När det går bra kommer bas, stråkar och trumpet in. Missar man tystnar de igen.
- Betyg på slutet, från "Utslängd av dirigenten" till "Stående ovationer". Rekordet sparas i webbläsaren.

## Filer
- `index.html`: spelet. Svårigheten ställs in i `INST` högst upp.
- `instrument/trumma.js`: trummans takt, slag, ackord och melodi. Varje instrument har en egen fil.
- Höj `?v=1` på skriptraden när en instrumentfil ändras, annars kan webbläsaren använda den gamla.

## Idéer till senare
- Välj instrument, där varje instrument är en nivå: trumma, triangel, trumpet (håll in), fiol, cymbaler.
- Ett solo på scenen när man hinner i tid.
