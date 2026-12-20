# Skuggbadminton – spec, version 1

## Idén i en mening
Ställ dig framför kameran med en riktig racket. Fjäderbollar flyger mot dig på skärmen, och du slår rätt slag i luften: hög eller låg, forehand eller backhand. AI:n ser vilket slag du gör och hur hårt du slår.

---

## Hur AI:n ser dig
- Spelet använder Googles AI-verktyg **MediaPipe Pose**. Det hittar punkter på kroppen i kamerabilden: axlar, armbågar, handleder och höfter.
- Man ser sig själv **som i en spegel**, med AI:ns "skelett" ritat ovanpå.
- Man ska stå cirka **2 meter** från kameran, så att överkroppen och racketen syns.

### Vilket slag?
| | Hur spelet ser det |
|---|---|
| **Forehand** | Armen (från racketaxeln till handleden) **pekar åt racketsidan** i slaget, alltså åt höger för högerhänta |
| **Backhand** | Armen **pekar åt andra sidan**, alltså åt vänster för högerhänta |
| **Högt** | Handleden är över axelhöjd när slaget går som snabbast |
| **Lågt** | Handleden är under armbågshöjd när slaget går som snabbast |

**Bakåtsvingen räknas inte.** Ett slag består ofta av en bakåtsving och sedan själva slaget framåt. Spelet väntar en kort stund efter varje sving och behåller bara den snabbaste, alltså slaget.

Det ger fyra slag: **hög forehand, hög backhand, låg forehand och låg backhand.**

### Racketen
AI:n känner bara igen kroppen, inte racketen. Därför sätter man något i en **stark färg** på racketens huvud, till exempel en neongrön duk, och **klickar på den** i kamerabilden (knappen *Välj racketfärg*). Spelet letar sedan efter den färgen i varje bild. Utan färg gissar spelet var racketen är genom att förlänga underarmen.

### Hur hårt?
- Spelet mäter hur snabbt handleden rör sig under slaget.
- Hastigheten jämförs med **axelbredden** (cirka 40 cm), så att det fungerar oavsett hur långt från kameran man står.
- Racketens huvud rör sig snabbare än handleden, så det räknas med. Resultatet visas i **km/h**. Det är en uppskattning, men rättvis att jämföra mellan slag och mellan spelare.

---

## Start
- Man väljer **höger- eller vänsterhänt** på startskärmen.
- En ruta påminner: *"Stå cirka 2 meter från kameran och se till att det är fritt runt dig."*
- Man **lyfter båda armarna** för att starta, så att man inte behöver gå fram till datorn med racketen i handen.

## Skärmen under spelet
- En **badmintonplan i perspektiv**, som om du står på din egen planhalva. Nätet går tvärs över, och **datorn** (en animerad figur i röd tröja) står på andra sidan.
- Datorn springer till bollen och **slår den mot dig** med en synlig racketsving.
- **Din racket** syns som en halvgenomskinlig racket på banan och följer din riktiga racket.
- **Du själv** syns i en **liten kamerabild uppe till höger**, med AI:ns skelett ovanpå.
- När du träffar flyger bollen **tillbaka över nätet** till datorn.

## Två sätt att spela (välj i menyn)

### ⏱️ 30 sekunder
1. Skärmen visar vilket slag som ska slås, till exempel **"HÖG BACKHAND!"**.
2. En fjäderboll flyger mot dig, liten långt bort och större när den närmar sig, mot en **lysande ring** på rätt ställe.
3. Svinga så att racketen går igenom ringen när bollen är där. **Det räcker att racketen (eller handen) rör sig genom ringen i rätt ögonblick**, spelet kontrollerar inte vilket slag man gör. Ringens plats visar vilket slag som passar.
4. **Träff:** bollen flyger tillbaka och det visas till exempel *"TRÄFF! 92 km/h +192"*.
5. **Miss:** bollen faller till golvet.
6. Bollarna kommer **lite tätare mot slutet** av de 30 sekunderna.

### 🏆 Match till 11
- Datorn servar och slår tillbaka varje gång du träffar, så det blir en riktig **bollduell**.
- **Missar du** får datorn poäng.
- Datorn kan **slå i nätet eller ut**, och då får du poäng. Det blir vanligare ju längre bollduellen pågår och ju hårdare du slår.
- Bollen kommer **snabbare** för varje slag i bollduellen.
- Först till **11** vinner. Efter matchen visas resultat, längsta bollduell, antal träffar och hårdaste slag.

## Poäng (30 sekunder)
| Vad | Poäng |
|---|---|
| Träff med rätt slag | 100 |
| Bonus för hårt slag | + antal km/h |
| Perfekt timing | + 50 |
| Miss | 0 (ingen straff) |

## Efter omgången
- Resultat: **antal träffar, träffprocent, hårdaste slag (km/h) och poäng**.
- **Topp 5** med tre bokstäver, som i de andra spelen.
- En egen lista för **hårdaste slag**.

## Fritt läge (träning)
- Ingen klocka och inga bollar. Man slår vad man vill.
- Spelet visar hur hårt man slog, till exempel *"SLAG – 64 km/h"*, och sparar det hårdaste slaget.

## Repris
- Efter varje slag visas **handledens bana som ett ljusspår** en kort stund.

## Ljud
- "Pling" vid träff
- Ett eget ljud för missar
- En signal när tiden är slut

## Mobil och dator
- Fungerar med **webbkamera på datorn** och med **framkameran på mobilen**. Ställ mobilen mot något så att du ser dig själv.

## Inställningar (`INST`)
Högst upp i koden, så att man kan ändra själv:
- speltid (30 sekunder)
- poäng för träff, timing och hastighet
- hur känslig slagigenkänningen är (gränserna för hög, låg, forehand och backhand)
- hur snabbt bollarna kommer

## I spelhallen
- Namn: **Skuggbadminton**

---

## Idéer till version 2 (inte nu)
- Fler slag: smash, dropp och nätslag
- **Känna igen slagtypen** (forehand/backhand, högt/lågt) och ge poäng för rätt slag. Det testades i version 1 men fungerade inte tillräckligt bra än.
- **Teknikcoach** som ger tips, till exempel *"Höj armbågen!"*
- Två spelare som turas om
- **Träna din egen AI:** spela in egna slag så att spelet lär sig känna igen dem
