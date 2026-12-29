# playground

En egen spelhall. Startsidan (`index.html`) visar alla spel, och varje spel ligger i en egen mapp.

```
playground/
├── index.html          ← startsidan med alla spel
├── instruktioner.html  ← "Börja här": instruktioner, länkar och idéer
├── badminton/
│   ├── index.html      ← badmintonspelet
│   └── SPEC.md         ← planen för spelet
├── badminton-3d/
│   ├── index.html      ← Badminton 3D: regler, styrning och tecknad grafik
│   ├── modeller.js     ← hallen och spelarna som 3D-modeller
│   ├── kompis.js       ← menyn och spelet mot en annan spelare
│   ├── cup.js          ← cupen: lottning, cupträd och motståndare
│   ├── tv.js           ← två mobiler spelar och datorn visar matchen
│   ├── repris.js       ← repriserna i slow motion
│   ├── test.html       ← testsida för nyheter i spelet
│   ├── lib/            ← Three.js, PeerJS och QR-koden (MIT-licens)
│   └── SPEC.md         ← planen för spelet
├── lunar-lander/
│   ├── index.html      ← Lunar Lander
│   └── SPEC.md         ← planen för spelet
├── blitzen/
│   ├── index.html      ← Blitzen
│   └── SPEC.md         ← planen för spelet
├── platforms/
│   ├── index.html      ← Platforms
│   ├── banor.js        ← banorna, ritade med tecken
│   ├── hinder.js       ← de svårare hindren
│   ├── kompisar.js     ← spela flera, på varsin skärm
│   ├── flera.js        ← de andra spelarna och svamparna
│   ├── grafik/         ← bilder från Kenney (CC0)
│   ├── ljud/           ← ljud från Kenney (CC0)
│   └── SPEC.md         ← planen för spelet
├── skuggbadminton/
│   ├── index.html      ← Skuggbadminton
│   └── SPEC.md         ← planen för spelet
├── coin-battle/
│   ├── index.html      ← den stora skärmen (spelplanen)
│   ├── spelare.html    ← handkontrollen i mobilen
│   ├── arena.js        ← arenan, ritad med tecken
│   ├── lib/            ← PeerJS och en QR-kodsgenerator (MIT-licens)
│   └── SPEC.md         ← planen för spelet
└── minispelskaos/
    ├── index.html      ← den stora skärmen (skarm.js styr den)
    ├── spelare.html    ← handkontrollen i mobilen (kontroll.js och kontroll-….js styr den)
    ├── installningar.js ← alla siffror man kan ändra
    ├── natverk.js      ← så hittar mobilerna och skärmen varandra
    ├── rit.js          ← ritverktyg, figurer och ljud
    ├── spel/           ← ett minispel per fil
    ├── lib/            ← PeerJS och en QR-kodsgenerator (MIT-licens)
    └── SPEC.md         ← planen för spelet
```

Spela på nätet: https://bosskungen.github.io/playground/

Spela på datorn: ladda ner projektet och dubbelklicka på `index.html`.

## Lägga till ett nytt spel
1. Skapa en ny mapp, till exempel `mitt-spel/`, med en `index.html` i.
2. Öppna startsidans `index.html` och lägg till spelet i listan `SPEL` (det finns ett färdigt exempel att kopiera).
3. Klart, nu syns spelet i hallen.

---

## 🏸 Badminton

Spela mot datorn.

| Tangent | Vad händer |
|---|---|
| ← → | Spring |
| ↑ | Hoppa |
| Mellanslag | Håll in och släpp för att slå. Längre tryck = längre boll, rött = för kort eller för långt |
| S | Smash (hoppa först = hårdare) |
| Enter | Ny match (när matchen är slut) |

På mobil och surfplatta finns knapparna ◀ ▶ HOPPA SMASH SLÅ på skärmen. Slår du när bollen är precis utom räckhåll kastar sig spelaren.

Man spelar till 21, och man måste vinna med två poängs marginal.

### Ändra själv
Högst upp i `badminton/index.html` finns `INST`, alla inställningar på ett ställe. Prova att ändra till exempel `luftmotstand`, `gravitation` eller `datornFart` och ladda om sidan.

### Idéer för nästa steg
1. Ljud när man slår och när bollen landar
2. Två spelare på samma tangentbord
3. Olika svårighetsgrader på datorn
4. Serveregler och linjer som i riktig badminton
5. Egna färger, namn och klubbtröjor
6. **Styr spelet med handen framför webbkameran**
7. Din egen idé!

---

## 🏸 Badminton 3D

Badminton sett snett bakifrån, där man kan slå åt sidan. Se `badminton-3d/SPEC.md`.

Välj mellan att spela mot datorn och mot en annan spelare. Då startar en av er matchen, och den andra skannar QR-koden eller skriver de fem siffrorna. Båda behöver internet.

Det går också att spela cup, mot datorn eller med två till åtta kompisar.

| Tangent | Vad händer |
|---|---|
| ← → ↑ ↓ | Spring |
| Mellanslag | Håll in och släpp för att slå. Längre tryck = längre boll |
| ← → medan du håller in | Sikta åt sidan |
| S | Smash |
| W | Hoppa (hoppa först = hårdare smash) |
| M | Ljud av eller på |
| G | Byt mellan 3D-modeller och tecknad grafik |

På mobil och surfplatta finns en styrspak till vänster och knapparna HOPPA SMASH SLÅ till höger.

---

## 🚀 Lunar Lander – Pappas retrospel

Ett retrospel i VIC-20-stil. Styr rymdskeppet så att det landar mitt på plattan. Se `lunar-lander/SPEC.md` för hela planen.

| Tangent | Vad händer |
|---|---|
| ← → | Flytta skeppet |
| Mellanslag | Störtdyk (mer poäng, men man kan inte styra längre) |

**Kamerastyrning:** tryck på "Starta kameran". Flytta handen åt sidan för att styra, och knyt näven för att starta eller störtdyka.

- **BULLSEYE!** (exakt i mitten): 100 × nivå + störtdykningsbonus
- **SNYGGT!** (en ruta fel): 50 × nivå + störtdykningsbonus
- **PUH, NÄRA!** (två rutor fel): inga poäng, men du överlever
- **KRASCH!**: du förlorar ett liv och det går lite långsammare

Inställningarna finns i `INST` högst upp i `lunar-lander/index.html`, och kamerans i `KAMERA` längst ner.

---

## ✈️ Blitzen – Pappas retrospel del 2

Planet sjunker en rad för varje varv över staden. Bomba bort alla hus så att du kan landa. Se `blitzen/SPEC.md`.

| Tangent | Vad händer |
|---|---|
| Mellanslag | Släpp en bomb (bara en i luften åt gången) |

- Varje bomb förstör 2–5 våningar: 10 poäng × nivå per våning
- Landning: 100 × nivå i bonus, och sedan nästa nivå med högre hus och snabbare plan
- Krockar du med ett hus är det game over
- En "provpilot" i koden testar att varje stad går att klara innan den visas

---

## 🏃 Platforms

Ett modernt plattformsspel med grafik från [Kenney](https://www.kenney.nl) (New Platformer Pack, CC0). Se `platforms/SPEC.md`.

| Dator | Mobil | Vad händer |
|---|---|---|
| ← → | ◀ ▶ | Spring |
| ↑ / Mellanslag | HOPPA | Hoppa, och tryck igen i luften för dubbelhopp |

- Mynt: 10 poäng, och 100 mynt ger ett extra liv
- Lila slem: hoppa på det (+100), men nuddar du det förlorar du ett liv
- Blått isblock: undvik det! Du fryser och tappar hälften av dina mynt
- Kontrollpunkt mitt i varje bana, och tidsbonus vid målflaggan

**Välj bana** på startsidan med ← och →, eller tryck på pilarna.

**Rita egna banor** i `platforms/banor.js`. Banan måste ha en start `@` och ett mål `|`. Varje tecken är en ruta: `=` mark, `o` mynt, `E` fiende, `F` frysfiende, `K` kontrollpunkt, `|` mål, `@` start, `b` buske, `g` gräs, `m` svamp. Svårare hinder: `x` rasande platta, `S` studsmatta, `<` `>` rörlig plattform, `^` taggar, `B` flygande bi.

**Spela med kompisar:** upp till sex spelare på samma bana, var och en på sin egen skärm. Tryck på *Spela med kompisar* på startsidan.

---

## 🏸 Skuggbadminton

Ta en racket och ställ dig cirka 2 meter från kameran. AI:n (MediaPipe Pose från Google) hittar axlar, armbågar och handleder, och känner igen fyra slag: hög och låg forehand och backhand. Den räknar också ut ungefär hur hårt du slår. Se `skuggbadminton/SPEC.md`.

- **Spela mot datorn** på en badmintonplan, med dig själv i en liten bild uppe till höger. Datorn slår bollen mot en ring, och du för racketen genom ringen när bollen kommer
- **30 sekunder:** så många träffar som möjligt. **Match till 5:** riktig bollduell, där en miss ger datorn poäng och datorn kan slå ut eller i nätet
- **Fritt läge:** slå vad du vill och se slagtyp och km/h
- **Starta** genom att lyfta båda armarna
- **Kalibrering:** knappen överst (eller tangenten K) visar AI:ns mätvärden och gränslinjerna för högt/lågt och forehand/backhand. Justera gränserna i `INST` högst upp i koden.

---

## 🪙 Coin Battle

Ett partyspel för upp till 5 spelare. Spelet syns på datorn, och varje spelare styr sin gubbe med **mobilen som handkontroll**. Se `coin-battle/SPEC.md`.

1. Öppna Coin Battle på datorn. En QR-kod och en rumskod visas.
2. Kompisarna skannar QR-koden, skriver sitt namn och trycker *Gå med!*
3. Tryck **Starta!** på datorn.

- Mobilen: **styrspak** till vänster och **❄️ snöboll** till höger
- Mynt +1, diamant +5, bomber −3
- Snöbollsträff: fryser 3 sekunder. Krock: båda fryser 1 sekund.
- **Spela med tangentbordet** (piltangenter + mellanslag) på datorn för att testa själv

**Hur det fungerar:** mobilerna och datorn pratar direkt med varandra med **WebRTC** via biblioteket [PeerJS](https://peerjs.com). PeerJS gratisserver hjälper dem bara att hitta varandra. Alla behöver internet. Vissa nätverk, till exempel skolans, kan blockera det. Rita nya arenor i `coin-battle/arena.js`.

---

## 🎉 Minispelskaos

Ett partyspel för upp till 6 spelare: tretton snabba minispel med topplista efter varje. Se `minispelskaos/SPEC.md`.

1. Öppna Minispelskaos på datorn eller en surfplatta. En QR-kod och fem siffror visas.
2. Kompisarna skannar koden med mobilen, skriver sitt namn och trycker *Gå med*.
3. Tryck **Starta**.

Minispelen är Stoppa klockan, Log Dodge, Färgföljden, Tyst som en mus, Rulla nära kanten, Drag Race, Duellen, Färgjakten, Hot Potato, Dart, Penguin Sumo, Bowling och Snöbollskriget. Kapplöpningen är pausad. Alles Minispelskaos ingår här, och mappen `alles-minispelskaos/` skickar bara gamla länkar vidare. Sista spelet ger dubbla poäng. Alla behöver internet.

## När du ändrar i flera filer samtidigt
Webbläsaren sparar gamla skriptfiler en stund. Blandas de med nya kan spelet bli tomt. Därför har skripten i Platforms och Minispelskaos ett versionsnummer, till exempel `kompisar.js?v=22`. Höj numret i `platforms/index.html`, `minispelskaos/index.html` och `minispelskaos/spelare.html` när du ändrar i en av skriptfilerna.
