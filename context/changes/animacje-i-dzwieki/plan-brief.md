# Animacje ataku, ruch ilustracji, dźwięki i muzyka — Plan Brief

> Full plan: `context/changes/animacje-i-dzwieki/plan.md`

## What & Why

Gra ma „ożyć”: ataki z animacją (miecz, strzała, kula…), mrugający trafiony i powoli znikający pokonany,
dźwięki (inne przy zaznaczaniu różnych jednostek, ataki, tura), muzyka zmieniająca się z erą
i delikatnie ruszające się ilustracje w powiększeniu. Wszystko w kodzie – bez plików, kont i serwisów.

## Starting Point

Jedyna animacja to język żaby (lista efektów rysowana co klatkę, z „duchem” zniszczonego celu).
Dźwięku nie ma. Online przychodzi cały stan gry po każdej akcji przeciwnika. Ilustracje to statyczne
`.webp` 512×512.

## Desired End State

Każdy atak – twój, bota i przeciwnika online – ma animację i dźwięk; bot czeka na animację, ty nigdy.
Muzyka w menu i osobna na każdą erę; dwa przyciski (muzyka/dźwięki) zapamiętane w przeglądarce.
Powiększony obrazek oddycha, a flagi i peleryny falują.

## Key Decisions Made

| Decision | Choice | Why (1 sentence) |
| --- | --- | --- |
| Ruch ilustracji | W kodzie (canvas): oddech + wiatr w zaznaczonych prostokątach | Zero nowych plików, działa dla wszystkich 64 od razu |
| Dźwięki i muzyka | Syntezowane w Web Audio | Bez licencji, plików i nowych serwisów |
| Ataki online | Wykrywane z porównania stanów | Online przychodzi cały stan, nie akcje |
| Tempo | Bot czeka na animację, gracz nie | Ataki bota widać, a gracz nie jest spowalniany |
| Głosy jednostek | Wg rodzaju (~10) + specjalne; ulepszone wyżej | Rozpoznawalne bez 51 podobnych dźwięków |
| Muzyka | Menu + osobny motyw na każdą erę | Czuć postęp gry, mniej nuży |
| Wyciszanie | 2 przyciski, domyślnie włączone, `localStorage` | Można zostawić dźwięki bez muzyki |
| Ruch obrazków | Oddech wszędzie + wiatr w miejscach zaznaczonych przez Claude | Najbliżej „powiewającej flagi” |

## Scope

**In scope:** animacje ataku (14 stylów), mruganie, znikanie, animacje online, ~20 efektów dźwiękowych,
głosy przy zaznaczeniu, 5 motywów muzyki, 2 przyciski wyciszania, ruch ilustracji w powiększeniu, testy danych.

**Out of scope:** pliki audio/wideo, serwisy AI, animacja ruchu jednostek i stawiania, suwaki głośności,
ruch obrazków w małych ramkach, zmiany zasad gry, faza 6 `nowy-wyglad-ui`.

## Architecture / Approach

Trzy nowe pliki-klocki: `animations.js` (style, efekty, `detectRemoteAttacks`), `sound.js` (Web Audio,
mapa dźwięków, sekwencer, ustawienia), `art-motion.js` (dane wiatru + canvas powiększenia).
Podpięte cienkimi wywołaniami w `attackTarget`, `runBotStep`, `applyRemoteState`, `selectUnit`,
`finishTurn`, `openArt`. Dane czyste (bez DOM przy ładowaniu) → testy w Node.

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. Animacje ataku | 14 stylów, mruganie, znikanie; bot czeka | Duch zniszczonego celu i kolejność rysowania |
| 2. Ataki online | `detectRemoteAttacks` + 5 testów | Kilka ataków w jednym stanie – zgadywanie par |
| 3. Dźwięki | Efekty, głosy, przyciski wyciszania | Syntezowane dźwięki mogą brzmieć „zbyt retro” |
| 4. Muzyka | Motyw menu + 4 ery, przejścia | Rytm w tle karty; muzyka nużąca |
| 5. Ruch ilustracji | Oddech + wiatr na 64 obrazkach | Artefakty przy falowaniu, praca przy 64 obrazkach |

**Prerequisites:** brak (wszystko lokalnie, bez kont).
**Estimated effort:** ~3–4 sesje, 5 faz.

## Open Risks & Assumptions

- Jakość syntezowanych dźwięków to kwestia gustu – po Fazie 3 można zdecydować o podmianie wybranych
  na nagrania (osobna decyzja, nowe źródło).
- Ataki online w tym samym stanie co koniec tury pokażą się bez pocisku (tylko błysk/znikanie).
- Falowanie może lekko „ciągnąć” tło przy krawędzi prostokąta – dobieramy prostokąty ciasno.

## Success Criteria (Summary)

- Każdy atak (ty, bot, online) jest widoczny i słyszalny; nic nie spowalnia twojego klikania.
- Muzyka i dźwięki dają się osobno wyłączyć i zapamiętują ustawienie.
- Powiększone ilustracje wyglądają jak „żywe obrazy”.
