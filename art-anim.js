// =====================================================
//  ANIMACJE ILUSTRACJI - które jednostki i budynki mają ruszający się obrazek w powiększeniu.
//  TEN PLIK ROBI SKRYPT tools/convert-anim.js - nie poprawiaj go ręcznie.
//  Każda animacja: podstawa (nieruchoma klatka) + arkusz klatek ruszających się fragmentów.
//  frames = ile klatek, frameMs = ile trwa klatka, regions = fragmenty: x, y, w, h = gdzie na obrazku,
//  cols = ile klatek w rzędzie arkusza, sheetY = gdzie w arkuszu zaczynają się klatki tego fragmentu.
// =====================================================

const ART_ANIMS = {
  "chlop": {
    "base": "assets/anim/chlop-podstawa.webp",
    "sheet": "assets/anim/chlop-klatki.webp",
    "frames": 30,
    "frameMs": 100,
    "regions": [
      {
        "x": 92,
        "y": 0,
        "w": 323,
        "h": 400,
        "cols": 6,
        "sheetY": 0
      },
      {
        "x": 17,
        "y": 40,
        "w": 64,
        "h": 98,
        "cols": 32,
        "sheetY": 2000
      }
    ]
  }
};
