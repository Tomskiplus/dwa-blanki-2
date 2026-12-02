# Animacje ataku, ruch ilustracji, dźwięki i muzyka – plan

## Overview

Gra „ożywa”: każdy atak ma krótką animację (machnięcie mieczem, strzała, kula armatnia…), trafiona
jednostka mruga, a pokonana powoli znika – u siebie, z botem i u przeciwnika przez internet.
Do tego dźwięki (osobne przy zaznaczaniu różnych rodzajów jednostek, ataki, zmiana tury) i muzyka
zmieniająca się z erą, z dwoma przyciskami wyciszania. Ilustracje w powiększeniu delikatnie się ruszają
(oddech, flagi i peleryny na wietrze). Wszystko zrobione **w kodzie** – bez plików dźwiękowych,
bez wideo, bez nowych serwisów (decyzje TATY 2026-12-02).

## Current State Analysis

- Jedyna animacja ataku to język żaby: `startTongueAttack` / `drawTongueAttacks` (`game.js` ~1410–1490).
  Lista trwających animacji, rysowana co klatkę w `drawGameScreen` (`game.js:1492`), z „duchem”
  zniszczonego celu – bo `attack()` w `rules.js:804` usuwa obiekt z `game.objects` od razu.
- Ataki są w trzech miejscach: klik gracza `attackTarget` (`game.js` ~680), krok bota `runBotStep`
  (`game.js:484`, wywołanie animacji żaby ~505), przeciwnik online – przychodzi **cały stan gry**
  po każdej jego akcji (`afterAction` → `sendMyState`), podmieniany w `applyRemoteState` (`game.js:535`),
  który już porównuje `previous` z nowym stanem (np. zmiana ery).
- Bot robi krok co `BOT_STEP_MS` = 500 ms, po 20 krokach co 150 ms (`game.js:28-30`, `botStepDelay`);
  `isBotTurnNow()` (`game.js:473`) decyduje, czy bot może grać.
- Zaznaczenie: `selectUnit` (`game.js` ~600) i klik budynku (`game.js` ~845). Koniec tury: `finishTurn`,
  `goToNextEra`; zmiana tury online w `applyRemoteState`.
- Powiększony obrazek: `openArt` (`ui-panel.js`), `<img class="art art-painted">` w `#artview-art`
  (`.art-big`, `style.css` ~791). 64 ilustracje 512×512 `.webp`.
- Ustawienia w `localStorage` już są (kraj online, podpowiedź strzałek) – ten sam wzorzec dla wyciszenia.
- Przy `prefers-reduced-motion` CSS wyłącza animacje (`style.css` ~903).
- Testy: `node tests/run-tests.js` ładuje tylko pliki bez DOM (`data.js`, `rules.js`, `bot.js`, …).
- Dźwięku w grze nie ma wcale.

## Desired End State

- Każdy atak (gracz, bot, przeciwnik online) pokazuje animację dopasowaną do atakującego, trafiony
  mruga ~0,5 s, pokonany blednie ~0,8 s. Bot robi następny krok dopiero po animacji; gracz nigdy
  nie jest blokowany.
- Dźwięki: atak i trafienie wg stylu, zniszczenie, „głos” przy zaznaczeniu wg rodzaju jednostki/budynku,
  stawianie, rekrutacja, ruch, błąd, zmiana tury, nowa era, zwycięstwo.
- Muzyka: motyw w menu i osobny motyw dla każdej ery, cicho, w pętli, płynne przejście.
- Dwa przyciski (muzyka / dźwięki) w pasku gry i na ekranie tytułowym; domyślnie włączone;
  zapamiętane w przeglądarce; dźwięk rusza po pierwszym kliknięciu.
- Powiększona ilustracja „oddycha”, a zaznaczone miejsca (flagi, peleryny, pióra, ogień) falują;
  przy „ogranicz ruch” obrazek stoi.

### Key Discoveries:

- Wzorzec animacji z duchem: `game.js` ~1390–1490 (do przeniesienia i uogólnienia).
- `applyRemoteState` ma `previous` i `game` – idealne miejsce na wykrycie ataków online (`game.js:535`).
- `endTurn` zeruje `attacksUsed`, więc atak w tym samym stanie co koniec tury da się pokazać tylko
  jako błysk/znikanie (bez pocisku) – akceptowane.
- Tajne jednostki: jeż ma `attacksPerTurn: 15`, kot `range: 999`, żaba `tongueAttack`.

## What We're NOT Doing

- Żadnych plików audio/wideo, bibliotek ani serwisów (ElevenLabs, Sora itp.).
- Osobnego dźwięku dla każdej z 51 jednostek – tylko wg rodzaju + specjalne (kot, żaba, jeż);
  ulepszona wersja = ten sam dźwięk, wyżej/mocniej.
- Animacji ruchu jednostek po planszy (przesuwanie dalej „skacze”) i animacji stawiania budynków.
- Ruchu ilustracji w małych ramkach w panelu i w galerii – tylko w powiększeniu.
- Suwaków głośności (tylko włącz/wyłącz).
- Zmian w zasadach gry: animacje to wyłącznie obrazek, obrażenia liczy `attack()` od razu.
- Fazy 6 z `nowy-wyglad-ui` (ekrany online w HTML) – osobna zmiana.

## Implementation Approach

Trzy nowe pliki, każdy jeden „klocek”:
- `animations.js` – style ataku, lista trwających efektów, rysowanie, wykrywanie ataków ze stanów.
  Dane i funkcje czyste (bez DOM na starcie pliku), żeby testy w Node mogły go załadować.
- `sound.js` – silnik Web Audio (syntezowane dźwięki), mapa „co brzmi jak”, sekwencer muzyki,
  ustawienia wyciszenia. Mapa dźwięków czysta i testowalna; `AudioContext` tworzony dopiero po
  pierwszym kliknięciu.
- `art-motion.js` – dane „gdzie wieje wiatr” dla każdej ilustracji + rysowanie powiększenia na canvasie.

Podpinamy je cienkimi wywołaniami w istniejących miejscach (`attackTarget`, `runBotStep`,
`applyRemoteState`, `selectUnit`, `finishTurn`, `openArt` …), żeby `game.js` nie puchł.

## Critical Implementation Details

- **Kolejność przy ataku:** `attack()` usuwa zniszczony obiekt od razu, więc efekt musi dostać kopię
  celu (duch) i środek atakującego **przed** kolejnym rysowaniem; trafienie/znikanie zaczyna się
  w chwili, gdy pocisk dolatuje (nie na starcie).
- **Duch a kolor właściciela:** duch rysowany przez `drawUnit`/`drawBuilding` – gracz-właściciel
  musi dalej istnieć w `game.players` (istnieje, gracze nie są usuwani), więc kopia obiektu wystarczy.
- **Autoplay:** przeglądarki blokują dźwięk do pierwszego gestu – `AudioContext` tworzymy/wznawiamy
  w pierwszym `pointerdown`/`keydown`; do tego czasu `playSound` po cichu nic nie robi.
- **Muzyka a czas:** nuty planujemy z wyprzedzeniem na zegarze `AudioContext.currentTime`
  (look-ahead ~0,2 s, timer co ~50 ms), nie `setTimeout` na każdą nutę – inaczej rytm się rozjeżdża,
  gdy karta jest w tle.
- **Online – echo i stare stany:** wykrywamy ataki tylko, gdy `applyRemoteState` naprawdę podmienia
  stan z tej samej gry (jest `previous`, ekran gry). Własne echo jest już odrzucane w `receiveRoom`.
- **Wydajność canvasu ilustracji:** animacja powiększenia działa tylko, gdy okno jest otwarte
  (`requestAnimationFrame` startuje w `openArt`, staje przy zamknięciu).

## Phase 1: Animacje ataku (u siebie i z botem)

### Overview

Każdy atak ma animację wg stylu atakującego, trafiony mruga, pokonany blednie. Język żaby staje się
jednym ze stylów. Bot czeka na koniec animacji.

### Changes Required:

#### 1. Nowy plik `animations.js`

**File**: `animations.js` (nowy), `index.html` (skrypt po `drawings.js`, przed `game.js`)

**Intent**: Jedno miejsce na wszystkie efekty walki: mapa stylów, start efektu, rysowanie co klatkę.

**Contract**:
- `ATTACK_STYLES`: klucz jednostki/budynku → styl. Style i przydział:
  - `sword` (machnięcie łukiem ostrza nad atakującym w stronę celu): piechur, piechurUlepszony,
    chlopUlepszony, kawaleria1, kawaleria2, ciezkaKawaleria, paladyn, ulepszonyPaladyn, opancerzonyPaladyn;
  - `thrust` (grot wysuwa się od atakującego do celu i wraca – działa też na zasięg > 1): wlocznik,
    pikinier, halabardnik, podwojnyHalabardnik, ulepszonyPodwHalabardnik, ulan, ulanZPancerzem,
    wojownikOrlow, eWojownikOrlow, eWojownikOrlowUl;
  - `arrow` (strzała po łuku): lucznik, wyszkolonyLucznik, lucznikKompozytowy, ulepszonyLucznikKomp,
    superLucznik, ulepszonySuperLucznik, kawaleriaZLukiem, kawaleriaZLukiem2, ulepszonaKawaleriaZLukiem2,
    zwiadowca, slon, slonOpancerzony, ulepszonySlonOpanc, mamut, wiezaDrewniana, wiezaKamienna, zamek;
  - `javelin`: oszczepnik, eOszczepnik; `fireJavelin`: plonacyOszczepnik;
  - `bolt` (bełt balisty, prosto i szybko): skorpion, ulepszonySkorpion, slonZBalista;
  - `cannon` (kula + dymek przy lufie + mały wybuch): miniArmatka, ulepszonaMiniArmatka, armatkaTurbo,
    ulepszonaArmatkaTurbo, bombarda;
  - `shuriken` (wirująca gwiazdka): shurikeniarz;
  - `charge` (atakujący „podskakuje” w stronę celu i wraca): slonTrykacz, slonZTaranem;
  - `tongue` (obecny język żaby, przeniesiony): zaba; `bullets` (seria małych kropek): kotAk;
    `spikes` (kolce wystrzeliwują z jeża): jez.
- `startAttackEffect(attacker, target, destroyed)` – zapamiętuje środki pól, kopię celu (duch, gdy
  zniszczony) i czas startu; czas trwania wg stylu (≈ 300–600 ms do trafienia).
- Po trafieniu: `hit` – cel mruga (białe/jasne nałożenie na jego kształt) ~500 ms; gdy `destroyed`:
  `fade` – duch rysowany z malejącą przezroczystością ~800 ms.
- `drawAttackEffects()` – woła `drawGameScreen` w miejscu `drawTongueAttacks()`.
- `isAttackAnimating()` – czy jakiś efekt (pocisk/trafienie/znikanie) jeszcze trwa.
- Kod języka żaby przeniesiony tutaj jako styl `tongue` (wygląd bez zmian).

#### 2. Podpięcie w `game.js`

**File**: `game.js`

**Intent**: Każdy udany atak gracza i bota startuje efekt; bot czeka na koniec animacji.

**Contract**:
- `attackTarget` i gałąź ataku w `runBotStep`: `startAttackEffect(...)` zamiast warunkowego
  `startTongueAttack`.
- `isBotTurnNow()` (albo `runBotStep`) zwraca „jeszcze nie”, gdy `isAttackAnimating()`; zegar bota
  liczy opóźnienie od końca animacji (żeby po animacji nie było od razu kolejnego kroku bez przerwy).
- Usunięte: `startTongueAttack`, `drawTongueAttacks`, `tongueAttacks`, `TONGUE_*` (przeniesione).

#### 3. Testy

**File**: `tests/run-tests.js`

**Intent**: Żadna walcząca jednostka ani budynek nie zostanie bez animacji (np. po dodaniu nowej jednostki).

**Contract**: ładuje `animations.js`; test: każdy `UNIT_TYPES` z `attack > 0` i każdy budynek, który
może atakować (`canFight` / dane wież i zamku), ma wpis w `ATTACK_STYLES` ze znanym stylem.

### Success Criteria:

#### Automated Verification:

- Testy przechodzą: `node tests/run-tests.js` (w tym nowy test pokrycia stylów)
- Zrzut `bash tests/zrzuty.sh` nie pokazuje zmian w wyglądzie planszy bez ataku

#### Manual Verification:

- EDYTOR: miecz, włócznia, łucznik, oszczepnik, armatka, słoń z taranem, wieża – każdy atak ma swoją animację, trafiony mruga, pokonany blednie
- Żaba dalej wali językiem; jeż i kot z kodów mają swoje efekty
- 1 VS BOT: ataki bota widać jeden po drugim, bot nie przyspiesza „przez” animacje
- Szybkie klikanie kilku ataków pod rząd nic nie blokuje i nie psuje rysowania

**Implementation Note**: Po fazie i automatycznej weryfikacji – pauza na ręczne sprawdzenie przez TATĘ.

---

## Phase 2: Animacje ataków przeciwnika online

### Overview

Gdy przychodzi nowy stan od przeciwnika, wykrywamy jego ataki z porównania i odtwarzamy te same efekty.

### Changes Required:

#### 1. Wykrywanie ataków

**File**: `animations.js`

**Intent**: Czysta funkcja zamieniająca „przed” i „po” na listę ataków do pokazania.

**Contract**: `detectRemoteAttacks(previousGame, nextGame)` → `[{ attacker | null, target, destroyed }]`:
- cel = obiekt z `previous`, któremu spadło `hp` albo którego nie ma w `next`;
- atakujący = obiekt, któremu wzrosło `attacksUsed`, a cel jest w jego zasięgu (najbliższy, gdy kilku);
  jeden atakujący może trafić kilka celów tylko, jeśli `attacksUsed` wzrosło o tyle razy;
- brak dopasowania → `attacker: null` (pokazujemy sam błysk / znikanie, bez pocisku).
- Kopie obiektów pochodzą z `previous` (cel zniszczony = duch).

#### 2. Podpięcie

**File**: `game.js` (`applyRemoteState`)

**Intent**: Po podmianie stanu (gdy jesteśmy już na ekranie gry) startujemy efekty dla wykrytych ataków.

**Contract**: dla każdego wyniku `startAttackEffect(attacker, target, destroyed)`; gdy `attacker === null`
– wariant „tylko trafienie” (`startHitEffect(target, destroyed)`).

#### 3. Testy

**File**: `tests/run-tests.js`

**Contract**: przypadki: (a) jeden atak bez zniszczenia, (b) atak ze zniszczeniem, (c) dwa ataki dwóch
różnych atakujących w jednym stanie, (d) ruch bez ataku → pusta lista, (e) atak w stanie po końcu tury
(`attacksUsed` wyzerowane) → `attacker: null`.

### Success Criteria:

#### Automated Verification:

- Testy przechodzą: `node tests/run-tests.js` (5 nowych przypadków `detectRemoteAttacks`)

#### Manual Verification:

- Online (2 przeglądarki): atak przeciwnika widać z pociskiem, trafiony mruga, pokonany blednie
- Własne ataki online nie animują się podwójnie (echo z bazy)

**Implementation Note**: pauza na ręczne sprawdzenie online.

---

## Phase 3: Dźwięki i przyciski wyciszania

### Overview

Silnik dźwięku w Web Audio, wszystkie efekty i „głosy” przy zaznaczeniu, przyciski muzyka/dźwięki.

### Changes Required:

#### 1. Nowy plik `sound.js`

**File**: `sound.js` (nowy), `index.html` (skrypt przed `game.js`)

**Intent**: Jeden klocek odpowiedzialny za każdy dźwięk; reszta gry woła tylko `playSound(nazwa)`.

**Contract**:
- `playSound(name, options)` – nazwy: `swing`, `thrust`, `bow`, `javelin`, `bolt`, `cannon`, `shuriken`,
  `charge`, `tongue`, `bullets`, `spikes`, `hit`, `destroyUnit`, `destroyBuilding`, `place`, `recruit`,
  `move`, `error`, `turn`, `era`, `victory`, `click`. `options.pitch` – wyżej dla ulepszonych.
- `SELECT_SOUNDS`: klucz jednostki/budynku → kategoria głosu: `peasant`, `foot`, `spear`, `eagle`,
  `archer`, `javelin`, `horse`, `elephant`, `mammoth`, `machine`, `ninja`, `cat`, `frog`, `hedgehog`;
  budynki: `townhall` (dzwon), `barracks` (bęben), `range` (cięciwa), `stable` (rżenie), `university`
  (dzwonki), `wall` (stuk w kamień/drewno), `tower` (róg), `castle` (fanfara), `house` (drzwi).
  `UPGRADED_KEYS` (lub reguła po `era`/nazwie) → wyższy, mocniejszy wariant.
- `playSelectSound(kind, key)`.
- Ustawienia: `soundSettings = { music: true, effects: true }` w `localStorage` (klucz w stylu
  istniejących), `toggleEffects()`, `toggleMusic()`.
- Odblokowanie audio w pierwszym `pointerdown`/`keydown` (patrz Critical Implementation Details).
- Dźwięki syntezowane (oscylatory, szum przez filtry, obwiednie) – krótkie (< 1 s), cicho względem muzyki.

#### 2. Podpięcie zdarzeń

**File**: `game.js`, `animations.js`, `ui-panel.js`, `ui-menu.js`

**Intent**: Dźwięk w każdym ważnym momencie, bez dublowania.

**Contract**: atak – dźwięk stylu na starcie efektu (`startAttackEffect`), `hit` / `destroy*` w chwili
trafienia (dzięki temu działa też dla bota i online); zaznaczenie – `selectUnit` i klik własnego budynku;
`place` / `recruit` przy udanym postawieniu; `move` przy udanym ruchu; `error` przy `setMessage` z
niepustym tekstem w czasie gry; `turn` przy zmianie tury (`finishTurn`, zmiana `current` w
`applyRemoteState`, początek tury gracza z botem); `era` przy nowej erze; `victory` na ekranie zwycięstwa;
`click` na przyciskach menu.

#### 3. Przyciski wyciszania

**File**: `index.html`, `ui-panel.js`, `ui-menu.js`, `style.css`

**Intent**: Osobno muzyka i dźwięki, w pasku gry i na ekranie tytułowym.

**Contract**: dwa przyciski-ikonki (`data-act="toggle-music"`, `data-act="toggle-effects"`), stan widoczny
(`aria-pressed`, przekreślona ikonka). W pasku gry na telefonie mieszczą się bez wypychania punktów/ery
(sprawdzić na zrzucie 390×844).

#### 4. Testy

**File**: `tests/run-tests.js`

**Contract**: ładuje `sound.js` bez DOM/Audio (plik nie może tworzyć `AudioContext` przy ładowaniu);
test: każda jednostka i każdy budynek ma kategorię w `SELECT_SOUNDS`; każdy styl z `ATTACK_STYLES`
ma dźwięk.

### Success Criteria:

#### Automated Verification:

- Testy przechodzą: `node tests/run-tests.js` (pokrycie `SELECT_SOUNDS` i dźwięków stylów)
- Zrzuty `bash tests/zrzuty.sh`: przyciski wyciszania widoczne na tytule i w pasku gry (komputer i telefon), nic nie wychodzi poza pasek

#### Manual Verification:

- Zaznaczanie różnych jednostek i budynków brzmi różnie; ulepszone brzmią „mocniej”
- Ataki, trafienia, zniszczenie, stawianie, ruch, błąd, tura, era, zwycięstwo mają dźwięk; nic nie jest za głośne
- Przycisk dźwięków wycisza efekty; ustawienie zostaje po odświeżeniu strony
- Na telefonie dźwięk działa po pierwszym dotknięciu

**Implementation Note**: pauza na ręczne odsłuchanie.

---

## Phase 4: Muzyka

### Overview

Prosty sekwencer w Web Audio: motyw menu i cztery motywy er, cicho w pętli, płynne przejścia.

### Changes Required:

#### 1. Sekwencer i motywy

**File**: `sound.js`

**Intent**: Muzyka „średniowieczna” bez plików – melodie zapisane jako dane, grane syntezatorem.

**Contract**:
- `MUSIC_THEMES = { menu, era1, era2, era3, era4 }` – każdy: tempo, skala, instrumenty
  (np. lutnia = szarpana struna, flet = sinus z vibrato, bęben = szum), takty melodii i basu.
  Era 1 skromna (lutnia + bęben), z każdą erą bogatsza (flet, róg, mocniejszy bęben).
- `playMusic(themeName)` – płynne przejście (wyciszenie starego ~1 s, wejście nowego), pętla.
- Głośność muzyki niższa niż efektów.

#### 2. Podpięcie

**File**: `ui-menu.js`, `game.js`, `online.js`

**Intent**: Właściwy motyw na właściwym ekranie.

**Contract**: ekrany menu → `menu`; ekran gry → `era<N>` wg ery gracza, którego widok pokazujemy
(gracz w turze w EDYTORZE; ty – z botem i online); zmiana ery → nowy motyw; zwycięstwo → krótka fanfara
(`victory`) i powrót do `menu`. Przycisk muzyki zatrzymuje/wznawia.

### Success Criteria:

#### Automated Verification:

- Testy przechodzą: `node tests/run-tests.js`
- Test danych: każdy motyw z `MUSIC_THEMES` ma melodię i tempo > 0, nuty w znanej skali

#### Manual Verification:

- Menu i każda era brzmią inaczej; przejście przy zmianie ery jest płynne
- Muzyka nie „rozjeżdża się” po przełączeniu karty przeglądarki i powrocie
- Muzyka po 10 minutach gry nie męczy (cicha, w tle)

**Implementation Note**: pauza na ręczne odsłuchanie.

---

## Phase 5: Ruch ilustracji w powiększeniu

### Overview

Powiększony obrazek rysowany na canvasie: lekki „oddech” całości + falowanie zaznaczonych miejsc.

### Changes Required:

#### 1. Dane ruchu

**File**: `art-motion.js` (nowy), `index.html`

**Intent**: Dla każdej z 64 ilustracji – gdzie wieje wiatr i jak mocno.

**Contract**: `ART_MOTION = { <klucz>: { wind: [{ x, y, w, h, fixed: "left"|"right"|"top"|"bottom", strength }] } }`
w pikselach obrazka 512×512; `fixed` = która krawędź prostokąta jest przyczepiona (drzewce flagi,
ramiona dla peleryny), falowanie rośnie od niej. Obrazek bez wpisu = tylko oddech. Prostokąty wyznacza
Claude, oglądając każdą ilustrację.

#### 2. Rysowanie

**File**: `art-motion.js`, `ui-panel.js` (`openArt`, zamykanie), `style.css`

**Intent**: Żywy obraz tylko w powiększeniu, oszczędnie dla baterii.

**Contract**:
- Powiększenie z namalowaną ilustracją → `<canvas>` zamiast `<img>` (ten sam rozmiar i ramka).
- Oddech: skala ~1 → 1,01 i przesunięcie 1–2 px w górę, okres ~4 s, punkt zaczepienia na dole.
- Wiatr: prostokąt kopiowany paskami (kolumnami dla flagi przyczepionej z boku, wierszami dla peleryny
  przyczepionej u góry) przesuniętymi o sinus zależny od odległości od przyczepionej krawędzi.
- `requestAnimationFrame` tylko, gdy okno jest otwarte. Przy `prefers-reduced-motion` – zwykły obrazek.

#### 3. Testy

**File**: `tests/run-tests.js`

**Contract**: każdy wpis w `ART_MOTION` dotyczy istniejącej ilustracji z `ART_FILES`, prostokąty mieszczą
się w 512×512, `fixed` ma dozwoloną wartość.

### Success Criteria:

#### Automated Verification:

- Testy przechodzą: `node tests/run-tests.js` (walidacja `ART_MOTION`)
- Zrzut `?ekran=gra&obraz=piechur` i kilku budynków z flagą: obrazek widoczny, bez przesunięć/ucięć

#### Manual Verification:

- Kilka obrazków w powiększeniu: postać delikatnie oddycha, flaga/peleryna faluje, nic nie „rwie się”
- Po zamknięciu powiększenia animacja nie działa w tle
- Z ustawieniem „ogranicz ruch” obrazek stoi

**Implementation Note**: pauza na ręczne sprawdzenie; po fazie `/pokaz-kod` dla autora gry (opcjonalnie).

---

## Testing Strategy

### Unit Tests:

- Pokrycie danych: style ataku, kategorie dźwięków, dźwięki stylów, motywy muzyki, `ART_MOTION`.
- `detectRemoteAttacks`: pięć przypadków z Fazy 2.

### Integration Tests:

- Brak automatycznych testów przeglądarki (projekt ich nie ma); wygląd sprawdzamy zrzutami
  `bash tests/zrzuty.sh`.

### Manual Testing Steps:

1. EDYTOR: kody na kota/żabę/jeża, atak każdym stylem, zniszczenie jednostki i budynku.
2. 1 VS BOT do pierwszej bitwy: ataki bota widoczne po kolei, dźwięki, zmiana tury.
3. Online w 2 przeglądarkach: atak przeciwnika, brak podwójnych animacji.
4. Wyciszanie: osobno muzyka/dźwięki, odświeżenie strony – ustawienie zostaje.
5. Telefon: dźwięk po pierwszym dotknięciu, przyciski w pasku, płynne animacje.
6. Powiększenie kilku ilustracji (budynek z flagą, rycerz z peleryną, wojownik orłów).

## Performance Considerations

- Efekty ataku: kilka prostych kształtów na klatkę – pomijalne. Jeż z 15 atakami: efekty się nakładają,
  lista jest krótka i sama się czyści.
- Muzyka: planowanie nut z wyprzedzeniem, mało oscylatorów naraz (≤ ~6).
- Ruch ilustracji: jeden canvas 512×512 (skalowany CSS), tylko gdy okno otwarte.

## References

- Wzorzec animacji: `game.js` ~1390–1490 (język żaby)
- Atak: `rules.js:804`, `game.js` `attackTarget`, `runBotStep`, `applyRemoteState`
- Poprzednia zmiana UI: `context/changes/nowy-wyglad-ui/plan.md`

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: Animacje ataku (u siebie i z botem)

#### Automated

- [x] 1.1 Testy przechodzą: `node tests/run-tests.js` (w tym nowy test pokrycia stylów) — 3243d56
- [x] 1.2 Zrzut `bash tests/zrzuty.sh` nie pokazuje zmian w wyglądzie planszy bez ataku — 3243d56

#### Manual

- [x] 1.3 EDYTOR: miecz, włócznia, łucznik, oszczepnik, armatka, słoń z taranem, wieża – każdy atak ma swoją animację, trafiony mruga, pokonany blednie — 3243d56
- [x] 1.4 Żaba dalej wali językiem; jeż i kot z kodów mają swoje efekty — 3243d56
- [x] 1.5 1 VS BOT: ataki bota widać jeden po drugim, bot nie przyspiesza „przez” animacje — 3243d56
- [x] 1.6 Szybkie klikanie kilku ataków pod rząd nic nie blokuje i nie psuje rysowania — 3243d56

### Phase 2: Animacje ataków przeciwnika online

#### Automated

- [x] 2.1 Testy przechodzą: `node tests/run-tests.js` (5 nowych przypadków `detectRemoteAttacks`) — 279e957

#### Manual

- [x] 2.2 Online (2 przeglądarki): atak przeciwnika widać z pociskiem, trafiony mruga, pokonany blednie — 279e957
- [x] 2.3 Własne ataki online nie animują się podwójnie (echo z bazy) — 279e957

### Phase 3: Dźwięki i przyciski wyciszania

#### Automated

- [x] 3.1 Testy przechodzą: `node tests/run-tests.js` (pokrycie `SELECT_SOUNDS` i dźwięków stylów) — 6be85e9
- [x] 3.2 Zrzuty `bash tests/zrzuty.sh`: przyciski wyciszania widoczne na tytule i w pasku gry (komputer i telefon), nic nie wychodzi poza pasek — 6be85e9

#### Manual

- [x] 3.3 Zaznaczanie różnych jednostek i budynków brzmi różnie; ulepszone brzmią „mocniej” — 6be85e9
- [x] 3.4 Ataki, trafienia, zniszczenie, stawianie, ruch, błąd, tura, era, zwycięstwo mają dźwięk; nic nie jest za głośne — 6be85e9
- [x] 3.5 Przycisk dźwięków wycisza efekty; ustawienie zostaje po odświeżeniu strony — 6be85e9
- [x] 3.6 Na telefonie dźwięk działa po pierwszym dotknięciu — 6be85e9

### Phase 4: Muzyka

#### Automated

- [x] 4.1 Testy przechodzą: `node tests/run-tests.js` — a9bb1b7
- [x] 4.2 Test danych: każdy motyw z `MUSIC_THEMES` ma melodię i tempo > 0, nuty w znanej skali — a9bb1b7

#### Manual

- [x] 4.3 Menu i każda era brzmią inaczej; przejście przy zmianie ery jest płynne — a9bb1b7
- [x] 4.4 Muzyka nie „rozjeżdża się” po przełączeniu karty przeglądarki i powrocie — a9bb1b7
- [x] 4.5 Muzyka po 10 minutach gry nie męczy (cicha, w tle) — a9bb1b7

### Phase 5: Ruch ilustracji w powiększeniu

#### Automated

- [x] 5.1 Testy przechodzą: `node tests/run-tests.js` (walidacja `ART_MOTION`) — 0f0dca1
- [x] 5.2 Zrzut `?ekran=gra&obraz=piechur` i kilku budynków z flagą: obrazek widoczny, bez przesunięć/ucięć — 0f0dca1

#### Manual

- [x] 5.3 Kilka obrazków w powiększeniu: postać delikatnie oddycha, flaga/peleryna faluje, nic nie „rwie się” — 0f0dca1
- [x] 5.4 Po zamknięciu powiększenia animacja nie działa w tle — 0f0dca1
- [x] 5.5 Z ustawieniem „ogranicz ruch” obrazek stoi — 0f0dca1
