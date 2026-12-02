# DWA BLANKI II

Strategiczna gra w turach na planszy w kratkę, przeniesiona z zeszytu do przeglądarki.
Budujesz koszary, strzelnice i stajnie, robisz wojsko, ruszasz oddziałami i walczysz,
aż zostanie jeden gracz.

## Jak zagrać

**SINGLEPLAYER → EDYTOR** → wybierz liczbę graczy (2–8) i rozmiar planszy → **START**.
Gracze grają po kolei przy jednym komputerze.

- Co turę masz **8 punktów budowy** (+1 bonus tylko na koszary).
- Budynek stawiasz **obok swojego chłopa**, a jednostkę **obok budynku**, który ją robi.
- Jednostki, które się stykają, tworzą **oddział** i ruszają się razem.
  Ruch = 5 punktów + niewydane punkty budowy.
- Każda jednostka atakuje **raz na turę**.
- Wygrywa ostatni gracz, któremu zostały jednostki.

## Gra z botem

**SINGLEPLAYER → 1 VS BOT** → wybierz swój kraj, kraj bota, tryb bota i rozmiar planszy → **START**.

- Ty zaczynasz (lewy górny róg), bot gra drugi.
- Bot gra według tych samych zasad co ty: stawia koszary, robi piechurów i włóczników, chodzi i atakuje.
- Turę bota widać krok po kroku (ruch co pół sekundy). Pomarańczowa ramka pokazuje,
  co bot właśnie zrobił, a napis w panelu mówi, jaka to była akcja.
- **Tryb ofensywny ⚔️**: bot zbiera 4 wojaków i idzie na ciebie.
- **Tryb defensywny 🛡️**: bot pilnuje bazy i walczy, gdy podejdziesz na 6 pól do jego budynków.
- Bot atakuje najsłabszy cel w zasięgu (najmniej życia).
- Uczciwa gra: tajne kody jednostek działają tylko w EDYTORZE.

## Gra przez internet

**MULTIPLAYER** → wybierz swój kraj → **WYSZUKAJ GRĘ**. Gra 1 na 1 na małej planszy, 5 minut na turę.

- Najpierw szukamy przeciwnika z podobnym rankingiem (± 5), po 30 sekundach – każdego.
- Za pierwszym razem gra sprawdza, czy jesteś człowiekiem (okienko Cloudflare).
- Przycisk **PODDAJ SIĘ** (zamiast MENU) – drugie kliknięcie w ciągu 4 sekund naprawdę kończy grę.
- Gdy przeciwnik się rozłączy, nad planszą pojawia się czerwony pasek z zegarem; po 2 minutach – walkower.
- Czat: **Enter** (na telefonie przycisk 💬 w pasku u góry).

## Sterowanie

Na komputerze:

- **Myszka**: kliknij przycisk w panelu, budynek albo jednostkę na planszy.
  Kliknięta jednostka wroga pokazuje swoją kartę w panelu.
- **Przeciągnij myszką** po swoich jednostkach – ramka zrobi z nich oddział.
- **R**: obróć stawiany budynek lub jednostkę.
- **Esc** albo **prawy przycisk myszy**: anuluj stawianie.
- **Strzałki ← ↑ → ↓**: przesuwanie planszy. **Kółko myszy** albo przyciski **+ −**: przybliżanie,
  przycisk z ramką: cała plansza.
- Najechanie na punkty, erę czy statystyki w panelu pokazuje dymek z wyjaśnieniem.

Na telefonie:

- **Stuknięcie** = kliknięcie. **Przeciągnięcie palcem** przesuwa planszę, **szczypanie** przybliża.
- Gdy plansza jest przybliżona, w rogu jest **minimapa**.
- **Ramka** (przycisk przy planszy): włączona = przeciągnięcie palcem robi oddział.
- **⟳ Obróć** i **Anuluj** są w panelu podczas stawiania.
- **Większa plansza** (przycisk ↕): plansza zabiera miejsce panelu.
- Stuknięcie w punkty, erę czy statystyki pokazuje dymek z wyjaśnieniem.

**MENU** w trakcie gry otwiera **pauzę**: Wróć do gry / Jak grać? (ściąga ze sterowania) / Wyjdź do menu.
W pauzie bot czeka na ciebie.

## Uruchomienie na komputerze

1. Otwórz folder projektu w VS Code.
2. Prawy klik na `index.html` → **Show Preview** (rozszerzenie Live Preview).
3. Albo otwórz `index.html` w przeglądarce.

Testy zasad: `node tests/run-tests.js`
Zrzuty ekranu (wygląd): `bash tests/zrzuty.sh` – adres `index.html?ekran=...` otwiera od razu wybrany ekran
(lista w `openScreenFromAddress` w `game.js`; ekrany gry przez internet są wtedy udawane, bez łączenia).

## Animacje ilustracji

W powiększeniu obrazka (kliknięcie w panelu) niektóre ilustracje się ruszają: flagi i chorągwie falują
(`art-motion.js`), a jednostki z gotową animacją (np. chłop) oddychają i się kołyszą.
Nowa animacja: zapisz animowany GIF (np. z ChatGPT) jako `assets/surowe/<klucz>_idle.gif` i uruchom
`node tools/convert-anim.js`. Powstanie lekki plik w `assets/anim/` (zapisujemy tylko ruszające się
fragmenty - z 16 MB robi się ok. 0,7 MB) i lista `ART_ANIMS` w `art-anim.js`.
Fragment, który ma się nie odkształcać (np. głowa), wpisuje się w `LOCKS` w `tools/convert-anim.js`.

## Dźwięki

Głosy jednostek i budynków (`assets/sounds/`) to nagrania z [Freesound.org](https://freesound.org) z licencją **CC0**
– autorzy i linki w `assets/sounds/LICENCJE.md`. Pozostałe efekty (ataki, kliknięcia, tura) syntezuje `sound.js`.
Muzyka (`assets/music/`): utwory RandomMind z OpenGameArt.org, licencja **CC0** – szczegóły w `assets/music/LICENCJE.md`.
Menu ma swój utwór, a każda era swój.
Odsłuch wszystkich dźwięków i muzyki: `context/design/dzwieki.html` (przez Live Preview).

Gra zaczyna się od **ekranu ładowania** (`preload.js`): wczytuje z góry ilustracje, animacje, czcionki
i głosy (ok. 9 MB, bez muzyki), potem pokazuje przycisk **ROZPOCZNIJ**. Przeglądarka pozwala grać dźwięk
dopiero po kliknięciu – to kliknięcie od razu włącza muzykę menu. Adresy z `?ekran=...` pomijają ten ekran.

## Czcionki

Bungee, Rubik i Caveat – licencja SIL Open Font License 1.1 (pliki i licencje w `assets/fonts/`).

## Ilustracje

Ilustracje jednostek i budynków (`assets/units/`, `assets/buildings/`) są **wygenerowane w ChatGPT (OpenAI)**.
W grze mówi o tym ekran **O autorach** (zdanie na samej górze) (regulamin OpenAI: nie udajemy, że obrazki narysował człowiek).
Styl: renesansowy obraz olejny. Nowe obrazki: wrzuć surowe pliki do `assets/surowe/`
(nazwa = klucz z `data.js`) i uruchom `bash tools/convert-art.sh`.

Pod powiększonym obrazkiem jest **opis** – trochę historii i rola w grze (`descriptions.js`).
Nowa jednostka albo budynek w `data.js` = nowy opis w `descriptions.js` (test tego pilnuje).
W opisach nie ma cyfr – liczby (życie, atak) zmieniają się przy poprawkach gry.
