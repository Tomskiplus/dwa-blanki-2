# Ilustracje jednostek i budynków – instrukcja i opisy dla generatora

Decyzja D2 (TATA, 2026-11-25): **obrazki generuje TATA w generatorze AI**.
Styl: **malarstwo renesansowe (obraz olejny), dużo detali, każdy obrazek z tłem.**
D3 (ulepszone wersje – znaczek „UL” czy osobne obrazki) – jeszcze otwarta. Opisy ulepszonych są na końcu,
na wypadek gdyby miały mieć własne obrazki.

---

## Jak to zrobić (krok po kroku)

> **Szybciej, wszystko po kolei (od 2026-11-25):** jedna wiadomość do ChatGPT z całą listą jest w
> [`chatgpt-lista.md`](chatgpt-lista.md). Potem piszesz tylko „dalej”, a pobranym plikom nazwy
> nadaje `tools/name-art.js`. Gdy zmienisz opisy niżej, zrób listę od nowa: `node tools/art-list.js`.

1. **Narzędzie** wybiera TATA (konto i logowanie – tylko TATA). Przykłady generatorów obrazów:
   ChatGPT, Google Gemini, Microsoft Copilot, Adobe Firefly, Midjourney.
   - Przed startem sprawdź w regulaminie, że wygenerowane obrazki **wolno opublikować w darmowej,
     publicznej grze** (gra jest na GitHub Pages, kod jest publiczny).
   - Limity darmowych planów się zmieniają. 49 obrazków to sporo, więc warto rozłożyć to na kilka dni.
2. **Format:** kwadrat (proporcje **1:1**), jak najwyższa jakość. Rozmiar dowolny – przytniemy do 512×512.
3. **Prompt = BLOK STYLU + linijka „Subject: …”** z tabelki niżej. Opisy są po angielsku, bo generatory
   najlepiej je rozumieją. Polska nazwa jest obok, żeby było wiadomo, co jest co.
4. **Najpierw próbka – 3 obrazki:** piechur, łucznik, koszary (gotowe prompty niżej).
   TATA i Tomek oglądają je w grze. Jeśli styl pasuje, robimy resztę. Jeśli nie, poprawiamy blok stylu.
   Dzięki temu nie trzeba wyrzucać 49 obrazków.
5. **Spójność** (żeby obrazki wyglądały jak z jednej galerii):
   - zawsze ten sam blok stylu, bez zmian;
   - jeśli narzędzie to umie, dołącz zaakceptowany obrazek próbki jako **„style reference”**
     (obrazek wzorcowy stylu);
   - generuj w jednej rozmowie (wątku), paczkami po kilka.
6. **Odrzuć i wygeneruj jeszcze raz**, gdy obrazek ma:
   - napisy, krew lub rany;
   - dodatkowe palce i ręce albo dziwne nogi konia;
   - współczesne przedmioty;
   - ucięte postaci (cała postać musi być w kadrze).
7. **Zapisywanie:** nazwa pliku = **klucz** z tabelki (np. `piechur.png`, `koszary.jpg`).
   Wrzuć pliki do folderu **`assets/surowe/`** w projekcie (dowolny format i rozmiar).
   Ten folder nie trafia do gita, bo surowe pliki są duże.
   Potem napisz do Claude „są nowe obrazki”. Claude zmniejszy je do 512×512 `.webp`, przeniesie do
   `assets/units/` i `assets/buildings/` i podepnie w grze.

### Regulamin – sprawdzone 2026-11-25 (ChatGPT Plus, OpenAI „Europe Terms of Use” z 16.01.2026)
- **Obrazki należą do użytkownika:** OpenAI przenosi na użytkownika swoje prawa do wyniku
  („you own the Output”), więc można je wstawić do gry i do publicznego repozytorium.
- **Wynik może nie być unikalny:** inni użytkownicy mogą dostać podobne obrazki.
- **Nie wolno udawać, że obrazki narysował człowiek.** Starsze zasady publikowania (2022) proszą
  też o wyraźne oznaczenie „wygenerowane przez AI” i o przejrzenie każdego obrazka przed publikacją.
  → Dodamy dopisek w README i w grze: „Ilustracje: wygenerowane w ChatGPT (OpenAI)”.
- **Konto i generowanie – tylko TATA:** usługa jest od 13 lat, a poniżej 18 lat tylko za zgodą rodzica.
- Styl epoki („renesans”) jest dozwolony. Nie podajemy nazwisk żyjących artystów.
- To nie jest porada prawna. W UE obrazki zrobione w całości przez AI mogą nie być chronione
  prawem autorskim (każdy mógłby je skopiować) – dla darmowej gry to nie problem.

### Dlaczego tak (decyzje stylu)
- **Postać duża i na środku, tło lekko rozmyte (perspektywa powietrzna):** w panelu obrazek ma tylko
  88–112 px. Jeśli tło będzie równie ostre jak postać, w małym rozmiarze zrobi się „sieczka”.
  Detale i tak widać w powiększeniu (kliknięcie w obrazek).
- **Kolory neutralne, tarcze i chorągwie kremowe bez herbu:** ta sama jednostka jest czerwona,
  niebieska, zielona… Kolor gracza pokazuje ramka i pasek w panelu, a nie sam obraz.
- **Bez krwi i bez pokazanej przemocy:** gra jest dla 12-latka, więc walka ma być „jak w bajce”.

---

## BLOK STYLU (kopiuj zawsze w całości)

```
Italian Renaissance oil painting in the style of 15th–16th century masters: rich glazed colors,
soft sfumato shading, warm chiaroscuro lighting, fine detail in armor, fabric, leather, wood and stone,
subtle canvas texture. Square 1:1 composition. The subject is large, centered, fully visible
(nothing cut off by the edges), shown in three-quarter view and filling about two thirds of the frame.
Detailed background with atmospheric perspective, painted softer and slightly blurred so the subject
stands out clearly even when the image is shown very small. Clothing and equipment in natural muted
earth tones (ochre, umber, olive green, steel grey); any shield, banner or flag is plain cream white
with no emblem. Heroic, family-friendly storybook mood: no blood, no wounds, no gore, no violence shown.
No text, no letters, no signature, no watermark, no frame, no border, no modern objects.
```

---

## Próbka stylu – 3 gotowe prompty

**piechur.png**
```
[BLOK STYLU]
Subject: a medieval foot soldier standing ready, wearing a padded quilted gambeson and an iron kettle hat,
holding an arming sword and a round wooden shield. Background: a green training field outside a small
fortified town, soft hills and a cloudy sky.
```

**lucznik.png**
```
[BLOK STYLU]
Subject: an archer in a green hood and leather jerkin, holding a tall wooden longbow, quiver of arrows
on the back, calmly aiming into the distance. Background: the edge of an old oak forest with golden
afternoon light.
```

**koszary.png**
```
[BLOK STYLU]
Subject: military barracks – a long stone and timber building with a tiled roof, a fenced training yard
in front with weapon racks, wooden practice dummies and stacked shields. Background: rolling countryside
and a distant town under a soft sky.
```

---

## Jednostki (36) – `assets/units/<klucz>.webp`

Tomek, jeśli twoja jednostka wygląda w zeszycie inaczej, popraw jej opis, zanim TATA ją wygeneruje.

| ✔ | Klucz | Nazwa | Subject: … |
|---|---|---|---|
| ✅ | chlop | Chłop | a cheerful peasant builder in a linen shirt and straw hat, carrying a wooden mallet and a basket of tools. Background: a village building site with timber scaffolding. |
| ✅ | piechur | Piechur | *(próbka – prompt wyżej)* |
| ✅ | wlocznik | Włócznik | a simple spearman in leather armor and a leather cap, holding a long wooden spear upright and a small wooden shield. Background: a village gate and fields. |
| ✅ | pikinier | Pikinier | a pikeman in a steel breastplate and open helmet, holding a very long pike upright (the pike reaches high above his head). Background: a camp with tents on a plain. |
| ✅ | halabardnik | Halabardnik | a halberdier in a polished breastplate and morion helmet, holding a halberd with an axe blade and spike. Background: a stone courtyard of a fortress. |
| ✅ | wojownikOrlow | Wojownik orłów | an Aztec eagle warrior wearing a wooden eagle-head helmet with an open beak and a feathered cloak, holding a long wooden spear and a round feathered shield. Background: a jungle valley with a stepped stone temple in the distance. |
| ✅ | eWojownikOrlow | Elit. wojownik orłów | an elite Aztec eagle warrior with a magnificent eagle-head helmet, large wings of feathers on the back and a rich feathered shield, holding a long ornate spear. Background: a sunlit stepped stone temple and mountains. |
| ✅ | lucznik | Łucznik | *(próbka – prompt wyżej)* |
| ✅ | oszczepnik | Oszczepnik | a javelin thrower in a light tunic and leather bracers, holding three javelins, one raised ready to throw. Background: a sunny meadow with a wooden fence. |
| ✅ | wyszkolonyLucznik | Wyszkolony łucznik | a veteran archer in a brigandine coat and steel cap, drawing a long yew bow, many arrows in a leather quiver. Background: castle ramparts and a distant forest. |
| ✅ | eOszczepnik | Elit. oszczepnik | an elite javelin thrower in an ornate scale vest and a crested helmet, holding a bundle of fine javelins. Background: a rocky hillside under a dramatic sky. |
| ✅ | slon | Słoń bojowy | a war elephant with a small wooden tower (howdah) on its back and an archer in the tower, colorful cloth on the elephant. Background: warm golden hills and palm trees. |
| ✅ | kawaleria1 | Kawaleria (1) | a light cavalryman on a brown horse, wearing a mail shirt and holding a curved sabre raised. Background: open grassland with distant hills. |
| ✅ | kawaleria2 | Kawaleria (2) | a light cavalryman on a grey horse, holding a spear and a small round shield. Background: a river ford and willow trees. |
| ✅ | ciezkaKawaleria | Ciężka kawaleria | a heavy cavalry knight in full plate armor on a big warhorse covered with a cream cloth caparison and a steel head plate. Background: a wide plain with a castle on a hill. |
| ✅ | paladyn | Paladyn | a noble paladin knight in shining plate armor with a long cloak, riding a white horse, holding a large plain cream shield and a sword. Background: sunlit mountains and a monastery. |
| ✅ | ulan | Ułan | a lancer on a fast horse, holding a very long lance with a small plain pennant, wearing a light helmet and a short coat. Background: a misty open steppe at dawn. |
| ✅ | bombarda | Bombarda | a huge bronze bombard cannon lying on a heavy wooden bed, cannonballs stacked beside it, a gunner standing next to it. Background: a siege camp in front of distant city walls. |
| ✅ | miniArmatka | Mini armatka | a small bronze cannon on a two-wheeled wooden carriage, compact and sturdy, with a few cannonballs. Background: a grassy hill near a fortress. |
| ✅ | lucznikKompozytowy | Łucznik kompozytowy | an archer from the steppes in lamellar armor and a fur-trimmed hat, holding a strongly double-curved composite bow. Background: wide steppe with yurts in the distance. |
| ✅ | skorpion | Skorpion | a scorpion ballista: a large wooden bolt-throwing machine on a frame with a toothed top and a big bow arm, a long bolt loaded. Background: a castle wall walkway. |
| ✅ | armatkaTurbo | Armatka turbo | a whimsical, toy-like ornate bronze cannon with two short decorative barrels facing opposite sides, resting on a carved wooden stand, shown like a festive parade piece. Background: a sunny castle courtyard with banners and flowers. |
| ✅ | slonZBalista | Słoń z balistą | a war elephant carrying a wooden ballista mounted on its back, a crew member operating it. Background: dry golden hills. |
| ✅ | podwojnyHalabardnik | Podwójny halabardnik | a strong warrior holding two halberds crossed in front of him, wearing a breastplate and a plumed helmet. Background: a fortress gate. |
| ✅ | plonacyOszczepnik | Płonący oszczepnik | a javelin thrower holding a javelin whose tip burns with a small bright flame, glowing light on his face. Background: dusk sky and a dark hill. |
| ✅ | slonTrykacz | Opancerzony słoń trykacz | a war elephant in dark heavy iron armor plates, head lowered, with huge strong tusks, ready to push like a battering head. Background: a dusty battlefield plain under a stormy sky (no fighting shown). |
| ✅ | shurikeniarz | Shurikeniarz | an agile warrior in dark quilted clothing and a hood, holding a steel throwing star (shuriken) in each hand. Background: a misty mountain path with pine trees. |
| ✅ | kawaleriaZLukiem | Kawaleria z łukiem | a horse archer on a galloping horse, holding a bow, quiver at the side. Background: an open steppe with tall grass. |
| ✅ | kawaleriaZLukiem2 | Kawaleria z łukiem 2 | a horse archer turning in the saddle and shooting an arrow backwards while riding. Background: rolling hills at sunset. |
| ✅ | ulanZPancerzem | Ułan z pancerzem płytowym | a lancer in full plate armor on an armored horse, holding a long lance with a plain pennant. Background: a frosty plain and a forest. |
| ✅ | slonZTaranem | Słoń z taranem | a war elephant carrying a big wooden battering ram beam with an iron head across its back. Background: a road leading to a city gate. |
| ✅ | mamut | Mamut | a huge woolly mammoth with long curved tusks and shaggy brown fur, a large wooden tower on its back. Background: a snowy valley with mountains. |
| ✅ | slonOpancerzony | Słoń opancerzony | a war elephant protected by overlapping steel scale armor, a wooden howdah with an archer on its back. Background: a river valley with ruins. |
| ✅ | superLucznik | Super łucznik | a master archer with a bright red feather in his hat, an elegant longbow and fine leather armor, confident pose. Background: a royal park with a castle. |
| ☐ | opancerzonyPaladyn | Opancerzony paladyn | a paladin in extra heavy plate armor, his horse in full steel barding, holding a plain cream shield. Background: a mountain pass. |
| ✅ | zwiadowca | Zwiadowca | a scout in a hooded travelling cloak holding a longbow, kneeling on a rocky lookout, watching the land below. Background: a wide view over valleys and rivers. |

## Budynki (13) – `assets/buildings/<klucz>.webp`

Dla budynków ten sam BLOK STYLU. Słowo „subject” oznacza cały budynek, w całości w kadrze.

| ✔ | Klucz | Nazwa | Subject: … |
|---|---|---|---|
| ✅ | ratusz | Ratusz | a Renaissance town hall of stone and timber with arcades and a clock tower, a plain cream banner on top. Background: a small market square and houses. |
| ✅ | uniwersytet | Uniwersytet | a Renaissance university building with arches, columns and a small dome, scholars' books visible in an open window. Background: a garden and city roofs. |
| ✅ | dom | Dom | a small cozy timber-framed house with a red tiled roof and a chimney with smoke, a little garden. Background: a village and fields. |
| ✅ | palisada | Palisada | a wooden palisade wall of sharpened logs tied with ropes, a short section. Background: forest edge and a meadow. |
| ✅ | bramaDrewniana | Brama drewniana | a wooden gate in a log palisade, with a heavy wooden door and a portcullis, a plain cream flag on top. Background: a path into a forest. |
| ✅ | mur | Mur | a section of a stone wall with crenellations (battlements), moss between the stones. Background: hills and a cloudy sky. |
| ✅ | bramaKamienna | Brama kamienna | a stone gatehouse with crenellations on top, an arched entrance and an iron portcullis, a plain cream flag. Background: a road and a moat. |
| ✅ | wiezaDrewniana | Wieża drewniana | a tall wooden watchtower with a dark shingled roof, a small window and a ladder. Background: a forest clearing. |
| ✅ | wiezaKamienna | Wieża kamienna | a round stone defensive tower with battlements, a wooden door and narrow arrow slits. Background: a hill above a river. |
| ✅ | zamek | Zamek | a mighty stone castle with two tall towers and two gates, plain cream banners on the towers. Background: a lake and mountains. |
| ✅ | koszary | Koszary | *(próbka – prompt wyżej)* |
| ✅ | strzelnica | Strzelnica | an archery range: a wooden shed with bows on racks and round straw targets standing in a row on the grass. Background: a meadow and a forest. |
| ✅ | stajnia | Stajnia | a wooden stable with stone foundations, horses looking out of the stall doors, hay bales outside. Background: green pastures and a fence. |

---

## Na później (opcjonalnie)

### Ulepszone wersje (12) – D3 = osobne obrazki (decyzja 2026-11-25)
Na liście do ChatGPT są na końcu (numery 49–60), żeby numery 1–48 się nie zmieniły.

| ✔ | Klucz | Nazwa | Subject: … |
|---|---|---|---|
| ✅ | chlopUlepszony | Chłop ulepszony | a sturdy peasant with a long scythe on his shoulder and a leather vest. Background: a wheat field. |
| ✅ | piechurUlepszony | Piechur ulepszony | a veteran foot soldier in mail armor and a nasal helmet, with a sword and a larger shield. Background: a training field outside a fortress. |
| ✅ | eWojownikOrlowUl | Elit. wojownik orłów+ | the greatest Aztec eagle warrior, golden ornaments on the eagle helmet, huge feathered wings, a richly decorated spear. Background: a temple at sunrise. |
| ☐ | ulepszonyPaladyn | Ulepszony paladyn | a paladin on a white horse with a large dark shield and a gleaming sword. Background: green mountains. |
| ☐ | ulepszonaMiniArmatka | Ulepszona mini armatka | a polished, reinforced small bronze cannon with iron bands on a stronger carriage. Background: a fortress hill. |
| ☐ | ulepszonyLucznikKomp | Ulepszony łucznik kompozytowy | a steppe archer in rich lamellar armor with an ornate golden composite bow. Background: steppe and yurts. |
| ☐ | ulepszonySkorpion | Ulepszony skorpion | a larger reinforced scorpion ballista with iron fittings and two loaded bolts. Background: a castle wall. |
| ☐ | ulepszonaArmatkaTurbo | Ulepszona armatka turbo | a grander version of the toy-like ornate bronze double cannon, polished and decorated with golden ornaments, on a carved wooden stand with small wheels. Background: a castle courtyard on a festival day. |
| ☐ | ulepszonyPodwHalabardnik | Ulepszony podwójny halabardnik | a giant warrior in full plate armor holding two great halberds crossed. Background: a fortress gate. |
| ☐ | ulepszonySlonOpanc | Ulepszony słoń opancerzony | a war elephant in shining full steel armor with a larger tower on its back. Background: a river valley. |
| ☐ | ulepszonySuperLucznik | Ulepszony super łucznik | a legendary archer with two red feathers in his hat and a golden-trimmed longbow. Background: a royal park. |
| ☐ | ulepszonaKawaleriaZLukiem2 | Ulepszona kawaleria z łukiem 2 | an armored horse archer on an armored horse at full gallop, turning in the saddle with his bow raised. Background: hills at sunset. |

### Tajne jednostki z kodów (3) – `assets/units/<klucz>.webp`
Zabawne „portrety” w tym samym stylu – humor polega na tym, że zwierzę pozuje jak szlachcic na obrazie.

| ✔ | Klucz | Nazwa | Subject: … |
|---|---|---|---|
| ✅ | jez | Jeż | a brave hedgehog standing on its hind legs like a little knight, spiky brown quills, holding a small plain yellow wooden sign in front of itself. Background: a mossy forest floor with mushrooms. |
| ✅ | zaba | Żaba | a big green frog with dark green spots and huge bulging golden eyes, sitting proudly on a stone like a nobleman posing for a portrait, its long tongue just slightly visible. Background: a pond with water lilies and reeds. |
| ✅ | kotAk | Kot z AK-47 | a dignified grey tabby cat standing upright like a nobleman in a Renaissance portrait, wearing a velvet doublet and a ruff collar, holding a cartoonish AK-47 style rifle across its chest, pointing it at no one, calm and proud expression – a funny anachronism. Background: a palace hall with heavy curtains and a window to a landscape. |

Kot – uwagi (decyzja TATY 2026-11-25: robimy):
- Karabin trzymany „na piersi”, w nikogo niewymierzony, bez strzelania – śmieszny anachronizm, a nie scena walki.
- Jeśli generator odmówi albo „zmiękczy” obrazek, wersja zapasowa: zamień
  `a cartoonish AK-47 style rifle` na `an oversized ornate musket`.
