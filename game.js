// =====================================================
//  DWA BLANKI II - ekrany, rysowanie i myszka
//  (dane są w data.js, zasady w rules.js)
// =====================================================

// --- Ustawienia (skrzynie z wartościami - zmieniaj śmiało!) ---

const GRID = 20;            // rozmiar jednej kratki na kartce (w pikselach)
const LINE_WIDTH = 4;       // grubość czarnych linii
const HOVER_COLOR = "#ffe066";        // kolor ramki wybranej jednostki na planszy
const SELECTED_COLOR = "#dcebff";     // kolor wybranego przycisku (np. zakładka BUDYNKI)

// Nowy wygląd (kolory jak w makiecie context/design/propozycja-ui.html)
const INK_COLOR = "#17171c";          // czarny "długopis" - ramki i napisy
const ACCENT_COLOR = "#ffd23f";       // żółty: przycisk pod myszką i ważne przyciski (KONIEC TURY)
const ACCENT_HOVER_COLOR = "#ffc21a"; // ważny przycisk pod myszką - trochę ciemniejszy żółty
const TITLE_SHADOW_COLOR = "#a9c1dc"; // niebieski cień pod wielkimi napisami

// Czcionki (pliki są w assets/fonts/, podpięte w style.css).
// Na końcu każdej listy jest czcionka "zapasowa", gdyby plik się nie wczytał.
const FONTS = {
  title: "Bungee, 'Arial Black', sans-serif",     // wielkie tytuły
  ui: "Rubik, 'Segoe UI', Arial, sans-serif",      // napisy i przyciski
  hand: "Caveat, 'Comic Sans MS', cursive",        // dopiski "pisane ręcznie"
};
const FONT_WAIT_MS = 1500;  // najdłużej tyle czekamy na czcionki przed startem gry

const BOT_STEP_MS = 500;        // co ile milisekund bot robi jeden krok (500 = pół sekundy)
const BOT_FAST_AFTER = 20;      // po tylu krokach w jednej turze bot przyspiesza (duża armia)...
const BOT_FAST_STEP_MS = 150;   // ...i robi krok co tyle milisekund

const BOARD_PADDING = 14;   // odstęp planszy od brzegu jej canvasu (żeby gruba ramka się mieściła)

// --- Przygotowanie canvasów: mamy DWIE "kartki" ---
//  boardCanvas = plansza w trakcie gry (jej rozmiar dopasowuje się do okna)
//  cardCanvas  = stara kartka 800×600 dla ekranów, które jeszcze są na canvasie:
//                zwycięstwo i gra przez internet (MULTIPLAYER) - przeniesiemy je w fazie 6
const boardCanvas = document.getElementById("board");
const cardCanvas = document.getElementById("game");

// canvas i ctx = kartka i "pędzel", którymi rysujemy TERAZ. Cały kod rysujący używa właśnie ich,
// a pętla gry przed rysowaniem "bierze do ręki" właściwą kartkę (useCanvas).
let canvas = cardCanvas;
let ctx = cardCanvas.getContext("2d");
let viewWidth = cardCanvas.width;    // szerokość kartki w jednostkach, w których rysujemy
let viewHeight = cardCanvas.height;  // wysokość (na planszy = piksele CSS, na starej kartce = 800×600)

// Rozmiar planszy na ekranie (ustawia resizeBoardCanvas): piksele CSS i gęstość ekranu
const boardSize = { width: 0, height: 0, ratio: 1 };

// Bierze do ręki kartkę "which" (boardCanvas albo cardCanvas)
function useCanvas(which) {
  canvas = which;
  ctx = which.getContext("2d");
  if (which === boardCanvas) {
    viewWidth = boardSize.width;
    viewHeight = boardSize.height;
    // Ekran "retina": canvas ma więcej pikseli niż CSS - rysujemy w pikselach CSS, a skalę dokłada setTransform
    ctx.setTransform(boardSize.ratio, 0, 0, boardSize.ratio, 0, 0);
  } else {
    viewWidth = which.width;
    viewHeight = which.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
}

// --- Stan programu (to, co zmienia się w czasie) ---
const mouse = { x: -1, y: -1 };  // gdzie jest myszka
let message = "";                // napis pokazywany po kliknięciu
let time = 0;                    // licznik czasu do animacji

// Na którym ekranie jesteśmy: "loading", "title", "singleMenu", "editorSetup", "botSetup", "credits", "game", "victory",
// a w grze przez internet (online.js) także "multiMenu", "searching" i "onlineEnd".
// Ekrany menu to strona HTML (ui-menu.js: HTML_SCREENS), reszta jest rysowana na canvasie.
// Na start: ekran ładowania (preload.js) - chyba że adres testowy "?ekran=..." mówi, gdzie iść.
let currentScreen = new URLSearchParams(window.location.search).get("ekran") ? "title" : "loading";

// Ustawienia wybrane w edytorze
const setup = {
  playerCount: 2,
  sizeKey: "mala",
  // Kraj każdego z 8 możliwych graczy (numer w COUNTRIES) - na start po kolei z listy
  countries: [0, 1, 2, 3, 4, 5, 6, 7],
};

// Ustawienia wybrane na ekranie 1 VS BOT (osobne od EDYTORA)
const botSetup = {
  countries: [0, 8],     // [twój kraj, kraj bota] - na start czerwony kontra niebieski
  mode: "offensive",     // "offensive" (ofensywny) albo "defensive" (defensywny)
  sizeKey: "mala",
};

// Gra z botem: null = nie (EDYTOR albo gra przez internet),
// albo { humanSlot: 0, botSlot: 1, mode } - gracz 0 to ty, gracz 1 to bot
let vsBot = null;

// Zmienia kraj gracza "index" w liście "countries" o krok w lewo (-1) albo w prawo (+1);
// po ostatnim jest znowu pierwszy
function changeCountry(countries, index, step) {
  const count = COUNTRIES.length;
  countries[index] = (countries[index] + step + count) % count;
}

let game = null;   // stan gry (tworzy go createGame z rules.js)
let board = null;  // gdzie i jak duża jest plansza na ekranie

// Co gracz teraz robi na planszy:
// null = nic, albo { kind: "building" lub "unit", key: typ, rotation: 0-3 }
let action = null;
let selectedBuildingId = null;  // numer klikniętego budynku (żeby zrobić w nim jednostki)
let selectedUnitId = null;      // numer klikniętej jednostki (żeby nią ruszyć)
let selectedAnchor = null;      // kratka jednostki, którą kliknęliśmy - "uchwyt" do przesuwania
let reachableMoves = new Map(); // dokąd może dojść oddział: "dx,dy" -> koszt
let attackTargets = [];         // wrogowie, których wybrana jednostka może teraz zaatakować
let attackInfo = "";            // napis po ataku, np. "Trafienie! -2 życia"
let toastShownAt = 0;           // kiedy ostatnio ustawiono message albo attackInfo (dymek nad planszą)

// Komunikat "dlaczego nie można" (czerwony). Zawsze przez tę funkcję, a nie "message = ...",
// bo dymek nad planszą (ui-panel.js) musi wiedzieć, KIEDY go ustawiono - nawet gdy tekst
// jest taki sam jak poprzednio (np. drugi raz ten sam błąd).
// silent = bez dźwięku błędu (np. zwykła informacja "Nowa jednostka ruszy się w następnej turze")
function setMessage(text, silent) {
  message = text;
  if (text !== "") toastShownAt = performance.now();
  if (text !== "" && !silent && currentScreen === "game") playSound("error");   // sound.js
}

// Wynik akcji, np. "Trafienie! -2 życia" (niebieski). Też pokazuje dymek.
function setAttackInfo(text) {
  attackInfo = text;
  if (text !== "") toastShownAt = performance.now();
}
let showTurnBanner = false;     // czy pokazać duży napis "Tura gracza X"
let turnBannerNote = "";        // dodatkowa linijka na banerze, np. "Czerwony wchodzi w erę feudalną!"
let buildTab = "budynki";       // która zakładka budowania jest otwarta: "budynki" albo "obrona"

// Ramka myszki (zaznaczanie kilku jednostek, żeby zrobić z nich oddział)
let dragStart = null;           // gdzie wciśnięto myszkę na planszy ({x, y} w pikselach) albo null
let isDragging = false;         // czy myszka przesunęła się na tyle, że rysujemy ramkę
const DRAG_MIN_PIXELS = 6;      // o ile trzeba przesunąć myszkę, żeby to była ramka, a nie kliknięcie

// Zmienia ekran i czyści stary komunikat
function goToScreen(screenName) {
  currentScreen = screenName;
  // Każda zmiana ekranu kasuje czekający ekran końca (animations.js) - np. MENU w trakcie
  // pauzy po ostatnim ciosie nie może potem pokazać zwycięstwa nad menu
  cancelPendingEnd();
  if (screenName === "victory") playSound("victory");   // fanfara zwycięstwa (sound.js)
  setMessage("");
  mouse.x = -1;   // na nowym ekranie myszka jeszcze "nigdzie nie jest"
  mouse.y = -1;
  if (screenName !== "multiMenu") hideCaptcha();   // okienko captchy tylko w MULTIPLAYER
  if (screenName !== "game") {
    clearChat();          // czat jest tylko w grze (chat.js)
    clearAttackEffects(); // stare animacje walki nie mogą "wskoczyć" do następnej gry (animations.js)
    boardDesign = null;   // tło z kodu trwa do końca gry (designs.js)
  }
  showHtmlScreen(screenName);   // ui-menu.js: pokaż stronę HTML albo canvas
}

// =====================================================
//  RYSOWANIE KARTKI
// =====================================================

// Rysuje tło jak w zeszycie w kratkę
function drawPaper() {
  ctx.fillStyle = "#fbfaf4";
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  ctx.strokeStyle = "rgba(61, 123, 253, 0.13)";  // jasnoniebieska kratka (prześwituje przez nią kartka)
  ctx.lineWidth = 1;

  // Linie pionowe - pętla idzie co jedną kratkę
  for (let x = 0; x <= viewWidth; x += GRID) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, viewHeight);
    ctx.stroke();
  }

  // Linie poziome
  for (let y = 0; y <= viewHeight; y += GRID) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(viewWidth, y);
    ctx.stroke();
  }
}

// =====================================================
//  NAPISY I PRZYCISKI (wspólne dla wszystkich ekranów)
// =====================================================

// Składa opis czcionki dla canvasu, np. "700 20px Rubik, ..."
// kind = "title" (Bungee), "ui" (Rubik, domyślnie) albo "hand" (Caveat)
function fontFor(size, kind) {
  if (kind === "title") return "400 " + size + "px " + FONTS.title;  // Bungee ma tylko jedną grubość
  if (kind === "hand") return "700 " + size + "px " + FONTS.hand;
  return "700 " + size + "px " + FONTS.ui;
}

// Ustawia czcionkę tak, żeby napis zmieścił się w szerokości maxWidth.
// Zaczyna od rozmiaru size i zmniejsza o 1, aż się zmieści (ale nie mniej niż minSize).
// Zwraca rozmiar, który wyszedł.
function fitFont(text, size, kind, maxWidth, minSize) {
  ctx.font = fontFor(size, kind);
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size--;
    ctx.font = fontFor(size, kind);
  }
  return size;
}

// Wielki napis na środku u góry ekranu (z niebieskim cieniem)
function drawBigTitle(text, y, size) {
  size = fitFont(text, size, "title", canvas.width - 60, 20);  // długi napis zmniejszamy
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Najpierw "cień" przesunięty trochę w bok, potem właściwy napis
  const shadow = Math.round(size * 0.06);
  ctx.fillStyle = TITLE_SHADOW_COLOR;
  ctx.fillText(text, canvas.width / 2 + shadow, y + shadow);
  ctx.fillStyle = INK_COLOR;
  ctx.fillText(text, canvas.width / 2, y);
}

// Zwykły napis (align = "left", "center" albo "right")
function drawText(text, x, y, size, color, align) {
  ctx.font = fontFor(size, "ui");
  ctx.fillStyle = color;
  ctx.textAlign = align || "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

// Rysuje ścieżkę prostokąta z zaokrąglonymi rogami (r = promień rogu).
// Sama ścieżka - kolor i ramkę dodaje ten, kto ją wywołuje (fill / stroke).
function roundedRectPath(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);  // róg nie może być większy niż połowa boku
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);  // prawy górny róg
  ctx.arcTo(x + w, y + h, x, y + h, r);  // prawy dolny
  ctx.arcTo(x, y + h, x, y, r);          // lewy dolny
  ctx.arcTo(x, y, x + w, y, r);          // lewy górny
  ctx.closePath();
}

// "Gruby" prostokąt jak w makiecie: zaokrąglone rogi, czarna ramka i twardy cień pod spodem
// (cień = ten sam kształt przesunięty o "depth" pikseli w dół - wygląda jak wypukły klocek)
function drawChunkyBox(x, y, w, h, radius, depth, fillColor) {
  ctx.fillStyle = INK_COLOR;
  roundedRectPath(x, y + depth, w, h, radius);
  ctx.fill();

  ctx.fillStyle = fillColor;
  roundedRectPath(x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 3;
  ctx.stroke();
}

// Sprawdza, czy punkt (px, py) jest w środku prostokąta (np. przycisku)
function isInside(px, py, btn) {
  return px >= btn.x && px <= btn.x + btn.w &&
         py >= btn.y && py <= btn.y + btn.h;
}

// Rysuje jeden przycisk - zaokrąglony, z twardym cieniem jak w makiecie.
// Biały; niebieskawy, gdy jest wybrany (btn.selected); żółty, gdy myszka jest nad nim.
// btn.primary = ważny przycisk (START, KONIEC TURY) - żółty zawsze.
// Pod myszką przycisk "podskakuje" o 1 piksel do góry, a cień robi się głębszy.
function drawButton(btn) {
  const hovered = isInside(mouse.x, mouse.y, btn);

  let fill = "#ffffff";
  if (btn.selected) fill = SELECTED_COLOR;
  if (btn.primary) fill = ACCENT_COLOR;
  if (hovered) fill = btn.primary ? ACCENT_HOVER_COLOR : ACCENT_COLOR;

  // Mały przycisk = mniejszy cień i mniejsze rogi (żeby nie wchodził na sąsiada)
  const depth = (btn.h >= 40 ? 4 : 3) + (hovered ? 1 : 0);
  const radius = Math.min(14, btn.h / 3);
  const lift = hovered ? -1 : 0;
  drawChunkyBox(btn.x, btn.y + lift, btn.w, btn.h, radius, depth, fill);

  // Za długi napis? Zmniejszamy czcionkę, aż się zmieści w przycisku (ale nie mniej niż 9)
  const size = fitFont(btn.label, btn.fontSize || 26, "ui", btn.w - 12, 9);
  drawText(btn.label, btn.x + btn.w / 2, btn.y + lift + btn.h / 2 + 1, size, INK_COLOR);
}

// Napis, który pojawia się po kliknięciu (np. "wkrótce!")
function drawMessage(y) {
  if (message === "") return; // nic nie kliknięto - nic nie rysujemy
  drawText(message, canvas.width / 2, y, 20, "#c0392b");
}

// =====================================================
//  PRZYCISKI EKRANÓW NA CANVASIE (zwycięstwo, online)
//  Każdy przycisk: napis, pozycja (x, y), rozmiar (w, h)
//  i onClick - co się dzieje po kliknięciu.
//  Przyciski menu i gry są w HTML - patrz ui-menu.js i ui-panel.js.
// =====================================================

// Lista rzeczy do kupienia w panelu wybranego budynku (pokazuje ją ui-panel.js):
//  - jednostki do zrobienia, np. Pikinier (koszt 1)
//  - ulepszenia, np. ↑ Halabardnik (koszt 4)
//  - badania w uniwersytecie, np. Zbadaj: Proch (koszt 4)
// Każda rzecz: kind + key (jaki obrazek pokazać), name, cost, hint (podpowiedź po najechaniu),
// selected (czy właśnie to stawiamy) i onClick (co zrobić po kliknięciu).
function getBuildingMenu(building) {
  const items = [];

  for (const key of getRecruitOptions(game, building)) {
    items.push({
      kind: "unit", key: key,
      name: UNIT_TYPES[key].name,
      cost: unitCost(key),
      selected: action !== null && action.key === key,
      onClick: () => startPlacing("unit", key),
    });
  }
  for (const up of getUpgradeOptions(game, building)) {
    const fromName = UNIT_TYPES[up.from].name;
    const toName = UNIT_TYPES[up.to].name;
    items.push({
      kind: "unit", key: up.to,
      name: "↑ " + toName,
      cost: UPGRADE_COST,
      hint: "Ulepszenie: wszyscy " + fromName + " staną się: " + toName + ".",
      onClick: () => buyFromMenu(buyUpgrade(game, building, up.from), "Ulepszono: " + fromName + " → " + toName + "!"),
    });
  }
  for (const key of getResearchOptions(game, building)) {
    items.push({
      kind: "research", key: key,
      name: "Zbadaj: " + RESEARCH[key].name,
      cost: RESEARCH_COST,
      hint: RESEARCH[key].info,
      onClick: () => buyFromMenu(buyResearch(game, building, key), "Zbadano: " + RESEARCH[key].name + "!"),
    });
  }
  return items;
}

// Po kliknięciu ulepszenia/badania: pokazujemy wynik w panelu
function buyFromMenu(result, successText) {
  if (!result.ok) {
    setMessage(result.reason);
    return;
  }
  setMessage("");
  setAttackInfo(successText);   // niebieski napis w panelu
  refreshReachable();
  afterAction();
}

// Budowle z wybranej zakładki, które gracz może już stawiać (wg ery)
function getBuildableKeys() {
  const era = game.players[game.current].era;
  return Object.keys(BUILDING_TYPES).filter(key => {
    const type = BUILDING_TYPES[key];
    return type.canBuild && type.era <= era && type.group === buildTab;
  });
}

function getVictoryButtons() {
  // Po grze z botem NOWA GRA wraca do ustawień 1 VS BOT, a po EDYTORZE - do EDYTORA
  const newGameScreen = isBotGame() ? "botSetup" : "editorSetup";
  return [
    { label: "NOWA GRA", x: 260, y: 400, w: 280, h: 60,
      onClick: () => goToScreen(newGameScreen) },
    { label: "MENU", x: 260, y: 480, w: 280, h: 60,
      onClick: () => goToScreen("title") },
  ];
}

// Zwraca przyciski ekranu, na którym teraz jesteśmy
function getButtons() {
  if (currentScreen === "victory") return getVictoryButtons();
  if (currentScreen === "multiMenu") return getMultiMenuButtons();   // online.js
  if (currentScreen === "searching") return getSearchingButtons();   // online.js
  if (currentScreen === "onlineEnd") return getOnlineEndButtons();   // online.js
  return [];
}

// Krótki opis, jak gra bot w danym trybie (pokazuje go ekran 1 VS BOT w ui-menu.js)
function botModeInfo(mode) {
  if (mode === "offensive") return "Zbiera " + BOT_ARMY_TO_ATTACK + " wojaków i rusza do ataku.";
  return "Broni bazy. Walczy, gdy podejdziesz na " + BOT_DEFEND_RADIUS + " pól.";
}

// =====================================================
//  GRA - plansza
// =====================================================

// Tworzy nową grę z ustawień edytora i przechodzi na ekran gry
function startGame() {
  if (online) leaveOnlineGame();   // na wszelki wypadek: EDYTOR to nie gra przez internet
  vsBot = null;                    // ...i nie gra z botem
  game = createGame(setup.playerCount, setup.sizeKey, setup.countries);
  resetView();             // board-view.js: nowa gra = kamera od nowa
  clearSelection();
  clearChat();             // nowa gra = pusty czat
  showTurnBanner = true;   // na start pokazujemy, kto zaczyna
  goToScreen("game");
}

// Dopasowuje canvas planszy do miejsca, które dał mu CSS (.board-wrap).
// Woła ją "obserwator rozmiaru" (ResizeObserver) - za każdym razem, gdy zmienia się okno.
// Wielkość kratki i to, którą część planszy widać, ustawia potem setupBoard (board-view.js).
function resizeBoardCanvas() {
  const width = Math.floor(boardCanvas.clientWidth);
  const height = Math.floor(boardCanvas.clientHeight);
  if (width === 0 || height === 0) return;   // ekran gry schowany - nie ma czego mierzyć
  const ratio = window.devicePixelRatio || 1;
  boardSize.width = width;
  boardSize.height = height;
  boardSize.ratio = ratio;
  // Canvas ma tyle pikseli, ile naprawdę ma ekran (ostry obraz na telefonach)
  boardCanvas.width = Math.round(width * ratio);
  boardCanvas.height = Math.round(height * ratio);
  setupBoard();
}

new ResizeObserver(resizeBoardCanvas).observe(boardCanvas);

// =====================================================
//  GRA PRZEZ INTERNET - "haczyki" (reszta jest w online.js)
// =====================================================

// Czy teraz mogę coś robić? W EDYTORZE zawsze tak.
// Przez internet - tylko w swojej turze (online.mySlot = mój numer gracza).
// Z botem - tylko w swojej turze (w turze bota patrzymy).
function isMyTurn() {
  if (online) return game.current === online.mySlot;
  if (isBotGame()) return game.current === vsBot.humanSlot;
  return true;
}

// =====================================================
//  GRA Z BOTEM (mózg bota jest w bot.js)
// =====================================================

// Czy to gra z botem? (gra przez internet nigdy nią nie jest)
function isBotGame() {
  return vsBot !== null && !online;
}

// Tworzy grę 1 VS BOT z ustawień ekranu 1 VS BOT. Ty jesteś graczem 0 i zaczynasz.
function startBotGame() {
  if (online) leaveOnlineGame();
  game = createGame(2, botSetup.sizeKey, botSetup.countries);
  vsBot = { humanSlot: 0, botSlot: 1, mode: botSetup.mode };
  resetBotClock();
  resetView();   // board-view.js: nowa gra = kamera od nowa
  clearSelection();
  clearChat();
  turnBannerNote = "";
  showTurnBanner = true;   // "TWOJA TURA" - kliknij, aby zacząć
  goToScreen("game");
}

let botStepsThisTurn = 0;   // ile kroków bot zrobił w tej turze (do przyspieszenia i bezpiecznika)
let botLastStepAt = 0;      // kiedy bot zrobił ostatni krok (w milisekundach)
let botLastObjectId = null; // obiekt bota z ostatniego kroku (dostaje pomarańczową ramkę)
let botStepInfo = "";       // napis w panelu, np. "Bot stawia: Koszary"

// Zeruje zegar bota - pierwszy krok będzie dopiero za BOT_STEP_MS.
// Czyści też ramkę i napis z poprzedniej tury bota.
function resetBotClock() {
  botStepsThisTurn = 0;
  botLastStepAt = Date.now();
  botLastObjectId = null;
  botStepInfo = "";
}

// Czy bot ma teraz grać? Tylko na ekranie gry, w jego turze, gdy nikt nie wygrał i nie ma banera
function isBotTurnNow() {
  return currentScreen === "game" && isBotGame() && game.winner === null &&
    game.current === vsBot.botSlot && !showTurnBanner;
}

// Ile czekać przed następnym krokiem: na początku tury powoli, przy długiej turze szybciej
function botStepDelay() {
  return botStepsThisTurn >= BOT_FAST_AFTER ? BOT_FAST_STEP_MS : BOT_STEP_MS;
}

// Wołane co klatkę: gdy minął czas - bot robi JEDEN krok
function runBotStep() {
  if (!isBotTurnNow()) return;
  // Trwa animacja ataku? Czekamy, aż się skończy - a potem jeszcze zwykłą przerwę między krokami
  // (inaczej szybki bot robiłby kilka ataków naraz i nie dałoby się nadążyć)
  if (isAttackAnimating()) {
    botLastStepAt = Date.now();
    return;
  }
  if (Date.now() - botLastStepAt < botStepDelay()) return;
  botLastStepAt = Date.now();
  botStepsThisTurn++;

  let step = getBotStep(game, vsBot.mode);
  if (botStepsThisTurn >= BOT_MAX_STEPS) step = { type: "endTurn" };   // bezpiecznik (bot.js)
  // Cel ataku zapamiętujemy PRZED krokiem - zniszczony zniknie z planszy
  const target = step.type === "attack" ? findObjectById(game, step.targetId) : null;
  // Kolor bota też PRZED krokiem - nowa era kończy turę i zmienia game.current
  const botName = game.players[vsBot.botSlot].colorName;
  const result = doBotStep(game, step);
  if (!result.ok) console.warn("Bot: nieudany krok", step, result.reason);

  // Co bot zrobił? Ramka na planszy + napis w panelu (bot.js)
  botLastObjectId = getBotStepObjectId(game, step);
  botStepInfo = describeBotStep(game, step, result, target);
  // Atak bota ma tę samą animację co twój (animations.js)
  if (step.type === "attack" && result.ok) {
    const attacker = findObjectById(game, step.attackerId);
    if (attacker) startAttackEffect(attacker, target, result.destroyed, result.damage);
  }

  // Bot wygrał? Ekran końca - gdy skończy się animacja ostatniego ciosu (animations.js).
  // (Nie kończymy tury - po wygranej endTurn oddałby turę z powrotem botowi,
  // bo nie ma już innego żywego gracza. Bot sam przestaje grać: isBotTurnNow sprawdza winner.)
  if (game.winner !== null) {
    showEndAfterFight(() => goToScreen("victory"));
    return;
  }
  // Tura bota się skończyła (koniec tury albo nowa era) - teraz twoja tura
  if (game.current !== vsBot.botSlot) {
    botStepsThisTurn = 0;
    botLastObjectId = null;
    clearSelection();
    setMessage("");
    // Nowa era bota? Napis na twoim banerze (tak jak przy erze gracza w goToNextEra)
    turnBannerNote = step.type === "advanceEra" && result.ok
      ? botName + " przechodzi do " + ERA_GENITIVE[result.era] + "!"
      : "";
    showTurnBanner = true;
    playSound(turnBannerNote ? "era" : "turn");   // twoja tura (a jeśli bot wszedł w erę - fanfara)
  }
}

// Wołamy po KAŻDEJ zmianie stanu gry (budowa, ruch, atak, ulepszenie, era, koniec tury).
// Przez internet wysyła "zapis świata" do bazy; w EDYTORZE nic nie robi.
function afterAction() {
  if (online) sendMyState();
}

// Przyszedł nowy stan gry z bazy (ruch przeciwnika albo start gry) - podmieniamy nasz.
function applyRemoteState(newGame) {
  const previous = game;
  game = newGame;

  // Pierwszy stan gry: wchodzimy na planszę
  if (currentScreen !== "game") {
    resetView();   // board-view.js: nowa gra = kamera od nowa
    clearSelection();
    turnBannerNote = "";
    showTurnBanner = true;   // na start każdy widzi, kto zaczyna
    goToScreen("game");
    return;
  }

  // Czy przeciwnik wszedł w nową erę? Pokażemy to na banerze
  turnBannerNote = "";
  game.players.forEach((player, index) => {
    const before = previous && previous.players[index];
    if (before && player.era > before.era) {
      turnBannerNote = player.colorName + " przechodzi do " + ERA_GENITIVE[player.era] + "!";
    }
  });

  // Ataki przeciwnika: porównujemy stan przed i po - i pokazujemy te same animacje co u siebie
  showRemoteAttacks(previous, game);   // animations.js

  if (!previous || previous.current !== game.current) {
    // Zmieniła się tura
    clearSelection();
    setMessage("");
    if (isMyTurn()) {
      showTurnBanner = true;   // "TWOJA TURA"
      playSound(turnBannerNote ? "era" : "turn");
    }
  } else {
    // Ta sama tura: zaznaczenie zostaje, jeśli obiekt dalej istnieje
    const stillThere = id => id === null || game.objects.some(obj => obj.id === id);
    if (!stillThere(selectedUnitId) || !stillThere(selectedBuildingId)) clearSelection();
    refreshReachable();
  }
}

// =====================================================
//  GRA - akcje gracza
// =====================================================

// Zwraca kliknięty budynek, jeśli należy do gracza, który ma turę (albo null)
function getSelectedBuilding() {
  if (selectedBuildingId === null) return null;
  const building = game.objects.find(obj => obj.id === selectedBuildingId);
  if (!building || building.owner !== game.current) return null;
  return building;
}

// Zwraca klikniętą jednostkę, jeśli należy do gracza, który ma turę (albo null)
function getSelectedUnit() {
  if (selectedUnitId === null) return null;
  const unit = game.objects.find(obj => obj.id === selectedUnitId);
  if (!unit || unit.owner !== game.current) return null;
  return unit;
}

// Odznacza wszystko: budynek, jednostkę i stawianie
function clearSelection() {
  action = null;
  selectedBuildingId = null;
  selectedUnitId = null;
  selectedAnchor = null;
  reachableMoves = new Map();
  attackTargets = [];
  inspectedId = null;   // podglądany wróg (online.js) też przestaje być pokazany
  setAttackInfo("");
}

// Wybiera jednostkę i liczy, dokąd może dojść jej oddział
function selectUnit(unit, cell) {
  clearSelection();
  selectedUnitId = unit.id;
  selectedAnchor = cell;
  refreshReachable();
  playSelectSound("unit", unit.type);   // "głos" jednostki (sound.js)
  if (unit.isNew) setMessage("Nowa jednostka - ruszy się w następnej turze.", true);
}

// Liczy od nowa pola, na które może dojść oddział wybranej jednostki, i cele do ataku.
// Robimy to tylko po kliknięciu, ruchu i ataku, a nie co klatkę (bo to sporo liczenia).
function refreshReachable() {
  const unit = getSelectedUnit();
  const squad = unit ? getSquadOfUnit(game, unit) : null;
  reachableMoves = squad ? getReachableMoves(game, squad) : new Map();
  const attacker = getSelectedAttacker();
  attackTargets = attacker ? getAttackTargets(game, attacker) : [];
}

// Prostokąt ramki w pikselach: { left, top, right, bottom } (niezależnie, w którą stronę ciągniemy)
function frameRect(from, to) {
  return {
    left: Math.min(from.x, to.x),
    top: Math.min(from.y, to.y),
    right: Math.max(from.x, to.x),
    bottom: Math.max(from.y, to.y),
  };
}

// Koniec ramki: twoje jednostki, które mają choć jedną kratkę w ramce, tworzą oddziały
// (te, które się stykają). Potem wybieramy pierwszą grupę, żeby od razu można było nią ruszyć.
function finishFrame(from, to) {
  const rect = frameRect(from, to);
  const picked = game.objects.filter(obj =>
    obj.kind === "unit" && obj.owner === game.current &&
    obj.cells.some(c => {
      // Środek kratki musi leżeć w ramce
      const p = cellToPixel(c.x, c.y);
      const cx = p.x + board.cell / 2;
      const cy = p.y + board.cell / 2;
      return cx >= rect.left && cx <= rect.right && cy >= rect.top && cy <= rect.bottom;
    })
  );

  clearSelection();
  setMessage("");
  if (picked.length === 0) return;

  const groups = formSquads(game, picked.map(unit => unit.id));
  if (groups.length === 0) {
    setMessage("Nowe jednostki ruszą się w następnej turze.", true);
    return;
  }
  // Najpierw wybieramy największą grupę
  groups.sort((a, b) => b.length - a.length);
  const first = game.objects.find(obj => obj.id === groups[0][0]);
  selectUnit(first, first.cells[0]);
  const squadCount = groups.filter(group => group.length >= 2).length;
  if (squadCount > 0) setAttackInfo("Oddziały z ramki: " + squadCount + " (do końca tury).");
}

// Rysuje przerywaną ramkę, gdy gracz ciągnie myszką po planszy
function drawFrame() {
  if (!isDragging) return;
  const rect = frameRect(dragStart, mouse);
  ctx.save();
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = "#1a5276";
  ctx.lineWidth = 2;
  ctx.fillStyle = "rgba(41, 128, 185, 0.12)";
  ctx.fillRect(rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top);
  ctx.strokeRect(rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top);
  ctx.restore();
}

// Wybrana jednostka atakuje cel. Jeśli ktoś wygrał - przechodzimy na ekran zwycięstwa.
function attackTarget(unit, target) {
  const result = attack(game, unit, target);
  if (!result.ok) {
    setMessage(result.reason);
    return;
  }

  // Animacja ataku: miecz, strzała, język żaby... (animations.js - sam obrazek, obrażenia już się policzyły)
  startAttackEffect(unit, target, result.destroyed, result.damage);

  const targetName = target.kind === "unit" ? UNIT_TYPES[target.type].name : BUILDING_TYPES[target.type].name;
  setAttackInfo("Trafienie! " + targetName + ": -" + result.damage + " życia.");
  if (result.destroyed) setAttackInfo("Trafienie! Zniszczono: " + targetName + "!");

  refreshReachable();  // zniszczony wróg mógł zwolnić drogę
  afterAction();
  // Wygrana? Ekran zwycięstwa dopiero po animacji tego ciosu (animations.js).
  // Przez internet ekran końca pokaże online.js, gdy baza potwierdzi wygraną (też po animacji).
  if (game.winner !== null && !online) showEndAfterFight(() => goToScreen("victory"));
}

// Zaczyna stawianie budynku albo jednostki - za myszką pojawi się "duch" kształtu
function startPlacing(kind, key) {
  const building = selectedBuildingId;
  clearSelection();
  selectedBuildingId = building;  // budynek zostaje wybrany (jeśli robimy w nim jednostkę)
  action = { kind: kind, key: key, rotation: 0 };
  setMessage("");
}

// Kończy turę i pokazuje baner następnego gracza
function finishTurn() {
  if (game.winner !== null) return;   // gra wygrana - czekamy na ekran końca (animations.js)
  endTurn(game);
  clearSelection();
  setMessage("");
  turnBannerNote = "";
  // Przez internet i z botem baneru nie ma - teraz po prostu patrzymy na turę przeciwnika
  showTurnBanner = !online && !isBotGame();
  // EDYTOR: zaczyna się tura kolejnego gracza. Z botem i online - tylko kliknięcie (twoja tura wróci potem)
  playSound(showTurnBanner ? "turn" : "click");
  if (isBotGame()) resetBotClock();   // bot zacznie za pół sekundy
  afterAction();
}

// Przycisk NASTĘPNA ERA: przejście do kolejnej ery (to od razu kończy turę)
function goToNextEra() {
  if (game.winner !== null) return;   // gra wygrana - nic już nie robimy
  const player = game.players[game.current];  // zapamiętujemy, bo advanceEra zmieni gracza
  const result = advanceEra(game);
  if (!result.ok) {
    setMessage(result.reason);
    return;
  }
  clearSelection();
  setMessage("");
  turnBannerNote = player.colorName + " przechodzi do " + ERA_GENITIVE[result.era] + "!";
  playSound("era");   // fanfara (sound.js)
  showTurnBanner = !online && !isBotGame();   // przez internet: przeciwnik zobaczy to na swoim banerze
  if (isBotGame()) resetBotClock();           // z botem: od razu gra bot
  afterAction();
}

// Nazwa ery z wielkiej litery, np. "Era feudalna"
function eraTitle(era) {
  const name = ERA_NAMES[era];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

// Jeśli myszka jest nad polem, na które oddział może dojść, zwraca { dx, dy, cost }
function getHoveredMove() {
  const cell = mouseToCell(mouse);
  if (!cell || !selectedAnchor) return null;
  const dx = cell.x - selectedAnchor.x;
  const dy = cell.y - selectedAnchor.y;
  const cost = reachableMoves.get(dx + "," + dy);
  if (cost === undefined) return null;
  return { dx: dx, dy: dy, cost: cost };
}

// Zamienia pozycję myszki na kratkę planszy ({x, y}) albo null, gdy myszka jest poza planszą
function mouseToCell(pos) {
  if (!board || !game) return null;
  const x = Math.floor((pos.x - board.offsetX) / board.cell);
  const y = Math.floor((pos.y - board.offsetY) / board.cell);
  if (!isInsideBoard(game, x, y)) return null;
  return { x: x, y: y };
}

// Kratki "ducha" - kształtu, który stawiamy, ze środkiem pod myszką
function getGhostCells(cell) {
  if (!action || !cell) return null;
  const types = action.kind === "building" ? BUILDING_TYPES : UNIT_TYPES;
  const shape = types[action.key].shape;

  // Najpierw sprawdzamy, jak duży jest kształt po obrocie...
  const sample = shapeCells(shape, 0, 0, action.rotation);
  const width = Math.max(...sample.map(c => c.x)) + 1;
  const height = Math.max(...sample.map(c => c.y)) + 1;

  // ...a potem przesuwamy go tak, żeby myszka była w jego środku
  return shapeCells(shape, cell.x - Math.floor((width - 1) / 2), cell.y - Math.floor((height - 1) / 2), action.rotation);
}

// Sprawdza, czy duch może stanąć w tym miejscu (zwraca { ok, reason })
function checkGhost(cells) {
  if (action.kind === "building") return canPlaceBuilding(game, action.key, cells);
  return canPlaceUnit(game, action.key, getSelectedBuilding(), cells);
}

// Kliknięcie na planszy
function clickBoard(pos) {
  // Gra wygrana: plansza już nie reaguje - patrzymy na ostatni cios, zaraz ekran końca
  if (game.winner !== null) return;
  const cell = mouseToCell(pos);
  if (!cell) return;

  // Przez internet, w turze przeciwnika: kliknięcie tylko pokazuje statystyki (online.js)
  if (!isMyTurn()) {
    inspectObjectAt(cell);
    return;
  }

  // 1. Jeśli coś stawiamy - próbujemy to postawić
  if (action) {
    const cells = getGhostCells(cell);
    let result;
    if (action.kind === "building") result = placeBuilding(game, action.key, cells, action.rotation);
    else result = placeUnit(game, action.key, getSelectedBuilding(), cells, action.rotation);

    if (result.ok) {
      playSound(action.kind === "building" ? "place" : "recruit");   // stuk młotka / róg (sound.js)
      // Palisada i mur: tryb stawiania zostaje, żeby klikać pole za polem
      const isWall = action.kind === "building" && BUILDING_TYPES[action.key].wall;
      if (!isWall) action = null;
      setMessage("");
      afterAction();
    } else {
      setMessage(result.reason);
    }
    return;
  }

  setMessage("");
  setAttackInfo("");
  const unit = getSelectedUnit();
  const clicked = getObjectAt(game, cell.x, cell.y);

  // 2. Jeśli wybraliśmy jednostkę (albo wieżę/zamek) i kliknęliśmy wroga w zasięgu - atak!
  const attacker = getSelectedAttacker();
  if (attacker && clicked && attackTargets.includes(clicked)) {
    attackTarget(attacker, clicked);
    return;
  }

  // 3. Jeśli wybraliśmy jednostkę i kliknęliśmy pole, na które oddział dojdzie - ruszamy!
  const dx = selectedAnchor ? cell.x - selectedAnchor.x : 0;
  const dy = selectedAnchor ? cell.y - selectedAnchor.y : 0;
  if (unit && reachableMoves.has(dx + "," + dy)) {
    const result = moveSquad(game, unit, dx, dy);
    if (result.ok) {
      // "Uchwyt" przesuwa się razem z jednostką, więc można iść dalej
      selectedAnchor = { x: selectedAnchor.x + dx, y: selectedAnchor.y + dy };
      refreshReachable();
      playSound("move");
      afterAction();
    } else {
      setMessage(result.reason);
    }
    return;
  }

  // 4. Kliknięcie własnego budynku albo jednostki je wybiera
  const obj = clicked;
  if (obj && obj.owner === game.current && obj.kind === "unit") {
    selectUnit(obj, cell);
  } else if (obj && obj.owner === game.current && obj.kind === "building") {
    clearSelection();
    selectedBuildingId = obj.id;   // pokazujemy budynek w panelu (jednostki robimy tylko w fazie budowy)
    playSelectSound("building", obj.type);
    refreshReachable();            // wieża/zamek: od razu liczymy cele do strzału
  } else if (obj) {
    // 5. Kliknięcie wroga: nie wybieramy go (nie możemy nim grać), ale pokazujemy
    // w panelu jego statystyki - "Jednostka gracza Niebieski" (ui-panel.js)
    clearSelection();
    inspectedId = obj.id;          // online.js - ten sam podgląd co w turze przeciwnika
    playSelectSound(obj.kind, obj.type);
  } else {
    clearSelection();
  }
}

// Kto teraz strzela: wybrana jednostka albo wybrana wieża/zamek (albo nikt)
function getSelectedAttacker() {
  const unit = getSelectedUnit();
  if (unit) return unit;
  const building = getSelectedBuilding();
  if (building && canFight(building)) return building;
  return null;
}

// Zamienia kratkę planszy (kolumna, rząd) na piksele na canvasie (lewy górny róg kratki)
function cellToPixel(x, y) {
  return {
    x: board.offsetX + x * board.cell,
    y: board.offsetY + y * board.cell,
  };
}

// Rysuje pustą planszę w kratkę
function drawBoardGrid() {
  const width = game.cols * board.cell;
  const height = game.rows * board.cell;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(board.offsetX, board.offsetY, width, height);
  drawBoardDesign(board.offsetX, board.offsetY, width, height);   // tło z kodu, np. góry (designs.js)

  ctx.strokeStyle = "#cfdcea";
  ctx.lineWidth = 1;
  for (let col = 0; col <= game.cols; col++) {
    const px = board.offsetX + col * board.cell;
    ctx.beginPath();
    ctx.moveTo(px, board.offsetY);
    ctx.lineTo(px, board.offsetY + height);
    ctx.stroke();
  }
  for (let row = 0; row <= game.rows; row++) {
    const py = board.offsetY + row * board.cell;
    ctx.beginPath();
    ctx.moveTo(board.offsetX, py);
    ctx.lineTo(board.offsetX + width, py);
    ctx.stroke();
  }

  // Gruba ramka wokół całej planszy
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 3;
  ctx.strokeRect(board.offsetX, board.offsetY, width, height);
}

// Rysuje grubą ramkę tylko po ZEWNĘTRZNYCH krawędziach kształtu.
// Dla każdej kratki sprawdzamy 4 boki: jeśli obok nie ma kratki tego kształtu, rysujemy bok.
function drawShapeOutline(cells, lineWidth, color) {
  const taken = new Set(cells.map(c => c.x + "," + c.y));
  const size = board.cell;

  ctx.strokeStyle = color || "#000000";
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const c of cells) {
    const p = cellToPixel(c.x, c.y);
    if (!taken.has(c.x + "," + (c.y - 1))) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + size, p.y); }               // góra
    if (!taken.has(c.x + "," + (c.y + 1))) { ctx.moveTo(p.x, p.y + size); ctx.lineTo(p.x + size, p.y + size); } // dół
    if (!taken.has((c.x - 1) + "," + c.y)) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + size); }               // lewo
    if (!taken.has((c.x + 1) + "," + c.y)) { ctx.moveTo(p.x + size, p.y); ctx.lineTo(p.x + size, p.y + size); } // prawo
  }
  ctx.stroke();
  ctx.lineCap = "butt";
}

// Wypełnia kratki kolorem i (jeśli showGrid nie jest false) rysuje cienkie linie między nimi
function fillCells(cells, color, alpha, showGrid) {
  const size = board.cell;
  for (const c of cells) {
    const p = cellToPixel(c.x, c.y);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(p.x, p.y, size, size);
    ctx.globalAlpha = alpha;         // alpha < 1 = kolor "prześwituje" (jaśniejszy)
    ctx.fillStyle = color;
    ctx.fillRect(p.x, p.y, size, size);
    ctx.globalAlpha = 1;
    if (showGrid === false) continue;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.3)";
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x, p.y, size, size);
  }
}

// Zwraca środek kształtu w pikselach (żeby postawić tam napis)
function shapeCenter(cells) {
  const minX = Math.min(...cells.map(c => c.x));
  const maxX = Math.max(...cells.map(c => c.x));
  const minY = Math.min(...cells.map(c => c.y));
  const maxY = Math.max(...cells.map(c => c.y));
  const topLeft = cellToPixel(minX, minY);
  return {
    x: topLeft.x + (maxX - minX + 1) * board.cell / 2,
    y: topLeft.y + (maxY - minY + 1) * board.cell / 2,
  };
}

// Rysuje dach ratusza: trójkąt nad kratkami "roofCells" i pionowa kreska od czubka w dół
function drawRoof(roofCells, color) {
  const minX = Math.min(...roofCells.map(c => c.x));
  const maxX = Math.max(...roofCells.map(c => c.x));
  const roofY = roofCells[0].y;
  const left = cellToPixel(minX, roofY);
  const right = cellToPixel(maxX + 1, roofY + 1);   // prawy dolny róg dachu
  const peakX = (left.x + right.x) / 2;

  ctx.beginPath();
  ctx.moveTo(left.x, right.y);   // lewy dolny róg
  ctx.lineTo(peakX, left.y);     // czubek
  ctx.lineTo(right.x, right.y);  // prawy dolny róg
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Kreska od czubka do środka podstawy (jak na rysunku z zeszytu)
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(peakX, left.y);
  ctx.lineTo(peakX, right.y);
  ctx.stroke();
}

// Rysuje jeden budynek w kolorze właściciela
// lighten = true: budynek jest pod myszką - kolor gracza trochę rozjaśniony
function drawBuilding(building, lighten) {
  const type = BUILDING_TYPES[building.type];
  const playerColor = game.players[building.owner].color;
  const color = lighten ? lightColor(playerColor, BUILDING_HOVER_COLOR_KEEP) : playerColor;

  // Palisada/mur połączony z sąsiadami tylko po skosie - rysujemy ukośny pasek
  if (type.wall) {
    const direction = wallDiagonal(building);
    if (direction) {
      drawDiagonalWall(building, direction, color);
      return;
    }
  }

  // Budowle z własnym rysunkiem w drawings.js (mury, bramy, wieże, zamek, dom)
  const picture = BUILDING_DRAWINGS[building.type];
  if (picture) {
    // Zamek w budowie jest półprzezroczysty i ma napis "budowa"
    if (building.underConstruction) ctx.globalAlpha = 0.45;
    drawPicture(type.shape, picture, building.cells, building.rotation || 0, color);
    ctx.globalAlpha = 1;
    if (building.underConstruction) {
      const center = shapeCenter(building.cells);
      drawText("budowa", center.x, center.y, Math.max(10, Math.floor(board.cell * 0.5)), "#000000");
    }
    return;
  }

  let bodyCells = building.cells;

  // Ratusz: górny rząd to dach (trójkąt), reszta to zwykłe kwadraty
  if (type.hasRoof) {
    const roofY = Math.min(...building.cells.map(c => c.y));
    const roofCells = building.cells.filter(c => c.y === roofY);
    bodyCells = building.cells.filter(c => c.y !== roofY);
    drawRoof(roofCells, color);
  }

  fillCells(bodyCells, color, 1);
  drawShapeOutline(bodyCells, 3);

  // Skrót nazwy na środku budynku
  const center = shapeCenter(bodyCells);
  drawText(type.short, center.x, center.y, Math.floor(board.cell * 0.6), "#ffffff");
}

// W którą stronę biegnie ukośny mur? Zwraca "/" albo "\" - albo null, gdy mur jest prosty.
// Patrzymy na sąsiednie kratki z palisadą/murem tego samego gracza:
// jeśli jest sąsiad z boku - mur jest prosty; jeśli tylko po skosie - ukośny.
function wallDiagonal(building) {
  const { x, y } = building.cells[0];
  const hasWall = (wx, wy) => {
    const obj = getObjectAt(game, wx, wy);
    return obj && obj.kind === "building" && obj.owner === building.owner && BUILDING_TYPES[obj.type].wall;
  };

  if (hasWall(x - 1, y) || hasWall(x + 1, y) || hasWall(x, y - 1) || hasWall(x, y + 1)) return null;
  if (hasWall(x + 1, y - 1) || hasWall(x - 1, y + 1)) return "/";   // prawy-górny albo lewy-dolny sąsiad
  if (hasWall(x - 1, y - 1) || hasWall(x + 1, y + 1)) return "\\";  // lewy-górny albo prawy-dolny sąsiad
  return null;
}

// Rysuje ukośny kawałek muru/palisady: pasek z drawings.js obrócony o 45° wokół środka kratki
function drawDiagonalWall(building, direction, color) {
  const s = board.cell;
  const corner = cellToPixel(building.cells[0].x, building.cells[0].y);

  ctx.save();
  ctx.translate(corner.x + s / 2, corner.y + s / 2);            // środek kratki
  ctx.rotate(direction === "/" ? -Math.PI / 4 : Math.PI / 4);  // "/" w górę w prawo, "\" w dół w prawo
  ctx.strokeStyle = "#1a1a1a";
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, s * 0.08);
  ctx.lineJoin = "round";
  WALL_DIAGONAL_DRAWINGS[building.type](ctx, s);
  ctx.restore();
}

// Rysuje jedną jednostkę: rysunek jak w zeszycie, w środku pokolorowany jasnym kolorem gracza
// lighten = true: jednostka jest pod myszką - rysujemy ją jaśniejszą
function drawUnit(unit, lighten) {
  const keep = lighten ? UNIT_HOVER_COLOR_KEEP : UNIT_COLOR_KEEP;
  const color = lightColor(game.players[unit.owner].color, keep);
  // shapeType = ulepszona jednostka, która jeszcze nie urosła - rysujemy ją po staremu
  drawUnitPicture(unit.shapeType || unit.type, unit.cells, unit.rotation || 0, color);
}

// Mała cyfra z numerem gracza w lewym górnym rogu obiektu (białe kółko z czarną cyfrą)
function drawOwnerNumber(obj) {
  // Lewa górna kratka obiektu: najmniejsze y, a wśród nich najmniejsze x
  const topY = Math.min(...obj.cells.map(c => c.y));
  const topX = Math.min(...obj.cells.filter(c => c.y === topY).map(c => c.x));
  const corner = cellToPixel(topX, topY);
  const r = Math.max(6, board.cell * 0.22);
  const cx = corner.x + r + 1;
  const cy = corner.y + r + 1;

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawText(String(obj.owner + 1), cx, cy + 1, Math.floor(r * 1.5), "#000000");
}

// Rozjaśnia kolor (np. "#d63031") - miesza go z białym, żeby czarne linie były dobrze widać.
// amount = ile zostaje koloru (0.45 = 45% koloru, 55% białego)
function lightColor(hex, amount) {
  const keep = amount || 0.45;
  const parts = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16));  // czerwony, zielony, niebieski
  const mixed = parts.map(value => Math.round(255 - (255 - value) * keep));
  return "rgb(" + mixed.join(", ") + ")";
}

// Rysuje obrazek jednostki z drawings.js, obrócony tak jak jednostka.
// Obrazki są narysowane dla kształtu PRZED obrotem, więc obracamy cały canvas:
// najpierw przesuwamy "pędzel" w odpowiedni róg, potem obracamy o 90° tyle razy, ile trzeba.
function drawUnitPicture(unitKey, cells, rotation, fillColor) {
  const draw = UNIT_DRAWINGS[unitKey];
  if (!draw) return; // brak rysunku - nic nie rysujemy
  drawPicture(UNIT_TYPES[unitKey].shape, draw, cells, rotation, fillColor);
}

// Wspólny "obracacz" rysunków - dla jednostek i budowli.
// shape = kształt przed obrotem, draw = funkcja rysująca z drawings.js
function drawPicture(shape, draw, cells, rotation, fillColor) {
  // Lewy górny róg jednostki na planszy
  const minX = Math.min(...cells.map(c => c.x));
  const minY = Math.min(...cells.map(c => c.y));
  const corner = cellToPixel(minX, minY);
  drawPictureAt(ctx, shape, draw, corner.x, corner.y, board.cell, rotation, fillColor);
}

// To samo, ale dowolnym pędzlem i w dowolnym miejscu (x, y = lewy górny róg, s = rozmiar kratki).
// pen = pędzel (ctx) canvasu, na którym rysujemy - planszy albo np. małej ozdoby w menu (ui-menu.js).
function drawPictureAt(pen, shape, draw, x, y, s, rotation, fillColor) {
  // Wymiary kształtu przed obrotem (w kratkach)
  const width = Math.max(...shape.map(([cx]) => cx)) + 1;
  const height = Math.max(...shape.map(([, cy]) => cy)) + 1;

  // Po obrocie rysunek "ucieka" w lewo/w górę - przesuwamy go z powrotem.
  // (tak samo, jak shapeCells w rules.js przesuwa kratki do (0, 0))
  const shifts = [[0, 0], [height, 0], [width, height], [0, width]];
  const [shiftX, shiftY] = shifts[rotation];

  pen.save();  // zapamiętujemy ustawienia pędzla, żeby potem je przywrócić
  pen.translate(x + shiftX * s, y + shiftY * s);
  pen.rotate(rotation * Math.PI / 2);
  pen.strokeStyle = "#1a1a1a";                       // czarny "długopis"
  pen.fillStyle = fillColor || "rgba(0, 0, 0, 0)";  // kolor środka rysunku (albo przezroczysty)
  pen.lineWidth = Math.max(1.5, s * 0.08);
  pen.lineCap = "round";
  pen.lineJoin = "round";
  draw(pen, s);
  pen.restore(); // przywracamy pędzel (bez przesunięcia i obrotu)
}

// Pasek życia nad obiektem - rysujemy go tylko, gdy obiekt jest ranny
function drawHpBar(obj) {
  if (obj.hp >= obj.maxHp) return;

  const minX = Math.min(...obj.cells.map(c => c.x));
  const maxX = Math.max(...obj.cells.map(c => c.x));
  const minY = Math.min(...obj.cells.map(c => c.y));
  const topLeft = cellToPixel(minX, minY);
  const width = (maxX - minX + 1) * board.cell - 4;
  const height = Math.max(4, Math.floor(board.cell * 0.18));

  ctx.fillStyle = "#7b241c";   // ciemnoczerwone tło = stracone życie
  ctx.fillRect(topLeft.x + 2, topLeft.y + 2, width, height);
  ctx.fillStyle = "#2ecc71";   // zielone = życie, które zostało
  ctx.fillRect(topLeft.x + 2, topLeft.y + 2, width * (obj.hp / obj.maxHp), height);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 1;
  ctx.strokeRect(topLeft.x + 2, topLeft.y + 2, width, height);
}

// --- Obiekt pod myszką (jednostka albo budynek, mój albo wroga) delikatnie się rozjaśnia ---
// Kolor gracza mocniej mieszamy z białym (czarne linie zostają czarne, więc kształt dalej widać).
const UNIT_COLOR_KEEP = 0.45;         // jednostka: zostaje 45% koloru gracza (reszta to biały)
const UNIT_HOVER_COLOR_KEEP = 0.25;   // jednostka pod myszką: tylko 25% koloru - jaśniejsza
const BUILDING_HOVER_COLOR_KEEP = 0.6; // budynek pod myszką: 60% koloru (normalnie ma pełny kolor)

// Obiekt pod myszką - albo null, gdy nic nie powinno się rozjaśniać
function getHoveredObject() {
  if (usingTouch) return null;            // palec: stuknięcie też ustawia "myszkę" (board-view.js)
  if (action || isDragging || showTurnBanner) return null;   // stawianie, ramka, baner tury
  if (game.winner !== null) return null;  // gra skończona
  const cell = mouseToCell(mouse);
  if (!cell) return null;                 // myszki nie ma na planszy
  return getObjectAt(game, cell.x, cell.y);
}

// Rysuje wszystkie obiekty: najpierw budynki, potem jednostki (żeby były "na wierzchu")
function drawObjects() {
  const hovered = getHoveredObject();
  for (const obj of game.objects) {
    if (obj.kind === "building") drawBuilding(obj, obj === hovered);
  }
  for (const obj of game.objects) {
    if (obj.kind === "unit") drawUnit(obj, obj === hovered);
  }
  // Gdy kilku graczy ma ten sam kraj - mała cyfra z numerem gracza na każdym obiekcie
  for (const obj of game.objects) {
    if (game.players[obj.owner].showNumber) drawOwnerNumber(obj);
  }
  for (const obj of game.objects) {
    drawHpBar(obj);
  }

  // Kliknięty wróg (podglądamy jego statystyki w panelu) - żółta ramka, tak jak wybrany budynek
  const inspected = getInspectedObject();   // online.js
  if (inspected) drawShapeOutline(inspected.cells, 5, HOVER_COLOR);

  // Wybrany budynek dostaje grubą żółtą ramkę
  const selected = getSelectedBuilding();
  if (selected) {
    drawShapeOutline(selected.cells, 5, HOVER_COLOR);
    // Wieża/zamek: wrogowie w zasięgu dostają czerwone ramki
    for (const target of attackTargets) drawShapeOutline(target.cells, 4, "#e74c3c");
  }

  drawUnitSelection();
  drawBotHighlight();
}

// Gra z botem, w turze bota: gruba pomarańczowa ramka wokół obiektu, który właśnie działał
const BOT_HIGHLIGHT_COLOR = "#ff8c00";
function drawBotHighlight() {
  if (!isBotGame() || isMyTurn() || botLastObjectId === null) return;
  const obj = game.objects.find(o => o.id === botLastObjectId);
  if (obj) drawShapeOutline(obj.cells, 5, BOT_HIGHLIGHT_COLOR);
}

// Kolory kropek ruchu
const MOVE_DOT_FREE_COLOR = "rgba(41, 128, 185, 0.45)";  // jasnoniebieska: wystarczą darmowe kroki
const MOVE_DOT_PAID_COLOR = "rgba(41, 128, 185, 0.18)";  // wyblakła: zabierze punkty budowy

// Wybrana jednostka: żółte ramki wokół całego oddziału, niebieskie kropki tam,
// gdzie może dojść, i zielony "duch" oddziału pod myszką
function drawUnitSelection() {
  const unit = getSelectedUnit();
  if (!unit) return;

  const squad = getSquadOfUnit(game, unit);
  const squadUnits = squad ? game.objects.filter(obj => squad.unitIds.includes(obj.id)) : [unit];
  for (const member of squadUnits) {
    drawShapeOutline(member.cells, 4, HOVER_COLOR);
  }
  drawShapeOutline(unit.cells, 4, "#e67e22");  // kliknięta jednostka - pomarańczowa ramka

  // Wrogowie w zasięgu ataku - czerwone ramki
  for (const target of attackTargets) {
    drawShapeOutline(target.cells, 4, "#e74c3c");
  }

  // Kropki na polach, na które może trafić "uchwyt" (kliknięta kratka jednostki).
  // Zwykłe = wystarczą darmowe kroki. Wyblakłe = trzeba dopłacić punktami budowy.
  const freeSteps = squad ? squad.minFree : 0;
  for (const [key, cost] of reachableMoves) {
    const [dx, dy] = key.split(",").map(Number);
    const p = cellToPixel(selectedAnchor.x + dx, selectedAnchor.y + dy);
    const r = board.cell * 0.2;
    ctx.fillStyle = cost > freeSteps ? MOVE_DOT_PAID_COLOR : MOVE_DOT_FREE_COLOR;
    ctx.beginPath();
    ctx.arc(p.x + board.cell / 2, p.y + board.cell / 2, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Duch oddziału w miejscu, na które wskazuje myszka
  const move = getHoveredMove();
  if (move && squad) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = "#2ecc71";
    for (const member of squadUnits) {
      for (const c of member.cells) {
        const p = cellToPixel(c.x + move.dx, c.y + move.dy);
        ctx.fillRect(p.x, p.y, board.cell, board.cell);
      }
    }
    ctx.globalAlpha = 1;
  }
}

// Rysuje "ducha": półprzezroczysty kształt pod myszką.
// Zielony = można tu postawić, czerwony = nie można.
// --- Miganie ducha: "to jeszcze nie stoi, to tylko podgląd" ---
const GHOST_PULSE_MS = 1000;      // jedno mrugnięcie (od jasnego do jasnego) trwa 1 sekundę
const GHOST_ALPHA_MIN = 0.25;     // najbardziej przezroczysty
const GHOST_ALPHA_MAX = 0.8;      // najmniej przezroczysty
const GHOST_STILL_ALPHA = 0.55;   // gdy nie można postawić (czerwony) albo ktoś wyłączył animacje
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Przezroczystość ducha w tej chwili: płynnie w górę i w dół (fala sinusa), jak oddech
function ghostPulseAlpha() {
  if (reduceMotion.matches) return GHOST_STILL_ALPHA;   // "ogranicz ruch" w systemie - bez migania
  const wave = (Math.sin(Date.now() / GHOST_PULSE_MS * Math.PI * 2) + 1) / 2;   // od 0 do 1
  return GHOST_ALPHA_MIN + (GHOST_ALPHA_MAX - GHOST_ALPHA_MIN) * wave;
}

function drawGhost() {
  const cells = getGhostCells(mouseToCell(mouse));
  if (!cells) return;

  // Da się tu postawić? Zielony i miga. Nie da się? Czerwony i stoi w miejscu.
  const canPlace = checkGhost(cells).ok;
  const color = canPlace ? "#2ecc71" : "#e74c3c";
  const alpha = canPlace ? ghostPulseAlpha() : GHOST_STILL_ALPHA;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (const c of cells) {
    // Kratki poza planszą pomijamy (ale duch i tak będzie czerwony)
    if (!isInsideBoard(game, c.x, c.y)) continue;
    const p = cellToPixel(c.x, c.y);
    ctx.fillRect(p.x, p.y, board.cell, board.cell);
  }
  ctx.globalAlpha = 1;
  const insideCells = cells.filter(c => isInsideBoard(game, c.x, c.y));
  if (!canPlace) drawForbiddenStripes(insideCells);   // "zakaz" - widać nawet, gdy gracz jest czerwony
  drawShapeOutline(insideCells, 2, color);

  // Rysunek na duchu: same czarne linie (bez koloru gracza - inaczej zakryłby zielone/czerwone tło
  // i duch wyglądałby jak postawiona budowla). Miga razem z duchem, trochę wyraźniej niż tło.
  ctx.globalAlpha = Math.min(1, alpha + 0.2);
  if (action.kind === "unit") drawUnitPicture(action.key, cells, action.rotation);
  if (action.kind === "building" && BUILDING_DRAWINGS[action.key]) {
    drawPicture(BUILDING_TYPES[action.key].shape, BUILDING_DRAWINGS[action.key], cells, action.rotation);
  }
  ctx.globalAlpha = 1;
}

// Ukośne czerwone paski na kratkach - jak taśma "zakaz wstępu" na budowie
const FORBIDDEN_STRIPE_COLOR = "rgba(192, 57, 43, 0.9)";
function drawForbiddenStripes(cells) {
  const size = board.cell;
  const gap = Math.max(6, size * 0.3);   // odstęp między paskami
  ctx.save();
  // Rysujemy tylko w środku kratek ducha (reszta planszy jest "zasłonięta")
  ctx.beginPath();
  for (const c of cells) {
    const p = cellToPixel(c.x, c.y);
    ctx.rect(p.x, p.y, size, size);
  }
  ctx.clip();
  // Paski "\" przez całą szerokość ducha
  const xs = cells.map(c => cellToPixel(c.x, c.y).x);
  const ys = cells.map(c => cellToPixel(c.x, c.y).y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const right = Math.max(...xs) + size;
  const bottom = Math.max(...ys) + size;
  ctx.strokeStyle = FORBIDDEN_STRIPE_COLOR;
  ctx.lineWidth = Math.max(2, size * 0.1);
  ctx.beginPath();
  for (let start = left - (bottom - top); start < right; start += gap) {
    ctx.moveTo(start, top);
    ctx.lineTo(start + (bottom - top), bottom);
  }
  ctx.stroke();
  ctx.restore();
}

// =====================================================
//  GRA - podpowiedź w panelu (sam panel buduje ui-panel.js)
// =====================================================

// Podpowiedź z przycisku w panelu, nad którym jest myszka (np. co daje ulepszenie).
// Ustawia ją ui-panel.js, gdy najedziesz na przycisk z podpowiedzią.
let panelHoverHint = "";

// Co napisać na dole panelu? Zwraca { text, tone }.
// tone = "plain" (szary), "info" (niebieski), "ok" (zielony) albo "bad" (czerwony).
// Ważniejsze rzeczy są niżej w funkcji - nadpisują te wcześniejsze.
function getPanelHint() {
  let text = "Kliknij budynek albo jednostkę.";
  let tone = "plain";

  // Gdy nic nie jest wybrane: co trzeba mieć do następnej ery
  if (game.players[game.current].era < MAX_ERA) {
    const eraCheck = canAdvanceEra(game);
    if (eraCheck.ok) {
      text = "Masz wszystko do następnej ery!";
      tone = "ok";
    } else {
      text = eraCheck.reason;
    }
  }
  const selectedBuilding = getSelectedBuilding();
  if (selectedBuilding) {
    const hasRecruits = getRecruitOptions(game, selectedBuilding).length > 0;
    const hasMenu = getBuildingMenu(selectedBuilding).length > 0;
    text = hasRecruits ? "Wybierz jednostkę, potem kliknij obok budynku (albo obok swojej jednostki przy nim)." : (hasMenu ? "Wybierz z listy." : "");
    tone = "plain";
    if (canFight(selectedBuilding) && attackTargets.length === 0 && !selectedBuilding.hasAttacked) {
      text = "Brak wrogów w zasięgu.";
    }
    if (attackTargets.length > 0) {
      text = "Czerwona ramka = wróg w zasięgu. Kliknij go, żeby strzelić!";
      tone = "bad";
    }
  }

  // Myszka nad wrogiem w zasięgu wieży/zamku - ile obrażeń zadamy
  const attacker = getSelectedAttacker();
  if (attacker && attacker.kind === "building") {
    const cell = mouseToCell(mouse);
    const hovered = cell ? getObjectAt(game, cell.x, cell.y) : null;
    if (hovered && attackTargets.includes(hovered)) {
      text = "Obrażenia: " + getDamage(game, attacker, hovered) + " (wróg ma " + hovered.hp + " życia).";
      tone = "bad";
    }
  }

  const unit = getSelectedUnit();
  if (unit) {
    text = usingTouch   // board-view.js: ostatnio stuknięto palcem?
      ? "Stuknij pole, żeby ruszyć. Oddział: przycisk Ramka i przeciągnij palcem."
      : "Kliknij pole, żeby ruszyć. Przeciągnij ramkę myszką = oddział.";
    if (attackTargets.length > 0) {
      text = "Czerwona ramka = wróg w zasięgu. Kliknij go, żeby zaatakować!";
      tone = "bad";
    }
    const move = getHoveredMove();
    if (move) {
      // Ile z darmowych kroków, a ile z punktów budowy (wyblakłe kropki)
      const squad = getSquadOfUnit(game, unit);
      const free = Math.min(move.cost, squad ? squad.minFree : 0);
      const paid = move.cost - free;
      if (paid > 0) {
        text = "Ten ruch kosztuje " + free + " pkt ruchu i " + paid + " pkt budowy.";
        tone = "info";
      } else {
        text = "Ten ruch kosztuje " + free + " pkt ruchu (darmowe kroki).";
        tone = "ok";
      }
    }
    // Myszka nad wrogiem w zasięgu - pokazujemy, ile obrażeń zadamy
    const cell = mouseToCell(mouse);
    const hovered = cell ? getObjectAt(game, cell.x, cell.y) : null;
    if (hovered && attackTargets.includes(hovered)) {
      text = "Obrażenia: " + getDamage(game, unit, hovered) + " (wróg ma " + hovered.hp + " życia).";
      tone = "bad";
    }
  }

  if (action) {
    text = usingTouch
      ? "Stuknij pole, żeby zobaczyć, jak stanie. Stuknij jeszcze raz = postaw."
      : "Kliknij na planszy, żeby postawić. R = obróć, Esc = anuluj.";
    tone = "plain";
    // (Dlaczego duch stoi w złym miejscu - pokazuje dymek nad planszą, getBoardToast)
  }
  // Myszka nad przyciskiem ulepszenia/badania - pokazujemy, co ono daje
  if (panelHoverHint !== "") { text = panelHoverHint; tone = "info"; }

  // (message i attackInfo pokazuje dymek nad planszą - getBoardToast niżej)
  return { text: text, tone: tone };
}

// Dymek u góry planszy: to, co się PRZED CHWILĄ stało ("Trafienie! -2 życia") albo dlaczego
// czegoś nie można ("Za mało punktów"). Jest nad planszą, więc widać go bez przewijania,
// także na telefonie. Zwraca { text, tone } albo null (= dymek schowany).
const TOAST_MS = 3500;   // ile milisekund dymek wisi po kliknięciu
const TOAST_FADE_MS = 400;   // ostatnie milisekundy - dymek blednie

function getBoardToast() {
  // Stawiamy budynek/jednostkę, a duch stoi w złym miejscu - dymek wisi, dopóki tak jest
  if (action) {
    const ghost = getGhostCells(mouseToCell(mouse));
    if (ghost) {
      const check = checkGhost(ghost);
      if (!check.ok) return { text: check.reason, tone: "bad" };
    }
  }
  // Komunikat po kliknięciu - tylko przez chwilę (potem znika sam)
  const age = performance.now() - toastShownAt;
  if (age > TOAST_MS) return null;
  const fading = age > TOAST_MS - TOAST_FADE_MS;
  if (message !== "") return { text: message, tone: "bad", fading: fading };
  if (attackInfo !== "") return { text: attackInfo, tone: "info", fading: fading };
  return null;
}

// Ekran zwycięstwa: duży napis i okienko w kolorze zwycięzcy
function drawVictoryScreen() {
  const winner = game.players[game.winner];

  // Napisy: w EDYTORZE "Wygrywa gracz X", z botem - "WYGRAŁEŚ!" albo "BOT WYGRAŁ"
  let title = "ZWYCIĘSTWO!";
  let subtitle = "Wygrywa gracz";
  if (isBotGame()) {
    const humanWon = game.winner === vsBot.humanSlot;
    title = humanWon ? "WYGRAŁEŚ!" : "BOT WYGRAŁ";
    subtitle = humanWon ? "Pokonałeś bota!" : "Wygrywa bot";
  }

  drawPaper();
  drawBigTitle(title, 100, 64);

  ctx.fillStyle = winner.color;
  ctx.fillRect(200, 180, 400, 170);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = LINE_WIDTH;
  ctx.strokeRect(200, 180, 400, 170);

  drawText(subtitle, 400, 220, 22, "#ffffff");
  drawText(winner.colorName, 400, 270, 46, "#ffffff");
  drawText("w turze " + game.turn, 400, 318, 20, "#ffffff");

  getButtons().forEach(drawButton);
}

function drawGameScreen() {
  if (boardSize.width === 0) return;   // ekran gry jeszcze się nie ułożył - nie ma gdzie rysować
  drawPaper();
  drawBoardGrid();
  drawObjects();
  drawAttackEffects();               // animacje walki nad jednostkami (animations.js)
  drawGhost();
  drawFrame();
  if (online) drawOnlineOverlay();   // czerwony pasek "przeciwnik się rozłączył" (online.js)
  drawChat();                        // wiadomości czatu w lewym dolnym rogu (chat.js)
}

// =====================================================
//  MYSZKA
// =====================================================

// Zamienia pozycję myszki na ekranie na pozycję na kartce "target".
//  - plansza (boardCanvas): piksele CSS, bo właśnie w nich na niej rysujemy,
//  - stara kartka (cardCanvas): jednostki 800×600 (na małym ekranie kartka jest zmniejszona).
// clientLeft/clientTop = grubość ramki z CSS - pomijamy ją, żeby kliknięcie trafiało dokładnie pod kursor.
function getMousePos(event, target) {
  const rect = target.getBoundingClientRect();
  const x = event.clientX - rect.left - target.clientLeft;
  const y = event.clientY - rect.top - target.clientTop;
  if (target === boardCanvas) return { x: x, y: y };
  return {
    x: x * (target.width / target.clientWidth),
    y: y * (target.height / target.clientHeight),
  };
}

// --- PLANSZA (boardCanvas) ---
// Myszka, palec i rysik na planszy (kliknięcie, ramka oddziału, przesuwanie, przybliżanie)
// są w board-view.js - tam jest "kamera" planszy.

// --- STARA KARTKA (cardCanvas): przyciski ekranu zwycięstwa i MULTIPLAYER ---

// Ruch myszki: zapamiętujemy, gdzie jest, i zmieniamy kursor na "rączkę" nad przyciskiem
cardCanvas.addEventListener("mousemove", function (event) {
  const pos = getMousePos(event, cardCanvas);
  mouse.x = pos.x;
  mouse.y = pos.y;
  const overButton = getButtons().some(btn => isInside(mouse.x, mouse.y, btn));
  cardCanvas.style.cursor = overButton ? "pointer" : "default";
});

// Kliknięcie: sprawdzamy, który przycisk na TYM ekranie został kliknięty
cardCanvas.addEventListener("click", function (event) {
  const pos = getMousePos(event, cardCanvas);
  for (const btn of getButtons()) {
    if (isInside(pos.x, pos.y, btn)) {
      btn.onClick();
      return; // klikamy tylko jeden przycisk naraz
    }
  }
});

// Klawiatura: R = obróć kształt, Esc = anuluj.
// (Enter = czat - to obsługuje chat.js)
document.addEventListener("keydown", function (event) {
  if (isTypingInChat()) return;   // piszę na czacie - litera "r" to litera, a nie obrót!
  if (currentScreen !== "game" || !action) return;

  if (event.key === "r" || event.key === "R") {
    action.rotation = (action.rotation + 1) % 4;  // 0, 1, 2, 3, i znowu 0
  }
  if (event.key === "Escape") {
    action = null;
  }
});

// =====================================================
//  PĘTLA GRY - rysuje wszystko od nowa ok. 60 razy na sekundę
// =====================================================

// Ekrany, które wciąż są na starej kartce 800×600
const CARD_SCREENS = ["victory", "multiMenu", "searching", "onlineEnd"];

// Jaki utwór ma teraz grać (sound.js): menu, era gracza, którego widok pokazujemy, albo cisza
// (na ekranie zwycięstwa - żeby było słychać fanfarę)
function currentMusicTheme() {
  // Ekran ładowania: cisza - muzyka menu startuje po kliknięciu ROZPOCZNIJ
  if (currentScreen === "loading" || currentScreen === "victory" || currentScreen === "onlineEnd") return null;
  if (currentScreen !== "game" || !game) return "menu";
  let viewer = game.current;                         // EDYTOR: gracz, który ma turę
  if (isBotGame()) viewer = vsBot.humanSlot;         // z botem: ty
  else if (online) viewer = online.mySlot;           // przez internet: ty
  return "era" + game.players[viewer].era;
}

function gameLoop() {
  time++;
  setMusicTheme(currentMusicTheme());   // jeśli to ten sam utwór - nic się nie dzieje (sound.js)
  // Gra wygrana? Ekran końca, gdy skończy się animacja ostatniego ciosu (animations.js).
  // Przed rysowaniem - jeśli ekran się zmieni, ta klatka narysuje już ekran końca.
  updatePendingEnd();

  // Rysujemy ekran, na którym teraz jesteśmy.
  // Ekranów menu (tytuł, SINGLEPLAYER, EDYTOR, 1 VS BOT) nie rysujemy - to strona HTML (ui-menu.js).
  if (currentScreen === "game") {
    runBotStep();      // w turze bota: co pół sekundy jeden krok bota
    updateView();      // board-view.js: kamera pokazuje nowego gracza / ruch bota
    useCanvas(boardCanvas);
    drawGameScreen();
    drawMinimap();     // board-view.js: mała mapa w rogu (tylko gdy plansza jest przybliżona)
    renderGameUi();    // ui-panel.js: pasek, panel i przyciski (strona zmienia się tylko, gdy coś się zmieniło)
  } else if (CARD_SCREENS.includes(currentScreen)) {
    useCanvas(cardCanvas);
    if (currentScreen === "victory") drawVictoryScreen();
    else if (currentScreen === "multiMenu") drawMultiMenuScreen();   // online.js
    else if (currentScreen === "searching") drawSearchingScreen();   // online.js
    else if (currentScreen === "onlineEnd") drawOnlineEndScreen();   // online.js
  }

  requestAnimationFrame(gameLoop); // poproś przeglądarkę o następną klatkę
}

// =====================================================
//  START
// =====================================================

// Czeka, aż przeglądarka wczyta nasze czcionki (Bungee, Rubik, Caveat).
// Canvas sam nie czeka - bez tego pierwsze klatki byłyby narysowane zwykłym Arialem.
// Gdyby czcionki się nie wczytały, po FONT_WAIT_MS i tak startujemy (z czcionką zapasową).
function loadFonts() {
  if (!document.fonts) return Promise.resolve();   // bardzo stara przeglądarka - nie czekamy
  const sample = "DWA BLANKI ąęłóśżź";            // polskie litery = wczytaj też plik latin-ext
  const loading = Promise.all(["title", "ui", "hand"].map(kind => document.fonts.load(fontFor(20, kind), sample)));
  const tooLong = new Promise(resolve => setTimeout(resolve, FONT_WAIT_MS));
  return Promise.race([loading, tooLong]).catch(() => {});
}

// Zrzuty ekranu: adres z "?ekran=..." od razu otwiera wybrany ekran (używa tego tests/zrzuty.sh).
// Zwykła gra (adres bez "?") działa jak zawsze. Przykład: index.html?ekran=gra-bot&plansza=duza
//   ekran = single, edytor, bot, gra (EDYTOR, 2 graczy), gra-bot (1 VS BOT), zwyciestwo
//   plansza = mala, srednia, duza;  gracze = 2-8 (EDYTOR);  baner=1 = zostaw baner "Tura gracza"
//   zaznacz = ratusz, jednostka albo stawianie (co ma być wybrane w panelu)
//   przybliz = ile razy kliknąć "+" (plansza przybliżona + minimapa);  wieksza=1 = większa plansza (telefon)
//   dotyk=1 = udajemy ekran dotykowy (przycisk Ramka, podpowiedzi dla palca)
//   obraz = klucz jednostki albo budynku - od razu otwiera powiększony obrazek (np. obraz=piechur)
function openScreenFromAddress() {
  const params = new URLSearchParams(window.location.search);
  const screen = params.get("ekran");
  const size = params.get("plansza");
  if (size && BOARD_SIZES[size]) {
    setup.sizeKey = size;
    botSetup.sizeKey = size;
  }
  const players = Number(params.get("gracze"));
  if (players >= MIN_PLAYERS && players <= MAX_PLAYERS) setup.playerCount = players;

  if (screen === "single") goToScreen("singleMenu");
  else if (screen === "autorzy") goToScreen("credits");
  else if (screen === "edytor") goToScreen("editorSetup");
  else if (screen === "bot") goToScreen("botSetup");
  else if (screen === "gra") startGame();
  else if (screen === "gra-bot") startBotGame();
  else if (screen === "zwyciestwo") {
    startGame();
    game.winner = 0;   // udajemy, że wygrał gracz 1
    goToScreen("victory");
  }

  if (currentScreen === "game") {
    showTurnBanner = params.get("baner") === "1";
    // zaznacz = co ma być wybrane w panelu: ratusz, jednostka (chłop) albo stawianie (koszary)
    const pick = params.get("zaznacz");
    const mine = game.objects.filter(obj => obj.owner === game.current);
    if (pick === "ratusz") selectedBuildingId = mine.find(obj => obj.type === "ratusz").id;
    if (pick === "jednostka") {
      const unit = mine.find(obj => obj.kind === "unit");
      selectUnit(unit, unit.cells[0]);
    }
    if (pick === "stawianie") startPlacing("building", "koszary");
    // Kamera (board-view.js)
    if (params.get("dotyk") === "1") setTouchMode(true);
    if (params.get("wieksza") === "1") toggleBigBoard();
    const zoomSteps = Number(params.get("przybliz")) || 0;
    for (let i = 0; i < zoomSteps; i++) zoomStep(ZOOM_BUTTON_STEP);
    // Dymek nad planszą (do zrzutów), np. &komunikat=Za mało punktów
    const toastText = params.get("komunikat");
    if (toastText) {
      setMessage(toastText);
      toastShownAt = Infinity;   // nie znika (zrzut robi się dopiero po ~5 s)
    }
    // Pokaz animacji walki zatrzymany w jednej chwili (do zrzutów), np. &walka=0.5 (animations.js)
    const fightProgress = params.get("walka");
    if (fightProgress !== null) startFightDemo(Number(fightProgress));
    // Powiększony obrazek (ui-panel.js)
    const art = params.get("obraz");
    if (art && (UNIT_TYPES[art] || BUILDING_TYPES[art])) {
      openArt(UNIT_TYPES[art] ? "unit" : "building", art, game.players[game.current].color);
    }
  }
}

const fontsLoading = loadFonts();
// Ekran ładowania: wczytujemy z góry obrazki, głosy i czcionki (preload.js)
if (currentScreen === "loading") startPreload(fontsLoading);
fontsLoading.then(function () {
  openScreenFromAddress();
  gameLoop(); // start!
});
