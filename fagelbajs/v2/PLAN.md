# Duv-Diarré v2: plan

Målet: det ska kännas riktigt bra att flyga, och man ska vilja flyga en gång till. Allt annat kommer efter det.
Spelet ska gå bra på iPhone och skoldatorer och se riktigt bra ut på bra datorer.

Planen bygger på sex granskningar av dagens spel (flygning, kamera, spelets drivkraft, prestanda, bild, kod).
Varje fynd har kontrollerats av en agent som försökte motbevisa det. Robotpiloter har flugit hundratals flygningar.
Robotar är inte barn: jämförelserna går att lita på, men inte de exakta tiderna.
Inget är mätt på en riktig iPhone eller Chromebook, och ingen människa har flugit den nya modellen ännu.

## Beslut jag vill ändra på

| I dag | Problemet | I v2 |
| --- | --- | --- |
| En knapp bestämmer farten | Dyket bromsade in först, och farten kom sedan från ingenstans | Farten följer av höjden (steg 1, finns på test) |
| Kameran tittar mot där bajset landar | Horisonten syns nästan aldrig, och när man stiger tittar den nedåt | En kamera som visar horisonten, valbar bredvid dagens |
| Vägg, tak eller träd = död direkt | Robotarna dog nästan alltid med alla tre fjädrarna kvar | En snedträff kostar en fjäder, rakt in är fortfarande WASTED |
| Poäng och stjärnor är samma sak | Att stiga till taket och hålla Space, utan att styra, gav ca 1 900 poäng. En bra lågflygare fick 624 (median) | Stjärnor följer hur mycket man bajsar ner, poängen hur snyggt man gör det |
| 60 sekunder på sig till första stjärnan | Tog aldrig slut i 252 robotflygningar | Bort. Ett uppdrag visas där i stället |
| Rekordet är målet | Efter ungefär tio flygningar kommer nästan inget nytt | Tre uppdrag i taget och en duvnivå |

## Steg 1. Flygningen (finns på test)

Kvar: Jonas och sonen provflyger, sedan trimmas värdena i tabellen `FLIGHT` i `js/flight.js`.
Allt nedan ställs in efter flygningen, så den måste kännas rätt först.
När den godkänns tas den gamla flygningen bort. Höken och näten träffar oftare i den nya flygningen och behöver ställas om.

## Steg 2. Se och styra flygningen (finns på test)

1. Ny kamera med horisont, valbar bredvid dagens (knappen "Kamera" eller V på testsidan). Dagens blir kvar tills Jonas väljer.
2. Mobil: DYK och BAJSA går att hålla med en tumme (tryck mitt emellan), och spaken hamnar där tummen landar.
3. Mobil liggande: fjädrar och bajsmätare är flyttade från mitten, där siktet är.
4. Slutskärmen: kraschen går att hoppa över, bästa träffen spelas upp på hela skärmen, sedan poängen, vad som är närmast att låsa upp och en knapp som alltid syns.
5. Prestandamätare på testsidan: Inställningar → Prestanda → Mät. Jonas kör den på iPhone och Chromebook.

## Steg 3. Viljan att spela vidare

1. En snedträff kostar en fjäder. Fjädrar ska gå att få tillbaka, annars förstör en tidig skråma resten av flygningen.
2. Stjärnor skilda från poäng, och sprej från hög höjd ger inte kombo. Försiktiga barn som flyger högt ska lockas ner, inte straffas.
3. Tre uppdrag i taget och en duvnivå (`underlag/uppdrag.js`). De ska också synas på slutskärmen.
4. Prova: ett bo att flyga hem till, så att en flygning kan sluta med vinst.

## Steg 4. Det man ser hela tiden (pågår, flyttat före steg 3)

1. Ljus och dis: klart, finns på test. Hela staden syns, solen ger riktiga skuggor på alla nivåer och trånga gator blir mörkare.
2. Bajset: blöta fläckar och en sammanhängande stråle i stället för pappersstjärnor och benknotor.
3. Duvan: en grå stadsduva med riktiga vingar, svarta band och skimrande hals.
4. Staden: riktiga träd, tak med saker på, lugnare och rikare fasader.
5. Folk och trafik: tydligare figurer, rundare bilar med riktiga rutor.
6. Fart för svaga datorer: rätt nivå från första sekunden. Ställs in efter siffrorna från prestandamätaren.

## Steg 5. Lansering

1. Ny topplista, eftersom poängen inte går att jämföra. Den gamla sparas som "Legender från v1". Skydd mot fusk och fula namn.
2. Versionsnummer på filerna, så att ingen får en blandning av gammalt och nytt.
3. Automatiska tester som körs vid varje ändring.
4. Provspelning på en iPhone och en Chromebook, sedan live.

## Väntar

Ultra-nivå för bra datorer, veckans topplista, dagens uppdrag, stadsdelar.

## Tas bort

Helikoptern, natten och de kameror som inte väljs. Koden finns kvar i git-historiken.

## Behålls

Startplatsen (första träffen efter 2–5 sekunder), siktets ring, dubbelt för lågt och dyk, kombon, WASTED, garderoben,
ljudnivåerna, stilen utan bilder och modeller, och att spelet är vanliga skriptfiler utan byggsteg.

## Mappen `v2/`

`underlag/` innehåller prototyper och testverktyg från granskningen. Sökvägarna i dem är från testmiljön.
Hela mappen tas bort före lanseringen.
