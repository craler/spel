const questions = [];
function addQuestions(list){
  for(const q of list){
    if(q.stage==null){const i=Number(q.id.split('-').pop());q.stage=i<=3?0:i<=5?1:2}
    questions.push(q)
  }
}
addQuestions([
  {
    id:'ord-1-01',cat:'ord',level:1,
    q:'Vilket ord saknas i det andra motsatsparet?',clue:'Tung – lätt    Hög – ?',
    a:['Låg','Kort','Stor','Lång'],
    hint:'Tänk på två torn. Ett når ända upp till molnen. Det andra når bara upp till ditt knä.',
    why:'Lätt är motsatsen till tung. Gör likadant med hög. Ett torn som knappt når till knät är lågt.'
  },
  {
    id:'ord-1-02',cat:'ord',level:1,
    q:'Samma bokstav har rymt från tre djur. Vilken?',clue:'_ATT   _O   _ANIN',
    a:['K','R','H','M'],
    hint:'Fyll först i bokstaven i det längsta djurnamnet. Fungerar den även i de andra två?',
    why:'Med K får du KATT, KO och KANIN. H ger också ett riktigt ord i början, HATT, men en hatt är inget djur.'
  },
  {
    id:'ord-1-03',cat:'ord',level:1,
    q:'Vilket ord ser likadant ut om du läser bokstäverna bakifrån?',
    a:['APA','EKA','ORM','LÖK'],
    hint:'Bokstaven i mitten stannar kvar. Vilka två bokstäver byter plats?',
    why:'I APA är både första och sista bokstaven A. Byter de plats blir det ändå APA. Sådana ord kallas palindrom.'
  },
  {
    id:'ord-1-04',cat:'ord',level:1,
    q:'Vilket ord passar i båda luckorna?',clue:'SNÖ___    FOT___',
    a:['BOLL','FLINGA','SULA','GUBBE'],
    hint:'Du kan kasta den ena på vintern och sparka den andra på sommaren.',
    why:'SNÖBOLL och FOTBOLL slutar båda på BOLL. Kontrollera alltid båda orden. FLINGA passar till exempel bara efter SNÖ.'
  },
  {
    id:'ord-1-05',cat:'ord',level:1,
    q:'Häxan har skakat om bokstäverna. Vad kan du skriva om du använder alla en gång var?',clue:'S L A S G',
    a:['GLASS','LASSO','KLASS','SALSA'],
    hint:'Vilka ord har ett G? Räkna sedan hur många S du har.',
    why:'Plocka G, L och A. Då har du två S kvar. GLASS använder precis alla bokstäverna. SALSA hade krävt ett A till.'
  },
  {
    id:'ord-1-06',cat:'ord',level:1,
    q:'Bokstavståget stannar vid varannan bokstav. Vilken hållplats kommer nu?',clue:'A   C   E   G   ?',
    a:['I','H','J','K'],
    hint:'Läs alfabetet högt och klappa på A, C, E och G. Fortsätt i samma takt.',
    why:'Mellan A och C hoppar tåget över B. Mellan C och E hoppar det över D. Efter G hoppar det över H och stannar vid I.'
  },
  {
    id:'ord-1-07',cat:'ord',level:1,
    q:'Två bokstäver byter plats i klubbens kod. Vad blir BUS med samma byte?',clue:'SOL blir LOS',
    a:['SUB','UBS','BSU','SBU'],
    hint:'Vilken bokstav står kvar på samma plats i SOL och LOS?',
    why:'O står kvar i mitten. Första och sista bokstaven byter plats. I BUS byter alltså B och S plats runt U. Det blir SUB.'
  },
  {
    id:'ord-1-08',cat:'ord',level:1,
    q:'Roboten skriver en siffra för varje bokstav. Vilken kod får SAL?',clue:'SOL = 251    AL = 41',
    a:['241','251','421','214'],
    hint:'Leta upp S i det första ordet. Du kan låna hela slutet AL från det andra.',
    why:'S står först i SOL, så S är 2. AL är redan översatt till 41. Sätt 2 framför 41 så får du 241.'
  },
  {
    id:'ord-2-01',cat:'ord',level:2,
    q:'Vilket ord gör att paren hänger ihop på samma sätt?',clue:'Klocka – tid    Våg – ?',
    a:['Vikt','Hav','Meter','Siffra'],
    hint:'Tänk på en våg i ett kök. Vad får du reda på när du lägger ett äpple på den?',
    why:'En klocka visar tid. En köksvåg visar vikt. När du har hittat ett verb som binder ihop första paret kan du testa samma verb i nästa.'
  },
  {
    id:'ord-2-02',cat:'ord',level:2,
    q:'En hemlig hälsning gömmer ett djur. Vilket?',clue:'Var alltid redo, Greta!',
    a:['Varg','Hare','Get','Räv'],
    hint:'Du behöver bara första bokstaven i varje ord.',
    why:'Var, alltid, redo och Greta börjar på V, A, R och G. Tillsammans bildar de VARG. Testa att läsa ordens första bokstäver när en mening verkar gömma ett budskap.'
  },
  {
    id:'ord-2-03',cat:'ord',level:2,
    q:'Vilket ord kan stå både sist i första ordet och först i det andra?',clue:'BRAND___    ___DÖRR',
    a:['BIL','KÅR','LÅS','HANDTAG'],
    hint:'Vilka förslag fungerar efter BRAND? Sätt sedan bara de förslagen framför DÖRR.',
    why:'BRANDBIL och BILDÖRR har BIL gemensamt. BRANDKÅR fungerar också på vänster sida, men pröva att säga KÅRDÖRR!'
  },
  {
    id:'ord-2-04',cat:'ord',level:2,
    q:'Vilken bokstav kommer härnäst i de två hopflätade raderna?',clue:'A   K   B   L   C   M   D   ?',
    a:['N','E','O','L'],
    hint:'Läs först varannan bokstav från A. Börja sedan om från K.',
    why:'På varannan plats står A, B, C, D. Mellan dem går en egen rad med K, L, M. Nu är det den radens tur, så N kommer härnäst.'
  },
  {
    id:'ord-2-05',cat:'ord',level:2,
    q:'Piraten flyttar en enda bokstav på samma sätt i varje ord. Hur skriver hon FLUGA?',clue:'STORM blir MSTOR',
    a:['AFLUG','LUGAF','AGULF','FALUG'],
    hint:'Leta efter en lång bit av ordet som fortfarande står i samma ordning.',
    why:'STOR sitter ihop i båda orden. Bara sista bokstaven M har flyttat längst fram. Flytta A i FLUGA på samma sätt så får du AFLUG.'
  },
  {
    id:'ord-2-06',cat:'ord',level:2,
    q:'Vilket djur gömmer sig i koden? Varje bokstav har flyttats ett steg framåt i det svenska alfabetet.',clue:'S Ö W',
    a:['Räv','Säl','Orm','Ulv'],
    hint:'Gå baklänges för att lösa koden. Kom ihåg att alfabetet slutar med Z, Å, Ä, Ö.',
    why:'Backa ett steg från varje bokstav. Före S kommer R, före Ö kommer Ä och före W kommer V. Djuret är en RÄV.'
  },
  {
    id:'ord-2-07',cat:'ord',level:2,
    q:'I vilket ord upprepas bokstäver på exakt samma platser som i KANAL?',
    a:['ROBOT','BANAN','KANEL','KAKAO'],
    hint:'Skriv siffror under KANAL. Ge nya bokstäver nya siffror och låt samma bokstav behålla sitt nummer.',
    why:'KANAL får mönstret 1 2 3 2 4. Bara plats två och fyra är lika. ROBOT har O på just de platserna. I BANAN upprepas dessutom N.'
  },
  {
    id:'ord-2-08',cat:'ord',level:2,
    q:'På Mars betyder ”mi lo” röd boll, ”ka lo” blå boll och ”mi tu” röd fisk. Hur säger du blå fisk med samma ordföljd?',
    a:['ka tu','mi ka','tu lo','ka lo'],
    hint:'Jämför de två bollarna för att hitta färgen. Jämför sedan de två röda sakerna för att hitta fisken.',
    why:'När bollen blir blå byts mi mot ka. När den röda bollen blir en fisk byts lo mot tu. Kombinera de två bytena så får du ka tu.'
  },
  {
    id:'ord-3-01',cat:'ord',level:3,
    q:'Varje bokstav i PAPPER får en kodbokstav. Lika bokstäver får samma ersättare, olika får olika. Vilket ord kan bildas?',
    a:['TITTAR','PAPPAN','KIKARE','MATTAN'],
    hint:'Jämför först alla platser där P förekommer. Kontrollera sedan att de tre andra bokstäverna är olika.',
    why:'P står på plats 1, 3 och 4. Där har TITTAR tre T. Resten är I, A och R, alla olika. PAPPAN upprepar också A och bryter därför mönstret.'
  },
  {
    id:'ord-3-02',cat:'ord',level:3,
    q:'Ett lösenord har exakt två bokstäver på rätt plats jämfört med SAND och exakt en jämfört med STEN. Vilket är det?',
    a:['SAGA','STAD','SVAL','BAND'],
    hint:'Räkna bara bokstäver i samma kolumn. Skriv först ned de förslag som klarar kravet för SAND.',
    why:'SAGA och STAD träffar två platser i SAND. Jämför med STEN. SAGA träffar bara S, medan STAD träffar både S och T. Alltså återstår SAGA.'
  },
  {
    id:'ord-3-03',cat:'ord',level:3,
    q:'Vilket ord delar exakt två bokstäver med STORM och exakt tre med KANEL? Ordningen spelar ingen roll.',
    a:['SKOLA','MORAL','STARK','LÅSER'],
    hint:'Grupperna STORM och KANEL har inga gemensamma bokstäver. Stryk först förslag som har en bokstav utanför båda grupperna.',
    why:'Å i LÅSER finns ingenstans. MORAL och STARK har tre bokstäver från STORM. I SKOLA hör S och O till STORM, medan K, L och A hör till KANEL.'
  },
  {
    id:'ord-3-04',cat:'ord',level:3,
    q:'Maskinen sorterar alltid om sex bokstäver på samma sätt. Vad kommer ut om du matar in VINTER?',clue:'RACKET → RCEAKT',
    a:['VNEITR','ITRVNE','VNIETR','VNETIR'],
    hint:'Numrera platserna i RACKET från 1 till 6. Från vilka tre platser kommer R, C och E?',
    why:'Först kommer plats 1, 3 och 5, sedan plats 2, 4 och 6. I VINTER blir de udda platserna VNE och de jämna ITR. Sätt ihop dem till VNEITR.'
  },
  {
    id:'ord-3-05',cat:'ord',level:3,
    q:'På en planet kan orden byta plats fritt. ”Li ko su” betyder tre blå lådor. ”Ta ko na” betyder fyra blå stolar. ”Li na vi” betyder tre röda stolar. Vilket ord betyder lådor?',
    a:['su','li','ko','na'],
    hint:'Jämför första frasen med var och en av de andra. Vilket ord i första frasen finns bara där?',
    why:'De två första fraserna delar ko och blå. Första och sista delar li och tre. Stryk ko och li ur första frasen. Kvar står su för lådor.'
  },
  {
    id:'ord-3-06',cat:'ord',level:3,
    q:'I en kod turas två fasta hopp i alfabetet om. Inga bokstäver byter plats. Vad blir SKRUV?',clue:'BORD → DNTC',
    a:['UJTTX','UMTWX','UITTX','RMQWU'],
    hint:'Skriv DNTC under BORD. Räkna hur många steg du behöver gå i alfabetet för varje bokstavspar.',
    why:'B blir D och R blir T, två steg framåt. O blir N och D blir C, ett steg bakåt. Med samma växling blir S, K, R, U, V i tur och ordning U, J, T, T, X.'
  },
  {
    id:'ord-3-07',cat:'ord',level:3,
    q:'Hoppen blir ett steg längre varje gång. Efter Ö börjar det svenska alfabetet om på A. Vilken bokstav saknas?',clue:'S   U   X   Ä   D   ?',
    a:['J','I','K','H'],
    hint:'Räkna även Å, Ä och Ö. Från X går du via Y, Z och Å för att landa på Ä.',
    why:'Hoppen är 2, 3, 4 och 5 steg. Från Ä går det via Ö, A, B och C till D. Nästa hopp är sex steg från D. Räkna E, F, G, H, I, J.'
  },
  {
    id:'ord-3-08',cat:'ord',level:3,
    q:'I en kod är A = 1, B = 2 och så vidare till Ö = 29. Mellanrummen har försvunnit. Hur många olika bokstavsföljder kan koden stå för? Även nonsens räknas.',clue:'28123',
    a:['6','8','4','5'],
    hint:'81 är för stort för att vara en bokstav. Var måste du alltså dela koden? Räkna sedan möjligheterna på varje sida.',
    why:'Dela mellan 8 och 1. Vänster sida kan vara 28 eller 2 8. Höger sida kan vara 1 2 3, 12 3 eller 1 23. Varje start passar med varje slut. Det ger 2 × 3 = 6 sätt.'
  },
  {
    id:'luring-1-01',cat:'luring',level:1,
    q:'Robin har sju kanelbullar. Han bjuder bort alla utom två. Hur många har han kvar?',
    a:['2','5','7','0'],
    hint:'Lägg undan de bullar som Robin inte bjuder bort.',
    why:'”Alla utom två” betyder att två blir kvar hos Robin. De andra fem får kompisarna.'
  },
  {
    id:'luring-1-02',cat:'luring',level:1,
    q:'En rymdpirat vill ha en guldstjärna på varje sko. Hon har tre par skor. Hur många stjärnor behöver hon?',
    a:['6','3','5','9'],
    hint:'Ställ skorna i par. Hur många skor står bredvid varandra i ett par?',
    why:'Varje par består av två skor. Tre par blir 2 + 2 + 2 = 6 skor. Det behövs en stjärna på varje sko.'
  },
  {
    id:'luring-1-03',cat:'luring',level:1,
    q:'Fem glas med saft står på bordet. Kim dricker ur tre och ställer tillbaka dem. Hur många glas står på bordet nu?',
    a:['5','2','3','8'],
    hint:'Titta på sista meningen. Vad ska du räkna?',
    why:'Tre glas är tomma och två har saft kvar. Alla fem står på bordet. Även tomma glas räknas!'
  },
  {
    id:'luring-1-04',cat:'luring',level:1,
    q:'Rymdhamstern Rut har fyra syskon. Rut och alla hennes syskon tar en selfie. Hur många hamstrar är med om inga andra syns?',
    a:['5','4','3','8'],
    hint:'Börja med Rut på bilden. Lägg sedan till syskonen ett i taget.',
    why:'Rut räknas inte som sitt eget syskon. Rut plus hennes fyra syskon blir fem hamstrar på bilden.'
  },
  {
    id:'luring-1-05',cat:'luring',level:1,
    q:'En loppa står på trappsteg 1. Den hoppar upp ett steg i taget till trappsteg 4. Hur många hopp gör den?',
    a:['3','4','5','2'],
    hint:'Loppan står redan på steg 1. På vilket steg landar det första hoppet?',
    why:'Loppan landar på steg 2, 3 och 4. Det blir tre hopp. Räkna landningarna så slipper du räkna startplatsen också.'
  },
  {
    id:'luring-1-06',cat:'luring',level:1,
    q:'Om det är lördag i morgon, vilken dag var det då i går?',
    a:['Torsdag','Fredag','Söndag','Onsdag'],
    hint:'Ta reda på vilken dag det är i dag innan du letar efter gårdagen.',
    why:'Dagen före lördag är fredag. Då är det fredag i dag. Backa en dag till så hamnar du på torsdag.'
  },
  {
    id:'luring-1-07',cat:'luring',level:1,
    q:'En discolampa är släckt. Varje tryck på knappen tänder eller släcker den. Du trycker fem gånger. Hur många gånger tänds lampan?',
    a:['3','5','2','1'],
    hint:'Låtsas att din hand är lampan. Öppna den vid första trycket, stäng vid nästa och fortsätt.',
    why:'Tryck 1, 3 och 5 tänder lampan. Tryck 2 och 4 släcker den. Lampan tänds alltså tre gånger.'
  },
  {
    id:'luring-1-08',cat:'luring',level:1,
    q:'I en påse ligger fyra röda och fyra blå kulor. Hur många måste du minst ta utan att titta för att säkert få två i samma färg?',
    a:['3','2','4','5'],
    hint:'Tänk dig att du har otur. De två första kulorna har olika färg. Vad kan nästa kula ha för färg?',
    why:'De två första kan vara en röd och en blå. Den tredje måste då ha samma färg som någon av dem. Tre räcker alltid.'
  },
  {
    id:'luring-2-01',cat:'luring',level:2,
    q:'På rymdcaféet kostar en bulle 7 kr. Ett paket med tre likadana bullar kostar 24 kr. Vad kostar tre bullar som billigast?',
    a:['21 kr','24 kr','17 kr','28 kr'],
    hint:'Vad får du betala om du köper tre lösa bullar?',
    why:'Tre lösa bullar kostar 7 + 7 + 7 = 21 kr. Paketet kostar tre kronor mer. Jämför alltid priset för samma antal.'
  },
  {
    id:'luring-2-02',cat:'luring',level:2,
    q:'Ett rött och ett blått paket är lika stora. Tillsammans väger de 6 kg. Hur mycket väger det röda paketet?',
    a:['Det går inte att veta','3 kg','2 kg','4 kg'],
    hint:'Tänk dig två likadana kartonger. En kan innehålla kuddar och den andra böcker.',
    why:'Lika stora paket kan väga olika mycket. Både 2 + 4 och 3 + 3 ger 6 kg. Två möjliga svar räcker för att visa att vikten är okänd.'
  },
  {
    id:'luring-2-03',cat:'luring',level:2,
    q:'Längs ett tolv meter långt rep sitter en flagga i varje ände och en varannan meter däremellan. Hur många flaggor sitter på repet?',
    a:['7','6','5','8'],
    hint:'Sätt första flaggan vid 0 meter. Fortsätt sedan att räkna två meter i taget.',
    why:'Flaggorna sitter vid 0, 2, 4, 6, 8, 10 och 12 meter. Det finns sex mellanrum. Med en flagga i varje ände blir det sju flaggor.'
  },
  {
    id:'luring-2-04',cat:'luring',level:2,
    q:'Elva lag spelar innebandycup. I varje match åker förloraren ut. Cupen slutar när bara ett lag är kvar. Hur många matcher blir det?',
    a:['10','11','5','22'],
    hint:'Strunta i vilka som möter varandra. Hur många lag måste åka ut innan cupen är klar?',
    why:'Tio av elva lag måste åka ut. Varje match tar bort precis ett lag. Därför behövs tio matcher, oavsett spelschema.'
  },
  {
    id:'luring-2-05',cat:'luring',level:2,
    q:'Du klappar på vart tredje trumslag och din kompis på vart fjärde. Ni klappar båda på slag 1. På vilket slag klappar ni ihop nästa gång?',
    a:['13','12','7','8'],
    hint:'Skriv två rader. Börja båda på 1. Lägg till 3 i din rad och 4 i kompisens.',
    why:'Du klappar på 1, 4, 7, 10 och 13. Kompisen klappar på 1, 5, 9 och 13. Ni väntar tolv slag från start, så ni möts på slag 13.'
  },
  {
    id:'luring-2-06',cat:'luring',level:2,
    q:'Mira numrerar sidorna i sin serietidning från 1 till 25. Hur många gånger skriver hon siffran 2?',
    a:['9','8','7','6'],
    hint:'Räkna först alla tvåor längst till höger. Räkna sedan tvåorna på tiotalsplatsen. Titta extra noga på 22.',
    why:'2, 12 och 22 slutar på 2. Dessutom börjar alla sex tal från 20 till 25 med 2. Det blir 3 + 6 = 9 tvåor. Sidan 22 ger två stycken.'
  },
  {
    id:'luring-2-07',cat:'luring',level:2,
    q:'Sex spelare firar ett mål. Alla gör en high five med var och en av de andra exakt en gång. Hur många high fives blir det totalt?',
    a:['15','30','12','6'],
    hint:'Första spelaren gör fem high fives. När du kommer till nästa spelare har de två redan firat ihop.',
    why:'Räkna bara nya par. Första spelaren har fem, nästa fyra, sedan tre, två och ett. Det blir 5 + 4 + 3 + 2 + 1 = 15.'
  },
  {
    id:'luring-2-08',cat:'luring',level:2,
    q:'Av tolv spelare gillar åtta katter och nio gillar hundar. Hur många spelare måste som minst gilla båda?',
    a:['5','4','8','1'],
    hint:'Låt först alla som inte gillar katter gilla hundar. Räcker de för att få ihop nio hundvänner?',
    why:'Fyra spelare gillar inte katter. Även om alla fyra gillar hundar behövs fem hundvänner till. De fem måste finnas bland de åtta som gillar katter.'
  },
  {
    id:'luring-3-01',cat:'luring',level:3,
    q:'En chokladkaka har 5 × 7 rutor. Du bryter längs skårorna, en bit i två delar åt gången. Hur många brytningar krävs för att få loss alla rutor?',
    a:['34','10','35','12'],
    hint:'Glöm formen en stund. Hur förändras antalet bitar när du bryter en av dem mitt itu?',
    why:'Varje brytning ökar antalet bitar med exakt en. Du börjar med en bit och behöver 35. Skillnaden är 34, oavsett i vilken ordning du bryter.'
  },
  {
    id:'luring-3-02',cat:'luring',level:3,
    q:'Spelhallen höjer priset på ett åk med 25 %. Hur många procent måste det nya priset sänkas för att åket ska kosta som förut?',
    a:['20 %','25 %','15 %','30 %'],
    hint:'Hitta på ett enkelt startpris, till exempel 100 kr. Vilket pris räknas rabatten på?',
    why:'100 kr blir 125 kr. Rabatten ska ta bort 25 kr från det nya priset. 25 av 125 är en femtedel, alltså 20 %. Procentsatserna utgår från olika belopp.'
  },
  {
    id:'luring-3-03',cat:'luring',level:3,
    q:'Du cyklar uppför en backe i 6 km/h och genast ner igen samma väg i 12 km/h. Vad är medelfarten för hela turen?',
    a:['8 km/h','9 km/h','10 km/h','7,5 km/h'],
    hint:'Välj själv en sträcka. Om backen är sex kilometer lång, hur lång tid tar varje del?',
    why:'På sex kilometer tar uppvägen en timme och nedvägen en halvtimme. Tolv kilometer på 1,5 timmar ger 8 km/h. Du håller den lägre farten dubbelt så länge som den högre.'
  },
  {
    id:'luring-3-04',cat:'luring',level:3,
    q:'En kran fyller en tom bassäng på sex timmar. Med bottenventilen öppen tar det nio timmar. Hur snabbt tömmer ventilen ensam en full bassäng om båda flödena är konstanta?',
    a:['18 timmar','3 timmar','15 timmar','12 timmar'],
    hint:'Tänk dig att bassängen rymmer 18 lika stora delar. Hur många delar fylls per timme med och utan läckan?',
    why:'Kranen fyller tre av de 18 delarna per timme. Med ventilen öppen tillkommer bara två. Ventilen släpper alltså ut en del i timmen, så alla 18 tar 18 timmar.'
  },
  {
    id:'luring-3-05',cat:'luring',level:3,
    q:'På en fest har varje gäst hälsat på exakt tre andra gäster. En hälsning gäller för båda. Vilket antal gäster är omöjligt?',
    a:['9','6','8','10'],
    hint:'Summera antalet hälsningar som alla gästerna uppger. Hur många gånger har varje möte då räknats?',
    why:'Varje möte räknas två gånger, så summan måste vara jämn. Nio gäster skulle ge 9 × 3 = 27. För de jämna alternativen kan alla i en ring hälsa på båda grannarna och den mittemot.'
  },
  {
    id:'luring-3-06',cat:'luring',level:3,
    q:'En klockas visare glider jämnt. Hur många gånger per dygn pekar timvisaren och minutvisaren åt rakt motsatta håll?',
    a:['22','24','23','12'],
    hint:'Räkna hur många hela varv varje visare gör på tolv timmar. Hur många varv vinner den ena på den andra?',
    why:'På tolv timmar gör minutvisaren tolv varv och timvisaren ett. Försprånget växer med elva varv. En gång per sådant varv pekar de åt motsatta håll. Två tolvtimmarspass ger 22 gånger.'
  },
  {
    id:'luring-3-07',cat:'luring',level:3,
    q:'På ett läger med 24 barn har 16 paddlat, 17 klättrat och 18 badat. Hur många barn måste som minst ha gjort alla tre sakerna?',
    a:['3','2','7','9'],
    hint:'Räkna tvärtom. Hur många har missat paddling, hur många har missat klättring och hur många har missat bad?',
    why:'Åtta har missat paddlingen, sju klättringen och sex badet. Om det är olika barn har så många som 8 + 7 + 6 = 21 missat något. De andra tre måste ha gjort allt.'
  },
  {
    id:'luring-3-08',cat:'luring',level:3,
    q:'Påse A har två gula kulor, B två blå och C en av varje färg. Du väljer påse och sedan kula på måfå. Kulan är gul. Hur stor är chansen att den andra i påsen också är gul?',
    a:['2 av 3','1 av 2','1 av 3','3 av 4'],
    hint:'Ge de gula kulorna var sitt namn. Hur många av dem ligger bredvid en annan gul kula?',
    why:'Alla sex kulor hade samma chans att dras. När du ser gult återstår tre möjliga kulor. Två av dem kommer från påsen med två gula. Därför blir chansen 2 av 3.'
  }
]);
addQuestions([
  {
    id:'tal-1-01', cat:'tal', level:1,
    q:'Grodan hoppar lika långt varje gång. På vilken sten landar den nu?',
    clue:'1, 3, 5, 7, 9, ?',
    a:['11','10','12','13'],
    hint:'Hur många steg är det från 1 till 3? Testa samma hopp från 3.',
    why:'Grodan hoppar över en sten varje gång. Talen ökar med 2, så från 9 hoppar den över 10 och landar på 11.'
  },
  {
    id:'tal-1-02', cat:'tal', level:1,
    q:'Spökhissen åker lika många våningar ner varje gång. Vilken våning saknas?',
    clue:'20, 17, 14, ?, 8',
    a:['11','9','10','12'],
    hint:'Räkna hur många våningar hissen åker från 20 till 17.',
    why:'Hissen åker ner 3 våningar åt gången. Från 14 kommer den till 11. Kolla med nästa stopp också. 11 − 3 blir 8.'
  },
  {
    id:'tal-1-03', cat:'tal', level:1,
    q:'Varje nummer ropas upp två gånger. Vilket nummer ropas upp härnäst?',
    clue:'4, 4, 7, 7, 10, 10, ?',
    a:['13','10','11','14'],
    hint:'Låtsas att du bara hör det första ropet i varje par.',
    why:'Stryk det ena talet i varje par så ser du serien 4, 7, 10. Varje nytt nummer är 3 större. Nästa par börjar med 13.'
  },
  {
    id:'tal-1-04', cat:'tal', level:1,
    q:'En spelautomat ger alltid lika många bonuspoäng. Vad blir summan om du har 7 poäng före bonusen?',
    clue:'1 → 6   3 → 8   7 → ?',
    a:['12','9','11','14'],
    hint:'Jämför poängen före och efter den första pilen.',
    why:'Från 1 till 6 får du 5 poäng till. Det stämmer även från 3 till 8. Lägg samma bonus på 7, så får du 12.'
  },
  {
    id:'tal-1-05', cat:'tal', level:1,
    q:'Varje rymdcell delar sig i två nya celler. Hur många blir de efter nästa delning?',
    clue:'1, 2, 4, 8, 16, ?',
    a:['32','18','24','30'],
    hint:'Tänk dig två lika stora gäng med 16 i varje.',
    why:'När alla delar sig blir det dubbelt så många. Att dubbla ett tal är samma sak som att lägga ihop talet med sig självt. 16 + 16 blir 32.'
  },
  {
    id:'tal-1-06', cat:'tal', level:1,
    q:'En robot tar varannan gång ett kort skutt och varannan gång ett långt. Var landar den?',
    clue:'2, 3, 6, 7, 10, 11, ?',
    a:['14','12','13','15'],
    hint:'Hur långt är skuttet från 3 till 6? När ser du ett lika långt skutt igen?',
    why:'Skutten är 1, 3, 1, 3, 1. Det korta skuttet till 11 följs av ett långt. 11 + 3 blir 14.'
  },
  {
    id:'tal-1-07', cat:'tal', level:1,
    q:'Kaninen hoppar ett steg längre för varje hopp. Vilket tal står på nästa ruta?',
    clue:'3, 4, 6, 9, 13, ?',
    a:['18','16','17','19'],
    hint:'Skriv hur långt kaninen hoppar i stället för var den landar.',
    why:'Hoppen blir 1, 2, 3 och 4 steg långa. Nästa hopp är därför 5 steg. Börja på 13 och räkna fem steg framåt till 18.'
  },
  {
    id:'tal-1-08', cat:'tal', level:1,
    q:'Två troll säger vartannat tal. Vad säger det andra trollet nästa gång?',
    clue:'1, 9, 2, 8, 3, 7, 4, ?',
    a:['6','5','7','8'],
    hint:'Läs bara talen på plats 2, 4 och 6. Vad händer med dem?',
    why:'Det första trollet räknar uppåt med 1, 2, 3, 4. Det andra räknar neråt med 9, 8, 7. Nästa tal i den raden är 6.'
  },
  {
    id:'tal-2-01', cat:'tal', level:2,
    q:'Vilket tal fattas i nedräkningen?',
    clue:'96, 48, ?, 12, 6, 3',
    a:['24','18','30','36'],
    hint:'Om du börjar på 3 och går bakåt i raden, hur tar du dig till 6 och sedan 12?',
    why:'Talen halveras från vänster till höger. Hälften av 48 är 24. Om du tvekar kan du gå baklänges och dubbla 12.'
  },
  {
    id:'tal-2-02', cat:'tal', level:2,
    q:'Två olika regler turas om. Vad kommer efter 52?',
    clue:'5, 10, 12, 24, 26, 52, ?',
    a:['54','53','56','104'],
    hint:'Jämför steget från 10 till 12 med steget från 24 till 26.',
    why:'Först dubblas talet, sedan läggs 2 till. Från 26 till 52 har talet redan dubblats. Nu är det dags att lägga till 2, vilket ger 54.'
  },
  {
    id:'tal-2-03', cat:'tal', level:2,
    q:'Varje tal är antalet plattor i en allt större kvadrat. Vilket tal saknas?',
    clue:'4, 9, 16, 25, ?, 49',
    a:['36','30','32','35'],
    hint:'En kvadrat med 3 plattor på varje sida har 3 rader med 3 plattor. Hur ser kvadraten med 25 plattor ut?',
    why:'Kvadraterna har sidan 2, 3, 4, 5, 6 och 7 plattor. Mellan 5 × 5 och 7 × 7 ska det stå 6 × 6, alltså 36. Sådana tal kallas kvadrattal.'
  },
  {
    id:'tal-2-04', cat:'tal', level:2,
    q:'Från och med det tredje talet använder du de två talen precis före. Vilket tal har suddats ut?',
    clue:'2, 5, 7, 12, ?, 31',
    a:['19','17','20','24'],
    hint:'Vad kan du göra med 2 och 5 för att få 7? Testa med 5 och 7 också.',
    why:'Lägg ihop de två senaste talen. 2 + 5 blir 7 och 5 + 7 blir 12. Då ger 7 + 12 talet 19. Kontrollera med 12 + 19, som blir 31.'
  },
  {
    id:'tal-2-05', cat:'tal', level:2,
    q:'En siffertjuv har ändrat ett tal. Hoppen ska växa med 2 för varje steg. Vilket tal är fel?',
    clue:'3, 7, 13, 21, 31, 44, 57',
    a:['44','13','31','57'],
    hint:'Börja med hoppet från 3 till 7. Skriv upp hur stora de följande hoppen borde vara.',
    why:'Hoppen ska vara 4, 6, 8, 10, 12 och 14. Efter 31 ska det stå 43 eftersom 31 + 12 blir 43. Byt ut 44 så stämmer även sista hoppet till 57.'
  },
  {
    id:'tal-2-06', cat:'tal', level:2,
    q:'Maskinen räknar med de två siffrorna i varje tal. Vad får du om du matar in 48?',
    clue:'35 → 15   62 → 12   73 → 21',
    a:['32','12','24','36'],
    hint:'Ta isär 35 till 3 och 5. Vilket räknesätt kan ge 15?',
    why:'Maskinen multiplicerar siffrorna. 3 × 5 blir 15, 6 × 2 blir 12 och 7 × 3 blir 21. Gör samma sak med 4 och 8 så får du 32.'
  },
  {
    id:'tal-2-07', cat:'tal', level:2,
    q:'Två talserier har flätats ihop. Vilket tal står på tur?',
    clue:'4, 2, 7, 4, 10, 8, 13, ?',
    a:['16','11','12','15'],
    hint:'Skriv talen på två rader. Lägg det första talet på den övre raden, det andra på den nedre och fortsätt så.',
    why:'På den övre raden får du 4, 7, 10, 13 med hopp på 3. På den nedre raden får du 2, 4, 8. Där dubblas talen, så nästa tal blir 16.'
  },
  {
    id:'tal-2-08', cat:'tal', level:2,
    q:'Vilket tal hör ihop med 9 om samma regel gäller för varje par?',
    clue:'3 → 12   4 → 20   7 → 56',
    a:['90','72','81','99'],
    hint:'Tänk på gångertabellen. Vad gånger 3 blir 12? Vad gånger 4 blir 20?',
    why:'3 × 4 blir 12, 4 × 5 blir 20 och 7 × 8 blir 56. Varje tal multipliceras med talet som kommer direkt efter. För 9 blir det 9 × 10, alltså 90.'
  },
  {
    id:'tal-3-01', cat:'tal', level:3,
    q:'Vilket tal fortsätter serien?',
    clue:'18, 20, 16, 24, 8, 40, ?',
    a:['−24','−32','8','104'],
    hint:'Studera både storleken och tecknet på varje förändring.',
    why:'Stegen är +2, −4, +8, −16 och +32. Storleken fördubblas och tecknet växlar. Nästa steg är −64 och 40 − 64 ger −24.'
  },
  {
    id:'tal-3-02', cat:'tal', level:3,
    q:'Vilket tal ska ersätta frågetecknet?',
    clue:'6, 9, 18, 22, 44, 49, 98, ?',
    a:['104','103','108','196'],
    hint:'Jämför vartannat steg. En av de två reglerna ändras för varje gång du använder den.',
    why:'Läs stegen i par. Först +3 och dubblera, sedan +4 och dubblera, därefter +5 och dubblera. Nästa par börjar med +6, så 98 blir 104.'
  },
  {
    id:'tal-3-03', cat:'tal', level:3,
    q:'Hoppen följer en välkänd talserie. Var hamnar du efter nästa hopp?',
    clue:'10, 12, 15, 20, 27, 38, ?',
    a:['51','49','52','55'],
    hint:'Undersök vilka heltal större än 1 som saknas bland hopplängderna. Varför utelämnas till exempel 4, 6 och 9?',
    why:'Hoppen är primtalen 2, 3, 5, 7 och 11 i ordning. Ett primtal har precis två positiva delare, 1 och talet självt. Nästa primtal är 13, så vi får 38 + 13 = 51.'
  },
  {
    id:'tal-3-04', cat:'tal', level:3,
    q:'Vilket tal kommer härnäst om storleken på varje steg styrs av siffrorna i talet du står på?',
    clue:'23, 28, 38, 49, 62, 70, ?',
    a:['77','70','79','83'],
    hint:'Jämför steget från 28 till 38 med siffrorna 2 och 8.',
    why:'Öka varje tal med dess siffersumma. Till exempel blir 28 + 2 + 8 = 38 och 62 + 6 + 2 = 70. Nu får du 70 + 7 + 0 = 77.'
  },
  {
    id:'tal-3-05', cat:'tal', level:3,
    q:'Talen växer nästan till det dubbla. Vilket tal följer på 102?',
    clue:'8, 15, 28, 53, 102, ?',
    a:['199','197','200','203'],
    hint:'Dubbla varje tal och jämför med talet som faktiskt står efter.',
    why:'Efter dubbleringen drar du bort 1, sedan 2, sedan 3 och sedan 4. Exempelvis är 53 × 2 − 4 = 102. Nästa tal är 102 × 2 − 5 = 199.'
  },
  {
    id:'tal-3-06', cat:'tal', level:3,
    q:'Varje tvåsiffrigt tal behandlas på samma sätt. Vilket resultat ger 64?',
    clue:'42 → 12   53 → 16   72 → 45',
    a:['20','10','24','32'],
    hint:'Gör om varje siffra till ett kvadrattal innan du kombinerar de två resultaten.',
    why:'Beräkna skillnaden mellan siffrornas kvadrater. 4² − 2² = 12, 5² − 3² = 16 och 7² − 2² = 45. Då ger 64 resultatet 6² − 4² = 36 − 16 = 20.'
  },
  {
    id:'tal-3-07', cat:'tal', level:3,
    q:'Från och med tredje talet används de två föregående talen. Vad kommer efter 53?',
    clue:'1, 4, 9, 22, 53, ?',
    a:['128','119','127','132'],
    hint:'Dra bort det äldre av de två föregående talen från resultatet. Vad har resten för samband med det nyare talet?',
    why:'Det senaste talet räknas två gånger och det näst senaste en gång. Du får 2 × 4 + 1 = 9, sedan 2 × 9 + 4 = 22 och 2 × 22 + 9 = 53. Nästa tal blir 2 × 53 + 22 = 128.'
  },
  {
    id:'tal-3-08', cat:'tal', level:3,
    q:'Hur fortsätter serien om även förändringen mellan hoppen följer ett mönster?',
    clue:'5, 9, 16, 28, 47, 75, ?',
    a:['114','112','113','116'],
    hint:'Gör två nya rader. Skriv först skillnaderna mellan talen och sedan skillnaderna mellan de nya talen.',
    why:'Hoppen är 4, 7, 12, 19 och 28. De växer med 3, 5, 7 och 9. Nästa ökning är 11. Då blir nästa hopp 28 + 11 = 39 och nästa tal 75 + 39 = 114.'
  },
  {
    id:'logik-1-01', cat:'logik', level:1,
    q:'Min väska är randig. Den är varken gul eller blå. Vilken väska är min?',
    a:['Röd och randig','Röd med prickar','Gul och randig','Blå och randig'],
    hint:'Börja med att välja bort alla väskor med fel färg.',
    why:'När du tar bort gult och blått har du två röda väskor kvar. Bara den ena har ränder. Ta en ledtråd i taget så blir valet lättare.'
  },
  {
    id:'logik-1-02', cat:'logik', level:1,
    q:'Fyra barn springer ett lopp. Sam är före Kim. Kim är före Liv. Liv är före Max. Vem ligger tvåa?',
    a:['Kim','Sam','Liv','Max'],
    hint:'Rita fyra rutor på en rad. Sätt den som ligger först i den första rutan.',
    why:'Ordningen är Sam, Kim, Liv, Max. Kim har bara Sam framför sig och ligger därför tvåa.'
  },
  {
    id:'logik-1-03', cat:'logik', level:1,
    q:'Mila, Noa och Ali har varsitt husdjur. Det finns en katt, en hund och en fisk. Noa har fisken. Mila har inte katten. Vem har hunden?',
    a:['Mila','Noa','Ali','Det går inte att veta'],
    hint:'Vilka två djur finns kvar när du har gett Noa fisken?',
    why:'Börja med det du vet säkert. Noa har fisken. Mila kan då ha katten eller hunden. Katten går bort, så Mila har hunden och Ali har katten.'
  },
  {
    id:'logik-1-04', cat:'logik', level:1,
    q:'Alla i backen har en enda mössa. Alla som åker pulka har gul mössa. Tim är i backen och har blå mössa. Vad vet du säkert?',
    a:['Tim åker inte pulka','Tim åker skidor','Tim fryser','Tim är ensam'],
    hint:'Vilken färg skulle Tim behöva ha på mössan för att åka pulka?',
    why:'Om Tim åkte pulka skulle hans mössa vara gul. Den är blå, så han åker inte pulka. Vad han gör i stället vet vi inte.'
  },
  {
    id:'logik-1-05', cat:'logik', level:1,
    q:'Vi ska hoppa, dansa, rulla och hjula en gång var. Vi börjar med att hoppa och slutar med att dansa. Vi hjular direkt efter att vi rullat. Vad gör vi som nummer tre?',
    a:['Hjular','Hoppar','Dansar','Rullar'],
    hint:'Lägg först ut det ni ska göra i början och i slutet. Vilka platser är lediga?',
    why:'Plats 1 och 4 är upptagna. I mitten ska vi först rulla och sedan hjula. Hela dansen blir hoppa, rulla, hjula, dansa.'
  },
  {
    id:'logik-1-06', cat:'logik', level:1,
    q:'En melon och två äpplen väger lika mycket som en likadan melon och ett päron. Hur många äpplen väger päronet om alla äpplen väger lika mycket?',
    a:['2','1','3','4'],
    hint:'Vad händer om du tar bort en melon från varje sida?',
    why:'Du kan ta bort lika mycket från båda sidor utan att vågen tippar. När melonerna är borta väger två äpplen lika mycket som päronet.'
  },
  {
    id:'logik-1-07', cat:'logik', level:1,
    q:'Fyra barn sitter på stolarna 1 till 4. Ida sitter på stol 2 eller 3. Bo har nästa nummer efter Ida. Leo sitter på stol 4. Var sitter Bo?',
    a:['Stol 3','Stol 1','Stol 2','Stol 4'],
    hint:'Pröva att sätta Ida på stol 3. Finns det då en ledig stol med högre nummer åt Bo?',
    why:'Om Ida satt på stol 3 skulle Bo behöva stol 4. Där sitter redan Leo. Då måste Ida ha stol 2 och Bo stol 3.'
  },
  {
    id:'logik-1-08', cat:'logik', level:1,
    q:'Ett mynt är gömt i en av tre burkar. Bara en skylt talar sanning. På både röd och blå burk står det ”I röd burk”. På gul står det ”I gul burk”. Var är myntet?',
    a:['I gul burk','I blå burk','I röd burk','Det går inte att veta'],
    hint:'Två skyltar säger precis samma sak. Kan bara en av dem ha rätt?',
    why:'Röd och blå har antingen båda rätt eller båda fel. Bara en skylt får ha rätt, så de måste båda ha fel. Då är gula skylten sann och myntet ligger i den gula burken.'
  },
  {
    id:'logik-2-01', cat:'logik', level:2,
    q:'En robot påstår att alla randiga bollar är stora. Vilken boll räcker för att bevisa att roboten har fel?',
    a:['En liten randig','En stor prickig','En liten prickig','En stor randig'],
    hint:'Vilka bollar handlar robotens påstående om? Vad skulle en sådan boll behöva ha för storlek för att bryta mot regeln?',
    why:'Leta efter ett motexempel. En enda randig boll som är liten räcker för att visa att ordet ”alla” är fel. Prickiga bollar säger inget om regeln.'
  },
  {
    id:'logik-2-02', cat:'logik', level:2,
    q:'Alla i filmklubben är med i spelklubben. Ingen i spelklubben är med i kanotklubben. Lo är med i kanotklubben. Vad vet du säkert?',
    a:['Lo är inte med i filmklubben','Lo gillar inte spel','Lo är med i spelklubben','Lo är bara med i en klubb'],
    hint:'Börja med Lo och kanotklubben. Vilken annan klubb kan du stryka direkt?',
    why:'Lo paddlar i kanotklubben och kan därför inte vara med i spelklubben. Då går filmklubben också bort eftersom alla där måste vara med i spelklubben.'
  },
  {
    id:'logik-2-03', cat:'logik', level:2,
    q:'Fyra djur står i kö. Musen står direkt bakom katten. Ankan står framför katten. Grisen står bakom ankan men framför musen. Vem står tvåa?',
    a:['Grisen','Katten','Ankan','Musen'],
    hint:'Se katten och musen som ett par som ingen får klämma sig in mellan.',
    why:'Grisen ska stå före musen. Eftersom katten står precis före musen måste grisen stå före hela paret. Kön blir anka, gris, katt, mus.'
  },
  {
    id:'logik-2-04', cat:'logik', level:2,
    q:'Två lika tunga robotar och en vikt på 3 kg väger lika mycket som en sådan robot och en vikt på 11 kg. Vad väger en robot?',
    a:['8 kg','4 kg','7 kg','14 kg'],
    hint:'Ta bort en robot från varje sida av vågen. Vad finns kvar?',
    why:'När en robot på varje sida försvinner är det fortfarande jämnt. En robot och 3 kg väger nu 11 kg tillsammans. Ta bort 3 kg på båda sidor så återstår 8 kg.'
  },
  {
    id:'logik-2-05', cat:'logik', level:2,
    q:'I en säck finns 10 röda, 10 blå och 10 gröna bollar. Hur många måste du minst ta upp utan att titta för att vara säker på att få två med samma färg?',
    a:['4','2','3','11'],
    hint:'Tänk att du har så mycket otur som möjligt. Hur länge kan alla bollar du tar ha olika färg?',
    why:'Med tre bollar kan du ha en av varje färg. Den fjärde måste då matcha en av de andra. För att hitta en garanti, leta först efter det värsta som kan hända.'
  },
  {
    id:'logik-2-06', cat:'logik', level:2,
    q:'Fyra glassar har olika smak. Det finns päron, vanilj, jordgubb och choklad. Liv tar päron. Kim tar jordgubb eller päron. Max tar choklad eller jordgubb. Vilken får Vega?',
    a:['Vanilj','Jordgubb','Päron','Choklad'],
    hint:'Stryk den smak som Liv har tagit från Kims lista. Fortsätt på samma sätt med Max.',
    why:'Päron är upptaget, så Kim får jordgubb. Då måste Max ta choklad. Av de fyra smakerna finns bara vanilj kvar till Vega.'
  },
  {
    id:'logik-2-07', cat:'logik', level:2,
    q:'Lampan lyser bara när exakt två av tre knappar är intryckta. Den lyser nu. Den röda knappen är inne och den blå är ute. Du trycker in den blå. Hur många är nu intryckta?',
    a:['3','2','1','Det går inte att veta'],
    hint:'Vilket läge måste den tredje knappen ha haft när lampan lyste?',
    why:'Från början måste den röda och den tredje knappen ha varit intryckta. När den blå också trycks in blir det tre. Ordet ”exakt” betyder att även för många knappar släcker lampan.'
  },
  {
    id:'logik-2-08', cat:'logik', level:2,
    q:'En drake sover bakom en av fyra dörrar. Precis två av skyltarna stämmer. De säger ”Dörr 1”, ”Dörr 1 eller 2”, ”Inte dörr 3” och ”Dörr 3”. Var sover draken?',
    a:['Dörr 2','Dörr 1','Dörr 3','Dörr 4'],
    hint:'De två sista skyltarna säger emot varandra. Hur många rätt ger de tillsammans, oavsett var draken finns?',
    why:'Exakt en av de två sista skyltarna stämmer. Av de två första måste då också precis en stämma. Dörr 1 gör båda sanna och dörr 3 eller 4 gör båda falska. Bara dörr 2 fungerar.'
  },
  {
    id:'logik-3-01', cat:'logik', level:3,
    q:'En av fyra vänner tog sista kakan. Exakt två påståenden stämmer. ”Bo eller Dani tog den.” ”Cleo tog den.” ”Ari eller Bo tog den.” ”Cleo eller Bo tog den.” Vem tog kakan?',
    a:['Cleo','Ari','Bo','Dani'],
    hint:'Pröva ett namn i taget. Räkna hur många påståenden som blir sanna om just den personen tog kakan.',
    why:'Alla påståenden nämner tänkbara kakätare. Räkna därför hur ofta varje namn finns med. Ari nämns en gång, Bo tre, Cleo två och Dani en. Bara Cleo ger precis två sanna påståenden.'
  },
  {
    id:'logik-3-02', cat:'logik', level:3,
    q:'Den röda och den blå lådan väger ihop 19 kg. Blå och grön väger 23 kg, grön och röd 26 kg. Hur mycket väger den gröna lådan?',
    a:['15 kg','11 kg','12 kg','17 kg'],
    hint:'Addera alla tre vägningarna. Hur många gånger har du då räknat varje låda?',
    why:'Summan 19 + 23 + 26 är 68 kg. Varje låda har vägts två gånger, så lådorna väger tillsammans 34 kg. Ta bort röd och blå, alltså 19 kg. Grön väger 15 kg.'
  },
  {
    id:'logik-3-03', cat:'logik', level:3,
    q:'Av 30 spelare klarade 19 ordgåtan och 17 bildgåtan. Fyra klarade ingen av dem. Hur många klarade exakt en gåta?',
    a:['16','10','20','26'],
    hint:'Hur många olika spelare klarade minst en gåta? Jämför med summan av de två grupperna.',
    why:'30 − 4 = 26 spelare klarade minst en gåta. Räknar du 19 + 17 får du 36 eftersom tio spelare räknas två gånger. Ta bort de tio som klarade båda från 26. Kvar blir 16.'
  },
  {
    id:'logik-3-04', cat:'logik', level:3,
    q:'Varje kort har en bokstav på ena sidan och ett tal på den andra. Du ser A, K, 4 och 7. Vilka kort behöver du som minst vända för att testa regeln ”Alla vokaler har ett jämnt tal på baksidan”?',
    a:['A och 7','A och 4','Bara A','K och 7'],
    hint:'Leta efter den enda kombination som bryter mot regeln. Vilka kort kan dölja den?',
    why:'Ett regelbrott kräver en vokal och ett udda tal. A kan dölja ett udda tal och 7 kan dölja en vokal. Både K och 4 passar med vad som än finns på andra sidan.'
  },
  {
    id:'logik-3-05', cat:'logik', level:3,
    q:'Fem klipp A–E visas en gång var. A visas två platser före B. D visas före C och C före E. E är inte sist. Vilket klipp visas som nummer tre?',
    a:['A','B','C','E'],
    hint:'Börja från slutet. Vilka klipp kan över huvud taget visas sist?',
    why:'D och C måste komma före E, som inte får vara sist. A måste komma före B. Då kan bara B vara sist. Två platser före B på plats 5 hittar du A på plats 3.'
  },
  {
    id:'logik-3-06', cat:'logik', level:3,
    q:'Fyra lag möter varandra en gång utan oavgjorda matcher. Alfa och Bravo vinner två var. City och Dal vinner en var. Alfa slår Bravo och City slår Alfa. Vilket lag förlorar mot Dal?',
    a:['City','Alfa','Bravo','Det går inte att avgöra'],
    hint:'Varje lag spelar tre matcher. Börja med de lag som redan har använt sin enda förlust.',
    why:'Både Alfa och Bravo har redan förlorat varsin match och måste vinna sina övriga två. Båda slår alltså Dal. Dals enda seger måste då vara mot City.'
  },
  {
    id:'logik-3-07', cat:'logik', level:3,
    q:'Av 21 kulor är 20 lika tunga och en tyngre. Du har en balansvåg utan vikter. Hur många vägningar krävs som minst för att säkert hitta kulan?',
    a:['3','2','4','5'],
    hint:'En vägning kan ge tre besked. Vänster är tyngre, höger är tyngre eller båda väger lika mycket. Hur kan du utnyttja alla tre?',
    why:'Väg 7 mot 7. Om de väger lika finns kulan bland de 7 som blev över. Annars finns den på den tyngre sidan. Väg sedan 3 mot 3 av dessa 7 och vid behov 1 mot 1. Två vägningar kan bara skilja på 3 × 3 = 9 fall.'
  },
  {
    id:'logik-3-08', cat:'logik', level:3,
    q:'A, B, C och D står i kö med A först. De får varsin rygglapp ur en hög med tre röda och fyra blå. Alla ser bara lapparna framför sig och resonerar felfritt. D, C och B säger i tur och ordning ”Jag vet inte min färg”. Vad är säkert?',
    a:['A har blått','A har rött','B har blått','C har blått'],
    hint:'Vad hade D vetat om alla tre framför hade rött? Använd sedan D:s svar när du tänker som C.',
    why:'D ser färre än tre röda, annars hade D vetat att den egna var blå. Om C såg två röda skulle C då veta att den egna var blå. Nu vet B att A och B inte båda har rött. Såg B rött skulle B veta sin färg. Alltså har A blått.'
  }
]);
