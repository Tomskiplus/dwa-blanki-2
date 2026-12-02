// =====================================================
//  DWA BLANKI II - menu w HTML
//  Ekrany: tytułowy, SINGLEPLAYER, 1 VS BOT, EDYTOR, zwycięstwo, a w grze przez internet
//  MULTIPLAYER, szukanie i wynik (HTML jest w index.html, wygląd w style.css).
//  Napisy na ekranach gry przez internet wpisuje online.js (renderOnlineScreen).
//  Wzór wyglądu: context/design/propozycja-ui.html.
//
//  Ustawienia trzymamy w tych samych "skrzyniach" co wcześniej (game.js):
//    setup    = EDYTOR (liczba graczy, kraje, plansza)
//    botSetup = 1 VS BOT (twój kraj, kraj bota, tryb bota, plansza)
//  Gra startuje tymi samymi funkcjami: startGame() i startBotGame().
// =====================================================


const DECOR_COLOR_KEEP = 0.75;  // ile koloru gracza mają ozdoby na tytule (1 = pełny kolor)
const DECOR_PADDING = 4;        // margines wokół rysunku ozdoby (żeby gruba kreska nie była ucięta)

const menu = document.getElementById("menu");
const gameScreen = document.getElementById("game-screen");   // ekran gry (ui-panel.js)
const gameWrap = document.getElementById("game-wrap");       // pudełko na wszystko

// =====================================================
//  IKONY - proste rysunki SVG tą samą "kreską długopisu" (z makiety)
// =====================================================
const ICON_PATHS = {
  person: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20.5c0-4 3.1-7 7-7s7 3 7 7"/>',
  squad: '<circle cx="8.5" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M2.5 20c0-3.6 2.7-6.2 6-6.2s6 2.6 6 6.2M15 14.2c3.2 0 6.5 2 6.5 5.8"/>',
  robot: '<rect x="4.5" y="8" width="15" height="11.5" rx="3"/><path d="M12 4v4M9.5 16h5"/><circle cx="9" cy="12.5" r="1.1"/><circle cx="15" cy="12.5" r="1.1"/><circle cx="12" cy="3.5" r="1"/>',
  pencil: '<path d="M4 20l1.2-4.8L15.8 4.6a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L8.8 18.8z"/><path d="M14 6.5l3.5 3.5"/>',
  sword: '<path d="M20 4l-1 4.2-8.6 8.6-3.2-3.2L15.8 5z"/><path d="M5.2 12.4l6.4 6.4M7.4 16.6L4 20"/>',
  shield: '<path d="M12 3l7.5 2.8v5.7c0 4.6-3.2 7.9-7.5 9.5-4.3-1.6-7.5-4.9-7.5-9.5V5.8z"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  // Ikony panelu gry (ui-panel.js)
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="0.6"/>',
  boot: '<path d="M8.5 3.5c1.9 0 3 1.9 3 4.6s-1.1 4.4-3 4.4-3-1.7-3-4.4 1.1-4.6 3-4.6zM15.5 11.5c1.9 0 3 1.9 3 4.6s-1.1 4.4-3 4.4-3-1.7-3-4.4 1.1-4.6 3-4.6z"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
  up: '<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  // Narzędzia planszy (board-view.js) i czat
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  expand: '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>',
  frame: '<rect x="4" y="5" width="16" height="14" rx="1.5" stroke-dasharray="3 2.5"/>',
  chat: '<path d="M4 5.5h16v10H10l-4.5 4v-4H4z"/>',
  // Muzyka i dźwięki (sound.js) - wersja "Off" jest przekreślona
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  soundOff: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>',
  music: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
  musicOff: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/><path d="M3 3l18 18"/>',
};

// Zwraca kod SVG ikony o nazwie "name" i rozmiarze "size" (w pikselach)
function icon(name, size) {
  const s = size || 24;
  return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON_PATHS[name] + "</svg>";
}

// Wstawia ikony we wszystkie miejsca oznaczone data-icon="nazwa"
function fillIcons(root) {
  root.querySelectorAll("[data-icon]").forEach(el => {
    el.innerHTML = icon(el.dataset.icon, el.dataset.size);
  });
}

// =====================================================
//  POKAZYWANIE EKRANÓW
// =====================================================

// Woła ją goToScreen (game.js) przy każdej zmianie ekranu. Pokazuje JEDNO z dwóch miejsc:
//  - ekran gry: plansza + pasek + panel (ui-panel.js),
//  - menu w HTML (wszystkie pozostałe ekrany - każdy to jedna sekcja w #menu).
function showHtmlScreen(screenName) {
  const isGame = screenName === "game";
  menu.hidden = isGame;
  gameScreen.hidden = !isGame;
  gameWrap.classList.toggle("is-game", isGame);   // ekran gry jest większy niż menu
  menu.querySelectorAll(".screen").forEach(section => {
    section.classList.toggle("active", section.dataset.screen === screenName);
  });
  if (!isGame) {
    // Okienko pauzy nie może czekać na następną grę. (Chowamy je wprost, bo ui-panel.js
    // wczytuje się później - przy starcie strony jego funkcji jeszcze nie ma.)
    document.getElementById("pause").hidden = true;
    renderMenu();
  }
  if (screenName === "victory") renderVictory();
  if (ONLINE_SCREENS.includes(screenName)) renderOnlineScreen();   // online.js: od razu, bez czekania na klatkę
  // Ekran gry właśnie się pokazał - mierzymy planszę od razu (game.js), żeby kratki
  // miały dobry rozmiar już w pierwszej klatce
  if (isGame) resizeBoardCanvas();
}

// =====================================================
//  BUDOWANIE MENU (raz, na starcie)
//  Rzeczy, które zależą od danych z data.js: wybór krajów, rozmiary planszy, opisy trybów bota.
// =====================================================

// Kod HTML wyboru kraju: ◀ [kolor + nazwa] ▶
// list = "bot" albo "editor" (czyje to ustawienia), index = który gracz
function countryPickerHtml(list, index) {
  return '<div class="picker" data-list="' + list + '" data-index="' + index + '">' +
    '<button class="btn btn-icon btn-xs" data-list="' + list + '" data-index="' + index + '" data-dir="-1" ' +
      'aria-label="Poprzedni kraj">' + icon("left", 16) + "</button>" +
    '<div class="picker-name"><span class="swatch"></span><span class="picker-label"></span></div>' +
    '<button class="btn btn-icon btn-xs" data-list="' + list + '" data-index="' + index + '" data-dir="1" ' +
      'aria-label="Następny kraj">' + icon("right", 16) + "</button>" +
  "</div>";
}

// Kod HTML kropek ze wszystkimi kolorami - klik w kropkę = od razu ten kraj (1 VS BOT)
function countryDotsHtml(list, index) {
  return '<div class="dots">' + COUNTRIES.map((country, countryIndex) =>
    '<button class="dot" style="--c:' + country.color + '" title="' + country.name + '" ' +
      'aria-label="' + country.name + '" data-list="' + list + '" data-index="' + index + '" ' +
      'data-set="' + countryIndex + '"></button>').join("") +
  "</div>";
}

// Przyciski rozmiaru planszy (pętla po BOARD_SIZES z data.js), np. "Mała 20×15"
function sizeButtonsHtml(list) {
  return Object.keys(BOARD_SIZES).map(key => {
    const size = BOARD_SIZES[key];
    const name = size.name.charAt(0) + size.name.slice(1).toLowerCase();   // "MAŁA" -> "Mała"
    return '<button data-list="' + list + '" data-size-key="' + key + '">' +
      name + "<small>" + size.cols + "×" + size.rows + "</small></button>";
  }).join("");
}

function buildMenu() {
  // 1 VS BOT: karta "Ty" (gracz 0) i karta "Bot" (gracz 1)
  menu.querySelectorAll("[data-player-card]").forEach(card => {
    const index = Number(card.dataset.playerCard);
    card.innerHTML = '<div class="who">' + (index === 0 ? "Ty" : "Bot") + "</div>" +
      countryPickerHtml("bot", index) + countryDotsHtml("bot", index);
  });

  // MULTIPLAYER: te same klocki wyboru kraju (tylko twój kraj)
  menu.querySelector("[data-online-card]").innerHTML = '<div class="who">Twój kraj</div>' +
    countryPickerHtml("online", 0) + countryDotsHtml("online", 0);

  // EDYTOR: wiersz dla każdego z MAX_PLAYERS graczy (nadmiarowe chowa renderMenu)
  let rows = "";
  for (let i = 0; i < MAX_PLAYERS; i++) {
    rows += '<div class="prow"><span class="prow-label">Gracz ' + (i + 1) + "</span>" +
      countryPickerHtml("editor", i) + "</div>";
  }
  document.getElementById("editor-rows").innerHTML = rows;

  // Rozmiary planszy na obu ekranach
  menu.querySelectorAll("[data-sizes]").forEach(group => {
    group.innerHTML = sizeButtonsHtml(group.dataset.sizes);
  });

  // Opisy trybów bota - z bot.js, więc zmienisz liczbę wojaków w bocie i opis zmieni się sam
  menu.querySelectorAll("[data-mode-info]").forEach(info => {
    info.textContent = botModeInfo(info.dataset.modeInfo);
  });

  fillIcons(menu);
}

// =====================================================
//  ODŚWIEŻANIE MENU (po każdym kliknięciu)
//  Nic nie budujemy od nowa - tylko zmieniamy kolory, napisy i to, co jest wciśnięte.
//  aria-pressed="true" = przycisk wciśnięty (CSS maluje go na żółto / niebiesko).
// =====================================================

// Czyje ustawienia: "bot" = 1 VS BOT, "editor" = EDYTOR
function settingsFor(list) {
  return list === "bot" ? botSetup : setup;
}

// Lista krajów (numery w COUNTRIES) dla wyboru "list".
// "online" = MULTIPLAYER: tam jest tylko twój kraj (onlineCountry z online.js) - dajemy go jako listę
// z jednym elementem, żeby ◀ ▶ i kropki działały tak samo jak w 1 VS BOT i EDYTORZE.
function countriesFor(list) {
  if (list === "online") return [onlineCountry];
  return settingsFor(list).countries;
}

function setPressed(button, pressed) {
  button.setAttribute("aria-pressed", String(pressed));
}

function renderMenu() {
  // Wybór kraju: kolorowy kwadracik i nazwa
  menu.querySelectorAll(".picker").forEach(picker => {
    const countries = countriesFor(picker.dataset.list);
    const country = COUNTRIES[countries[Number(picker.dataset.index)]];
    picker.querySelector(".swatch").style.setProperty("--c", country.color);
    const label = picker.querySelector(".picker-label");
    label.textContent = country.name;
    label.title = country.name;   // za długa nazwa jest ucięta "…" - pełna pokaże się po najechaniu
  });

  // Kropki kolorów: wciśnięta ta, która jest teraz wybrana
  menu.querySelectorAll(".dot").forEach(dot => {
    const countries = countriesFor(dot.dataset.list);
    setPressed(dot, countries[Number(dot.dataset.index)] === Number(dot.dataset.set));
  });

  // Tryb bota i rozmiar planszy
  menu.querySelectorAll("[data-mode]").forEach(button => setPressed(button, button.dataset.mode === botSetup.mode));
  menu.querySelectorAll("[data-size-key]").forEach(button => {
    setPressed(button, settingsFor(button.dataset.list).sizeKey === button.dataset.sizeKey);
  });

  // EDYTOR: liczba graczy, tyle widocznych wierszy, przyciski − / + wyłączone na granicach
  document.getElementById("editor-count").textContent = setup.playerCount;
  menu.querySelectorAll(".prow").forEach((row, index) => { row.hidden = index >= setup.playerCount; });
  menu.querySelector('[data-step="-1"]').disabled = setup.playerCount <= MIN_PLAYERS;
  menu.querySelector('[data-step="1"]').disabled = setup.playerCount >= MAX_PLAYERS;

  drawDecor();   // ozdoby na tytule mają kolory z ekranu 1 VS BOT
}

// =====================================================
//  EKRAN ZWYCIĘSTWA (EDYTOR i 1 VS BOT)
// =====================================================

// Wpisuje zwycięzcę: w EDYTORZE "Wygrywa gracz X", z botem - "WYGRAŁEŚ!" albo "BOT WYGRAŁ"
function renderVictory() {
  if (!game || game.winner === null) return;
  const winner = game.players[game.winner];
  let title = "Zwycięstwo!";
  let subtitle = "Wygrywa gracz";
  if (isBotGame()) {
    const humanWon = game.winner === vsBot.humanSlot;
    title = humanWon ? "Wygrałeś!" : "Bot wygrał";
    subtitle = humanWon ? "Pokonałeś bota!" : "Wygrywa bot";
  }
  document.getElementById("victory-title").textContent = title;
  document.getElementById("victory-sub").textContent = subtitle;
  const nameElement = document.getElementById("victory-name");
  nameElement.textContent = winner.colorName;
  fitText(nameElement, 18);   // ui-panel.js: długa nazwa nie wyjdzie z okienka
  document.getElementById("victory-turn").textContent = "w turze " + game.turn;
  // Okienko w kolorze zwycięzcy; napis biały albo czarny (na żółtym biały byłby nieczytelny - ui-panel.js)
  const card = document.getElementById("victory-card");
  card.style.setProperty("--c", winner.color);
  card.style.setProperty("--c-text", textOn(winner.color));
}

// =====================================================
//  OZDOBY NA TYTULE - rysunki jednostek z drawings.js na małych canvasach
// =====================================================

// Ile kratek szerokości i wysokości ma kształt (np. słoń 3×3, wojownik orłów 4×1)
function shapeBox(shape) {
  return {
    cols: Math.max(...shape.map(([x]) => x)) + 1,
    rows: Math.max(...shape.map(([, y]) => y)) + 1,
  };
}

function drawDecor() {
  menu.querySelectorAll("canvas[data-decor]").forEach(decor => {
    const key = decor.dataset.decor;
    const type = UNIT_TYPES[key];
    const draw = UNIT_DRAWINGS[key];
    const width = decor.parentElement.clientWidth;   // szerokość ustawia CSS (.decor-a, .decor-b)
    if (!type || !draw || width === 0) return;       // brak rysunku albo ekran schowany - pomijamy

    // Kratka tak duża, żeby cała jednostka zmieściła się w szerokości ozdoby
    const box = shapeBox(type.shape);
    const cell = (width - DECOR_PADDING * 2) / box.cols;
    const height = Math.round(cell * box.rows + DECOR_PADDING * 2);

    // Ostry obraz na ekranach o dużej gęstości pikseli (telefony): canvas ma więcej pikseli,
    // a setTransform sprawia, że rysujemy w zwykłych "pikselach CSS"
    const ratio = window.devicePixelRatio || 1;
    decor.width = Math.round(width * ratio);
    decor.height = Math.round(height * ratio);
    decor.style.height = height + "px";
    const pen = decor.getContext("2d");
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, width, height);

    const country = COUNTRIES[botSetup.countries[Number(decor.dataset.player)]];
    const color = lightColor(country.color, DECOR_COLOR_KEEP);
    drawPictureAt(pen, type.shape, draw, DECOR_PADDING, DECOR_PADDING, cell, 0, color);
  });
}

// =====================================================
//  KLIKNIĘCIA - jeden "słuchacz" na całe menu.
//  Sprawdzamy, który przycisk kliknięto, po jego atrybutach data-...
// =====================================================

menu.addEventListener("click", function (event) {
  const button = event.target.closest("button");
  if (!button) return;
  const data = button.dataset;
  if (data.sound) return;   // przyciski muzyki/dźwięków obsługuje sound.js
  playSound("click");       // sound.js

  // Przejście na inny ekran albo start gry - po tym nic tu już nie odświeżamy
  if (data.go) return goToScreen(data.go);
  if (data.action === "multiplayer") return openMultiplayer();   // online.js
  if (data.action === "start-bot") return startBotGame();
  if (data.action === "start-editor") return startGame();
  if (data.action === "new-game") return goToScreen(isBotGame() ? "botSetup" : "editorSetup");   // po zwycięstwie
  // Gra przez internet (online.js)
  if (data.action === "search") return startSearch();
  if (data.action === "stop-search") return stopSearch();
  if (data.action === "leave-online") {
    leaveOnlineGame();
    return goToScreen("title");
  }

  // Zmiana ustawień
  const settings = settingsFor(data.list);
  const countries = countriesFor(data.list);
  if (data.dir) changeCountry(countries, Number(data.index), Number(data.dir));   // ◀ ▶
  if (data.set) countries[Number(data.index)] = Number(data.set);                // kropka
  if (data.list === "online") setOnlineCountry(countries[0]);   // online.js: zapamięta wybór na następny raz
  if (data.sizeKey) settings.sizeKey = data.sizeKey;
  if (data.mode) botSetup.mode = data.mode;
  if (data.step) {
    // Liczba graczy: nie mniej niż MIN_PLAYERS i nie więcej niż MAX_PLAYERS
    const count = setup.playerCount + Number(data.step);
    setup.playerCount = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, count));
  }
  renderMenu();
});

// Zmiana rozmiaru okna (np. obrót telefonu) - ozdoby mogą mieć inną szerokość
window.addEventListener("resize", drawDecor);

// --- Start: budujemy menu i pokazujemy ekran, na którym jesteśmy (na początku: tytułowy) ---
buildMenu();
updateSoundButtons();   // ikonki muzyki i dźwięków (sound.js)
showHtmlScreen(currentScreen);
