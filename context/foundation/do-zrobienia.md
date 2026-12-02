# DWA BLANKI II – lista MVP do zrobienia (po kolei)

Lista następnych kroków po skończeniu „podstaw rozgrywki”
(`context/changes/rozgrywka-podstawy/`). Robimy od góry.
Każdy punkt to osobna zmiana: `/10x-new` → `/10x-plan` → `/10x-implement`.

## 1. Stawianie jednostek obok własnych jednostek
✅ Zrobione 2026-11-08 (zmiana `mvp-oddzialy-i-budowanie`) – o jedną jednostkę dalej, rogiem też.
Teraz nowa jednostka musi stać **tuż obok budynku**, który ją robi.
Chcemy: jeśli **twoja** jednostka stoi obok budynku, to nową jednostkę można postawić
też **obok tej jednostki** (ale tylko obok swojej, nie wroga).
- ❓ Do ustalenia: czy działa to „łańcuszkiem” (obok jednostki, która stoi obok jednostki,
  która stoi obok budynku…), czy tylko o jedną jednostkę dalej?
- Miejsce w kodzie: `canPlaceUnit` w `rules.js`.

## 2. Odłączanie jednostki od oddziału
✅ Zrobione inaczej 2026-11-08: każda jednostka chodzi sama, oddział robi się ramką myszki (do końca tury).
Osobny przycisk w panelu: „ODŁĄCZ” – wybrana jednostka przestaje należeć do oddziału
i może ruszać się sama.
- ❓ Do ustalenia: ile punktów ruchu dostaje odłączona jednostka (tyle, ile zostało oddziałowi?).

## 3. Wygląd jednostek jak w zeszycie
✅ Zrobione 2026-11-05 (zmiana `wyglad-jednostek`, rysunki w `drawings.js`).
- Jednostki mają wyglądać jak na rysunkach z zeszytu (np. łucznik = kółko, włócznik z grotem,
  wojownik orłów = „ołówek”), a nie tylko kolorowe kratki z literami.
- Sprawdzić kształty (ile kratek) wszystkich jednostek.
- Niektórych jednostek nie da się jeszcze zrobić (np. **słonia**), bo są z dalszych er – patrz punkt 4.

## 4. Ulepszenia i przechodzenie do następnych er
✅ Zrobione 2026-11-07 (zmiany `ery`, `zamek-i-mury`, `ulepszenia-uniwersytet`).
Zostało na później: dom zwiększa populację, wieża zwiadowcza + mgła wojny,
jednostki specjalne zamku (menu kolorów).
- Nazwy er: **mroku → feudalna → zamków → imperiów**.
- Przejście do następnej ery: gdy gracz ma wymagane budynki; w tej turze nic więcej nie robi.
- Nowe budynki: **zamek** (budowany w 2 turach) i **uniwersytet** (4 kratki w rzędzie:
  niektóre ulepszenia + badanie **prochu** → nowa jednostka **bombarda**).
- Usunąć tymczasowy znacznik `availableNow` z wojownika orłów, słonia i ułana.
- Ulepszenia kosztują 4 pola (np. chłop 1/0/0 → 3/1/1, piechur → piechur ulepszony).
- Budowle z er 1–4 z zeszytu (mury, wieże, bramy, zamek budowany w 2 turach, budowle specjalne).
- ❓ Do ustalenia z kolegą: wymagania do każdej ery i które jednostki są w której erze
  (na razie zgadnięte w `data.js`).

## 5. Ruch bez punktów budowy – do sprawdzenia
Gdy nie ma punktów budowy, oddział i tak ma 5 punktów ruchu.
✅ To już działa (sprawdzone 2026-11-03: po koszarach pula ruchu = 5).
Oddział nie przechodzi przez budynki, więc obejście przeszkody kosztuje więcej kroków.
Jeśli w grze wygląda to inaczej – opisać dokładnie, kiedy.

## 6. Budowanie także po ruchu
✅ Zrobione 2026-11-08: 5 darmowych kroków na jednostkę, dalsze z wspólnych punktów budowy.
Teraz pierwszy ruch oddziału kończy budowanie w tej turze. **Ma być inaczej:**
po ruchu nadal można budować i robić jednostki.
- ❓ Do ustalenia: jak liczyć punkty, skoro niewydane punkty budowy zamieniają się w ruch?
  Przykład: ruszasz się o 7 pól (5 ruchu + 2 z budowy), czy potem zostaje ci 6 punktów budowy?
  Pomysł: ruch najpierw zużywa 5 „darmowych” punktów ruchu, a dopiero potem punkty budowy.
  Ale co, jeśli masz kilka oddziałów, a każdy ma swoją pulę?
- Miejsce w kodzie: `startMovePhase`, `canPlaceBuilding`, `canPlaceUnit` w `rules.js`.

## 7. Kolory (kraje)
1. ✅ 17 krajów i wybór kraju przed grą – zrobione 2026-11-11 (zmiana `kraje-menu-kolorow`).
2. Jednostki specjalne z zamku (zwykłe: statystyki + kształt) – **odłożone na później**.
3. Jednostki z dziwnymi zasadami: mnich (nawraca), magnonella (obrażenia w następnej turze),
   słoń z taranem (+3 budynkom), strzelnica prochowa (robi armatę).
4. Czego kraj nie ma (X na stronie z kolorami) – trzeba przeczytać kraj po kraju.
Wszystkie liczby są już w `zasady-gry.md` → „Kolory (kraje)”.

## 8. Drobne poprawki interfejsu (od TATY, 2026-12-02)
✅ Zrobione 2026-12-02 (zmiana `poprawki-interfejsu`, archiwum `context/archive/2026-12-02-poprawki-interfejsu/`):
licznik ruchu „3/5 (+8)”, dymki po stuknięciu, rozjaśnienie pod myszką (jednostki i budynki) + karta wroga
po kliknięciu, ekran końca gry po animacji ostatniego ciosu (też online).
Zgłoszone przy testach animacji ataku – do zrobienia po zmianie `animacje-i-dzwieki`.
1. **Podpowiedzi na telefonie:** kliknięcie (stuknięcie) w elementy paska u góry – punkty budowy,
   bonus +1, era, gracze itp. – ma pokazać tę samą informację, która na komputerze jest w dymku
   po najechaniu myszką (atrybut `title` w `index.html` / `ui-panel.js`). Na telefonie `title` nie działa,
   więc potrzebny mały popup / dymek po stuknięciu.
2. **Ruch „ile z ilu”:** licznik ruchu ma pokazywać np. **4/13** (zostało / razem), a nie samą liczbę.
3. **Najechanie na jednostkę (komputer):** jednostka pod myszką delikatnie się wyróżnia
   (np. lekka przezroczystość albo coś lepszego – Claude zaproponuje, np. jasna obwódka / lekkie uniesienie).
4. (Pomysł Claude, czeka na decyzję) Ostatni cios, który kończy grę, od razu przełącza na ekran
   zwycięstwa – animacji tego ciosu nie widać. Można opóźnić ekran zwycięstwa o ok. 1 s.

## 9. Animowane ilustracje (od TATY, 2026-12-02)
✅ Chłop zrobiony 2026-12-02: GIF z ChatGPT („programistyczne odkształcenia” na nieruchomym tle)
→ `node tools/convert-anim.js` → `assets/anim/chlop-*.webp` (0,7 MB zamiast 16 MB), głowa zablokowana
(`LOCKS` w convert-anim.js), bo w GIF-ie „puchła” z oddychającym tułowiem.
Kolejne jednostki: TATA prosi ChatGPT o taki sam GIF „idle” dla następnego obrazka
(tło nieruchome, oddech i delikatne kołysanie, głowa bez rozciągania), zapis jako `<klucz>_idle.gif`.
Poniżej notatki z pierwszej próby (Sora / wideo) – na wypadek, gdyby ChatGPT nie wystarczył:
Ruszająca się postać w powiększeniu obrazka (np. chłop odwraca głowę i się uśmiecha).
W kodzie da się tylko falowanie flag (zrobione w `art-motion.js`) – ruch postaci trzeba wygenerować.
- **Generuje TATA w Sorze** (ChatGPT Pro), z obecnej ilustracji jako punktu startowego.
- Wskazówki do promptu (z próby z GIF-em chłopa):
  - „static locked-off camera, the background stays completely still, only the character moves”
    – w próbnym GIF-ie generator przerysowywał tło w każdej klatce (trawa, kamienie „gotowały się”),
  - krótka pętla (2–4 s), ten sam początek i koniec, delikatny ruch (oddech, obrót głowy, uśmiech),
  - najlepiej w rozdzielczości 512 px lub większej (próbny GIF miał tylko 311 px – w powiększeniu był miękki).
- Narzędzie już jest: `context/design/animacja-chlop.html` rozkłada GIF na klatki, liczy maskę postaci
  (to, co się rusza), zamraża tło (mediana z klatek), skaluje do 512 px, wyostrza i płynnie przenika klatki.
  Do zrobienia: zapis gotowych klatek do jednego pliku i odtwarzanie w powiększeniu w grze.
- Plik próbny: `assets/surowe/Animowany chłop.gif` (poza gitem).

## Później (po MVP)
- ✅ Gra z botem (1 vs bot) – zrobiona 2026-11-14 (`bot.js`, ekran SINGLEPLAYER → 1 VS BOT,
  tryby ofensywny i defensywny). Pomysły na później:
  - bot przechodzi do kolejnych er i robi ulepszenia/badania,
  - bot stawia inne budynki (strzelnica, stajnia, palisada, wieże),
  - poziomy trudności (np. łatwy = mniej punktów, trudny = mądrzejszy wybór celu),
  - więcej botów naraz (1 vs 2 boty, boty między sobą).
- Multiplayer przez internet – **w toku** (2026-11-11). TATA wybrał Supabase
  (anonimowe logowanie, baza w `supabase/schema.sql`, dane w `supabase-config.js`).
  - ✅ Captcha (Cloudflare Turnstile) włączona 2026-11-13 – widżet na koncie Cloudflare TATY,
    Secret key tylko w Supabase → Attack Protection. Test `tests/online-sql-test.js` już się nie loguje.
  - Później: uczciwy ranking = logika gry na serwerze (Edge Function z `rules.js`).
  - Opcjonalnie: wyłączyć dostawcę Email w Supabase (nie używamy).
- Prawdziwy edytor map.
- Plansza z wodą.
