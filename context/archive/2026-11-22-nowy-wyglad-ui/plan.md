# Nowy wygląd UI – plan implementacji

## Overview

Gra dostaje nowy wygląd według makiety `context/design/propozycja-ui.html`.
Dziś **wszystko** (menu, panel, przyciski, napisy) jest rysowane na jednym canvasie 800×600 w `game.js`.
Po zmianie:

- **canvas rysuje tylko planszę** (kratka, budynki, jednostki, ramki, duch stawiania),
- **menu, panel, przyciski i okienka** są w HTML + CSS (łatwiej o ładne czcionki, przewijanie,
  dotyk i układ na telefon),
- w panelu jest **miejsce na ilustrację** wybranej jednostki/budynku,
- gra działa na **telefonie** (także na dużej planszy) i na komputerze (strzałki przesuwają planszę).

Porównanie: dziś cała gra to jeden wielki „obraz” malowany od nowa 60 razy na sekundę.
Po zmianie plansza dalej jest malowana, ale menu i panel to osobne „klocki” strony,
które przeglądarka sama układa – jak meble ustawione w pokoju zamiast namalowanych na ścianie.

### Zasada przeprowadzki: zawsze grywalna gra
Robimy to **etapami**. Po każdej fazie gra działa i robimy zapis (commit).
Ekrany, których jeszcze nie przenieśliśmy, **dalej rysuje stary canvas** – tak jak dziś.
Dzięki temu nigdy nie ma „pół gry zepsutej na tydzień”.

### Zasada jednego źródła
Logika zostaje tam, gdzie jest: zasady w `rules.js`, bot w `bot.js`, akcje w `game.js`
(`startPlacing`, `finishTurn`, `goToNextEra`, `clearSelection`, `attackTarget` …).
Nowe HTML-owe przyciski wołają **te same funkcje**. Listy w panelu budujemy z tych samych
list co dziś (`getBuildingMenu(building)` zwraca już `label`, `onClick`, `hint`) – dokładamy tylko
`kind` i `key`, żeby wiedzieć, jaki obrazek pokazać. Nie przepisujemy zasad od nowa.

## Current State (2026-11-22)

- `index.html`: jeden `<canvas id="game" width="800" height="600">`, pole czatu `#chat-input`
  w `#game-wrap`, okienko `#captcha-box`.
- `style.css` (49 linii): tylko wyśrodkowanie kartki, czat i captcha.
- `game.js` (~2000 linii):
  - ekrany: `currentScreen` = `title`, `singleMenu`, `editorSetup`, `botSetup`, `game`, `victory`
    (+ `multiMenu`, `searching`, `onlineEnd` z `online.js`); zmiana ekranu: `goToScreen()`,
  - przyciski: `getButtons()` → `getTitleButtons()`, `getGameButtons()`, `getBuildingMenu()` …
    (pozycje x/y wpisane na sztywno pod 800×600),
  - plansza: `setupBoard()` mieści planszę w kwadracie `BOARD_AREA` = 600, panel od `PANEL_X` = 600,
  - panel: `drawPanel()`, `drawPanelInfo()`, `drawBuildingInfo()`, `drawUnitInfo()`, `drawPlayerSquares()`,
  - myszka: `mousemove`, `mousedown` (ramka oddziału), `click`, `contextmenu` (anuluj), `keydown` (R, Esc).
- `online.js` rysuje w panelu: `drawOpponentTurnPanel()`, `drawOnlineClock()`, `getSurrenderButton()`,
  pasek `drawOnlineOverlay()` i własne ekrany `drawMultiMenuScreen()` itd.
- `chat.js` rysuje czat na planszy (`drawChat()`) i dokłada przycisk WYCISZ CZAT do panelu.
- `drawings.js`: rysunki jednostek z zeszytu (`UNIT_DRAWINGS`, `BUILDING_DRAWINGS`) – **zostają na planszy**.
- Jednostek jest **51** (w tym 26 z zamku i 3 tajne z kodów), budynków **13**, krajów 17.
- Testy: `node tests/run-tests.js` (zasady). Wyglądu nie testują – sprawdzamy go zrzutami ekranu.

## Desired End State

- Wygląd jak w makiecie (motyw „zeszyt”), czcionki z folderu `assets/fonts/` (bez internetu).
- Menu (tytuł, SINGLEPLAYER, EDYTOR, 1 VS BOT, MULTIPLAYER, koniec gry) w HTML.
- Gra: pasek górny (tura, gracz, era, punkty, MENU), plansza, panel z kartą wyboru
  (ilustracja + nazwa + życie/atak/ruch), listy budowania/rekrutacji z miniaturkami,
  przyciski NASTĘPNA ERA / KONIEC TURY.
- Telefon: układ pionowy, dotyk (stuknięcie, przesuwanie palcem, szczypanie), minimapa,
  przycisk „cała plansza”; komputer: kółko = zoom, **strzałki = przesuwanie**.
- Ilustracje: każda jednostka i budynek ma swój obrazek w `assets/units/` i `assets/buildings/`;
  brak obrazka = pokazujemy rysunek z planszy (nic się nie psuje).
- Online, bot i czat działają jak dziś.

## What We're NOT Doing

- Nie zmieniamy zasad gry, bota ani gry przez internet (tylko ich wygląd).
- Nie zmieniamy rysunków jednostek **na planszy** (zostają z zeszytu, `drawings.js`).
- Motyw ciemny „tablica” – na później (makieta go ma; w grze na razie tylko „zeszyt”).
- Dźwięki, animacje ataku, nowe ekrany ustawień – osobne zmiany.
- Bez frameworków i bez npm – dalej czysty HTML + CSS + JS.

## Decyzje TATY (przed odpowiednią fazą)

| # | Decyzja | Kiedy | Propozycja |
|---|---|---|---|
| D1 | Czcionki: pobrać raz pliki `.woff2` Bungee, Rubik, Caveat (licencja SIL OFL – wolno dołączyć do gry) z Google Fonts do `assets/fonts/` | przed Fazą 1 | ✅ TATA: tak (2026-11-22) – pliki w `assets/fonts/` |
| D2 | Skąd biorą się ilustracje (patrz Faza 5) | przed Fazą 5 | ✅ TATA (2026-11-25): **B** – TATA generuje w generatorze AI; styl renesansowy (obraz olejny), dużo detali, każdy z tłem. Instrukcja i prompty: `ilustracje.md` |
| D3 | Ulepszone wersje jednostek (np. piechur ulepszony): osobny obrazek czy obrazek podstawowy + znaczek „UL” | przed Fazą 5 | ✅ 2026-11-25: **osobne obrazki** (12 więcej, na końcu listy w `chatgpt-lista.md`) |

## Pytania otwarte (do ustalenia z autorem gry w trakcie)

- **Ramka oddziału na telefonie**: palcem przesuwamy planszę, więc ramka potrzebuje innego gestu.
  Propozycja: przycisk „▭ Ramka” w narzędziach planszy – włączony = przeciągnięcie palcem rysuje ramkę.
- **Obracanie (R) na telefonie**: propozycja – przycisk „⟳ Obróć” w panelu podczas stawiania
  (makieta już go ma).
- **Czat na telefonie**: Enter nie istnieje – propozycja: przycisk 💬 w pasku górnym (tylko online).

---

## Phase 1: Fundament wyglądu (czcionki, kolory, skrypt zrzutów)

Cel: gra wygląda „ładniej” od razu, choć nadal jest cała na canvasie. Mało ryzyka, szybki efekt.

- `assets/fonts/`: pliki `.woff2` + `OFL.txt` (licencja) – **po zgodzie D1**.
- `style.css`: `@font-face` dla 3 czcionek; **żetony kolorów** na `:root` (`--paper`, `--ink`, `--accent`,
  `--btn-shadow` … – skopiowane z makiety, sekcja `[data-theme="zeszyt"]`); tło strony jak w makiecie.
- `game.js`: jedna funkcja `fontFor(size, kind)` zamiast wpisanego na sztywno `"bold … Arial"` w `drawText()`
  i `drawButton()`; tytuł Bungee, napisy Rubik. Czekamy na załadowanie czcionek
  (`document.fonts.ready`) przed pierwszym rysowaniem, żeby nie mignęła stara czcionka.
- `drawButton()`: zaokrąglone rogi + twardy cień jak w makiecie (nadal canvas).
- Ozdoby tytułu: `drawDecorations()` rysuje **słonia bojowego** i **elitarnego wojownika orłów**
  z `UNIT_DRAWINGS` (kolor gracza / kolor bota z `botSetup.countries`), wieża zostaje.
- `tests/zrzuty.sh`: skrypt, który robi zrzuty ekranu gry headless Edge
  (`msedge --headless=new --screenshot=… --window-size=…`) – komputer 1280×800 i telefon 390×844.
  Ekran wybieramy parametrem w adresie, np. `index.html?ekran=bot` (tylko do zrzutów, gra działa bez niego).
  Zrzuty lądują w folderze tymczasowym (nie w repo).

### Success Criteria:
#### Automated Verification:
- Testy przechodzą: `node tests/run-tests.js`
- Zrzuty ekranu tytułu, 1 VS BOT i gry: nowe czcionki widoczne, nic nie wychodzi poza przyciski
#### Manual Verification:
- Gra działa bez internetu z nowymi czcionkami (EDYTOR, 2 graczy, kilka tur)
- Ozdoby na tytule: słoń i wojownik orłów w kolorach wybranych na ekranie 1 VS BOT

## Phase 2: Menu w HTML

Cel: wszystkie ekrany przed grą są „prawdziwą stroną” jak w makiecie (część 1 · Menu).

- `index.html`: nowe `<section class="screen" data-screen="title">` … dla `title`, `singleMenu`,
  `editorSetup`, `botSetup` (HTML skopiowany z makiety, bez przełączników makiety).
- Nowy plik `ui-menu.js` (po `game.js` w `index.html`): obsługa kliknięć w menu,
  wybór kraju (strzałki ‹ ›), liczby graczy, rozmiaru planszy, trybu bota. Zmienia **te same**
  obiekty co dziś: `setup`, `botSetup`, i woła te same funkcje startu gry.
- `goToScreen()` w `game.js`: oprócz `currentScreen` pokazuje właściwą sekcję HTML
  (`showHtmlScreen(name)`); gdy ekran nie ma wersji HTML (np. `multiMenu`), pokazuje canvas jak dziś.
- Stare funkcje `drawTitleScreen()`, `getTitleButtons()` … dla przeniesionych ekranów –
  usuwamy dopiero na końcu fazy, gdy nowe działają.
- Na telefonie menu działa w pionie (kontener `@container`, jak w makiecie).

### Success Criteria:
#### Automated Verification:
- Testy przechodzą: `node tests/run-tests.js`
- Zrzuty menu na komputerze i telefonie zgodne z makietą
#### Manual Verification:
- EDYTOR: 2–8 graczy, kraje, rozmiar planszy → START działa jak wcześniej
- 1 VS BOT: kraje, tryb, rozmiar → START; MULTIPLAYER dalej otwiera stary ekran (canvas)

## Phase 3: Gra – plansza osobno, panel w HTML (komputer)

Cel: w trakcie gry canvas rysuje tylko planszę, reszta jest w HTML. Największa faza – można ją
robić w kilku podejściach (każde z zapisem), w kolejności punktów poniżej.

1. **Układ**: `index.html` dostaje `.game-layout` z siatką CSS: pasek górny (`.hud`), plansza
   (`.board-wrap` z canvasem), panel (`#panel`), przyciski tury (`.actions`).
2. **Canvas planszy**: rozmiar z `.board-wrap` (`ResizeObserver`), ostry obraz na ekranach
   o dużej gęstości (`devicePixelRatio`, jak `prepCanvas()` w makiecie). `setupBoard()` liczy kratkę
   z prawdziwego rozmiaru zamiast `BOARD_AREA`. Myszka: nowa funkcja `toBoardPoint(event)`
   przelicza piksele ekranu na piksele planszy (żeby kliknięcia trafiały w dobrą kratkę).
3. **Pasek górny**: TURA, kolor/nazwa gracza, era, punkty budowy, kwadraciki graczy, MENU
   (online: PODDAJ SIĘ i zegar tury z `online.js`).
4. **Panel** w nowym pliku `ui-panel.js`, funkcja `renderPanel()`:
   - nic nie wybrane → zakładki BUDYNKI / OBRONA i lista budowli z miniaturkami,
   - wybrany budynek → karta (ilustracja, nazwa, życie) + lista z `getBuildingMenu(building)`,
   - wybrana jednostka → karta (ilustracja, nazwa, życie/atak/ruch/zasięg) + ZAMKNIJ,
   - stawianie → co stawiasz, ⟳ Obróć, Anuluj,
   - tura przeciwnika online / tura bota → napis jak dziś (`drawOpponentTurnPanel`, tekst akcji bota).
   - **Kiedy odświeżać?** Panel nie musi się przerysowywać 60 razy na sekundę. `panelStateKey()`
     składa krótki napis ze stanu (tura, gracz, punkty, wybrany obiekt, zakładka, akcja);
     pętla gry woła `renderPanel()` tylko, gdy ten napis się zmienił.
5. **Ilustracja w karcie**: `<button class="portrait">` jak w makiecie; na razie pokazuje
   **rysunek z planszy** (`UNIT_DRAWINGS`) w ramce – prawdziwe obrazki dojdą w Fazie 5.
   Kliknięcie = duży podgląd (`#artview`).
6. **Okienka**: baner zmiany tury (`#banner`), komunikaty (`message`, `attackInfo`) jako dymek (`#toast`).
7. **Czat i captcha**: `#chat-input` przy dolnym rogu `.board-wrap`; WYCISZ CZAT w pasku górnym;
   `drawChat()` dalej rysuje dymki na planszy.
8. Sprzątanie: usuwamy `drawPanel()`, `drawPanelInfo()`, `getGameButtons()` (po przeniesieniu
   przycisków), stałe `PANEL_X`, `PANEL_WIDTH`, `RECRUIT_TOP` …

Uwaga na pułapki:
- Skróty klawiszowe (R, Esc, strzałki) **nie mogą działać**, gdy kursor jest w polu czatu.
- Prawy przycisk myszy na planszy = anuluj (jak dziś), ale nie w panelu.
- Z botem: panel musi się odświeżać podczas tury bota (krok co pół sekundy) – `panelStateKey()` to łapie.

Jak zrobiliśmy (2026-11-25) – różnice względem planu:
- **Dwie kartki**: plansza ma własny canvas `#board` (rozmiar z CSS, `resizeBoardCanvas`), a stary
  `#game` 800×600 zostaje dla zwycięstwa i MULTIPLAYER (do fazy 6). `canvas`/`ctx` to „kartka w ręku”:
  pętla gry przed rysowaniem woła `useCanvas(...)`, więc stary kod rysujący zadziałał bez zmian.
- Zamiast `panelStateKey()`: `renderGameUi()` co klatkę buduje kod HTML i zmienia stronę tylko,
  gdy jest inny niż ostatnio (`setHtml`). Obrazki to `<img>` z adresem wstawianym osobno (`fillPictures`).
- Komunikaty (`message`, `attackInfo`) są w kolorowej podpowiedzi na dole panelu (`getPanelHint()`),
  bez osobnego dymku `#toast`.
- Parametry zrzutów: `?ekran=gra&zaznacz=ratusz|jednostka|stawianie`, `?ekran=zwyciestwo`.

### Success Criteria:
#### Automated Verification:
- Testy przechodzą: `node tests/run-tests.js`
- Zrzuty gry (mała / średnia / duża plansza, wybrany budynek, wybrana jednostka, stawianie)
#### Manual Verification:
- EDYTOR, 2 graczy: budowanie, robienie jednostek, ruch, ramka oddziału, atak, NASTĘPNA ERA, zwycięstwo
- 1 VS BOT: tura bota widoczna krok po kroku, pomarańczowa ramka, napis akcji w panelu
- Online (2 przeglądarki): zegar, PODDAJ SIĘ, czat, tura przeciwnika
- Kliknięcia trafiają w dobre kratki po zmianie rozmiaru okna

## Phase 4: Telefon i duża plansza

Cel: wygodna gra na telefonie, także na planszy dużej. Wzór: makieta, część 2, „Telefon” + „duża”.

- `style.css`: układ telefonu przez `@container` (jak w makiecie): plansza u góry, panel pod nią
  (przewijany), przyciski tury na dole; na wąskim ekranie pasek górny pokazuje tylko kółko gracza.
- Nowy plik `board-view.js` – „kamera” planszy: `view = { mode, cell, offX, offY }`,
  `clampView()`, `zoomTo(cell, x, y)`, `centerOn(col, row)` (z makiety).
  `drawBoardGrid()`, `drawObjects()` … rysują z przesunięciem kamery.
- Na telefonie i dużej planszy start z przybliżeniem przy własnej bazie.
- Dotyk (Pointer Events): stuknięcie = kliknięcie, przeciągnięcie palcem = przesuwanie,
  dwa palce = zoom. Myszka: przeciągnięcie = **ramka oddziału jak dziś** (nie przesuwa!).
- Komputer: kółko = zoom w miejscu kursora, **strzałki = przesuwanie o 3 kratki**
  (jednorazowa podpowiedź „Strzałki przesuwają planszę”).
- Narzędzia planszy: + / − / „cała plansza”, na telefonie „powiększ planszę” (chowa panel).
- Minimapa w rogu: cała plansza w małym, ramka = co widać; stuknięcie = przeskok.
- Ramka oddziału i obracanie na telefonie – według ustaleń z „Pytania otwarte”.

Jak zrobiliśmy (2026-11-25) – różnice i decyzje:
- **Kamera = trzy liczby z `board`** (`cell`, `offsetX`, `offsetY`). Zamiast osobnego `view.offX` i
  przerabiania rysowania – kamera zmienia `board`, a cały stary kod rysujący (`cellToPixel`) działa sam.
  `setupBoard()` przeniesione z `game.js` do `board-view.js`; nowa gra woła `resetView()`.
- Wejście przez **Pointer Events** (myszka, palec, rysik w jednym miejscu) – stare `mousedown/click`
  usunięte z `game.js`, razem z `skipNextClick`.
- **Ramka na telefonie**: przycisk „Ramka” (tylko na ekranie dotykowym, klasa `.is-touch`) działa
  na JEDNĄ ramkę i sam się wyłącza. **Obracanie**: przycisk Obróć w panelu (z fazy 3).
  **Czat**: przycisk 💬 w pasku (tylko online). Napis „Enter = czat” na dotyku ukryty.
- **Stawianie palcem**: 1. stuknięcie pokazuje ducha, 2. stuknięcie w to samo pole stawia
  (palcem nie da się „najechać” jak myszką – a pomyłka kosztuje punkty).
- Kamera sama jedzie: na start do twojej bazy, w EDYTORZE po zmianie tury do bazy nowego gracza,
  z botem – do obiektu bota, jeśli jest poza ekranem.
- Klawisze: strzałki, `+` / `-`, `0` = cała plansza. Minimapa w **prawym** dolnym rogu (lewy ma czat).
- Parametry zrzutów: `przybliz=N`, `wieksza=1`, `dotyk=1`.

### Success Criteria:
#### Automated Verification:
- Testy przechodzą: `node tests/run-tests.js`
- Zrzuty telefonu 390×844: mała i duża plansza, wybrany budynek, panel przewijany
#### Manual Verification:
- Na prawdziwym telefonie (Live Preview albo GitHub Pages): cała gra z botem na dużej planszy
- Komputer: strzałki przesuwają, kółko przybliża, ramka myszką dalej robi oddział

## Phase 5: Ilustracje jednostek i budynków

Cel: każda jednostka i budynek ma **ładną, malowaną ilustrację** do karty w panelu i podglądu.
Ilustracje z makiety (proste sylwetki) były za proste – tu robimy prawdziwe obrazy.

### Ile tego jest
- Jednostki: 51 → bez 3 tajnych z kodów (jeż, kot, żaba – mogą dostać obrazki na końcu)
  i bez ulepszonych wersji (D3 = znaczek „UL”) zostaje **36**.
- Budynki: **13** (ratusz, uniwersytet, dom, palisada, brama drewniana, mur, brama kamienna,
  wieża drewniana, wieża kamienna, zamek, koszary, strzelnica, stajnia).
- Razem **49** obrazków (+ 12, jeśli ulepszone wersje mają mieć własne).

### Wspólna karta stylu (żeby obrazki pasowały do siebie)
- Kwadrat **512×512 px**, format `.webp` (mały plik) albo `.png`.
- Jedna postać / jeden budynek na środku, cała widoczna, lekko z boku (3/4), **bez napisów**
  i bez ramki (ramkę robi CSS).
- Styl (D2, TATA 2026-11-25): **renesansowy obraz olejny, dużo detali, każdy obrazek z tłem**.
  Tło malowane miękko (perspektywa powietrzna), żeby postać była czytelna w małej ramce 88–112 px.
  Przyjaźnie – walka „jak w bajce”, **bez krwi i bez realistycznej przemocy**. Blok stylu: `ilustracje.md`.
- **Kolory neutralne** (bez koloru gracza) – kolor gracza pokazuje pasek i znaczek w panelu.
  Później można dodać „maskę” – szary kawałek obrazka (np. tarcza, chorągiew), który gra barwi
  na kolor gracza.
- Ilustracja ma **przypominać kształt z zeszytu** (np. wojownik orłów z „ołówkiem”/włócznią i piórami,
  łucznik z łukiem, słoń z wieżyczką) – żeby gracz od razu wiedział, co jest czym.
- Nazwy plików = klucze z `data.js`: `assets/units/piechur.webp`, `assets/buildings/koszary.webp`.

### Źródło ilustracji (decyzja D2 – TATA)
- **A. Autor gry maluje sam** (kredki / farby na kartce → zdjęcie telefonem, albo darmowy program
  do rysowania – instalacja = z TATĄ). Najbardziej „nasza” gra, pasuje do pomysłu z zeszytem.
  Najwięcej pracy (49 rysunków), ale można robić po kilka.
- **B. Generator obrazów AI** – najbardziej „malowany” efekt i najszybciej. Nowy serwis = **TATA
  wybiera narzędzie, loguje się i generuje**; Claude przygotowuje opisy (punkt 5.1).
  Sprawdzić w regulaminie narzędzia, że obrazki wolno dać do publicznej gry.
- **C. Claude rysuje w kodzie (SVG)** – bez kont i serwisów, ale to raczej porządna ilustracja
  wektorowa niż „obraz”. Dobre jako zapas dla tego, czego nie zrobią A ani B.
- Można mieszać: np. B dla wszystkich, a autor gry maluje swoje ulubione jednostki (A) i podmienia pliki.

Propozycja: **B (TATA) jako baza + A dla jednostek, które autor gry chce narysować sam.**
Obrazki z nieznanych stron internetowych – **nie** (zasada projektu).

### Kroki
1. `context/changes/nowy-wyglad-ui/ilustracje.md`: lista wszystkich obrazków (klucz, nazwa,
   z jakiego budynku, krótki opis wyglądu na podstawie zeszytu i `drawings.js`) + gotowy opis stylu
   do skopiowania (dla B) albo wskazówki do malowania (dla A). Kolumna „zrobione”.
2. **Próbka stylu**: najpierw 3 obrazki – piechur, łucznik, koszary. TATA i autor gry akceptują styl,
   dopiero potem reszta (żeby nie robić 49 obrazków i nie wyrzucać).
3. `context/design/przytnij-obraz.html`: małe narzędzie w przeglądarce (czysty HTML + canvas):
   wczytaj zdjęcie/obrazek → przytnij do kwadratu → zmniejsz do 512 → zapisz `.webp` z dobrą nazwą.
   Bez instalowania programów.
4. Kod: `ART_FILES` (lista, które obrazki już są) w `data.js` albo osobnym `art.js`;
   karta w panelu ładuje `assets/units/<klucz>.webp`, a gdy go nie ma – rysunek z planszy (Faza 3).
   Znaczek „UL” dla ulepszonych wersji. Obrazki ładowane dopiero, gdy są potrzebne.
5. Paczki (każda = zapis): era mroku (chłop, piechur, włócznik + ratusz, dom, koszary, palisada),
   potem koszary/strzelnica/stajnia, potem budynki obrony i zamek, na końcu 18 jednostek z zamku.
6. Miniaturki na listach w panelu: na razie rysunki z planszy (czytelne w małym rozmiarze);
   ilustracje tylko w karcie i podglądzie.

Jak zrobiliśmy (2026-11-25):
- Generuje TATA w ChatGPT Plus (regulamin sprawdzony – wnioski w `ilustracje.md`). Próbka: piechur, łucznik,
  koszary + kot z AK-47 (TATA zdecydował, że kot też dostaje obrazek).
- Zamiast ręcznego `przytnij-obraz.html`: **`tools/convert-art.sh`** – surowe pliki z `assets/surowe/`
  (poza gitem) → Edge bez okna (`tools/convert-art.html`, canvas) → 512×512 `.webp` w `assets/units|buildings/`
  i nowa lista `ART_FILES` w `art.js`. Bez instalowania programów.
- `pictureTag()` (ui-panel.js): karta i powiększenie pokazują ilustrację, gdy jest w `ART_FILES`;
  pod powiększeniem podpis „Ilustracja: wygenerowana w ChatGPT (OpenAI).” (wymóg regulaminu), też w README.
- Zrzuty: `?ekran=gra&obraz=<klucz>` otwiera powiększony obrazek.

### Success Criteria:
#### Automated Verification:
- Testy przechodzą: `node tests/run-tests.js`
- Każdy plik w `ART_FILES` istnieje i ma 512×512 (mały skrypt sprawdzający w `tests/`)
#### Manual Verification:
- Próbka stylu (3 obrazki) zaakceptowana przez TATĘ i autora gry
- Wszystkie obrazki z listy zrobione; wyglądają spójnie obok siebie (galeria w makiecie / panelu)
- Treści odpowiednie dla 12-latka, licencja/regulamin źródła sprawdzone

## Phase 6: Pozostałe ekrany, motyw i porządki

- Ekran zwycięstwa, menu pauzy (MENU w trakcie gry: wróć / zasady / wyjdź) w HTML.
- Ekrany online (`multiMenu`, `searching`, `onlineEnd`) w HTML; captcha na środku nowego okienka;
  pasek „przeciwnik się rozłączył” (`drawOnlineOverlay`) jako pasek HTML nad planszą.
- Usunięcie nieużywanego kodu canvasowych przycisków (`drawButton`, `getButtons`, stare pozycje).
- `README.md`: nowe sterowanie (strzałki, kółko, dotyk, ramka na telefonie).
- (Opcjonalnie) motyw „tablica” jako przełącznik w menu.
- `/pokaz-kod` – wycieczka po nowym kodzie UI dla autora gry.

### Success Criteria:
#### Automated Verification:
- Testy przechodzą: `node tests/run-tests.js`
- W `game.js` nie ma już stałych `PANEL_X` / `BOARD_AREA`
#### Manual Verification:
- Pełna gra online (2 przeglądarki) od MULTIPLAYER do końca gry w nowym wyglądzie
- README opisuje nowe sterowanie

---

## Jak kontynuować (dla autora gry)

- Napisz do Claude: **„Zróbmy fazę 1 z planu nowy-wyglad-ui”** (albo użyj `/10x-implement nowy-wyglad-ui`).
- Przed Fazą 1 i Fazą 5 są **decyzje TATY** (tabelka wyżej) – Claude o nie zapyta.
- Makietę otwierasz tak: prawy klik na `context/design/propozycja-ui.html` → Show Preview.
- Po każdej fazie: sprawdź grę sam (Manual Verification), potem zapis `/zapisz-postep`.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: Fundament wyglądu (czcionki, kolory, skrypt zrzutów)

#### Automated

- [x] 1.1 Testy przechodzą: `node tests/run-tests.js` — 11d7f3d
- [x] 1.2 Zrzuty ekranu tytułu, 1 VS BOT i gry: nowe czcionki widoczne, nic nie wychodzi poza przyciski — 11d7f3d

#### Manual

- [x] 1.3 Gra działa bez internetu z nowymi czcionkami (EDYTOR, 2 graczy, kilka tur) — sprawdzone ręcznie 2026-11-25
- [x] 1.4 Ozdoby na tytule: słoń i wojownik orłów w kolorach wybranych na ekranie 1 VS BOT — sprawdzone ręcznie 2026-11-25

### Phase 2: Menu w HTML

#### Automated

- [x] 2.1 Testy przechodzą: `node tests/run-tests.js` — 9231787
- [x] 2.2 Zrzuty menu na komputerze i telefonie zgodne z makietą — 9231787

#### Manual

- [x] 2.3 EDYTOR: 2–8 graczy, kraje, rozmiar planszy → START działa jak wcześniej — 9231787
- [x] 2.4 1 VS BOT: kraje, tryb, rozmiar → START; MULTIPLAYER dalej otwiera stary ekran (canvas) — 9231787

### Phase 3: Gra – plansza osobno, panel w HTML (komputer)

#### Automated

- [x] 3.1 Testy przechodzą: `node tests/run-tests.js` — d6d580f
- [x] 3.2 Zrzuty gry (mała / średnia / duża plansza, wybrany budynek, wybrana jednostka, stawianie) — d6d580f

#### Manual

- [x] 3.3 EDYTOR, 2 graczy: budowanie, robienie jednostek, ruch, ramka oddziału, atak, NASTĘPNA ERA, zwycięstwo — sprawdzone ręcznie 2026-11-25
- [x] 3.4 1 VS BOT: tura bota widoczna krok po kroku, pomarańczowa ramka, napis akcji w panelu — sprawdzone ręcznie 2026-11-25
- [x] 3.5 Online (2 przeglądarki): zegar, PODDAJ SIĘ, czat, tura przeciwnika — sprawdzone ręcznie 2026-11-25
- [x] 3.6 Kliknięcia trafiają w dobre kratki po zmianie rozmiaru okna — sprawdzone ręcznie 2026-11-25

### Phase 4: Telefon i duża plansza

#### Automated

- [x] 4.1 Testy przechodzą: `node tests/run-tests.js` — 9f78b75
- [x] 4.2 Zrzuty telefonu 390×844: mała i duża plansza, wybrany budynek, panel przewijany — 9f78b75

#### Manual

- [x] 4.3 Na prawdziwym telefonie (Live Preview albo GitHub Pages): cała gra z botem na dużej planszy — sprawdzone ręcznie 2026-11-25
- [x] 4.4 Komputer: strzałki przesuwają, kółko przybliża, ramka myszką dalej robi oddział — sprawdzone ręcznie 2026-11-25

### Phase 5: Ilustracje jednostek i budynków

#### Automated

- [x] 5.1 Testy przechodzą: `node tests/run-tests.js`
- [x] 5.2 Każdy plik w `ART_FILES` istnieje i ma 512×512 (`node tests/check-art.js` - 64 obrazki)

#### Manual

- [x] 5.3 Próbka stylu (3 obrazki) zaakceptowana przez TATĘ i autora gry
- [x] 5.4 Wszystkie obrazki z listy zrobione; wyglądają spójnie obok siebie (galeria w makiecie / panelu) — sprawdzone przez TATĘ 2026-12-02 w context/design/galeria-ilustracji.html
- [x] 5.5 Treści odpowiednie dla 12-latka, licencja/regulamin źródła sprawdzone — TATA 2026-12-02 (jeż z napisem „I Am Not Tusk” zostaje jako żart)

### Phase 6: Pozostałe ekrany, motyw i porządki

#### Automated

- [x] 6.1 Testy przechodzą: `node tests/run-tests.js` — 093b3b6
- [x] 6.2 W `game.js` nie ma już stałych `PANEL_X` / `BOARD_AREA` — 093b3b6

#### Manual

- [x] 6.3 Pełna gra online (2 przeglądarki) od MULTIPLAYER do końca gry w nowym wyglądzie — 093b3b6
- [x] 6.4 README opisuje nowe sterowanie — 093b3b6
