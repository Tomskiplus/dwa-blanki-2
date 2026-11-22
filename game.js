// =====================================================
//  DWA BLANKI II - ekrany, rysowanie i myszka
//  (dane są w data.js, zasady w rules.js)
// =====================================================

// --- Ustawienia (skrzynie z wartościami - zmieniaj śmiało!) ---

const GRID = 20;            // rozmiar jednej kratki na kartce (w pikselach)
const BLOCK = 60;           // rozmiar jednego kwadratu w kształtach (= 3 kratki)
const LINE_WIDTH = 4;       // grubość czarnych linii
const BLOCK_COLOR = "#ffffff";        // kolor wypełnienia kształtów
const HOVER_COLOR = "#ffe066";        // kolor ramki wybranej jednostki na planszy
const SELECTED_COLOR = "#dcebff";     // kolor wybranego przycisku (np. rozmiar planszy)
const FLOAT_AMOUNT = 4;     // jak mocno kształty "pływają" w górę i w dół (0 = stoją)

// Nowy wygląd (kolory jak w makiecie context/design/propozycja-ui.html)
const INK_COLOR = "#17171c";          // czarny "długopis" - ramki i napisy
const ACCENT_COLOR = "#ffd23f";       // żółty: przycisk pod myszką i ważne przyciski (START)
const ACCENT_HOVER_COLOR = "#ffc21a"; // ważny przycisk pod myszką - trochę ciemniejszy żółty
const TITLE_SHADOW_COLOR = "#a9c1dc"; // niebieski cień pod wielkimi napisami
const DECOR_COLOR_KEEP = 0.75;        // ile koloru gracza mają ozdoby na tytule (1 = pełny kolor)

// Czcionki (pliki są w assets/fonts/, podpięte w style.css).
// Na końcu każdej listy jest czcionka "zapasowa", gdyby plik się nie wczytał.
const FONTS = {
  title: "Bungee, 'Arial Black', sans-serif",     // wielkie tytuły
  ui: "Rubik, 'Segoe UI', Arial, sans-serif",      // napisy i przyciski
  hand: "Caveat, 'Comic Sans MS', cursive",        // dopiski "pisane ręcznie"
};
const FONT_WAIT_MS = 1500;  // najdłużej tyle czekamy na czcionki przed startem gry

const RECRUIT_TOP = 192;    // gdzie w panelu zaczyna się lista jednostek budynku
const RECRUIT_STEP = 28;    // odstęp między przyciskami jednostek (8 jednostek musi się zmieścić)
const BUILD_LIST_TOP = 194; // gdzie zaczyna się lista budowli w zakładce
const BUILD_LIST_STEP = 31; // odstęp między przyciskami budowli

const BOT_STEP_MS = 500;        // co ile milisekund bot robi jeden krok (500 = pół sekundy)
const BOT_FAST_AFTER = 20;      // po tylu krokach w jednej turze bot przyspiesza (duża armia)...
const BOT_FAST_STEP_MS = 150;   // ...i robi krok co tyle milisekund

const BOARD_AREA = 600;     // plansza zajmuje kwadrat 600×600 po lewej
const PANEL_X = 600;        // panel z informacjami zaczyna się tu
const PANEL_WIDTH = 200;    // szerokość panelu

// --- Przygotowanie canvasu ---

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d"); // ctx = "pędzel", którym rysujemy

// --- Stan programu (to, co zmienia się w czasie) ---
const mouse = { x: -1, y: -1 };  // gdzie jest myszka
let message = "";                // napis pokazywany po kliknięciu
let time = 0;                    // licznik czasu do animacji

// Na którym ekranie jesteśmy: "title", "singleMenu", "editorSetup", "botSetup", "game", "victory",
// a w grze przez internet (online.js) także "multiMenu", "searching" i "onlineEnd"
let currentScreen = "title";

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

// Wiersze wyboru kraju na ekranie EDYTOR: 2 kolumny po 4 graczy
const COUNTRY_ROW_TOP = 140;
const COUNTRY_ROW_STEP = 44;

// Gdzie stoi wiersz gracza "index" (lewy górny róg)
function countryRowPos(index) {
  const column = index < 4 ? 0 : 1;
  return { x: column === 0 ? 60 : 420, y: COUNTRY_ROW_TOP + (index % 4) * COUNTRY_ROW_STEP };
}

// Wiersze wyboru kraju na ekranie 1 VS BOT: "Ty" i "Bot", jeden pod drugim na środku
function botCountryRowPos(index) {
  return { x: 236, y: 100 + index * 48 };
}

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
let showTurnBanner = false;     // czy pokazać duży napis "Tura gracza X"
let turnBannerNote = "";        // dodatkowa linijka na banerze, np. "Czerwony wchodzi w erę feudalną!"
let buildTab = "budynki";       // która zakładka budowania jest otwarta: "budynki" albo "obrona"

// Ramka myszki (zaznaczanie kilku jednostek, żeby zrobić z nich oddział)
let dragStart = null;           // gdzie wciśnięto myszkę na planszy ({x, y} w pikselach) albo null
let isDragging = false;         // czy myszka przesunęła się na tyle, że rysujemy ramkę
let skipNextClick = false;      // po puszczeniu ramki przeglądarka wysyła "click" - ten jeden pomijamy
const DRAG_MIN_PIXELS = 6;      // o ile trzeba przesunąć myszkę, żeby to była ramka, a nie kliknięcie

// Zmienia ekran i czyści stary komunikat
function goToScreen(screenName) {
  currentScreen = screenName;
  message = "";
  if (screenName !== "multiMenu") hideCaptcha();   // okienko captchy tylko w MULTIPLAYER
  if (screenName !== "game") {
    clearChat();          // czat jest tylko w grze (chat.js)
    boardDesign = null;   // tło z kodu trwa do końca gry (designs.js)
  }
}

// =====================================================
//  RYSOWANIE KARTKI
// =====================================================

// Rysuje tło jak w zeszycie w kratkę
function drawPaper() {
  ctx.fillStyle = "#fbfaf4";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(61, 123, 253, 0.13)";  // jasnoniebieska kratka (prześwituje przez nią kartka)
  ctx.lineWidth = 1;

  // Linie pionowe - pętla idzie co jedną kratkę
  for (let x = 0; x <= canvas.width; x += GRID) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  // Linie poziome
  for (let y = 0; y <= canvas.height; y += GRID) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

// =====================================================
//  OZDOBY - jednostki i wieża na ekranie tytułowym
// =====================================================

// Rysuje jeden prostokąt z czarną ramką (nasz podstawowy klocek LEGO)
function drawBlock(x, y, w, h) {
  ctx.fillStyle = BLOCK_COLOR;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = LINE_WIDTH;
  ctx.strokeRect(x, y, w, h);
}

// Ozdoba = prawdziwa jednostka z gry (ten sam rysunek co na planszy, z drawings.js).
// x, y = lewy górny róg, tilt = lekkie przechylenie (w radianach), countryIndex = numer kraju.
// Zmienisz rysunek jednostki w drawings.js - ozdoba zmieni się sama.
function drawDecorUnit(unitKey, x, y, tilt, countryIndex) {
  const type = UNIT_TYPES[unitKey];
  const draw = UNIT_DRAWINGS[unitKey];
  if (!type || !draw) return;  // ktoś zmienił nazwę jednostki - po prostu nie rysujemy

  // Wymiary jednostki w kratkach, żeby obrócić ją wokół jej środka
  const width = Math.max(...type.shape.map(([cx]) => cx)) + 1;
  const height = Math.max(...type.shape.map(([, cy]) => cy)) + 1;
  const centerX = x + width * BLOCK / 2;
  const centerY = y + height * BLOCK / 2;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(tilt);
  ctx.translate(-centerX, -centerY);
  const color = lightColor(COUNTRIES[countryIndex].color, DECOR_COLOR_KEEP);
  drawPictureAt(type.shape, draw, x, y, BLOCK, 0, color);
  ctx.restore();
}

// Kształt wieży: kwadrat stojący na wysokim prostokącie
function drawTower(x, y) {
  drawBlock(x, y, BLOCK, BLOCK);              // kwadrat na górze
  drawBlock(x, y + BLOCK, BLOCK, 2 * BLOCK);  // prostokąt (2 kwadraty wysokości)
}

// Zwraca przesunięcie w górę/dół do "pływania".
// Math.sin daje liczby od -1 do 1, które płynnie się zmieniają - jak fala.
function floatOffset(delay) {
  return Math.sin(time * 0.03 + delay) * FLOAT_AMOUNT;
}

// Rysuje wszystkie ozdoby w ich miejscach:
// słoń bojowy w twoim kolorze, elitarny wojownik orłów w kolorze bota (z ekranu 1 VS BOT) i wieża
function drawDecorations() {
  drawDecorUnit("slon", 40, 380 + floatOffset(0), -0.07, botSetup.countries[0]);
  drawDecorUnit("eWojownikOrlow", 280, 460 + floatOffset(2), -0.05, botSetup.countries[1]);
  drawTower(700, 380 + floatOffset(4));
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

// Logo na ekranie tytułowym: "DWA BLANKI" i żółta, przechylona plakietka "II" (jak w makiecie)
function drawLogo(y, size) {
  const word = "DWA BLANKI";
  const badgeText = "II";
  const badgeSize = Math.round(size * 0.78);
  const gap = Math.round(size * 0.25);

  // Mierzymy obie części, żeby całe logo stało na środku
  ctx.font = fontFor(size, "title");
  const wordWidth = ctx.measureText(word).width;
  ctx.font = fontFor(badgeSize, "title");
  const badgeWidth = ctx.measureText(badgeText).width + badgeSize * 0.5;
  const left = (canvas.width - (wordWidth + gap + badgeWidth)) / 2;

  // 1. Napis z niebieskim cieniem
  ctx.font = fontFor(size, "title");
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const shadow = Math.round(size * 0.06);
  ctx.fillStyle = TITLE_SHADOW_COLOR;
  ctx.fillText(word, left + shadow, y + shadow);
  ctx.fillStyle = INK_COLOR;
  ctx.fillText(word, left, y);

  // 2. Plakietka "II" - przechylona o -7 stopni wokół swojego środka
  const badgeHeight = badgeSize * 1.15;
  const badgeX = left + wordWidth + gap;
  ctx.save();
  ctx.translate(badgeX + badgeWidth / 2, y);
  ctx.rotate(-7 * Math.PI / 180);
  drawChunkyBox(-badgeWidth / 2, -badgeHeight / 2, badgeWidth, badgeHeight, 12, 5, ACCENT_COLOR);
  ctx.font = fontFor(badgeSize, "title");
  ctx.textAlign = "center";
  ctx.fillStyle = INK_COLOR;
  ctx.fillText(badgeText, 0, badgeSize * 0.06);
  ctx.restore();
}

// Dopisek "ręcznie" pod logo
function drawTagline(text, y) {
  ctx.font = fontFor(30, "hand");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#5d6070";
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
//  PRZYCISKI KAŻDEGO EKRANU
//  Każdy przycisk: napis, pozycja (x, y), rozmiar (w, h)
//  i onClick - co się dzieje po kliknięciu.
// =====================================================

function getTitleButtons() {
  return [
    { label: "SINGLEPLAYER", x: 260, y: 200, w: 280, h: 60,
      onClick: () => goToScreen("singleMenu") },
    // Gra przez internet - ekrany są w online.js
    { label: "MULTIPLAYER", x: 260, y: 280, w: 280, h: 60,
      onClick: openMultiplayer },
  ];
}

function getSingleMenuButtons() {
  return [
    { label: "1 VS BOT", x: 260, y: 200, w: 280, h: 60,
      onClick: () => goToScreen("botSetup") },
    { label: "EDYTOR", x: 260, y: 280, w: 280, h: 60,
      onClick: () => goToScreen("editorSetup") },
    { label: "WSTECZ", x: 20, y: 530, w: 160, h: 50, fontSize: 22,
      onClick: () => goToScreen("title") },
  ];
}

function getEditorSetupButtons() {
  const buttons = [
    // Mniej graczy (ale nie mniej niż MIN_PLAYERS)
    { label: "−", x: 390, y: 84, w: 42, h: 42, fontSize: 28,
      onClick: () => { setup.playerCount = Math.max(MIN_PLAYERS, setup.playerCount - 1); } },
    // Więcej graczy (ale nie więcej niż MAX_PLAYERS)
    { label: "+", x: 490, y: 84, w: 42, h: 42, fontSize: 28,
      onClick: () => { setup.playerCount = Math.min(MAX_PLAYERS, setup.playerCount + 1); } },
    { label: "START", x: 260, y: 450, w: 280, h: 60, primary: true,
      onClick: startGame },
    { label: "WSTECZ", x: 20, y: 530, w: 160, h: 50, fontSize: 22,
      onClick: () => goToScreen("singleMenu") },
  ];

  buttons.push(...getSizeButtons(setup, 360));

  // Strzałki ◀ ▶ przy każdym graczu - zmieniają jego kraj
  for (let i = 0; i < setup.playerCount; i++) {
    buttons.push(...getCountryArrows(setup.countries, i, countryRowPos(i)));
  }

  return buttons;
}

// Po jednym przycisku dla każdego rozmiaru planszy (pętla po BOARD_SIZES z data.js).
// settings = ustawienia ekranu (setup albo botSetup), y = wysokość przycisków
function getSizeButtons(settings, y) {
  return Object.keys(BOARD_SIZES).map((key, index) => {
    const size = BOARD_SIZES[key];
    return {
      label: size.name + " " + size.cols + "×" + size.rows,
      x: 115 + index * 195, y: y, w: 180, h: 50, fontSize: 18,
      selected: settings.sizeKey === key,
      onClick: () => { settings.sizeKey = key; },
    };
  });
}

// Strzałki ◀ ▶ zmieniające kraj gracza "index" (wiersz stoi w miejscu "pos")
function getCountryArrows(countries, index, pos) {
  return [
    { label: "◀", x: pos.x + 110, y: pos.y, w: 34, h: 34, fontSize: 16,
      onClick: () => changeCountry(countries, index, -1) },
    { label: "▶", x: pos.x + 294, y: pos.y, w: 34, h: 34, fontSize: 16,
      onClick: () => changeCountry(countries, index, 1) },
  ];
}

// Przyciski ekranu 1 VS BOT: kraje, tryb bota, plansza, START i WSTECZ
function getBotSetupButtons() {
  const buttons = [
    { label: "OFENSYWNY", x: 205, y: 236, w: 185, h: 46, fontSize: 20,
      selected: botSetup.mode === "offensive",
      onClick: () => { botSetup.mode = "offensive"; } },
    { label: "DEFENSYWNY", x: 410, y: 236, w: 185, h: 46, fontSize: 20,
      selected: botSetup.mode === "defensive",
      onClick: () => { botSetup.mode = "defensive"; } },
    { label: "START", x: 260, y: 455, w: 280, h: 60, primary: true,
      onClick: startBotGame },
    { label: "WSTECZ", x: 20, y: 530, w: 160, h: 50, fontSize: 22,
      onClick: () => goToScreen("singleMenu") },
  ];
  buttons.push(...getSizeButtons(botSetup, 375));
  // Strzałki krajów: wiersz 0 = ty, wiersz 1 = bot
  for (let i = 0; i < 2; i++) {
    buttons.push(...getCountryArrows(botSetup.countries, i, botCountryRowPos(i)));
  }
  return buttons;
}

function getGameButtons() {
  // Gdy widać baner zmiany tury, przyciski są "zasłonięte"
  if (showTurnBanner) return [];

  // Mały przycisk MENU w prawym górnym rogu panelu.
  // Przez internet zamiast niego jest PODDAJ SIĘ (z gry przez internet się nie "wychodzi").
  let menuButton = { label: "MENU", x: PANEL_X + PANEL_WIDTH - 62, y: 12, w: 50, h: 26, fontSize: 11,
    onClick: () => goToScreen("title") };
  if (online) menuButton = getSurrenderButton(PANEL_X + PANEL_WIDTH - 74, 12, 66, 26);   // online.js

  // Przez internet, w turze przeciwnika: tylko PODDAJ SIĘ (patrzymy, nic nie zmieniamy)
  // (+ przycisk WYCISZ CZAT z chat.js, gdy przeciwnik coś napisał)
  if (!isMyTurn()) return [menuButton, ...getChatButtons()];

  const buttons = [];
  const x = PANEL_X + 15;
  const w = PANEL_WIDTH - 30;
  const selected = getSelectedBuilding();

  if (getSelectedUnit()) {
    // Wybrana jednostka: tylko przycisk ZAMKNIJ (informacje rysuje drawPanel)
    buttons.push({ label: "ZAMKNIJ", x: x, y: 255, w: w, h: 34, fontSize: 15,
      onClick: clearSelection });
  } else if (selected) {
    // Kliknięty budynek: w fazie budowy lista - jednostki, ulepszenia i badania (niskie przyciski)
    getBuildingMenu(selected).forEach((item, index) => {
      buttons.push(Object.assign({
        x: x, y: RECRUIT_TOP + index * RECRUIT_STEP, w: w, h: RECRUIT_STEP - 3, fontSize: 13,
      }, item));
    });
    // Mały przycisk "X" obok nagłówka zamyka budynek
    buttons.push({ label: "X", x: PANEL_X + PANEL_WIDTH - 38, y: 162, w: 24, h: 24, fontSize: 14,
      onClick: clearSelection });
  } else {
    // Nic nie kliknięte: dwie zakładki i budowle z wybranej zakładki
    for (const [tab, label, tabX] of [["budynki", "BUDYNKI", x], ["obrona", "OBRONA", x + 88]]) {
      buttons.push({ label: label, x: tabX, y: 164, w: 82, h: 22, fontSize: 12,
        selected: buildTab === tab,
        onClick: () => { buildTab = tab; action = null; } });
    }
    getBuildableKeys().forEach((key, index) => {
      const type = BUILDING_TYPES[key];
      buttons.push({
        label: type.name + " (" + type.shape.length + ")",
        x: x, y: BUILD_LIST_TOP + index * BUILD_LIST_STEP, w: w, h: BUILD_LIST_STEP - 3, fontSize: 14,
        selected: action !== null && action.key === key,
        onClick: () => startPlacing("building", key),
      });
    });
  }

  // Przycisk następnej ery - tylko gdy nic nie jest wybrane i nie jesteśmy w ostatniej erze
  const nothingSelected = !getSelectedUnit() && !selected && !action;
  if (nothingSelected && game.players[game.current].era < MAX_ERA) {
    buttons.push({ label: "NASTĘPNA ERA", x: x, y: 478, w: w, h: 42, fontSize: 18,
      onClick: goToNextEra });
  }

  buttons.push({ label: "KONIEC TURY", x: x, y: 530, w: w, h: 52, fontSize: 20, primary: true,
    onClick: finishTurn });
  buttons.push(menuButton);
  buttons.push(...getChatButtons());   // WYCISZ CZAT (chat.js)

  return buttons;
}

// Lista przycisków w panelu wybranego budynku:
//  - jednostki do zrobienia, np. "Pikinier (1)"
//  - ulepszenia, np. "↑ Halabardnik (4)"
//  - badania w uniwersytecie, np. "Zbadaj: Proch (4)"
// hint = podpowiedź pokazywana w panelu, gdy myszka jest nad przyciskiem
function getBuildingMenu(building) {
  const items = [];

  for (const key of getRecruitOptions(game, building)) {
    items.push({
      label: UNIT_TYPES[key].name + " (" + unitCost(key) + ")",
      selected: action !== null && action.key === key,
      onClick: () => startPlacing("unit", key),
    });
  }
  for (const up of getUpgradeOptions(game, building)) {
    const fromName = UNIT_TYPES[up.from].name;
    const toName = UNIT_TYPES[up.to].name;
    items.push({
      label: "↑ " + toName + " (" + UPGRADE_COST + ")",
      hint: "Ulepszenie: wszyscy " + fromName + " staną się: " + toName + ".",
      onClick: () => buyFromMenu(buyUpgrade(game, building, up.from), "Ulepszono: " + fromName + " → " + toName + "!"),
    });
  }
  for (const key of getResearchOptions(game, building)) {
    items.push({
      label: "Zbadaj: " + RESEARCH[key].name + " (" + RESEARCH_COST + ")",
      hint: RESEARCH[key].info,
      onClick: () => buyFromMenu(buyResearch(game, building, key), "Zbadano: " + RESEARCH[key].name + "!"),
    });
  }
  return items;
}

// Po kliknięciu ulepszenia/badania: pokazujemy wynik w panelu
function buyFromMenu(result, successText) {
  if (!result.ok) {
    message = result.reason;
    return;
  }
  message = "";
  attackInfo = successText;   // niebieski napis w panelu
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
  if (currentScreen === "title") return getTitleButtons();
  if (currentScreen === "singleMenu") return getSingleMenuButtons();
  if (currentScreen === "editorSetup") return getEditorSetupButtons();
  if (currentScreen === "botSetup") return getBotSetupButtons();
  if (currentScreen === "game") return getGameButtons();
  if (currentScreen === "victory") return getVictoryButtons();
  if (currentScreen === "multiMenu") return getMultiMenuButtons();   // online.js
  if (currentScreen === "searching") return getSearchingButtons();   // online.js
  if (currentScreen === "onlineEnd") return getOnlineEndButtons();   // online.js
  return [];
}

// =====================================================
//  EKRANY MENU
// =====================================================

function drawTitleScreen() {
  drawPaper();        // 1. czysta kartka
  drawDecorations();  // 2. ozdoby: słoń, wojownik orłów i wieża
  drawLogo(92, 64);   // 3. logo "DWA BLANKI II"
  drawTagline("strategia prosto z zeszytu w kratkę", 158);
  getButtons().forEach(drawButton);       // 4. przyciski
  drawMessage(375);   // 5. komunikat po kliknięciu
}

function drawSingleMenuScreen() {
  drawPaper();
  drawBigTitle("SINGLEPLAYER", 100, 56);
  getButtons().forEach(drawButton);
  drawMessage(390);
}

function drawEditorSetupScreen() {
  drawPaper();
  drawBigTitle("EDYTOR", 50, 46);

  // Liczba graczy: napis, a obok przyciski − i + z liczbą pomiędzy
  drawText("Liczba graczy:", 290, 105, 24, "#000000");
  drawText(String(setup.playerCount), 461, 105, 32, "#000000");

  // Wiersz dla każdego gracza: kwadracik w kolorze kraju, "Gracz N", ◀ nazwa kraju ▶
  for (let i = 0; i < setup.playerCount; i++) {
    drawCountryRow(countryRowPos(i), "Gracz " + (i + 1), setup.countries[i]);
  }

  // Rozmiar planszy
  drawText("Plansza", canvas.width / 2, 340, 24, "#000000");

  getButtons().forEach(drawButton);
}

// Jeden wiersz wyboru kraju: kwadracik w kolorze kraju, podpis (np. "Gracz 1") i nazwa kraju
// (strzałki ◀ ▶ to przyciski - rysuje je drawButton)
function drawCountryRow(pos, label, countryIndex) {
  const country = COUNTRIES[countryIndex];
  ctx.fillStyle = country.color;
  ctx.fillRect(pos.x, pos.y + 5, 24, 24);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 2;
  ctx.strokeRect(pos.x, pos.y + 5, 24, 24);
  drawText(label, pos.x + 32, pos.y + 17, 16, "#000000", "left");
  // Długie nazwy (np. "Ciemnopomarańczowy") pomniejszamy, żeby zmieściły się między strzałkami
  // (126 = miejsce między strzałkami z małym odstępem z obu stron)
  const nameSize = fitFont(country.name, 14, "ui", 126, 8);
  drawText(country.name, pos.x + 219, pos.y + 17, nameSize, "#000000");
}

// Krótki opis, jak gra bot w danym trybie
function botModeInfo(mode) {
  if (mode === "offensive") return "Zbiera " + BOT_ARMY_TO_ATTACK + " wojaków i rusza do ataku.";
  return "Broni bazy. Walczy, gdy podejdziesz na " + BOT_DEFEND_RADIUS + " pól.";
}

function drawBotSetupScreen() {
  drawPaper();
  drawBigTitle("1 VS BOT", 50, 46);

  drawCountryRow(botCountryRowPos(0), "Ty", botSetup.countries[0]);
  drawCountryRow(botCountryRowPos(1), "Bot", botSetup.countries[1]);

  // Tryb bota: przyciski OFENSYWNY / DEFENSYWNY i opis pod nimi
  drawText("Tryb bota", canvas.width / 2, 220, 24, "#000000");
  drawText(botModeInfo(botSetup.mode), canvas.width / 2, 305, 16, "#555555");

  drawText("Plansza", canvas.width / 2, 355, 24, "#000000");

  getButtons().forEach(drawButton);
}

// =====================================================
//  GRA - plansza
// =====================================================

// Tworzy nową grę z ustawień edytora i przechodzi na ekran gry
function startGame() {
  if (online) leaveOnlineGame();   // na wszelki wypadek: EDYTOR to nie gra przez internet
  vsBot = null;                    // ...i nie gra z botem
  game = createGame(setup.playerCount, setup.sizeKey, setup.countries);
  setupBoard();
  clearSelection();
  clearChat();             // nowa gra = pusty czat
  showTurnBanner = true;   // na start pokazujemy, kto zaczyna
  goToScreen("game");
}

// Liczy, jak duża ma być jedna kratka, żeby cała plansza zmieściła się w 600×600
function setupBoard() {
  const cell = Math.floor(Math.min(BOARD_AREA / game.cols, BOARD_AREA / game.rows));
  board = {
    cell: cell,
    // Przesunięcie, żeby plansza była na środku swojego obszaru
    offsetX: Math.floor((BOARD_AREA - cell * game.cols) / 2),
    offsetY: Math.floor((BOARD_AREA - cell * game.rows) / 2),
  };
}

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
  setupBoard();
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
  // Żaba bota też wali językiem (tak jak twoja w attackTarget)
  if (step.type === "attack" && result.ok) {
    const attacker = findObjectById(game, step.attackerId);
    if (attacker.kind === "unit" && UNIT_TYPES[attacker.type].tongueAttack) startTongueAttack(attacker, target, result.destroyed);
  }

  // Bot wygrał? Od razu ekran końca. (Nie kończymy tury - po wygranej
  // endTurn oddałby turę z powrotem botowi, bo nie ma już innego żywego gracza)
  if (game.winner !== null) {
    goToScreen("victory");
    return;
  }
  // Tura bota się skończyła (koniec tury albo nowa era) - teraz twoja tura
  if (game.current !== vsBot.botSlot) {
    botStepsThisTurn = 0;
    botLastObjectId = null;
    clearSelection();
    message = "";
    // Nowa era bota? Napis na twoim banerze (tak jak przy erze gracza w goToNextEra)
    turnBannerNote = step.type === "advanceEra" && result.ok
      ? botName + " przechodzi do " + ERA_GENITIVE[result.era] + "!"
      : "";
    showTurnBanner = true;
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
    setupBoard();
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

  if (!previous || previous.current !== game.current) {
    // Zmieniła się tura
    clearSelection();
    message = "";
    if (isMyTurn()) showTurnBanner = true;   // "TWOJA TURA"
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
  attackInfo = "";
}

// Wybiera jednostkę i liczy, dokąd może dojść jej oddział
function selectUnit(unit, cell) {
  clearSelection();
  selectedUnitId = unit.id;
  selectedAnchor = cell;
  refreshReachable();
  if (unit.isNew) message = "Nowa jednostka - ruszy się w następnej turze.";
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
  message = "";
  if (picked.length === 0) return;

  const groups = formSquads(game, picked.map(unit => unit.id));
  if (groups.length === 0) {
    message = "Nowe jednostki ruszą się w następnej turze.";
    return;
  }
  // Najpierw wybieramy największą grupę
  groups.sort((a, b) => b.length - a.length);
  const first = game.objects.find(obj => obj.id === groups[0][0]);
  selectUnit(first, first.cells[0]);
  const squadCount = groups.filter(group => group.length >= 2).length;
  if (squadCount > 0) attackInfo = "Oddziały z ramki: " + squadCount + " (do końca tury).";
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
    message = result.reason;
    return;
  }

  // Żaba wali językiem! (sama animacja - obrażenia już się policzyły)
  if (unit.kind === "unit" && UNIT_TYPES[unit.type].tongueAttack) startTongueAttack(unit, target, result.destroyed);

  const targetName = target.kind === "unit" ? UNIT_TYPES[target.type].name : BUILDING_TYPES[target.type].name;
  attackInfo = "Trafienie! " + targetName + ": -" + result.damage + " życia.";
  if (result.destroyed) attackInfo = "Trafienie! Zniszczono: " + targetName + "!";

  refreshReachable();  // zniszczony wróg mógł zwolnić drogę
  afterAction();
  // Przez internet ekran końca pokaże online.js, gdy baza potwierdzi wygraną
  if (game.winner !== null && !online) goToScreen("victory");
}

// Zaczyna stawianie budynku albo jednostki - za myszką pojawi się "duch" kształtu
function startPlacing(kind, key) {
  const building = selectedBuildingId;
  clearSelection();
  selectedBuildingId = building;  // budynek zostaje wybrany (jeśli robimy w nim jednostkę)
  action = { kind: kind, key: key, rotation: 0 };
  message = "";
}

// Kończy turę i pokazuje baner następnego gracza
function finishTurn() {
  endTurn(game);
  clearSelection();
  message = "";
  turnBannerNote = "";
  // Przez internet i z botem baneru nie ma - teraz po prostu patrzymy na turę przeciwnika
  showTurnBanner = !online && !isBotGame();
  if (isBotGame()) resetBotClock();   // bot zacznie za pół sekundy
  afterAction();
}

// Przycisk NASTĘPNA ERA: przejście do kolejnej ery (to od razu kończy turę)
function goToNextEra() {
  const player = game.players[game.current];  // zapamiętujemy, bo advanceEra zmieni gracza
  const result = advanceEra(game);
  if (!result.ok) {
    message = result.reason;
    return;
  }
  clearSelection();
  message = "";
  turnBannerNote = player.colorName + " przechodzi do " + ERA_GENITIVE[result.era] + "!";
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
  if (!board || pos.x >= PANEL_X) return null;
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
      // Palisada i mur: tryb stawiania zostaje, żeby klikać pole za polem
      const isWall = action.kind === "building" && BUILDING_TYPES[action.key].wall;
      if (!isWall) action = null;
      message = "";
      afterAction();
    } else {
      message = result.reason;
    }
    return;
  }

  message = "";
  attackInfo = "";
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
      afterAction();
    } else {
      message = result.reason;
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
    refreshReachable();            // wieża/zamek: od razu liczymy cele do strzału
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
function drawBuilding(building) {
  const type = BUILDING_TYPES[building.type];
  const color = game.players[building.owner].color;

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
function drawUnit(unit) {
  const color = lightColor(game.players[unit.owner].color);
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
  drawPictureAt(shape, draw, corner.x, corner.y, board.cell, rotation, fillColor);
}

// To samo, ale w dowolnym miejscu canvasu (x, y = lewy górny róg, s = rozmiar kratki).
// Używa tego plansza (drawPicture) i ozdoby na ekranie tytułowym (drawDecorUnit).
function drawPictureAt(shape, draw, x, y, s, rotation, fillColor) {
  // Wymiary kształtu przed obrotem (w kratkach)
  const width = Math.max(...shape.map(([cx]) => cx)) + 1;
  const height = Math.max(...shape.map(([, cy]) => cy)) + 1;

  // Po obrocie rysunek "ucieka" w lewo/w górę - przesuwamy go z powrotem.
  // (tak samo, jak shapeCells w rules.js przesuwa kratki do (0, 0))
  const shifts = [[0, 0], [height, 0], [width, height], [0, width]];
  const [shiftX, shiftY] = shifts[rotation];

  ctx.save();  // zapamiętujemy ustawienia pędzla, żeby potem je przywrócić
  ctx.translate(x + shiftX * s, y + shiftY * s);
  ctx.rotate(rotation * Math.PI / 2);
  ctx.strokeStyle = "#1a1a1a";                       // czarny "długopis"
  ctx.fillStyle = fillColor || "rgba(0, 0, 0, 0)";  // kolor środka rysunku (albo przezroczysty)
  ctx.lineWidth = Math.max(1.5, s * 0.08);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  draw(ctx, s);
  ctx.restore(); // przywracamy pędzel (bez przesunięcia i obrotu)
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

// Rysuje wszystkie obiekty: najpierw budynki, potem jednostki (żeby były "na wierzchu")
function drawObjects() {
  for (const obj of game.objects) {
    if (obj.kind === "building") drawBuilding(obj);
  }
  for (const obj of game.objects) {
    if (obj.kind === "unit") drawUnit(obj);
  }
  // Gdy kilku graczy ma ten sam kraj - mała cyfra z numerem gracza na każdym obiekcie
  for (const obj of game.objects) {
    if (game.players[obj.owner].showNumber) drawOwnerNumber(obj);
  }
  for (const obj of game.objects) {
    drawHpBar(obj);
  }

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

  // Kropki na polach, na które może trafić "uchwyt" (kliknięta kratka jednostki)
  ctx.fillStyle = "rgba(41, 128, 185, 0.45)";
  for (const key of reachableMoves.keys()) {
    const [dx, dy] = key.split(",").map(Number);
    const p = cellToPixel(selectedAnchor.x + dx, selectedAnchor.y + dy);
    const r = board.cell * 0.2;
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
function drawGhost() {
  const cells = getGhostCells(mouseToCell(mouse));
  if (!cells) return;

  const color = checkGhost(cells).ok ? "#2ecc71" : "#e74c3c";
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = color;
  for (const c of cells) {
    // Kratki poza planszą pomijamy (ale duch i tak będzie czerwony)
    if (!isInsideBoard(game, c.x, c.y)) continue;
    const p = cellToPixel(c.x, c.y);
    ctx.fillRect(p.x, p.y, board.cell, board.cell);
  }
  ctx.globalAlpha = 1;
  drawShapeOutline(cells.filter(c => isInsideBoard(game, c.x, c.y)), 2, color);

  // Jednostka: na duchu widać też jej rysunek (w aktualnym obrocie)
  if (action.kind === "unit") drawUnitPicture(action.key, cells, action.rotation);
  // Budowla z rysunkiem (mur, brama, wieża...): półprzezroczysty rysunek na duchu
  if (action.kind === "building" && BUILDING_DRAWINGS[action.key]) {
    ctx.globalAlpha = 0.6;
    drawPicture(BUILDING_TYPES[action.key].shape, BUILDING_DRAWINGS[action.key], cells, action.rotation,
      game.players[game.current].color);
    ctx.globalAlpha = 1;
  }
}

// =====================================================
//  GRA - panel z informacjami (po prawej)
// =====================================================

function drawPanel() {
  // Tło panelu
  ctx.fillStyle = "#f3efe2";
  ctx.fillRect(PANEL_X, 0, PANEL_WIDTH, canvas.height);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(PANEL_X, 0);
  ctx.lineTo(PANEL_X, canvas.height);
  ctx.stroke();

  const left = PANEL_X + 15;
  const centerX = PANEL_X + PANEL_WIDTH / 2;
  const player = game.players[game.current];

  // Przez internet napis jest mniejszy, bo obok jest zegar tury i przycisk PODDAJ SIĘ
  drawText("TURA " + game.turn, left, 26, online ? 17 : 22, "#000000", "left");
  if (online) drawOnlineClock();   // zegar tury 5:00 (online.js)

  // Kto teraz gra - prostokąt w kolorze gracza
  ctx.fillStyle = player.color;
  ctx.fillRect(left, 48, PANEL_WIDTH - 30, 32);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 2;
  ctx.strokeRect(left, 48, PANEL_WIDTH - 30, 32);
  drawText(player.colorName, centerX, 65, 19, "#ffffff");

  drawPlayerSquares(centerX, 95);

  // Era gracza, np. "Era feudalna (2/4)"
  drawText(eraTitle(player.era) + " (" + player.era + "/" + MAX_ERA + ")", centerX, 115, 14, "#1a5276");

  // Punkty budowy (wspólne: na budowanie i na kroki ponad darmowe)
  drawText("Punkty budowy: " + game.buildPoints, left, 136, 17, "#000000", "left");
  if (game.barracksBonus > 0) {
    drawText("+" + game.barracksBonus + " bonus na koszary", left, 154, 13, "#555555", "left");
  }

  // Przez internet, w turze przeciwnika: zamiast budowania - "Tura przeciwnika" i statystyki
  if (!isMyTurn()) {
    drawOpponentTurnPanel(left);   // online.js
    getButtons().forEach(drawButton);
    return;
  }

  // Środek panelu: informacje o jednostce albo nagłówek nad przyciskami.
  // infoY = gdzie pod spodem wypisać podpowiedź
  const unit = getSelectedUnit();
  const selected = getSelectedBuilding();
  let infoY = 190;
  if (unit) {
    drawUnitInfo(unit, left);
    infoY = 305;
  } else if (selected) {
    // Wybrany budynek: nazwa, a pod nią jednostki do zrobienia albo informacje o budowli
    drawText(BUILDING_TYPES[selected.type].name, left, 176, 15, "#000000", "left");
    const recruits = getBuildingMenu(selected).length;
    if (recruits > 0) {
      infoY = RECRUIT_TOP + recruits * RECRUIT_STEP + 12;
    } else {
      infoY = drawBuildingInfo(selected, left);
    }
  } else {
    // Zakładki BUDYNKI / OBRONA rysują się jako przyciski; pod listą podpowiedź
    infoY = BUILD_LIST_TOP + getBuildableKeys().length * BUILD_LIST_STEP + 12;
  }

  drawPanelInfo(left, infoY);

  getButtons().forEach(drawButton);
}

// Rząd małych kwadracików - po jednym dla każdego gracza.
// Gracz, który ma turę, ma grubą ramkę; gracz, który odpadł, ma krzyżyk.
function drawPlayerSquares(centerX, y) {
  const size = 16;
  const gap = 5;
  const count = game.players.length;
  let x = centerX - (count * size + (count - 1) * gap) / 2;

  game.players.forEach((p, index) => {
    ctx.fillStyle = p.color;
    ctx.fillRect(x, y - size / 2, size, size);
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = index === game.current ? 3 : 1;
    ctx.strokeRect(x, y - size / 2, size, size);
    if (!p.alive) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y - size / 2);
      ctx.lineTo(x + size, y + size / 2);
      ctx.moveTo(x + size, y - size / 2);
      ctx.lineTo(x, y + size / 2);
      ctx.stroke();
    }
    x += size + gap;
  });
}

// Informacje o wybranej budowli (bez jednostek do zrobienia): życie, strzelanie, budowa.
// Zwraca y, pod którym można pisać podpowiedź.
function drawBuildingInfo(building, left) {
  const type = BUILDING_TYPES[building.type];
  drawText("Życie: " + building.hp + "/" + building.maxHp, left, 196, 13, "#333333", "left");
  let y = 214;
  if (building.underConstruction) {
    drawText("W budowie! Gotowy w następnej", left, y, 13, "#b9770e", "left");
    drawText("turze (zabierze " + building.debt + " pkt).", left, y + 18, 13, "#b9770e", "left");
    return y + 46;
  }
  if (type.attack) {
    const state = building.hasAttacked ? "strzał użyty" : "strzał gotowy";
    drawText("Atak: " + type.attack + "   Zasięg: " + type.range, left, y, 13, "#333333", "left");
    drawText("(" + state + ")", left, y + 18, 13, "#333333", "left");
    return y + 46;
  }
  if (type.gate) {
    drawText("Twoje jednostki przechodzą,", left, y, 13, "#333333", "left");
    drawText("wrogowie nie.", left, y + 18, 13, "#333333", "left");
    return y + 46;
  }
  if (type.wall) {
    drawText("Blokuje drogę wszystkim.", left, y, 13, "#333333", "left");
    return y + 28;
  }
  return y + 10;
}

// Informacje o wybranej jednostce: nazwa, życie, atak, zasięg i punkty ruchu oddziału
function drawUnitInfo(unit, left) {
  const type = UNIT_TYPES[unit.type];
  const squad = getSquadOfUnit(game, unit);

  drawText(type.name, left, 172, 17, "#000000", "left");
  drawText("Życie: " + unit.hp + "/" + unit.maxHp + "   Atak: " + type.attack, left, 195, 13, "#333333", "left");
  // Czy jednostka może jeszcze zaatakować w tej turze
  let attackState = "atak gotowy";
  const attacks = maxAttacks(game, unit);   // np. jeż: 15 na turę
  if (type.attack <= 0) attackState = "nie walczy";
  else if (unit.debt) attackState = "dług " + unit.debt + " pkt";   // jednostka z zamku zrobiona na dług
  else if (unit.isNew) attackState = "nowa - czeka";
  else if (unit.hasAttacked) attackState = "atak użyty";
  else if (attacks > 1) attackState = "ataki: " + (attacks - (unit.attacksUsed || 0)) + "/" + attacks;
  // Zasięg 999 (kot z AK-47) to "nieskończoność" - pokazujemy znaczek ∞
  const range = type.range >= 999 ? "∞" : type.range;
  drawText("Zasięg: " + range + "   (" + attackState + ")", left, 213, 13, "#333333", "left");

  if (squad) {
    // Ruch = darmowe kroki (najsłabszej jednostki w oddziale) + wspólne punkty budowy
    const size = squad.unitIds.length;
    const squadText = size === 1 ? "Sam" : "Oddział: " + size + " jedn.";
    // Żaba ma ruch "bez końca" (999 kroków) - pokazujemy ∞
    const movePoints = squad.points >= UNLIMITED_STEPS ? "∞" : squad.points;
    drawText(squadText + "   Ruch: " + movePoints, left, 236, 13, "#000000", "left");
  }
}

// Podpowiedź albo powód, dla którego czegoś nie wolno. y = gdzie zacząć pisać.
function drawPanelInfo(left, y) {
  let text = "Kliknij budynek albo jednostkę.";
  let color = "#555555";

  // Gdy nic nie jest wybrane: co trzeba mieć do następnej ery
  if (game.players[game.current].era < MAX_ERA) {
    const eraCheck = canAdvanceEra(game);
    if (eraCheck.ok) {
      text = "Masz wszystko do następnej ery!";
      color = "#1e8449";
    } else {
      text = eraCheck.reason;
    }
  }
  const selectedBuilding = getSelectedBuilding();
  if (selectedBuilding) {
    const hasRecruits = getRecruitOptions(game, selectedBuilding).length > 0;
    const hasMenu = getBuildingMenu(selectedBuilding).length > 0;
    text = hasRecruits ? "Wybierz jednostkę, potem kliknij obok budynku (albo obok swojej jednostki przy nim)." : (hasMenu ? "Wybierz z listy." : "");
    color = "#555555";
    if (canFight(selectedBuilding) && attackTargets.length === 0 && !selectedBuilding.hasAttacked) {
      text = "Brak wrogów w zasięgu.";
    }
    if (attackTargets.length > 0) {
      text = "Czerwona ramka = wróg w zasięgu. Kliknij go, żeby strzelić!";
      color = "#c0392b";
    }
  }

  // Myszka nad wrogiem w zasięgu wieży/zamku - ile obrażeń zadamy
  const attacker = getSelectedAttacker();
  if (attacker && attacker.kind === "building") {
    const cell = mouseToCell(mouse);
    const hovered = cell ? getObjectAt(game, cell.x, cell.y) : null;
    if (hovered && attackTargets.includes(hovered)) {
      text = "Obrażenia: " + getDamage(game, attacker, hovered) + " (wróg ma " + hovered.hp + " życia).";
      color = "#c0392b";
    }
  }

  const unit = getSelectedUnit();
  if (unit) {
    text = "Kliknij pole, żeby ruszyć. Przeciągnij ramkę myszką = oddział.";
    if (attackTargets.length > 0) {
      text = "Czerwona ramka = wróg w zasięgu. Kliknij go, żeby zaatakować!";
      color = "#c0392b";
    }
    const move = getHoveredMove();
    if (move) {
      text = "Ten ruch kosztuje " + move.cost + " pkt.";
      color = "#1e8449";
    }
    // Myszka nad wrogiem w zasięgu - pokazujemy, ile obrażeń zadamy
    const cell = mouseToCell(mouse);
    const hovered = cell ? getObjectAt(game, cell.x, cell.y) : null;
    if (hovered && attackTargets.includes(hovered)) {
      text = "Obrażenia: " + getDamage(game, unit, hovered) + " (wróg ma " + hovered.hp + " życia).";
      color = "#c0392b";
    }
  }

  // Wynik ostatniego ataku
  if (attackInfo !== "") {
    text = attackInfo;
    color = "#1a5276";
  }

  if (action) {
    text = "Kliknij na planszy, żeby postawić. R = obróć, Esc = anuluj.";
    // Jeśli duch stoi w złym miejscu - pokazujemy dlaczego
    const ghost = getGhostCells(mouseToCell(mouse));
    if (ghost) {
      const check = checkGhost(ghost);
      if (!check.ok) { text = check.reason; color = "#c0392b"; }
    }
  }
  // Myszka nad przyciskiem ulepszenia/badania - pokazujemy, co ono daje
  const hoveredButton = getButtons().find(btn => btn.hint && isInside(mouse.x, mouse.y, btn));
  if (hoveredButton) { text = hoveredButton.hint; color = "#1a5276"; }

  if (message !== "") { text = message; color = "#c0392b"; }

  drawWrappedText(text, left, y, PANEL_WIDTH - 30, 18, 14, color);
}

// Pisze tekst w kilku linijkach, żeby zmieścił się w szerokości maxWidth
function drawWrappedText(text, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = fontFor(size, "ui");
  const words = text.split(" ");
  let line = "";

  for (const word of words) {
    const testLine = line === "" ? word : line + " " + word;
    // Jeśli linijka zrobiła się za długa - piszemy to, co było, i zaczynamy nową
    if (ctx.measureText(testLine).width > maxWidth && line !== "") {
      drawText(line, x, y, size, color, "left");
      line = word;
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  drawText(line, x, y, size, color, "left");
}

// Duży napis na środku ekranu: "Tura gracza X - kliknij, aby zacząć"
function drawTurnBanner() {
  const player = game.players[game.current];

  // Przyciemnienie całego ekranu
  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Okienko w kolorze gracza
  ctx.fillStyle = player.color;
  ctx.fillRect(150, 200, 500, 200);
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = LINE_WIDTH;
  ctx.strokeRect(150, 200, 500, 200);

  drawText("TURA " + game.turn, 400, 235, 26, "#ffffff");
  // Przez internet: "TWOJA TURA" albo czyja tura (w EDYTORZE zawsze "Gracz ...")
  let title = "Gracz " + player.colorName;
  let hint = "Kliknij, aby zacząć";
  // Z botem baner widać tylko w twojej turze
  if ((online || isBotGame()) && isMyTurn()) title = "TWOJA TURA (" + player.colorName + ")";
  if (online && !isMyTurn()) {
    title = "Zaczyna: " + player.colorName;
    hint = "Kliknij, aby oglądać";
  }
  drawText(title, 400, 282, title.length > 22 ? 26 : 40, "#ffffff");
  drawText(eraTitle(player.era), 400, 320, 18, "#ffffff");
  // Informacja o zmianie ery poprzedniego gracza (jeśli była)
  if (turnBannerNote !== "") drawText("⭐ " + turnBannerNote, 400, 350, 16, "#ffffff");
  drawText(hint, 400, 380, 18, "#ffffff");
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

// =====================================================
//  ANIMACJA: JĘZYK ŻABY
//  Język wyciąga się do celu, wali go ("PLASK!") i wraca.
//  To tylko obrazek - obrażenia liczy attack() z rules.js od razu.
// =====================================================

const TONGUE_MS = 600;          // ile trwa cała animacja (w milisekundach)
const TONGUE_COLOR = "#ec6f8e"; // różowy język
let tongueAttacks = [];         // trwające animacje: { from, to, ghost, startedAt } (from/to = środek w kratkach)

// Zaczyna animację języka od atakującego do celu.
// destroyed = cel już zniknął z planszy - rysujemy go jeszcze jako "ducha",
// aż język w niego trafi (inaczej żaba waliłaby w puste miejsce)
function startTongueAttack(attacker, target, destroyed) {
  tongueAttacks.push({
    from: cellsCenter(attacker.cells),   // cellsCenter jest w rules.js
    to: cellsCenter(target.cells),
    ghost: destroyed ? target : null,
    startedAt: Date.now(),
  });
}

// Środek (w kratkach, np. x: 3.5) -> piksele na canvasie
function centerToPixel(center) {
  return {
    x: board.offsetX + (center.x + 0.5) * board.cell,
    y: board.offsetY + (center.y + 0.5) * board.cell,
  };
}

// Rysuje wszystkie trwające animacje języka (co klatkę, z drawGameScreen)
function drawTongueAttacks() {
  const now = Date.now();
  tongueAttacks = tongueAttacks.filter(t => now - t.startedAt < TONGUE_MS);   // skończone wyrzucamy

  for (const tongue of tongueAttacks) {
    const progress = (now - tongue.startedAt) / TONGUE_MS;   // od 0 (start) do 1 (koniec)
    // Pierwsza połowa: język się wyciąga (0 -> 1), druga: wraca (1 -> 0)
    const reach = progress < 0.5 ? progress * 2 : (1 - progress) * 2;

    // Zniszczony cel stoi jeszcze, dopóki język go nie trafi (połowa animacji)
    if (tongue.ghost && progress < 0.5) {
      if (tongue.ghost.kind === "unit") drawUnit(tongue.ghost);
      else drawBuilding(tongue.ghost);
    }

    const from = centerToPixel(tongue.from);
    const to = centerToPixel(tongue.to);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    // Język wychodzi z brzegu żaby (a nie z jej środka)
    const startX = from.x + (to.x - from.x) / length * board.cell * 0.7;
    const startY = from.y + (to.y - from.y) / length * board.cell * 0.7;
    const tipX = startX + (to.x - startX) * reach;
    const tipY = startY + (to.y - startY) * reach;

    // Język: gruba czarna kreska, a na niej trochę cieńsza różowa (czyli różowy z obwódką)
    ctx.lineCap = "round";
    for (const [color, width] of [["#1a1a1a", 0.26], [TONGUE_COLOR, 0.16]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = board.cell * width;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
    }
    // Kulka na końcu języka
    ctx.fillStyle = TONGUE_COLOR;
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = Math.max(1.5, board.cell * 0.06);
    ctx.beginPath();
    ctx.arc(tipX, tipY, board.cell * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineCap = "butt";

    // Trafienie (środek animacji): napis "PLASK!" nad celem
    if (progress > 0.4 && progress < 0.85) {
      drawText("PLASK!", to.x, to.y - board.cell * 0.8, Math.max(14, board.cell * 0.55), "#c0392b");
    }
  }
}

function drawGameScreen() {
  drawPaper();
  drawBoardGrid();
  drawObjects();
  drawTongueAttacks();               // język żaby (nad jednostkami, pod panelem)
  drawGhost();
  drawFrame();
  drawPanel();
  if (online) drawOnlineOverlay();   // czerwony pasek "przeciwnik się rozłączył" (online.js)
  drawChat();                        // wiadomości czatu w lewym dolnym rogu (chat.js)
  if (showTurnBanner) drawTurnBanner();
}

// =====================================================
//  MYSZKA
// =====================================================

// Zamienia pozycję myszki na ekranie na pozycję na canvasie.
// Potrzebne, bo canvas może być zmniejszony na małym ekranie.
// clientLeft/clientTop = grubość czarnej ramki z CSS - pomijamy ją, żeby kliknięcie trafiało
// dokładnie tam, gdzie jest kursor (clientWidth/clientHeight = sama kartka, bez ramki).
function getMousePos(event) {
  const rect = canvas.getBoundingClientRect();
  const left = rect.left + canvas.clientLeft;
  const top = rect.top + canvas.clientTop;
  return {
    x: (event.clientX - left) * (canvas.width / canvas.clientWidth),
    y: (event.clientY - top) * (canvas.height / canvas.clientHeight),
  };
}

// Ruch myszki: zapamiętujemy, gdzie jest, i zmieniamy kursor na "rączkę" nad przyciskiem
canvas.addEventListener("mousemove", function (event) {
  const pos = getMousePos(event);
  mouse.x = pos.x;
  mouse.y = pos.y;

  // Trzymamy wciśniętą myszkę i przesunęliśmy ją trochę - to już ramka, a nie kliknięcie
  if (dragStart && Math.hypot(pos.x - dragStart.x, pos.y - dragStart.y) >= DRAG_MIN_PIXELS) {
    isDragging = true;
  }

  const overButton = getButtons().some(btn => isInside(mouse.x, mouse.y, btn));
  canvas.style.cursor = overButton ? "pointer" : "default";
});

// Wciśnięcie myszki na planszy: może to początek ramki (gdy nic nie stawiamy)
canvas.addEventListener("mousedown", function (event) {
  if (currentScreen !== "game" || showTurnBanner || action || event.button !== 0) return;
  if (!isMyTurn()) return;   // przez internet: w turze przeciwnika nie robimy oddziałów
  const pos = getMousePos(event);
  if (pos.x >= PANEL_X) return;  // ramkę rysujemy tylko na planszy
  dragStart = pos;
  isDragging = false;
});

// Puszczenie myszki (też poza canvasem): jeśli była ramka - robimy z niej oddziały
window.addEventListener("mouseup", function (event) {
  if (isDragging) {
    finishFrame(dragStart, mouse);
    // "click" przyjdzie tylko, gdy puściliśmy myszkę nad canvasem
    skipNextClick = event.target === canvas;
  }
  dragStart = null;
  isDragging = false;
});

// Kliknięcie: sprawdzamy, który przycisk na TYM ekranie został kliknięty
canvas.addEventListener("click", function (event) {
  const pos = getMousePos(event);

  // To "kliknięcie" to tak naprawdę koniec ramki - pomijamy je
  if (skipNextClick) {
    skipNextClick = false;
    return;
  }

  // Baner zmiany tury znika po kliknięciu w dowolnym miejscu
  if (currentScreen === "game" && showTurnBanner) {
    showTurnBanner = false;
    return;
  }

  for (const btn of getButtons()) {
    if (isInside(pos.x, pos.y, btn)) {
      btn.onClick();
      return; // klikamy tylko jeden przycisk naraz
    }
  }

  // Nie trafiliśmy w przycisk - może w planszę?
  if (currentScreen === "game") clickBoard(pos);
});

// Prawy przycisk myszy anuluje stawianie (zamiast pokazywać menu przeglądarki)
canvas.addEventListener("contextmenu", function (event) {
  event.preventDefault();
  action = null;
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

function gameLoop() {
  time++;

  // Rysujemy ekran, na którym teraz jesteśmy
  if (currentScreen === "title") drawTitleScreen();
  else if (currentScreen === "singleMenu") drawSingleMenuScreen();
  else if (currentScreen === "editorSetup") drawEditorSetupScreen();
  else if (currentScreen === "botSetup") drawBotSetupScreen();
  else if (currentScreen === "game") {
    runBotStep();      // w turze bota: co pół sekundy jeden krok bota
    drawGameScreen();
  }
  else if (currentScreen === "victory") drawVictoryScreen();
  else if (currentScreen === "multiMenu") drawMultiMenuScreen();   // online.js
  else if (currentScreen === "searching") drawSearchingScreen();   // online.js
  else if (currentScreen === "onlineEnd") drawOnlineEndScreen();   // online.js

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
//   ekran = single, edytor, bot, gra (EDYTOR, 2 graczy), gra-bot (1 VS BOT)
//   plansza = mala, srednia, duza;  baner=1 = zostaw baner "Tura gracza"
function openScreenFromAddress() {
  const params = new URLSearchParams(window.location.search);
  const screen = params.get("ekran");
  const size = params.get("plansza");
  if (size && BOARD_SIZES[size]) {
    setup.sizeKey = size;
    botSetup.sizeKey = size;
  }

  if (screen === "single") goToScreen("singleMenu");
  else if (screen === "edytor") goToScreen("editorSetup");
  else if (screen === "bot") goToScreen("botSetup");
  else if (screen === "gra") startGame();
  else if (screen === "gra-bot") startBotGame();

  if (currentScreen === "game") showTurnBanner = params.get("baner") === "1";
}

loadFonts().then(function () {
  openScreenFromAddress();
  gameLoop(); // start!
});
