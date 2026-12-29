# Minispelskaos – spec, version 2

## Idén i en mening
Upp till **sex spelare** tävlar i **tretton snabba minispel** på en gemensam stor skärm, med **mobilen eller surfplattan som handkontroll**. Det ska vara kul från 9 år och uppåt.

---

## Så går det till
1. Öppna spelet på den stora skärmen (dator eller surfplatta). Den visar en **QR-kod** och **fem siffror**.
2. Spelarna skannar koden, skriver sitt namn och får varsin figur.
3. Tryck **Starta**. Före varje spel visas reglerna i några sekunder.
4. Efter varje spel visas **topplistan**: resultatet från senaste spelet till vänster och sammanlagt till höger. Nästa spel startar av sig självt, eller med knappen.

Man kan välja bort minispel i lobbyn. Hot Potato och Penguin Sumo kräver minst två spelare och hoppas över om man är ensam. Kommer någon in mitt i är man med från nästa spel. Tappar mobilen kontakten eller laddas om får man tillbaka sin figur och sina poäng.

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
| 🟠 **Rulla nära kanten** | Håll in så växer mätaren, släpp så rullar bollen. Alla rullar samtidigt på banor bredvid varandra. Tre försök, över kanten räknas inte | Närmast kanten i sitt bästa försök |
| 🎨 **Färgjakten** | Tryck när mobilen visar samma färg som den stora skärmen. Sex rundor. I de två sista står ett ord i en annan färg, och då är det textens färg som gäller | Flest poäng: snabbt ger mer, fel färg ger −50 |
| 🪵 **Log Dodge** | HOPPA över bruna stockar på marken, DUCKA för orange som flyger. Tryck när stocken är i den ljusa zonen. Allt snabbare, en träff och du är ute | Sist kvar |
| 🐭 **Tyst som en mus** | Håll in SMYG. Katten vänder sig om, ibland på låtsas. Rör du dig då får du börja om | Först till osten |
| 🏎️ **Drag Race** | Tryck när nålen är i det lilla gröna fältet. Grönt ger turbo, gult är okej, orange och utanför bromsar. Första trycket är i nedräkningen och ger raketstart. Fem växlingar | Först i mål |
| 🔫 **Duellen** | Turnering i prickskytte: kvartsfinal, semifinal och final. Dra siktet och tryck på SKJUT. Tre skott var i varje duell, 10 poäng mitt i prick | Den som vinner finalen |
| 🥔 **Hot Potato** | Spring runt på en bana med väggar och trög brunsås. Spring på någon för att ge bort potatisen. Ingen vet när den smäller. Högst tre spelare: två liv var, annars ett | Sist kvar |
| 🎯 **Dart** | Håll in, dra siktet och släpp för att kasta. Alla kastar samtidigt på samma tavla: tre rundor med tre pilar | Flest poäng |
| 🐧 **Penguin Sumo** | Alla siktar och laddar samtidigt i fem sekunder, i hemlighet. Sedan skjuts alla iväg på en gång. Isflaket smälter efter varje skott. Tre ronder | Flest vunna ronder |
| 🎳 **Bowling** | Dra klotet i sidled och svep uppåt för att kasta. Alla kastar samtidigt på varsin bana: tre rundor med högst två kast | Flest poäng |
| 🏁 **Kapplöpningen** (pausad) | Spring och hoppa på din egen skärm, på en bana med hinder. Den stora skärmen visar loppet som en tv-sändning. Lägg ut svampar som de andra fastnar i | Först till flaggan, men varje mynt drar av en halv sekund |
| ☃️ **Snöbollskriget** | 45 sekunder. Mynt ger 1 poäng och en träff 2. Den som träffas blir yr en sekund och tappar upp till tre mynt som andra kan ta | Flest poäng |

I *Rulla nära kanten* är banan olika trög varje gång man spelar, men lika för alla.

Har flera lika många ronder i *Penguin Sumo* avgör hur länge man klarade sig.

## Dart
- Siktet börjar på ett nytt ställe för varje pil. Det rör sig så långt som man drar, så fingret behöver inte vara på tavlan.
- Handen darrar mest i början, är stadigast efter ungefär en sekund och blir trött efter knappt tre.
- Poäng som på en riktig tavla: fältets siffra, gånger två i ytterringen, gånger tre i mellanringen, 25 och 50 i mitten. Ringarna är bredare än på riktigt, så att de går att träffa på en mobil.
- Varje runda tar högst 16 sekunder. Pilar man inte hinner kasta ger inga poäng.

## Duellen
- Turneringen har åtta platser. Datorspelare tar de tomma, så den går att spela ensam. Spelarna lottas så att de möts så sent som möjligt.
- Alla dueller i en omgång skjuts samtidigt, tre skott var på högst 18 sekunder.
- Tavlan har tio ringar: 10 poäng mitt i prick, 1 längst ut och 0 utanför.
- Tavlan står still i kvartsfinalen, åker åt sidorna i semifinalen och i en åtta i finalen. Datorspelarna skjuter också bättre för varje omgång.
- Lika? Då skjuter båda ett skott till, och närmast mitten vinner.
- Är alla riktiga spelare utslagna avgörs resten direkt. Man placeras efter hur långt man kom, och sedan efter poängen i sin sista duell.

## Bowling
- Tre rundor med två kast i varje. Ramlar alla käglor på första kastet är rundan klar.
- Varje kägla ger 1 poäng. Strike ger 10 extra och spärr 5 extra, direkt. Så slipper man vänta på nästa kast som i riktig bowling, och det mesta man kan få är 60.
- Klotet rullar från platsen där man släpper det. Ett snett svep ger ett snett kast, och ett snabbare svep ger ett snabbare klot. Hamnar det i rännan träffar det inget.
- Varje runda tar högst 22 sekunder. Klot som redan rullar får rulla klart.

## Kapplöpningen
- **Hindren** är rasande plattor, studsmattor, rörliga plattformar, taggar och flygande bin. Var och en har sin egen kopia av banan, så plattorna rasar bara för en själv.
- **Svampar:** alla har tre. Den som springer på någon annans svamp sitter fast och är snurrig i 1,5 sekunder. Ens egna är ofarliga, och man kan inte lägga dem nära start, flaggor eller mål.
- Ramlar man börjar man om från den senaste gula flaggan. Slem och taggar knuffar en bakåt.
- Loppet tar slut 20 sekunder efter att den första har gått i mål, eller efter 75 sekunder. Den som inte hinner fram placeras efter hur långt man kom.
- Banorna ligger i `platforms/banor.js`. **Svampskogen** är bana 3, och nya banor efter den kommer med automatiskt.

## Tekniken
- Mobilerna hittar den stora skärmen på två sätt samtidigt, som i Badminton 3D: direkt (PeerJS) och via öppna meddelandetjänster (EMQX och HiveMQ) när nätverket stoppar den direkta vägen. Alla behöver internet.
- Namnen skickas låsta, eftersom reservvägen är öppen för alla.
- Mobilen mäter själv när man trycker, så att ett långsamt nät inte avgör vem som vinner.
- Figurerna är från Kenney (CC0). Den blå är den gröna i en ny färg. Ljuden görs i webbläsaren.

## Tangentbord (handkontrollen på en dator)
| Spel | Tangenter |
|---|---|
| Log Dodge | Pil upp eller W hoppar, pil ner eller S duckar |
| Tyst som en mus | Håll in mellanslag |
| Drag Race | Mellanslag |
| Hot Potato | Pilar eller WASD |
| Dart | Håll in mellanslag, styr med pilarna och släpp för att kasta |
| Duellen | Sikta med pilarna och skjut med mellanslag |
| Penguin Sumo | Pilar eller WASD siktar, håll in mellanslag för att ladda |
| Bowling | Flytta med pilarna, håll in mellanslag så att siktet svänger och släpp för att kasta |
| Snöbollskriget | Pilar |

## Bygga vidare
- Alla siffror finns i `installningar.js`.
- Arenan i Snöbollskriget ritas med tecken i `spel/arena.js`.
- Banan i Hot Potato ritas med tecken högst upp i `spel/potatis.js`.
- Bowlingbanan, med käglorna och hur de ramlar, ligger i `spel/bowlingbana.js`.
- Darttavlan, med ringar och poäng, ligger i `spel/darttavla.js`.
- Nytt minispel? Lägg en fil i `spel/`, se formatet i slutet av `rit.js`, och lägg till filen i `index.html`. Behöver det en ny knapp i mobilen läggs den i `spelare.html` och `kontroll.js`. `kontroll-dart.js` visar hur ett spel kan ha sin egen fil för mobilen.

## Idéer till senare (inte nu)
Hur många?, Tjuven, Frys!, Skaka läsken
