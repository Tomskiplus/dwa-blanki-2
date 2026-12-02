// =====================================================
//  DWA BLANKI II - ekran gry w HTML: pasek u góry, panel, przyciski tury, baner
//  Canvas rysuje tylko planszę (game.js). Tutaj budujemy resztę ekranu ze stanu gry.
//  HTML jest w index.html (#game-screen), wygląd w style.css (część "EKRAN GRY").
//
//  renderGameUi() woła pętla gry co klatkę, ale stronę zmieniamy TYLKO, gdy coś się zmieniło:
//  porównujemy nowy kod HTML ze starym (setHtml / setText). Jak w Minecrafcie - chunk
//  przebudowujemy dopiero wtedy, gdy ktoś postawi albo zniszczy blok.
// =====================================================

const PORTRAIT_SIZE = 112;   // ramka z obrazkiem w karcie (px) - tyle samo co .portrait w CSS
const THUMB_SIZE = 38;       // miniaturka w liście (px) - tyle samo co .li .thumb w CSS
const ART_SIZE = 320;        // powiększony obrazek (px)

// Elementy strony (z index.html), żeby nie szukać ich co klatkę
const hud = {
  menu: document.getElementById("hud-menu"),
  turn: document.getElementById("hud-turn"),
  turnBadge: document.getElementById("hud-turn-badge"),
  pointsChip: document.getElementById("hud-points-chip"),
  tip: document.getElementById("hud-tip"),
  clock: document.getElementById("hud-clock"),
  player: document.getElementById("hud-player"),
  number: document.getElementById("hud-number"),
  name: document.getElementById("hud-name"),
  who: document.getElementById("hud-who"),
  players: document.getElementById("hud-players"),
  chat: document.getElementById("hud-chat"),
  mute: document.getElementById("hud-mute"),
  points: document.getElementById("hud-points"),
  bonus: document.getElementById("hud-bonus"),
  era: document.getElementById("hud-era"),
  eraName: document.getElementById("hud-era-name"),
  pips: document.getElementById("hud-pips"),
};
const panelMain = document.getElementById("panel-main");
const panelHint = document.getElementById("panel-hint");
const boardToast = document.getElementById("board-toast");
const eraButton = document.getElementById("btn-era");
const endTurnButton = document.getElementById("btn-end");
const banner = document.getElementById("banner");
const artView = document.getElementById("artview");
const pauseView = document.getElementById("pause");
const boardAlert = document.getElementById("board-alert");

// =====================================================
//  POMOCNICY
// =====================================================

// Zmienia zawartość elementu tylko wtedy, gdy jest inna niż ostatnio (oszczędzamy przeglądarce pracy)
const lastHtml = new Map();
function setHtml(element, html) {
  if (lastHtml.get(element) === html) return false;
  lastHtml.set(element, html);
  element.innerHTML = html;
  return true;
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

// Zmniejsza czcionkę napisu, aż zmieści się w swoim pudełku - jak klocek, który musi wejść w ramkę.
// Po co? Długie nazwy (np. "Ciemnopomarańczowy 1") to jedno długie słowo, którego nie da się
// przenieść do nowej linii, więc wystawało za ramkę banera i pigułki u góry.
// Zawsze pilnuje szerokości. checkHeight = true: pilnuje też wysokości - tylko dla pudełek
// o stałej wysokości (podpowiedź w panelu, patrz style.css). Zwykłym napisom nie sprawdzamy
// wysokości, bo duże litery z ogonkami (Ń) potrafią lekko wystawać ponad linijkę i napis
// zmniejszałby się bez potrzeby.
// Zaczyna od rozmiaru z CSS i schodzi po 1 piksel, ale nie niżej niż minPx.
function fitText(element, minPx, checkHeight) {
  // Mierzymy tylko, gdy zmienił się tekst, okno albo wczytały się czcionki.
  // (Mierzenie w każdej klatce spowalniałoby grę - przeglądarka musiałaby co chwilę układać stronę.)
  const fonts = document.fonts ? document.fonts.status : "";
  const key = element.textContent + "|" + window.innerWidth + "x" + window.innerHeight + "|" + fonts;
  if (element.dataset.fitKey === key) return;
  if (element.clientWidth === 0) return;   // napis schowany - zmierzymy, gdy się pokaże
  element.dataset.fitKey = key;

  element.style.fontSize = "";       // wracamy do rozmiaru z CSS
  element.style.overflowWrap = "";
  let size = parseFloat(getComputedStyle(element).fontSize);
  while (textOverflows(element, checkHeight) && size > minPx) {
    size -= 1;
    element.style.fontSize = size + "px";
  }
  // Nawet najmniejszy się nie mieści? Lepiej złamać słowo niż wyjść za ramkę.
  if (textOverflows(element, checkHeight)) element.style.overflowWrap = "anywhere";
}

// Czy napis wystaje z pudełka? scroll... = rozmiar napisu, client... = rozmiar pudełka.
function textOverflows(element, checkHeight) {
  const tooWide = element.scrollWidth > element.clientWidth;
  const tooTall = checkHeight === true && element.scrollHeight > element.clientHeight;
  return tooWide || tooTall;
}

// To samo dla podpowiedzi (atrybut "title" = dymek po najechaniu myszką albo po stuknięciu)
function setTitle(element, text) {
  if (element.title !== text) element.title = text;
}

// Zamienia znaki specjalne HTML (<, >, &, ") na bezpieczne - tekst zawsze pokaże się jako tekst
function escapeHtml(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Biały czy czarny napis na kolorze gracza? (na żółtym biały byłby nieczytelny)
function textOn(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? "#17171c" : "#ffffff";
}

// Typ obiektu z data.js: jednostka albo budynek
function typeByKind(kind, key) {
  return kind === "unit" ? UNIT_TYPES[key] : BUILDING_TYPES[key];
}

// =====================================================
//  OBRAZKI - na razie rysunki z planszy (drawings.js), w fazie 5 dojdą namalowane obrazy.
//  Każdy obrazek rysujemy RAZ na ukrytym canvasie i zapamiętujemy jako "zdjęcie" (data URL).
// =====================================================

const pictureCache = new Map();

// Zwraca adres obrazka jednostki/budynku w kolorze "color", w kwadracie "size" pikseli
function pictureUrl(kind, key, color, size) {
  const id = kind + "|" + key + "|" + color + "|" + size;
  if (pictureCache.has(id)) return pictureCache.get(id);

  const type = typeByKind(kind, key);
  const ratio = window.devicePixelRatio || 1;
  const picture = document.createElement("canvas");
  picture.width = Math.round(size * ratio);
  picture.height = Math.round(size * ratio);
  const pen = picture.getContext("2d");
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);

  // Kratka tak duża, żeby cały kształt się zmieścił (ale pojedyncza kratka nie jest olbrzymia)
  const box = shapeBox(type.shape);   // ui-menu.js
  const padding = size * 0.12;
  const cell = Math.min((size - padding * 2) / box.cols, (size - padding * 2) / box.rows, size * 0.42);
  const x = (size - box.cols * cell) / 2;
  const y = (size - box.rows * cell) / 2;

  const drawing = kind === "unit" ? UNIT_DRAWINGS[key] : BUILDING_DRAWINGS[key];
  if (drawing) {
    // Jednostki mają jasny kolor gracza (jak na planszy), budynki - pełny
    const fill = kind === "unit" ? lightColor(color) : color;
    drawPictureAt(pen, type.shape, drawing, x, y, cell, 0, fill);
  } else {
    paintCells(pen, type, x, y, cell, color);
  }

  const url = picture.toDataURL();
  pictureCache.set(id, url);
  return url;
}

// Obiekt bez rysunku w drawings.js (ratusz, koszary, strzelnica...): kolorowe kratki,
// gruby obrys, dach (ratusz) i litera na środku - tak jak drawBuilding na planszy
function paintCells(pen, type, x, y, s, color) {
  pen.save();
  pen.translate(x, y);
  pen.lineJoin = "round";
  let body = type.shape;

  if (type.hasRoof) {
    // Ratusz: górny rząd to trójkątny dach
    const roofY = Math.min(...type.shape.map(([, cy]) => cy));
    const roof = type.shape.filter(([, cy]) => cy === roofY);
    body = type.shape.filter(([, cy]) => cy !== roofY);
    const left = Math.min(...roof.map(([cx]) => cx)) * s;
    const right = (Math.max(...roof.map(([cx]) => cx)) + 1) * s;
    const peak = (left + right) / 2;
    pen.beginPath();
    pen.moveTo(left, (roofY + 1) * s);
    pen.lineTo(peak, roofY * s);
    pen.lineTo(right, (roofY + 1) * s);
    pen.closePath();
    pen.fillStyle = color;
    pen.fill();
    pen.strokeStyle = "#1a1a1a";
    pen.lineWidth = Math.max(2, s * 0.1);
    pen.stroke();
  }

  // Kratki w kolorze gracza
  pen.fillStyle = color;
  body.forEach(([cx, cy]) => pen.fillRect(cx * s, cy * s, s, s));

  // Gruby obrys - tylko krawędzie, które nie stykają się z inną kratką
  const taken = new Set(body.map(([cx, cy]) => cx + "," + cy));
  pen.strokeStyle = "#1a1a1a";
  pen.lineWidth = Math.max(2, s * 0.1);
  pen.beginPath();
  body.forEach(([cx, cy]) => {
    const X = cx * s;
    const Y = cy * s;
    if (!taken.has(cx + "," + (cy - 1))) { pen.moveTo(X, Y); pen.lineTo(X + s, Y); }
    if (!taken.has(cx + "," + (cy + 1))) { pen.moveTo(X, Y + s); pen.lineTo(X + s, Y + s); }
    if (!taken.has((cx - 1) + "," + cy)) { pen.moveTo(X, Y); pen.lineTo(X, Y + s); }
    if (!taken.has((cx + 1) + "," + cy)) { pen.moveTo(X + s, Y); pen.lineTo(X + s, Y + s); }
  });
  pen.stroke();

  // Litera (np. K = koszary) na środku kratek
  if (type.short) {
    const xs = body.map(([cx]) => cx);
    const ys = body.map(([, cy]) => cy);
    const midX = (Math.min(...xs) + Math.max(...xs) + 1) / 2 * s;
    const midY = (Math.min(...ys) + Math.max(...ys) + 1) / 2 * s;
    pen.font = fontFor(Math.floor(s * 0.7), "ui");
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillStyle = "#ffffff";
    pen.fillText(type.short, midX, midY + 1);
  }
  pen.restore();
}

// <img> z obrazkiem. Sam adres wstawia fillPictures - dzięki temu kod HTML panelu jest krótki
// i można go co klatkę porównywać ze starym.
function pictureTag(kind, key, color, size, className) {
  // Duży obrazek (karta, powiększenie) i jest namalowana ilustracja? Pokazujemy ją zamiast rysunku
  if (className === "art" && hasPaintedArt(kind, key)) {
    return '<img class="art art-painted" alt="" src="' + paintedArtUrl(kind, key) + '" decoding="async">';
  }
  return '<img class="' + className + '" alt="" data-kind="' + kind + '" data-key="' + key + '" ' +
    'data-color="' + color + '" data-size="' + size + '">';
}

// Czy jednostka/budynek ma namalowaną ilustrację? (lista ART_FILES w art.js robi tools/convert-art.sh)
function hasPaintedArt(kind, key) {
  const list = kind === "unit" ? ART_FILES.units : ART_FILES.buildings;
  return list.includes(key);
}

// Adres pliku z ilustracją, np. assets/units/piechur.webp
function paintedArtUrl(kind, key) {
  return "assets/" + (kind === "unit" ? "units" : "buildings") + "/" + key + ".webp";
}

// Wstawia adresy obrazków do wszystkich <img data-key> w elemencie "root"
function fillPictures(root) {
  root.querySelectorAll("img[data-key]").forEach(img => {
    img.src = pictureUrl(img.dataset.kind, img.dataset.key, img.dataset.color, Number(img.dataset.size));
  });
}

// =====================================================
//  PASEK U GÓRY (HUD)
// =====================================================

// Mały napis pod nazwą gracza: czyja to tura
function whoseTurnText() {
  if (online || isBotGame()) {
    if (isMyTurn()) return "twoja tura";
    return isBotGame() ? "tura bota" : "tura przeciwnika";
  }
  return "gracz " + (game.current + 1);
}

// Podpowiedź kwadracika gracza, np. "Czerwony – gra teraz" albo "Zielony – odpadł"
function playerTipText(player, index) {
  if (!player.alive) return player.colorName + " – odpadł";
  if (index === game.current) return player.colorName + " – gra teraz";
  return player.colorName;
}

// --- Dymek po stuknięciu w pasek u góry ---
// Na telefonie nie ma myszki, więc "title" (dymek po najechaniu) nigdy się nie pokaże.
// Dlatego stuknięcie (albo kliknięcie) w element paska pokazuje jego tekst w naszym dymku.
const HUD_TIP_MS = 3000;   // po ilu milisekundach dymek sam znika
const HUD_TIP_EDGE = 8;    // odstęp dymku od brzegu ekranu gry (px)
let hudTipTimer = null;

// Pokazuje dymek z tekstem "title" elementu pod tym elementem
function showHudTip(element) {
  const tip = hud.tip;
  tip.textContent = element.title;
  tip.hidden = false;
  // Najpierw pokazujemy, potem mierzymy - schowanego elementu nie da się zmierzyć.
  // Liczymy względem "rodzica" dymku (ekran gry), bo dymek ma position: absolute.
  const box = tip.offsetParent.getBoundingClientRect();
  const target = element.getBoundingClientRect();
  const width = tip.offsetWidth;
  const center = target.left + target.width / 2 - box.left;   // środek elementu w ekranie gry
  // Dymek na środku pod elementem, ale nie dalej niż do brzegu ekranu gry
  const left = Math.max(HUD_TIP_EDGE, Math.min(center - width / 2, box.width - width - HUD_TIP_EDGE));
  tip.style.left = left + "px";
  tip.style.setProperty("--arrow-x", (center - left) + "px");   // strzałka dymku celuje w element
  // Zwykle pod elementem. Gdy pod spodem nie ma miejsca (statystyki na dole ekranu telefonu) - nad nim.
  const below = target.bottom - box.top + 8;
  const fitsBelow = below + tip.offsetHeight <= box.height - HUD_TIP_EDGE;
  tip.style.top = (fitsBelow ? below : target.top - box.top - tip.offsetHeight - 8) + "px";
  tip.classList.toggle("above", !fitsBelow);

  // Stary licznik kasujemy - ponowne stuknięcie liczy 3 sekundy od nowa
  clearTimeout(hudTipTimer);
  hudTipTimer = setTimeout(hideHudTip, HUD_TIP_MS);
}

function hideHudTip() {
  clearTimeout(hudTipTimer);
  hud.tip.hidden = true;
}

function renderHud() {
  const player = game.players[game.current];
  setText(hud.turn, String(game.turn));
  setTitle(hud.turnBadge, "Tura " + game.turn);

  // Zegar tury (tylko przez internet) - czerwony, gdy zostało mniej niż 30 sekund
  hud.clock.hidden = !online;
  if (online) {
    const clock = getOnlineClock();   // online.js
    setText(hud.clock, clock.text);
    hud.clock.classList.toggle("urgent", clock.urgent);
  }

  // Kto teraz gra: kółko z numerem, nazwa koloru i napis pod spodem
  hud.player.style.setProperty("--c", player.color);
  hud.player.style.setProperty("--c-text", textOn(player.color));
  setText(hud.number, String(game.current + 1));
  setText(hud.name, player.colorName);
  fitText(hud.name, 10);   // długa nazwa koloru: mniejsza czcionka, żeby nie wyszła z pigułki
  setText(hud.who, whoseTurnText());
  setTitle(hud.player, "Teraz gra: " + player.colorName + " (" + whoseTurnText() + ")");

  // Kwadraciki wszystkich graczy: obecny ma ramkę, przegrany jest przekreślony
  setHtml(hud.players, game.players.map((p, index) =>
    '<i class="' + (index === game.current ? "current" : "") + (p.alive ? "" : " out") + '" ' +
    'style="--c:' + p.color + '" title="' + escapeHtml(playerTipText(p, index)) + '"></i>').join(""));

  // Punkty budowy (+ bonus, który można wydać tylko na koszary)
  setText(hud.points, String(game.buildPoints));
  setTitle(hud.pointsChip, "Punkty budowy: " + game.buildPoints +
    " – na budynki, jednostki i ruch dalej niż darmowe kroki");
  hud.bonus.hidden = game.barracksBonus <= 0;
  setText(hud.bonus, "+" + game.barracksBonus);
  setTitle(hud.bonus, "+" + game.barracksBonus + " punkt tylko na koszary");

  // Era: nazwa i romby (zapalone = tyle er za tobą)
  setText(hud.eraName, eraTitle(player.era));
  setTitle(hud.era, eraTitle(player.era) + " (" + player.era + " z " + MAX_ERA + ")");
  let pips = "";
  for (let era = 1; era <= MAX_ERA; era++) pips += '<i class="' + (era <= player.era ? "on" : "") + '"></i>';
  setHtml(hud.pips, pips);

  // MENU - a przez internet PODDAJ SIĘ (pierwsze kliknięcie pyta "NA PEWNO?")
  const menuButton = online ? getSurrenderButton() : { label: "Menu", selected: false };   // online.js
  setText(hud.menu, menuButton.label);
  hud.menu.classList.toggle("is-asking", menuButton.selected);

  // Przycisk czatu (dla palca - na telefonie nie ma Entera) - tylko przez internet (chat.js)
  hud.chat.hidden = !(online && chatAvailable());

  // WYCISZ CZAT - tylko przez internet, gdy przeciwnik coś napisał (chat.js)
  const chatButton = getChatButtons()[0];
  hud.mute.hidden = !chatButton;
  if (chatButton) setText(hud.mute, chatButton.label);
}

// =====================================================
//  PANEL
// =====================================================

// Karta "wybrane": ramka z obrazkiem po lewej, po prawej nazwa, życie i dodatki.
// card = { kind, key, color, eyebrow (mały napis nad nazwą), hp, maxHp, pill: {tone, text}, extra }
function selCardHtml(card) {
  const type = typeByKind(card.kind, card.key);
  let hp = "";
  if (card.hp !== undefined) {
    const percent = Math.round(card.hp / card.maxHp * 100);
    hp = '<div class="hp" title="Życie: ' + card.hp + " z " + card.maxHp + '. Gdy spadnie do 0, ' +
      (card.kind === "unit" ? "jednostka znika" : "budynek jest zniszczony") + '.">' + icon("heart", 16) +
      '<span class="hp-bar"><i style="width:' + percent + '%"></i></span>' +
      "<span>" + card.hp + "/" + card.maxHp + "</span></div>";
  }
  const pill = card.pill ? '<span class="pill pill-' + card.pill.tone + '">' + escapeHtml(card.pill.text) + "</span>" : "";
  return '<section class="sel-card" style="--c:' + card.color + '">' +
      '<button class="portrait" data-act="art" data-kind="' + card.kind + '" data-key="' + card.key + '" ' +
        'data-color="' + card.color + '" aria-label="Powiększ obrazek">' +
        pictureTag(card.kind, card.key, card.color, PORTRAIT_SIZE, "art") +
      "</button>" +
      '<div class="sel-info">' +
        '<p class="eyebrow">' + escapeHtml(card.eyebrow) + "</p>" +
        '<h3 class="sel-name">' + escapeHtml(type.name) + "</h3>" +
        hp + pill + (card.extra || "") +
      "</div>" +
    "</section>";
}

// Jedno pole ze statystyką, np. [miecz] 3 ATAK
// tip = podpowiedź: dymek po najechaniu myszką albo po stuknięciu (showHudTip)
function statHtml(iconName, value, label, tip) {
  const title = tip ? ' title="' + escapeHtml(tip) + '"' : "";
  return '<div class="stat"' + title + ">" + icon(iconName, 18) + "<b>" + value + "</b><small>" + label + "</small></div>";
}

// Jeden przycisk na liście: miniaturka, nazwa, koszt.
// item = { kind, key, name, cost, selected, hint }, color = kolor gracza, data = atrybuty data-...
function listItemHtml(item, color, data) {
  const thumb = item.kind === "research"
    ? '<span class="thumb thumb-icon">' + icon("book", 22) + "</span>"   // badanie nie ma rysunku
    : pictureTag(item.kind, item.key, color, THUMB_SIZE, "thumb");
  const hint = item.hint ? ' data-hint="' + escapeHtml(item.hint) + '"' : "";
  return '<button class="li' + (item.selected ? " selected" : "") + '" ' + data + hint + ">" +
      thumb +
      '<span class="li-name">' + escapeHtml(item.name) + "</span>" +
      '<span class="cost" title="koszt w punktach">' + item.cost + "</span>" +
    "</button>";
}

// Nic nie wybrane (albo stawiamy budynek): zakładki BUDYNKI / OBRONA i budowle do postawienia
function buildListHtml(color) {
  let html = '<h4 class="section-title">Budowa</h4>' +
    '<div class="segmented seg-sm">' +
      '<button data-act="tab" data-tab="budynki" aria-pressed="' + (buildTab === "budynki") + '">Budynki</button>' +
      '<button data-act="tab" data-tab="obrona" aria-pressed="' + (buildTab === "obrona") + '">Obrona</button>' +
    "</div>";
  html += '<div class="list">' + getBuildableKeys().map(key => listItemHtml({
    kind: "building", key: key,
    name: BUILDING_TYPES[key].name,
    cost: BUILDING_TYPES[key].shape.length,
    selected: action !== null && action.key === key,
  }, color, 'data-act="build" data-key="' + key + '"')).join("") + "</div>";
  return html;
}

// Wybrany budynek: jednostki do zrobienia, ulepszenia, badania (lista z getBuildingMenu w game.js)
function buildingMenuHtml(building, color) {
  const items = getBuildingMenu(building);
  if (items.length === 0) return "";
  const hasRecruits = items.some(item => item.kind === "unit" && !item.hint);
  return '<h4 class="section-title">' + (hasRecruits ? "Zrób jednostkę" : "Do kupienia") + "</h4>" +
    '<div class="list">' + items.map((item, index) =>
      listItemHtml(item, color, 'data-act="menu-item" data-index="' + index + '"')).join("") + "</div>";
}

// Licznik ruchu, np. "3/5 (+8)": zostały 3 darmowe kroki z 5, a 8 punktów budowy
// można jeszcze dołożyć do ruchu (nawias mniejszym drukiem). Żaba: ∞, nowa jednostka: -
function moveCounterHtml(counter) {
  if (!counter) return "-";
  if (counter.unlimited) return "∞";
  return counter.left + "/" + counter.total + '<span class="stat-extra">(+' + counter.extra + ")</span>";
}

// Podpowiedź do licznika ruchu - wyjaśnia, skąd jest nawias (+8)
function moveTipText(counter) {
  if (!counter) return "Nowa jednostka ruszy się dopiero w następnej turze.";
  if (counter.unlimited) return "Ruch bez końca – może iść, dokąd chce.";
  return "Ruch: zostały " + counter.left + " z " + counter.total + " darmowych kroków w tej turze. " +
    "(+" + counter.extra + ") to twoje punkty budowy – możesz nimi iść dalej, 1 punkt za kratkę " +
    "(wyblakłe kropki na planszy), ale zostanie ci mniej na budowanie.";
}

// Podpowiedź do pola "Sam" / "Oddział"
function squadTipText(squadSize) {
  if (squadSize > 1) return "Oddział: " + squadSize + " jednostki ruszają się razem (do końca tury).";
  const how = usingTouch ? "włącz przycisk Ramka i przeciągnij palcem" : "przeciągnij ramkę myszką";   // board-view.js
  return "Jednostka chodzi sama. Żeby zrobić oddział, " + how + " wokół stykających się jednostek.";
}

// Karta wybranej jednostki: obrazek, życie, stan ataku i 4 statystyki
function unitCardHtml(unit) {
  const type = UNIT_TYPES[unit.type];
  const color = game.players[unit.owner].color;
  const squad = getSquadOfUnit(game, unit);

  // Czy jednostka może jeszcze zaatakować w tej turze
  let pill = { tone: "ok", text: "atak gotowy" };
  const attacks = maxAttacks(game, unit);   // np. jeż: 15 na turę
  if (type.attack <= 0) pill = { tone: "info", text: "nie walczy" };
  else if (unit.debt) pill = { tone: "bad", text: "dług " + unit.debt + " pkt" };   // jednostka z zamku na dług
  else if (unit.isNew) pill = { tone: "info", text: "nowa - czeka" };
  else if (unit.hasAttacked) pill = { tone: "bad", text: "atak użyty" };
  else if (attacks > 1) pill = { tone: "ok", text: "ataki: " + (attacks - (unit.attacksUsed || 0)) + "/" + attacks };

  const building = BUILDING_TYPES[type.building];
  let html = selCardHtml({
    kind: "unit", key: unit.type, color: color,
    eyebrow: "Twoja jednostka" + (building ? " · " + building.name : ""),
    hp: unit.hp, maxHp: unit.maxHp, pill: pill,
  });

  // Zasięg 999 (kot z AK-47) i ruch 999 (żaba) to "nieskończoność" - pokazujemy ∞
  const range = type.range >= 999 ? "∞" : type.range;
  const counter = getMoveCounter(game, unit);   // rules.js
  const squadSize = squad ? squad.unitIds.length : 1;
  const attackTip = type.attack > 0
    ? "Atak: tyle życia zabiera wrogowi jeden cios."
    : "Ta jednostka nie walczy.";
  let rangeTip = "Zasięg: z ilu kratek może zaatakować wroga (" + type.range + " = " +
    (type.range === 1 ? "tylko stojącego tuż obok" : "do " + type.range + " kratek dalej") + ").";
  if (type.range >= 999) rangeTip = "Zasięg bez końca – trafi wroga w każdym miejscu planszy.";
  if (type.attack <= 0) rangeTip = "Ta jednostka nie walczy, więc nie ma zasięgu.";
  html += '<div class="stats">' +
    statHtml("sword", type.attack, "Atak", attackTip) +
    statHtml("target", range, "Zasięg", rangeTip) +
    statHtml("boot", moveCounterHtml(counter), "Ruch", moveTipText(counter)) +
    statHtml("squad", squadSize, squadSize === 1 ? "Sam" : "Oddział", squadTipText(squadSize)) +
  "</div>";
  html += '<button class="btn btn-sm btn-ghost btn-wide" data-act="close">' + icon("close", 16) + " Zamknij</button>";
  return html;
}

// Karta wybranego budynku: obrazek, życie i krótki opis (budowa, strzelanie, brama, mur)
function buildingCardHtml(building) {
  const type = BUILDING_TYPES[building.type];
  let perk = "";
  if (building.underConstruction) perk = "W budowie! Gotowy w następnej turze (zabierze " + building.debt + " pkt).";
  else if (type.attack) perk = "Atak: " + type.attack + " · Zasięg: " + type.range;
  else if (type.gate) perk = "Twoje jednostki przechodzą, wrogowie nie.";
  else if (type.wall) perk = "Blokuje drogę wszystkim.";

  let pill = null;
  if (type.attack && !building.underConstruction) {
    pill = building.hasAttacked ? { tone: "bad", text: "strzał użyty" } : { tone: "ok", text: "strzał gotowy" };
  }
  return selCardHtml({
    kind: "building", key: building.type, color: game.players[building.owner].color,
    eyebrow: "Twój budynek",
    hp: building.hp, maxHp: building.maxHp, pill: pill,
    extra: perk ? '<p class="perk">' + escapeHtml(perk) + "</p>" : "",
  }) + '<button class="btn btn-sm btn-ghost btn-wide" data-act="close">' + icon("close", 16) + " Zamknij</button>";
}

// Karta "stawiasz teraz..." z przyciskami Obróć / Anuluj (na telefonie nie ma klawiszy R i Esc)
function placingCardHtml() {
  const cost = action.kind === "unit" ? unitCost(action.key) : BUILDING_TYPES[action.key].shape.length;
  return selCardHtml({
    kind: action.kind, key: action.key, color: game.players[game.current].color,
    eyebrow: "Stawiasz · koszt " + cost + " pkt",
    pill: { tone: "info", text: usingTouch ? "stuknij pole na planszy" : "kliknij pole na planszy" },   // board-view.js
    extra: '<div class="place-actions">' +
      '<button class="btn btn-sm" data-act="rotate">' + icon("rotate", 16) + " Obróć<kbd>R</kbd></button>" +
      '<button class="btn btn-sm btn-ghost" data-act="cancel">' + icon("close", 16) + " Anuluj<kbd>Esc</kbd></button>" +
    "</div>",
  });
}

// Karta podglądanego obiektu (wróg w mojej turze albo cokolwiek w turze przeciwnika):
// "Jednostka gracza Niebieski", obrazek, życie, atak i zasięg
function inspectedCardHtml(obj) {
  const type = typeByKind(obj.kind, obj.type);
  const owner = game.players[obj.owner];
  const what = obj.kind === "unit" ? "Jednostka" : "Budynek";
  const range = type.range >= 999 ? "∞" : type.range;
  return selCardHtml({
    kind: obj.kind, key: obj.type, color: owner.color,
    eyebrow: what + " gracza " + owner.colorName,
    hp: obj.hp, maxHp: obj.maxHp,
    extra: type.attack ? '<p class="perk">Atak: ' + type.attack + " · Zasięg: " + range + "</p>" : "",
  });
}

// Tura bota albo przeciwnika (przez internet): patrzymy i możemy klikać, żeby zobaczyć statystyki
function opponentPanelHtml() {
  let html = '<h4 class="section-title">' + (isBotGame() ? "Tura bota" : "Tura przeciwnika") + "</h4>" +
    '<p class="muted">Patrz, co robi. Kliknij budynek albo jednostkę, żeby zobaczyć statystyki.</p>';

  const obj = getInspectedObject();   // online.js
  if (obj) html += inspectedCardHtml(obj);
  // Gra z botem: co bot zrobił przed chwilą, np. "Bot stawia: Koszary"
  if (isBotGame() && botStepInfo !== "") html += '<p class="hint hint-info">' + escapeHtml(botStepInfo) + "</p>";
  return html;
}

// Cały środek panelu - zależy od tego, co jest wybrane
function panelHtml() {
  if (!isMyTurn()) return opponentPanelHtml();

  const color = game.players[game.current].color;
  const unit = getSelectedUnit();
  const building = getSelectedBuilding();

  if (action) {
    // Stawiamy: karta tego, co stawiamy, a pod nią ta sama lista (można zmienić zdanie)
    return placingCardHtml() + (building ? buildingMenuHtml(building, color) : buildListHtml(color));
  }
  if (unit) return unitCardHtml(unit);
  if (building) return buildingCardHtml(building) + buildingMenuHtml(building, color);
  // Kliknięty wróg: jego karta i przycisk Zamknij (wracamy do listy budowy)
  const enemy = getInspectedObject();   // online.js
  if (enemy) {
    return inspectedCardHtml(enemy) +
      '<button class="btn btn-sm btn-ghost btn-wide" data-act="close">' + icon("close", 16) + " Zamknij</button>";
  }
  return buildListHtml(color);
}

function renderPanel() {
  if (setHtml(panelMain, panelHtml())) fillPictures(panelMain);
  // Długie nazwy w przyciskach ("Wojownik orłów"): mniejsza czcionka zamiast łamania słowa w połowie
  panelMain.querySelectorAll(".li-name").forEach(name => fitText(name, 9));

  // Podpowiedź na górze panelu (game.js). W turze przeciwnika jej nie ma
  // (komunikaty, np. "Przeciwnikowi minął czas", pokazuje wtedy dymek nad planszą).
  let hint = { text: "", tone: "plain" };
  if (isMyTurn()) hint = getPanelHint();
  panelHint.hidden = !isMyTurn();
  // Pusta podpowiedź w twojej turze: ramka niewidoczna, ale dalej zajmuje miejsce -
  // dzięki temu przyciski pod nią nigdy nie skaczą
  panelHint.style.visibility = hint.text === "" ? "hidden" : "";
  setText(panelHint, hint.text);
  fitText(panelHint, 11, true);   // za długi tekst = mniejsza czcionka (ramka ma stałą wysokość)
  const hintClass = "hint hint-" + hint.tone;
  if (panelHint.className !== hintClass) panelHint.className = hintClass;
}

// Dymek u góry planszy (getBoardToast w game.js). Pod koniec blednie (klasa "out").
function renderToast() {
  const toast = getBoardToast();
  boardToast.hidden = !toast;
  if (!toast) return;
  setText(boardToast, toast.text);
  const toastClass = "board-toast toast-" + toast.tone + (toast.fading ? " out" : "");
  if (boardToast.className !== toastClass) boardToast.className = toastClass;
}

// =====================================================
//  PRZYCISKI TURY, BANER
// =====================================================

function renderActions() {
  const myTurn = isMyTurn();
  const player = game.players[game.current];
  // NASTĘPNA ERA - tylko gdy nic nie jest wybrane i nie jesteśmy w ostatniej erze
  const nothingSelected = !getSelectedUnit() && !getSelectedBuilding() && !action;
  const gameOver = game.winner !== null;   // ktoś wygrał - czekamy na ekran końca (animations.js)
  eraButton.hidden = !(myTurn && nothingSelected && player.era < MAX_ERA) || gameOver;
  // Masz wszystko do następnej ery? Przycisk robi się zielony
  eraButton.classList.toggle("ready", !eraButton.hidden && canAdvanceEra(game).ok);
  endTurnButton.disabled = !myTurn || gameOver;
}

// Duży baner "Tura gracza X - kliknij, aby zacząć"
function renderBanner() {
  banner.hidden = !showTurnBanner;
  if (!showTurnBanner) return;

  const player = game.players[game.current];
  let title = "Gracz " + player.colorName;
  let hint = "kliknij, aby zacząć";
  // Przez internet i z botem: "TWOJA TURA" (z botem baner widać tylko w twojej turze)
  if ((online || isBotGame()) && isMyTurn()) title = "Twoja tura";
  if (online && !isMyTurn()) {
    title = "Zaczyna: " + player.colorName;
    hint = "kliknij, aby oglądać";
  }
  const card = document.getElementById("banner-card");
  card.style.setProperty("--c", player.color);
  card.style.setProperty("--c-text", textOn(player.color));
  setText(document.getElementById("banner-turn"), "TURA " + game.turn);
  const titleElement = document.getElementById("banner-title");
  setText(titleElement, title);
  fitText(titleElement, 18);   // "Gracz Ciemnopomarańczowy 1" - zmniejszamy, aż zmieści się w banerze
  // Pod spodem era - a gdy w tytule nie ma koloru ("Twoja tura"), to też kolor gracza
  const subtitle = title.includes(player.colorName) ? eraTitle(player.era) : player.colorName + " · " + eraTitle(player.era);
  setText(document.getElementById("banner-era"), subtitle);
  // Informacja o zmianie ery poprzedniego gracza (jeśli była)
  const note = document.getElementById("banner-note");
  note.hidden = turnBannerNote === "";
  setText(note, "⭐ " + turnBannerNote);
  setText(document.getElementById("banner-hint"), hint);
}

// Czerwony pasek nad planszą: "Przeciwnik się rozłączył - czekamy 1:30" (online.js).
// Gdy wisi, dymek z komunikatem zjeżdża niżej (klasa has-alert w style.css), żeby się nie nakładały.
function renderAlert() {
  const text = online ? getDisconnectNotice() : "";
  boardAlert.hidden = text === "";
  setText(boardAlert, text);
  boardAlert.parentElement.classList.toggle("has-alert", text !== "");
}

// Woła ją pętla gry (game.js) co klatkę na ekranie gry
function renderGameUi() {
  if (!game) return;
  renderHud();
  renderPanel();
  renderToast();
  renderAlert();
  renderActions();
  renderBanner();
}

// =====================================================
//  PAUZA (przycisk MENU w EDYTORZE i z botem)
//  Wróć do gry / Jak grać? / Wyjdź do menu. W pauzie bot czeka (isBotTurnNow w game.js).
// =====================================================

function isPauseOpen() {
  return !pauseView.hidden;
}

function openPause() {
  pauseView.hidden = false;
  setPauseHelp(false);   // ściąga zwinięta - okienko jest małe i od razu widać "Wróć do gry"
}

function closePause() {
  pauseView.hidden = true;
}

// Rozwija (open = true) albo zwija ściągę ze sterowania
function setPauseHelp(open) {
  document.getElementById("pause-help").hidden = !open;
  document.getElementById("pause-help-btn").setAttribute("aria-expanded", String(open));
}

// =====================================================
//  POWIĘKSZONY OBRAZEK
// =====================================================

function openArt(kind, key, color) {
  const box = document.getElementById("artview-art");
  box.style.setProperty("--c", color);
  box.innerHTML = pictureTag(kind, key, color, ART_SIZE, "art");
  fillPictures(box);
  setText(document.getElementById("artview-name"), typeByKind(kind, key).name);
  // Opis pod nazwą: trochę historii + rola w grze (descriptions.js); brak opisu = pusty akapit znika
  const descriptions = kind === "unit" ? UNIT_DESCRIPTIONS : BUILDING_DESCRIPTIONS;
  const desc = document.getElementById("artview-desc");
  setText(desc, descriptions[key] || "");
  desc.hidden = !descriptions[key];
  desc.scrollTop = 0;   // każdy opis czytamy od początku
  playSelectSound(kind, key);   // ten sam okrzyk co przy zaznaczeniu (sound.js)
  // Podpis tylko pod rysunkiem z planszy. (Że ilustracje zrobiło AI, mówi ekran O autorach - regulamin OpenAI.)
  const spec = document.getElementById("artview-spec");
  spec.hidden = hasPaintedArt(kind, key);
  setText(spec, "Na razie rysunek z planszy. Namalowany obraz dojdzie później.");
  artView.hidden = false;
  updateDescFade();   // dopiero teraz okienko jest widoczne i da się zmierzyć opis
  // Namalowana ilustracja "ożywa": flagi i chorągwie na wietrze, gotowe animacje (art-motion.js).
  // Dopiero PO pokazaniu okienka! Ruch kończy się sam, gdy okienko jest schowane - a gdy obrazek
  // był już wczytany (np. ratusz widać wcześniej w panelu), ruch startował od razu i widział
  // jeszcze schowane okienko, więc od razu się kończył.
  if (hasPaintedArt(kind, key)) startArtMotion(box.querySelector("img.art-painted"), key);
}

// Czy pod opisem jest jeszcze tekst do przewinięcia? Wtedy dół opisu blednie (klasa "more" w style.css).
// Na telefonie pasek przewijania jest niewidoczny, więc bez tego łatwo nie zauważyć dalszego ciągu.
function updateDescFade() {
  const desc = document.getElementById("artview-desc");
  const hiddenBelow = desc.scrollHeight - desc.clientHeight - desc.scrollTop;
  desc.classList.toggle("more", hiddenBelow > 2);
}
document.getElementById("artview-desc").addEventListener("scroll", updateDescFade);
window.addEventListener("resize", updateDescFade);

// =====================================================
//  KLIKNIĘCIA - jeden "słuchacz" na cały ekran gry (jak w ui-menu.js).
//  Każdy przycisk ma data-act = co zrobić.
// =====================================================

gameScreen.addEventListener("click", function (event) {
  // Baner zmiany tury znika po kliknięciu w dowolnym miejscu
  if (showTurnBanner && event.target.closest("#banner")) {
    showTurnBanner = false;
    return;
  }
  // Kliknięcie w ciemne tło wokół powiększonego obrazka albo pauzy - zamykamy
  if (event.target === artView) {
    artView.hidden = true;
    return;
  }
  if (event.target === pauseView) {
    closePause();
    return;
  }
  // Stuknięcie w element paska z podpowiedzią (punkty, era, tura...) - dymek z jej tekstem.
  // Przyciski (MENU, czat, dźwięki) nie: stuknięcie w nie robi swoją akcję.
  const tipSource = event.target.closest(".hud [title], .stat[title], .hp[title]");
  if (tipSource && !tipSource.closest("button")) {
    showHudTip(tipSource);
    return;
  }
  hideHudTip();   // stuknięcie gdzie indziej chowa dymek

  const button = event.target.closest("[data-act]");
  if (!button || button.disabled) return;
  const data = button.dataset;
  playSound("click");   // sound.js

  switch (data.act) {
    case "menu":
      if (!online) openPause();
      else if (!online.ended) getSurrenderButton().onClick();   // online.js: "PODDAJ SIĘ" -> "NA PEWNO?"
      // online.ended: gra już skończona, za chwilę ekran końca - poddawać się nie ma czego
      break;
    // Okienko pauzy
    case "resume": closePause(); break;
    case "help": setPauseHelp(document.getElementById("pause-help").hidden); break;
    case "quit": goToScreen("title"); break;   // showHtmlScreen (ui-menu.js) chowa też pauzę
    case "mute": {
      const chatButton = getChatButtons()[0];   // chat.js
      if (chatButton) chatButton.onClick();
      break;
    }
    case "chat": openChat(); break;   // chat.js
    case "era": goToNextEra(); break;
    case "end-turn": finishTurn(); break;
    case "tab":
      buildTab = data.tab;
      action = null;
      break;
    case "build": startPlacing("building", data.key); break;
    case "menu-item": {
      // Rzecz z listy budynku - bierzemy świeżą listę i klikamy jej element
      const building = getSelectedBuilding();
      const item = building ? getBuildingMenu(building)[Number(data.index)] : null;
      if (item) item.onClick();
      break;
    }
    case "close": clearSelection(); break;
    case "rotate": if (action) action.rotation = (action.rotation + 1) % 4; break;
    case "cancel": action = null; break;
    case "art": openArt(data.kind, data.key, data.color); break;
    case "close-art": artView.hidden = true; break;
    // Narzędzia planszy (board-view.js)
    case "zoom-in": zoomStep(ZOOM_BUTTON_STEP); break;
    case "zoom-out": zoomStep(1 / ZOOM_BUTTON_STEP); break;
    case "zoom-fit": showWholeBoard(); break;
    case "frame-tool": setFrameTool(!frameTool); break;
    case "board-max": toggleBigBoard(); break;
  }
  panelHoverHint = "";   // po kliknięciu stara podpowiedź z najechania już nie pasuje
});

// Najechanie myszką na przycisk z podpowiedzią (ulepszenie, badanie) - podpowiedź na dole panelu
panelMain.addEventListener("mouseover", function (event) {
  const item = event.target.closest("[data-hint]");
  panelHoverHint = item ? item.dataset.hint : "";
});
panelMain.addEventListener("mouseleave", function () {
  panelHoverHint = "";
});
