// =====================================================
//  DWA BLANKI II - GRA PRZEZ INTERNET (ekrany i zegary)
//  Ekrany: "multiMenu" (ranking + wybór kraju), "searching" (szukanie gry) i "onlineEnd" (wynik).
//  Z bazą rozmawiamy tylko przez funkcje z network.js.
//  Ekrany to strona HTML (index.html, sekcje w #menu) - tu tylko wpisujemy do nich napisy
//  (renderOnlineScreen), a kliknięcia obsługuje ui-menu.js.
// =====================================================

// --- Ustawienia (zmieniaj śmiało!) ---
const SEARCH_POLL_MS = 2000;       // co ile milisekund pytamy bazę "jest przeciwnik?"
const ANYONE_AFTER_SECONDS = 30;   // po tylu sekundach baza dobiera każdego (zasada autora gry)
const RATING_RANGE = 5;            // na początku: przeciwnik z rankingiem ± tyle
const COUNTRY_STORAGE_KEY = "dwaBlanki.onlineCountry";  // gdzie przeglądarka pamięta mój kraj
const TURN_SECONDS = 5 * 60;       // czas na turę (zasada autora gry: 5 minut)
const TIMEOUT_GRACE_SECONDS = 15;  // zapas, zanim przeciwnik może zakończyć moją turę (tak samo w bazie)
const SYNC_EVERY_TICKS = 5;        // co ile sekund sprawdzamy bazę "na wszelki wypadek"
const FIRST_STATE_WAIT_MS = 5000;  // gracz z miejsca 1 czeka tyle na planszę od gracza z miejsca 0
const HEARTBEAT_EVERY_TICKS = 10;  // co ile sekund wysyłamy "bicie serca" (jestem w grze)
const DISCONNECT_NOTICE_SECONDS = 30;  // po tylu sekundach ciszy pokazujemy "przeciwnik się rozłączył"
const WALKOVER_SECONDS = 2 * 60;   // po tylu sekundach ciszy przeciwnika - walkower (zasada autora gry: 2 minuty)
const SURRENDER_CONFIRM_MS = 4000; // tyle czasu jest na drugie kliknięcie "NA PEWNO?"

// --- Stan trybu online ---
let onlineStatus = "offline";      // "offline", "connecting", "captcha", "ready" albo "error"
let onlineProfile = null;          // mój ranking: { rating, wins, losses }
let onlineCountry = loadSavedCountry();  // numer mojego kraju w COUNTRIES
let searchStartedAt = 0;           // kiedy kliknąłem WYSZUKAJ GRĘ (Date.now())
let isSearching = false;           // czy teraz szukamy (pętla pytań do bazy)
let foundRoomCode = null;          // kod znalezionej gry

// Trwająca gra przez internet albo null (= gramy w EDYTORZE albo jesteśmy w menu).
// { code, mySlot, version, turnStartedAt, myRatingBefore, settings, ... }
let online = null;
let onlineTimer = null;            // "zegarek", który co sekundę sprawdza czas tury i bazę
let tickCount = 0;                 // ile razy już tyknął
let inspectedId = null;            // obiekt kliknięty w turze przeciwnika (pokazujemy jego statystyki)
let onlineResult = null;           // wynik skończonej gry (do ekranu "onlineEnd")
let resumingGame = false;          // czy wracamy do gry po ponownym otwarciu strony

// =====================================================
//  POMOCNICZE
// =====================================================

// Pamiętany kraj z poprzedniego razu (albo 0). try/catch, bo przeglądarka może blokować pamięć
function loadSavedCountry() {
  try {
    const saved = Number(localStorage.getItem(COUNTRY_STORAGE_KEY));
    if (Number.isInteger(saved) && saved >= 0 && saved < COUNTRIES.length) return saved;
  } catch (problem) {
    // brak pamięci przeglądarki - trudno, zaczynamy od pierwszego kraju
  }
  return 0;
}

function saveCountry() {
  try {
    localStorage.setItem(COUNTRY_STORAGE_KEY, String(onlineCountry));
  } catch (problem) {
    // nie udało się zapamiętać - nic złego się nie dzieje
  }
}

// Ustawia mój kraj (numer w COUNTRIES) i zapamiętuje go na następny raz (woła ui-menu.js)
function setOnlineCountry(countryIndex) {
  onlineCountry = countryIndex;
  saveCountry();
}

// Sekundy -> napis zegara, np. 75 -> "1:15"
function formatClock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return minutes + ":" + (rest < 10 ? "0" : "") + rest;
}

// Pokazuje błąd tylko, gdy gracz dalej jest w multiplayerze
// (mógł w międzyczasie kliknąć WSTECZ - wtedy nie straszymy go napisem na ekranie tytułowym)
function showOnlineError(text) {
  if (currentScreen === "multiMenu" || currentScreen === "searching") setMessage(text);
}

// =====================================================
//  WEJŚCIE DO MULTIPLAYERA
// =====================================================

// Kliknięcie MULTIPLAYER na ekranie tytułowym
async function openMultiplayer() {
  goToScreen("multiMenu");
  foundRoomCode = null;
  onlineStatus = "connecting";

  // Nowy gracz (ta przeglądarka jeszcze nie grała) musi najpierw przejść captchę.
  // Gracz z zapamiętaną przepustką - od razu dalej.
  const saved = await hasSavedSession();
  if (currentScreen !== "multiMenu") return;   // gracz zdążył kliknąć WSTECZ
  if (!saved.ok) {
    onlineStatus = "error";
    showOnlineError(saved.error);
    return;
  }
  if (!saved.data && TURNSTILE_SITE_KEY !== "") {
    onlineStatus = "captcha";
    showCaptcha();
    return;
  }
  finishConnecting(null);
}

// Logowanie i pobranie rankingu (captchaToken = "bilet" z captchy albo null)
async function finishConnecting(captchaToken) {
  if (currentScreen !== "multiMenu") return;   // gracz zdążył kliknąć WSTECZ
  onlineStatus = "connecting";

  const connection = await connect(captchaToken);
  if (!connection.ok) {
    onlineStatus = "error";
    showOnlineError(connection.error);
    return;
  }

  const profile = await getMyProfile();
  if (!profile.ok) {
    onlineStatus = "error";
    showOnlineError(profile.error);
    return;
  }
  onlineProfile = profile.data;
  onlineStatus = "ready";
}

// =====================================================
//  CAPTCHA (Cloudflare Turnstile) - "czy jesteś człowiekiem?"
//  Okienko to element strony z Cloudflare - leży w "pudełku" #captcha-box
//  na ekranie MULTIPLAYER (index.html), pod napisem "Sprawdzam, czy jesteś człowiekiem".
// =====================================================

let captchaWidgetId = null;   // numer okienka captchy (od Cloudflare) albo null

// Pokazuje okienko captchy. Gdy gracz przejdzie - Cloudflare daje "bilet" (token)
function showCaptcha() {
  if (typeof turnstile === "undefined") {
    // Skrypt Cloudflare się nie wczytał (np. brak internetu)
    onlineStatus = "error";
    showOnlineError(NO_CONNECTION);
    return;
  }
  hideCaptcha();   // stare okienko wyrzucamy - każdy bilet działa tylko raz
  const box = document.getElementById("captcha-box");
  box.hidden = false;
  captchaWidgetId = turnstile.render(box, {
    sitekey: TURNSTILE_SITE_KEY,
    language: "pl",
    theme: "light",
    callback: token => {         // przeszedł! logujemy się z biletem
      hideCaptcha();
      finishConnecting(token);
    },
    "error-callback": code => {  // coś nie wyszło (np. gra otwarta jako plik file:///)
      hideCaptcha();
      onlineStatus = "error";
      showOnlineError(captchaErrorText(code));
      return true;               // "obsłużyliśmy błąd" - Cloudflare nie krzyczy w konsoli
    },
  });
}

// Chowa i usuwa okienko captchy (woła je też goToScreen z game.js przy zmianie ekranu)
function hideCaptcha() {
  const box = document.getElementById("captcha-box");
  if (box) box.hidden = true;
  if (captchaWidgetId !== null && typeof turnstile !== "undefined") {
    turnstile.remove(captchaWidgetId);
  }
  captchaWidgetId = null;
}

// Błąd captchy po polsku. Kody 110200... = "ta strona nie jest na liście dozwolonych"
function captchaErrorText(code) {
  if (String(code).startsWith("1102")) {
    return "Sprawdzanie captchy nie działa tutaj. Otwórz grę przez Live Preview albo ze strony gry.";
  }
  return "Nie udało się sprawdzić, czy jesteś człowiekiem. Spróbuj znowu.";
}

// =====================================================
//  SZUKANIE GRY
// =====================================================

// Kliknięcie WYSZUKAJ GRĘ
function startSearch() {
  if (onlineStatus !== "ready") {
    setMessage("Najpierw musimy połączyć się z serwerem gry.");
    return;
  }
  resumingGame = false;
  goToScreen("searching");
  foundRoomCode = null;
  searchStartedAt = Date.now();
  isSearching = true;
  askForMatch();
}

// Jedno pytanie do bazy "jest przeciwnik?". Gdy nie ma - pytamy znowu za chwilę.
// (Kolejne pytanie wysyłamy dopiero po odpowiedzi - nigdy dwa naraz.)
async function askForMatch() {
  if (!isSearching) return;

  const result = await findMatch(onlineCountry);
  if (!isSearching) return;   // w międzyczasie ktoś kliknął ANULUJ

  if (!result.ok) {
    setMessage(result.error);   // np. brak internetu - ale szukamy dalej
  } else if (result.data) {
    matchFound(result.data);
    return;
  } else {
    setMessage("");
  }
  setTimeout(askForMatch, SEARCH_POLL_MS);
}

// Kliknięcie ANULUJ
function stopSearch() {
  isSearching = false;
  cancelSearch();   // nie czekamy na odpowiedź - baza i tak usunie nas po 15 s
  goToScreen("multiMenu");
}

// Baza znalazła przeciwnika!
function matchFound(code) {
  isSearching = false;
  startOnlineGame(code);
}

// =====================================================
//  START GRY PRZEZ INTERNET
// =====================================================

// Wchodzimy do gry o kodzie "code" (nowej albo już trwającej - np. po zamknięciu strony)
async function startOnlineGame(code) {
  if (online) leaveOnlineGame();
  foundRoomCode = code;
  goToScreen("searching");    // pokazuje "MAMY PRZECIWNIKA! Przygotowuję planszę..."
  game = null;                // stara gra z EDYTORA nie może się pomylić z nową

  const loaded = await loadRoom(code);
  if (!loaded.ok || loaded.data.mySlot === null) {
    showOnlineError(loaded.ok ? "Nie grasz w tej grze." : loaded.error);
    return;
  }
  const room = loaded.data.room;
  const me = loaded.data.players.find(player => player.slot === loaded.data.mySlot);
  const rival = loaded.data.players.find(player => player.slot !== loaded.data.mySlot);

  online = {
    code: code,
    mySlot: loaded.data.mySlot,
    version: 0,                    // ostatnia wersja stanu, którą znamy
    turnStartedAt: Date.now(),     // kiedy zaczęła się tura (poprawi to czas z bazy)
    myRatingBefore: me.rating_before,
    settings: room.settings,
    unsent: false,                 // czy mamy ruch, którego nie udało się wysłać (brak internetu)
    syncing: false,                // czy właśnie pobieramy stan z bazy
    autoEndedAt: null,             // tura, którą zegar już sam zakończył
    claiming: false,               // czy właśnie kończymy turę przeciwnika po czasie
    ended: false,                  // czy gra się skończyła
    rivalLastSeen: Date.parse(rival.last_seen),  // kiedy przeciwnik ostatnio dał znak życia
    claimingWalkover: false,       // czy właśnie prosimy bazę o walkower
    surrenderAskedAt: 0,           // kiedy kliknięto PODDAJ SIĘ (czekamy na "NA PEWNO?")
  };

  // Słuchamy zmian na żywo (ruchy, gracze, czat) i włączamy zegarek
  clearChat();
  watchRoom(code, room => receiveRoom(room, false), receivePlayer, receiveChat);
  startOnlineTick();
  heartbeat(code);   // od razu mówimy "jestem" (ważne po powrocie do gry)

  if (room.status === "finished") {
    showOnlineEnd(room);
  } else if (room.version > 0) {
    receiveRoom(room, false);       // gra już trwa - wchodzimy
  } else if (online.mySlot === 0) {
    createFirstState();             // jestem pierwszy - to ja rozstawiam planszę
  } else {
    // Czekam na planszę od przeciwnika; jeśli się nie pojawi - rozstawiam sam
    setTimeout(() => {
      if (online && online.code === code && online.version === 0) createFirstState();
    }, FIRST_STATE_WAIT_MS);
  }
}

// Pierwszy stan gry: plansza MAŁA, kraje z bazy - tymi samymi zasadami co w EDYTORZE
async function createFirstState() {
  const code = online.code;
  const state = createGame(2, online.settings.sizeKey, online.settings.countries);
  const result = await submitState(code, state, () => 0);
  if (!online || online.code !== code) return;

  if (result.ok) {
    online.version = result.data;
    online.turnStartedAt = Date.now();
    applyRemoteState(state);
  } else {
    syncFromServer(true);   // przeciwnik był szybszy - bierzemy jego planszę
  }
}

// Wychodzimy z gry przez internet (MENU, koniec gry, nowa gra w EDYTORZE)
function leaveOnlineGame() {
  stopOnlineTick();
  unwatchRoom();
  clearChat();
  online = null;
  inspectedId = null;
}

// =====================================================
//  WYSYŁANIE I ODBIERANIE RUCHÓW
// =====================================================

// Wysyła mój "zapis świata" do bazy (woła to afterAction z game.js)
async function sendMyState() {
  if (!online) return;
  const code = online.code;
  const result = await submitState(code, game, () => (online ? online.version : 0));
  if (!online || online.code !== code) return;

  if (result.ok) {
    online.version = Math.max(online.version, result.data);
    online.unsent = false;
    if (game.winner !== null) syncFromServer(true);   // wygrana! baza już skończyła grę
    return;
  }
  if (result.code === "network") {
    // Brak internetu: spróbujemy wysłać jeszcze raz (cały stan, więc nic nie zginie)
    online.unsent = true;
    setMessage(result.error);
    return;
  }
  // Inny błąd (np. ktoś zapisał coś w międzyczasie) - bierzemy stan z bazy
  setMessage(result.error);
  syncFromServer(true);
}

// Pobiera pokój z bazy i porównuje z naszym stanem.
// force = true: weź stan z bazy, nawet jeśli wydaje się, że mamy już ten sam
async function syncFromServer(force) {
  if (!online || online.syncing) return;
  online.syncing = true;
  const code = online.code;
  const loaded = await loadRoom(code);
  if (!online || online.code !== code) return;
  online.syncing = false;
  if (!loaded.ok) return;
  loaded.data.players.forEach(receivePlayer);
  receiveRoom(loaded.data.room, force);
}

// Przyszła zmiana gracza (na żywo albo z syncFromServer) - pilnujemy "bicia serca" przeciwnika
function receivePlayer(player) {
  if (!online || player.slot === online.mySlot || !player.last_seen) return;
  online.rivalLastSeen = Math.max(online.rivalLastSeen, Date.parse(player.last_seen));
}

// Ile sekund przeciwnik milczy
function rivalSilentSeconds() {
  if (!online) return 0;
  return (Date.now() - online.rivalLastSeen) / 1000;
}

// Przyszedł pokój z bazy (na żywo albo z syncFromServer)
function receiveRoom(room, force) {
  if (!online || online.ended) return;
  if (room.turn_started_at) online.turnStartedAt = Date.parse(room.turn_started_at);

  if (room.status === "finished") {
    // Przeciwnik wygrał ciosem? Baza ma już planszę po tym ciosie - najpierw ją pokazujemy
    // (applyRemoteState zrobi animację ciosu), a ekran końca dopiero po animacji (showOnlineEnd)
    const rivalWonByHit = room.end_reason === "win" && room.winner_slot !== online.mySlot;
    if (rivalWonByHit && room.state && room.version > online.version) {
      online.version = room.version;
      applyRemoteState(room.state);
    }
    showOnlineEnd(room);
    return;
  }
  if (room.version < online.version) return;                  // stara wiadomość
  if (room.version === online.version && !force) return;      // to już mamy
  if (room.version === 0) return;                              // planszy jeszcze nie ma

  // Realtime nie przysyła bardzo dużych danych - wtedy pobieramy pokój sami
  if (!room.state) {
    syncFromServer(true);
    return;
  }

  // W mojej turze baza odsyła mi moje własne ruchy ("echo") - ignorujemy je,
  // bo mamy już nowszy stan u siebie
  const myTurnHere = game && game.current === online.mySlot;
  if (myTurnHere && room.state.current === online.mySlot && !force) return;

  online.version = room.version;
  applyRemoteState(room.state);
}

// =====================================================
//  ZEGAREK: czas tury, ponowne wysyłanie, sprawdzanie bazy
// =====================================================

function startOnlineTick() {
  stopOnlineTick();
  tickCount = 0;
  onlineTimer = setInterval(onlineTick, 1000);
}

function stopOnlineTick() {
  if (onlineTimer) clearInterval(onlineTimer);
  onlineTimer = null;
}

// Ile sekund zostało w tej turze (może być mniej niż 0, gdy czas minął)
function turnSecondsLeft() {
  if (!online) return TURN_SECONDS;
  return TURN_SECONDS - (Date.now() - online.turnStartedAt) / 1000;
}

// Co sekundę:
function onlineTick() {
  if (!online || online.ended) return;
  tickCount++;

  if (game && currentScreen === "game") {
    // Zmieniła się tura? Zegar startuje od nowa (dokładny czas i tak przyśle za chwilę baza)
    if (online.lastCurrent !== undefined && online.lastCurrent !== game.current) {
      online.turnStartedAt = Date.now();
    }
    online.lastCurrent = game.current;

    const left = turnSecondsLeft();

    // Moja tura i czas minął - tura kończy się sama (to, co zrobione, zostaje)
    if (isMyTurn() && left <= 0 && online.autoEndedAt !== online.turnStartedAt) {
      online.autoEndedAt = online.turnStartedAt;
      action = null;
      finishTurn();
      setMessage("Czas minął - tura skończyła się sama.");
    }

    // Tura przeciwnika i minęło 5:00 (+ zapas) - kończymy ją za niego (co 5 sekund próbujemy)
    if (!isMyTurn() && left <= -TIMEOUT_GRACE_SECONDS && !online.claiming && tickCount % 5 === 0) {
      claimOpponentTimeout();
    }
  }

  if (online.unsent) sendMyState();

  // Bicie serca: "jestem w grze"
  if (tickCount % HEARTBEAT_EVERY_TICKS === 0) heartbeat(online.code);

  // Przeciwnik milczy 2 minuty - prosimy bazę o walkower (co 5 sekund, aż się uda)
  if (rivalSilentSeconds() >= WALKOVER_SECONDS && !online.claimingWalkover && tickCount % 5 === 0) {
    askForWalkover();
  }

  // Na wszelki wypadek co kilka sekund pytamy bazę (gdyby wiadomość na żywo zginęła).
  // Zanim pojawi się plansza - częściej.
  if (tickCount % (game ? SYNC_EVERY_TICKS : 2) === 0) syncFromServer(false);
}

// Przeciwnikowi minął czas: kończymy jego turę (baza sprawdzi, czy naprawdę minął)
async function claimOpponentTimeout() {
  online.claiming = true;
  const code = online.code;
  const copy = JSON.parse(JSON.stringify(game));   // kopia stanu - nie psujemy swojego, jeśli baza odmówi
  endTurn(copy);
  const result = await claimTimeout(code, copy, online.version);
  if (!online || online.code !== code) return;
  online.claiming = false;

  if (result.ok) {
    online.version = result.data;
    online.turnStartedAt = Date.now();
    applyRemoteState(copy);
    setMessage("Przeciwnikowi minął czas - twoja tura!");
  } else if (result.code !== "too_early") {
    syncFromServer(true);   // nasz stan był nieaktualny - bierzemy z bazy
  }
}

// =====================================================
//  W TURZE PRZECIWNIKA: oglądanie statystyk
// =====================================================

// Kliknięcie na planszy w turze przeciwnika (woła je clickBoard z game.js)
function inspectObjectAt(cell) {
  const obj = getObjectAt(game, cell.x, cell.y);
  inspectedId = obj ? obj.id : null;
}

// Obiekt kliknięty w turze przeciwnika (albo null) - jego statystyki pokazuje panel (ui-panel.js)
function getInspectedObject() {
  return inspectedId === null ? null : game.objects.find(o => o.id === inspectedId) || null;
}

// Zegar tury w pasku u góry: { text: "4:59", urgent } - urgent = zostało mniej niż 30 sekund
function getOnlineClock() {
  const left = turnSecondsLeft();
  return { text: formatClock(left), urgent: left <= 30 };
}

// =====================================================
//  ROZŁĄCZENIA, WALKOWER I PODDANIE SIĘ
// =====================================================

// Prosimy bazę o walkower (baza sama sprawdzi, czy przeciwnik naprawdę milczy 2 minuty)
async function askForWalkover() {
  online.claimingWalkover = true;
  const code = online.code;
  const result = await claimWalkover(code);
  if (!online || online.code !== code) return;
  online.claimingWalkover = false;
  if (result.ok && result.data === true) syncFromServer(true);   // wygrana walkowerem - pokaże ekran końca
}

// Przycisk PODDAJ SIĘ (w grze przez internet zastępuje MENU - pokazuje go ui-panel.js).
// Pierwsze kliknięcie pyta "NA PEWNO?", drugie (w ciągu 4 sekund) naprawdę się poddaje.
function getSurrenderButton() {
  const asking = Date.now() - online.surrenderAskedAt < SURRENDER_CONFIRM_MS;
  return {
    label: asking ? "NA PEWNO?" : "PODDAJ SIĘ",
    selected: asking,
    onClick: () => {
      if (!asking) {
        online.surrenderAskedAt = Date.now();
        return;
      }
      giveUp();
    },
  };
}

async function giveUp() {
  const code = online.code;
  const result = await surrender(code);
  if (!online || online.code !== code) return;
  if (result.ok) syncFromServer(true);   // pokaże ekran końca
  else setMessage(result.error);
}

// Napis na czerwony pasek nad planszą, gdy przeciwnik się rozłączył - albo "" (pasek schowany).
// Pokazuje go ui-panel.js (renderAlert).
function getDisconnectNotice() {
  if (!online || online.ended) return "";
  const silent = rivalSilentSeconds();
  if (silent < DISCONNECT_NOTICE_SECONDS) return "";

  const left = WALKOVER_SECONDS - silent;
  return left > 0
    ? "Przeciwnik się rozłączył – czekamy " + formatClock(left)
    : "Przeciwnik nie wrócił – walkower...";
}

// Gdy wracamy do karty z grą (była schowana) - od razu mówimy "jestem"
document.addEventListener("visibilitychange", function () {
  if (!document.hidden && online) heartbeat(online.code);
});

// =====================================================
//  POWRÓT DO GRY po ponownym otwarciu strony
// =====================================================

// Po otwarciu strony: jeśli ta przeglądarka ma trwającą grę - wracamy do niej od razu.
// Gdy nie ma zapamiętanego gracza, nic nie robimy (nie zakładamy nowego).
async function resumeOnlineGameIfAny() {
  const saved = await hasSavedSession();
  if (!saved.ok || !saved.data) return;

  const active = await findMyActiveGame();
  if (!active.ok || !active.data || currentScreen !== "title") return;

  const profile = await getMyProfile();
  if (profile.ok) {
    onlineProfile = profile.data;
    onlineStatus = "ready";
  }
  resumingGame = true;
  startOnlineGame(active.data);
}

window.addEventListener("load", resumeOnlineGameIfAny);

// =====================================================
//  KONIEC GRY
// =====================================================

// Baza mówi: gra skończona. Pokazujemy wynik i nowy ranking.
function showOnlineEnd(room) {
  if (!online || online.ended) return;
  online.ended = true;

  const winner = game ? game.players[room.winner_slot] : null;
  onlineResult = {
    iWon: room.winner_slot === online.mySlot,
    reason: room.end_reason,                 // "win", "walkover" albo "surrender"
    winnerName: winner ? winner.colorName : "",
    winnerColor: winner ? winner.color : "#888888",
    ratingBefore: online.myRatingBefore,
    ratingAfter: null,                       // dopiszemy, gdy baza odpowie
  };
  // Od teraz nic nie wysyłamy i nic nie odbieramy (zegar tury, nasłuch zmian) -
  // ale obiekt "online" zostaje do zmiany ekranu, żeby pasek i panel dalej wyglądały jak w grze online
  stopOnlineTick();
  unwatchRoom();

  // Na ekranie gry czekamy, aż skończy się animacja ostatniego ciosu (animations.js).
  // Gdzie indziej (np. powrót do skończonej gry po odświeżeniu strony) - od razu.
  if (currentScreen === "game") showEndAfterFight(finishOnlineEnd);
  else finishOnlineEnd();
}

// Druga część końca gry: wychodzimy z gry online, pokazujemy wynik i pobieramy nowy ranking
async function finishOnlineEnd() {
  leaveOnlineGame();
  goToScreen("onlineEnd");

  const profile = await getMyProfile();
  if (profile.ok) {
    onlineProfile = profile.data;
    onlineResult.ratingAfter = profile.data.rating;
  }
}

// Opis, dlaczego gra się skończyła
function endReasonText(result) {
  if (result.reason === "walkover") {
    return result.iWon ? "Przeciwnik nie wrócił do gry (walkower)" : "Nie wróciłeś na czas (walkower)";
  }
  if (result.reason === "surrender") {
    return result.iWon ? "Przeciwnik się poddał" : "Poddałeś się";
  }
  return result.iWon ? "Ratusz przeciwnika zniszczony!" : "Twój ratusz został zniszczony";
}


// =====================================================
//  EKRANY W HTML: MULTIPLAYER, szukanie, wynik
//  HTML jest w index.html (sekcje data-screen="multiMenu", "searching", "onlineEnd").
//  Tu tylko wpisujemy napisy i chowamy/pokazujemy kawałki - jak podmiana tabliczek na ścianie.
//  Kliknięcia (WYSZUKAJ GRĘ, ANULUJ, kraj ◀ ▶...) obsługuje ui-menu.js.
// =====================================================

// Ekrany gry przez internet - pętla gry (game.js) odświeża je co klatkę,
// bo ranking, zegar szukania i wynik przychodzą z bazy w trakcie
const ONLINE_SCREENS = ["multiMenu", "searching", "onlineEnd"];
const SEARCH_DOTS_MS = 500;   // co ile milisekund przybywa kropka w "Szukam przeciwnika..."

function onlineElement(id) {
  return document.getElementById(id);
}

// Pokazuje (visible = true) albo chowa element - ale dotyka strony tylko, gdy coś się zmienia
function showElement(element, visible) {
  if (element.hidden === visible) element.hidden = !visible;
}

// Czerwony napis błędu (message z game.js) pod spodem ekranu
function renderOnlineError(id) {
  const box = onlineElement(id);
  showElement(box, message !== "");
  setText(box, message);   // setText jest w ui-panel.js
}

function renderMultiMenu() {
  const ready = onlineStatus === "ready";
  const status = onlineElement("multi-status");
  let statusText = "";
  if (onlineStatus === "connecting") statusText = "Łączę z serwerem gry…";
  if (onlineStatus === "captcha") statusText = "Sprawdzam, czy jesteś człowiekiem (tylko za pierwszym razem)";
  showElement(status, statusText !== "");
  setText(status, statusText);

  showElement(onlineElement("multi-ready"), ready);
  showElement(onlineElement("multi-retry"), onlineStatus === "error");
  if (ready) {
    setText(onlineElement("multi-rating"), String(onlineProfile.rating));
    setText(onlineElement("multi-record"), "Wygrane: " + onlineProfile.wins + " · Przegrane: " + onlineProfile.losses);
  }
  renderOnlineError("multi-error");
}

function renderSearching() {
  const found = foundRoomCode !== null;
  // Kropki po "Szukam przeciwnika" mrugają: . .. ...
  const dots = ".".repeat(1 + Math.floor(Date.now() / SEARCH_DOTS_MS) % 3);
  setText(onlineElement("search-title"), found ? (resumingGame ? "Wracam do gry" : "Mamy przeciwnika!") : "Szukam przeciwnika");
  setText(onlineElement("search-dots"), found ? "" : dots);

  const seconds = (Date.now() - searchStartedAt) / 1000;
  setText(onlineElement("search-clock"), found ? "Kod gry: " + foundRoomCode : formatClock(seconds));

  // Kogo szukamy (zasada: najpierw ± 5, po 30 s każdego)
  let who = "Każdy przeciwnik";
  if (found) who = "Przygotowuję planszę…";
  else if (seconds < ANYONE_AFTER_SECONDS && onlineProfile) {
    const low = Math.max(0, onlineProfile.rating - RATING_RANGE);
    const high = onlineProfile.rating + RATING_RANGE;
    who = "Ranking od " + low + " do " + high;
  }
  setText(onlineElement("search-who"), who);

  // Szukamy = ANULUJ. Gra znaleziona = MENU (gdyby plansza się nie wczytała)
  showElement(onlineElement("search-cancel"), !found);
  showElement(onlineElement("search-menu"), found);
  renderOnlineError("search-error");
}

function renderOnlineEnd() {
  if (!onlineResult) return;
  setText(onlineElement("online-end-title"), onlineResult.iWon ? "Zwycięstwo!" : "Przegrana");

  // Okienko w kolorze zwycięzcy (napis biały albo czarny - textOn z ui-panel.js)
  const card = onlineElement("online-end-card");
  card.style.setProperty("--c", onlineResult.winnerColor);
  card.style.setProperty("--c-text", textOn(onlineResult.winnerColor));
  // "Wygrywa" i nazwa zwycięzcy (gdy jej nie znamy - np. powrót do skończonej gry - obu nie ma)
  const hasName = onlineResult.winnerName !== "";
  showElement(onlineElement("online-end-sub"), hasName);
  showElement(onlineElement("online-end-winner"), hasName);
  setText(onlineElement("online-end-winner"), onlineResult.winnerName);
  fitText(onlineElement("online-end-winner"), 18);   // ui-panel.js: długa nazwa nie wyjdzie z okienka
  setText(onlineElement("online-end-reason"), endReasonText(onlineResult));

  // Ranking: 10 → 12 (+2)
  let ratingText = "Ranking: liczę…";
  if (onlineResult.ratingAfter !== null) {
    const change = onlineResult.ratingAfter - onlineResult.ratingBefore;
    ratingText = "Ranking: " + onlineResult.ratingBefore + " → " + onlineResult.ratingAfter +
      " (" + (change >= 0 ? "+" : "") + change + ")";
  }
  setText(onlineElement("online-end-rating"), ratingText);
}

// Woła ją pętla gry (game.js) na ekranach z ONLINE_SCREENS
function renderOnlineScreen() {
  if (currentScreen === "multiMenu") renderMultiMenu();
  if (currentScreen === "searching") renderSearching();
  if (currentScreen === "onlineEnd") renderOnlineEnd();
}

// Tylko do zrzutów ekranu (adres ?ekran=multi / szukanie / koniec-online / przegrana-online):
// udajemy dane z bazy i NIGDZIE się nie łączymy
function showFakeOnlineScreen(screen) {
  onlineStatus = "ready";
  onlineProfile = { rating: 12, wins: 3, losses: 2 };
  if (screen === "multi") goToScreen("multiMenu");
  if (screen === "szukanie") {
    foundRoomCode = null;
    searchStartedAt = Date.now() - 12000;   // "szukam od 12 sekund"
    goToScreen("searching");
  }
  if (screen === "koniec-online" || screen === "przegrana-online") {
    const won = screen === "koniec-online";
    onlineResult = {
      iWon: won, reason: won ? "win" : "surrender",
      winnerName: won ? COUNTRIES[onlineCountry].name : "Niebieski",
      winnerColor: won ? COUNTRIES[onlineCountry].color : "#3d7bfd",
      ratingBefore: 12, ratingAfter: won ? 14 : 11,
    };
    goToScreen("onlineEnd");
  }
}
