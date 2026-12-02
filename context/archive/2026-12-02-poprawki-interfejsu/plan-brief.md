# Poprawki interfejsu – Plan Brief

> Full plan: `context/changes/poprawki-interfejsu/plan.md`

## What & Why

Cztery drobne poprawki z testów TATY (`do-zrobienia.md` punkt 8).

- Na telefonie nie da się przeczytać podpowiedzi z paska u góry.
- Licznik ruchu nie mówi, ile było na początku.
- Na komputerze nie widać, nad którą jednostką jest myszka.
- Ostatniego ciosu w grze nie widać, bo ekran zwycięstwa wskakuje od razu.

## Starting Point

- Podpowiedzi paska są tylko w atrybucie `title`, który na ekranie dotykowym nie działa.
- Licznik ruchu pokazuje jedną liczbę: darmowe kroki + punkty budowy.
- Plansza nie reaguje na najechanie myszką.
- `goToScreen("victory")` jest wołane od razu po ataku i kasuje animację. Online przegrany w ogóle nie dostaje
  końcowego stanu planszy przed ekranem końca.

## Desired End State

- Stuknięcie w punkty, erę, turę, gracza itd. pokazuje dymek z krótkim wyjaśnieniem.
- Karta jednostki pokazuje ruch jako **3/5 (+8)**.
- Jednostka pod myszką unosi się z cieniem jak podniesiony klocek.
- Ekran końca (2 graczy, bot, internet u obu graczy) pojawia się dopiero po animacji ostatniego ciosu.

## Key Decisions Made

| Decision | Choice | Why (1 sentence) |
| --- | --- | --- |
| Co znaczy „razem” w ruchu | Darmowe kroki zostało/razem + punkty budowy w nawiasie: `3/5 (+8)` | Budowanie nie zmienia licznika kroków, a widać, ile można dołożyć z punktów (decyzja TATY). |
| `(+0)` | Pokazujemy zawsze | Od razu widać, że dalej niż darmowe kroki się nie pójdzie. |
| Dymek | Stuknięcie lub kliknięcie → dymek na ~3 s, znika też po kliknięciu gdzie indziej | Jeden sposób dla palca i myszki; `title` na komputerze zostaje. |
| Teksty dymków | Krótkie wyjaśnienia + nowe dymki dla tury, gracza i zegara | Na telefonie nazwa ery i gracze są schowani, więc dymek jest jedynym źródłem tej informacji. |
| Wyróżnienie pod myszką | Lekkie uniesienie + cień; ramki zostają na kratkach | Wygląda jak podniesiony klocek (wybór TATY). |
| Co się unosi | Wszystkie jednostki (moje i wroga), bez budynków | Wszystko, co klikamy jako jednostkę, reaguje; budynki byłyby za krzykliwe. |
| Koniec gry | Czekamy na koniec animacji (+~0,4 s, max 3 s), plansza zablokowana | Widać cały cios, także długi lot kuli armatniej. |
| Online | U obu graczy; przegrany najpierw dostaje końcowy stan z bazy | Wszędzie tak samo; baza ma już końcowy stan w skończonym pokoju. |

## Scope

**In scope:**
- dymki w pasku `.hud`,
- licznik ruchu w karcie jednostki + test `getMoveCounter`,
- uniesienie jednostki pod myszką (tylko myszka),
- opóźniony ekran końca: EDYTOR, bot, online (zwycięzca i przegrany).

**Out of scope:**
- wygląd ekranów zwycięstwa i końca online (faza 6 `nowy-wyglad-ui`),
- dymki przycisków i narzędzi planszy,
- uniesienie budynków, zmiana kursora,
- zmiana zasad ruchu,
- dociąganie stanu online, gdy realtime go nie przyśle.

## Architecture / Approach

- `rules.js` dostaje czystą funkcję `getMoveCounter` (testowalną w Node), a `ui-panel.js` tylko ją wyświetla.
- Dymki to jeden element `position: fixed` i jedna gałąź w istniejącym słuchaczu kliknięć ekranu gry.
  Tekst bierzemy z `title`.
- Uniesienie: `drawObjects` w `game.js` rysuje jednostkę spod myszki na końcu, przesuniętą `ctx.translate`.
- Koniec gry: wspólne `showEndAfterFight(show)` w `game.js`, sprawdzane co klatkę przez `isAttackAnimating()`.
  Kasowane przy zmianie ekranu. `online.js` dzieli `showOnlineEnd` na „od razu” (koniec z bazą)
  i „po animacji” (zmiana ekranu).

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. Licznik ruchu | `3/5 (+8)` w karcie + testy | Za ciasno w 4 polach statystyk na telefonie |
| 2. Dymki w pasku | Stuknięcie → dymek z wyjaśnieniem | Dymek przy krawędzi ekranu, klik w bonus vs chip |
| 3. Uniesienie | Jednostka pod myszką unosi się z cieniem | „Przyklejone” uniesienie po stuknięciu palcem |
| 4. Koniec po animacji | Widać ostatni cios wszędzie | Ekran zwycięstwa po wyjściu do MENU; zapisy do bazy w pauzie |

**Prerequisites:** zmiana `animacje-i-dzwieki` skończona (jest).
**Estimated effort:** ~1–2 sesje, 4 małe fazy, każda osobnym commitem.

## Open Risks & Assumptions

- Sprawdzenie online wymaga dwóch okien przeglądarki i działającego Supabase.
- Zakładamy, że realtime zwykle przysyła `state` w pokoju `finished`. Jeśli nie, przegrany widzi koniec bez
  animacji, tak jak dziś.

## Success Criteria (Summary)

- Na telefonie każdą informację z paska da się odczytać stuknięciem.
- Licznik ruchu jasno pokazuje darmowe kroki i ile można dołożyć z punktów.
- Ostatni cios gry zawsze widać, zanim pojawi się ekran końca.
