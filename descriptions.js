// =====================================================
//  OPISY JEDNOSTEK I BUDYNKÓW - pokazują się pod powiększonym obrazkiem.
//  Każdy opis: trochę z "prawdziwego życia" (historia, ciekawostka) + rola w grze.
//
//  Zasady pisania (pilnuje ich test w tests/run-tests.js):
//  - każda jednostka z UNIT_TYPES i każdy budynek z BUILDING_TYPES ma opis,
//  - BEZ CYFR - liczby (życie, atak, zasięg) zmieniają się przy poprawkach gry,
//    a opis by wtedy kłamał. Piszemy słowami: "strzela z daleka", "mocny przeciw koniom",
//  - najwyżej ok. 3 zdania (limit znaków w teście), żeby mieściło się na telefonie,
//  - tajne jednostki z kodów: opis na wesoło, ale BEZ zdradzania kodu.
//  Sam plik to tylko dane (bez okienek), więc test może go wczytać w Node.
// =====================================================

const UNIT_DESCRIPTIONS = {
  // ----- Ratusz -----
  chlop: "Bez chłopów nie byłoby chleba ani miast – to oni orzą pola, rąbią drewno i noszą kamienie na budowy. " +
    "W grze chłop nie walczy, ale każdy nowy budynek musi stanąć tuż obok niego, więc miasto rośnie tam, gdzie go postawisz. " +
    "Ulepszonego chłopa kupisz w ratuszu.",
  chlopUlepszony: "Chłop, który dostał porządne narzędzia i nauczył się nimi bronić – widły w ręku potrafią odstraszyć niejednego rabusia. " +
    "Dalej buduje, a do tego ma więcej życia i umie oddać cios wrogowi, który podejdzie za blisko.",

  // ----- Uniwersytet -----
  bombarda: "Bombardy to jedne z pierwszych armat: ogromne żelazne lufy, które strzelały kamiennymi kulami i kruszyły mury zamków. " +
    "W grze robi ją uniwersytet, ale dopiero po zbadaniu Prochu. Strzela z daleka, a budynkom zadaje dodatkowe obrażenia.",

  // ----- Koszary -----
  piechur: "Piechur to zwykły żołnierz z mieczem i tarczą – najliczniejszy w każdej średniowiecznej armii. " +
    "W grze to pierwsza jednostka z koszar: tania, solidna i dobra do zasłaniania słabszych. " +
    "W koszarach możesz go ulepszyć.",
  piechurUlepszony: "Piechur w kolczudze i z lepszym mieczem, który przeszedł już niejedną bitwę. " +
    "Ma więcej życia i mocniej uderza, ale zajmuje o jedno pole więcej niż zwykły piechur.",
  wlocznik: "Włócznia to jedna z najstarszych broni świata – prosta, tania i bardzo skuteczna. " +
    "W grze włócznik jest postrachem kawalerii: koniom zadaje dużo dodatkowych obrażeń. " +
    "Po ulepszeniu w koszarach staje się pikinierem.",
  pikinier: "Pika to bardzo długa włócznia – dłuższa niż dwóch dorosłych ludzi. Pikinierzy stali ciasno obok siebie jak kolczasty jeż. " +
    "W grze ma więcej życia niż włócznik i dalej mocno rani kawalerię. Ulepszony zmienia się w halabardnika.",
  wojownikOrlow: "Wojownicy orłów to elitarni żołnierze Azteków z Ameryki, ubrani w stroje z piór i hełmy w kształcie orlej głowy. " +
    "W grze to długa jednostka z koszar, która sięga wroga dalej niż zwykła piechota.",
  halabardnik: "Halabarda to topór, włócznia i hak w jednej broni – hakiem można było ściągnąć rycerza z konia. " +
    "W grze to najsilniejsza piechota z koszar: dużo życia, mocny cios i dodatkowe obrażenia dla kawalerii.",
  eWojownikOrlow: "Do elity wojowników orłów trafiali tylko najdzielniejsi, którzy pokazali swoją odwagę w wielu bitwach. " +
    "W grze ma więcej życia i atakuje mocniej niż zwykły wojownik orłów. Można go jeszcze raz ulepszyć w koszarach.",
  eWojownikOrlowUl: "Najlepsi z najlepszych – wojownicy orłów w pełnym rynsztunku, o których opowiadano legendy. " +
    "W grze to najmocniejsza wersja wojownika orłów: sięga dalej niż piechota, ma dużo życia i bardzo mocny cios.",

  // ----- Strzelnica -----
  lucznik: "Dobry łucznik ćwiczył od dziecka i trafiał w cel z odległości ponad stu kroków. " +
    "W grze to pierwszy strzelec ze strzelnicy: słaby w walce wręcz, ale razi wrogów, zanim zdążą podejść.",
  oszczepnik: "Oszczep to lekka włócznia do rzucania – trzeba silnej ręki, żeby posłać ją daleko i celnie. " +
    "W grze oszczepnik walczy z dystansu jak łucznik. W strzelnicy możesz go ulepszyć do elitarnego oszczepnika.",
  wyszkolonyLucznik: "Po latach treningu łucznik napina mocniejszy łuk i trafia nawet w biegnącego wroga. " +
    "W grze strzela dalej i mocniej niż zwykły łucznik, więc może bezpiecznie razić wrogów z tyłu armii.",
  eOszczepnik: "Elitarny oszczepnik nosi kilka oszczepów naraz i rzuca nimi szybciej, niż wróg zdąży podnieść tarczę. " +
    "W grze ma więcej życia, mocniejszy rzut i większy zasięg niż zwykły oszczepnik.",
  slon: "Słonie bojowe straszyły armie już w starożytności – Hannibal przeprowadził je nawet przez wysokie, ośnieżone Alpy. " +
    "W grze słoń ze strzelnicy to żywa twierdza: ogromny, z bardzo dużym zapasem życia, a łucznicy na jego grzbiecie strzelają z daleka.",

  // ----- Stajnia -----
  kawaleria1: "Jeździec na koniu jest szybszy i silniejszy od pieszego – dlatego kawaleria często decydowała o wyniku bitwy. " +
    "W grze to jednostka ze stajni, ale uważaj na włóczników i pikinierów. Po ulepszeniu staje się ciężką kawalerią.",
  kawaleria2: "Lekki jeździec ze stajni – świetny do szybkich wypadów i pościgów za wrogiem. " +
    "W grze ma sporo życia, ale bój się włóczników. Po ulepszeniu w stajni zostaje paladynem.",
  ciezkaKawaleria: "Rycerze w ciężkich zbrojach na wielkich koniach – gdy ruszali do szarży, ziemia drżała. " +
    "W grze to mocniejsza kawaleria, która zajmuje cały kwadrat. Po zbadaniu Szarży, jak każda kawaleria, atakuje dwa razy na turę.",
  paladyn: "Paladynami nazywano dwunastu najdzielniejszych rycerzy z legend o królu Karolu Wielkim, a najsłynniejszy z nich to Roland. " +
    "W grze to bardzo silny jeździec ze stajni – ma dużo życia i mocny cios.",
  ulan: "Ułani to jeźdźcy z długimi lancami ozdobionymi chorągiewkami – polscy ułani byli sławni w całej Europie. " +
    "W grze to szybka i mocna kawaleria ze stajni, ale tak jak inni jeźdźcy musi uważać na włóczników.",
  ulepszonyPaladyn: "Paladyn w zbroi wykutej w królewskiej kuźni – rycerz, który nie zna strachu. " +
    "To ulepszenie ma tylko kraj zielony i kupuje się je w zamku. Uderza jeszcze mocniej niż zwykły paladyn.",

  // ----- Zamek: jednostki specjalne krajów -----
  miniArmatka: "Mała armata na kółkach, którą da się szybko przetoczyć tam, gdzie akurat trwa bitwa. " +
    "Jednostka specjalna kraju czerwonego z zamku: zajmuje jedno pole, a strzela daleko i mocno. Ulepszysz ją w uniwersytecie.",
  ulepszonaMiniArmatka: "Mini armatka z dłuższą lufą i lepszym prochem – mała, ale głośna! " +
    "Ulepszenie kraju czerwonego z uniwersytetu: strzela jeszcze dalej i mocniej.",
  lucznikKompozytowy: "Łuk kompozytowy sklejano z drewna, rogu i ścięgien – był mały, a strzelał dalej niż wielkie łuki. Używali go m.in. Mongołowie. " +
    "Jednostka specjalna kraju ciemnopomarańczowego z zamku, o ogromnym zasięgu.",
  ulepszonyLucznikKomp: "Mistrz łuku kompozytowego, który trafia w cel, którego inni nawet nie widzą. " +
    "Ulepszenie kraju ciemnopomarańczowego z uniwersytetu: jeszcze większy zasięg i mocniejsze strzały.",
  skorpion: "Skorpion to rzymska machina – coś jak wielka kusza na stojaku, strzelająca ciężkimi bełtami. " +
    "Jednostka specjalna kraju pomarańczowego z zamku: zadaje duże obrażenia z daleka. Ulepszysz ją w uniwersytecie.",
  ulepszonySkorpion: "Skorpion z mocniejszymi linami i stalowymi bełtami, które przebijają nawet tarcze. " +
    "Ulepszenie kraju pomarańczowego z uniwersytetu: więcej życia, większy zasięg i potężny cios.",
  armatkaTurbo: "Nikt nie wie, kto ją wymyślił, ale wszyscy wiedzą, że jest szybka jak wiatr i głośna jak burza. " +
    "Jednostka specjalna kraju jasnozielonego z zamku: strzela bardzo mocno, choć nie tak daleko jak inne armaty.",
  ulepszonaArmatkaTurbo: "Armatka turbo po tuningu – jeszcze więcej prochu i jeszcze więcej huku! " +
    "Ulepszenie kraju jasnozielonego z uniwersytetu: jedna z najmocniej uderzających jednostek w grze.",
  slonZBalista: "Słoń, który na grzbiecie dźwiga balistę – wielką machinę miotającą, obsługiwaną przez żołnierzy w wieżyczce. " +
    "Jednostka specjalna kraju ciemnozielonego z zamku: dużo życia i bardzo mocne strzały z daleka.",
  podwojnyHalabardnik: "Wojownik tak silny, że walczy dwiema halabardami naraz – rycerze wolą go omijać szerokim łukiem. " +
    "Jednostka specjalna kraju niebieskiego z zamku: sięga daleko i zadaje dodatkowe obrażenia kawalerii.",
  ulepszonyPodwHalabardnik: "Podwójny halabardnik w lepszej zbroi i z ostrzejszymi halabardami. " +
    "Ulepszenie kraju niebieskiego z uniwersytetu: jeden z najmocniejszych ciosów w grze, wciąż groźny dla kawalerii.",
  plonacyOszczepnik: "Oszczepnik, który przed rzutem podpala grot – płonący oszczep straszył wrogów i podpalał ich osłony. " +
    "Jednostka specjalna krajów jasnoniebieskiego i bordowego z zamku: rzuca daleko i mocno.",
  slonTrykacz: "Słoń w pancerzu, który zamiast strzelać po prostu rusza z impetem i taranuje wszystko na swojej drodze. " +
    "Jednostka specjalna kraju granatowego z zamku: walczy tylko wręcz, ale bardzo mocno.",
  shurikeniarz: "Shuriken to japońska gwiazdka do rzucania – broń, którą w opowieściach nosili ninja. " +
    "Jednostka specjalna kraju granatowego z zamku: ma dużo życia jak na strzelca i rzuca gwiazdkami na kilka pól.",
  kawaleriaZLukiem: "Mongołowie i Hunowie potrafili strzelać z łuku w pełnym galopie – nawet do tyłu, przez ramię. " +
    "Jednostka specjalna kraju granatowego z zamku: to kawaleria, która atakuje z daleka.",
  ulanZPancerzem: "Ułan zakuty w zbroję płytową od stóp do głów – ciężki, ale prawie nie do zranienia strzałą. " +
    "Jednostka specjalna kraju granatowego z zamku: kawaleria, która sięga wroga długą lancą z kilku pól.",
  slonZTaranem: "Słoń, który pcha przed sobą okuty taran – żadna brama nie wytrzyma takiego uderzenia. " +
    "Jednostka specjalna kraju granatowego z zamku: walczy wręcz, a budynkom zadaje dodatkowe obrażenia.",
  mamut: "Mamuty wymarły kilka tysięcy lat temu – ale w tej grze jakimś cudem wróciły i dołączyły do armii! " +
    "Jednostka specjalna kraju granatowego z zamku: największa jednostka w grze, z ogromnym zapasem życia i zasięgiem.",
  slonOpancerzony: "Słoń bojowy w grubej zbroi z metalowych płytek, na którego grzbiecie siedzą strzelcy. " +
    "Jednostka specjalna kraju granatowego z zamku: wytrzymały i strzela z daleka. Ulepszysz go w uniwersytecie.",
  ulepszonySlonOpanc: "Opancerzony słoń z jeszcze grubszą zbroją i lepszymi strzelcami na grzbiecie. " +
    "Ulepszenie kraju granatowego z uniwersytetu: więcej życia i mocniejszy atak.",
  superLucznik: "Łucznik tak celny, że podobno trafia w jabłko z drugiego końca pola bitwy. " +
    "Jednostka specjalna kraju fioletowego z zamku: strzela daleko i mocniej niż zwykli łucznicy.",
  ulepszonySuperLucznik: "Super łucznik z magicznie celnym łukiem – a przynajmniej tak twierdzą jego wrogowie. " +
    "Ulepszenie kraju fioletowego z uniwersytetu: więcej życia, większy zasięg i dużo mocniejsze strzały.",
  kawaleriaZLukiem2: "Konni łucznicy ze stepów, którzy atakowali i odjeżdżali, zanim wróg zdążył się odwrócić. " +
    "Jednostka specjalna kraju różowego z zamku: kawaleria strzelająca z daleka. Ulepszysz ją w uniwersytecie.",
  ulepszonaKawaleriaZLukiem2: "Konny łucznik na szybszym koniu i z mocniejszym łukiem. " +
    "Ulepszenie kraju różowego z uniwersytetu: więcej życia i dużo mocniejsze strzały.",
  opancerzonyPaladyn: "Paladyn w zbroi tak grubej, że miecze odbijają się od niej jak od ściany. " +
    "Jednostka specjalna kraju szarego z zamku: silny jeździec, którego da się zrobić już w erze zamków.",
  zwiadowca: "Zwiadowcy jechali przed armią, żeby wypatrzyć wroga, zanim on zobaczy ich. " +
    "Jednostka specjalna kraju czarnego z zamku: ma bardzo daleki zasięg i mocny atak, więc trafia wroga, zanim ten w ogóle podejdzie.",

  // ----- Tajne jednostki z kodów -----
  jez: "Legendy mówią o jeżu, którego nikt nie odważył się pogłaskać. " +
    "W jednej turze potrafi ukłuć wroga tyle razy, że przeciwnik nie nadąża liczyć.",
  kotAk: "Nikt nie wie, skąd ten kot wziął karabin, a on sam nie zamierza tego wyjaśniać. " +
    "Trafia z każdej odległości, ale budynki go nie interesują – poluje tylko na jednostki.",
  zaba: "Ta żaba skacze tak daleko, jak tylko zechce, i nie męczy się nigdy. " +
    "Wroga atakuje długim, lepkim językiem – lepiej nie stać jej na drodze.",
  chickenJockey: "Według legend istniał kiedyś na świecie wirus zombie, który opanował kurczaka. " +
    "Wirus ten opanował też ludzkie dziecko, które znalazło owego kurczaka i zaczęło na nim jeździć. " +
    "Teraz stanowią nierozłączną parę, której boi się cały świat.",
};

const BUILDING_DESCRIPTIONS = {
  ratusz: "Ratusz to serce miasta – tu mieszka władza, przyjmuje się gości i przechowuje skarbiec. " +
    "W grze każdy zaczyna z ratuszem: w nim robisz nowych chłopów i ulepszasz ich. Drugi ratusz da się postawić dopiero w erze imperiów.",
  uniwersytet: "Na pierwszych uniwersytetach uczeni spierali się o gwiazdy, lekarstwa i prawa natury – tam narodziła się nauka. " +
    "W grze w uniwersytecie badasz nowe wynalazki (np. Proch), ulepszasz jednostki specjalne, a po zbadaniu Prochu robisz bombardy.",
  dom: "W średniowiecznym domu cała rodzina mieszkała często w jednej izbie, a zimą razem z kozami i kurami. " +
    "W grze dom jest potrzebny, żeby przejść z ery mroku do ery feudalnej.",
  palisada: "Palisada to płot z zaostrzonych pni wbitych w ziemię – najprostszy sposób, żeby obronić wioskę. " +
    "W grze blokuje drogę wrogom. Jest słaba, ale tania i można ją przedłużać od swojej palisady.",
  bramaDrewniana: "Brama z grubych dębowych belek, wzmocniona żelaznymi okuciami. " +
    "W grze twoje jednostki przechodzą przez nią swobodnie, a wrogowie muszą ją najpierw rozbić.",
  mur: "Kamienny mur był wysoki i gruby – czasem tak szeroki, że na górze mogło przejść kilku żołnierzy obok siebie. " +
    "W grze to mocna przeszkoda, dużo trwalsza od palisady. Możesz ją przedłużać od swojego muru.",
  bramaKamienna: "Kamienna brama z kratą, którą w razie ataku opuszczano na łańcuchach. " +
    "W grze przepuszcza tylko twoje jednostki i jest dużo trwalsza od drewnianej bramy.",
  wiezaDrewniana: "Z wysokiej drewnianej wieży strażnik widzi wroga z daleka i może zawołać resztę obrońców. " +
    "W grze wieża sama strzela do wrogów raz na turę, ale nie trafi tych, którzy stoją tuż przy niej – chyba że zbadasz Mordownię.",
  wiezaKamienna: "Kamienna wieża nie boi się ognia, a jej grube ściany wytrzymują nawet uderzenia taranu. " +
    "W grze strzela dalej i mocniej niż drewniana i ma dużo więcej życia.",
  zamek: "Budowa prawdziwego zamku trwała często wiele lat i pracowały przy niej setki ludzi. " +
    "W grze budujesz go przez dwie tury. Zamek strzela do wrogów i robi jednostki specjalne twojego kraju.",
  koszary: "Koszary to serce każdej armii – tu rekruci uczą się maszerować w szyku i trzymać broń, zanim ruszą w pole. " +
    "Trenuje się w nich piechurów, włóczników i pikinierów, a w późniejszych erach halabardników i wojowników orłów. " +
    "Na koszary co turę dostajesz dodatkowy punkt.",
  strzelnica: "Na strzelnicy łucznicy godzinami ćwiczyli strzelanie do tarcz ze słomy. " +
    "W grze trenuje się tu strzelców: łuczników i oszczepników, a w erze zamków nawet słonie bojowe.",
  stajnia: "W stajni konie bojowe mieszkały, jadły i były przyzwyczajane do hałasu bitwy, żeby nie płoszyły się przy walce. " +
    "W grze w stajni robisz kawalerię: zwykłych jeźdźców, ciężką kawalerię, paladynów i ułanów.",
};
