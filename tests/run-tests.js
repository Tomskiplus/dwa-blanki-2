// =====================================================
//  TESTY ZASAD GRY
//  Uruchom w terminalu:  node tests/run-tests.js
//  Każdy test sprawdza jedną zasadę. ✅ = działa, ❌ = coś zepsuliśmy.
// =====================================================

const fs = require("fs");
const path = require("path");
const vm = require("vm");

// Wczytujemy pliki gry tak, jakby przeglądarka wczytała je tagiem <script>
function loadGameFile(fileName) {
  const code = fs.readFileSync(path.join(__dirname, "..", fileName), "utf8");
  vm.runInThisContext(code, { filename: fileName });
}
loadGameFile("data.js");
loadGameFile("rules.js");
loadGameFile("bot.js");
loadGameFile("chat-filter.js");
loadGameFile("drawings.js");   // tylko po to, żeby sprawdzić, że każda jednostka ma rysunek
loadGameFile("sound.js");      // dźwięki: same dane i przepisy (bez przeglądarki nic nie gra)
loadGameFile("animations.js"); // style animacji ataku (bez rysowania - tylko dane)
loadGameFile("art.js");        // lista namalowanych ilustracji
loadGameFile("art-motion.js"); // gdzie na ilustracjach wieje wiatr (dane)
loadGameFile("art-anim.js");   // gotowe animacje ilustracji (robi je tools/convert-anim.js)
loadGameFile("descriptions.js"); // opisy jednostek i budynków pod powiększonym obrazkiem
loadGameFile("preload.js");     // ekran ładowania: lista plików do wczytania z góry

// --- Mini-tester ---
let passed = 0;
let failed = 0;

// Sprawdza jeden warunek i wypisuje wynik
function check(name, condition) {
  if (condition) {
    passed++;
    console.log("✅ " + name);
  } else {
    failed++;
    console.log("❌ " + name);
  }
}

// Pomocnicze: zwraca wszystkie obiekty danego gracza danego typu
function objectsOf(game, owner, type) {
  return game.objects.filter(o => o.owner === owner && o.type === type);
}

// =====================================================
//  ETAP 1: Start gry
// =====================================================

{
  const game = createGame(2, "mala");
  check("Gra dla 2 graczy ma 2 graczy", game.players.length === 2);
  check("Mała plansza ma 20×15 kratek", game.cols === 20 && game.rows === 15);
  check("Gracz 0 ma 1 ratusz", objectsOf(game, 0, "ratusz").length === 1);
  check("Gracz 0 ma 2 chłopów", objectsOf(game, 0, "chlop").length === 2);
  check("Ratusz ma 6 kratek (2×2 + dach)", objectsOf(game, 0, "ratusz")[0].cells.length === 6);
  check("Ratusz ma 12 życia (2 za kratkę)", objectsOf(game, 0, "ratusz")[0].hp === 12);
  check("Gra zaczyna się od gracza 0, tura 1", game.current === 0 && game.turn === 1);
  check("Na start jest 8 punktów budowy", game.buildPoints === 8);
}

{
  // Kraje: 17 kolorów, wybór kraju, powtórzony kraj dostaje numer gracza
  check("Jest 17 krajów", COUNTRIES.length === 17);
  const byDefault = createGame(3, "mala");
  check("Bez wyboru kraje są po kolei: czerwony, ciemnopomarańczowy, pomarańczowy",
    byDefault.players.map(p => p.country).join(",") === "czerwony,ciemnopomaranczowy,pomaranczowy");
  check("Bez powtórzeń nazwa bez numeru i bez cyfr", byDefault.players[0].colorName === "Czerwony" && !byDefault.players[0].showNumber);

  const chosen = createGame(3, "mala", [9, 0, 9]);  // granatowy, czerwony, granatowy
  check("Gracz dostaje wybrany kraj i jego kolor", chosen.players[0].country === "granatowy" && chosen.players[0].color === COUNTRIES[9].color);
  check("Powtórzony kraj: nazwa z numerem gracza (Granatowy 1, Granatowy 3)",
    chosen.players[0].colorName === "Granatowy 1" && chosen.players[2].colorName === "Granatowy 3");
  check("Powtórzony kraj: cyfry na obiektach, a inny kraj bez cyfr",
    chosen.players[0].showNumber && chosen.players[2].showNumber && !chosen.players[1].showNumber && chosen.players[1].colorName === "Czerwony");
}

{
  // Chłopi muszą stać tuż obok swojego ratusza
  const game = createGame(8, "srednia");
  let allNextToTownHall = true;
  for (let p = 0; p < 8; p++) {
    const townHall = objectsOf(game, p, "ratusz")[0];
    for (const peasant of objectsOf(game, p, "chlop")) {
      if (distance(peasant.cells, townHall.cells) !== 1) allNextToTownHall = false;
    }
  }
  check("Chłopi stoją tuż obok swojego ratusza", allNextToTownHall);
}

// Dla każdej liczby graczy i każdego rozmiaru: nic nie nachodzi na siebie i nic nie wychodzi poza planszę
for (const sizeKey of Object.keys(BOARD_SIZES)) {
  for (let count = MIN_PLAYERS; count <= MAX_PLAYERS; count++) {
    const game = createGame(count, sizeKey);
    const taken = new Set();
    let ok = true;
    for (const obj of game.objects) {
      for (const cell of obj.cells) {
        const key = cell.x + "," + cell.y;
        if (taken.has(key) || !isInsideBoard(game, cell.x, cell.y)) ok = false;
        taken.add(key);
      }
    }
    check(count + " graczy, plansza " + sizeKey + ": nic nie nachodzi i nie wychodzi poza planszę", ok);
  }
}

// =====================================================
//  Pomocnicze klocki
// =====================================================

{
  // Obrót: pionowy prostokąt 1×2 po obrocie staje się poziomy 2×1
  const cells = shapeCells([[0, 0], [0, 1]], 5, 5, 1);
  const xs = cells.map(c => c.x).sort();
  check("Obrót 1×2 daje kratki obok siebie w poziomie", cells.length === 2 && xs[0] === 5 && xs[1] === 6 && cells[0].y === 5);

  check("Odległość po skosie: (0,0) do (3,4) = 4", distance([{ x: 0, y: 0 }], [{ x: 3, y: 4 }]) === 4);
  check("Kratki stykające się rogiem mają odległość 1", distance([{ x: 0, y: 0 }], [{ x: 1, y: 1 }]) === 1);
}

// =====================================================
//  ETAP 2: Budowanie, rekrutacja i tury
//  Gracz 0 na małej planszy: ratusz (2,2)-(3,4), chłopi na (2,5) i (3,5)
// =====================================================

// Pomocnicze: kratki budynku typu "key" postawionego na (x, y)
function buildingCells(key, x, y, rotation) {
  return shapeCells(BUILDING_TYPES[key].shape, x, y, rotation || 0);
}

{
  const game = createGame(2, "mala");
  const result = placeBuilding(game, "koszary", buildingCells("koszary", 2, 6));
  check("Koszary (9 kratek) da się postawić za 8 punktów + bonus", result.ok);
  check("Po koszarach zostaje 0 punktów i 0 bonusu", game.buildPoints === 0 && game.barracksBonus === 0);
  check("Koszary mają 18 życia", objectsOf(game, 0, "koszary")[0].hp === 18);
}

{
  const game = createGame(2, "mala");
  game.players[0].era = 3;  // stajnia jest od ery 3
  const stable = placeBuilding(game, "stajnia", buildingCells("stajnia", 4, 5));
  check("Stajnię (6 kratek) da się postawić obok chłopa", stable.ok && game.buildPoints === 2);
  const barracks = placeBuilding(game, "koszary", buildingCells("koszary", 2, 9));
  check("Po stajni nie starczy punktów na koszary", !barracks.ok);
}

{
  // Strzelnica ma 5 kratek. Przy 4 punktach + bonusie NIE wolno (bonus jest tylko na koszary)
  const game = createGame(2, "mala");
  game.players[0].era = 2;  // strzelnica jest od ery 2
  game.buildPoints = 4;
  check("Bonus koszar nie działa na inne budynki", !canPlaceBuilding(game, "strzelnica", buildingCells("strzelnica", 2, 6, 1)).ok);
  game.buildPoints = 5;
  check("Przy 5 punktach strzelnica już wchodzi", canPlaceBuilding(game, "strzelnica", buildingCells("strzelnica", 2, 6, 1)).ok);
}

{
  const game = createGame(2, "mala");
  game.players[0].era = MAX_ERA;  // wszystkie budynki dostępne - sprawdzamy TYLKO miejsce
  check("Budynek daleko od chłopa - nie wolno", !canPlaceBuilding(game, "stajnia", buildingCells("stajnia", 10, 7)).ok);
  check("Budynek na chłopie - nie wolno", !canPlaceBuilding(game, "koszary", buildingCells("koszary", 2, 5)).ok);
  check("Budynek poza planszą - nie wolno", !canPlaceBuilding(game, "stajnia", buildingCells("stajnia", -1, 5)).ok);
  game.players[0].era = 1;
  check("Drugiego ratusza nie da się zbudować w erze 1", !canPlaceBuilding(game, "ratusz", buildingCells("ratusz", 4, 5)).ok);
  game.players[0].era = MAX_ERA;
  check("W erze 4 drugi ratusz da się zbudować", canPlaceBuilding(game, "ratusz", buildingCells("ratusz", 4, 5)).ok);
  check("Budynek obok chłopa WROGA - nie wolno", !canPlaceBuilding(game, "stajnia", buildingCells("stajnia", 14, 7)).ok);

  // Obrócona strzelnica (litera L) też pasuje obok chłopa
  check("Obrócona strzelnica obok chłopa - wolno", canPlaceBuilding(game, "strzelnica", buildingCells("strzelnica", 2, 6, 1)).ok);
}

{
  const game = createGame(2, "mala");
  placeBuilding(game, "koszary", buildingCells("koszary", 2, 6));
  const barracks = objectsOf(game, 0, "koszary")[0];
  game.buildPoints = 20; // w teście dajemy sobie dużo punktów

  const options = getRecruitOptions(game, barracks);
  check("Koszary w erze 1 robią: piechur i włócznik", options.length === 2 && options.includes("piechur") && options.includes("wlocznik"));

  const soldier = placeUnit(game, "piechur", barracks, shapeCells(UNIT_TYPES.piechur.shape, 5, 6, 0));
  check("Piechur obok koszar - wolno", soldier.ok && game.buildPoints === 18);
  const newSoldier = objectsOf(game, 0, "piechur")[0];
  check("Nowy piechur jest oznaczony jako nowy", newSoldier.isNew === true);

  check("Piechur daleko od koszar - nie wolno", !canPlaceUnit(game, "piechur", barracks, shapeCells(UNIT_TYPES.piechur.shape, 10, 10, 0)).ok);
  check("Pikinier (era 2) w erze 1 - nie wolno", !canPlaceUnit(game, "pikinier", barracks, shapeCells(UNIT_TYPES.pikinier.shape, 6, 6, 0)).ok);
  check("Koszary nie robią łuczników", !canPlaceUnit(game, "lucznik", barracks, [{ x: 6, y: 6 }]).ok);

  const townHall = objectsOf(game, 0, "ratusz")[0];
  check("Ratusz robi chłopów", placeUnit(game, "chlop", townHall, [{ x: 4, y: 2 }]).ok);

  // Tury
  endTurn(game);
  check("Po końcu tury gra gracz 1", game.current === 1 && game.turn === 1);
  check("Nowy gracz ma 8 punktów i bonus", game.buildPoints === 8 && game.barracksBonus === 1);
  endTurn(game);
  check("Po turze gracza 1 znowu gracz 0 i tura 2", game.current === 0 && game.turn === 2);
  check("Na początku swojej tury piechur nie jest już nowy", newSoldier.isNew === false);
}

{
  // Gracz, który odpadł, jest pomijany
  const game = createGame(3, "mala");
  game.players[1].alive = false;
  endTurn(game);
  check("Gracz, który odpadł, jest pomijany w turach", game.current === 2);
}

// =====================================================
//  ETAP 3: Ruch oddziałów
//  Gracz 0 na małej planszy: ratusz (2,2)-(3,4), chłopi na (2,5) i (3,5)
// =====================================================

// Pomocnicze: pierwsza jednostka gracza 0 danego typu
function firstUnit(game, type) {
  return objectsOf(game, 0, type)[0];
}

{
  // Każda jednostka chodzi sama; oddział robi się ramką (formSquads)
  const game = createGame(2, "mala");
  const [p1, p2] = objectsOf(game, 0, "chlop");
  check("Stykający się chłopi bez ramki chodzą osobno", getSquadOfUnit(game, p1).unitIds.length === 1);

  const groups = formSquads(game, [p1.id, p2.id]);
  check("Ramka: dwaj stykający się chłopi to 1 oddział", groups.length === 1 && getSquadOfUnit(game, p1).unitIds.length === 2);

  // Jednostki stykające się tylko rogiem też tworzą oddział; daleka jednostka to osobna grupa
  const corner = addUnit(game, "piechur", 0, [{ x: 4, y: 6 }, { x: 4, y: 7 }]);  // dotyka chłopa (3,5) rogiem
  const far = addUnit(game, "lucznik", 0, [{ x: 10, y: 10 }]);
  const groups2 = formSquads(game, [p1.id, p2.id, corner.id, far.id]);
  check("Ramka: jednostka stykająca się rogiem dołącza do oddziału", getSquadOfUnit(game, p1).unitIds.length === 3);
  check("Ramka: jednostka daleko od innych to osobna grupa", groups2.length === 2 && getSquadOfUnit(game, far).unitIds.length === 1);

  const newOne = addUnit(game, "lucznik", 0, [{ x: 11, y: 10 }]);  // stoi obok "far"
  newOne.isNew = true;
  formSquads(game, [far.id, newOne.id]);
  check("Nowa jednostka nie wchodzi do oddziału", getSquadOfUnit(game, far).unitIds.length === 1 && getSquadOfUnit(game, newOne) === null);
  check("Nowa jednostka nie może się ruszyć", !moveSquad(game, newOne, 1, 0).ok);

  // Nowa ramka zabiera jednostkę ze starego oddziału
  formSquads(game, [p1.id]);
  check("Jednostka z nowej ramki wychodzi ze starego oddziału", getSquadOfUnit(game, p1).unitIds.length === 1 && getSquadOfUnit(game, p2).unitIds.length === 2);
}

{
  const game = createGame(2, "mala");
  game.buildPoints = 2;  // jakby gracz wydał 6 punktów na budowanie
  const [peasant, other] = objectsOf(game, 0, "chlop");
  check("Zasięg = 5 darmowych kroków + 2 punkty budowy = 7", getSquadOfUnit(game, peasant).points === 7);

  const moves = getReachableMoves(game, getSquadOfUnit(game, peasant));
  check("Krok po skosie kosztuje 1 punkt", moves.get("1,1") === 1);
  check("Jednostka nie wejdzie na ratusz (krok w górę zablokowany)", !moves.has("0,-1"));
  check("Jednostka dojdzie 7 pól w dół, ale nie 8", moves.has("0,7") && !moves.has("0,8"));

  check("Nieudany ruch nic nie zabiera", !moveSquad(game, peasant, 0, 9).ok && game.buildPoints === 2 && peasant.freeSteps === 5);

  const result = moveSquad(game, peasant, 0, 3);
  check("Ruch o 3 pola w dół się udaje", result.ok);
  check("Rusza się tylko kliknięty chłop (bez ramki)", peasant.cells[0].y === 8 && other.cells[0].y === 5);
  check("3 kroki z darmowych: punkty budowy dalej 2", game.buildPoints === 2 && peasant.freeSteps === 2);
  check("Zostało 4 zasięgu (2 darmowe + 2 budowy)", getSquadOfUnit(game, peasant).points === 4);
  check("Po ruchu dalej można budować", canPlaceBuilding(game, "palisada", [{ x: 2, y: 9 }]).ok);
}

{
  // Przykład z zasad: 8 punktów budowy, łucznik idzie 7 pól -> zostaje 6, inny ma zasięg 5 + 6
  const game = createGame(2, "mala");
  const a = addUnit(game, "lucznik", 0, [{ x: 10, y: 0 }]);
  const b = addUnit(game, "lucznik", 0, [{ x: 14, y: 0 }]);
  check("Ruch o 7 pól się udaje", moveSquad(game, a, 0, 7).ok);
  check("Ruch dalej niż 5 zabrał 2 punkty budowy (zostało 6)", game.buildPoints === 6 && a.freeSteps === 0);
  check("Inny łucznik ma teraz zasięg 5 + 6 = 11", getSquadOfUnit(game, b).points === 11);
  check("Po ruchu da się zrobić jednostkę za resztę punktów", canPlaceUnit(game, "chlop", objectsOf(game, 0, "ratusz")[0], [{ x: 4, y: 2 }]).ok);

  // Wszystkie punkty budowy na ruch - bonus koszar zostaje i nie liczy się do ruchu
  check("Łucznik idzie jeszcze 6 pól (same punkty budowy)", moveSquad(game, a, 0, 6).ok && game.buildPoints === 0);
  check("Bonus koszar zostaje po ruchu", game.barracksBonus === 1);
  check("Bonus koszar nie dodaje ruchu: drugi łucznik ma tylko 5", getSquadOfUnit(game, b).points === 5);
}

{
  // Oddział z jednostek z różną liczbą darmowych kroków idzie tyle, ile najsłabsza
  const game = createGame(2, "mala");
  const a = addUnit(game, "lucznik", 0, [{ x: 10, y: 0 }]);
  const b = addUnit(game, "lucznik", 0, [{ x: 13, y: 0 }]);
  moveSquad(game, b, -2, 0);  // b staje na (11,0) obok a i ma już tylko 3 darmowe kroki
  formSquads(game, [a.id, b.id]);
  const squad = getSquadOfUnit(game, a);
  check("Oddział: zasięg = darmowe kroki najsłabszego (3) + punkty budowy (8)", squad.unitIds.length === 2 && squad.points === 11);
  check("Oddział rusza się razem o 5 pól", moveSquad(game, a, 0, 5).ok && a.cells[0].y === 5 && b.cells[0].y === 5);
  check("Za oddział płaci się 1 punkt na krok (2 kroki ponad darmowe = 2 punkty)", game.buildPoints === 6);
  check("Każdej jednostce odjęto przebytą drogę", a.freeSteps === 0 && b.freeSteps === 0);

  // Nowa tura: oddział z ramki znika, darmowe kroki wracają
  endTurn(game);
  endTurn(game);
  check("W nowej turze oddział z ramki znika", game.squads.length === 0 && getSquadOfUnit(game, a).unitIds.length === 1);
  check("W nowej turze darmowe kroki wracają do 5", a.freeSteps === 5 && b.freeSteps === 5);
}

{
  // Licznik ruchu w karcie jednostki: "zostało/razem (+punkty budowy)", np. 3/5 (+8)
  const game = createGame(2, "mala");
  const [peasant] = objectsOf(game, 0, "chlop");
  const fresh = getMoveCounter(game, peasant);
  check("Licznik ruchu: świeża jednostka ma 5/5 (+8)",
    fresh.left === 5 && fresh.total === 5 && fresh.extra === 8 && !fresh.unlimited);

  moveSquad(game, peasant, 0, 2);
  const moved = getMoveCounter(game, peasant);
  check("Licznik ruchu: po ruchu o 2 pola 3/5 (+8)", moved.left === 3 && moved.total === 5 && moved.extra === 8);

  game.buildPoints -= 4;   // jakby gracz postawił budynek za 4
  const built = getMoveCounter(game, peasant);
  check("Licznik ruchu: budowanie zmniejsza tylko nawias (3/5 (+4))", built.left === 3 && built.extra === 4);

  // Oddział: liczy się jednostka z najmniejszą liczbą darmowych kroków
  const a = addUnit(game, "lucznik", 0, [{ x: 10, y: 0 }]);
  const b = addUnit(game, "lucznik", 0, [{ x: 13, y: 0 }]);
  moveSquad(game, b, -2, 0);   // b ma już tylko 3 darmowe kroki i stoi obok a
  formSquads(game, [a.id, b.id]);
  check("Licznik ruchu: oddział pokazuje kroki najsłabszego (3/5)",
    getMoveCounter(game, a).left === 3 && getMoveCounter(game, a).total === 5);

  // Nowa jednostka jeszcze się nie rusza - licznika nie ma
  const newOne = addUnit(game, "lucznik", 0, [{ x: 16, y: 10 }]);
  newOne.isNew = true;
  check("Licznik ruchu: nowa jednostka nie ma licznika (null)", getMoveCounter(game, newOne) === null);

  // Pancerz łuskowy: 7 darmowych kroków na turę
  game.players[0].research.pancerzLuskowy = true;
  check("Licznik ruchu: z Pancerzem łuskowym razem jest 7", getMoveCounter(game, peasant).total === 7);
}

{
  // Licznik ruchu żaby: ruch "bez końca"
  const game = createGame(2, "mala");
  const frog = useCheatCode(game, "ILLfroggy");
  endTurn(game);
  endTurn(game);   // znowu tura gracza 0 - żaba już nie jest nowa
  check("Licznik ruchu: żaba ma ruch bez końca (∞)", getMoveCounter(game, frog.unit).unlimited === true);
}

{
  // Nowa jednostka obok własnej jednostki, która stoi przy budynku
  const game = createGame(2, "mala");
  placeBuilding(game, "koszary", buildingCells("koszary", 2, 6));  // koszary (2..4, 6..8)
  const barracks = objectsOf(game, 0, "koszary")[0];
  game.buildPoints = 20;
  const pikeShape = UNIT_TYPES.piechur.shape;
  check("Piechur obok koszar - wolno", placeUnit(game, "piechur", barracks, shapeCells(pikeShape, 5, 6, 0)).ok);
  check("Piechur obok NOWEGO piechura przy koszarach - wolno", canPlaceUnit(game, "piechur", barracks, shapeCells(pikeShape, 6, 6, 0)).ok);
  check("Obok piechura przy koszarach rogiem - wolno", canPlaceUnit(game, "piechur", barracks, shapeCells(pikeShape, 6, 8, 0)).ok);
  placeUnit(game, "piechur", barracks, shapeCells(pikeShape, 6, 6, 0));
  check("O dwie jednostki dalej - nie wolno (bez łańcuszka)", !canPlaceUnit(game, "piechur", barracks, shapeCells(pikeShape, 7, 6, 0)).ok);
  addUnit(game, "lucznik", 1, [{ x: 2, y: 9 }]);  // jednostka WROGA przy koszarach
  check("Obok jednostki wroga przy budynku - nie wolno", !canPlaceUnit(game, "piechur", barracks, shapeCells(pikeShape, 2, 10, 0)).ok);
}

{
  // Jednostka zamknięta w rogu planszy nie ma dokąd iść
  const game = createGame(2, "mala");
  const trapped = addUnit(game, "lucznik", 0, [{ x: 0, y: 0 }]);
  addUnit(game, "lucznik", 1, [{ x: 1, y: 0 }]);
  addUnit(game, "lucznik", 1, [{ x: 0, y: 1 }]);
  addUnit(game, "lucznik", 1, [{ x: 1, y: 1 }]);
  check("Zablokowana jednostka nie ma żadnego ruchu", getReachableMoves(game, getSquadOfUnit(game, trapped)).size === 0);
}

{
  // Oddział omija przeszkodę: ściana wroga między (5,0) a (5,8), przejście tylko dołem
  const game = createGame(2, "mala");
  const walker = addUnit(game, "lucznik", 0, [{ x: 4, y: 0 }]);
  for (let y = 0; y <= 8; y++) addUnit(game, "lucznik", 1, [{ x: 5, y: y }]);
  const moves = getReachableMoves(game, { unitIds: [walker.id], points: 20 });
  check("Przez ścianę nie da się przejść - trzeba ją obejść", moves.get("2,0") > 2);
}

{
  // Zetknięcie się nie robi oddziału - ani teraz, ani w następnej turze
  const game = createGame(2, "mala");
  const a = addUnit(game, "lucznik", 0, [{ x: 10, y: 0 }]);
  const b = addUnit(game, "lucznik", 0, [{ x: 14, y: 0 }]);
  moveSquad(game, a, 3, 0);  // a staje na (13,0) i dotyka b
  check("Zetknięte jednostki dalej chodzą osobno", getSquadOfUnit(game, a).unitIds.length === 1);
  endTurn(game);
  endTurn(game);
  check("W następnej turze też osobno (bez ramki)", !getSquadOfUnit(game, a).unitIds.includes(b.id));
}

// =====================================================
//  ETAP 4: Walka i wygrana
// =====================================================

{
  const game = createGame(2, "mala");
  const archer = addUnit(game, "lucznik", 0, [{ x: 8, y: 2 }]);
  const near = addUnit(game, "piechur", 1, [{ x: 12, y: 6 }, { x: 12, y: 7 }]);  // 4 w prawo i 4 w dół
  const far = addUnit(game, "piechur", 1, [{ x: 13, y: 2 }, { x: 13, y: 3 }]);   // 5 w prawo
  const targets = getAttackTargets(game, archer);
  check("Łucznik (zasięg 4) trafia wroga 4 pola po skosie", targets.includes(near));
  check("Łucznik nie trafia wroga 5 pól dalej", !targets.includes(far));

  const result = attack(game, archer, near);
  check("Atak łucznika zadaje 1 obrażenie", result.ok && near.hp === 2);
  check("Drugi atak w tej samej turze - nie wolno", !attack(game, archer, near).ok);
  check("Po ataku dalej można budować", canPlaceBuilding(game, "palisada", [{ x: 2, y: 6 }]).ok);
}

{
  const game = createGame(2, "mala");
  const spear = addUnit(game, "wlocznik", 0, [{ x: 8, y: 2 }, { x: 8, y: 3 }]);
  const horse = addUnit(game, "kawaleria1", 1, shapeCells(UNIT_TYPES.kawaleria1.shape, 9, 3, 0));
  attack(game, spear, horse);
  check("Włócznik zadaje kawalerii 1 + 3 = 4 obrażenia", horse.hp === 1);

  const peasant = objectsOf(game, 0, "chlop")[0];
  check("Chłop (atak 0) nie ma celów", getAttackTargets(game, peasant).length === 0);

  const fresh = addUnit(game, "piechur", 0, [{ x: 10, y: 2 }, { x: 10, y: 3 }]);
  fresh.isNew = true;
  check("Nowa jednostka nie może atakować", !attack(game, fresh, horse).ok);
}

{
  // Atak na budynek
  const game = createGame(2, "mala");
  addBuilding(game, "koszary", 1, buildingCells("koszary", 10, 2));
  const barracks = objectsOf(game, 1, "koszary")[0];
  const soldier = addUnit(game, "piechur", 0, [{ x: 9, y: 2 }, { x: 9, y: 3 }]);
  attack(game, soldier, barracks);
  check("Piechur zabiera koszarom 1 z 18 życia", barracks.hp === 17);
}

{
  // Zniszczenie ostatniej jednostki wroga = wygrana
  const game = createGame(2, "mala");
  game.objects = game.objects.filter(obj => !(obj.owner === 1 && obj.kind === "unit"));  // wróg traci chłopów
  const lastEnemy = addUnit(game, "chlop", 1, [{ x: 10, y: 5 }]);
  const soldier = addUnit(game, "piechur", 0, [{ x: 9, y: 5 }, { x: 9, y: 6 }]);
  const result = attack(game, soldier, lastEnemy);
  check("Chłop z 1 życiem ginie od jednego ciosu", result.destroyed && !game.objects.includes(lastEnemy));
  check("Gracz bez jednostek odpada", game.players[1].alive === false);
  check("Ostatni gracz w grze wygrywa", game.winner === 0);
  check("Ratusz gracza, który odpadł, zostaje na planszy", objectsOf(game, 1, "ratusz").length === 1);
}

{
  // 3 graczy: gracz 1 odpada, gra toczy się dalej i pomija go w turach
  const game = createGame(3, "mala");
  game.objects = game.objects.filter(obj => !(obj.owner === 1 && obj.kind === "unit"));
  const lastEnemy = addUnit(game, "chlop", 1, [{ x: 10, y: 5 }]);
  const soldier = addUnit(game, "piechur", 0, [{ x: 9, y: 5 }, { x: 9, y: 6 }]);
  attack(game, soldier, lastEnemy);
  check("Przy 3 graczach jeden odpada, ale nikt jeszcze nie wygrał", game.players[1].alive === false && game.winner === null);
  endTurn(game);
  check("Po turze gracza 0 gra gracz 2 (gracz 1 pominięty)", game.current === 2);
}

// =====================================================
//  ZMIANA "wygląd jednostek": kształty, dostępność, obrót
// =====================================================

{
  check("Słoń ma 7 kratek", UNIT_TYPES.slon.shape.length === 7);
  check("Ułan zajmuje 3 kratki (litera L)", UNIT_TYPES.ulan.shape.length === 3);
  const gamma = UNIT_TYPES.kawaleria1.shape.map(([x, y]) => x + "," + y).sort().join(" ");
  check("Kawaleria (1) to litera Γ", gamma === "0,0 0,1 1,0");

  const game = createGame(2, "mala");
  addBuilding(game, "strzelnica", 0, buildingCells("strzelnica", 10, 2));
  addBuilding(game, "stajnia", 0, buildingCells("stajnia", 14, 2));
  const range = objectsOf(game, 0, "strzelnica")[0];
  const stable = objectsOf(game, 0, "stajnia")[0];
  game.players[0].era = 2;
  check("Strzelnica w erze 2 robi: łucznika i oszczepnika", getRecruitOptions(game, range).sort().join(",") === "lucznik,oszczepnik");
  game.players[0].era = 3;
  check("Strzelnica w erze 3 (bez ulepszeń) robi: łucznika, oszczepnika i słonia",
    getRecruitOptions(game, range).sort().join(",") === "lucznik,oszczepnik,slon");
  check("Stajnia w erze 3 robi: kawalerię (1) i (2)", getRecruitOptions(game, stable).sort().join(",") === "kawaleria1,kawaleria2");
  check("Ułan (era 4) w erze 3 jest jeszcze niedostępny", !isUnitAvailable(game, "ulan", 0));

  // Ułan postawiony z obrotem 1 pamięta ten obrót
  game.players[0].era = 4;
  game.buildPoints = 20;
  const cells = shapeCells(UNIT_TYPES.ulan.shape, 16, 2, 1);
  const result = placeUnit(game, "ulan", stable, cells, 1);
  check("Ułan obok stajni - wolno", result.ok);
  check("Postawiona jednostka pamięta obrót", objectsOf(game, 0, "ulan")[0].rotation === 1);
  check("Jednostka bez podanego obrotu ma obrót 0", objectsOf(game, 0, "chlop")[0].rotation === 0);
}

// =====================================================
//  ZMIANA "ery"
//  Gracz 0 na małej planszy: ratusz (2,2)-(3,4), chłopi na (2,5) i (3,5)
// =====================================================

{
  const game = createGame(2, "mala");
  check("Na start gracz jest w erze 1 (era mroku)", game.players[0].era === 1 && ERA_NAMES[1] === "era mroku");
  check("Strzelnica w erze 1 - nie wolno", !canPlaceBuilding(game, "strzelnica", buildingCells("strzelnica", 2, 6, 1)).ok);
  check("Wymagania ery 1: koszary, dom, palisada, brama drewniana",
    getEraRequirements(game, 0).sort().join(",") === "bramaDrewniana,dom,koszary,palisada");

  const noBarracks = canAdvanceEra(game);
  check("Bez koszar nie można przejść do ery 2", !noBarracks.ok && noBarracks.missing.includes("koszary"));

  // Koszary WROGA się nie liczą
  addBuilding(game, "koszary", 1, buildingCells("koszary", 10, 6));
  check("Koszary wroga nie wystarczą", !canAdvanceEra(game).ok);

  placeBuilding(game, "koszary", buildingCells("koszary", 2, 6));
  check("Same koszary to za mało", !canAdvanceEra(game).ok);
  // Pozostałe budynki ery 1 stawiamy "na skróty" (addBuilding nie sprawdza zasad)
  addBuilding(game, "dom", 0, buildingCells("dom", 0, 10));
  addBuilding(game, "palisada", 0, [{ x: 0, y: 13 }]);
  addBuilding(game, "bramaDrewniana", 0, buildingCells("bramaDrewniana", 6, 10));
  const result = advanceEra(game);
  check("Ze wszystkimi budynkami ery 1 gracz przechodzi do ery 2", result.ok && game.players[0].era === 2);
  check("Po przejściu do ery tura się kończy", game.current === 1);
  check("Przeciwnik zostaje w erze 1", game.players[1].era === 1);

  endTurn(game);  // znowu gracz 0, era 2
  check("Wymagania ery 2: strzelnica, mur, brama kamienna, wieża drewniana",
    getEraRequirements(game, 0).sort().join(",") === "bramaKamienna,mur,strzelnica,wiezaDrewniana");
  check("W erze 2 strzelnica obok chłopa - wolno", canPlaceBuilding(game, "strzelnica", buildingCells("strzelnica", 4, 3, 1)).ok);
  check("W erze 2 bez strzelnicy nie można dalej", !canAdvanceEra(game).ok);

  game.players[0].era = MAX_ERA;
  const last = canAdvanceEra(game);
  check("Z ery 4 (imperiów) nie można dalej", !last.ok && last.reason === "To już ostatnia era.");
}

// =====================================================
//  ZMIANA "tekstury-poprawki": małe części są darmowe
// =====================================================

{
  check("Włócznik zajmuje 2 kratki, ale kosztuje 1 (daszek darmowy)", UNIT_TYPES.wlocznik.shape.length === 2 && unitCost("wlocznik") === 1);
  check("Wojownik orłów zajmuje 4 kratki, ale kosztuje 3 (grot darmowy)", UNIT_TYPES.wojownikOrlow.shape.length === 4 && unitCost("wojownikOrlow") === 3);
  check("Ułan kosztuje 3", unitCost("ulan") === 3);
  check("Piechur kosztuje 2 (bez darmowych części)", unitCost("piechur") === 2);

  const game = createGame(2, "mala");
  placeBuilding(game, "koszary", buildingCells("koszary", 2, 6));
  const barracks = objectsOf(game, 0, "koszary")[0];
  game.buildPoints = 5;
  const result = placeUnit(game, "wlocznik", barracks, shapeCells(UNIT_TYPES.wlocznik.shape, 5, 6, 0), 0);
  check("Postawienie włócznika zabiera 1 punkt", result.ok && game.buildPoints === 4);
  check("Daszek włócznika zajmuje pole (nikt tam nie stanie)", getObjectAt(game, 5, 6) !== null);

  game.buildPoints = 0;
  check("Przy 0 punktach włócznika nie da się postawić", !canPlaceUnit(game, "wlocznik", barracks, shapeCells(UNIT_TYPES.wlocznik.shape, 5, 8, 0)).ok);
}

// =====================================================
//  ZMIANA "zamek-i-mury"
//  Gracz 0 na małej planszy: ratusz (2,2)-(3,4), chłopi na (2,5) i (3,5)
// =====================================================

{
  // Palisada i mur: przedłużanie
  const game = createGame(2, "mala");
  check("Palisada obok chłopa - wolno", placeBuilding(game, "palisada", [{ x: 4, y: 6 }]).ok);
  check("Palisada ma 1 życia, kosztuje 1", objectsOf(game, 0, "palisada")[0].hp === 1 && game.buildPoints === 7);
  check("Palisada dalej, ale bokiem przy palisadzie - wolno (przedłużanie)", placeBuilding(game, "palisada", [{ x: 5, y: 6 }]).ok);
  check("Palisada po skosie (rogiem) przy palisadzie - też wolno", canPlaceBuilding(game, "palisada", [{ x: 6, y: 7 }]).ok);
  check("Dom przy samej palisadzie (bez chłopa) - nie wolno", !canPlaceBuilding(game, "dom", buildingCells("dom", 6, 5)).ok);
  check("Mur w erze 1 - nie wolno", !canPlaceBuilding(game, "mur", [{ x: 6, y: 6 }]).ok);
  game.players[0].era = 2;
  check("Mur w erze 2 przy palisadzie - wolno", placeBuilding(game, "mur", [{ x: 6, y: 6 }]).ok);
  check("Mur ma 4 życia", objectsOf(game, 0, "mur")[0].hp === 4);
}

{
  // Ukośny mur: nie da się przecisnąć po skosie między dwoma kawałkami stykającymi się rogami
  //   (10,5)=mur   (11,5)=cel
  //   (10,6)=start (11,6)=mur
  const game = createGame(2, "mala");
  const walker = addUnit(game, "lucznik", 0, [{ x: 10, y: 6 }]);
  const squad = { unitIds: [walker.id], points: 1 };
  check("Bez muru krok po skosie w górę-prawo jest możliwy", getReachableMoves(game, squad).has("1,-1"));
  addBuilding(game, "palisada", 1, [{ x: 10, y: 5 }]);
  addBuilding(game, "palisada", 1, [{ x: 11, y: 6 }]);
  check("Przez ukośną palisadę nie da się przejść po skosie", !getReachableMoves(game, squad).has("1,-1"));
  check("Ale w inne strony dalej można iść", getReachableMoves(game, squad).has("-1,0"));
}

{
  // Brama przepuszcza swoich, a wrogów nie
  const game = createGame(2, "mala");
  addBuilding(game, "bramaDrewniana", 0, buildingCells("bramaDrewniana", 8, 8));   // (8,8)-(9,9)
  const mine = addUnit(game, "lucznik", 0, [{ x: 7, y: 8 }]);
  const enemy = addUnit(game, "lucznik", 1, [{ x: 10, y: 9 }]);
  const myMoves = getReachableMoves(game, getSquadOfUnit(game, mine));
  check("Moja jednostka może wejść do mojej bramy", myMoves.has("1,0"));
  check("Moja jednostka może przejść przez moją bramę", myMoves.has("3,0"));
  moveSquad(game, mine, 1, 0);
  check("Klik w bramę, w której stoi jednostka, trafia w jednostkę", getObjectAt(game, 8, 8) === mine);

  endTurn(game);  // tura wroga
  const enemyMoves = getReachableMoves(game, getSquadOfUnit(game, enemy));
  check("Wróg nie wejdzie do mojej bramy", !enemyMoves.has("-1,0") && !enemyMoves.has("-1,-1"));
}

{
  // Wieża strzela raz na turę
  const game = createGame(2, "mala");
  const tower = addBuilding(game, "wiezaDrewniana", 0, buildingCells("wiezaDrewniana", 10, 2));  // (10,2)-(10,4)
  const near = addUnit(game, "piechur", 1, [{ x: 14, y: 4 }, { x: 14, y: 5 }]);
  const far = addUnit(game, "piechur", 1, [{ x: 15, y: 0 }, { x: 15, y: 1 }]);
  check("Wieża drewniana ma 6 życia (3 kratki × 2)", tower.hp === 6);
  const targets = getAttackTargets(game, tower);
  check("Wieża (zasięg 4) trafia wroga 4 pola dalej, ale nie 5", targets.includes(near) && !targets.includes(far));
  check("Strzał wieży zadaje 1 obrażenie", attack(game, tower, near).ok && near.hp === 2);
  check("Drugi strzał wieży w tej turze - nie wolno", !attack(game, tower, near).ok);
  endTurn(game);
  endTurn(game);
  check("W następnej turze wieża znowu strzela", attack(game, tower, near).ok);
}

{
  // Zamek: budowa w 2 tury
  const game = createGame(2, "mala");
  game.players[0].era = 3;
  const cells = buildingCells("zamek", 2, 6);
  check("Zamek ma 10 pól", cells.length === 10);
  check("Zamek obok chłopa - wolno, mimo że kosztuje 10 (a jest 8 punktów)", placeBuilding(game, "zamek", cells).ok);
  const castle = objectsOf(game, 0, "zamek")[0];
  check("Teraz zapłacone 8, reszta (2) na następną turę", game.buildPoints === 0 && castle.debt === 2 && castle.underConstruction);
  check("Zamek w budowie nie strzela", getAttackTargets(game, castle).length === 0);

  addBuilding(game, "stajnia", 0, buildingCells("stajnia", 12, 0));
  addBuilding(game, "wiezaKamienna", 0, buildingCells("wiezaKamienna", 15, 0));
  check("Zamek w budowie nie liczy się do następnej ery", canAdvanceEra(game).missing.includes("zamek"));

  endTurn(game);
  endTurn(game);  // znowu gracz 0
  check("Na początku następnej tury zamek jest gotowy", !castle.underConstruction && castle.debt === 0);
  check("Dokończenie zamku zabrało 2 punkty z nowej tury", game.buildPoints === 6);
  check("Gotowy zamek liczy się do następnej ery", canAdvanceEra(game).ok);
  check("Zamek ma 40 życia (10 × 4)", castle.hp === 40);
}

// =====================================================
//  ZMIANA "ulepszenia-uniwersytet"
//  Gracz 0 na małej planszy: ratusz (2,2)-(3,4), chłopi na (2,5) i (3,5)
// =====================================================

// Pomocnicze: jednostka gracza 0 postawiona "na skróty" (bez sprawdzania zasad)
function unitAt(game, type, x, y, rotation, owner) {
  return addUnit(game, type, owner || 0, shapeCells(UNIT_TYPES[type].shape, x, y, rotation || 0), rotation || 0);
}
function hasCell(obj, x, y) {
  return obj.cells.some(c => c.x === x && c.y === y);
}

{
  // Ulepszenie włócznik -> pikinier
  const game = createGame(2, "mala");
  game.players[0].era = 2;
  const barracks = addBuilding(game, "koszary", 0, buildingCells("koszary", 2, 6));
  const spear1 = unitAt(game, "wlocznik", 5, 6);
  const spear2 = unitAt(game, "wlocznik", 6, 10);
  spear2.hp = 1;  // ranny

  const options = getUpgradeOptions(game, barracks).map(up => up.from).sort().join(",");
  check("Koszary w erze 2 mają ulepszenia: piechur i włócznik (wojownik orłów dopiero w erze 3)", options === "piechur,wlocznik");

  check("Kupno ulepszenia włócznik -> pikinier", buyUpgrade(game, barracks, "wlocznik").ok);
  check("Ulepszenie kosztuje 4 punkty", game.buildPoints === 4);
  check("WSZYSCY włócznicy stali się pikinierami", spear1.type === "pikinier" && spear2.type === "pikinier");
  check("Ranny włócznik wyleczył się do pełna (pikinier 4/4)", spear2.hp === 4 && spear2.maxHp === 4);
  check("Koszary robią teraz pikiniera zamiast włócznika",
    getRecruitOptions(game, barracks).sort().join(",") === "piechur,pikinier,wojownikOrlow");
  check("Drugi raz tego samego ulepszenia nie da się kupić", !canBuyUpgrade(game, barracks, "wlocznik").ok);
  check("Pikinier -> halabardnik dopiero w erze 3", !getUpgradeOptions(game, barracks).some(up => up.from === "pikinier"));
  game.players[0].era = 3;
  check("W erze 3 można ulepszyć pikiniera w halabardnika", getUpgradeOptions(game, barracks).some(up => up.from === "pikinier"));
}

{
  // Piechur rośnie z przodu (1×2 -> 1×3)
  const game = createGame(2, "mala");
  game.players[0].era = 2;
  const barracks = addBuilding(game, "koszary", 0, buildingCells("koszary", 2, 6));
  const upright = unitAt(game, "piechur", 8, 6, 0);        // stoi pionowo: (8,6),(8,7)
  const upsideDown = unitAt(game, "piechur", 12, 6, 2);    // obrócony o 180°: przód jest na dole
  const blocked = unitAt(game, "piechur", 10, 6, 0);       // przed nim przeszkoda
  const wall = addBuilding(game, "palisada", 1, [{ x: 10, y: 5 }]);

  buyUpgrade(game, barracks, "piechur");
  check("Piechur urósł z przodu (do góry)", upright.cells.length === 3 && hasCell(upright, 8, 5));
  check("Obrócony piechur urósł w stronę, w którą patrzy (w dół)", upsideDown.cells.length === 3 && hasCell(upsideDown, 12, 8));
  check("Piechur z przeszkodą przed sobą czeka (dalej 2 pola)", blocked.cells.length === 2 && blocked.type === "piechurUlepszony");

  game.objects = game.objects.filter(obj => obj !== wall);  // przeszkoda znika
  tryGrowAll(game, 0);
  check("Gdy przeszkoda zniknie, piechur dorasta", blocked.cells.length === 3 && hasCell(blocked, 10, 5));
}

{
  // Kawaleria (1) Γ dopełnia róg do 2×2, chłop -> chłop ulepszony
  const game = createGame(2, "mala");
  game.players[0].era = 4;
  const stable = addBuilding(game, "stajnia", 0, buildingCells("stajnia", 14, 0));
  const horse = unitAt(game, "kawaleria1", 14, 6, 0);       // (14,6),(15,6),(14,7)
  buyUpgrade(game, stable, "kawaleria1");
  check("Kawaleria (1) stała się ciężką kawalerią 2×2 (dopełniony róg)", horse.type === "ciezkaKawaleria" && horse.cells.length === 4 && hasCell(horse, 15, 7));

  const townHall = objectsOf(game, 0, "ratusz")[0];
  game.players[0].era = 1;
  check("W erze 1 chłopa nie da się ulepszyć", getUpgradeOptions(game, townHall).length === 0);
  game.players[0].era = 2;
  game.buildPoints = 8;
  check("W erze 2 ratusz ulepsza chłopa", buyUpgrade(game, townHall, "chlop").ok);
  const peasant = objectsOf(game, 0, "chlopUlepszony")[0];
  check("Chłop ulepszony ma 3/1/1", peasant && peasant.hp === 3 && UNIT_TYPES.chlopUlepszony.attack === 1 && UNIT_TYPES.chlopUlepszony.range === 1);
  check("Ratusz robi teraz chłopa ulepszonego", getRecruitOptions(game, townHall).join(",") === "chlopUlepszony");
  game.players[0].era = 4;
  check("Ulepszony chłop dalej może budować (dom obok niego)", canPlaceBuilding(game, "dom", buildingCells("dom", 4, 5)).ok);
}

{
  // Uniwersytet: badania i bombarda
  const game = createGame(2, "mala");
  game.players[0].era = 4;
  const uni = addBuilding(game, "uniwersytet", 0, buildingCells("uniwersytet", 10, 0));
  check("Uniwersytet ma 7 badań do zrobienia", getResearchOptions(game, uni).length === 7);
  check("Bez Prochu uniwersytet nie robi bombard", getRecruitOptions(game, uni).length === 0);
  check("Zbadanie Prochu kosztuje 4", buyResearch(game, uni, "proch").ok && game.buildPoints === 4);
  check("Po Prochu uniwersytet robi bombardy", getRecruitOptions(game, uni).join(",") === "bombarda");
  check("Bombarda ma 5 pól i kosztuje 5", UNIT_TYPES.bombarda.shape.length === 5 && unitCost("bombarda") === 5);

  const cannon = unitAt(game, "bombarda", 4, 10);
  const enemyHut = addBuilding(game, "dom", 1, buildingCells("dom", 9, 10));
  const enemyUnit = unitAt(game, "piechur", 8, 12, 0, 1);
  check("Bombarda zadaje budynkom 5 + 4 = 9", getDamage(game, cannon, enemyHut) === 9);
  check("Bombarda zadaje jednostkom 5", getDamage(game, cannon, enemyUnit) === 5);

  game.buildPoints = 8;
  check("Pancerz łuskowy: przed badaniem 5 ruchu", movePointsFor(game, 0) === 5);
  buyResearch(game, uni, "pancerzLuskowy");
  check("Pancerz łuskowy: po badaniu 7 ruchu", movePointsFor(game, 0) === 7);
  check("Pancerz łuskowy działa od razu: bombarda ma 7 darmowych kroków", cannon.freeSteps === 7);
}

{
  // Szarża, Mordownia, Płonący grot
  const game = createGame(2, "mala");
  game.players[0].era = 4;
  const uni = addBuilding(game, "uniwersytet", 0, buildingCells("uniwersytet", 10, 0));
  const horse = unitAt(game, "kawaleria1", 6, 8);
  const victim = unitAt(game, "halabardnik", 8, 8, 0, 1);  // 6 życia
  check("Bez Szarży kawaleria atakuje raz", attack(game, horse, victim).ok && !attack(game, horse, victim).ok);

  endTurn(game); endTurn(game);
  game.buildPoints = 20;
  buyResearch(game, uni, "szarza");
  check("Z Szarżą kawaleria atakuje 2 razy", attack(game, horse, victim).ok && attack(game, horse, victim).ok);
  check("...ale nie 3 razy", !attack(game, horse, victim).ok);

  const tower = addBuilding(game, "wiezaDrewniana", 0, buildingCells("wiezaDrewniana", 14, 6));  // (14,6)-(14,8)
  const close = unitAt(game, "piechur", 15, 7, 0, 1);       // tuż obok wieży
  check("Bez Mordowni wieża nie strzela do wroga tuż obok", !getAttackTargets(game, tower).includes(close));
  buyResearch(game, uni, "mordownia");
  check("Z Mordownią wieża strzela do wroga tuż obok", getAttackTargets(game, tower).includes(close));

  const archer = unitAt(game, "lucznik", 4, 12);
  check("Łucznik bez Płonącego grotu zadaje 1", getDamage(game, archer, close) === 1);
  buyResearch(game, uni, "plonacyGrot");
  check("Z Płonącym grotem łucznik zadaje 3", getDamage(game, archer, close) === 3);
  const elephant = unitAt(game, "slon", 0, 9);
  check("Słoń (ze strzelnicy) też dostaje +2: 4 + 2 = 6", getDamage(game, elephant, close) === 6);
}

{
  // Sparing i Wypalanie leczą do pełna
  const game = createGame(2, "mala");
  game.players[0].era = 4;
  game.buildPoints = 20;
  const uni = addBuilding(game, "uniwersytet", 0, buildingCells("uniwersytet", 10, 0));
  const barracks = addBuilding(game, "koszary", 0, buildingCells("koszary", 2, 6));
  barracks.hp = 5;
  const soldier = unitAt(game, "piechur", 8, 6);
  soldier.hp = 1;
  buyResearch(game, uni, "sparing");
  check("Sparing: piechur 3 + 3 = 6 życia i wyleczony", soldier.maxHp === 6 && soldier.hp === 6);
  check("Sparing: nowy piechur też ma 6 życia", unitAt(game, "piechur", 9, 10).hp === 6);
  check("Sparing nie dotyczy łuczników", unitAt(game, "lucznik", 12, 10).hp === 2);
  buyResearch(game, uni, "wypalanie");
  check("Wypalanie: koszary 9 pól × (2 + 1) = 27 życia i wyleczone", barracks.maxHp === 27 && barracks.hp === 27);
}

// =====================================================
//  ZMIANA "czat-w-grze": FILTR CZATU (strażnik)
//  Zasady TATY: brzydkie słowa -> ***, kontakty/cyfry/linki -> stop
// =====================================================

{
  // Pomocnicze: co strażnik zrobi z wiadomością?
  const passesAs = (text, expected) => {
    const result = filterChatMessage(text);
    return result.ok && result.text === expected;
  };
  const isBlocked = text => {
    const result = filterChatMessage(text);
    return !result.ok && result.reason === CHAT_BLOCKED_TEXT;
  };

  // Zwykłe wiadomości przechodzą bez zmian
  check("Czat: zwykła wiadomość przechodzi", passesAs("hej, powodzenia!", "hej, powodzenia!"));
  check("Czat: polskie litery przechodzą", passesAs("Zażółć gęślą jaźń", "Zażółć gęślą jaźń"));
  check("Czat: dozwolona emotka przechodzi", passesAs("dobra gra 👍", "dobra gra 👍"));
  check("Czat: GG (dobra gra) przechodzi", passesAs("dobra gra, gg", "dobra gra, gg"));

  // Długość i puste wiadomości
  check("Czat: 80 znaków -> przycięte do 60", filterChatMessage("a".repeat(80)).text.length === 60);
  check("Czat: pusta wiadomość nie przechodzi", !filterChatMessage("").ok);
  check("Czat: same spacje nie przechodzą", !filterChatMessage("    ").ok);
  check("Czat: nie-napis (od przerobionej gry) nie przechodzi", !filterChatMessage({ text: "hej" }).ok);
  check("Czat: niedozwolone znaki znikają, podwójne spacje też", passesAs("hej   <b>#ziomek", "hej bziomek"));

  // Kontakty, cyfry, linki -> cała wiadomość stop
  check("Czat: numer telefonu zablokowany", isBlocked("mój nr 600 123 456"));
  check("Czat: e-mail zablokowany", isBlocked("pisz na ab@cd.pl"));
  check("Czat: strona www zablokowana", isBlocked("wejdź na www.strona.pl"));
  check("Czat: domena bez www zablokowana", isBlocked("wejdź na strona . com"));
  check("Czat: @nick zablokowany", isBlocked("mój nick @kowal"));
  check("Czat: Discord zablokowany", isBlocked("mam discorda"));
  check("Czat: d i s c o r d ze spacjami zablokowany", isBlocked("d i s c o r d"));
  check("Czat: d.i.s.c.o.r.d z kropkami zablokowany", isBlocked("d.i.s.c.o.r.d"));
  check("Czat: Insta zablokowane", isBlocked("insta: kowal"));
  check("Czat: numer słowami zablokowany", isBlocked("pięć sześć siedem osiem"));
  check("Czat: cyfry pełnej szerokości zablokowane", isBlocked("１２３"));
  check("Czat: pytanie o wiek zablokowane", isBlocked("ile masz lat?"));
  check("Czat: pytanie o miejsce zablokowane", isBlocked("gdzie mieszkasz"));

  // Brzydkie słowa -> ***
  check("Czat: brzydkie słowo -> ***", passesAs("ty debilu", "ty ***"));
  check("Czat: WIELKIE LITERY też", passesAs("KURWA", "***"));
  check("Czat: z ogonkiem też (gówno)", passesAs("gówno", "***"));
  check("Czat: rozciągnięte litery też (kuuurwa)", passesAs("kuuurwa", "***"));
  check("Czat: rozbite na litery też (k u r w a)", passesAs("no k u r w a", "no ***"));
  check("Czat: po angielsku też", passesAs("what the fuck", "what the ***"));

  // Bez fałszywych alarmów
  check("Czat: Szczecin to nie brzydkie słowo", passesAs("Szczecin", "Szczecin"));
  check("Czat: kurczak to nie brzydkie słowo", passesAs("kurczak", "kurczak"));
  check("Czat: skubany to nie brzydkie słowo", passesAs("skubany", "skubany"));
  check("Czat: szach mat przechodzi", passesAs("szach mat", "szach mat"));
  check("Czat: nigdy to nie brzydkie słowo", passesAs("nigdy", "nigdy"));
  check("Czat: las na prawo to nie Snap", passesAs("idę przez las na prawo", "idę przez las na prawo"));
  check("Czat: ten zamek to nie liczby", passesAs("ten zamek, one dwa", "ten zamek, one dwa"));
}

// =====================================================
//  ZMIANA "kody-w-edytorze": jeż i kot z tajnych kodów
//  Gracz 0 na małej planszy: ratusz (2,2)-(3,4), chłopi na (2,5) i (3,5)
// =====================================================

{
  // Kod IAmNotTusk -> jeż obok ratusza
  const game = createGame(2, "mala");
  const townHall = game.objects.find(o => o.type === "ratusz" && o.owner === 0);
  check("Zwykły tekst to nie kod", (() => { const r = useCheatCode(game, "hej"); return !r.ok && r.reason === ""; })());

  const hedgehog = useCheatCode(game, "IAmNotTusk");
  check("Kod IAmNotTusk tworzy jeża", hedgehog.ok && hedgehog.unit.type === "jez");
  check("Jeż stoi tuż obok ratusza", distance(townHall.cells, hedgehog.unit.cells) === 1);
  check("Jeż: 4 pola, 5 życia, gracza 0", hedgehog.unit.cells.length === 4 && hedgehog.unit.hp === 5 && hedgehog.unit.owner === 0);
  check("Jeż działa dopiero od następnej tury", hedgehog.unit.isNew === true);
  check("Kod jest darmowy (8 punktów zostaje)", game.buildPoints === 8);

  const second = useCheatCode(game, "AK-47_cat");
  check("Drugi kod w tej samej turze odrzucony", !second.ok && second.reason === "Kod już użyty w tej turze.");

  endTurn(game);   // tura gracza 1
  check("Wielkość liter ma znaczenie: ak-47_CAT to nie kod", !useCheatCode(game, "ak-47_CAT").ok);
  check("iamnottusk (małymi literami) to nie kod", cheatCodeUnit("iamnottusk") === null);
  check("constructor to nie kod (ukryte pole obiektu)", cheatCodeUnit("constructor") === null);
  const cat = useCheatCode(game, "  AK-47_cat ");
  check("Po zmianie tury kod znowu działa (spacje na brzegach bez znaczenia)", cat.ok && cat.unit.type === "kotAk");
  check("Kot należy do gracza, który ma turę (1)", cat.unit.owner === 1);
  check("Kot: 2 pola, 20 życia", cat.unit.cells.length === 2 && cat.unit.hp === 20);
}

{
  // Jeż atakuje 15 razy w jednej turze, a 16. raz już nie
  const game = createGame(2, "mala");
  const hedgehog = unitAt(game, "jez", 10, 6);
  const target = unitAt(game, "kotAk", 12, 6, 0, 1);   // kot przeciwnika (20 życia) tuż obok
  let hits = 0;
  for (let i = 0; i < 15; i++) {
    if (attack(game, hedgehog, target).ok) hits++;
  }
  check("Jeż trafia 15 razy w jednej turze", hits === 15 && target.hp === 5);
  check("16. atak jeża w tej turze się nie udaje", !attack(game, hedgehog, target).ok);
}

{
  // Kot strzela przez całą planszę, ale tylko w jednostki
  const game = createGame(2, "mala");
  const enemyPeasant = game.objects.find(o => o.owner === 1 && o.type === "chlop");
  const enemyTownHall = game.objects.find(o => o.owner === 1 && o.type === "ratusz");
  const cat = unitAt(game, "kotAk", 0, 13);
  check("Kot widzi wrogiego chłopa na drugim końcu planszy",
    getAttackTargets(game, cat).includes(enemyPeasant));
  check("Kot nie celuje w budynki", !getAttackTargets(game, cat).some(o => o.kind === "building"));
  const shot = attack(game, cat, enemyPeasant);
  check("Kot zadaje 10 obrażeń", shot.ok && shot.damage === 10 && shot.destroyed);
  const cat2 = unitAt(game, "kotAk", 1, 13);
  const onBuilding = attack(game, cat2, enemyTownHall);
  check("Kot nie może zaatakować ratusza", !onBuilding.ok && onBuilding.reason === "Kot z AK-47 atakuje tylko jednostki.");
}

{
  // Kod ILLfroggy -> żaba: 21 życia, 5 ataku, zasięg 4, ruch "bez końca"
  const game = createGame(2, "mala");
  const frog = useCheatCode(game, "ILLfroggy");
  check("Kod ILLfroggy tworzy żabę (4 pola, 21 życia)",
    frog.ok && frog.unit.type === "zaba" && frog.unit.cells.length === 4 && frog.unit.hp === 21);
  endTurn(game);
  endTurn(game);   // znowu tura gracza 0 - żaba już nie jest nowa
  const squad = getSquadOfUnit(game, frog.unit);
  check("Żaba ma 999 darmowych kroków na turę", squad && squad.minFree === UNLIMITED_STEPS);
  // Najdalsze miejsce, do którego żaba może dojść
  const farthest = Math.max(...[...getReachableMoves(game, squad).keys()]
    .map(key => Math.max(...key.split(",").map(n => Math.abs(Number(n))))));
  check("Żaba skacze przez prawie całą planszę (dalej niż 13 pól)", farthest > 13);
  const move = moveSquad(game, frog.unit, 15, 0);
  check("Długi skok żaby nie zabiera punktów budowy", move.ok && game.buildPoints === 8);
  check("Po długim skoku żaba dalej może skakać", getSquadOfUnit(game, frog.unit).minFree > 900);
  const enemy = unitAt(game, "piechur", frog.unit.cells[0].x, frog.unit.cells[0].y + 6, 0, 1);
  check("Zasięg żaby: 4 (cel 5 pól dalej jest za daleko)",
    distance(frog.unit.cells, enemy.cells) === 5 && !getAttackTargets(game, frog.unit).includes(enemy));
}

{
  // Jeża i kota nie da się zrobić w żadnym budynku (nawet w erze 4)
  const game = createGame(2, "mala");
  game.players[0].era = 4;
  const secret = Object.keys(BUILDING_TYPES).some(key =>
    getRecruitOptions(game, { type: key, owner: 0 }).some(unitKey => UNIT_TYPES[unitKey].cheatOnly)
  );
  check("Jeża i kota nie ma w menu żadnego budynku", !secret);
}

// =====================================================
//  BOT (bot.js)
// =====================================================

// Rozgrywa całą turę bota od razu (bez czekania pół sekundy) i zapisuje, co się działo:
//  allOk = każdy krok był dozwolony, hitLimit = tura dobiła do bezpiecznika,
//  pointsSpentOnMoves = ile punktów budowy poszło na ruch,
//  movedPeasant = czy ruszył się chłop ze startu (budowniczy bota może chodzić),
//  steps = lista kroków (typ + czy się udał)
function playBotTurn(game, mode) {
  const report = { allOk: true, hitLimit: false, pointsSpentOnMoves: 0, movedPeasant: false, steps: [], failures: [] };
  const botPlayer = game.current;
  for (let i = 0; i < BOT_MAX_STEPS; i++) {
    const step = getBotStep(game, mode);
    if (step.type === "move") {
      const unit = game.objects.find(obj => obj.id === step.unitId);
      if (UNIT_TYPES[unit.type].builder && !unit.botBuilder) report.movedPeasant = true;
    }
    report.steps.push(step);
    const pointsBefore = game.buildPoints;
    const result = doBotStep(game, step);
    if (!result.ok) {
      report.allOk = false;
      report.failures.push(step.type + ": " + result.reason);
    }
    if (step.type === "move") report.pointsSpentOnMoves += pointsBefore - game.buildPoints;
    // Tura się skończyła albo ktoś wygrał (wtedy endTurn wraca do tego samego gracza,
    // bo innych żywych już nie ma - bez tego warunku pętla kręciłaby się do bezpiecznika)
    if (game.current !== botPlayer || game.winner !== null) return report;
  }
  report.hitLimit = true;
  endTurn(game);
  return report;
}

// Robi botowi (gracz 1) "count" piechurów w rzędzie na środku średniej planszy (co 2 kratki)
function makeBotArmy(game, count) {
  const army = [];
  for (let i = 0; i < count; i++) {
    const x = 14 + 2 * i;
    army.push(addUnit(game, "piechur", 1, [{ x: x, y: 10 }, { x: x, y: 11 }]));
  }
  return army;
}

// Odległość jednostki do najbliższego obiektu wroga
function distanceToEnemy(game, unit) {
  const enemies = game.objects.filter(obj => obj.owner !== unit.owner);
  return Math.min(...enemies.map(obj => distance(unit.cells, obj.cells)));
}

// Zapisuje, gdzie stoją jednostki (żeby potem sprawdzić, czy się ruszyły)
function cellsSnapshot(units) {
  return units.map(unit => JSON.stringify(unit.cells));
}

{
  // 1. i 2. tura bota: koszary, potem wojsko
  const game = createGame(2, "mala");
  endTurn(game);   // gracz 0 nic nie robi - teraz tura bota (gracz 1)
  const report = playBotTurn(game, "offensive");
  const barracks = objectsOf(game, 1, "koszary");
  const peasants = objectsOf(game, 1, "chlop");
  check("Bot: w 1. turze stawia koszary", barracks.length === 1);
  check("Bot: koszary stoją obok jego chłopa",
    barracks.length === 1 && peasants.some(p => distance(p.cells, barracks[0].cells) === 1));
  check("Bot: wszystkie kroki 1. tury są dozwolone", report.allOk && !report.hitLimit);

  endTurn(game);
  const report2 = playBotTurn(game, "offensive");
  check("Bot: w 2. turze robi 4 piechurów za 8 punktów",
    objectsOf(game, 1, "piechur").length === 4 && report2.allOk);
}

{
  // Ostatni 1 punkt bot wydaje na włócznika
  const game = createGame(2, "mala");
  endTurn(game);
  playBotTurn(game, "offensive");   // koszary
  endTurn(game);
  game.buildPoints = 7;
  playBotTurn(game, "offensive");
  check("Bot: za 7 punktów robi 3 piechurów i 1 włócznika",
    objectsOf(game, 1, "piechur").length === 3 && objectsOf(game, 1, "wlocznik").length === 1);
}

{
  // Najsłabszy cel: chłop (1 życie) zamiast piechura (3 życia)
  const game = createGame(2, "srednia");
  endTurn(game);
  const botUnit = addUnit(game, "piechur", 1, [{ x: 14, y: 10 }, { x: 14, y: 11 }]);
  addUnit(game, "piechur", 0, [{ x: 13, y: 10 }, { x: 13, y: 11 }]);
  const weak = addUnit(game, "chlop", 0, [{ x: 15, y: 10 }]);
  const step = getBotStep(game, "offensive");
  check("Bot: atakuje najsłabszy cel (chłop 1 ❤️ zamiast piechura 3 ❤️)",
    step.type === "attack" && step.attackerId === botUnit.id && step.targetId === weak.id);
}

{
  // Remis życia: jednostka przed budynkiem
  const game = createGame(2, "srednia");
  endTurn(game);
  addUnit(game, "piechur", 1, [{ x: 14, y: 10 }, { x: 14, y: 11 }]);
  addBuilding(game, "palisada", 0, [{ x: 13, y: 10 }]);           // 1 życie
  const peasant = addUnit(game, "chlop", 0, [{ x: 15, y: 11 }]);  // 1 życie
  const step = getBotStep(game, "offensive");
  check("Bot: przy równym życiu atakuje jednostkę, a nie budynek",
    step.type === "attack" && step.targetId === peasant.id);
}

{
  // Ofensywny z 3 wojakami czeka
  const game = createGame(2, "srednia");
  endTurn(game);
  const army = makeBotArmy(game, 3);
  const before = cellsSnapshot(army);
  const report = playBotTurn(game, "offensive");
  check("Bot ofensywny: z 3 wojakami czeka przy bazie",
    JSON.stringify(cellsSnapshot(army)) === JSON.stringify(before) && report.allOk);
}

{
  // Ofensywny z 4 wojakami rusza na wroga
  const game = createGame(2, "srednia");
  endTurn(game);
  const army = makeBotArmy(game, 4);
  const before = army.map(unit => distanceToEnemy(game, unit));
  const report = playBotTurn(game, "offensive");
  check("Bot ofensywny: z 4 wojakami każdy jest bliżej wroga",
    army.every((unit, i) => distanceToEnemy(game, unit) < before[i]) && report.allOk);
  check("Bot: ruch nie zabiera punktów budowy (tylko darmowe kroki)", report.pointsSpentOnMoves === 0);
}

{
  // Defensywny: wróg daleko - wojsko stoi
  const game = createGame(2, "srednia");
  endTurn(game);
  const army = makeBotArmy(game, 4);
  const before = cellsSnapshot(army);
  const report = playBotTurn(game, "defensive");
  check("Bot defensywny: gdy wróg jest daleko, wojsko stoi",
    JSON.stringify(cellsSnapshot(army)) === JSON.stringify(before) && report.allOk);
}

{
  // Defensywny: wróg 3 pola od ratusza bota - wojsko idzie i bije
  const game = createGame(2, "srednia");
  endTurn(game);
  makeBotArmy(game, 4);
  // Ratusz bota stoi na x 24-25, y 16-18, więc piechur na x = 21 jest 3 pola od niego
  const intruder = addUnit(game, "piechur", 0, [{ x: 21, y: 16 }, { x: 21, y: 17 }]);
  const report = playBotTurn(game, "defensive");
  const destroyed = !game.objects.includes(intruder);
  check("Bot defensywny: atakuje wroga, który podszedł do bazy",
    (destroyed || intruder.hp < intruder.maxHp) && report.allOk);
}

// Cały mecz: modes[gracz] = "offensive", "defensive" albo "passive" (gracz, który tylko kończy turę)
function playMatch(sizeKey, modes, maxTurns) {
  const game = createGame(2, sizeKey);
  const summary = { game: game, allOk: true, hitLimit: false, pointsSpentOnMoves: 0, movedPeasant: false, failures: [] };
  while (game.winner === null && game.turn <= maxTurns) {
    const mode = modes[game.current];
    if (mode === "passive") {
      endTurn(game);
      continue;
    }
    const report = playBotTurn(game, mode);
    summary.failures.push(...report.failures);
    if (!report.allOk) summary.allOk = false;
    if (report.hitLimit) summary.hitLimit = true;
    if (report.movedPeasant) summary.movedPeasant = true;
    summary.pointsSpentOnMoves += report.pointsSpentOnMoves;
  }
  return summary;
}

// Krótki opis wyniku meczu (do konsoli)
function matchResult(summary) {
  const game = summary.game;
  if (game.winner === null) return "remis po " + (game.turn - 1) + " turach";
  return "wygrał gracz " + game.winner + " w turze " + game.turn;
}

{
  const fair = (summary) => summary.allOk && !summary.hitLimit && !summary.movedPeasant && summary.pointsSpentOnMoves === 0;

  // 30-40 tur wystarczy - potem boty mają po kilkadziesiąt jednostek i test robi się wolny
  const match1 = playMatch("mala", ["offensive", "defensive"], 30);
  console.log("   (mecz ⚔️ kontra 🛡️ na małej planszy: " + matchResult(match1) + ")");
  check("Mecz bot ⚔️ kontra bot 🛡️: każdy krok dozwolony, bez bezpiecznika, chłopi w domu", fair(match1));

  const match2 = playMatch("mala", ["offensive", "offensive"], 40);
  console.log("   (mecz ⚔️ kontra ⚔️ na małej planszy: " + matchResult(match2) + ")");
  check("Mecz bot ⚔️ kontra bot ⚔️: każdy krok dozwolony, bez bezpiecznika, chłopi w domu", fair(match2));

  const match3 = playMatch("mala", ["passive", "offensive"], 40);
  console.log("   (bot ⚔️ kontra gracz, który nic nie robi: " + matchResult(match3) + ")");
  check("Bot ofensywny wygrywa z graczem, który nic nie robi (w 40 turach)",
    match3.game.winner === 1 && match3.game.turn <= 40);
}

// --- Bot idzie przez ery (budynki ery, budowniczy, nowa era) ---

{
  // Z 3 wojakami bot najpierw robi wojaka, a dopiero potem budynki ery
  const game = createGame(2, "srednia");
  endTurn(game);
  playBotTurn(game, "defensive");   // 1. tura: koszary
  endTurn(game);                    // gracz 0 nic nie robi
  makeBotArmy(game, 3);
  const step = getBotStep(game, "defensive");
  check("Bot ery: z 3 wojakami najpierw robi wojaka", step.type === "recruit" && step.key !== "chlop");
}

{
  // Z 4 wojakami bot wydaje punkty na budynek do następnej ery (a nie na piechura)
  const game = createGame(2, "mala");
  endTurn(game);
  playBotTurn(game, "defensive");   // koszary
  endTurn(game);
  playBotTurn(game, "defensive");   // 4 piechurów
  endTurn(game);
  const step = getBotStep(game, "defensive");
  check("Bot ery: z 4 wojakami stawia budynek do następnej ery",
    step.type === "build" && ["dom", "palisada", "bramaDrewniana"].includes(step.key));
  check("Bot ery: najpierw obrona (palisada albo brama), dom na końcu",
    step.type === "build" && step.key !== "dom");
}

check("Opis bota: \"Bot przechodzi do ery feudalnej!\"",
  describeBotStep(createGame(2, "mala"), { type: "advanceEra" }, { ok: true, era: 2 }, null) === "Bot przechodzi do ery feudalnej!");
check("Opis bota: \"Bot robi: Chłop-budowniczy\"",
  describeBotStep(createGame(2, "mala"), { type: "recruit", key: "chlop" }, { ok: true }, null) === "Bot robi: Chłop-budowniczy");

{
  // Długi mecz: bot 🛡️ kontra gracz, który nic nie robi. Zapisujemy, jak bot przechodzi przez ery.
  const game = createGame(2, "mala");
  // Gdzie stał ratusz wroga na starcie (wieże bota mogą go potem zburzyć)
  const enemyHallCells = game.objects.find(obj => obj.owner === 0 && obj.type === "ratusz").cells;
  let fair = true;
  let eraTurnsOk = true;     // każda nowa era = ostatni krok tury to advanceEra
  let maxBuilders = 0;
  let firstEra4 = null;
  const failures = [];
  while (game.turn <= 30 && game.winner === null) {
    endTurn(game);   // gracz 0 nic nie robi
    const eraBefore = game.players[1].era;
    const report = playBotTurn(game, "defensive");
    failures.push(...report.failures);
    if (!report.allOk || report.hitLimit || report.movedPeasant || report.pointsSpentOnMoves > 0) fair = false;
    const eraAfter = game.players[1].era;
    const lastStep = report.steps[report.steps.length - 1];
    if (eraAfter !== eraBefore && (eraAfter !== eraBefore + 1 || lastStep.type !== "advanceEra")) eraTurnsOk = false;
    if (eraAfter === 4 && firstEra4 === null) firstEra4 = game.turn;
    const builders = game.objects.filter(obj => obj.owner === 1 && obj.botBuilder).length;
    maxBuilders = Math.max(maxBuilders, builders);
  }
  const botBuildings = game.objects.filter(obj => obj.owner === 1 && obj.kind === "building");
  console.log("   (bot 🛡️ kontra bierny gracz: era 4 w turze " + firstEra4 + ", budynków " + botBuildings.length + ")");
  check("Bot ery: dochodzi do ery 4 w 30 turach (" + firstEra4 + ")", firstEra4 !== null);
  check("Bot ery: każdy krok dozwolony, bez bezpiecznika, chłopi ze startu w domu" +
    (failures.length ? " (" + failures.slice(0, 3).join(" | ") + ")" : ""), fair);
  check("Bot ery: nowa era zawsze jako ostatni krok tury i zawsze o 1", eraTurnsOk);
  check("Bot ery: w erze 4 stawia uniwersytet", botBuildings.some(obj => obj.type === "uniwersytet"));
  check("Bot ery: ma najwyżej 1 budowniczego (a był potrzebny)", maxBuilders === 1);

  // Obrona od strony wroga, reszta z tyłu. To "chęć", a nie przymus: gdy z tyłu
  // zabraknie miejsca (baza w rogu planszy), budynek staje tam, gdzie się zmieści.
  // Dlatego sprawdzamy ŚREDNIĄ odległość od wroga.
  const toEnemy = obj => distance(obj.cells, enemyHallCells);
  const average = list => list.reduce((sum, obj) => sum + toEnemy(obj), 0) / list.length;
  const defense = botBuildings.filter(obj => isDefenseBuilding(obj.type));
  const back = botBuildings.filter(obj => ["dom", "strzelnica", "stajnia", "uniwersytet"].includes(obj.type));
  check("Bot ery: obrona stoi średnio bliżej wroga niż dom, strzelnica, stajnia i uniwersytet (" +
    average(defense).toFixed(1) + " < " + average(back).toFixed(1) + ")",
    defense.length === 7 && back.length === 4 && average(defense) < average(back));
}

{
  // Era 1 (dużo miejsca): palisada i brama bliżej wroga niż ratusz bota, dom dalej
  const game = createGame(2, "mala");
  const enemyHallCells = game.objects.find(obj => obj.owner === 0 && obj.type === "ratusz").cells;
  while (game.players[1].era === 1 && game.turn <= 10) {
    endTurn(game);
    playBotTurn(game, "defensive");
  }
  const toEnemy = obj => distance(obj.cells, enemyHallCells);
  const botBuilding = key => game.objects.find(obj => obj.owner === 1 && obj.type === key);
  const hall = toEnemy(botBuilding("ratusz"));
  check("Bot ery: w erze 1 palisada i brama stoją bliżej wroga niż ratusz, a dom dalej",
    toEnemy(botBuilding("palisada")) < hall && toEnemy(botBuilding("bramaDrewniana")) < hall &&
    toEnemy(botBuilding("dom")) > hall);
}

// --- Co bot właśnie zrobił: napis w panelu (describeBotStep) i ramka (getBotStepObjectId) ---

// Robi jeden krok bota i zwraca: krok, napis i obiekt, który działał
function botStepWithInfo(game) {
  const step = getBotStep(game, "offensive");
  const target = step.type === "attack" ? findObjectById(game, step.targetId) : null;
  const result = doBotStep(game, step);
  const objectId = getBotStepObjectId(game, step);
  return { step: step, text: describeBotStep(game, step, result, target), object: findObjectById(game, objectId) };
}

{
  // Budowa i rekrutacja
  const game = createGame(2, "mala");
  endTurn(game);
  const build = botStepWithInfo(game);
  check("Opis bota: \"Bot stawia: Koszary\"", build.text === "Bot stawia: Koszary");
  check("Ramka bota: na nowych koszarach",
    build.object !== null && build.object.type === "koszary" && build.object.owner === 1);

  playBotTurn(game, "offensive");   // reszta 1. tury
  endTurn(game);                    // gracz 0 nic nie robi
  const recruit = botStepWithInfo(game);
  check("Opis bota: \"Bot robi: Piechur\"", recruit.text === "Bot robi: Piechur");
  check("Ramka bota: na nowym piechurze",
    recruit.object !== null && recruit.object.type === "piechur" && recruit.object.owner === 1);
}

{
  // Atak, który niszczy cel (chłop ma 1 życie) - cel znika, a napis i tak zna jego nazwę
  const game = createGame(2, "srednia");
  endTurn(game);
  const botUnit = addUnit(game, "piechur", 1, [{ x: 14, y: 10 }, { x: 14, y: 11 }]);
  addUnit(game, "chlop", 0, [{ x: 15, y: 10 }]);
  const info = botStepWithInfo(game);
  check("Opis bota: \"Bot: Piechur niszczy: Chłop!\"", info.text === "Bot: Piechur niszczy: Chłop!");
  check("Ramka bota: na atakującym piechurze", info.object === botUnit);
}

{
  // Atak bez zniszczenia: piechur (3 życia) dostaje 1
  const game = createGame(2, "srednia");
  endTurn(game);
  addUnit(game, "piechur", 1, [{ x: 14, y: 10 }, { x: 14, y: 11 }]);
  addUnit(game, "piechur", 0, [{ x: 15, y: 10 }, { x: 15, y: 11 }]);
  const info = botStepWithInfo(game);
  check("Opis bota: atak z obrażeniami (" + info.text + ")", info.text === "Bot: Piechur atakuje: Piechur (-1 życia)");
}

{
  // Koniec tury i nieudany krok
  const game = createGame(2, "mala");
  check("Opis bota: koniec tury", describeBotStep(game, { type: "endTurn" }, { ok: true }, null) === "Bot kończy turę.");
  check("Opis bota: nieudany krok = brak napisu",
    describeBotStep(game, { type: "build", key: "koszary" }, { ok: false, reason: "x" }, null) === "");
}

// =====================================================
//  ZMIANA "jednostki-zamku"
//  Zamek gracza 0 na (2,6): kratki x 2..5, y 6..8
// =====================================================

{
  // Każdy kraj robi w zamku swoje jednostki
  const game = createGame(4, "srednia", [9, 0, 3, 16]);  // granatowy, czerwony, żółty, bordowy
  for (const p of game.players) p.era = 3;
  const navyCastle = addBuilding(game, "zamek", 0, buildingCells("zamek", 8, 8));
  const redCastle = addBuilding(game, "zamek", 1, buildingCells("zamek", 14, 8));
  const yellowCastle = addBuilding(game, "zamek", 2, buildingCells("zamek", 8, 14));
  const maroonCastle = addBuilding(game, "zamek", 3, buildingCells("zamek", 14, 14));
  const navy = getRecruitOptions(game, navyCastle);
  check("Zamek granatowego robi 7 jednostek specjalnych (bez armaty, mnicha i magnonelli)",
    navy.length === 7 && ["mamut", "shurikeniarz", "slonZTaranem", "slonOpancerzony"].every(k => navy.includes(k)));
  check("Zamek czerwonego robi tylko mini armatkę", getRecruitOptions(game, redCastle).join(",") === "miniArmatka");
  check("Zamek żółtego nie robi nic specjalnego", getRecruitOptions(game, yellowCastle).length === 0);
  check("Bordowy robi płonącego oszczepnika (jak jasnoniebieski)", getRecruitOptions(game, maroonCastle).join(",") === "plonacyOszczepnik");
  check("Mamut ma 10 kratek, skorpion 2", unitCost("mamut") === 10 && unitCost("skorpion") === 2);
}

{
  // Mamut na dług; zamek w budowie nic nie robi
  const game = createGame(2, "mala", [9, 0]);
  game.players[0].era = 3;
  const castle = addBuilding(game, "zamek", 0, buildingCells("zamek", 2, 6));
  const mammothCells = shapeCells(UNIT_TYPES.mamut.shape, 2, 9, 0);   // pod zamkiem: x 2..4, y 9..12

  castle.underConstruction = true;
  check("Zamek w budowie nie robi jednostek", getRecruitOptions(game, castle).length === 0 && !canPlaceUnit(game, "mamut", castle, mammothCells).ok);
  castle.underConstruction = false;

  game.buildPoints = 1;
  check("Przy 1 punkcie mamuta (10) nie da się zrobić nawet na dług", !canPlaceUnit(game, "mamut", castle, mammothCells).ok);
  game.buildPoints = 8;
  check("Przy 8 punktach mamut na dług - wolno", placeUnit(game, "mamut", castle, mammothCells, 0).ok);
  const mammoth = objectsOf(game, 0, "mamut")[0];
  check("Teraz zapłacone 8, dług 2", game.buildPoints === 0 && mammoth.debt === 2);
  endTurn(game);
  endTurn(game);   // znowu gracz 0
  check("W następnej turze dług spłacony: zostało 6 punktów", mammoth.debt === 0 && game.buildPoints === 6);

  const barracks = addBuilding(game, "koszary", 0, buildingCells("koszary", 12, 0));
  game.buildPoints = 1;
  check("Zwykłe jednostki dalej NIE na dług (piechur za 2 przy 1 punkcie)",
    !canPlaceUnit(game, "piechur", barracks, shapeCells(UNIT_TYPES.piechur.shape, 11, 0, 0)).ok);
}

{
  // Ulepszenia jednostek z zamku - w uniwersytecie, tylko swojego kraju
  const game = createGame(2, "mala", [9, 0]);   // granatowy, czerwony
  game.players[0].era = 4;
  game.players[1].era = 4;
  const uni = addBuilding(game, "uniwersytet", 0, buildingCells("uniwersytet", 10, 10));
  const elephant = unitAt(game, "slonOpancerzony", 2, 8);
  const options = getUpgradeOptions(game, uni).map(up => up.from);
  check("Uniwersytet granatowego: ulepszenie słonia opancerzonego, a mini armatki nie",
    options.includes("slonOpancerzony") && !options.includes("miniArmatka"));
  game.buildPoints = 8;
  check("Ulepszenie w uniwersytecie kosztuje 4", buyUpgrade(game, uni, "slonOpancerzony").ok && game.buildPoints === 4);
  check("Słoń opancerzony → Ulepszony słoń opancerzony, 11 życia",
    elephant.type === "ulepszonySlonOpanc" && elephant.hp === 11 && UNIT_TYPES[elephant.type].name === "Ulepszony słoń opancerzony");
  const castle = addBuilding(game, "zamek", 0, buildingCells("zamek", 14, 0));
  check("Potem zamek robi już ulepszonego słonia", getRecruitOptions(game, castle).includes("ulepszonySlonOpanc") && !getRecruitOptions(game, castle).includes("slonOpancerzony"));
}

{
  // Ulepszony paladyn: tylko zielony, kupuje się w zamku
  const game = createGame(2, "mala", [5, 0]);   // zielony, czerwony
  game.players[0].era = 4;
  game.players[1].era = 4;
  const greenCastle = addBuilding(game, "zamek", 0, buildingCells("zamek", 2, 8));
  const redCastle = addBuilding(game, "zamek", 1, buildingCells("zamek", 14, 0));
  const stable = addBuilding(game, "stajnia", 0, buildingCells("stajnia", 10, 10));
  game.players[0].upgraded.kawaleria2 = true;   // gracz ma już paladynów
  const paladin = unitAt(game, "paladyn", 8, 2);
  check("Zamek zielonego ma ulepszenie paladyna", getUpgradeOptions(game, greenCastle).some(up => up.to === "ulepszonyPaladyn"));
  check("Zamek czerwonego go nie ma", !getUpgradeOptions(game, redCastle).some(up => up.to === "ulepszonyPaladyn"));
  game.buildPoints = 8;
  check("Kupno ulepszenia paladyna w zamku", buyUpgrade(game, greenCastle, "paladyn").ok);
  check("Paladyn → Ulepszony paladyn 9/5/1", paladin.type === "ulepszonyPaladyn" && paladin.hp === 9 && UNIT_TYPES.ulepszonyPaladyn.attack === 5);
  check("Stajnia zielonego robi teraz ulepszonego paladyna", getRecruitOptions(game, stable).includes("ulepszonyPaladyn") && !getRecruitOptions(game, stable).includes("paladyn"));
}

{
  // Bez rysunku jednostka byłaby niewidzialna na planszy
  const missing = Object.keys(UNIT_TYPES).filter(key => !UNIT_DRAWINGS[key]);
  check("Każda jednostka ma rysunek" + (missing.length ? " (brak: " + missing.join(", ") + ")" : ""), missing.length === 0);
}

{
  // Grupy przy badaniach i bonusach
  const game = createGame(2, "mala", [9, 6]);
  const ram = unitAt(game, "slonZTaranem", 8, 2);
  const enemyHut = addBuilding(game, "dom", 1, buildingCells("dom", 12, 2));
  check("Słoń z taranem: budynkom 8 + 3 = 11", getDamage(game, ram, enemyHut) === 11);
  game.players[0].research.plonacyGrot = true;
  check("Płonący grot działa na słonia z taranem (grupa strzelnicy): 13", getDamage(game, ram, enemyHut) === 13);
  const cannon = unitAt(game, "miniArmatka", 6, 10);
  check("Płonący grot NIE działa na mini armatkę (bez grupy)", getDamage(game, cannon, enemyHut) === 5);
  const doubleHal = unitAt(game, "podwojnyHalabardnik", 2, 12);
  const enemyHorse = unitAt(game, "kawaleriaZLukiem", 4, 12, 0, 1);
  check("Podwójny halabardnik: kawalerii 6 + 3 = 9 (kawaleria z łukiem to kawaleria)", getDamage(game, doubleHal, enemyHorse) === 9);
  check("Sparing: podwójny halabardnik +3 życia (grupa koszar)", (() => { game.players[0].research.sparing = true; return unitMaxHp(game, 0, "podwojnyHalabardnik") === 11; })());
}

// =====================================================
//  KOD ERY: all-i-want-for-christmas-is-next-age
//  Następna era bez budynków, tura trwa dalej, wspólny limit z kodami jednostek
// =====================================================

{
  const game = createGame(2, "mala");
  check("Kod ery: wielkość liter ma znaczenie, spacje na brzegach nie",
    !isEraCode("ALL-I-WANT-FOR-CHRISTMAS-IS-NEXT-AGE") && isEraCode("  all-i-want-for-christmas-is-next-age "));
  const result = useEraCode(game);
  check("Kod ery: gracz 0 wchodzi do ery 2 bez koszar", result.ok && result.era === 2 && game.players[0].era === 2);
  check("Kod ery: tura się NIE kończy", game.current === 0);
  check("Kod ery: drugi kod w tej turze odrzucony (wspólny limit z jeżem, kotem i żabą)",
    !useCheatCode(game, "IAmNotTusk").ok && !useEraCode(game).ok);
  endTurn(game);
  endTurn(game);   // znowu tura gracza 0
  check("Kod ery: w następnej turze działa znowu (era 3)", useEraCode(game).ok && game.players[0].era === 3);
  game.players[0].era = MAX_ERA;
  game.codeUsedThisTurn = false;
  const last = useEraCode(game);
  check("Kod ery: w ostatniej erze nie działa",
    !last.ok && last.reason === "To już ostatnia era." && game.players[0].era === MAX_ERA);
}

// =====================================================
//  KOD WIEŻY: TowerHigher
//  Każdy obecny Chicken Jockey gracza dostaje +2 jeźdźców, ilu jeźdźców - tyle ataków
// =====================================================

{
  const game = createGame(2, "mala");
  check("Kod wieży: wielkość liter ma znaczenie, spacje na brzegach nie",
    !isTowerCode("towerhigher") && isTowerCode("  TowerHigher "));
  const none = useTowerCode(game);
  check("Kod wieży: bez Chicken Jockeya nie działa i nie zużywa kodu tury",
    !none.ok && none.reason !== "" && !game.codeUsedThisTurn);

  const mine = unitAt(game, "chickenJockey", 6, 10);
  const mine2 = unitAt(game, "chickenJockey", 2, 12);
  const theirs = unitAt(game, "chickenJockey", 8, 2, 0, 1);
  const enemy = unitAt(game, "piechur", 8, 10, 0, 1);
  check("Kod wieży: zwykły Chicken Jockey atakuje raz na turę", maxAttacks(game, mine) === 1);

  const result = useTowerCode(game);
  check("Kod wieży: oba moje jockeye mają 3 jeźdźców, jockey wroga bez zmian",
    result.ok && result.count === 2 && mine.riders === 3 && mine2.riders === 3 && !theirs.riders);
  check("Kod wieży: 3 jeźdźców = 3 ataki w turze", maxAttacks(game, mine) === 3);
  check("Kod wieży: drugi kod w tej turze odrzucony (wspólny limit)",
    !useTowerCode(game).ok && !useEraCode(game).ok && mine.riders === 3);

  const hits = [attack(game, mine, enemy), attack(game, mine, enemy), attack(game, mine, enemy)];
  check("Kod wieży: 3 ataki się udają, czwarty już nie",
    hits.every(hit => hit.ok) && mine.hasAttacked && !attack(game, mine, enemy).ok);

  endTurn(game);
  endTurn(game);   // znowu tura gracza 0
  enemy.hp = 50;   // żeby piechur przeżył kolejne ataki
  attack(game, mine, enemy); attack(game, mine, enemy); attack(game, mine, enemy);
  const again = useTowerCode(game);
  check("Kod wieży: wieża rośnie (3 -> 5), a nowi jeźdźcy od razu mogą atakować",
    again.ok && mine.riders === 5 && maxAttacks(game, mine) === 5 && !mine.hasAttacked &&
    attack(game, mine, enemy).ok);

  const fresh = unitAt(game, "chickenJockey", 12, 12);
  check("Kod wieży: nowy jockey zaczyna od 1 jeźdźca", !fresh.riders && maxAttacks(game, fresh) === 1);
}

// =====================================================
//  KOD BEZ LIMITU: 123... There are no limits for me
//  Gracz, który go wpisze, do końca gry używa kodów bez limitu (inni dalej mają limit)
// =====================================================

{
  const game = createGame(2, "mala");
  check("Kod bez limitu: wielkość liter ma znaczenie, spacje na brzegach nie",
    !isNoLimitCode("123... there are no limits for me") && isNoLimitCode(" 123... There are no limits for me  "));
  check("Kod bez limitu: zwykle po jednym kodzie drugi jest odrzucony",
    useCheatCode(game, "IAmNotTusk").ok && !useEraCode(game).ok);
  check("Kod bez limitu: działa, nawet gdy w tej turze był już kod", useNoLimitCode(game).ok);
  check("Kod bez limitu: potem kilka kodów w jednej turze",
    useEraCode(game).ok && useCheatCode(game, "ILLfroggy").ok && useEraCode(game).ok && game.players[0].era === 3);
  const twice = useNoLimitCode(game);
  check("Kod bez limitu: drugi raz mówi, że limitu już nie ma", !twice.ok && twice.reason === "Już nie masz limitu kodów.");

  endTurn(game);   // tura gracza 1 - on dalej ma limit
  check("Kod bez limitu: inny gracz dalej ma limit", useEraCode(game).ok && !useEraCode(game).ok);
  endTurn(game);   // znowu gracz 0 - bez limitu do końca gry
  check("Kod bez limitu: w następnej turze dalej bez limitu", useEraCode(game).ok && useCheatCode(game, "IAmNotTusk").ok);
}

// =====================================================
//  POPRAWKA: dług przy jednostkach z zamku (2026-11-22)
//  Jak przy zamku: choć 1 punkt i tylko JEDNA rzecz na dług naraz
// =====================================================

{
  const game = createGame(2, "mala", [9, 0]);   // gracz 0 = granatowy (ma mamuta i słonie)
  game.players[0].era = 3;
  const castle = addBuilding(game, "zamek", 0, buildingCells("zamek", 2, 6));
  const elephantA = shapeCells(UNIT_TYPES.slonTrykacz.shape, 2, 9, 0);    // słoń: 7 punktów
  const elephantB = shapeCells(UNIT_TYPES.slonTrykacz.shape, 6, 6, 0);   // obok zamku z prawej

  game.buildPoints = 0;
  check("Dług: przy 0 punktach nic z zamku na dług", !canPlaceUnit(game, "slonTrykacz", castle, elephantA).ok);
  game.buildPoints = 2;
  check("Dług: przy 2 punktach słoń (7) na dług - wolno", placeUnit(game, "slonTrykacz", castle, elephantA, 0).ok);
  game.buildPoints = 2;
  const second = canPlaceUnit(game, "slonTrykacz", castle, elephantB);
  check("Dług: drugi słoń na dług w tej samej turze - NIE wolno",
    !second.ok && second.reason === "Najpierw spłać dług (w następnej turze).");
  game.buildPoints = 8;
  check("Dług: za pełne punkty można dalej robić jednostki", canPlaceUnit(game, "slonTrykacz", castle, elephantB).ok);

  game.buildPoints = 0;
  let made = 0;
  for (let x = 0; x < game.cols; x++) {
    if (placeUnit(game, "shurikeniarz", castle, shapeCells(UNIT_TYPES.shurikeniarz.shape, x, 12, 0), 0).ok) made++;
  }
  check("Dług: przy 0 punktach nie da się zrobić mnóstwa jednostek (było 29!)", made === 0);

  endTurn(game);
  endTurn(game);   // znowu gracz 0 - dług spłacony
  check("Dług: po spłacie w następnej turze znowu można na dług", !hasDebt(game, 0) &&
    (() => { game.buildPoints = 2; return canPlaceUnit(game, "slonTrykacz", castle, elephantB).ok; })());
}

// =====================================================
//  ANIMACJE WALKI (animations.js)
// =====================================================

{
  // Każdy, kto może atakować, musi mieć swoją animację (inaczej nowa jednostka "biłaby" mieczem)
  const knownStyles = Object.keys(ATTACK_STYLE_GROUPS);
  const fighters = Object.keys(UNIT_TYPES).filter(key => UNIT_TYPES[key].attack > 0)
    .concat(Object.keys(BUILDING_TYPES).filter(key => BUILDING_TYPES[key].attack > 0));
  const missing = fighters.filter(key => !ATTACK_STYLES[key]);
  check("Animacje: każda walcząca jednostka i budynek ma styl ataku" + (missing.length ? " (brak: " + missing.join(", ") + ")" : ""),
    missing.length === 0);
  const unknownKeys = Object.keys(ATTACK_STYLES).filter(key => !UNIT_TYPES[key] && !BUILDING_TYPES[key]);
  check("Animacje: w stylach nie ma literówek w nazwach jednostek" + (unknownKeys.length ? " (" + unknownKeys.join(", ") + ")" : ""),
    unknownKeys.length === 0);
  check("Animacje: każdy styl ma czas trafienia > 0",
    knownStyles.every(style => styleTiming(style, 3).impact > 0 && styleTiming(style, 3).end >= styleTiming(style, 3).impact - 1));
  check("Animacje: wieża strzela strzałą, piechur macha mieczem, żaba liże językiem",
    ATTACK_STYLES.wiezaDrewniana === "arrow" && ATTACK_STYLES.piechur === "sword" && ATTACK_STYLES.zaba === "tongue");
}

{
  // Ataki przeciwnika przez internet: wykrywanie z porównania stanu PRZED i PO (detectRemoteAttacks)
  // "Zdjęcie" stanu gry - tak jak przychodzi z bazy (osobna kopia, nie te same obiekty)
  const snapshot = game => JSON.parse(JSON.stringify(game));

  // (a) jeden atak bez zniszczenia
  {
    const game = createGame(2, "mala");
    const archer = unitAt(game, "lucznik", 8, 2);
    const enemy = unitAt(game, "piechur", 10, 2, 0, 1);
    const before = snapshot(game);
    attack(game, archer, enemy);
    const hits = detectRemoteAttacks(before, snapshot(game));
    check("Online: wykryto 1 atak łucznika (bez zniszczenia, -1 życia)",
      hits.length === 1 && hits[0].attacker.id === archer.id && hits[0].target.id === enemy.id &&
      !hits[0].destroyed && hits[0].damage === 1);
  }
  // (b) atak ze zniszczeniem
  {
    const game = createGame(2, "mala");
    const soldier = unitAt(game, "piechur", 8, 2);
    const enemy = unitAt(game, "chlop", 9, 2, 0, 1);   // chłop ma 1 życie
    const before = snapshot(game);
    attack(game, soldier, enemy);
    const hits = detectRemoteAttacks(before, snapshot(game));
    check("Online: wykryto zniszczenie (cel zniknął z planszy)",
      hits.length === 1 && hits[0].destroyed && hits[0].attacker.id === soldier.id && hits[0].target.type === "chlop");
  }
  // (c) dwa ataki dwóch różnych atakujących w jednym stanie
  {
    const game = createGame(2, "mala");
    const archerA = unitAt(game, "lucznik", 8, 2);
    const archerB = unitAt(game, "lucznik", 8, 9);
    const enemyA = unitAt(game, "piechur", 10, 2, 0, 1);
    const enemyB = unitAt(game, "piechur", 10, 9, 0, 1);
    const before = snapshot(game);
    attack(game, archerA, enemyA);
    attack(game, archerB, enemyB);
    const hits = detectRemoteAttacks(before, snapshot(game));
    const pair = target => hits.find(h => h.target.id === target.id);
    check("Online: dwa ataki naraz - każdy cel ma swojego łucznika",
      hits.length === 2 && pair(enemyA).attacker.id === archerA.id && pair(enemyB).attacker.id === archerB.id);
  }
  // (d) ruch bez ataku
  {
    const game = createGame(2, "mala");
    const soldier = unitAt(game, "piechur", 8, 2);
    const before = snapshot(game);
    moveSquad(game, soldier, 1, 0);
    check("Online: sam ruch to nie atak", detectRemoteAttacks(before, snapshot(game)).length === 0);
  }
  // (e) atak i koniec tury w jednym stanie - atakujący dalej rozpoznany
  //     (endTurn zeruje attacksUsed dopiero na początku JEGO następnej tury)
  {
    const game = createGame(2, "mala");
    const archer = unitAt(game, "lucznik", 8, 2);
    const enemy = unitAt(game, "piechur", 10, 2, 0, 1);
    const before = snapshot(game);
    attack(game, archer, enemy);
    endTurn(game);
    const hits = detectRemoteAttacks(before, snapshot(game));
    check("Online: atak + koniec tury w jednym stanie - atakujący dalej rozpoznany",
      hits.length === 1 && hits[0].attacker && hits[0].attacker.id === archer.id);
  }
  // (f) przegapiona cała runda: licznik ataków wyzerował się i znów wzrósł - nie wiadomo, kto strzelał
  {
    const game = createGame(2, "mala");
    const archer = unitAt(game, "lucznik", 8, 2);
    const enemy = unitAt(game, "piechur", 10, 2, 0, 1);
    enemy.hp = 10;   // żeby przeżył dwa strzały
    attack(game, archer, enemy);
    const before = snapshot(game);   // łucznik ma już attacksUsed = 1
    endTurn(game);
    endTurn(game);                   // znowu tura łucznika - licznik wyzerowany
    attack(game, archer, enemy);     // i znowu 1
    const hits = detectRemoteAttacks(before, snapshot(game));
    check("Online: przegapiona runda - samo trafienie (attacker = null)",
      hits.length === 1 && hits[0].attacker === null && hits[0].target.id === enemy.id && hits[0].damage === 1);
  }
  // (g) łucznik strzelił i odszedł poza zasięg - liczymy od miejsca, gdzie stał
  {
    const game = createGame(2, "mala");
    const archer = unitAt(game, "lucznik", 8, 2);
    const enemy = unitAt(game, "piechur", 11, 2, 0, 1);
    const before = snapshot(game);
    attack(game, archer, enemy);
    archer.cells = [{ x: 3, y: 9 }];  // "odszedł" daleko (na skróty, bez zasad ruchu)
    const hits = detectRemoteAttacks(before, snapshot(game));
    check("Online: atakujący, który odszedł, dalej rozpoznany",
      hits.length === 1 && hits[0].attacker && hits[0].attacker.id === archer.id);
  }
}

// =====================================================
//  DŹWIĘKI (sound.js)
// =====================================================

{
  const everything = Object.keys(UNIT_TYPES).concat(Object.keys(BUILDING_TYPES));
  const noVoice = everything.filter(key => !SELECT_SOUNDS[key]);
  check("Dźwięki: każda jednostka i budynek ma swój głos przy zaznaczeniu" + (noVoice.length ? " (brak: " + noVoice.join(", ") + ")" : ""),
    noVoice.length === 0);
  const typos = Object.keys(SELECT_SOUNDS).filter(key => !UNIT_TYPES[key] && !BUILDING_TYPES[key])
    .concat(UPGRADED_UNITS.filter(key => !UNIT_TYPES[key]));
  check("Dźwięki: w listach nie ma literówek w nazwach" + (typos.length ? " (" + typos.join(", ") + ")" : ""), typos.length === 0);
  const noRecipe = Object.keys(SELECT_SOUND_GROUPS).filter(group => typeof SELECT_RECIPES[group] !== "function");
  check("Dźwięki: każdy głos ma przepis" + (noRecipe.length ? " (brak: " + noRecipe.join(", ") + ")" : ""), noRecipe.length === 0);
  const silentStyles = Object.keys(ATTACK_STYLE_GROUPS).filter(style => typeof SOUND_RECIPES[style] !== "function");
  check("Dźwięki: każdy styl ataku ma swój dźwięk" + (silentStyles.length ? " (brak: " + silentStyles.join(", ") + ")" : ""),
    silentStyles.length === 0);
  const events = ["click", "error", "turn", "era", "victory", "place", "recruit", "move", "hit", "destroyUnit", "destroyBuilding"];
  check("Dźwięki: są wszystkie dźwięki zdarzeń (tura, era, trafienie...)", events.every(name => typeof SOUND_RECIPES[name] === "function"));
  // Nagrania głosów: każdy plik istnieje i ma wpis z licencją
  const clipFiles = [...new Set(Object.values(VOICE_CLIPS).flat().map(clip => clip.file))];
  const missingFiles = clipFiles.filter(file => !fs.existsSync(path.join(__dirname, "..", "assets", "sounds", file + ".mp3")));
  check("Dźwięki: każde nagranie z VOICE_CLIPS jest w assets/sounds" + (missingFiles.length ? " (brak: " + missingFiles.join(", ") + ")" : ""),
    missingFiles.length === 0);
  const licenses = fs.readFileSync(path.join(__dirname, "..", "assets", "sounds", "LICENCJE.md"), "utf8");
  const noLicense = fs.readdirSync(path.join(__dirname, "..", "assets", "sounds")).filter(f => f.endsWith(".mp3") && !licenses.includes("`" + f + "`"));
  check("Dźwięki: każdy plik mp3 ma wpis w LICENCJE.md (CC0)" + (noLicense.length ? " (brak: " + noLicense.join(", ") + ")" : ""),
    noLicense.length === 0 && licenses.split("\n").filter(line => line.startsWith("| `")).every(line => line.includes("CC0")));
  check("Dźwięki: nagrania mają sensowne przycięcie (start >= 0, 0 < dur <= 3 s, gain > 0)",
    Object.values(VOICE_CLIPS).flat().every(c => c.start >= 0 && c.dur > 0 && c.dur <= 3 && c.gain > 0));
  // Muzyka: menu + 4 ery, każdy utwór ma plik, wpis z licencją i sensowne miejsca pętli
  const themes = ["menu", "era1", "era2", "era3", "era4"];
  const musicLicenses = fs.readFileSync(path.join(__dirname, "..", "assets", "music", "LICENCJE.md"), "utf8");
  check("Muzyka: jest utwór dla menu i dla każdej ery", themes.every(theme => MUSIC_TRACKS[theme]) && MAX_ERA === 4);
  check("Muzyka: każdy utwór ma plik w assets/music i wpis w LICENCJE.md",
    themes.every(theme => fs.existsSync(path.join(__dirname, "..", "assets", "music", MUSIC_TRACKS[theme].file + ".mp3")) &&
      musicLicenses.includes("`" + MUSIC_TRACKS[theme].file + ".mp3`")));
  check("Muzyka: pętla ma sens (start < koniec, dłużej niż przejście, głośność > 0)",
    themes.every(theme => { const t = MUSIC_TRACKS[theme]; return t.start >= 0 && t.end - t.start > 2 * MUSIC_FADE && t.gain > 0; }));
  check("Muzyka: bez przeglądarki setMusicTheme po cichu nic nie robi", (() => { setMusicTheme("era2"); return true; })());
  check("Dźwięki: bez przeglądarki playSound po cichu nic nie robi", (() => { playSound("cannon"); playSelectSound("unit", "slon"); return true; })());
}

// =====================================================
//  RUCH ILUSTRACJI (art-motion.js)
// =====================================================

{
  const allArt = ART_FILES.units.concat(ART_FILES.buildings);
  const unknown = Object.keys(ART_MOTION).filter(key => !allArt.includes(key));
  check("Ruch ilustracji: każdy wpis dotyczy istniejącej ilustracji" + (unknown.length ? " (" + unknown.join(", ") + ")" : ""), unknown.length === 0);
  const bad = [];
  for (const key of Object.keys(ART_MOTION)) {
    for (const r of ART_MOTION[key]) {
      const inside = r.x >= 0 && r.y >= 0 && r.w > 0 && r.h > 0 && r.x + r.w <= 512 && r.y + r.h <= 512;
      const okFixed = ["left", "right", "top", "bottom"].includes(r.fixed);
      if (!inside || !okFixed || !MOTION_KINDS[r.kind]) bad.push(key);
    }
  }
  check("Ruch ilustracji: prostokąty mieszczą się w 512×512, mają przyczepioną krawędź i znany rodzaj ruchu" +
    (bad.length ? " (" + [...new Set(bad)].join(", ") + ")" : ""), bad.length === 0);
  // Gotowe animacje: pliki są na miejscu, fragmenty mieszczą się w obrazku, dotyczą istniejących ilustracji
  const animProblems = [];
  for (const key of Object.keys(ART_ANIMS)) {
    const a = ART_ANIMS[key];
    if (!allArt.includes(key)) animProblems.push(key + ": nie ma takiej ilustracji");
    for (const file of [a.base, a.sheet]) if (!fs.existsSync(path.join(__dirname, "..", file))) animProblems.push(key + ": brak " + file);
    if (!(a.frames > 1 && a.frameMs > 0)) animProblems.push(key + ": zła liczba klatek");
    for (const r of a.regions) if (r.x < 0 || r.y < 0 || r.x + r.w > 512 || r.y + r.h > 512 || r.cols < 1) animProblems.push(key + ": fragment poza obrazkiem");
  }
  check("Animacje ilustracji: pliki są, fragmenty w obrazku" + (animProblems.length ? " (" + animProblems.join("; ") + ")" : ""), animProblems.length === 0);
  check("Ruch ilustracji: flagi są przynajmniej na 20 obrazkach",
    Object.values(ART_MOTION).flat().filter(r => r.kind === "flag").length >= 20);
}

// =====================================================
//  OPISY JEDNOSTEK I BUDYNKÓW (descriptions.js)
// =====================================================

{
  // Każda jednostka i każdy budynek ma opis
  const noUnit = Object.keys(UNIT_TYPES).filter(key => !UNIT_DESCRIPTIONS[key]);
  const noBuilding = Object.keys(BUILDING_TYPES).filter(key => !BUILDING_DESCRIPTIONS[key]);
  check("Opisy: każda jednostka ma opis" + (noUnit.length ? " (brak: " + noUnit.join(", ") + ")" : ""), noUnit.length === 0);
  check("Opisy: każdy budynek ma opis" + (noBuilding.length ? " (brak: " + noBuilding.join(", ") + ")" : ""), noBuilding.length === 0);

  // Nie ma opisów "sierot" (np. po zmianie nazwy jednostki w data.js)
  const orphans = Object.keys(UNIT_DESCRIPTIONS).filter(key => !UNIT_TYPES[key])
    .concat(Object.keys(BUILDING_DESCRIPTIONS).filter(key => !BUILDING_TYPES[key]));
  check("Opisy: każdy opis pasuje do jednostki/budynku" + (orphans.length ? " (" + orphans.join(", ") + ")" : ""), orphans.length === 0);

  // Bez cyfr (liczby się zmieniają) i nie za długie (ma się zmieścić na telefonie)
  const all = Object.entries(UNIT_DESCRIPTIONS).concat(Object.entries(BUILDING_DESCRIPTIONS));
  const withDigits = all.filter(([, text]) => /[0-9]/.test(text)).map(([key]) => key);
  check("Opisy: bez cyfr" + (withDigits.length ? " (" + withDigits.join(", ") + ")" : ""), withDigits.length === 0);
  const tooLong = all.filter(([, text]) => text.length > 330).map(([key, text]) => key + " " + text.length);
  check("Opisy: najwyżej 330 znaków" + (tooLong.length ? " (" + tooLong.join(", ") + ")" : ""), tooLong.length === 0);

  // Opis nie zdradza tajnych kodów
  const leaks = all.filter(([, text]) => Object.keys(CHEAT_CODES).concat(ERA_CODE, TOWER_CODE, NO_LIMIT_CODE).some(code => text.includes(code))).map(([key]) => key);
  check("Opisy: nie zdradzają tajnych kodów" + (leaks.length ? " (" + leaks.join(", ") + ")" : ""), leaks.length === 0);
}

// =====================================================
//  EKRAN ŁADOWANIA (preload.js)
// =====================================================

{
  // Każdy plik z listy "wczytaj z góry" naprawdę istnieje (literówka = pasek nigdy nie dojdzie do 100%)
  const urls = preloadImageUrls().concat(voiceClipFiles().map(name => voiceFolder + name + ".mp3"));
  const missing = urls.filter(url => !fs.existsSync(path.join(__dirname, "..", url)));
  check("Ładowanie: wszystkie pliki z listy istnieją" + (missing.length ? " (brak: " + missing.join(", ") + ")" : ""), missing.length === 0);
  check("Ładowanie: są wszystkie ilustracje i animacje",
    preloadImageUrls().length === ART_FILES.units.length + ART_FILES.buildings.length + Object.keys(ART_ANIMS).length * 2);
  check("Ładowanie: każde nagranie głosu tylko raz", new Set(voiceClipFiles()).size === voiceClipFiles().length && voiceClipFiles().length > 0);
  check("Ładowanie: muzyki NIE wczytujemy z góry (za duża)", !urls.some(url => url.includes("assets/music/")));
}

{
  // Koniec gry po animacji ostatniego ciosu (animations.js).
  // Zegar animacji "zamrażamy" i przesuwamy ręcznie - jak /time set w Minecrafcie.
  const setClock = ms => vm.runInThisContext("frozenClock = " + ms);
  clearAttackEffects();
  const game = createGame(2, "mala");
  const peasant = objectsOf(game, 0, "chlop")[0];
  const townHall = objectsOf(game, 1, "ratusz")[0];
  let shown = 0;
  const show = () => { shown++; };

  // Cios niszczący: miecz trafia po 220 ms, potem cel blednie 800 ms -> walka trwa do 1020 ms
  setClock(1000);
  startAttackEffect(peasant, townHall, true, 12);
  showEndAfterFight(show);
  setClock(1500);
  updatePendingEnd();
  check("Koniec gry: w trakcie animacji ekran końca czeka", shown === 0 && hasPendingEnd());
  setClock(2100);
  updatePendingEnd();   // walka właśnie ucichła - zaczyna się krótka pauza
  setClock(2300);
  updatePendingEnd();
  check("Koniec gry: tuż po animacji jeszcze krótka pauza", shown === 0);
  setClock(2550);
  updatePendingEnd();
  check("Koniec gry: po pauzie ekran końca pokazuje się raz", shown === 1 && !hasPendingEnd());
  updatePendingEnd();
  check("Koniec gry: drugi raz się nie pokazuje", shown === 1);

  // Wyjście do MENU w trakcie czekania kasuje ekran końca
  showEndAfterFight(show);
  cancelPendingEnd();
  setClock(9000);
  updatePendingEnd();
  check("Koniec gry: skasowany (MENU) już się nie pokazuje", shown === 1);

  // Bezpiecznik: nawet gdy walka trwa bez końca, po 3 s ekran końca i tak się pokaże
  setClock(10000);
  showEndAfterFight(show);
  startAttackEffect(peasant, townHall, true, 12);
  setClock(12900);
  startAttackEffect(peasant, townHall, true, 12);   // kolejna animacja - dalej "się bije"
  setClock(13000);
  updatePendingEnd();
  check("Koniec gry: bezpiecznik pokazuje ekran końca po 3 s", shown === 2);
  clearAttackEffects();   // odmrażamy zegar
}

// =====================================================
//  WYNIK
// =====================================================
console.log("");
console.log("Wynik: " + passed + " ✅, " + failed + " ❌");
if (failed > 0) process.exit(1);
