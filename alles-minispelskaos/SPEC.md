# Alles Minispelskaos – spec, version 1

## Idén i en mening
Två till sex spelare tävlar i fem snabba minispel på en stor skärm, med mobilen eller surfplattan som handkontroll.

Bygger på Minispelskaos: samma lobby, QR-kod, poäng (6-5-4-3-2-1) och topplista, men egna spel och egna färger. Mapparna delar ingen kod, så en ändring här påverkar inte det andra spelet.

## Minispelen
| Spel | Så spelar man | Vinner gör |
|---|---|---|
| 🪵 **Log Dodge** | HOPPA över bruna stockar på marken, DUCKA för orange som flyger. Allt ses från sidan, och alla har var sin rad. Tryck när stocken är i den ljusa zonen. Allt snabbare, en träff och du är ute | Sist kvar |
| 🐭 **Tyst som en mus** | Håll in SMYG. Katten vänder sig om, ibland på låtsas. Rör du dig då får du börja om | Först till osten |
| 🏎️ **Drag Race** | Tryck när nålen är i det lilla gröna fältet. Grönt ger turbo, gult är okej, orange och utanför bromsar. Första trycket är i nedräkningen och ger raketstart. Fem växlingar | Först i mål |
| 🥔 **Hot Potato** | Spring runt på en bana med väggar och trög brunsås. Spring på någon för att ge bort potatisen. Ingen vet när den smäller. Högst tre spelare: två liv var, annars ett | Sist kvar |
| 🐧 **Penguin Sumo** | Alla siktar och laddar samtidigt i fem sekunder, i hemlighet. Sedan skjuts alla iväg på en gång. Isflaket smälter efter varje skott. Tre ronder | Flest vunna ronder |

Sista spelet ger dubbla poäng. Har flera lika många ronder i sumo avgör hur länge man klarade sig.

## Tangentbord (handkontrollen på en dator)
| Spel | Tangenter |
|---|---|
| Log Dodge | Pil upp eller W hoppar, pil ner eller S duckar |
| Tyst som en mus | Håll in mellanslag |
| Drag Race | Mellanslag |
| Hot Potato | Pilar eller WASD |
| Penguin Sumo | Pilar eller WASD siktar, håll in mellanslag för att ladda |

## Bygga vidare
- Alla siffror finns i `installningar.js`. Varje minispel är en egen fil i `spel/`.
- Banan i Hot Potato ritas med tecken högst upp i `spel/potatis.js`.
- Nytt minispel: ny fil i `spel/`, en rad i `index.html`, och knappar i `spelare.html` och `kontroll.js`.
- Höj `?v=1` i `index.html` och `spelare.html` före varje publicering.
