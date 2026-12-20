# Lunar Lander – spec, version 1

> Pappas retrospel. Byggdes första gången på en VIC-20.

## Idén i en mening
Ett litet rymdskepp faller mot månen, och du ska styra det så att det landar mitt på en liten landningsplatta. Det går fortare och fortare.

---

## Skärm och stil
- **Retro, rutbaserat** som på en VIC-20. Allt rör sig en ruta i taget.
- Spelplanen är **22 rutor bred och 23 rutor hög** (samma som VIC-20:s textskärm), uppförstorad så att den syns bra.
- Svart rymd med några stjärnor, grova pixlar och färger från VIC-20:s palett.
- Text i pixelstil: poäng, nivå och liv överst.

## Rymdskeppet
Tre rutor brett: en cirkel i mitten och ett liggande T på varje sida.

```
|—●—|
```

## Marken
- Ojämn och kratrig som på månen (olika höjd i olika kolumner).
- En **platt landningsplatta, 5 rutor bred**, någonstans på marken.
- Plattan **flyttas till ett nytt slumpat ställe varje omgång**.

## Styrning
| Tangent | Vad händer |
|---|---|
| ← → | Flytta skeppet en ruta åt sidan |
| Mellanslag | **Störtdyk**: skeppet faller rakt ner i hög fart. Man kan inte längre styra. |

Ingen broms och inget bränsle i version 1.

### Kamerastyrning
Tryck på **"Starta kameran"** nere till höger. En AI-modell från Google (MediaPipe) hittar handen i kamerabilden.

| Rörelse | Vad händer |
|---|---|
| Flytta handen åt sidan | Skeppet följer efter, en ruta i taget |
| Knyt näven | Starta spelet (på startskärmen) / störtdyk |

Kamerans inställningar finns i `KAMERA` längst ner i koden (känslighet, hur hårt man måste knyta näven och så vidare).

## En omgång
1. Skeppet dyker upp på ett **slumpat ställe i översta raden**.
2. Det faller **en rad i taget**. Tiden mellan varje rad bestäms av nivån (gravitationen).
3. Man styr åt sidan, och kan störtdyka när man vill.
4. När skeppet når marken avgörs landningen.

## Landning
Skeppet är 3 rutor och plattan 5 rutor, så skeppet kan hamna på fem olika sätt på plattan:

| Var skeppet landar | Resultat | Poäng | Nivå |
|---|---|---|---|
| Exakt i mitten | **BULLSEYE!** med en snygg effekt, till exempel blinkande färger som på VIC-20 | 100 × nivå + störtdykningsbonus | Upp ett steg |
| En ruta åt sidan | **Snyggt!** | 50 × nivå + störtdykningsbonus | Upp ett steg |
| Två rutor åt sidan (en ruta hänger utanför) | **Puh, nära!** Man överlever. | 0 | Oförändrad* |
| Utanför plattan eller i marken | **KRASCH!** Explosion, man förlorar ett liv. | 0 | Ner ett steg |

\* Förslag. Det beslutades inte, så ändra om det känns fel.

**Störtdykningsbonus:** antal rader man störtdök × 5 × nivå. Ju tidigare man vågar störtdyka, desto mer poäng.

## Nivåer och gravitation
- Spelet börjar på **nivå 1** med lugnt fall.
- Varje lyckad landning → **nivå +1**, och skeppet faller snabbare (kortare tid mellan raderna).
- Varje krasch → **nivå −1** (aldrig lägre än 1).
- Förslag på startvärde: 0,5 sekunder per rad, och 15 % snabbare för varje nivå, med en lägsta gräns så att det fortfarande går att spela.

## Liv och game over
- Man har **3 liv**. De syns som små skepp överst på skärmen.
- När alla liv är slut: **GAME OVER**.

## Highscore
- **Topp 5** som sparas på datorn (i webbläsaren).
- Kommer man in på listan skriver man in **tre bokstäver**, som i en arkadhall, till exempel `JON 2450`.
- Listan visas på startskärmen och efter game over.

## Ljud (enkla retroljud)
- Ett litet "tick" för varje rad skeppet faller
- Ett svischljud vid störtdyk
- En glad melodi vid Bullseye och ett kortare pip vid Snyggt
- Ett brus- eller explosionsljud vid krasch

## I spelhallen
- Namn: **Lunar Lander**
- Text på kortet: *Pappas retrospel*

---

## Idéer till version 2 (inte nu)
- Motor som bromsar fallet, med begränsat bränsle
- Vind som knuffar skeppet åt sidan
- Plattor som blir mindre på högre nivåer
- Två spelare som turas om
- Andra sätt att styra med kameran, till exempel luta huvudet eller gapa för att störtdyka
