# Minispelskaos – spec, version 1

## Idén i en mening
Upp till **sex spelare** tävlar i **sex snabba minispel** på en gemensam stor skärm, med **mobilen eller surfplattan som handkontroll**. Det ska vara kul från 9 år och uppåt.

---

## Så går det till
1. Öppna spelet på den stora skärmen (dator eller surfplatta). Den visar en **QR-kod** och **fem siffror**.
2. Spelarna skannar koden, skriver sitt namn och får varsin figur.
3. Tryck **Starta**. Före varje spel visas reglerna i några sekunder.
4. Efter varje spel visas **topplistan**: resultatet från senaste spelet till vänster och sammanlagt till höger. Nästa spel startar av sig självt, eller med knappen.

Man kan välja bort minispel i lobbyn. Kommer någon in mitt i är man med från nästa spel. Tappar mobilen kontakten eller laddas om får man tillbaka sin figur och sina poäng.

## Poäng
| Plats | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Poäng | 6 | 5 | 4 | 3 | 2 | 1 |

- **Sista spelet ger dubbla poäng.**
- Lika resultat ger samma plats och samma poäng.
- Den som inte får något resultat alls (inget tryck, eller alltid över kanten) får 0.

## Minispelen
| Spel | Så spelar man | Vinner gör |
|---|---|---|
| ⏱️ **Stoppa klockan** | Tryck när klockan står på 5,00. Siffrorna försvinner efter två sekunder | Närmast 5,00 |
| 🧠 **Färgföljden** | Kom ihåg färgerna och tryck dem i rätt ordning på tid. Först fyra färger, sedan en till för varje runda, men alltid bara rött, blått, gult och grönt. Fel = ute | Sist kvar |
| 🎳 **Rulla nära kanten** | Håll in så växer mätaren, släpp så rullar bollen. Alla rullar samtidigt på banor bredvid varandra. Tre försök, över kanten räknas inte | Närmast kanten i sitt bästa försök |
| 🎨 **Färgjakten** | Tryck när mobilen visar samma färg som den stora skärmen. Sex rundor. I de två sista står ett ord i en annan färg, och då är det textens färg som gäller | Flest poäng: snabbt ger mer, fel färg ger −50 |
| 🏁 **Kapplöpningen** | Spring och hoppa på din egen skärm, på en bana med hinder. Den stora skärmen visar loppet som en tv-sändning. Lägg ut svampar som de andra fastnar i | Först till flaggan, men varje mynt drar av en halv sekund |
| ☃️ **Snöbollskriget** | 45 sekunder. Mynt ger 1 poäng och en träff 2. Den som träffas blir yr en sekund och tappar upp till tre mynt som andra kan ta | Flest poäng |

I *Rulla nära kanten* är banan olika trög varje gång man spelar, men lika för alla.

## Kapplöpningen
- **Hindren** är rasande plattor, studsmattor, rörliga plattformar, taggar och flygande bin. Var och en har sin egen kopia av banan, så plattorna rasar bara för en själv.
- **Svampar:** alla har tre. Den som springer på någon annans svamp sitter fast och är snurrig i 1,5 sekunder. Ens egna är ofarliga, och man kan inte lägga dem nära start, flaggor eller mål.
- Ramlar man börjar man om från den senaste gula flaggan. Slem och taggar knuffar en bakåt.
- Loppet tar slut 20 sekunder efter att den första har gått i mål, eller efter 75 sekunder. Den som inte hinner fram placeras efter hur långt man kom.
- Banan **Svampskogen** ligger i `spel/loppbanor.js`. Nya banor i `platforms/banor.js`, från bana 3, kommer med automatiskt.

## Tekniken
- Mobilerna hittar den stora skärmen på två sätt samtidigt, som i Badminton 3D: direkt (PeerJS) och via öppna meddelandetjänster (EMQX och HiveMQ) när nätverket stoppar den direkta vägen. Alla behöver internet.
- Namnen skickas låsta, eftersom reservvägen är öppen för alla.
- Mobilen mäter själv när man trycker, så att ett långsamt nät inte avgör vem som vinner.
- Figurerna är från Kenney (CC0). Den blå är den gröna i en ny färg. Ljuden görs i webbläsaren.

## Bygga vidare
- Alla siffror finns i `installningar.js`.
- Arenan i Snöbollskriget ritas med tecken i `spel/arena.js`.
- Nytt minispel? Lägg en fil i `spel/`, se formatet i slutet av `rit.js`, och lägg till filen i `index.html`. Behöver det en ny knapp i mobilen läggs den i `spelare.html` och `kontroll.js`.

## Idéer till senare (inte nu)
Hur många?, Tjuven, Het potatis, Knuffas, Frys!, Skaka läsken
