# Wiadomość do ChatGPT – wszystkie ilustracje po kolei

Zrobione przez `node tools/art-list.js` (z opisów w `ilustracje.md`). Obrazków na liście: **60**.

## Jak używać (TATA)
1. W ChatGPT otwórz **nową rozmowę**. Najlepiej dołącz do niej obrazek `assets/surowe/piechur.png`
   jako wzór stylu i dopisz na początku: "This image is the style reference."
2. Skopiuj całą wiadomość z ramki niżej i wyślij.
3. Po każdym obrazku: **pobierz go** (do `assets/surowe/`, nazwy nie trzeba zmieniać), potem napisz `dalej`.
   - Obrazek się nie udał? Napisz `jeszcze raz` i pobierz **tylko** ten udany.
   - **Ważne:** pobieraj po kolei, jeden plik na numer. Nazwy nadaje potem `tools/name-art.js`
     według kolejności pobrania.
4. ChatGPT ma limit obrazków na kilka godzin. Gdy go złapie, wróć do **tej samej rozmowy** później i napisz `dalej`.
5. Co jakiś czas (albo na końcu) napisz do Claude „są obrazki”. Claude nada nazwy, sprawdzi każdy
   obrazek, czy pasuje do numeru, zmniejszy je i wstawi do gry.

## Wiadomość do skopiowania

```
I am making 60 illustrations for my family's browser game. Please create them one by one.

STYLE (use it for every image, never change it):
Italian Renaissance oil painting in the style of 15th–16th century masters: rich glazed colors, soft sfumato shading, warm chiaroscuro lighting, fine detail in armor, fabric, leather, wood and stone, subtle canvas texture. Square 1:1 composition. The subject is large, centered, fully visible (nothing cut off by the edges), shown in three-quarter view and filling about two thirds of the frame. Detailed background with atmospheric perspective, painted softer and slightly blurred so the subject stands out clearly even when the image is shown very small. Clothing and equipment in natural muted earth tones (ochre, umber, olive green, steel grey); any shield, banner or flag is plain cream white with no emblem. Heroic, family-friendly storybook mood: no blood, no wounds, no gore, no violence shown. No text, no letters, no signature, no watermark, no frame, no border, no modern objects.

RULES:
- Exactly ONE image per reply, square 1:1, following the STYLE.
- Above each image write one short line: "<number>/60 – <key>" (for example "1/60 – chlop").
- After each image stop and wait. When I write "dalej", make the next image from the list.
- When I write "jeszcze raz", make the same image again (same number).
- Keep the same painting style, light and level of detail for the whole series.

LIST:
1. chlop – a cheerful peasant builder in a linen shirt and straw hat, carrying a wooden mallet and a basket of tools. Background: a village building site with timber scaffolding.
2. wlocznik – a simple spearman in leather armor and a leather cap, holding a long wooden spear upright and a small wooden shield. Background: a village gate and fields.
3. pikinier – a pikeman in a steel breastplate and open helmet, holding a very long pike upright (the pike reaches high above his head). Background: a camp with tents on a plain.
4. halabardnik – a halberdier in a polished breastplate and morion helmet, holding a halberd with an axe blade and spike. Background: a stone courtyard of a fortress.
5. wojownikOrlow – an Aztec eagle warrior wearing a wooden eagle-head helmet with an open beak and a feathered cloak, holding a long wooden spear and a round feathered shield. Background: a jungle valley with a stepped stone temple in the distance.
6. eWojownikOrlow – an elite Aztec eagle warrior with a magnificent eagle-head helmet, large wings of feathers on the back and a rich feathered shield, holding a long ornate spear. Background: a sunlit stepped stone temple and mountains.
7. oszczepnik – a javelin thrower in a light tunic and leather bracers, holding three javelins, one raised ready to throw. Background: a sunny meadow with a wooden fence.
8. wyszkolonyLucznik – a veteran archer in a brigandine coat and steel cap, drawing a long yew bow, many arrows in a leather quiver. Background: castle ramparts and a distant forest.
9. eOszczepnik – an elite javelin thrower in an ornate scale vest and a crested helmet, holding a bundle of fine javelins. Background: a rocky hillside under a dramatic sky.
10. slon – a war elephant with a small wooden tower (howdah) on its back and an archer in the tower, colorful cloth on the elephant. Background: warm golden hills and palm trees.
11. kawaleria1 – a light cavalryman on a brown horse, wearing a mail shirt and holding a curved sabre raised. Background: open grassland with distant hills.
12. kawaleria2 – a light cavalryman on a grey horse, holding a spear and a small round shield. Background: a river ford and willow trees.
13. ciezkaKawaleria – a heavy cavalry knight in full plate armor on a big warhorse covered with a cream cloth caparison and a steel head plate. Background: a wide plain with a castle on a hill.
14. paladyn – a noble paladin knight in shining plate armor with a long cloak, riding a white horse, holding a large plain cream shield and a sword. Background: sunlit mountains and a monastery.
15. ulan – a lancer on a fast horse, holding a very long lance with a small plain pennant, wearing a light helmet and a short coat. Background: a misty open steppe at dawn.
16. bombarda – a huge bronze bombard cannon lying on a heavy wooden bed, cannonballs stacked beside it, a gunner standing next to it. Background: a siege camp in front of distant city walls.
17. miniArmatka – a small bronze cannon on a two-wheeled wooden carriage, compact and sturdy, with a few cannonballs. Background: a grassy hill near a fortress.
18. lucznikKompozytowy – an archer from the steppes in lamellar armor and a fur-trimmed hat, holding a strongly double-curved composite bow. Background: wide steppe with yurts in the distance.
19. skorpion – a scorpion ballista: a large wooden bolt-throwing machine on a frame with a toothed top and a big bow arm, a long bolt loaded. Background: a castle wall walkway.
20. armatkaTurbo – a strange inventive double cannon: a short bronze cannon body in the middle with two barrels pointing left and right, mounted on a sturdy wooden stand, like an invention from a Renaissance workshop. Background: an inventor's workshop yard with gears and plans.
21. slonZBalista – a war elephant carrying a wooden ballista mounted on its back, a crew member operating it. Background: dry golden hills.
22. podwojnyHalabardnik – a strong warrior holding two halberds crossed in front of him, wearing a breastplate and a plumed helmet. Background: a fortress gate.
23. plonacyOszczepnik – a javelin thrower holding a javelin whose tip burns with a small bright flame, glowing light on his face. Background: dusk sky and a dark hill.
24. slonTrykacz – a war elephant in dark heavy iron armor plates, head lowered, with huge strong tusks, ready to push like a battering head. Background: a dusty battlefield plain under a stormy sky (no fighting shown).
25. shurikeniarz – an agile warrior in dark quilted clothing and a hood, holding a steel throwing star (shuriken) in each hand. Background: a misty mountain path with pine trees.
26. kawaleriaZLukiem – a horse archer on a galloping horse, holding a bow, quiver at the side. Background: an open steppe with tall grass.
27. kawaleriaZLukiem2 – a horse archer turning in the saddle and shooting an arrow backwards while riding. Background: rolling hills at sunset.
28. ulanZPancerzem – a lancer in full plate armor on an armored horse, holding a long lance with a plain pennant. Background: a frosty plain and a forest.
29. slonZTaranem – a war elephant carrying a big wooden battering ram beam with an iron head across its back. Background: a road leading to a city gate.
30. mamut – a huge woolly mammoth with long curved tusks and shaggy brown fur, a large wooden tower on its back. Background: a snowy valley with mountains.
31. slonOpancerzony – a war elephant protected by overlapping steel scale armor, a wooden howdah with an archer on its back. Background: a river valley with ruins.
32. superLucznik – a master archer with a bright red feather in his hat, an elegant longbow and fine leather armor, confident pose. Background: a royal park with a castle.
33. opancerzonyPaladyn – a paladin in extra heavy plate armor, his horse in full steel barding, holding a plain cream shield. Background: a mountain pass.
34. zwiadowca – a scout in a hooded travelling cloak holding a longbow, kneeling on a rocky lookout, watching the land below. Background: a wide view over valleys and rivers.
35. ratusz – a Renaissance town hall of stone and timber with arcades and a clock tower, a plain cream banner on top. Background: a small market square and houses.
36. uniwersytet – a Renaissance university building with arches, columns and a small dome, scholars' books visible in an open window. Background: a garden and city roofs.
37. dom – a small cozy timber-framed house with a red tiled roof and a chimney with smoke, a little garden. Background: a village and fields.
38. palisada – a wooden palisade wall of sharpened logs tied with ropes, a short section. Background: forest edge and a meadow.
39. bramaDrewniana – a wooden gate in a log palisade, with a heavy wooden door and a portcullis, a plain cream flag on top. Background: a path into a forest.
40. mur – a section of a stone wall with crenellations (battlements), moss between the stones. Background: hills and a cloudy sky.
41. bramaKamienna – a stone gatehouse with crenellations on top, an arched entrance and an iron portcullis, a plain cream flag. Background: a road and a moat.
42. wiezaDrewniana – a tall wooden watchtower with a dark shingled roof, a small window and a ladder. Background: a forest clearing.
43. wiezaKamienna – a round stone defensive tower with battlements, a wooden door and narrow arrow slits. Background: a hill above a river.
44. zamek – a mighty stone castle with two tall towers and two gates, plain cream banners on the towers. Background: a lake and mountains.
45. strzelnica – an archery range: a wooden shed with bows on racks and round straw targets standing in a row on the grass. Background: a meadow and a forest.
46. stajnia – a wooden stable with stone foundations, horses looking out of the stall doors, hay bales outside. Background: green pastures and a fence.
47. jez – a brave hedgehog standing on its hind legs like a little knight, spiky brown quills, holding a small plain yellow wooden sign in front of itself. Background: a mossy forest floor with mushrooms.
48. zaba – a big green frog with dark green spots and huge bulging golden eyes, sitting proudly on a stone like a nobleman posing for a portrait, its long tongue just slightly visible. Background: a pond with water lilies and reeds.
49. chlopUlepszony – a sturdy peasant with a long scythe on his shoulder and a leather vest. Background: a wheat field.
50. piechurUlepszony – a veteran foot soldier in mail armor and a nasal helmet, with a sword and a larger shield. Background: a training field outside a fortress.
51. eWojownikOrlowUl – the greatest Aztec eagle warrior, golden ornaments on the eagle helmet, huge feathered wings, a richly decorated spear. Background: a temple at sunrise.
52. ulepszonyPaladyn – a paladin on a white horse with a large dark shield and a gleaming sword. Background: green mountains.
53. ulepszonaMiniArmatka – a polished, reinforced small bronze cannon with iron bands on a stronger carriage. Background: a fortress hill.
54. ulepszonyLucznikKomp – a steppe archer in rich lamellar armor with an ornate golden composite bow. Background: steppe and yurts.
55. ulepszonySkorpion – a larger reinforced scorpion ballista with iron fittings and two loaded bolts. Background: a castle wall.
56. ulepszonaArmatkaTurbo – an improved double cannon with brass gears and extra barrels, on a wheeled stand. Background: an inventor's workshop.
57. ulepszonyPodwHalabardnik – a giant warrior in full plate armor holding two great halberds crossed. Background: a fortress gate.
58. ulepszonySlonOpanc – a war elephant in shining full steel armor with a larger tower on its back. Background: a river valley.
59. ulepszonySuperLucznik – a legendary archer with two red feathers in his hat and a golden-trimmed longbow. Background: a royal park.
60. ulepszonaKawaleriaZLukiem2 – an armored horse archer on an armored horse, shooting backwards at full gallop. Background: hills at sunset.

Start now with number 1.
```

## Dopisek – gdy rozmowa w ChatGPT już trwa ze starą listą (48 obrazków)

Ulepszone wersje (decyzja D3: osobne obrazki) są na końcu listy, więc wcześniejsze numery się nie zmieniły.
Jeśli stara wiadomość jest już wysłana, wyślij w tej samej rozmowie ten dopisek (po prostu między obrazkami):

```
Please add these 12 images to the END of the list (same STYLE and RULES). The series now has 60 images in total:
49. chlopUlepszony – a sturdy peasant with a long scythe on his shoulder and a leather vest. Background: a wheat field.
50. piechurUlepszony – a veteran foot soldier in mail armor and a nasal helmet, with a sword and a larger shield. Background: a training field outside a fortress.
51. eWojownikOrlowUl – the greatest Aztec eagle warrior, golden ornaments on the eagle helmet, huge feathered wings, a richly decorated spear. Background: a temple at sunrise.
52. ulepszonyPaladyn – a paladin on a white horse with a large dark shield and a gleaming sword. Background: green mountains.
53. ulepszonaMiniArmatka – a polished, reinforced small bronze cannon with iron bands on a stronger carriage. Background: a fortress hill.
54. ulepszonyLucznikKomp – a steppe archer in rich lamellar armor with an ornate golden composite bow. Background: steppe and yurts.
55. ulepszonySkorpion – a larger reinforced scorpion ballista with iron fittings and two loaded bolts. Background: a castle wall.
56. ulepszonaArmatkaTurbo – an improved double cannon with brass gears and extra barrels, on a wheeled stand. Background: an inventor's workshop.
57. ulepszonyPodwHalabardnik – a giant warrior in full plate armor holding two great halberds crossed. Background: a fortress gate.
58. ulepszonySlonOpanc – a war elephant in shining full steel armor with a larger tower on its back. Background: a river valley.
59. ulepszonySuperLucznik – a legendary archer with two red feathers in his hat and a golden-trimmed longbow. Background: a royal park.
60. ulepszonaKawaleriaZLukiem2 – an armored horse archer on an armored horse, shooting backwards at full gallop. Background: hills at sunset.
```
