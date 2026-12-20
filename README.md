# playground

En egen spelhall. Startsidan (`index.html`) visar alla spel, och varje spel ligger i en egen mapp.

```
playground/
├── index.html          ← startsidan med alla spel
└── badminton/
    └── index.html      ← badmintonspelet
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
| Mellanslag | Slå (lyra) |
| Hoppa + Mellanslag | Smash |
| Håll ↓ + Mellanslag | Dropp |
| Enter | Ny match (när matchen är slut) |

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
