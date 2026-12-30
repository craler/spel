# spel

Kornhalls spelhörna: små webbspel som körs direkt i webbläsaren, utan byggsteg. Startsidan `index.html` listar spelen.

## Klurklubben (`klurklubben/`)

Klurklubben har 678 kluringar i tio ämnen och tre åldersnivåer (7–9, 10–12 och 13+ år). Spela Klurstegen, gå igenom Klurskolans tjugo lektioner, utmana en kompis i Duellen på samma skärm eller samla upp till tolv spelare för TV-kväll. Fungerar med mus, pekskärm och tangentbord (1–4 eller A–D, Enter går vidare).

| Fil | Innehåll |
| --- | --- |
| `bank.js` | Frågor: ordpar och koder, luringar, talserier och logik. `addQuestions()` tar emot frågor från alla filer |
| `visual.js` | Bildfrågor (mönster, vridningar, speglingar) och bildalfabetet de ritas med (`symbolInfo()`) |
| `text.js` | Textkluringar: gåtor, minimysterier, tankevurpor och ordlekar |
| `lessons.js` | Klurskolans genomgångar: `lessons` (grunder) och `advanced` (fördjupning) |
| `stories.js` och `wordplay.js` | 120 extra gåtor, minimysterier, tankevurpor och ordlekar |
| `scenes.js` | 108 tecknade bildkort med egna lösningsbilder |
| `workshop.js` och `build.css` | 162 interaktiva pussel med egna drag, kontroller och lösningar |
| `sound.js` | Web Audio för knappar, spelhändelser, nedräkning och resultat |
| `app.js` | Spellägen, lottning (`draw()`, `ladderDeck()`, `duelDeck()`), ledtrådar, rättning, Pusselverkstan och resultat |

- För flervalsfrågor står rätt svar först i `a`. Spelet blandar svaren när frågan visas.
- Varje åldersnivå har 172 flervalsfrågor och 54 interaktiva pussel. `stage` 0–2 är svårigheten inom nivån. I `bank.js` och `visual.js` räknas den ut från numret i `id`, så de lättaste ska ligga först.
- Frågor man inte har sett kommer först, sedan de som var längst sedan (`data.seen`).
- Kontrollera i talserier att inget av de felaktiga svaren går att motivera med en annan regel.
- Svar med ord längre än sex bokstäver läggs under varandra på mobilen (`hasLongWord()`), annars bryts de mitt i ordet.
- Resultat, rekord och missade frågor sparas bara i webbläsaren (`klurklubben.1`). Smeknamnen i Duellen sparas inte.
- Skripten och stilen har `?v=...` i `index.html`. Byt värdet när du ändrar filerna.
- `poster.svg` visas på startsidan. `poster.jpg` är samma bild för delningar och hemskärmen.
- Typsnitten Lilita One och Nunito har öppen licens (SIL OFL), som ligger i `fonts/`.

### Pusselverkstan

Välj Stjärnjakten, Rörmokaren, Ljuslabbet, Djurkön, Ordbygget eller Fruktmatte. Varje familj innehåller nio banor per åldersnivå. Öva utan klocka i rundor om tre via `index.html#pussel`. Samma uppgifter ingår i Klurstegen, Duellen och TV-kväll.

I TV-läget stannar utkast och ångrade drag på spelarens egen enhet. Datorn får det svar spelaren skickar och kontrollerar det med pusslets egna regler. Två olika lösningar kan ge rätt, exempelvis om man trycker på lamporna i olika ordning. Varken illustrationerna eller lösningsbilderna behöver skickas mellan enheterna.

I bildfrågor och pussel kan färger, symboler, tal och placeringar ändras från en omgång till nästa. Spelet sparar den senaste varianten per fråga på den enhet som väljer frågor. Spelledaren skickar variantens nummer till varje deltagare. Samma nummer återskapar bilden, ledtråden och facit efter en omladdning.

### TV-kväll

Spelledaren öppnar **Klurklubben → TV-kväll → Skapa spelrum** på datorn. Spegla skärmen till TV:n med AirPlay, Cast eller HDMI och välj gärna helskärm i spelet. Låt värdfliken vara öppen i förgrunden.

1. Skanna QR-koden med mobilkameran eller öppna TV-kväll och skriv av de åtta tecknen. Varje spelare väljer figur och smeknamn. Spelledaren kan själv spela med en mobil.
2. Välj nivå (7–9, 10–12 eller 13+ år), Blandat, Bara text, Bildfrågor eller Pussel, 5 eller 10 frågor och 25, 40 eller 60 sekunder. Tryck på ett namn för att ta bort en spelare innan start.
3. Datorn visar frågan och räknar ner. För flervalsfrågor skickas svaret vid tryck. För interaktiva pussel väljer du **Skicka svar** när du är klar. Du kan ändra ditt svar tills tiden går ut. **Mottaget** betyder att datorn har bekräftat valet. Om alla svarat kan spelledaren visa facit i förtid. En gemensam ledtråd kostar ingen poäng.
4. Prata om lösningen och öppna gärna ett bonusexempel från Klurskolan. Spelledaren trycker fram nästa fråga. Alla spelar hela vägen och varje rätt ger en poäng. Vid lika poäng delar man placering.
5. Gå tillbaka till samma lobby för en ny match eller välj **Avsluta** för att stänga rummet.

Högtalarknappen slår av och på ljudet på den aktuella enheten. De fem sista sekunderna hörs bara på värddatorn.

Spelledarens lobby spelar fem låtar i slumpad ordning. Spelaren nere till höger har paus, nästa låt och ett eget volymreglage. Dra till noll för att behålla bara speleffekterna. Volymen och låtordningen sparas i webbläsaren. Efter en omladdning kan du behöva trycka på spelknappen. När spelet börjar tonar musiken ut. Mobilerna hämtar ingen musik.

Musiken i `klurklubben/tv/music/` är Aisle Thots, Patience (instrumental) och Awkward (instrumental) av Skipp Whitman, What Floor av idokay samt Supermarket Slide av Lance Conrad. Låtlistan finns i `tv/music.js`. Kör `node klurklubben/test/music.mjs` för att testa spelaren.

#### Prova grenen före publicering

- **På en dator** kan du packa upp grenen, öppna `klurklubben/tv.html` i webbläsaren och välja **Prova med två låtsasmobiler**. Övningsrummet visar TV:n och två klickbara mobiler samtidigt, med möjlighet att välja bara fem sekunder. Det körs lokalt utan att ansluta till Supabase.
- **Med riktiga mobiler** behöver både dator och mobiler nå samma webbsida. På ett betrott hemnät kan du köra `python3 -m http.server 8000` i den uppackade projektmappen. Öppna på datorn `http://DATORNS-IP:8000/klurklubben/tv.html` med datorns lokala IP-adress, exempelvis `192.168.1.23`. Undvik `localhost` eftersom mobilen då letar på sig själv. Anslut mobilerna till samma wifi, kontrollera internet och skanna koden. Stoppa testservern med Ctrl+C när ni är klara.
- **Kontroll inför sammanslagning**. Anslut två mobiler, välj olika svar och ladda om den ena mobilen i samma flik. Kontrollera att det bekräftade valet är kvar, att facit visas när tiden gått ut och att omspel behåller spelarna. Prova gärna även en fråga som ingen svarar på.
- **Automatiska tester**. Med Node 22.4 eller senare kör `node klurklubben/test/tv.mjs` reglerna, alla frågor och ett simulerat rum. Med `node klurklubben/test/tv.mjs --live` provas dessutom en värd och två testspelare i ett slumpat rum via projektets riktiga Supabase Realtime.

#### Teknik och avgränsningar

- Den statiska sidan `tv.html` återanvänder frågebank, illustrationer, ledtrådar och Klurskolan. `tv/room.js` sköter reglerna, `tv/session.js` synkroniserar enheterna, `tv/realtime.js` ansluter via WebSocket och `tv/game.js` bygger vyerna. Byt versionsnumret i berörda HTML-filer när du ändrar skript eller stilar.
- Inga nya tabeller, konton eller ändringar av topplistan behövs. Riktiga rum använder [Supabase Realtime Broadcast](https://supabase.com/docs/guides/realtime/broadcast) och [JSON-protokollet 1.0.0](https://supabase.com/docs/guides/realtime/protocol) med spelhörnans befintliga publika projektnyckel. Projektet måste tillåta publika Realtime-kanaler. Om ingen kommer in, kontrollera anslutningen och projektets Realtime-inställningar innan ni publicerar. Försvaga inte andra spelens behörigheter för att felsöka.
- Avsett för 1–12 personer i ett sällskap som litar på varandra. Visa bara koden för dem som ska spela och använd påhittade namn. Kanalerna är publika. Rumskoden och en slumpad kanal per mobil håller isär spelen men ger ingen säker inloggning. Den öppna frågebanken innehåller facit.
- Bara värden räknar tiden och sätter poängen. En mobil får sitt eget svar och får facit först vid rättning. Spelstatus och smeknamn sparas tillfälligt i flikens `sessionStorage` för omladdning. Återställning av värden gäller i upp till sex timmar från senaste sparning. Att stänga värdfliken kan förlora omgången. Datorns historik över visade frågor uppdateras lokalt för att undvika upprepningar.
- QR-koden genereras i webbläsaren med [qrcode-generator 2.0.4](https://github.com/kazuhikoarase/qrcode-generator). MIT-licensen finns i `tv/QR-LICENSE.txt`.

## Launchpad Legends (`launchpad/`)

Ett spel för en Novation Launchpad Mini MK3. Allt spelas i knapparnas ljus; skärmen visar regler, poäng och en klickbar spegel av plattan.
Körs i Chrome eller Edge på en dator, och bör fungera i Chrome på en Android-telefon med en USB-C-adapter (OTG), men det är inte provat. Safari och alla webbläsare på iPhone/iPad saknar Web MIDI. Koppla in plattan med USB, öppna sidan och tillåt MIDI.

Knapparna på Mini MK3: rutnätet 8 × 8, översta raden (▲ ▼ ◀ ▶ Session Drums Keys User) och högerkolumnen (8 knappar, den nedersta heter Stop Solo Mute). Alla är fyrkantiga, och spegeln på skärmen ritar dem likadant.

Kortet på startsidan är släppt och har NYTT-etikett (`isNew: true` i `index.html`). Vill man dölja det igen sätter man `soon: true`, då visas det som Kommer snart och går bara att öppna med `?test=1`.

| Fil | Innehåll |
| --- | --- |
| `js/pad.js` | Launchpad via Web MIDI: Programmer mode, koordinater, ritfunktioner, skickar bara ändrade lampor (RGB-SysEx), spegeln på sidan |
| `js/sound.js` | Syntade ljud (WebAudio): rockbandet till Takt (trummor, bas, distad kompgitarr och leadgitarr med eko, `leadHold` för hålltoner), trummaskinens ljud, två trumset (`KIT`), en synt med eko, fyrverkeri- och undervattensljud. Allt går genom en begränsare (`masterChain`) så att många ljud samtidigt inte spricker. Ljud kräver ett klick på sidan, knapptryck på plattan räknas inte |
| `js/games.js` | Småspelen: Färgminne, Takt (rytmspel), Rymdförsvar, Sjunkbomb, Ficklampan, Minneslabyrinten, Portalhopp, Mullvad, Minne, Pad-pong, plus font (siffror, bokstäver, stora siffror), slutskärm och knappen för 1 eller 2 spelare |
| `js/classics.js` | Klassiska brädspel: Fyra i rad och Sänka skepp (båda mot datorn eller två spelare) och Släck allt (ljuspussel) |
| `js/toys.js` | Musik och leksaker: Trumset, Trummaskin, Fyrverkeriet och Livet |
| `js/main.js` | Spellistan sida för sida (`PAGES`), menyn, spel-loopen, tillbaka-knappen och skärmen |

- Menyn: plattan visar en regnbågsljusshow (`SHOWS` i `main.js`, sex effekter som tonar över i varandra), och tryck på plattan skickar ut färgade ringar. Knapparna i högerkolumnen är spellistan (ett spel per knapp, i spelets färg), och spelen ligger på tre sidor (Spel, Brädspel och två spelare, Musik och leksaker) som ◀ ▶ byter mellan. En knapp i högerkolumnen eller ▲ ▼ visar spelet på plattan (namnet och sedan en demo); samma knapp igen eller ett tryck på plattan startar det. Håller man musen över ett spel i listan på skärmen visas spelets demo direkt på plattan (utan namnet). Efter 15 s utan tryck går menyn tillbaka till ljusshowen. Håll in knappen uppe till höger (User, röd) för att gå tillbaka.
- Färgminne: fyra färgfält som i Simon. Första nivån är tre färger i rad. Ordningen visas 20 % snabbare än i första versionen (`timing()`). Före varje nivå lyser nivåns nummer kort upp i vitt (`levelFor`).
- Rymdförsvar: saker kommer ner mot en; tryck i nedersta raden för att skjuta upp i den kolumnen. Sidoknapparna är vapen (`RF_WEAPONS`: Laser, Trippel, Solfjäder, Raket, Blixt), ett nytt låses upp vid våg 2–5 och blinkar vitt tills man väljer det. Fiender (`RF_FOES`): röd vanlig, rosa pansar (3 träffar), vit snabb. Tre liv på översta raden.
- Ficklampan: en labyrint större än plattan (`carveMaze`, 11 × 11 upp till 21 × 21) där plattan följer pricken. Bara väggar nära pricken lyser, utgången pulserar grönt och ett svagt grönt sken vid kanten visar riktningen. Från nivå 3 finns nycklar och dörrar i samma färg (gul, blå, röd), placerade så att nyckeln alltid går att nå före sin dörr.
- Minneslabyrinten: en slingrande gång på 8 × 8 (`memoryMaze`) lyser i 3 s (`showFor`). Går man in i en vägg blinkar den rött, man åker till start och väggen lyser svagt resten av nivån. Gången blir längre och får fler återvändsgränder för varje nivå.
- Portalhopp: en figur springer själv och vänder vid väggar. Första trycket sätter en blå portal, nästa en orange, sedan flyttas de i tur och ordning. 16 banor i `PH_LEVELS` (`name`, `map` med 8 × 8 tecken, `par` = portalflyttar för tre stjärnor, standard 2, och `hint` som visas tills första portalen sätts).
  Tecken: `#` mark, `^` taggar, `S`/`s` start åt höger/vänster, `G` mål, `b` knapp som öppnar alla dörrar `D`, `t` tidsknapp (dörrarna öppna i `PH_TIMER` steg), `|` portalrensare (tar bort båda portalerna), `J` hoppplatta (skjuter figuren snett uppåt i `PH_JUMP` steg, och hoppet fortsätter genom portaler).
  Portalerna ligger kvar när figuren dör, färre portalflyttar ger fler stjärnor och den nedersta knappen i högerkolumnen börjar om banan. ◀ ▶ byter bana bland dem man har nått, och bästa stjärnorna per bana sparas (`legends.portalhopp.stars`).
  Ny bana: `phCheck(karta)` i konsolen provar alla portalpar som sätts före start. Banan ska inte gå att klara utan portaler (`none: false`). Banor med portalrensare kräver nya portaler medan figuren springer, och dem testar man genom att spela.
- I båda labyrinterna går man ett steg genom att trycka på rutan bredvid pricken (eller längre bort åt samma håll, `stepToward`).
- Takt: rytmspel i stil med Guitar Hero till "I bergakungens sal" (Grieg 1875, fri att använda) i rockversion. Melodin finns i `TAKT_THEME` (4 takter, halvtoner över A3), powerackorden i `TAKT_ROOTS`, och `TAKT_SONG` är låtens delar: tonart (A-moll eller E-moll) och tempo, som ökar mot slutet som i originalet.
  Varje träff spelar melodins ton på leadgitarren. Filerna följer melodin efter tonhöjd (`TAKT_RANK`), så samma slinga alltid har samma form. Långa toner har en svans som man håller intryckt (`leadHold` låter så länge man håller), och släpper man för tidigt bryts serien.
  Nivå 1 har fyra filer, bara tonerna på taktslagen (bandet spelar resten, `auto`) och hålltoner bara på de längsta tonerna. Nivå 2 har sex filer och alla toner, nivå 3 åtta filer och högre tempo (`TAKT_LEVELS`).
  Ju längre serie, desto mer spelar bandet (×2 öppna gitarrackord, ×3 crash och snabba hihats, ×4 arpeggio). 70 % träffar låser upp nästa nivå. Ljudet skickas tidigare med högtalarnas fördröjning (`outputLatency`) så att det landar med ljusen.
- Fyra i rad: bräde 7 × 6 längst ner på plattan, brickorna faller från översta raden. Datorn söker med negamax och alfa-beta (`c4Best`), och `C4_LEVELS` styr hur många drag framåt den ser och hur ofta den slumpar. Varje vinst i rad höjer nivån, en förlust avslutar.
- 1 eller 2 spelare: i Fyra i rad, Sänka skepp och Pad-pong växlar Keys på översta raden (`PLAYERS_BTN`) mellan att spela mot datorn och två spelare på samma platta. En stor 1:a eller 2:a visas en stund (`playersInput`, `drawPlayers`). I Pad-pong spelar datorn blå och missar oftare ju snabbare bollen går.
- Sänka skepp: flottan (`BS_FLEET`: 4, 3, 3, 2, 2) slumpas så att inga skepp rör varandra. Blått = miss, orange = träff, rött = sänkt, och vattnet runt ett sänkt skepp markeras. Träff ger ett skott till. Datorn (`bsAim`) räknar hur många sätt skeppen kan ligga på och skjuter där det är flest, men slumpar ofta (`BS_SLOPPY`) så att den går att slå. Den behöver runt 34 skott för en hel flotta.
- Släck allt: ett tryck växlar lampan och dess fyra grannar. 12 nivåer från 3 × 3 till 8 × 8 (`LO_LEVELS`: storlek och antal slumptryck). Pusslen görs genom att trycka slumpvis på ett släckt bräde, så de går alltid att lösa. `loSolve` räknar ut kortaste lösningen (Gauss-elimination över GF(2)), som ger `par` och tipsen.
- Trummaskin: 8 ljud × 16 steg i tre lager (bas, trummor och melodi på pentatonisk skala). Steg 9–16 spelar samma som 1–8 tills man ändrar något där (`split`). Ljuden schemaläggs i förväg på ljudklockan som i Takt. Takten sparas i `legends.trummaskin`.
- Fyrverkeriet: gnistorna ritas mellan knapparna (`fwSplat` fördelar ljuset på de fyra närmaste) och adderas. Sorterna finns i `FW_TYPES`.
- Livet: Conways Game of Life på 8 × 8 där kanterna hänger ihop. Färgen visar cellens ålder, ◀ backar upp till 200 steg, och varje födsel spelar en ton efter raden. Mönstren finns i `LIFE_PATTERNS`.
- Sjunkbomb: ubåtsjakt. Fartyget på översta raden, vågor på rad 2. Ett tryck släpper en sjunkbomb i kolumnen som smäller på det djup man tryckte (smällen når en ruta åt varje håll). Ubåtarna (`SB_SUBS`) skjuter upp minor som kostar ett liv om de når ytan under fartyget. Högst `SB_MAX` bomber i vattnet. Varje våg blir snabbare.
- Trumset: trummor att spela direkt, 16 plattor på 2 × 2 (`TS_PADS`) och 8 extraljud i högerkolumnen (`TS_EXTRA`). Drums = rockset, Keys = elektroset, ▶ = metronom, ▲ ▼ = tempo. Stängd hihat klipper den öppna.
- Mullvad visar före varje omgång vad färgerna ger (grön 1, guld 5, röd −3) och räknar ner 3-2-1.
- Nytt småspel: lägg ett objekt i `games.js`, `classics.js` eller `toys.js` (eller en ny fil som laddas före `main.js` i `index.html`) med `start/update/draw/input/hud/demo` och lägg till det på en sida i `PAGES` i `main.js` (högst 8 per sida, en per knapp i högerkolumnen; ◀ ▶ på översta raden byter sida i menyn). `legend` visar färgförklaringar på skärmen. Översta raden 0–6 är fri, knapp 7 är tillbaka.
- Rekord sparas i webbläsaren (`legends.best.<id>`).
- Skripten och stilen i `launchpad/index.html` har `?v=...` på slutet. Byt värdet när du ändrar filerna, annars kan webbläsare visa en gammal version.
- Ser färgerna urblekta eller för mörka ut på riktiga plattan: justera `GAMMA` i `pad.js`.

## Duv-Diarré (`fagelbajs/`)

Flyg en duva över staden, pricka folk och bilar, bygg kaos och klara dig undan jakten.

Koden är vanliga skript (inga moduler, inget byggsteg) som delar ett globalt scope och laddas i den här ordningen:

| Fil | Innehåll |
| --- | --- |
| `js/core.js` | Hjälpfunktioner och delat speltillstånd |
| `js/audio.js` | Ljud: syntade toner och `audio/samples.mp3` (krasch + vingslag) |
| `js/plan.js` | Stadsplanen: vilka stadsdelar som ligger var, flodens väg, broarna, vägen under hjulen (`groundAt`, `deckAt`) |
| `js/city.js` | Stadens kvarter: hus, parker, torg, mat, staty, bröllop, byggda efter planen |
| `js/world.js` | Båtar, bollspel, krockade bilar, stridsvagnar, polishelikoptern |
| `js/walkers.js` | De som går och springer: egen takt, sällskap, pauser, övergångsställen, jakten på duvan |
| `js/traffic.js` | Trafiken: varje bil har en egen förare. Fart, avstånd, svängar, trafikljus, väjning, ärenden vid trottoaren |
| `js/events.js` | Händelser på stan: demonstration, konsert, parad, bilsalong och stadslopp. Vad som händer, vem som gör vad och musiken |
| `js/fest.js` | Hur händelserna ser ut: scen, plakat, banderoller, ballongduva, konfetti |
| `js/places.js` | Broar, landmärken, hamnen och båtarna: vad man kan krocka med och hur det ser ut |
| `js/flight.js` | Flygmodellen: allt som avgör hur duvan känns att flyga, med alla trimvärden i tabellen `FLIGHT` överst |
| `js/ragdoll.js` | Den döda duvan: en slapp kropp med leder som faller, studsar och blir liggande efter hur den kraschade. Trimvärdena står i tabellen `DOLL` |
| `js/chili.js` | Chilin: var nästa dyker upp, hur länge den stannar och vad den gör med duvan |
| `js/food.js` | Maten: var brödsmulor, korv och pizza ligger och vilket bajs de ger, med modellerna |
| `js/thermals.js` | Uppvindarna: vilka skorstenar de står över, hur de lyfter, och ångan och svalorna i dem |
| `js/birds.js` | Andra fåglar: måsar, småduvor, kråkor, svanar och flyttfåglar i V (bara att titta på) |
| `js/balloon.js` | Hur luftballongerna ser ut |
| `js/rings.js` | Ringbanan: banan, klockan, varven som sparas och skickas som länk, tavlorna, ringarna och spökduvan |
| `js/game.js` | Regler och simulering: bajs, poäng, hot, krasch |
| `js/goo.js` | Hur bajset ser ut: strålen, stänket, fläckarna och kladdet på bilar och folk, med egna shaders |
| `js/wind.js` | Luften i hög fart: strimmor, vingspetsspår, ringar, vind och gatudamm, med egna shaders |
| `js/gl.js` | WebGL 2-rendering: ljus, skuggor, fasader, mark, himmel |
| `js/post.js` | Ultra: framkallar bilden i efterhand (hörnskugga, studsande sol, strålar, glöd, exponering, skärpedjup). Alla reglage står i `darkroom` och `prints` högst upp |
| `js/looks.js` | Garderoben: upplåsbara prylar att bära, deras 3D-modeller och tyg, sparade i webbläsaren |
| `js/render.js` | Kamera, duvan, 3D-scenen och 2D-lagret (sikte, varningar, HUD) |
| `js/pad.js` | Handkontroll: PS4, PS5, Xbox med flera, i luften och i menyerna |
| `js/main.js` | Tangentbord, pekskärm, tips och spel-loopen |

Testa lokalt: `python3 -m http.server` i repots rot och öppna `http://localhost:8000/fagelbajs/`.

Bra att veta:

- Ljud: inspelade filer i `audio/` (bajs, splatt vid träff och nedslag, hök, kanonskott, träffmarkör, stadsbrus), resten syntas i `js/audio.js` (vind, vissling, billarm, motorljud från de fyra närmaste bilarna).
- Ljudnivåer som ändras varje bildruta går via `setParam()` i `audio.js`, som bara skickar verkliga ändringar. Det var det som gjorde spelet hackigt efter en lång paus.
- Flygningen (`flight.js`): spelaren styr riktningen, farten följer av energin. Höjd blir fart och fart blir höjd, luften och svängar tar lite, och bara vingslag ger ny energi (inget över 25 m/s). Marschfarten är 17,5 m/s (`cruise`), och gränserna runt den i `FLIGHT`, `pigeon.js` och `wind.js` är satta efter den: ändras den mycket ska de följa med.
  I ett dyk styr duvan med vingarna på glänt (`diveTurn`, `shutTurn`, `shutLean`).
  Pil upp dyker 54°. Släpper man planar duvan ut mjukt och håller den höjd hon har, hur lågt det än är. Ingenting hjälper henne undan marken eller husen: släpp eller dra upp i tid.
  Siktets ring blir röd strax innan det är för sent (`late`). Mer fart kvar efter ett dyk: sänk `d1` och `d2`.
- Fart kommer bara av höjd. Shift/DYK fäller in vingarna och duvan faller som en kastad sten (`heavier` gör den tyngre än så) efter en hård knuff på vägen in (`foldPush`), och med spaken nedåt tar den i lite till, med vingarna öppna eller infällda (`steerDown`, `openDive`, `openFrom`). Så länge Shift hålls dyker den, även med spaken uppåt (`shutTip` välter den ur en snabb stigning). Shift ska vara minst 30 % snabbare än bara spaken. När man släpper slungas duvan vidare, mer ju längre och fortare den föll (`slingFull`, `slingTime`, `slingPush`). `rushNow()` (0–1) är hur fort det *känns*: kameran, vinden, ljudet och Ultras kantsudd går efter den.
  Uppåt tar luften tillbaka det dyket gav: `upHeavy` bromsar en snabb stigning, `upBend` gör övergången från plant till uppåt mjuk, och slungan verkar bara framåt. Utan det steg duvan högre än den startade.
  Vingarna har en enda kraft för både svängen och uppdraget: `turnGrip` gör att duvan svänger lika mycket som den lutar från första stund, `turnShare` att den lutar mindre när kraften redan går åt uppåt, och `turnWhip` att den aldrig snärtar runt. En sväng i hög fart kostar fart (`turnCost`, `turnEase`), så bågen drar ihop sig av sig själv.
  I 1 och 2 faller duvan med infällda vingar som en kastad sten: bara tyngdkraften och luftens motstånd (`shutTop`), ingen vinkel den styr mot.
- Kraschen (`startCrash()`/`advanceCrash()` i `game.js`) är inte animerad. `limpDoll()` tar över duvans verkliga läge, fart, rotation och vingslag, och sedan bestämmer fysiken: kroppen, huvudet, stjärten, fötterna och vingarna krockar var för sig
  med mark, hus, bilar, träd och broar, och flyter i vatten. Bilden blir grå och ordet ”wasted” kommer efter 0,9 s. Skylten med orsaken kommer först på slutskärmen.
- Luften (`wind.js`) är inte målad på bilden utan hänger i världen, så hus skymmer den. Strimmorna står stilla och kortet räknar ut dem, spåren följer vingspetsarnas verkliga väg, och ringarna kommer vid sparken och när spurten slår i toppen.
  Snabbast har färre strimmor och varken vind eller damm. Med ”minska rörelse” i systemet försvinner strimmorna och vinden.
- Kameran (C) växlar mellan bakom duvan (`flyCamera()`, siffrorna i `chaseCam`) och duvans ögon, bredvid kinden (`camView` 0 och 2, `setCamera()` i `render.js`).
- Bajset kommer ur gumpen (`birdPoint()`/`payload()` i `game.js`). En skarp sväng slungar det utåt, och träffytan växer när duvan stiger och krymper i dyk (`spreadNow()`).
- Så ritas det (`goo.js`): strålen är ett band per droppe som shadern gör runt, med midjor som smalnar och släpper (`buildJets()`). En fläck är en enda ruta där shadern räknar ut form, tjocklek och glans.
  Den skrivs en gång när den landar (`layStain()`), är blöt i en halv minut och torkar sedan. Fläckarnas sexton former räknas ut på grafikkortet medan menyn visas (`bakeSplats()`).
  Det som träffas (bil, människa, buss, stridsvagn, staty) ritas en gång till med samma modell, och då syns bara kladdet (`coat()`): det passar därför vad som helst och följer med. Färgerna finns i `gooKinds` (`looks.js`).
- Topplistan är gemensam och ligger i Supabase (tabellen `scores`, se `scoreApi` i `game.js`). Går den inte att nå visas datorns egen lista.
  Listan börjar om vid `season` i `game.js`: äldre poäng ligger kvar i tabellen men räknas inte, och varje enhets egen lista och rekord rensas en gång. Flytta fram tiden för att nollställa igen. Nyckeln i spelet får läsa och lägga till, inte ta bort.
- Broms på Q och dyk på Shift. På datorn står de som skyltar till höger och lyser när de hålls in (`#keys`, `keySigns()` i `main.js`); på mobilen är de knappar (`#t-brake`, `#t-dive`, `thumbButtons`): vingarna framåt, stjärten utfälld, nosen upp (`brake` i `simulate()`). Vingarna slår så hårt som det behövs (`bird.work` i `flight.js`): för fullt så länge det finns fart att bli av med eller duvan faller, sedan allt lugnare ner till `brakeCalm`. Tummen kan ligga i skarven mellan två knappar, men aldrig på DYK och BROMS samtidigt.
- Generalrepetitionen (`rehearsals` i `gl.js`): ett grafikkort gör klart en shader först när den ritas för första gången, och då stod bilden stilla vid första träffen. Därför ritas allt sådant (fläck, kladd, stråle, rök, fjädrar, vind, affischer) en gång på en osynlig plats medan menyn visas. En ny effekt med egen shader eller egen blandning ska in i listan.
- Polishelikoptern är avstängd (`heliEnabled=false` i `world.js`). Den finns i `updateHeli()` (`world.js`) och `drawHeli()` (`render.js`). Rotorerna är genomskinliga skivor med utsmetade bladstreck (`veil`-batchen i `gl.js`).
- Handkontroll (`pad.js`): vänster spak eller styrkorset styr, R2 dyker, L2 bromsar, ✕ bajsar, △ byter kamera, Options pausar. Knapparna trycker på spelets vanliga tangenter (`padKeys`), så reglerna är desamma. `padOn` säger att det är kontrollen som används just nu: då byter skyltarna namn (`padNames`) och touchknapparna försvinner. En tangent, musen eller ett finger tar över direkt.
- Chrome på Mac ser inte en PlayStation-kontroll via Bluetooth, fast datorn och Safari gör det. Där läser spelet kontrollen direkt med WebHID (`padReport()`, `rawAsk()`): spelaren väljer den en gång i en lista, via Handkontroll överst i Inställningar, och sedan hittas den av sig själv. Den vägen finns ingen vibration.
- I menyerna flyttar spaken eller korset markeringen till närmaste knapp åt det hållet (`padNext`), ✕ väljer och ○ backar. Tappar spelet kontakten med kontrollen blir det paus.
- Safari räknar inte ett tryck på kontrollen som ett tryck på sidan, så ljudet kan behöva ett tryck på skärmen först (`openSound()` i `audio.js`). Vibration finns inte i webbläsaren på iPhone.
- Pekskärmens spak är analog med dödzon och mjuk kurva (`steer()` i `main.js`).
- Hökens skugga är en egen platt siluett som bara ritas i skuggkartan (`hawkShadow()` i `render.js`).
- Fyra tider på dygnet (`skies` i `gl.js`), en ny för varje flygning. Natten är borttagen men koden för den finns kvar (`night` i himlen, `nightLights()` i `render.js`). Fönsterputsarna är avstängda (`b.cleaner` i `city.js`), och en femtedel av fotgängarna är borttagna (`walkersOf()` i `walkers.js`).
- Trafiken (`traffic.js`): gatorna är ett rutnät av korsningar (`nodeAt`) och sträckor (`streetAt`), med högertrafik åt båda hållen. Varje bil har egen fart (`pace`), gasfot (`power`), avstånd (`gap`) och
  reaktionstid (`react`). `drive()` håller avstånd, bromsar och svänger; `letIn()` avgör vem som får köra in i en korsning (trafikljus, högerregeln, vänstersväng väntar, aldrig in om det är fullt på andra sidan).
  `streetLimit` och `streetCars` säger hur fort och hur tätt det kör i varje stadsdel. Trafikljusen räknas ut ur klockan (`lightAt`) och ritas på hörnens lyktstolpar (`drawSignals()` i `render.js`).
- Fotgängarna (`walkers.js`): `stroll()` är den egna promenaden, `hunt()` jakten. Den som ska över gatan väntar tills `clearToCross()` säger att det är fritt, och bilarna släpper fram dem (`zebras`). Ingen ändrar sig medan
  en klick är på väg ner mot dem (`doomed`), så att siktet går att lita på.
- Folk som går och springer: `strideOf()` i `walkers.js` mäter hur fort var och en verkligen rör sig och ger steglängd, takt, riktning och armar, så att fötterna följer marken. Själva steget ritas i `folk()` i `shaders.js`.
- Staden (`plan.js`): 64 × 64 kvarter som läggs ut av en plan och sedan upprepas. Planen är alltid densamma, så att den som spelar kan lära sig hitta. Stadsdelar (`ZONE`): Innerstaden, Gamla stan, City, Miljonprogrammet, Villastaden, Hamnen och Storparken, med egna hus, färger, torg och landmärken. Två städer med höghus och två gamla stadskärnor ligger vid vattnet (`townAt`), runt dem Innerstaden, och utåt lägre hus, miljonprogram, villor och skog. Hamnen finns bara som två rader kvarter längs utvalda kajer (`harbours`), och varje kran har ett fartyg vid kajen. Kvarteren i `city.js` slumpas ur stadsdelens egna sorter. Testet på hashen i `test/run.js` larmar om någon råkar ändra staden.
- Floden går genom staden med kajer, sjöar och 76 broar i fyra slag (`bridges`, `kind` 0 stenvalv, 1 stålbåge, 2 snedkabel, 3 hängbro). Allt som står på marken frågar `groundAt(x,z)` hur högt den ligger, och allt över vägen byggs ur `bridgeFrame()`, som både ritas och krockas med.
- Händelser (`events.js`): när duvan har flugit 230–400 m sedan förra händelsen startar en slumpad händelse framåt, utom synhåll och minst 220 m från andra pågående (högst två åt gången). `eventKinds` säger hur många träffar som krävs, hur lång tid det tar och vad det ger. Tågen går på gatan (`march()`), och gatan är avstängd för bilar under tiden (`shutStreet()` i `traffic.js`). De som träffas blir liggande, grannarna hoppar undan, och när målet är nått springer resten därifrån. En pil visar vägen de första 12 sekunderna. `startEvent('konsert')` i konsolen startar en viss sort.
- Stridsvagnar (bromsar, svänger på stället, rekyl) finns i `updateTanks()` (`world.js`), näten i `updateThreats()` (`game.js`). Hur de ser ut och rör sig står i `net.js`: riktiga nät av knutar och tråd med en blytyngd i varje hörn, som simuleras men inte påverkar om man blir träffad. Hur hårt nätet håller står i `FLIGHT` (`netHeavy`, `netHold`, `netBig`, `netLimp`, `netWeak`): i nätet går det bara nedåt, och efteråt är vingarna svaga en stund.
- Bedrifter sparas i webbläsaren (`feats` i `game.js`), liksom rekord och antal flygningar.
- Affischen `poster-v2.jpg` (den förra finns kvar som `poster.jpg`) visas på startsidan.
- Chili (`chili.js`, ritas i `render.js`): en i taget, på en ny slumpad plats framför duvan, helst bakom ett hus så att ingen ser den dyka upp. `chiliSpots` säger var (tak, gata, ovanpå en bil som kör, under en bro, uppe i skyn),
  hur ofta och hur länge den räcker: 10 s på ett tak, upp till 14 s där den är svår att nå. Samma sorts plats kommer aldrig två gånger i rad. Den väntar i 38 s (klockan står när duvan är nära) och blinkar innan den försvinner.
  Första kommer efter 9–20 s, nästa 24–52 s efter att förra har slutat verka, och varje träff kortar väntan med 0,8 s (`hurryChili()`). Bajset sprutar av sig självt (tanken töms inte) och duvan flyger som en raket på det.
  Trycket kommer i stötar (`squeeze()` ger `bird.gush`, 0–1): ju hårdare, desto mer fart (`gushTop` i `flight.js`, uppåt bara `gushUp` av den), tjockare stråle, bredare ring och djupare nertryckt gump (`rumpNow()`). Elden runt strålen ritas i `afterburn()` i `goo.js`.
- Korset på kyrktornen (`b.cross` i `city.js`, `crossUnder()` i `game.js`) ger 100 poäng och ett klockslag, en gång per kyrka och flygning.
- Under broarna: undersidan (`underDeck()` i `places.js`) krockas bara med duvans rygg (`headRoom`). Den som stiger mjukt in i den slår i huvudet och glider vidare (`scrape()`), bara en hård stigning kostar en fjäder. Kameran duckar med (`roofOver()` i `render.js`).
- Garderoben (`looks.js`, `#wardrobe` i `index.html`): en egen skärm med duvan på en scen som går att vrida, flikar per plats (huvud, ögon, hals, rygg, bajs), brickor med
  miniatyrer som renderas från 3D-modellen (`makeThumb()`), sällsynthet och framsteg mot upplåsning. Låsta prylar går att prova men inte bära. Nya upplåsningar visas efter flygningen (`lookNews()`).
- Mat (`food.js`): upp till fem bitar ligger på torg, trottoarer och platta tak framför duvan. Det räcker att svepa inom 3 m. Tanken fylls och bajset ändras: smulor sprider (9 s), korv ger tre stora klumpar som var och en
  träffar alla i ringen (ett tryck per klump), och pizza är segt (12 s): fläckarna ligger kvar i 45 s, en räcker för att en fotgängare ska fastna och två för en bil. Siffrorna står i `foodKinds`. Chili går före, maten väntar tills den är slut.
- Uppvindar (`thermals.js`): över var tredje kvarter med hus står en pelare av varm luft, alltid på samma ställen. Den lyfter duvan upp till 17 m/s utan att kosta fart, nästan inget med hopfällda vingar. `warmAir` säger hur många, breda och höga de är och hur mycket som syns (`shows`). Ångan börjar lika bred som skorstenens eller fläktens mynning (`flue`).
- Ringbanan (`rings.js`) är ett eget spelläge (`racing`): samma stad, men inga hot, händelser, mål eller poäng, och inget av det räknas i det vanliga spelet. Banan står i `course.rings`, och kameran ligger rakt bakom duvan (`chaseCam.race`). Ett varv sparas som duvans plats fyra gånger i sekunden,
  packas till knappt tusen tecken (`packLap`) och skickas till en kompis som `#varv=…` i adressen. `unpackLap` släpper bara in varv som verkligen går genom ringarna på den tid de påstår. Ändras banan slutar gamla varv att gälla, och `houseLap` måste flygas om.
- Upplåsningarna räknas i `stats` (sparas i webbläsaren): poäng totalt, flest stjärnor, klarade händelser, uppätna chili, träffade fotgängare, krockade bilar och bästa
  poäng innan första fjädern tappades (`countFlight()`, `hurt()`). En ny pryl är en rad i `lookList`, en `build…`-funktion, en rad i `drawLook()` och en vy i `thumbView`.
- Prylarnas modeller byggs en gång (`rigid()`), i en enklare version under flygning och i full detalj i menyer och garderob (`lookDetail()`). Varje bildruta flyttas de bara med huvudet.
  Mantel, halsduksändar, slips, toarulle och pannbandets band är riktigt tyg (Verlet, `updateCape()`/`stepChain()`, ritas av `ribbonEnd()`) som hålls utanför kroppen med `pushOutOfBird()`.
  Vad en pryl är gjord av (stickat, filt, läder, sammet, päls, borstad metall, ädelsten, glitter …) väljs ur `made` och räknas ut i shadern (batchen `attire`), utan texturer. Jetpackens lågor är samma eld som chilins (`jetFlame()` i `goo.js`).
- Alla js-filer delar samma namnrymd: två funktioner med samma namn i olika filer gör att den sista vinner utan ett ord. `test/run.js` säger ifrån.
- Det som inte är hus (kranar, fartyg, broar, torn, båtar, kajer) har material `MADE` (2,2): modellen säger med `mesh.as(STONE)` och så vidare vad varje del är gjord av, och `built()` i shadern ger den rost, fogar, veck, plank eller glas. Fler former behövs då inte.
- Material väljs med färgens alfa (`gl.js`): 0 matt, 1 fasad, 2 självlysande, 3 tyg (ljusare i kanten), −1 blankt, −2 metall (speglar himmel och mark). Batcherna `cloth`, `gloss`, `metal` och `aglow` (lyser själv: gloria, lågor) används av prylarna.
- Grafik (Inställningar): Auto, Ultra, Snygg, Snabb eller Snabbast (`quality`/`gfx` i `core.js`, `setLevel()` i `main.js`).
  Ultra (`ultra`, nivå −1) ritar samma scen som Snygg men i linjärt ljus med 16 bitar per färg (`#define ULTRA` i shaderna), och `post.js` gör bilden klar. Alfakanalen säger hur stor del av ljuset som kommer rakt från solen (`direct`), så att hörnen bara mörknar i skuggan.
  Auto tar bara till Ultra på en stark dator (minst sex kärnor, aldrig telefon eller surfplatta) när Snygg gått lugnt i 26 s, och backar för gott om det hackar (`fagelbajs.autoCeil`). Klarar kortet inte Ultra finns valet inte (`canUltra()` i `gl.js`).
  Snabb: mindre skuggkarta med ett sampel, 9 × 9 kvarter, enklare duvkropp och shaders, lägre upplösning. Snabbast: inga riktiga skuggor (mjuka skuggfläckar i stället, `blob()` i `render.js`),
  7 × 7 kvarter och tätare dis, människor bara inom 80 m, ännu lägre upplösning och ingen rök.
- Auto (`keepPace()` i `main.js`) går direkt till Snabbast om bildrutorna kommer för långsamt, och provar sedan nivåerna ovanför en i taget när det går lugnt. En ändring behålls bara om den
  gav fler bilder per sekund: på en skärm som är låst till 30 bilder per sekund (telefon i strömsparläge) hjälper ingenting, och då behålls Snygg och full upplösning. Samma test gäller upplösningen.

Så hålls bildrutorna billiga (bra att känna till innan något läggs till):

- Bara det som syns ritas. Statiska föremål packas en gång per kvarter (`packBlock()` i `render.js`) och varje bildruta kopieras de kvarter som ligger i bild, närmast först (`fillStatics()`).
  Rörliga föremål prövas ett och ett mot bilden (`inView()`).
- Skuggorna från allt som står still ligger i en egen skuggkarta som bara ritas om när duvan flugit 32 m eller något ändrats (`staticShadow()` i `gl.js`, `shadowDirty`).
  Varje bildruta kopieras den och bara det som rör sig ritas ovanpå.
- Detaljnivå efter avstånd: träd, människor och bilar har en enkel modell längre bort; lyktstolpar ritas bara nära.
- Ritordning: hus och föremål först, sedan mark, sist himmel. De dyraste pixlarna (mark och himmel) räknas då bara där de syns.
- Text på 2D-lagret ritas en gång till en liten bild och stämplas sedan ut (`text()` i `render.js`). Text med kontur var tidigare den enskilt dyraste delen av en bildruta.
- Inget skapas i onödan varje bildruta: fotgängare (`walkersOf()`), bilar (`addCar()`) och duvans kropp (`bodyData()`) görs en gång och uppdateras på plats.

Trimvärden att känna till: stjärngränser `thresholds` (game.js), riskbonus och kombo i `award()` (game.js),
tankens påfyllning `recharge()` och hökens fart `updateHawk()` (world.js), kvarterstyper i `city.js`.
