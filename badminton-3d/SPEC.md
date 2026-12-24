# Badminton 3D – spec

## Idén i en mening
Badminton sett snett bakifrån, där man kan slå åt sidan och inte bara långt och kort.

Det vanliga badmintonspelet finns kvar i `badminton/`.

## Skärm
- Du ser hela planen snett bakifrån, med din spelare (gul) närmast och datorn (blå) på andra sidan nätet.
- Fungerar både liggande och stående på mobilen.
- Hallen, spelarna, nätet och bollen är riktiga 3D-modeller, byggda med kod i `modeller.js` och visade med Three.js (`lib/`, MIT-licens).
- Knappen **3D/2D** (eller G) byter till den tecknade grafiken i `index.html`. Den används också av sig själv om enheten inte klarar 3D. Regler, styrning och bollens flykt är exakt samma i båda.
- Spelarnas händer och fötter får en plats, och koden räknar ut hur armbågar och knän böjs. Rörelserna finns i `POSE`.
- Går spelet trögt sänks skärpan av sig själv, och till sist stängs skuggorna av.
- Text och mätare ritas med kod ovanpå. Platser räknas i meter: `x` är åt sidan, `y` uppåt och `z` framåt. `projicera()` gör om dem till platser på skärmen.

## Styrning
Med tangentbord väljer man **WASD** eller **Pilar** i menyn (☰). WASD gäller från början, och valet sparas i webbläsaren. Tangenterna står i `STYRSATT` i `index.html`.

| WASD | Pilar | På skärmen | Vad händer |
|---|---|---|---|
| W A S D | ← → ↑ ↓ | Styrspak på vänstra halvan | Spring åt alla håll |
| Mellanslag | Mellanslag | SLÅ | Håll in för att ladda, släpp för att slå |
| A D medan man håller in | ← → medan man håller in | Spaken åt sidan medan man håller in | Flyttar siktet. Det stannar där man ställer det. |
| J | S | SMASH | Smash direkt. Håller man redan in SLÅ går den dit siktet står, annars åt det håll man styr. På skärmen kan man dra fingret från SLÅ till SMASH och släppa. |
| K | W | HOPPA | Hoppa. Smashar man i luften blir det en hoppsmash. |
| M | M | 🔊 | Ljud av eller på |
| G | G | 3D/2D | Byt mellan 3D-modeller och tecknad grafik |
| Enter | Enter | SLÅ | Ny match (när matchen är slut) |

- Mätaren fungerar som i det vanliga spelet: gult är bra, rött är för kort eller för långt.
- Medan man laddar visar en ring på datorns sida var bollen landar. Den är vit tills mätaren har börjat.
- Mätaren börjar fyllas först när bollen är nära, så man kan hålla in tidigt och sikta i lugn och ro. Släpper man innan dess händer inget.
- Medan man siktar springer spelaren själv sista biten till bollen, men bara en kort bit (`egenLopning`).

## Smash
- Bollen går så brant nedåt som möjligt utan att ta i nätet. Är bollen för låg går den i nät, så smasha när den är hög.
- **Hoppsmash** är hårdare, når högre bollar och är svårare för datorn.

## Kasta sig
Slå när bollen är precis utom räckhåll, så kastar sig spelaren. Räddningen går högt, men man ligger kvar en kort stund.

## Ljud och känsla
- Ljud för slag, nät, golv, kast, jubel och suck. Allt görs med kod, utan ljudfiler.
- Ett stoppslag är mjukt och tyst, ett vanligt slag är ett klart "pock", en smash är en hård smäll och en hoppsmash är hårdast. Alla långa slag låter likadant, så att ljudet inte avslöjar om bollen går ut.
- Slagen har ingen ren ton, för då låter det som pingis. De byggs av många ljusa strängtoner och en vass smäll (`RACKET` i `index.html`).
- När bollduellen är längre än 10 slag hejar publiken i takt, högre och snabbare ju längre den blir (`HEJA_EFTER`).
- Publiken jublar kort när du vinner en poäng, längre när du vinner ett set och mest när du vinner matchen eller cupen.
- Bilden skakar lite vid din och datorns smash, och publiken hoppar när du vinner en poäng. Det stängs av om enheten är inställd på mindre rörelse.

## Se bollen
- Skuggan sitter rakt under bollen, och ett tunt streck visar hur högt den är.
- En ring på golvet visar var bollen landar. En yttre ring krymper mot den, och när de möts är bollen lagom hög att slå.
- **Gul ring:** spring dit. **Grön:** du når bollen nu.
- Spelet visar inte i förväg om bollen går ut. Det får man avgöra själv. "Ute!" syns först när bollen har landat.
- Flyger bollen ovanför skärmen visar en pil var den är.

## Datorn
- Springer dit bollen kommer, och siktar ofta dit du inte står.
- Bollen flyger lite långsammare än i verkligheten (`bollTempo`), så att man hinner med.
- Smashar ofta när den får en hög boll nära nätet, och ibland längre bakifrån.
- Missar oftare ju längre den måste springa.

## Regler
- Bäst av tre set. Den som först vinner två set vinner matchen.
- Varje set går till 5, och man måste vinna med två poäng. Vid 10–10 vinner den som tar nästa poäng, så ett set kan sluta 11–10.
- Resultattavlan i vänstra hörnet har en rad per spelare och en kolumn per set, som i tv. Setet som spelas nu är ljusare, och en prick visar vem som servar. Den gula spelaren står först på båda skärmarna.
- I 3D visar tv-apparater vid de två bortre hörnen samma ställning.
- I 3D sitter en huvuddomare i en hög stol vid nätet, en servedomare mitt emot och sex linjedomare i linje med sin linje. När bollen har landat sträcker linjedomaren ut båda armarna om den är ute på deras linje, och den närmaste pekar på linjen om den är inne. Huvuddomaren visar vem som fick poängen. Ingen visar något innan bollen har landat.
- Den som vann bollen servar, och den som vann setet servar först i nästa.

**Serven:** har servaren jämn poäng servar man från sin högra ruta, har man udda poäng från den vänstra. Bollen måste landa i rutan snett över nätet, som lyser gult. Annars går poängen till den andra.

## Idéer för nästa steg
- Lätt, medel och svår

## Två spelare
- Menyn frågar om man vill spela mot datorn eller mot en annan spelare. Knappen ☰ öppnar menyn igen.
- En startar matchen och får en QR-kod och fem siffror. Den andra skannar eller skriver siffrorna. Var och en ser planen från sin egen sida.
- Man styr sin egen spelare och avgör själv om man träffar. Den som bollen flyger mot avgör var den landar. Dina bollar flyger lite långsammare när nätet är trögt, så att fördröjningen inte syns.
- Den som startar matchen är gul och den som går med är blå, på båda skärmarna.
- Man får ett namn från början, till exempel Player31212, och kan byta det i menyn. Där väljer man också land. Spelet minns båda. På ryggen står namnet med landet under, som i riktig badminton. Datorn spelar för Danmark. Båda namnen syns på båda skärmarna. De skickas låsta (ECDH och AES-GCM), eftersom reservvägen är öppen. Kan webbläsaren inte låsa står det "Kompisen".
- Smasharna är lite långsammare än mot datorn (`kompisSmash`).
- Skärmarna pratar **direkt** med varandra (WebRTC via PeerJS) och har en **reservväg** via öppna meddelandetjänster (MQTT: EMQX och HiveMQ). Reservvägen behövs när nätverket stoppar den direkta. Tjänsterna är gratis och öppna, så inget annat än platser, slag, poäng och de låsta namnen skickas, och de har inga garantier.
- Allt om detta finns i `kompis.js`.

## Två mobiler och en stor skärm
- Välj **Spela mot en annan spelare** och sedan **Två mobiler, visa matchen här** på datorn. Två mobiler skannar koden eller skriver siffrorna, och matchen börjar när båda är med.
- Man spelar på sin mobil som i en vanlig match. Datorn visar matchen från den gulas sida, med ställning, ljud och repriser.
- Den som går med först är gul. Den mobilen skickar läget till datorn, som visar det ungefär 0,15 sekunder senare.
- Lämnar någon matchen visar datorn koden igen.
- Allt om detta finns i `tv.js`.

## Cup
- Välj **Spela cup** i menyn, och sedan mot datorn eller med kompisar.
- **Mot datorn:** du och sju motståndare. De är olika bra och har olika spelstil: någon smashar ofta, någon missar nästan aldrig och någon siktar dit du inte står. Den första är en av de lättare.
- **Med kompisar:** två till åtta spelare på varsin skärm. De går med som i en vanlig match, med QR-koden eller siffrorna. Datorn fyller tomma platser upp till fyra eller åtta.
- När cupen startar visas lottningen. Sedan spelas match efter match, och flera matcher kan pågå samtidigt. Den som väntar eller är utslagen ser ställningen i cupträdet.
- Den som lämnar en match förlorar den. Den som är borta i en minut mitt i en match, eller i 90 sekunder när matchen ska börja, förlorar också.
- Laddar man om sidan kan man välja **Fortsätt cupen** i två timmar. Matchen man var i börjar då om från 0–0.
- Skärmen som startade cupen håller reda på allt och måste vara igång hela tiden.
- Cupen finns i `cup.js`. Motståndarnas styrka sätts i `sattNiva`.

## Repriser
- Datorn väljer vinkel efter vad som hände: hoppsmash som vann poängen från sidan vid nätet, räddning lågt vid golvet (bland de fyra sista slagen oavsett vem som vann, eller tidigare om räddaren vann poängen), lång bollduell (minst 15 slag) med en kamera som åker med bollen, och matchboll från sidan och sedan bakom vinnaren.
- Vanliga poäng får ingen repris, och bara matchbollen kan ge repris direkt efter en annan repris.
- Ett tryck, Enter, mellanslag, smashtangenten (J eller S) eller Esc hoppar över. Repriserna stängs av i menyn (☰).
- Mot en kompis ser båda samma repris, och den hoppas över när båda har tryckt. Den som har stängt av repriserna väntar tills kompisen är klar, högst 20 sekunder.
- Ingen kameraknapp under spelet. Med den tecknade grafiken visas reprisen från den vanliga vinkeln.
- Allt om detta finns i `repris.js`.
