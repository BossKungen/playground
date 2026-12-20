# Blitzen – spec, version 1

> Pappas retrospel del 2. Bygger på Blitz för VIC-20 (1981).

## Idén i en mening
Ditt plan har slut på bränsle och sjunker längre och längre ner över en stad. Bomba bort alla hus så att du kan landa innan du kraschar.

---

## Skärm och stil
- **Samma VIC-20-stil som Lunar Lander:** 22 × 23 rutor, grova pixlar, VIC-20:s färger, samma pixeltypsnitt och samma typ av ljud.
- Svart natthimmel med stjärnor.
- Poäng och nivå överst.

## Planet
Enkel grafik, 3 rutor brett, sett från sidan med nosen åt höger:

```
 ▄
███▀▀▄
▀▀███▀
```

- Planet flyger **från vänster till höger**, en ruta i taget.
- När det har flugit ut till höger kommer det tillbaka från vänster kant **en rad längre ner**.
- Planet går **lite snabbare för varje nivå**.

## Husen
- Ett hus i **varje kolumn** i staden, med **olika höjd** och olika färger med fönster. De yttersta kolumnerna på varje sida är tomma, så att planet kan landa där.
- Husen blir **lite högre för varje nivå** (förslag).
- **Varje nivå ska gå att klara.** Innan en nivå visas testar spelet själv, med en "provpilot", att det går att bomba bort alla hus i tid. Går det inte slumpas en ny stad.

## Styrning
| Tangent | Vad händer |
|---|---|
| Mellanslag | Släpp en bomb |

- Bara **en bomb i luften åt gången**. En ny bomb kan släppas först när den förra har tagit slut.
- Bomben faller **rakt ner** från planet.
- Ingen kamerastyrning i version 1.

## Bomberna
- När bomben träffar ett hus **borrar den sig ner och tar bort en våning i taget** medan den faller, totalt **2–5 slumpade våningar**. Sedan tar den slut.
- Om bomben inte träffar något tar den slut när den når marken.
- Varje våning försvinner med en liten explosion och en smäll.

## Landning och nivåer
- När **alla hus är borta** sjunker planet ner och **landar**. Då går man vidare till nästa nivå.
- Nästa nivå har en ny stad, högre hus och ett snabbare plan.

## Krasch
- Om planet krockar med ett hus blir det **GAME OVER** direkt. Det finns inga extra liv.

## Poäng
| Vad | Poäng |
|---|---|
| Varje förstörd våning | 10 × nivå |
| Landning | 100 × nivå (bonus) |

## Highscore
- **Topp 5** som sparas på datorn, precis som i Lunar Lander.
- Man skriver in **tre bokstäver**, till exempel `JON 2450`.

## Ljud (enkla retroljud)
- Motorljud eller tick när planet flyttar sig
- Ett visslande ljud när bomben faller
- En smäll när bomben träffar ett hus
- En glad melodi vid landning
- En explosion och en sorglig melodi vid krasch

## I spelhallen
- Namn: **Blitzen**
- Text på kortet: *Pappas retrospel del 2*

---

## Idéer till version 2 (inte nu)
- Kamerastyrning: knyt näven = bomb
- Extra bomb om man träffar exakt rätt
- Olika städer och bakgrunder
- Specialhus som tål flera bomber
- Två spelare som turas om
