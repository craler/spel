const lessons = {
  tal: {
    intro: 'Mät hoppen mellan talen för att hitta nästa tal.',
    example: '2   4   7   11   16   ?',
    steps: [
      'Från 2 till 4 är hoppet 2. Från 4 till 7 är hoppet 3.',
      'Skriv upp alla hopp så syns ett mönster. De är 2, 3, 4 och 5.',
      'Varje hopp växer med 1. Nästa hopp är 6, så vi får 16 + 6 = 22.'
    ],
    tip: 'Ser hoppen röriga ut? Läs vartannat tal, först från plats 1 och sedan från plats 2. Två talserier kan ha flätats ihop.',
    tryIt: {
      q: 'Vilket tal kommer sedan om hoppen fortsätter växa lika mycket varje gång?',
      clue: '1   3   7   13   21   ?',
      a: ['31', '29', '30', '33'],
      hint: 'Första hoppet är 2. Hur mycket större blir varje nytt hopp?',
      why: 'Hoppen är 2, 4, 6 och 8. De växer med 2 varje gång. Hoppa därför 10 steg från 21 så hamnar du på 31.'
    }
  },
  ord: {
    intro: 'Hitta en mening som passar båda ordparen.',
    example: 'Hund och valp\nHäst och …?',
    steps: [
      'Gör en mening av det första paret. En hunds unge kallas valp.',
      'Byt ut hund mot häst och behåll resten. En hästs unge kallas …',
      'Föl! Båda paren börjar med ett djur och slutar med djurets unge.'
    ],
    tip: 'Håll koll på ordningen. I paret valp och hund går du åt andra hållet, från ungen till det vuxna djuret.',
    tryIt: {
      q: 'Vilket ord ger samma samband i båda paren?',
      clue: 'Bikupa och bi\nMyrstack och …?',
      a: ['Myra', 'Barr', 'Skog', 'Honung'],
      hint: 'Prova att börja meningen med ”I en bikupa bor …”.',
      why: 'I en bikupa bor ett bi. I en myrstack bor en myra. Barr kan vara byggmaterial, men vi letar efter den som bor där.'
    }
  },
  logik: {
    intro: 'Börja med det du vet säkert och stryk omöjliga svar.',
    example: 'Mio, Leo och Ada står i kö. Ada står sist. Mio står inte först. Vem står först?',
    steps: [
      'Rita tre platser. Skriv Ada på den sista platsen.',
      'För Mio finns två platser kvar. Vi vet att han inte står först, så stryk den platsen.',
      'Mio står alltså i mitten. Nu finns bara Leo kvar till första platsen.'
    ],
    tip: 'Pröva att byta plats på två personer. Om alla ledtrådar fortfarande stämmer kan det finnas flera möjliga ordningar.',
    tryIt: {
      q: 'Fyra löpare går i mål en i taget. Rio är tvåa. Kim kommer efter Liv. Nora är sist. Vem vinner?',
      a: ['Liv', 'Rio', 'Kim', 'Nora'],
      hint: 'Sätt ut Rio och Nora först. Vilka två platser finns kvar?',
      why: 'Rio tar plats 2 och Nora plats 4. Liv och Kim får plats 1 och 3. Kim kommer efter Liv, så Liv måste vara etta.'
    }
  },
  luring: {
    intro: 'Läs sista meningen först. Vad ska du egentligen räkna?',
    example: 'Sju robotar har två antenner var. Tre robotar tappar en antenn var. Hur många robotar har båda kvar?',
    steps: [
      'Frågan gäller hur många robotar som har två antenner kvar.',
      'Rita sju robotar. Stryk över de tre som har tappat en antenn.',
      'Då har 7 − 3 = 4 robotar båda antennerna kvar.'
    ],
    tip: 'Läs frågan och svaret högt tillsammans. ”Hur många robotar?” och ”Elva antenner” passar inte ihop. Då vet du att du har räknat fel sak.',
    tryIt: {
      q: 'Åtta par vantar hänger på tork. Vinden tar en vante från vart och ett av tre olika par. Hur många hela par hänger kvar?',
      a: ['5 par', '13 par', '3 par', '8 par'],
      hint: 'Tänk dig att varje par sitter på en egen klädnypa. Hur många nypor har kvar båda vantarna?',
      why: 'Tre par saknar nu varsin vante. Då återstår 8 − 3 = 5 hela par. Det finns 13 enskilda vantar kvar, men frågan gällde par.'
    }
  },
  monster: {
    intro: 'Leta efter en regel i raderna och testa den lodrätt.',
    example: '▲ ■ ●\n■ ● ▲\n● ▲ ?',
    steps: [
      'Läs de två första raderna. Varje rad har en triangel, en kvadrat och en cirkel.',
      'På sista raden finns redan en cirkel och en triangel. Kvadraten saknas.',
      'Kolla också uppifrån och ner. Sista kolumnen saknar också ■. Det stämmer!'
    ],
    tip: 'Om figurerna har olika färger och storlekar, följ en sak i taget. Formen kan följa en regel och färgen en annan.',
    tryIt: {
      q: 'Vilken av de tre figurerna saknas om varje rad och kolumn ska innehålla en av varje?',
      clue: '■ ● ▲\n▲ ■ ●\n● ? ■',
      a: ['▲', '■', '●', '◆'],
      hint: 'Jämför nedersta raden med den översta. Kontrollera sedan mittenkolumnen.',
      why: 'Nedersta raden har en cirkel och en kvadrat. Det har mittenkolumnen också. En triangel fyller luckan åt båda hållen.'
    }
  },
  rum: {
    intro: 'Följ en spets och räkna hur långt figuren vrids.',
    example: '▲   ▶   ▼   ?',
    steps: [
      'Peka uppåt med fingret som den första spetsen. Vrid sedan åt höger.',
      'Nästa gång pekar spetsen neråt. Den vrids ett kvarts varv medurs varje gång.',
      'Vrid ett kvarts varv till, som visaren på en klocka. Nu pekar spetsen åt vänster ◀.'
    ],
    tip: 'Föreställ dig en klocka. Tre kvarts varv medurs ger samma slutläge som ett kvarts varv moturs. Ta den kortaste vägen i huvudet.',
    tryIt: {
      q: 'Spetsen vrids lika långt åt samma håll varje gång. Vart pekar den sedan?',
      clue: '▶   ▲   ◀   ?',
      a: ['▼', '▲', '▶', '◀'],
      hint: 'Följ spetsen från höger till upp. Går den med eller mot klockan?',
      why: 'Spetsen vrids ett kvarts varv moturs. Från höger går den upp, sedan åt vänster och till sist ner.'
    }
  }
};

const advanced={
  monster:{
    name:'Överlagring',intro:'Lägg bilderna ovanpå varandra. Vilka prickar blir kvar?',
    board:'m17 m13 m37 m59 m79 m57 m46 m16 ?',
    steps:[
      'Börja på översta raden. De två första rutorna har en gemensam prick uppe till vänster.',
      'Just den pricken är borta i den tredje rutan. Prickarna som bara fanns en gång är kvar. Kolla att regeln stämmer även på mittenraden.',
      'På sista raden försvinner pricken mitt på högerkanten. Kvar blir de två översta prickarna längs vänsterkanten.'
    ],
    reveal:'m14',tip:'Rita ut prickarna i ett tomt rutnät. Sätt ett streck för varje träff, stryk alla dubbla streck. Den här regeln kallas exklusivt eller, XOR.',
    tryIt:{
      q:'Prickar som hamnar på varandra försvinner. Vilken ruta saknas?',
      diagram:'m159 m135 m39 m28 m26 m68 m179 m139 ?',visual:true,
      a:['m37','m19','m1379','m79'],
      hint:'Jämför de fyra hörnen i sista raden. Två av dem får en prick från båda bilderna.',
      why:'Övre vänster och nedre höger förekommer två gånger. Ta bort dem. Kvar är övre höger och nedre vänster.'
    }
  },
  tal:{
    name:'Hopflätade serier',intro:'Dela en rörig talserie i två lugnare rader.',
    example:'2   30   4   27   8   24   ?',
    steps:[
      'Talen går upp, ner, upp, ner. Prova att täcka över vartannat tal.',
      'På plats 1, 3 och 5 ser du 2, 4 och 8. De fördubblas. På plats 2, 4 och 6 ser du 30, 27 och 24. De minskar med tre.',
      'Luckan är på plats 7. Det är alltså den första seriens tur. Dubbla 8 så får du 16.'
    ],
    tip:'Kontrollera din hypotes genom att förutsäga två tal. Här borde det stå 16 och sedan 21.',
    tryIt:{
      q:'Två serier turas om. Vilket tal står på plats åtta?',
      clue:'70   3   60   9   50   27   40   ?',
      a:['81','30','54','36'],
      hint:'Stryk över alla jämna tiotal. Vilken regel har talen du har kvar?',
      why:'70, 60, 50, 40 minskar med tio. I den andra serien blir varje tal tre gånger så stort. Efter 3, 9 och 27 kommer 81.'
    }
  },
  ord:{
    name:'Bokstavsmönster',intro:'Se förbi ordens betydelse. Ge varje ny bokstav ett nummer.',
    example:'RADAR   och   KAJAK',
    steps:[
      'I RADAR är R första nya bokstaven, A andra och D tredje. Skriv 1, 2, 3.',
      'Sedan kommer A och R igen. Återanvänd deras siffror. Hela ordet blir 1 2 3 2 1.',
      'Gör samma sak med KAJAK. K är 1, A är 2 och J är 3. Mönstret 1 2 3 2 1 är exakt detsamma!'
    ],
    tip:'Kolla även att två olika siffror aldrig betyder samma bokstav. Ett ord kan annars se rätt ut men ha en extra upprepning.',
    tryIt:{
      q:'Vilket ord har samma bokstavsmönster som KARTA?',
      a:['LAMPA','KATTA','MALEN','KAFFE'],
      hint:'Var sitter båda A i KARTA? Finns det fler upprepningar?',
      why:'KARTA blir 1 2 3 4 2. LAMPA har samma mönster. KATTA har också A på plats två och fem men dessutom dubbla T.'
    }
  },
  logik:{
    name:'Motexempel',intro:'Testa en regel genom att försöka hitta ett enda undantag.',
    example:'”Alla gröna robotar kan flyga.”',
    steps:[
      'Det finns två krav på ett motexempel. Roboten måste vara grön och den måste sakna förmågan att flyga.',
      'En blå robot säger inget om gröna robotar. En flygande robot kan ha vilken färg som helst.',
      'Hittar du en enda grön robot som inte kan flyga har du visat att regeln är falsk.'
    ],
    tip:'Om A alltid leder till B kan du dra slutsatsen att den som saknar B också saknar A. Du kan däremot inte veta att alla med B har A.',
    tryIt:{
      q:'I klubben gäller regeln ”Alla som har koden har träffat Ada”. Vilket fynd skulle motbevisa den?',
      a:['Kim har koden men har aldrig träffat Ada','Kim saknar koden och har träffat Ada','Kim har koden och har träffat Ada','Kim saknar koden och har aldrig träffat Ada'],
      hint:'Börja med att hitta de alternativ där Kim har koden.',
      why:'Bara den som har koden omfattas av kravet. Om Kim har fått koden utan att någonsin ha träffat Ada räcker Kim ensam för att motbevisa regeln.'
    }
  },
  rum:{
    name:'Spegling eller vridning?',intro:'Följ ett föremål med två olika sidor när det vrids.',
    board:'f0 f2 ?',
    steps:[
      'Föreställ dig en liten myra som går från stångens fot mot dess topp. På första flaggan har den tyget till höger.',
      'Vrid bilden ett kvarts varv medurs. Myran går nu åt höger på skärmen. Tyget hänger neråt, fortfarande till höger om myran.',
      'Vrid ett kvarts varv till. Myran går nedåt och tyget pekar nu åt vänster på skärmen. På en spegelbild hade det hamnat på fel sida om myran.'
    ],
    reveal:'f4',tip:'Vid varje spegling byts myrans höger och vänster. Två speglingar byter tillbaka. Håll isär åt vilket håll stången pekar och vilken sida tyget sitter på.',
    tryIt:{
      q:'Vilken flagga kan du få genom att bara vrida bilden? Ingen spegel är tillåten.',
      diagram:'g2',visual:true,a:['g6','f0','f6','f4'],
      hint:'Gå från stångens fot mot toppen. På vilken sida har du tyget? Behåll det på den sidan.',
      why:'Från foten mot toppen sitter tyget på din vänstra sida. Det är bara flaggan med stångens topp åt vänster och tyget nedåt som behåller den egenskapen.'
    }
  },
  luring:{
    name:'Räkna mellanrummen',intro:'Räknar du stolpar eller luckorna mellan stolparna?',
    example:'Fem stolpar i rad med två meter mellan grannarna. Hur långt är det från den första till den sista?',
    steps:[
      'Börja med två stolpar. Mellan dem finns bara ett mellanrum.',
      'Varje ny stolpe ger ett nytt mellanrum. Fem stolpar ger alltså fyra mellanrum.',
      'Fyra mellanrum på två meter blir åtta meter. Prova att skriva avstånden vid varje stolpe som 0, 2, 4, 6, 8.'
    ],
    tip:'Sluter du raden till en ring tillkommer ett mellanrum från den sista stolpen tillbaka till den första. Då blir det lika många luckor som stolpar.',
    tryIt:{
      q:'En klocka slår fyra slag på sex sekunder, från första till sista slaget. Hur lång tid tar sju slag i samma takt?',
      a:['12 sekunder','14 sekunder','10,5 sekunder','8 sekunder'],
      hint:'Hur många pauser finns det mellan fyra slag?',
      why:'De tre pauserna mellan fyra slag tar sex sekunder. Det blir två sekunder per paus. Sju slag har sex pauser, så tiden blir tolv sekunder.'
    }
  }
};

// De nya ämnena tränar på att läsa mellan raderna och pröva en möjlig förklaring.
Object.assign(lessons,{
 gata:{
  intro:'Gissa på en ledtråd. Testa sedan gissningen mot alla de andra.',
  example:'Jag har en hals men inget huvud. Skruva av min kork så kan du hälla upp saft. Vad är jag?',
  steps:[
    'Ordet ”hals” får dig kanske att tänka på en person eller en giraff. Men ingen av dem har en kork.',
    'Vad finns det för saker med kork i köket? Tänk på en burk, en flaska och en mjölkkartong.',
    'Den smala delen upptill på en flaska heter flaskhals. En flaska passar in på alla ledtrådar.'
  ],
  tip:'Börja med den mest ovanliga detaljen. Det finns många saker som har en hals men färre som har både en hals och en kork.',
  tryIt:{q:'Jag har ett öga som aldrig blinkar. Trä en tråd igenom det så kan vi laga en trasig strumpa. Vad är jag?',a:['En synål','En knapp','En kamera','En sax'],hint:'Vilket litet verktyg sticker du genom tyget?',why:'Hålet i en synål kallas nålsöga. Det går att trä en tråd genom en knapp också, men knappen kan inte sy ihop ett hål.'}
 },
 deckare:{
  intro:'Stryk en misstänkt i taget med hjälp av säkra spår.',
  example:'En robot med hjul och mössa åt upp kakan. Pim har ben och mössa. Pam har hjul och hatt. Pum har hjul och mössa. Vem åt kakan?',
  steps:[
    'Skriv upp de två kännetecknen. Vi letar efter både hjul och mössa.',
    'Pim har ben, så Pim går bort. Pam har rätt sorts hjul men en hatt på huvudet.',
    'Pum är den enda som har båda sakerna. Där har vi vår kaktjuv!'
  ],
  tip:'Skilj på vad någon såg och vad du själv antar. En röd vante är ett spår. Att den måste ha suttit på sin ägare är en gissning.',
  tryIt:{q:'Vilken drake lämnade spåret? Den hade två horn och inga vingar. Sol har tre horn, Vim har vingar, Pip har ett horn och Tuss har två horn utan vingar.',a:['Tuss','Sol','Pip','Vim'],hint:'Stryk först dem med fel antal horn. Se sedan vem som har vingar.',why:'Sol och Pip har fel antal horn. Vim har vingar och kan strykas. Bara Tuss stämmer med båda spåren.'}
 },
 vardag:{
  intro:'Ta reda på vad som händer samtidigt och vad som händer i tur och ordning.',
  example:'En maskin slår in ett paket på två minuter. Tre likadana maskiner börjar samtidigt med varsitt paket. När är alla tre klara?',
  steps:[
    'Tänk dig tre maskiner som står bredvid varandra. Alla börjar när klockan är tolv.',
    'Klockan två minuter över tolv är den första maskinen klar. Vad har de andra gjort under tiden?',
    'De är också klara! Alla tre paketen tog två minuter tillsammans.'
  ],
  tip:'Rita en rad per maskin. När du har fler paket än maskiner kan du räkna hur många omgångar som behövs.',
  tryIt:{q:'Ett par blöta vantar torkar på en timme. Fyra par hängs upp samtidigt med gott om plats och torkar lika fort. När är alla torra?',a:['Efter en timme','Efter två timmar','Efter fyra timmar','Efter åtta timmar'],hint:'Behöver det andra paret vänta på att det första ska bli klart?',why:'Alla fyra paren börjar torka samtidigt och varje par tar en timme. Tiden för det sista paret är samma som för det första.'}
 },
 ordlek:{
  intro:'Prova att flytta ett mellanrum eller att ta bort det helt.',
  example:'På julbordet ligger en skum tomte. Vad händer med den mystiska lilla figuren om du tar bort mellanrummet mellan skum och tomte?',
  steps:[
    'En skum tomte är en tomte som verkar lite mystisk. Skum beskriver hur tomten är.',
    'Ta nu bort mellanrummet. Det nya ordet blir skumtomte.',
    'Vips blev det godis! Nu säger skum vad tomten är gjord av. Ett litet mellanrum kan ändra hela betydelsen.'
  ],
  tip:'Läs högt och lyssna på betoningen. En kort lek tar slut fort. En kortlek kan räcka till en hel kväll.',
  tryIt:{q:'Elsa har skrivit ”Här säljer vi kassa apparater”. Vilket ord får vi om vi tar bort det sista mellanrummet?',a:['Kassaapparater','Kassakvitton','Kassapparater','Kassaautomater'],hint:'Skriv först KASSA och sedan APPARATER. Titta extra noga där de två orden möts.',why:'KASSA slutar på A och APPARATER börjar på A. Båda ska vara kvar. Nu säljer Elsa apparater till butiker i stället för dåliga prylar.'}
 }
});
Object.assign(advanced,{
 gata:{
  name:'Dubbla betydelser',intro:'Leta efter samma ord i helt olika situationer.',
  example:'Jag kan snurra och spela musik. Jag är den platta delen av ett bord. Till frukost kan du lägga ost på mig. Vilket ord passar överallt?',
  steps:[
   'På ett bord kan det stå en skivspelare. Men vad är det som snurrar på den? En vinylskiva.',
   'Testa den sista delen av ordet när du tänker på bordet. Datorn kan vila på en bordsskiva.',
   'Osten kan ligga på en brödskiva. Skiva är den gemensamma nämnaren i alla tre orden.'
  ],
  tip:'Prova om ordet du söker går att kombinera med de olika ledtrådarna. Ibland passar det först i ett ord och sist i ett annat.',
  tryIt:{q:'En kund kan få mig vid kassan. En trädgårdsmästare kan rensa mig utanför butiken. Vilket ord är jag?',a:['Rabatt','Växel','Kvitto','Blomma'],hint:'Vad kallas det när du får betala mindre än det vanliga priset?',why:'En rabatt sänker priset i butiken. I en blomsterrabatt kan trädgårdsmästaren rensa ogräs. De två betydelserna är helt olika.'}
 },
 deckare:{
  name:'Sant eller falskt?',intro:'Testa varje möjlig lösning som om den redan vore sann.',
  example:'Bollen är i låda A, B eller C. En skylt säger ”I A”. En annan säger ”Inte i B”. Bara en skylt stämmer. Var är bollen?',
  steps:[
   'Testa låda A. Då är bollen både i A och utanför B. Två skyltar stämmer. Stryk A.',
   'Testa B. Då är ”I A” falskt, och ”Inte i B” är också falskt. Stryk B.',
   'Testa C. Första skylten har fel och den andra har rätt. Precis en skylt stämmer, så bollen är i C.'
  ],
  tip:'Två påståenden som säger exakt tvärtom kan aldrig vara sanna samtidigt. Precis ett av dem måste stämma, oavsett vad svaret är.',
  tryIt:{q:'Glassen finns i frys 1, 2 eller 3. Skyltarna säger ”Inte i 1”, ”I 1 eller 2” och ”Inte i 3”. Exakt en skylt talar sanning. Var är glassen?',a:['Frys 3','Frys 1','Frys 2','Det går inte att avgöra'],hint:'Om glassen är i frys 1 stämmer två av skyltarna. Hur många stämmer för de andra frysarna?',why:'För frys 1 stämmer de två sista skyltarna. För frys 2 stämmer alla tre. Bara frys 3 gör att exakt en skylt talar sanning, nämligen den första.'}
 },
 vardag:{
  name:'Räkna baklänges',intro:'Börja vid resultatet och ångra en sak i taget.',
  example:'En trollkarl fördubblar antalet mynt i din hatt och tar sedan fem i betalning. Du har nio kvar. Hur många låg i hatten från början?',
  steps:[
   'Tänk dig ett filmklipp som spelas baklänges. Vad gjorde trollkarlen allra sist?',
   'Ge tillbaka de fem mynten till hatten. Nu ligger det 9 + 5 = 14 mynt där.',
   'Gör fördubblingen ogjord. Hälften av 14 är 7. Kontrollera framåt med 7 × 2 − 5 = 9.'
  ],
  tip:'Om du ska ta bort hälften och sedan tre till måste du lägga tillbaka tre innan du dubblar. Ordningen spelar roll.',
  tryIt:{q:'Ett troll äter en tredjedel av dina karameller. Sedan äter du två och har åtta kvar. Hur många fanns från början?',a:['15','12','18','30'],hint:'Lägg tillbaka dina två först. Hur många tredjedelar utgör det som låg kvar efter trollets besök?',why:'Efter trollets besök fanns tio kvar. Det är två tredjedelar. En tredjedel är då fem och tre tredjedelar är femton.'}
 },
 ordlek:{
  name:'Överlappande ord',intro:'Sök från varje möjlig startbokstav, även inuti ett ord du redan hittat.',
  example:'Hur många gånger finns ordet APA i APAPAPA om samma A får användas igen?',
  steps:[
   'Numrera platserna från 1 till 7. Ett APA börjar på första platsen och slutar på den tredje.',
   'Pröva även plats 3 som start. Där får du ett nytt APA som slutar på plats 5.',
   'Sista möjliga starten är plats 5. Alltså hittar du tre APA, trots att tre separata APA hade krävt nio bokstäver.'
  ],
  tip:'Om en början på ordet också är ett slut kan två träffar dela bokstäver. Testa längre överlappningar än en enda bokstav.',
  tryIt:{q:'Hur många gånger kan du läsa RARA i RARARARARA, från vänster till höger? Träffarna får överlappa.',a:['4','2','3','5'],hint:'Testa varje R som start men se upp så att fyra bokstäver ryms.',why:'På plats 1, 3, 5 och 7 börjar RARA. Sista R står på plats 9. Därifrån finns det bara två bokstäver kvar.'}
 }
});
