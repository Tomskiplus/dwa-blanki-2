# Poprawki interfejsu – plan

## Overview

Cztery drobne poprawki zgłoszone przez TATĘ przy testach animacji (`do-zrobienia.md` punkt 8):

1. dymki w pasku u góry da się otworzyć stuknięciem (telefon) albo kliknięciem,
2. licznik ruchu w karcie jednostki pokazuje „zostało/razem” darmowych kroków + punkty budowy w nawiasie,
3. jednostka pod myszką (komputer) „unosi się” jak podniesiony klocek,
4. ekran końca gry pojawia się dopiero po animacji ostatniego ciosu – przy 2 graczach, z botem i przez internet
   (u obu graczy).

Poprawki są od siebie niezależne. Każda faza to osobny zapis gry (commit).

## Current State Analysis

- **Pasek u góry** (`index.html:244-265`). Podpowiedzi są tylko w atrybucie `title`:
  - `.chip` „Punkty budowy” (`index.html:258`) i `#hud-bonus` „Bonus tylko na koszary” (`:260`),
  - era ustawiana w `renderHud` (`ui-panel.js:250`),
  - kwadraciki graczy z nazwą koloru (`ui-panel.js:239-241`).
  - Tura (`.turn-badge`), gracz (`#hud-player`) i zegar (`#hud-clock`) nie mają podpowiedzi.
  - Na telefonie (`@container wrap (max-width: 720px)`, `style.css:1064`) `.txt-long` i `.players`
    są schowane, więc nazwy ery i kwadracików graczy w ogóle nie widać.
  - Na ekranie dotykowym `title` nie działa wcale.
- **Klikanie na ekranie gry** obsługuje jeden słuchacz `gameScreen.addEventListener("click", …)`
  (`ui-panel.js:574`). Reaguje tylko na elementy z `data-act`.
- **Licznik ruchu** (`ui-panel.js:367`) pokazuje `squad.points`.
  - `squad.points = minFree + game.buildPoints` (`getSquadOfUnit`, `rules.js:601-616`).
  - Darmowe kroki: `freeStepsFor` → `movePointsFor` = `MOVE_POINTS` 5 (+2 z Pancerzem łuskowym),
    a żaba ma `UNLIMITED_STEPS` 999 (`rules.js:900-913`).
  - Pancerz kupiony w trakcie tury od razu dodaje +2 (`rules.js:1055`).
  - Karta pokazuje statystyki przez `statHtml(icon, value, label)` (`ui-panel.js:299`).
- **Rysowanie planszy:**
  - `drawObjects` (`game.js:1186`) rysuje kolejno budynki, jednostki, numery graczy i paski życia,
    potem ramki wyboru i celów.
  - Myszka: `pointermove` z `pointerType === "mouse"` ustawia `mouse.x/y` (`board-view.js:442-450`).
  - Stuknięcie palcem też ustawia `mouse.x/y` (`touchTap`, `board-view.js:388-396`).
  - Tryb dotyku: `usingTouch` (`board-view.js:44`).
- **Koniec gry:**
  - 2 graczy: `attackTarget` woła `goToScreen("victory")` od razu (`game.js:714`).
  - Bot: `runBotStep` robi to samo (`game.js:521-523`).
  - `goToScreen` czyści animacje (`clearAttackEffects`, `game.js:152`), więc ostatniego ciosu nie widać.
  - Czas animacji: `busy` w `addEffect` (`animations.js:145`), do ok. 1,5 s (armata z daleka + blednięcie 0,8 s).
    `isAttackAnimating()` (`animations.js:174`) mówi, czy walka jeszcze trwa.
- **Koniec gry przez internet:**
  - `save_state` zapisuje stan i od razu `finish_room` (`supabase/02-mecze-i-ranking.sql`),
    więc pokój ze `status = 'finished'` ma już końcowy `state`.
  - Mimo to `receiveRoom` (`online.js:376-380`) przy `finished` od razu woła `showOnlineEnd`
    i nie nakłada tego stanu. Przegrany nie widzi ostatniego ciosu.
  - Zwycięzca widzi swój cios, ale ekran końca przychodzi zaraz po odpowiedzi bazy.
  - `showOnlineEnd` (`online.js:592`) od razu woła `leaveOnlineGame` i `goToScreen("onlineEnd")`.
- **Testy:** `node tests/run-tests.js` ładuje pliki bez strony (`data.js`, `rules.js`, `animations.js`…).

## Desired End State

- **Pasek u góry:** stuknięcie albo kliknięcie w punkty, bonus, erę, turę, gracza, zegar albo kwadracik
  gracza pokazuje pod nim mały dymek z krótkim wyjaśnieniem.
  - Dymek znika po ~3 s albo po stuknięciu gdzie indziej.
  - Na komputerze najechanie myszką dalej pokazuje zwykły `title`.
- **Licznik ruchu:**
  - Karta jednostki pokazuje np. **3/5 (+8)**: 3 darmowe kroki zostały z 5, a 8 punktów budowy można
    jeszcze dołożyć do ruchu.
  - Z Pancerzem łuskowym razem jest 7. Żaba ma **∞**. Nowa jednostka ma „-”, jak dziś.
- **Najechanie myszką:**
  - Na komputerze jednostka (moja albo wroga) pod myszką unosi się o kilka pikseli, a pod nią jest cień.
  - Na telefonie nic się nie unosi, także po stuknięciu.
- **Koniec gry** (2 graczy, bot, internet u obu graczy):
  - ekran końca pojawia się dopiero, gdy animacja ostatniego ciosu się skończy, plus krótka chwila (~0,4 s);
  - w tym czasie nie da się nic zrobić na planszy ani zakończyć tury;
  - wyjście do MENU w tym czasie nie pokazuje potem ekranu zwycięstwa.

### Key Discoveries:

- `title` czytamy w chwili stuknięcia (`closest("[title]")`), więc jeden kod obsłuży wszystkie elementy
  paska. Teksty dynamiczne odświeża `renderHud` (co klatkę, tylko gdy się zmieniły).
- Darmowe kroki oddziału to `squad.minFree` (`rules.js:614`). „Razem” to `movePointsFor(game, unit.owner)`.
- `drawShapeOutline` i ramki zostają na prawdziwych kratkach. Unosimy tylko rysunek jednostki,
  jej numer gracza i pasek życia. Ramka pokazuje pole, a klocek wisi nad nim.
- Końcowy stan gry jest w pokoju `finished`. Wystarczy go nałożyć (`applyRemoteState`) przed pokazaniem
  końca, a `showRemoteAttacks` sam zrobi animację.

## What We're NOT Doing

- Nie zmieniamy samego ekranu zwycięstwa ani ekranu końca online (wygląd, przyciski).
  To robota fazy 6 `nowy-wyglad-ui`.
- Nie dodajemy dymków dla przycisków (`data-act`) ani narzędzi planszy, bo stuknięcie w nie wykonuje akcję.
- Nie unosimy jednostek (pierwsza wersja fazy 3 – TATA wybrał rozjaśnienie).
- Nie zmieniamy kursora myszy nad jednostką.
- Nie zmieniamy zasad ruchu. Punkty liczą się tak jak dziś, zmienia się tylko napis w karcie.
- Bonus koszarowy (+1) nie wchodzi do licznika ruchu, bo i tak nie da się go wydać na ruch.
- Gdy realtime nie przyśle stanu w pokoju `finished` (za duży), przegrany online dostaje ekran końca
  bez animacji, tak jak dziś. Nie dociągamy stanu osobno.

## Implementation Approach

Cztery fazy, każda zamknięta w 1–3 plikach. Kolejność od najprostszej:

1. licznik ruchu (logika w `rules.js` + test),
2. dymki,
3. uniesienie,
4. opóźniony koniec gry.

Logikę liczb wkładamy do `rules.js` jako małą „czystą” funkcję, którą sprawdza test w Node.
Wszystko, co rysuje albo dotyka strony, zostaje w `ui-panel.js` / `game.js` / `online.js`.

## Critical Implementation Details

- **Opóźniony koniec – anulowanie.**
  - Oczekujący koniec gry trzeba skasować przy każdym `goToScreen` poza `"game"` i przy starcie nowej gry.
  - Inaczej gracz, który kliknie MENU w trakcie pauzy, dostanie ekran zwycięstwa nad menu.
  - Online: od chwili decyzji (`online.ended = true`) nie mogą iść żadne zapisy do bazy (zegar tury,
    ponowne wysyłanie). Obiekt `online` zostaje jednak do przełączenia ekranu, bo bez niego pasek
    i panel zachowywałyby się jak w grze lokalnej.
- **Uniesienie a dotyk.** `touchTap` ustawia `mouse.x/y`, więc warunek „jest myszka” to `!usingTouch`,
  a nie samo `mouse.x >= 0`.

## Phase 1: Licznik ruchu „zostało/razem (+punkty)”

### Overview

Karta jednostki pokazuje darmowe kroki jako „zostało/razem” i osobno, w nawiasie, punkty budowy,
które można dołożyć do ruchu.

### Changes Required:

#### 1. Liczby do licznika

**File**: `rules.js` (sekcja RUCH ODDZIAŁÓW, obok `getSquadOfUnit`)

**Intent**: Jedna funkcja zwraca trzy liczby do licznika ruchu, żeby `ui-panel.js` nie liczył zasad sam
i żeby dało się to sprawdzić testem.

**Contract**: `getMoveCounter(game, unit)` zwraca `null` (gdy `getSquadOfUnit` zwraca `null`) albo
`{ left, total, extra, unlimited }`:
- `left` = `squad.minFree`,
- `total` = `movePointsFor(game, unit.owner)`,
- `extra` = `game.buildPoints`,
- `unlimited` = `left >= UNLIMITED_STEPS`.

#### 2. Napis w karcie

**File**: `ui-panel.js` (`unitCardHtml`, ok. linii 365-374; ewentualnie `statHtml`)

**Intent**: Pole „Ruch” pokazuje `left/total`, a obok mniejszym drukiem `(+extra)`.
- Żaba bez ograniczeń: samo `∞`, bez nawiasu.
- `null`: `-`.

**Contract**: Napis `(+extra)` jest zawsze, także `(+0)`, bo wtedy widać, że dalej się nie pójdzie.
Mniejszy druk to osobny element w `<b>` albo obok niego (np. `<small class="stat-extra">`), ze stylem
w `style.css`. Cztery pola statystyk muszą się dalej mieścić w rzędzie na telefonie.

#### 3. Test

**File**: `tests/run-tests.js`

**Intent**: Sprawdzić liczby licznika w typowych sytuacjach.

**Contract**: Przypadki:
- świeża jednostka → 5/5 (+8),
- po ruchu o 2 → 3/5,
- po postawieniu budynku `extra` maleje, a `left` się nie zmienia,
- Pancerz łuskowy → `total` 7,
- oddział z dwóch jednostek o różnych krokach → `left` = mniejszy,
- żaba → `unlimited`,
- nowa jednostka → `null`.

### Success Criteria:

#### Automated Verification:

- Testy przechodzą: `node tests/run-tests.js`
- Nowe testy `getMoveCounter` są na liście ✅

#### Manual Verification:

- W grze karta jednostki pokazuje 5/5 (+8). Po ruchu o 2 pola pokazuje 3/5 (+8).
  Po postawieniu budynku za 4 pokazuje 3/5 (+4).
- Na telefonie (Live Preview węższe niż 720 px albo `?dotyk=1`) cztery statystyki mieszczą się w rzędzie.

**Implementation Note**: Po fazie zatrzymaj się na ręczne sprawdzenie, potem commit.

---

## Phase 2: Dymki w pasku u góry (stuknięcie / kliknięcie)

### Overview

Stuknięcie w element paska z podpowiedzią pokazuje dymek z jej tekstem. Teksty stają się
krótkimi wyjaśnieniami, a tura, gracz i zegar dostają swoje.

### Changes Required:

#### 1. Teksty podpowiedzi

**File**: `ui-panel.js` (`renderHud`), `index.html` (pasek `.hud`)

**Intent**: Każdy ważny element paska ma `title` z krótkim wyjaśnieniem. Liczby w tekście odświeżają się
razem z paskiem.

**Contract**: Atrybut `title` ustawiany tylko, gdy tekst się zmienił (jak `setText`). Teksty (do dopracowania
przy implementacji, krótko i po polsku):
- tura: „Tura 3”,
- gracz: „Teraz gra: Czerwony”,
- zegar: „Czas na turę – gdy minie, tura skończy się sama”,
- punkty: „Punkty budowy: 8 – na budynki, jednostki i ruch dalej niż darmowe kroki”,
- bonus: „+1 punkt tylko na koszary”,
- era: „Era feudalna (2 z 4)”,
- kwadracik gracza: „Niebieski” / „Czerwony – gra teraz” / „Zielony – odpadł”.

#### 2. Dymek

**File**: `ui-panel.js` (słuchacz kliknięć ekranu gry), `index.html` (jeden element dymku),
`style.css` (wygląd dymku)

**Intent**: Kliknięcie lub stuknięcie w element paska z `title`, który nie jest przyciskiem
(`[data-act]`), pokazuje pod nim dymek z tym tekstem.
- Dymek znika po ~3 s albo przy kliknięciu w cokolwiek innego.
- Ponowne stuknięcie w ten sam element pokazuje go od nowa.

**Contract**: Szukamy `event.target.closest(".hud [title]")`. Bonus leży w środku chipa punktów,
więc `closest` znajdzie najbliższy, czyli bonus.
- Dymek: `position: fixed`, ustawiony pod elementem (`getBoundingClientRect`) i przesunięty tak,
  żeby nie wychodził poza ekran.
- Wygląd pasuje do `board-toast` (ciemne tło, jasny tekst albo odwrotnie wg motywu `style.css`).
- Dymek nie łapie kliknięć (`pointer-events: none`).
- Czas pokazania: stała `HUD_TIP_MS = 3000`.

### Success Criteria:

#### Automated Verification:

- Testy przechodzą: `node tests/run-tests.js`

#### Manual Verification:

- Na telefonie (Live Preview < 720 px, tryb dotykowy w narzędziach przeglądarki) stuknięcie w punkty,
  romby ery, turę i kółko gracza pokazuje dymek z wyjaśnieniem. Dymek znika po ~3 s.
- Stuknięcie w bonus +1 pokazuje tekst bonusu, a nie punktów.
- Dymek przy prawej krawędzi (era) nie wychodzi poza ekran.
- Na komputerze najechanie myszką dalej pokazuje `title`, a kliknięcie pokazuje dymek.
- Przyciski paska (MENU, czat, dźwięki) działają jak wcześniej i nie pokazują dymku.

**Implementation Note**: Po fazie zatrzymaj się na ręczne sprawdzenie, potem commit.

---

## Phase 3: Rozjaśnienie pod myszką i karta wroga

> **Zmiana po testach (TATA, 2026-12-02):** pierwsza wersja (jednostka unosiła się z cieniem) się nie spodobała.
> Zamiast niej: (1) lekkie rozjaśnienie obiektu pod myszką, także budynków; (2) kliknięcie wroga w swojej
> turze pokazuje w panelu jego kartę („Jednostka gracza Niebieski”) – wcześniej kliknięcie wroga nic nie robiło.

### Overview

Na komputerze obiekt pod kursorem (jednostka albo budynek, mój albo wroga) robi się jaśniejszy.
Kliknięcie wroga pokazuje jego statystyki w panelu i żółtą ramkę wokół niego.

### Changes Required:

#### 1. Co jest pod myszką

**File**: `game.js` (obok `drawObjects`)

**Intent**: Mała funkcja zwraca obiekt pod myszką albo `null`.

**Contract**: `getHoveredObject()` zwraca `null`, gdy:
- `usingTouch` jest włączone,
- myszki nie ma na planszy,
- trwa stawianie (`action`) albo ciągniemy ramkę (`isDragging`),
- widać baner tury,
- gra jest skończona.

W pozostałych przypadkach zwraca obiekt z kratki pod myszką.

#### 2. Rozjaśnienie

**File**: `game.js` (`drawObjects`, `drawUnit`, `drawBuilding`)

**Intent**: `drawUnit(unit, lighten)` i `drawBuilding(building, lighten)` przy `lighten` mieszają kolor gracza
mocniej z białym (`lightColor`). Czarne linie zostają, więc kształt dalej widać.

**Contract**: Stałe w game.js:
- `UNIT_COLOR_KEEP` = 0.45 (jak dotąd),
- `UNIT_HOVER_COLOR_KEEP` = 0.25,
- `BUILDING_HOVER_COLOR_KEEP` = 0.6.

Wywołania bez drugiego argumentu (animacje) rysują normalnie.

#### 3. Kliknięcie wroga = podgląd

**File**: `game.js` (`clickBoard`, `clearSelection`, `drawObjects`), `ui-panel.js` (`panelHtml`, `opponentPanelHtml`)

**Intent**: W swojej turze kliknięcie wroga (poza atakiem w zasięgu) ustawia `inspectedId` (online.js),
tak jak w turze przeciwnika. Panel pokazuje kartę i przycisk Zamknij. Na planszy obiekt ma żółtą ramkę.

**Contract**:
- Wspólna funkcja `inspectedCardHtml(obj)` dla mojej tury i tury przeciwnika.
- Nadtytuł karty: „Jednostka gracza <kolor>” / „Budynek gracza <kolor>”.
- `clearSelection` czyści `inspectedId`.

### Success Criteria:

#### Automated Verification:

- Testy przechodzą: `node tests/run-tests.js`

#### Manual Verification:

- Najechanie myszką na moją jednostkę, jednostkę wroga i budynek: obiekt się rozjaśnia, po zjechaniu wraca.
- Przy stawianiu budynku/jednostki i przy ciągnięciu ramki nic się nie rozjaśnia.
- Na telefonie (albo z `?dotyk=1`) stuknięcie nie zostawia rozjaśnienia.
- Kliknięcie jednostki i budynku wroga w swojej turze: karta „Jednostka/Budynek gracza X” z życiem
  (i atakiem, jeśli walczy), żółta ramka na planszy. Zamknij wraca do listy budowy.
- Atak wybraną jednostką na wroga w zasięgu dalej działa (karta się nie pokazuje zamiast ataku).

**Implementation Note**: Po fazie zatrzymaj się na ręczne sprawdzenie, potem commit.

---

## Phase 4: Ekran końca gry po animacji ostatniego ciosu

### Overview

Zamiast przełączać ekran od razu, gra czeka, aż animacja ostatniego ciosu się skończy (plus ~0,4 s),
i dopiero wtedy pokazuje zwycięstwo albo koniec gry online. W tym czasie plansza nie reaguje.

### Changes Required:

#### 1. Wspólne „pokaż koniec po animacji”

**File**: `game.js`

**Intent**: Jedno miejsce, które czeka na koniec animacji i potem pokazuje ekran końca.
Używa go gracz, bot i gra przez internet.

**Contract**:
- `showEndAfterFight(show)`: zapamiętuje funkcję `show` i chwilę startu.
- `gameLoop` (albo `drawGameScreen`) co klatkę sprawdza, czy `!isAttackAnimating()` i minęło
  `END_PAUSE_MS` (≈400) od końca walki. Wtedy woła `show()` jeden raz.
- Bezpiecznik: najpóźniej po `END_MAX_WAIT_MS` (≈3000) od startu.
- Oczekujący koniec kasują: `goToScreen` na ekran inny niż `"game"` i start nowej gry
  (patrz Critical Implementation Details).

#### 2. Gracz i bot

**File**: `game.js` (`attackTarget` ok. 714, `runBotStep` ok. 521)

**Intent**: Zamiast `goToScreen("victory")` wołamy `showEndAfterFight(() => goToScreen("victory"))`.

**Contract**: Bot po wygranej dalej nie gra (`isBotTurnNow` sprawdza już `game.winner === null`).

#### 3. Blokada w trakcie pauzy

**File**: `game.js` (`clickBoard`, `finishTurn`, `goToNextEra`), `ui-panel.js` (`renderActions`)

**Intent**: Gdy `game.winner !== null`, klik w planszę, koniec tury i nowa era nic nie robią.
Przycisk KONIEC TURY jest wyłączony, a NASTĘPNA ERA schowana. MENU działa.

**Contract**: Strażnik `game.winner !== null` na początku tych funkcji.

#### 4. Internet – oba końce

**File**: `online.js` (`receiveRoom` ok. 376, `showOnlineEnd` ok. 592)

**Intent**:
- Przegrany: gdy przychodzi pokój `finished` z powodem `win`, w którym wygrał przeciwnik
  (`room.winner_slot !== online.mySlot`) i który ma `state` nowszy niż nasz (`room.version > online.version`),
  najpierw nakładamy ten stan (`applyRemoteState`). Zwycięzcy nie nakładamy (to echo jego własnego stanu). Wtedy pokazuje się
  animacja ciosu przeciwnika, a dopiero potem ekran końca po animacji.
- Zwycięzca: ekran końca też czeka na koniec swojej animacji.

**Contract**: `showOnlineEnd(room)`:
- od razu: `online.ended = true` i zapisanie `onlineResult`;
- od razu: zatrzymanie zegara i nasłuchu (`stopOnlineTick`, `unwatchRoom`), żeby nic więcej nie szło do bazy
  i nie przychodziło;
- dopiero w `showEndAfterFight`: `leaveOnlineGame()`, `goToScreen("onlineEnd")` i pobranie profilu
  (ranking).
- Poddanie się i walkower: brak animacji, więc koniec pokaże się po krótkiej pauzie.
- Powrót do skończonej gry po odświeżeniu (`online.js:279`): bez stanu do nałożenia, od razu ekran końca,
  bo `isAttackAnimating()` jest `false`.

### Success Criteria:

#### Automated Verification:

- Testy przechodzą: `node tests/run-tests.js`
- Test w Node: oczekujący koniec nie wywołuje `show`, dopóki `isAttackAnimating()` jest `true`,
  a wywołuje go raz po pauzie. Ten test tylko wtedy, gdy funkcję da się wydzielić bez DOM,
  np. do `animations.js`; jeśli nie – pomijamy go i zostaje ręczne sprawdzenie.

#### Manual Verification:

- EDYTOR, 2 graczy: ostatni cios (np. w ratusz) pokazuje całą animację. Ekran zwycięstwa i fanfara
  przychodzą ~0,5 s po zniknięciu celu.
- W czasie pauzy klik w planszę i KONIEC TURY nic nie robią. MENU wraca do menu i ekran zwycięstwa
  się już nie pokazuje.
- 1 VS BOT: gdy bot wygrywa, widać jego ostatni cios, potem ekran końca.
- Online (dwa okna przeglądarki): zwycięzca widzi swój cios, a przegrany widzi cios przeciwnika.
  Dopiero potem obaj widzą ekran końca z rankingiem.
- Online: PODDAJ SIĘ dalej kończy grę od razu (po krótkiej pauzie).

**Implementation Note**: Po fazie zatrzymaj się na ręczne sprawdzenie, potem commit.

---

## Testing Strategy

### Unit Tests:

- `getMoveCounter`: przypadki z fazy 1.
- (Opcjonalnie) opóźniony koniec gry, jeśli logika czekania da się wydzielić bez DOM.

### Integration Tests:

- Brak (projekt nie ma testów przeglądarkowych). Zrzuty `tests/zrzuty.sh` mogą pokazać kartę jednostki
  (`?ekran=gra&zaznacz=jednostka`) na komputerze i telefonie.

### Manual Testing Steps:

1. `?ekran=gra&zaznacz=jednostka`: licznik 5/5 (+8). Rusz się o 2 → 3/5 (+8). Postaw budynek → nawias maleje.
2. Telefon (< 720 px): stuknij punkty, romby ery, turę → dymki. Bonus +1 → jego tekst.
3. Komputer: najedź na swoją jednostkę i na wroga → uniesienie z cieniem. Stawianie i ramka → bez uniesienia.
4. EDYTOR: zniszcz ostatni ratusz wroga → animacja, potem zwycięstwo. Powtórz i kliknij MENU w trakcie pauzy.
5. 1 VS BOT: daj się pokonać → ostatni cios bota widać.
6. Online w dwóch oknach: wygrana jednego → oba widzą cios, potem ekran końca.

## Performance Considerations

- `getHoveredUnit` i `getObjectAt` raz na klatkę – pomijalne.
- `title` ustawiamy tylko przy zmianie tekstu, żeby nie dotykać strony co klatkę.

## Migration Notes

Brak – stan gry w bazie się nie zmienia (licznik liczy się z pól, które już są).

## References

- Lista zadań: `context/foundation/do-zrobienia.md` punkt 8
- Animacje ataku: `context/changes/animacje-i-dzwieki/plan.md`, `animations.js:128-178`
- Pasek i panel: `ui-panel.js:219-267`, `ui-panel.js:344-377`
- Ruch: `rules.js:595-616`, `rules.js:900-913`
- Koniec online: `online.js:376-380`, `online.js:592-610`, `supabase/02-mecze-i-ranking.sql` (`save_state`, `finish_room`)

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Licznik ruchu „zostało/razem (+punkty)”

#### Automated

- [x] 1.1 Testy przechodzą: `node tests/run-tests.js` — 1857a41
- [x] 1.2 Nowe testy `getMoveCounter` są na liście ✅ — 1857a41

#### Manual

- [x] 1.3 W grze karta jednostki pokazuje 5/5 (+8); po ruchu o 2 → 3/5 (+8); po budynku za 4 → 3/5 (+4) — 1857a41
- [x] 1.4 Na telefonie cztery statystyki mieszczą się w rzędzie — 1857a41

### Phase 2: Dymki w pasku u góry (stuknięcie / kliknięcie)

#### Automated

- [x] 2.1 Testy przechodzą: `node tests/run-tests.js` — fbe315b

#### Manual

- [x] 2.2 Na telefonie stuknięcie w punkty, romby ery, turę i kółko gracza pokazuje dymek; znika po ~3 s — fbe315b
- [x] 2.3 Stuknięcie w bonus +1 pokazuje tekst bonusu — fbe315b
- [x] 2.4 Dymek przy prawej krawędzi nie wychodzi poza ekran — fbe315b
- [x] 2.5 Na komputerze najechanie pokazuje `title`, kliknięcie pokazuje dymek — fbe315b
- [x] 2.6 Przyciski paska działają jak wcześniej, bez dymku — fbe315b

### Phase 3: Rozjaśnienie pod myszką i karta wroga

#### Automated

- [x] 3.1 Testy przechodzą: `node tests/run-tests.js` — 78a33ae

#### Manual

- [x] 3.2 Moja jednostka, wróg i budynek rozjaśniają się pod myszką, po zjechaniu wracają — 78a33ae
- [x] 3.3 Przy stawianiu i ciągnięciu ramki nic się nie rozjaśnia — 78a33ae
- [x] 3.4 Na telefonie stuknięcie nie zostawia rozjaśnienia — 78a33ae
- [x] 3.5 Klik we wroga (jednostka i budynek): karta „… gracza X”, żółta ramka, Zamknij wraca do budowy — 78a33ae
- [x] 3.6 Atak na wroga w zasięgu działa jak wcześniej — 78a33ae

### Phase 4: Ekran końca gry po animacji ostatniego ciosu

#### Automated

- [x] 4.1 Testy przechodzą: `node tests/run-tests.js` — df6457a
- [x] 4.2 (Opcjonalnie) test oczekującego końca gry w Node — df6457a

#### Manual

- [x] 4.3 EDYTOR: widać cały ostatni cios, potem zwycięstwo i fanfara — df6457a
- [x] 4.4 W pauzie plansza i KONIEC TURY nie działają; MENU wraca do menu bez ekranu zwycięstwa — df6457a
- [x] 4.5 1 VS BOT: widać ostatni cios bota, potem ekran końca — df6457a
- [x] 4.6 Online: obaj gracze widzą ostatni cios, potem ekran końca z rankingiem
- [x] 4.7 Online: PODDAJ SIĘ dalej kończy grę (po krótkiej pauzie)
