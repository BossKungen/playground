# Coin Battle – spec, version 1

## Idén i en mening
Upp till fem spelare styr varsin gubbe på **samma skärm** med **mobilen som handkontroll**. Plocka flest mynt och diamanter på 30 sekunder, frys de andra med snöbollar och akta dig för bomberna!

---

## Så kopplar man upp sig
- **Datorn** (den stora skärmen) öppnar spelet och visar en **QR-kod** och en **rumskod**, till exempel `4821`.
- Spelarna **skannar QR-koden** med mobilen (eller går till sidan och skriver in rumskoden), skriver sitt **namn** och hamnar i rummet.
- Datorn visar vilka som är med, med namn och figur. När alla är med trycker man **Starta**.
- Tekniken heter **WebRTC** (med gratisverktyget **PeerJS**). Mobilerna och datorn pratar **direkt med varandra** över internet, så det behövs ingen egen server. Alla behöver internet. På vissa nätverk (till exempel skolans) kan det blockeras.

## Datorn: spelplanen
- En arena sedd **ovanifrån**, ganska öppen men med **väggar som en enkel labyrint**, så att man kan välja väg och gömma sig.
- Grafik från Kenney (samma paket som Platforms): figurer i **fem färger** (grön, beige, rosa, lila och gul), mynt, diamant och bomber.
- Varje gubbe har sitt **namn** ovanför sig.
- Överst: **tid kvar** och **poäng** för alla spelare.

## Mobilen: handkontrollen
| Vänster sida | Höger sida |
|---|---|
| **Styrspak**: dra med tummen åt det håll du vill springa | **❄️-knapp**: kasta en snöboll |

- Man springer bara i **fyra riktningar**: upp, ner, vänster och höger. Styrspaken låser sig åt det håll man drar mest.
- Gubben glider lite mot mitten av gången man springer i, så att det är lätt att svänga in i sidogångar.

- Mobilen visar ditt namn och din figur i rätt färg, och dina poäng.
- En mätare på ❄️-knappen visar när du kan kasta igen.
- Mobilen **vibrerar** när du tar ett mynt eller en diamant, blir frusen eller träffas av en bomb (om mobilen kan det).

## Mynt och diamant
- Det finns alltid **10 mynt** på planen.
- När någon tar ett mynt dyker ett nytt upp på ett **slumpat ställe**, dock inte precis bredvid en spelare.
- Ett mynt = **+1 poäng**.
- Det finns också **en diamant 💎**, värd **5 poäng**. När någon tar den dyker en ny upp på ett annat slumpat ställe efter **3 sekunder** (förslag), så att alla hinner se var den hamnar och springa dit.

## Snöbollar och frysning
| Vad händer | Följd |
|---|---|
| Du **träffas av en snöboll** | Du fryser i **3 sekunder** (blir isblå och kan inte röra dig) |
| Två gubbar **krockar** | **Båda** fryser i **1 sekund** |
| Du **tinar** | Du är **skyddad i 1 sekund** (blinkar) och kan inte frysas igen direkt |

- Snöbollen flyger åt det håll du springer, eller åt det håll du senast sprang om du står still.
- Man kan bara kasta **en snöboll var tredje sekund**.
- Snöbollar **stannar mot väggar**.

## Bomber
- Det finns **3 bomber** på planen (förslag).
- En ny bomb **blinkar i 1 sekund** som varning där den dyker upp. Under tiden är den ofarlig.
- Efter **7 sekunder** **exploderar** bomben av sig själv och dyker upp på ett nytt ställe (med en ny varning).
- **Springer man in i en bomb** exploderar den direkt och flyttas.
- Den som är **nära när bomben exploderar** får **−3 poäng** och blir snurrig i 1 sekund (förslag). Poängen kan inte bli lägre än 0.

## En runda
- **30 sekunder.**
- Nedräkning 3–2–1 innan starten.
- När tiden är slut: **topplista** på den stora skärmen, och vinnaren hyllas. Varje mobil visar din placering.
- **Spela igen** med samma spelare, utan att någon behöver koppla upp sig på nytt.

## Inställningar (`INST`)
Högst upp i koden: speltid, antal mynt, diamantens värde, antal bomber, frystider, hur ofta man kan kasta, bombernas tid och hur långt explosionen når, samt hur snabbt gubbarna springer.

## Arenan
Labyrinten ritas med tecken, som banorna i Platforms, i en egen fil. Då kan man lätt rita nya arenor.

## I spelhallen
- Namn: **Coin Battle**

---

## Idéer till version 2 (inte nu)
- Fler arenor att välja mellan
- Fler specialsaker (snabbhet, sköld, extra snöbollar)
- Lag: två mot två
- Fler än 5 spelare (fler färger)
- Ljud och musik på den stora skärmen
