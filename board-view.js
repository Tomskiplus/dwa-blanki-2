// =====================================================
//  KAMERA PLANSZY - przybliżanie, przesuwanie, dotyk, minimapa
//  (faza 4 planu context/changes/nowy-wyglad-ui/plan.md)
// =====================================================
//
// Jak to działa? Cały kod rysujący (game.js) liczy pozycję kratki z trzech liczb w "board":
//   board.cell    = ile pikseli ma jedna kratka,
//   board.offsetX = gdzie na canvasie jest lewy górny róg planszy (w poziomie),
//   board.offsetY = to samo w pionie.
// Kamera zmienia TYLKO te trzy liczby. Większa kratka = przybliżenie, inne offsety = przesunięcie.
// Rysowanie nic o tym nie wie - po prostu rysuje w nowym miejscu, a to, co wystaje poza canvas,
// jest niewidoczne (jak okno w ścianie: widzisz tylko kawałek ogrodu).
//
// Sterowanie:
//  - komputer: kliknięcie = jak dawniej, przeciągnięcie myszką = ramka oddziału,
//              kółko = przybliż w miejscu kursora, strzałki = przesuń, + / - / 0 = przybliż / oddal / cała plansza
//  - telefon:  stuknięcie = kliknięcie, przeciągnięcie palcem = przesuń, dwa palce = przybliż,
//              przycisk "Ramka" = następne przeciągnięcie palcem robi ramkę oddziału

const MIN_TOUCH_CELL = 20;    // na telefonie kratka mniejsza niż tyle pikseli jest za mała dla palca...
const PHONE_ZOOM_CELL = 26;   // ...więc wtedy zaczynamy z takim przybliżeniem
const MAX_CELL = 64;          // największe przybliżenie (kratka w pikselach)
const ZOOM_BUTTON_STEP = 1.35;  // o ile przybliża przycisk "+" (i klawisz +)
const ZOOM_WHEEL_STEP = 1.15;   // o ile przybliża jeden "ząbek" kółka myszy
const ARROW_CELLS = 3;          // o ile kratek przesuwa jedna strzałka
const TAP_MOVE_PIXELS = 8;      // palec przesunął się mniej = to stuknięcie, a nie przesuwanie
const PHONE_LAYOUT_WIDTH = 720; // to samo co "@container wrap (max-width: 720px)" w style.css
const MINIMAP_WIDTH = 110;      // szerokość minimapy w pikselach (komputer)...
const MINIMAP_PHONE_WIDTH = 72; // ...i na telefonie (tam plansza jest mniejsza)
const ARROW_HINT_MS = 4000;     // jak długo widać podpowiedź o strzałkach
const ARROW_HINT_KEY = "dwaBlanki.arrowHintShown";   // zapamiętujemy w przeglądarce, że już ją widziałeś

// Stan kamery (położenie i wielkość kratki są w "board" - patrz wyżej)
const view = {
  mode: "auto",      // "auto" = sami wybieramy przybliżenie, "fit" = cała plansza, "manual" = gracz przybliżył
  fitCell: 4,        // wielkość kratki, przy której widać całą planszę
  needsFocus: true,  // nowa gra: gdy tylko poznamy rozmiar planszy, ustawiamy kamerę na twojej bazie
  turnKey: "",       // "tura:gracz" - po zmianie (EDYTOR) kamera jedzie do bazy nowego gracza
  botObjectId: null, // ostatni obiekt bota, który pokazaliśmy
  width: 0,          // dla jakiego rozmiaru canvasu kamera była ostatnio ustawiona
  height: 0,         // (potrzebne, żeby po zmianie rozmiaru znaleźć stary środek)
};

let usingTouch = false;   // czy gracz używa palca (inne podpowiedzi, przycisk Ramka)
let frameTool = false;    // telefon: przycisk "Ramka" włączony = przeciągnięcie palcem robi ramkę

const boardTools = document.querySelector(".board-tools");
const minimap = document.getElementById("minimap");
const boardHint = document.getElementById("board-hint");

// =====================================================
//  LICZENIE: jak duża kratka i co widać
// =====================================================

// Czy ekran gry ma układ telefonu (wąski - jak w CSS)?
function isPhoneLayout() {
  return document.getElementById("game-wrap").clientWidth <= PHONE_LAYOUT_WIDTH;
}

// Czy kratki muszą być większe? Na telefonie albo na ekranie dotykowym (palec jest grubszy niż kursor)
function wantsBigCells() {
  return isPhoneLayout() || usingTouch;
}

// Szerokość minimapy (na telefonie mniejsza)
function minimapWidth() {
  return isPhoneLayout() ? MINIMAP_PHONE_WIDTH : MINIMAP_WIDTH;
}

// Wielkość kratki, przy której CAŁA plansza mieści się na canvasie
function computeFitCell() {
  const areaWidth = boardSize.width - BOARD_PADDING * 2;
  const areaHeight = boardSize.height - BOARD_PADDING * 2;
  return Math.max(4, Math.floor(Math.min(areaWidth / game.cols, areaHeight / game.rows)));
}

// Pilnuje, żeby kratka nie była mniejsza niż "cała plansza" ani większa niż MAX_CELL
function clampCell(cell) {
  return Math.max(view.fitCell, Math.min(MAX_CELL, Math.round(cell)));
}

// Czy plansza jest przybliżona (nie mieści się cała)?
function isZoomed() {
  if (!board || !game) return false;
  return game.cols * board.cell + BOARD_PADDING * 2 > boardSize.width + 1 ||
    game.rows * board.cell + BOARD_PADDING * 2 > boardSize.height + 1;
}

// Nowa gra: kamera od nowa (wołają startGame, startBotGame i gra przez internet w game.js)
function resetView() {
  view.mode = "auto";
  view.needsFocus = true;
  view.turnKey = "";
  view.botObjectId = null;
  board = null;
  setFrameTool(false);
  gameScreen.classList.remove("board-max");
  setupBoard();
}

// Ustawia "board" (wielkość kratki i przesunięcie). Woła ją resizeBoardCanvas (game.js)
// po każdej zmianie rozmiaru planszy - wtedy zostawiamy na środku to samo miejsce co wcześniej.
function setupBoard() {
  if (!game) return;
  const ready = boardSize.width > 0;   // czy już wiemy, jak duży jest canvas
  view.fitCell = ready ? computeFitCell() : 4;

  // Co było na środku ekranu? (żeby po zmianie rozmiaru okna patrzeć dalej w to samo miejsce)
  // Liczymy ze STAREGO rozmiaru - boardSize ma już nowy (zmienił go resizeBoardCanvas)
  const keepCenter = board && !view.needsFocus ? viewCenter(view.width, view.height) : null;
  view.width = boardSize.width;
  view.height = boardSize.height;

  let cell = view.fitCell;
  if (view.mode === "auto") cell = wantsBigCells() && view.fitCell < MIN_TOUCH_CELL ? PHONE_ZOOM_CELL : view.fitCell;
  if (view.mode === "manual" && board) cell = clampCell(board.cell);
  board = { cell: cell, offsetX: 0, offsetY: 0 };

  if (keepCenter) {
    centerOn(keepCenter.x, keepCenter.y);
  } else {
    focusOnPlayer(watcherSlot());
    if (ready) view.needsFocus = false;
  }
  clampView();
}

// Który punkt planszy (w kratkach, mogą być ułamki) jest na środku canvasu o rozmiarze width × height
// (bez podania rozmiaru - obecny canvas)
function viewCenter(width, height) {
  return {
    x: ((width || boardSize.width) / 2 - board.offsetX) / board.cell,
    y: ((height || boardSize.height) / 2 - board.offsetY) / board.cell,
  };
}

// Przesuwa kamerę tak, żeby punkt planszy (col, row) był na środku canvasu
function centerOn(col, row) {
  board.offsetX = boardSize.width / 2 - col * board.cell;
  board.offsetY = boardSize.height / 2 - row * board.cell;
}

// Pilnuje, żeby nie "wyjechać" poza planszę. Gdy plansza mieści się cała - stoi na środku.
function clampView() {
  board.offsetX = clampAxis(board.offsetX, game.cols * board.cell, boardSize.width);
  board.offsetY = clampAxis(board.offsetY, game.rows * board.cell, boardSize.height);
}

// To samo dla jednej osi: offset = przesunięcie, boardLength = długość planszy, viewLength = długość canvasu
function clampAxis(offset, boardLength, viewLength) {
  if (boardLength + BOARD_PADDING * 2 <= viewLength) return Math.floor((viewLength - boardLength) / 2);
  const smallest = viewLength - boardLength - BOARD_PADDING;   // prawy/dolny brzeg planszy przy krawędzi
  const biggest = BOARD_PADDING;                               // lewy/górny brzeg planszy przy krawędzi
  return Math.round(Math.min(biggest, Math.max(smallest, offset)));
}

// Czyja to plansza? Na tego gracza patrzy kamera na starcie
function watcherSlot() {
  if (online) return online.mySlot;
  if (isBotGame()) return vsBot.humanSlot;
  return game.current;
}

// Środek kratek obiektu (w kratkach)
function objectCenter(obj) {
  const xs = obj.cells.map(c => c.x);
  const ys = obj.cells.map(c => c.y);
  return {
    x: (Math.min(...xs) + Math.max(...xs) + 1) / 2,
    y: (Math.min(...ys) + Math.max(...ys) + 1) / 2,
  };
}

// Kamera na bazie gracza (ratusz, a gdy go nie ma - jakikolwiek jego obiekt)
function focusOnPlayer(slot) {
  const mine = game.objects.filter(obj => obj.owner === slot);
  const target = mine.find(obj => obj.type === "ratusz") || mine[0];
  if (target) {
    const center = objectCenter(target);
    centerOn(center.x, center.y);
  } else {
    centerOn(game.cols / 2, game.rows / 2);
  }
  clampView();
}

// Jeśli obiekt jest poza tym, co widać - kamera jedzie do niego (np. ruch bota)
function keepInView(obj) {
  if (!isZoomed()) return;
  const xs = obj.cells.map(c => c.x);
  const ys = obj.cells.map(c => c.y);
  const left = board.offsetX + Math.min(...xs) * board.cell;
  const top = board.offsetY + Math.min(...ys) * board.cell;
  const right = board.offsetX + (Math.max(...xs) + 1) * board.cell;
  const bottom = board.offsetY + (Math.max(...ys) + 1) * board.cell;
  const visible = left >= 0 && top >= 0 && right <= boardSize.width && bottom <= boardSize.height;
  if (visible) return;
  const center = objectCenter(obj);
  centerOn(center.x, center.y);
  clampView();
}

// =====================================================
//  RUCHY KAMERY (przyciski, kółko, palce, strzałki)
// =====================================================

// Przybliża/oddala tak, żeby punkt canvasu (anchorX, anchorY) został w miejscu (jak przy szczypaniu)
function zoomTo(newCell, anchorX, anchorY) {
  if (!board) return;
  let cell = clampCell(newCell);
  // Zaokrąglanie mogłoby "zjeść" mały krok - wtedy zmieniamy o 1 piksel
  if (cell === board.cell && newCell !== board.cell) cell = clampCell(board.cell + (newCell > board.cell ? 1 : -1));
  const col = (anchorX - board.offsetX) / board.cell;   // która kratka jest pod punktem
  const row = (anchorY - board.offsetY) / board.cell;
  board.cell = cell;
  board.offsetX = anchorX - col * cell;
  board.offsetY = anchorY - row * cell;
  view.mode = cell === view.fitCell ? "fit" : "manual";
  clampView();
  if (isZoomed()) showArrowHint();
}

// Przycisk / klawisz: przybliż (step > 1) albo oddal (step < 1) względem środka planszy
function zoomStep(step) {
  if (!board) return;
  zoomTo(board.cell * step, boardSize.width / 2, boardSize.height / 2);
}

// Przycisk "cała plansza"
function showWholeBoard() {
  if (!board) return;
  view.mode = "fit";
  board.cell = view.fitCell;
  clampView();
}

// Przesuwa planszę o (dx, dy) pikseli
function panBy(dx, dy) {
  if (!board) return;
  board.offsetX += dx;
  board.offsetY += dy;
  clampView();
}

// Telefon: "większa plansza" chowa listy w panelu (zostaje karta tego, co wybrane)
function toggleBigBoard() {
  const on = gameScreen.classList.toggle("board-max");
  const button = document.getElementById("tool-big");
  if (button) button.setAttribute("aria-pressed", String(on));
  resizeBoardCanvas();   // układ się zmienił - od razu mierzymy planszę od nowa (game.js)
}

// Przycisk "Ramka" (telefon) - włącza / wyłącza rysowanie ramki palcem
function setFrameTool(on) {
  frameTool = on;
  const button = document.getElementById("tool-frame");
  if (button) button.setAttribute("aria-pressed", String(on));
}

// Gracz używa palca (pierwsze dotknięcie albo ekran dotykowy od początku)
function setTouchMode(on) {
  usingTouch = on;
  gameScreen.classList.toggle("is-touch", on);
}

// Podpowiedź "Strzałki przesuwają planszę" - tylko raz (zapamiętujemy w przeglądarce)
function showArrowHint() {
  if (usingTouch || !boardHint.hidden) return;
  try {
    if (localStorage.getItem(ARROW_HINT_KEY)) return;
    localStorage.setItem(ARROW_HINT_KEY, "1");
  } catch (error) {
    // Przeglądarka nie pozwala zapisywać (np. tryb prywatny) - trudno, pokażemy podpowiedź i tak
  }
  boardHint.hidden = false;
  setTimeout(() => { boardHint.hidden = true; }, ARROW_HINT_MS);
}

// Woła ją pętla gry co klatkę: kamera "pilnuje" zmian w grze
function updateView() {
  if (!board || !game) return;
  // EDYTOR (kilku graczy przy jednym komputerze): nowa tura = kamera na bazę nowego gracza
  const turnKey = game.turn + ":" + game.current;
  if (turnKey !== view.turnKey) {
    const firstLook = view.turnKey === "";
    view.turnKey = turnKey;
    if (!firstLook && !online && !isBotGame()) focusOnPlayer(game.current);
  }
  // Z botem: gdy bot coś zrobił poza ekranem - kamera jedzie tam, żebyś to zobaczył
  if (isBotGame() && botLastObjectId !== view.botObjectId) {
    view.botObjectId = botLastObjectId;
    const obj = botLastObjectId === null ? null : findObjectById(game, botLastObjectId);
    if (obj) keepInView(obj);
  }
}

// =====================================================
//  MINIMAPA - cała plansza w małym, niebieska ramka = to, co teraz widać
// =====================================================

function drawMinimap() {
  const show = currentScreen === "game" && isZoomed();
  minimap.hidden = !show;
  if (!show) return;

  const width = minimapWidth();
  const scale = width / game.cols;   // ile pikseli minimapy na jedną kratkę
  const height = Math.round(scale * game.rows);
  const ratio = window.devicePixelRatio || 1;
  // Rozmiar ustawiamy tylko, gdy się zmienił (zmiana rozmiaru czyści canvas i trochę trwa)
  if (minimap.width !== Math.round(width * ratio) || minimap.height !== Math.round(height * ratio)) {
    minimap.width = Math.round(width * ratio);
    minimap.height = Math.round(height * ratio);
    minimap.style.width = width + "px";
    minimap.style.height = height + "px";
  }

  const pen = minimap.getContext("2d");
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  pen.fillStyle = "#fffef8";
  pen.fillRect(0, 0, width, height);
  // Każdy obiekt = kolorowe kwadraciki w kolorze właściciela
  game.objects.forEach(obj => {
    const owner = game.players[obj.owner];
    pen.fillStyle = owner ? owner.color : "#888888";
    obj.cells.forEach(c => pen.fillRect(c.x * scale, c.y * scale, Math.ceil(scale), Math.ceil(scale)));
  });
  // Ramka: to, co teraz widać na dużej planszy
  const k = scale / board.cell;
  pen.strokeStyle = "#3d7bfd";
  pen.lineWidth = 2;
  pen.strokeRect(-board.offsetX * k + 1, -board.offsetY * k + 1, boardSize.width * k - 2, boardSize.height * k - 2);
}

// Dotknięcie / kliknięcie minimapy = kamera skacze w to miejsce (można też przeciągać)
function jumpFromMinimap(event) {
  const rect = minimap.getBoundingClientRect();
  const scale = minimapWidth() / game.cols;
  const col = (event.clientX - rect.left - minimap.clientLeft) / scale;
  const row = (event.clientY - rect.top - minimap.clientTop) / scale;
  centerOn(col, row);
  clampView();
}

minimap.addEventListener("pointerdown", function (event) {
  capturePointer(minimap, event);
  jumpFromMinimap(event);
});
minimap.addEventListener("pointermove", function (event) {
  if (minimap.hasPointerCapture(event.pointerId)) jumpFromMinimap(event);
});

// =====================================================
//  MYSZKA, PALEC, RYSIK NA PLANSZY (Pointer Events = jedno zdarzenie dla wszystkich)
// =====================================================

const touches = new Map();   // palce, które teraz dotykają planszy: numer palca -> {x, y}
let touchDrag = null;        // jeden palec: { start, offsetX, offsetY, moved }
let pinch = null;            // dwa palce: { dist, cell, col, row } - jak daleko były i co było między nimi
let mouseDownAt = null;      // gdzie wciśnięto lewy przycisk myszy (do kliknięcia)

// "Złap" palec/myszkę: dalsze ruchy przychodzą do elementu, nawet gdy wyjadą poza niego.
// try/catch - gdyby przeglądarka nie znała tego palca (np. sztuczne zdarzenie w teście), po prostu nie łapiemy.
function capturePointer(element, event) {
  try {
    element.setPointerCapture(event.pointerId);
  } catch (error) {
    // nic - zadziała i bez łapania
  }
}

// Czy można teraz zacząć ramkę oddziału?
function canStartFrame() {
  return currentScreen === "game" && !showTurnBanner && !action && isMyTurn();
}

// Odległość i środek między dwoma palcami
function pinchInfo() {
  const [a, b] = [...touches.values()];
  return { dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

// Kliknięcie / stuknięcie w punkt planszy (pos = piksele canvasu)
function tapBoard(pos) {
  if (currentScreen !== "game" || showTurnBanner) return;
  clickBoard(pos);   // game.js
}

// Stuknięcie palcem. Przy stawianiu: pierwsze stuknięcie pokazuje "ducha" (bo palcem nie da się
// najechać jak myszką), drugie w tę samą kratkę stawia. Inaczej - zwykłe kliknięcie.
function touchTap(pos) {
  const before = mouseToCell(mouse);
  const now = mouseToCell(pos);
  mouse.x = pos.x;
  mouse.y = pos.y;
  const sameCell = before && now && before.x === now.x && before.y === now.y;
  if (action && !sameCell) return;   // tylko przestawiliśmy ducha
  tapBoard(pos);
}

boardCanvas.addEventListener("pointerdown", function (event) {
  if (!board) return;   // gra jeszcze się nie zaczęła
  const pos = getMousePos(event, boardCanvas);

  // --- Myszka: lewy przycisk = kliknięcie albo początek ramki ---
  if (event.pointerType === "mouse") {
    if (event.button !== 0) return;
    capturePointer(boardCanvas, event);   // ruchy dochodzą do nas, nawet poza planszą
    mouseDownAt = pos;
    if (canStartFrame()) {
      dragStart = pos;
      isDragging = false;
    }
    return;
  }

  // --- Palec albo rysik ---
  if (!usingTouch) setTouchMode(true);
  capturePointer(boardCanvas, event);
  touches.set(event.pointerId, pos);
  if (touches.size === 1) {
    touchDrag = { start: pos, offsetX: board.offsetX, offsetY: board.offsetY, moved: false };
    if (frameTool && canStartFrame()) {
      dragStart = pos;
      isDragging = false;
    }
  } else if (touches.size === 2) {
    // Drugi palec = szczypanie. Zapamiętujemy, która kratka jest między palcami.
    const info = pinchInfo();
    pinch = {
      dist: info.dist,
      cell: board.cell,
      col: (info.x - board.offsetX) / board.cell,
      row: (info.y - board.offsetY) / board.cell,
    };
    touchDrag = null;
    dragStart = null;
    isDragging = false;
  }
});

boardCanvas.addEventListener("pointermove", function (event) {
  const pos = getMousePos(event, boardCanvas);

  // --- Myszka: zapamiętujemy, gdzie jest (duch, podpowiedzi), i sprawdzamy, czy to już ramka ---
  if (event.pointerType === "mouse") {
    mouse.x = pos.x;
    mouse.y = pos.y;
    if (dragStart && Math.hypot(pos.x - dragStart.x, pos.y - dragStart.y) >= DRAG_MIN_PIXELS) isDragging = true;
    return;
  }

  // --- Palec ---
  if (!touches.has(event.pointerId)) return;
  touches.set(event.pointerId, pos);

  // Dwa palce: przybliżanie i przesuwanie naraz - kratka spod palców zostaje pod palcami
  if (pinch && touches.size >= 2) {
    const now = pinchInfo();
    board.cell = clampCell(pinch.cell * now.dist / pinch.dist);
    board.offsetX = now.x - pinch.col * board.cell;
    board.offsetY = now.y - pinch.row * board.cell;
    view.mode = board.cell === view.fitCell ? "fit" : "manual";
    clampView();
    return;
  }

  if (!touchDrag) return;
  const dx = pos.x - touchDrag.start.x;
  const dy = pos.y - touchDrag.start.y;
  if (Math.hypot(dx, dy) > TAP_MOVE_PIXELS) touchDrag.moved = true;
  if (!touchDrag.moved) return;

  if (dragStart) {
    // Przycisk "Ramka" włączony: palec rysuje ramkę (jak myszka na komputerze)
    mouse.x = pos.x;
    mouse.y = pos.y;
    isDragging = true;
  } else {
    // Zwykłe przeciąganie palcem = przesuwanie planszy
    board.offsetX = touchDrag.offsetX + dx;
    board.offsetY = touchDrag.offsetY + dy;
    clampView();
  }
});

// Puszczenie (myszki albo palca). cancelled = przeglądarka przerwała (np. przyszło połączenie)
function endPointer(event, cancelled) {
  const pos = getMousePos(event, boardCanvas);

  if (event.pointerType === "mouse") {
    if (event.button !== 0 || !mouseDownAt) return;
    const inside = pos.x >= 0 && pos.y >= 0 && pos.x <= boardSize.width && pos.y <= boardSize.height;
    if (isDragging) finishFrame(dragStart, mouse);         // game.js: z ramki robimy oddziały
    else if (!cancelled && inside) tapBoard(pos);          // zwykłe kliknięcie
    mouseDownAt = null;
    dragStart = null;
    isDragging = false;
    return;
  }

  if (!touches.has(event.pointerId)) return;
  touches.delete(event.pointerId);
  if (pinch) {
    // Koniec szczypania: czekamy, aż oba palce się podniosą (żeby plansza nie "skoczyła")
    if (touches.size === 0) pinch = null;
    touchDrag = null;
    return;
  }
  if (isDragging) {
    finishFrame(dragStart, mouse);
    setFrameTool(false);   // jedna ramka i przycisk sam się wyłącza (palec znowu przesuwa planszę)
  } else if (touchDrag && !touchDrag.moved && !cancelled) {
    touchTap(pos);
  }
  touchDrag = null;
  dragStart = null;
  isDragging = false;
}

boardCanvas.addEventListener("pointerup", event => endPointer(event, false));
boardCanvas.addEventListener("pointercancel", event => endPointer(event, true));

// Myszka wyjechała z planszy (np. do panelu) - nie ma już kratki "pod myszką",
// więc duch i podpowiedzi o polu znikają. (Gdy ciągniemy ramkę, pozycję zostawiamy.)
boardCanvas.addEventListener("pointerleave", function (event) {
  if (event.pointerType !== "mouse" || isDragging) return;
  mouse.x = -1;
  mouse.y = -1;
});

// Prawy przycisk myszy na planszy anuluje stawianie (zamiast pokazywać menu przeglądarki)
boardCanvas.addEventListener("contextmenu", function (event) {
  event.preventDefault();
  action = null;
});

// Kółko myszy = przybliżanie w miejscu kursora (strona się wtedy nie przewija)
boardCanvas.addEventListener("wheel", function (event) {
  if (currentScreen !== "game" || !board) return;
  event.preventDefault();
  const pos = getMousePos(event, boardCanvas);
  zoomTo(board.cell * (event.deltaY < 0 ? ZOOM_WHEEL_STEP : 1 / ZOOM_WHEEL_STEP), pos.x, pos.y);
}, { passive: false });

// =====================================================
//  KLAWIATURA: strzałki = przesuwanie, + / - = przybliż / oddal, 0 = cała plansza
// =====================================================

const ARROW_STEPS = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

document.addEventListener("keydown", function (event) {
  if (currentScreen !== "game" || !board || isTypingInChat()) return;   // piszę na czacie - strzałki są dla tekstu
  if (!artView.hidden) return;   // otwarty duży obrazek

  const step = ARROW_STEPS[event.key];
  if (step) {
    event.preventDefault();   // żeby strona się nie przewijała
    panBy(step[0] * ARROW_CELLS * board.cell, step[1] * ARROW_CELLS * board.cell);
    return;
  }
  if (event.key === "+" || event.key === "=") zoomStep(ZOOM_BUTTON_STEP);
  if (event.key === "-") zoomStep(1 / ZOOM_BUTTON_STEP);
  if (event.key === "0") showWholeBoard();
});

// =====================================================
//  START
// =====================================================

fillIcons(boardTools);   // ui-menu.js: rysuje ikonki w przyciskach + − ⛶
fillIcons(document.querySelector(".hud"));
// Ekran dotykowy od początku (telefon, tablet) - od razu pokazujemy przycisk Ramka
if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) setTouchMode(true);
