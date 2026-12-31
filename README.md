# Er det fup?

Hjælper folk uden it-erfaring med at afgøre, om en besked, en mail, et link eller et opkald er svindel, og viser vej til det rigtige sted.

| Mappe | Hvad det er |
|---|---|
| `app/` | Appen til telefonen (GitHub Pages) |
| `app/motor.js` | Motoren, der vurderer. Bruges af alle tre dele |
| `app/kendte.js` | Kendte firmaer med rigtige sider og telefonnumre. Ret her |
| `app/hjaelper.js` | Hjælperens regler. AI'en kan aldrig overtrumfe dem |
| `app/konfig.js` | Navn og adresse på den fælles database |
| `udvidelse/` | Udvidelse til Chrome og Edge på computeren |
| `android/` | Android-appen med vagten, der kører selv. Bygges af GitHub |
| `server/` | Den fælles database (Cloudflare Worker + D1) |
| `test/` | Test af beskeder, regler, server og udvidelse |

## Sæt den op

1. På GitHub: **Settings → Pages → Deploy from a branch → main → / (root)**. Så ligger appen på `kronborg1980.github.io/Er-det-fup-/`.
2. I Cloudflare: **Workers & Pages → Create → Import a repository**. Vælg repoet, og sæt **Root directory** til `server`. Databasen bliver oprettet automatisk.
3. På Workeren under **Settings → Variables and Secrets** tilføjer du to hemmelige værdier (type *Secret*):
   - `SALT`: en lang, tilfældig tekst. Må ikke ændres senere.
   - `ADMIN_KEY`: en anden lang tekst på mindst 16 tegn. Bruges, når du afgør tvivlssager.
4. Kald Workeren `er-det-fup`, så finder appen den selv. Hedder den noget andet, så ret adressen i `app/konfig.js`.

Udvidelsen: hent `app/udvidelse.zip`, pak den ud, åbn `chrome://extensions`, slå **Udviklertilstand** til, og vælg **Indlæs upakket**.

## Vagten på Android

Vagten læser nye beskeder, når de lander, tjekker links, før de åbner, giver råd, når telefonen ringer, og advarer om fjernstyring. Alt sker på telefonen, og beskedernes tekst bliver ikke gemt. Hver ændring bliver bygget og prøvet på en emulator (`android/proev.sh`). Der er to udgaver:

- **Let** (`er-det-fup-let.apk`): kan hentes direkte. Tjekker links, opkald og fjernstyring, men læser ikke beskeder.
- **Fuld** (`er-det-fup.apk`): læser også nye beskeder af sig selv. Den skal gennem Play Butik, fordi Play Protect spærrer for apps uden for butikken, der kan læse notifikationer.

De færdige filer ligger i grenen [`byg`](../../tree/byg).

## Nye udgaver

Den lette app siger selv til, når der er en ny udgave. Hver gang `main` ændres og alle test er grønne, bliver appen lagt i grenen `hent` sammen med `version.json`. Det, der står i `android/nyt.txt`, bliver vist som nyheder.

Det kræver den faste nøgle som hemmeligheden `SIGNERING` på GitHub. Uden den bliver der ikke udgivet noget. Mister man nøglen, kan de installerede apps ikke opdateres.

## Sådan afgør fællesskabet en sag

- Man svarer på, hvad der skete. Man kan ikke bare stemme "farlig".
- Noget bliver kun markeret som farligt, når mindst 5 uafhængige mennesker har oplevet svindel, mindst 90 % er enige, der er tekniske tegn på svindel, og meldingerne er kommet over mindst 2 dage (eller siden står på en international svindelliste).
- Kendte firmaer kan aldrig stemmes farlige. Rapporterne bliver læst af et menneske.
- "Jeg er utilfreds med firmaet" tæller ikke. Reklame bliver til "irriterende, ikke farlig".
- Et telefonnummer kan aldrig stemmes farligt, fordi numre kan forfalskes og tilhøre en uskyldig.
- Er folk uenige, eller mangler der bevis, afgør et menneske sagen.

Reglerne står i `server/src/regler.js`.

## Hjælperen

"Spørg hjælperen" bruger Cloudflares gratis Workers AI. Den er slået til i `server/wrangler.jsonc` og kræver ingen nøgle. Er AI'en nede, eller er dagens kvote brugt, svarer de faste regler i `app/hjaelper.js` i stedet. CPR-nummer, kortnummer, koder og resten af links bliver fjernet, før noget sendes. Samtalen bliver ikke gemt.

## Privatliv

- Beskeder og billeder bliver læst på telefonen og sendes ingen steder, medmindre man selv trykker "Spørg hjælperen". Så sendes teksten til AI'en uden CPR, kortnummer og koder.
- Når appen slår op i den fælles liste, sender den kun de første 5 tegn af et fingeraftryk.
- Mailadresser og telefonnumre gemmes kun som fingeraftryk, og der er ingen liste, man kan bladre i.

## Hvad den ikke kan

- Den kan ikke bevise, at noget er ægte. Den siger aldrig "sikker".
- Hjemmesiden kan ikke holde øje med telefonen. Det kan kun Android-appen. På iPhone tillader Apple det ikke.
- Vagten kan kun se det, der står i notifikationen, så den ser ikke altid hele mailen.

## Test

`node test/beskeder.mjs` og `node test/regler.mjs` kører automatisk, hver gang du ændrer noget. `test/maaling.mjs` måler på lister over fup-links og almindelige sider, som man selv lægger i `data/`.

## Andres arbejde

Ordlisten bygger på [Stavekontrolden](https://www.stavekontrolden.dk) (GPL 2.0/LGPL 2.1/MPL 1.1). Billedlæsning: [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache 2.0). Skrift: Atkinson Hyperlegible (SIL OFL). Svindelliste: [phishunt.io](https://phishunt.io) (CC0).
