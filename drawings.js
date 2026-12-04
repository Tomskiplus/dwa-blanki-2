// =====================================================
//  DWA BLANKI II - RYSUNKI JEDNOSTEK (jak w zeszycie)
//
//  Każda jednostka ma tu swoją funkcję rysującą.
//  Rysujemy na kształcie jednostki PRZED obrotem (obrotem zajmuje się game.js).
//  Lewy górny róg kształtu to (0, 0). Rysunki zajmują PEŁNE pola.
//
//  Przed rysowaniem game.js ustawia:
//    - ctx.fillStyle   = jasny kolor gracza (tym kolorujemy środek rysunku),
//    - ctx.strokeStyle = czarny "długopis".
//  Kolor jest TYLKO w środku narysowanych kształtów - nie wychodzi poza rysunek.
//
//  s = rozmiar jednej kratki w pikselach.
//  Wszystkie liczby są w KRATKACH: 0.5 = pół kratki, 2 = dwie kratki.
// =====================================================

// --- Kształty kolorowane w środku (wypełnienie w kolorze gracza + czarny obrys) ---

// Wielokąt z listy punktów [[x, y], ...]
function colorPolygon(ctx, s, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0] * s, points[0][1] * s);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x * s, y * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// Prostokąt
function colorRect(ctx, s, x, y, w, h) {
  colorPolygon(ctx, s, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
}

// Koło
function colorCircle(ctx, s, x, y, r) {
  ctx.beginPath();
  ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

// --- Sam "długopis" (czarne kreski i czarne zamalowania) ---

// Kreska od (x1, y1) do (x2, y2)
function penLine(ctx, s, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1 * s, y1 * s);
  ctx.lineTo(x2 * s, y2 * s);
  ctx.stroke();
}

// Zamalowany na czarno wielokąt albo koło (np. kropka oszczepnika)
function inkPolygon(ctx, s, points) {
  const color = ctx.fillStyle;      // zapamiętujemy kolor gracza...
  ctx.fillStyle = ctx.strokeStyle;  // ...malujemy na czarno...
  ctx.beginPath();
  ctx.moveTo(points[0][0] * s, points[0][1] * s);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x * s, y * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;            // ...i przywracamy kolor gracza
}

function inkDot(ctx, s, x, y, r) {
  const color = ctx.fillStyle;
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
}

// Strzałka od (x1, y1) do (x2, y2) z grotem na końcu
function penArrow(ctx, s, x1, y1, x2, y2) {
  penLine(ctx, s, x1, y1, x2, y2);
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const head = 0.3; // długość grota w kratkach
  for (const side of [-1, 1]) {
    const a = angle + Math.PI + side * 0.5;
    penLine(ctx, s, x2, y2, x2 + Math.cos(a) * head, y2 + Math.sin(a) * head);
  }
}

// Falka (kilka łuków w poziomie) - do ciężkiej kawalerii
function penWave(ctx, s, x, y, width) {
  ctx.beginPath();
  ctx.moveTo(x * s, y * s);
  const bumps = 3;
  const step = width / bumps;
  for (let i = 0; i < bumps; i++) {
    const startX = x + i * step;
    ctx.quadraticCurveTo((startX + step / 2) * s, (y - 0.12) * s, (startX + step) * s, y * s);
  }
  ctx.stroke();
}

// --- Wspólne części kilku rysunków ---

// Kwadrat z daszkiem - włócznik i jego ulepszenia. Kształt 1×2:
// górne pole = daszek (mała część, darmowa), dolne pole = kwadrat
function drawSpearBase(ctx, s) {
  colorRect(ctx, s, 0, 1, 1, 1);                          // kwadrat na całe dolne pole
  colorPolygon(ctx, s, [[0, 1], [0.5, 0], [1, 1]]);       // daszek na całe górne pole
}

// "Ołówek" - wojownik orłów i jego ulepszenia. Kształt 4×1 (w poziomie):
// pola 0-2 = kwadrat i długi prostokąt, pole 3 = grot (mała część, darmowa)
function drawPencilBase(ctx, s) {
  colorRect(ctx, s, 0, 0, 1, 1);                          // kwadrat z tyłu
  colorRect(ctx, s, 1, 0, 2, 1);                          // długi prostokąt
  colorPolygon(ctx, s, [[3, 0], [4, 0.5], [3, 1]]);       // grot
  penLine(ctx, s, 0.3, 0.5, 3.5, 0.5);                    // kreska przez środek
}

// Pióra z tyłu ołówka (dwa znaczki "<") - elitarny wojownik orłów
function drawFeathers(ctx, s) {
  penLine(ctx, s, 0.65, 0.5, 0.3, 0.2);
  penLine(ctx, s, 0.65, 0.5, 0.3, 0.8);
  penLine(ctx, s, 0.95, 0.5, 0.6, 0.2);
  penLine(ctx, s, 0.95, 0.5, 0.6, 0.8);
}

// Małe L (kawaleria 2, paladyn). Kształt: [[1,0],[0,1],[1,1]]
function drawSmallL(ctx, s) {
  colorPolygon(ctx, s, [[1, 0], [2, 0], [2, 2], [0, 2], [0, 1], [1, 1]]);
}

// Kwadrat z kropką - oszczepnik i elitarny oszczepnik. Kształt 1×1.
function drawJavelinBase(ctx, s) {
  colorRect(ctx, s, 0, 0, 1, 1);
  inkDot(ctx, s, 0.5, 0.5, 0.1);
}

// --- Części rysunków jednostek z zamku ---

// Słoń: szary (kwadrat na górze + podstawa 3×2) z kwadratem w kolorze gracza.
// Kształt: [[1,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]]. bodyColor = kolor szarości (pancerz = ciemniejszy)
function drawElephantBase(ctx, s, bodyColor) {
  const playerColor = ctx.fillStyle;
  ctx.fillStyle = bodyColor || "#b5b5b5";
  colorPolygon(ctx, s, [[1, 0], [2, 0], [2, 1], [3, 1], [3, 3], [0, 3], [0, 1], [1, 1]]);
  penLine(ctx, s, 1, 1, 2, 1);
  ctx.fillStyle = playerColor;
  colorRect(ctx, s, 1, 1.5, 1, 1);
}

// Łuk ")" z cięciwą: środek łuku (x, y), promień r (w kratkach)
function drawBow(ctx, s, x, y, r) {
  ctx.beginPath();
  ctx.arc(x * s, y * s, r * s, -1.0, 1.0);
  ctx.stroke();
  const endX = x + r * Math.cos(1.0);
  const endY = r * Math.sin(1.0);
  penLine(ctx, s, endX, y - endY, endX, y + endY);
}

// Pancerz: dwie falki (jak u ciężkiej kawalerii) w miejscu (x, y), szerokość w
function drawArmor(ctx, s, x, y, w) {
  penWave(ctx, s, x, y, w);
  penWave(ctx, s, x, y + 0.2, w);
}

// Znaczek ulepszenia: mała czarna gwiazdka w punkcie (x, y)
function drawUpgradeStar(ctx, s, x, y) {
  const points = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.16 : 0.07;            // na zmianę: ramię gwiazdy i wcięcie
    const angle = -Math.PI / 2 + i * Math.PI / 5;
    points.push([x + Math.cos(angle) * r, y + Math.sin(angle) * r]);
  }
  inkPolygon(ctx, s, points);
}

// Czarny shuriken (gwiazdka z 4 ramionami) ze środkiem w punkcie (x, y)
function drawShuriken(ctx, s, x, y) {
  const big = 0.3;    // długość ramienia
  const small = 0.08; // wcięcie między ramionami
  inkPolygon(ctx, s, [
    [x, y - big], [x + small, y - small], [x + big, y], [x + small, y + small],
    [x, y + big], [x - small, y + small], [x - big, y], [x - small, y - small],
  ]);
}

// Mini armatka: ciemny wózek z kwadratem w kolorze gracza, krótka lufa i dwa koła. Kształt 1×1.
function drawMiniCannon(ctx, s) {
  const playerColor = ctx.fillStyle;
  ctx.fillStyle = "#3a3a3a";
  colorRect(ctx, s, 0.08, 0.2, 0.84, 0.6);
  ctx.fillStyle = playerColor;
  colorRect(ctx, s, 0.3, 0.32, 0.4, 0.36);
  penLine(ctx, s, 0.92, 0.5, 1, 0.5);                       // lufa
  inkDot(ctx, s, 0.25, 0.86, 0.1);                          // koła
  inkDot(ctx, s, 0.75, 0.86, 0.1);
}

// Skorpion (balista), kształt 1×2 w pionie: "korona" z zębami u góry i łuk balisty
function drawScorpion(ctx, s) {
  colorPolygon(ctx, s, [[0, 2], [0, 0.4], [0.2, 0.7], [0.35, 0.15], [0.5, 0.6], [0.65, 0.15], [0.8, 0.7], [1, 0.4], [1, 2]]);
  ctx.beginPath();                                          // łuk balisty "︵"
  ctx.arc(0.5 * s, 1.55 * s, 0.38 * s, Math.PI, 0);
  ctx.stroke();
  penArrow(ctx, s, 0.5, 1.9, 0.5, 1.05);                    // bełt w górę
}

// =====================================================
//  RYSUNKI WSZYSTKICH JEDNOSTEK
//  (klucze takie same jak w UNIT_TYPES w data.js)
// =====================================================
const UNIT_DRAWINGS = {
  // Chłop - pusty kwadrat
  chlop: (ctx, s) => {
    colorRect(ctx, s, 0, 0, 1, 1);
  },
  // Chłop ulepszony - kwadrat z kosą: długi skośny trzonek i zakrzywione ostrze u góry
  chlopUlepszony: (ctx, s) => {
    colorRect(ctx, s, 0, 0, 1, 1);
    penLine(ctx, s, 0.2, 0.88, 0.62, 0.18);              // trzonek
    ctx.beginPath();                                      // ostrze: łuk od góry trzonka w lewo
    ctx.moveTo(0.62 * s, 0.18 * s);
    ctx.quadraticCurveTo(0.35 * s, 0.05 * s, 0.12 * s, 0.32 * s);
    ctx.stroke();
  },

  // ----- Uniwersytet -----
  // Bombarda: szara, 4 pola w rzędzie + 1 pod trzecim; trzecie pole w kolorze gracza
  bombarda: (ctx, s) => {
    const playerColor = ctx.fillStyle;
    ctx.fillStyle = "#a3a3a3";
    colorPolygon(ctx, s, [[0, 0], [4, 0], [4, 1], [3, 1], [3, 2], [2, 2], [2, 1], [0, 1]]);
    penLine(ctx, s, 1, 0, 1, 1);                         // kreski między polami
    penLine(ctx, s, 3, 0, 3, 1);
    ctx.fillStyle = playerColor;
    colorRect(ctx, s, 2, 0, 1, 1);                       // pole w kolorze gracza
  },

  // ----- Koszary -----
  piechur: (ctx, s) => {
    colorRect(ctx, s, 0, 0, 1, 2);                 // prostokąt 1×2
  },
  piechurUlepszony: (ctx, s) => {
    colorRect(ctx, s, 0, 0, 1, 3);                 // prostokąt 1×3
    penLine(ctx, s, 0, 1, 1, 1);                   // kreska oddziela górne pole
  },
  wlocznik: (ctx, s) => {
    drawSpearBase(ctx, s);                         // kwadrat z daszkiem
  },
  pikinier: (ctx, s) => {
    drawSpearBase(ctx, s);
    penLine(ctx, s, 0, 1, 1, 2);                   // skośna kreska w kwadracie
  },
  halabardnik: (ctx, s) => {
    drawSpearBase(ctx, s);
    penLine(ctx, s, 0, 1, 1, 2);                   // X w kwadracie
    penLine(ctx, s, 1, 1, 0, 2);
  },
  wojownikOrlow: (ctx, s) => {
    drawPencilBase(ctx, s);                        // "ołówek"
  },
  eWojownikOrlow: (ctx, s) => {
    drawPencilBase(ctx, s);
    drawFeathers(ctx, s);                          // + pióra z tyłu
  },
  eWojownikOrlowUl: (ctx, s) => {
    drawPencilBase(ctx, s);
    ctx.globalAlpha = 0.45;
    inkPolygon(ctx, s, [[0, 0], [1, 0], [1, 1], [0, 1]]);  // przyciemniony tył
    ctx.globalAlpha = 1;
    drawFeathers(ctx, s);
  },

  // ----- Strzelnica -----
  lucznik: (ctx, s) => {
    colorCircle(ctx, s, 0.5, 0.5, 0.47);           // koło na całe pole
  },
  wyszkolonyLucznik: (ctx, s) => {
    colorCircle(ctx, s, 0.33, 0.5, 0.29);          // koło (łucznik)...
    // ...trzyma łuk z prawej strony: wygięty łuk ")" i prosta cięciwa
    ctx.beginPath();
    ctx.arc(0.45 * s, 0.5 * s, 0.48 * s, -1.0, 1.0);  // łuk
    ctx.stroke();
    const bowX = 0.45 + 0.48 * Math.cos(1.0);          // gdzie kończą się ramiona łuku
    const bowY = 0.48 * Math.sin(1.0);
    penLine(ctx, s, bowX, 0.5 - bowY, bowX, 0.5 + bowY);  // cięciwa
  },
  oszczepnik: (ctx, s) => {
    drawJavelinBase(ctx, s);                       // kwadrat z kropką
  },
  eOszczepnik: (ctx, s) => {
    drawJavelinBase(ctx, s);
    // oszczep nad kropką: poziomy kij z grotem w prawo
    penLine(ctx, s, 0.12, 0.24, 0.72, 0.24);
    inkPolygon(ctx, s, [[0.7, 0.13], [0.92, 0.24], [0.7, 0.35]]);
  },
  slon: (ctx, s) => {
    // Cały słoń jest szary (kwadrat na górze + podstawa 3×2)...
    const playerColor = ctx.fillStyle;
    ctx.fillStyle = "#b5b5b5";
    colorPolygon(ctx, s, [[1, 0], [2, 0], [2, 1], [3, 1], [3, 3], [0, 3], [0, 1], [1, 1]]);
    penLine(ctx, s, 1, 1, 2, 1);                   // kreska pod górnym kwadratem
    // ...a na środku podstawy ma mały kwadrat w kolorze gracza
    ctx.fillStyle = playerColor;
    colorRect(ctx, s, 1, 1.5, 1, 1);
  },

  // ----- Stajnia -----
  kawaleria1: (ctx, s) => {
    colorPolygon(ctx, s, [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]]);   // litera Γ
  },
  ciezkaKawaleria: (ctx, s) => {
    colorRect(ctx, s, 0, 0, 2, 2);                 // kwadrat 2×2
    penLine(ctx, s, 1, 0, 1, 2);                   // kreska w środku
    penWave(ctx, s, 1.1, 0.5, 0.8);                // falki w prawej połowie
    penWave(ctx, s, 1.1, 1.0, 0.8);
    penWave(ctx, s, 1.1, 1.5, 0.8);
  },
  kawaleria2: (ctx, s) => {
    drawSmallL(ctx, s);
  },
  paladyn: (ctx, s) => {
    drawSmallL(ctx, s);
    penArrow(ctx, s, 1.5, 1.8, 1.5, 0.25);         // strzałka w górę
  },
  ulan: (ctx, s) => {
    // litera L z 3 pól: [[0,0],[0,1],[1,1]]
    colorPolygon(ctx, s, [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [0, 2]]);
    // włócznia po skosie - grot wystaje w pusty prawy górny róg (to pole jest wolne)
    penArrow(ctx, s, 0.25, 1.75, 1.75, 0.25);
  },

  // Ulepszony paladyn (zielony): paladyn z czarną tarczą
  ulepszonyPaladyn: (ctx, s) => {
    drawSmallL(ctx, s);
    penArrow(ctx, s, 1.5, 1.8, 1.5, 0.25);
    inkDot(ctx, s, 0.55, 1.5, 0.22);                // tarcza
  },

  // ----- Zamek: jednostki specjalne krajów -----
  miniArmatka: (ctx, s) => {
    drawMiniCannon(ctx, s);
  },
  ulepszonaMiniArmatka: (ctx, s) => {
    drawMiniCannon(ctx, s);
    drawUpgradeStar(ctx, s, 0.2, 0.18);
  },
  skorpion: (ctx, s) => {
    drawScorpion(ctx, s);
  },
  ulepszonySkorpion: (ctx, s) => {
    drawScorpion(ctx, s);
    drawUpgradeStar(ctx, s, 0.5, 0.85);
  },
  // Łucznik kompozytowy: koło (łucznik) z łukiem o dwóch wygięciach
  lucznikKompozytowy: (ctx, s) => {
    colorCircle(ctx, s, 0.35, 0.5, 0.3);
    drawBow(ctx, s, 0.45, 0.5, 0.48);
    drawBow(ctx, s, 0.55, 0.5, 0.3);
  },
  ulepszonyLucznikKomp: (ctx, s) => {
    colorCircle(ctx, s, 0.35, 0.5, 0.3);
    drawBow(ctx, s, 0.45, 0.5, 0.48);
    drawBow(ctx, s, 0.55, 0.5, 0.3);
    drawUpgradeStar(ctx, s, 0.18, 0.18);
  },
  // Armatka turbo: kreska z poprzeczkami na końcach ┤●├ i koło w kolorze gracza w środku
  armatkaTurbo: (ctx, s) => {
    penLine(ctx, s, 0.05, 0.5, 0.95, 0.5);
    penLine(ctx, s, 0.05, 0.3, 0.05, 0.7);
    penLine(ctx, s, 0.95, 0.3, 0.95, 0.7);
    colorCircle(ctx, s, 0.5, 0.5, 0.25);
  },
  ulepszonaArmatkaTurbo: (ctx, s) => {
    penLine(ctx, s, 0.05, 0.5, 0.95, 0.5);
    penLine(ctx, s, 0.05, 0.3, 0.05, 0.7);
    penLine(ctx, s, 0.95, 0.3, 0.95, 0.7);
    colorCircle(ctx, s, 0.5, 0.5, 0.25);
    drawUpgradeStar(ctx, s, 0.2, 0.18);
  },
  // Słoń z balistą: słoń z łukiem balisty na głowie
  slonZBalista: (ctx, s) => {
    drawElephantBase(ctx, s);
    ctx.beginPath();
    ctx.arc(1.5 * s, 0.75 * s, 0.4 * s, Math.PI, 0);
    ctx.stroke();
    penArrow(ctx, s, 1.5, 0.95, 1.5, 0.1);
  },
  // Podwójny halabardnik: dwa daszki nad kwadratem z X (jak halabardnik, ale na jednym polu)
  podwojnyHalabardnik: (ctx, s) => {
    colorRect(ctx, s, 0.1, 0.45, 0.8, 0.5);
    colorPolygon(ctx, s, [[0.1, 0.45], [0.3, 0.05], [0.5, 0.45]]);
    colorPolygon(ctx, s, [[0.5, 0.45], [0.7, 0.05], [0.9, 0.45]]);
    penLine(ctx, s, 0.1, 0.45, 0.9, 0.95);
    penLine(ctx, s, 0.9, 0.45, 0.1, 0.95);
  },
  ulepszonyPodwHalabardnik: (ctx, s) => {
    colorRect(ctx, s, 0.1, 0.45, 0.8, 0.5);
    colorPolygon(ctx, s, [[0.1, 0.45], [0.3, 0.05], [0.5, 0.45]]);
    colorPolygon(ctx, s, [[0.5, 0.45], [0.7, 0.05], [0.9, 0.45]]);
    penLine(ctx, s, 0.1, 0.45, 0.9, 0.95);
    penLine(ctx, s, 0.9, 0.45, 0.1, 0.95);
    drawUpgradeStar(ctx, s, 0.5, 0.7);
  },
  // Płonący oszczepnik: oszczepnik (kwadrat z kropką) z płomykiem u góry
  plonacyOszczepnik: (ctx, s) => {
    drawJavelinBase(ctx, s);
    const playerColor = ctx.fillStyle;
    ctx.fillStyle = "#ff7a1a";                     // pomarańczowy płomień
    colorPolygon(ctx, s, [[0.35, 0.35], [0.4, 0.15], [0.5, 0.25], [0.6, 0.05], [0.68, 0.35]]);
    ctx.fillStyle = playerColor;
  },
  // Opancerzony słoń trykacz: ciemny pancerz i kieł z przodu
  slonTrykacz: (ctx, s) => {
    drawElephantBase(ctx, s, "#8a8a8a");
    drawArmor(ctx, s, 0.15, 1.3, 0.7);
    drawArmor(ctx, s, 2.15, 1.3, 0.7);
    penLine(ctx, s, 1.2, 0.8, 0.85, 0.2);          // kły
    penLine(ctx, s, 1.8, 0.8, 2.15, 0.2);
  },
  // Shurikeniarz: kwadrat z dwoma shurikenami na górnych rogach.
  // Shurikeny lekko wystają poza kratkę, ale nie zajmują dodatkowych pól (wg autora gry).
  shurikeniarz: (ctx, s) => {
    colorRect(ctx, s, 0, 0, 1, 1);
    drawShuriken(ctx, s, 0.12, 0.12);
    drawShuriken(ctx, s, 0.88, 0.12);
  },
  // Kawaleria z łukiem: małe L z łukiem
  kawaleriaZLukiem: (ctx, s) => {
    drawSmallL(ctx, s);
    drawBow(ctx, s, 1.2, 1.4, 0.5);
  },
  // Ułan z pancerzem płytowym: ułan z falkami pancerza
  ulanZPancerzem: (ctx, s) => {
    colorPolygon(ctx, s, [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [0, 2]]);
    penArrow(ctx, s, 0.25, 1.75, 1.75, 0.25);
    drawArmor(ctx, s, 0.1, 1.55, 0.6);
  },
  // Słoń z taranem: brązowa belka taranu przez głowę
  slonZTaranem: (ctx, s) => {
    drawElephantBase(ctx, s);
    const playerColor = ctx.fillStyle;
    ctx.fillStyle = "#8d6e63";
    colorRect(ctx, s, 1.35, 0.05, 0.3, 0.9);
    ctx.fillStyle = playerColor;
  },
  // Mamut: duży szary słoń (1 + podstawa 3×3); na górze brązowa głowa,
  // a pod nią dwa kwadraty w kolorze gracza, jeden za drugim (wg autora gry)
  mamut: (ctx, s) => {
    const playerColor = ctx.fillStyle;
    ctx.fillStyle = "#b5b5b5";                     // szare ciało
    colorPolygon(ctx, s, [[1, 0], [2, 0], [2, 1], [3, 1], [3, 4], [0, 4], [0, 1], [1, 1]]);
    ctx.fillStyle = "#8d6e63";                     // brązowa głowa
    colorRect(ctx, s, 1, 0, 1, 1);
    ctx.fillStyle = playerColor;                   // dwa kwadraty w kolorze gracza
    colorRect(ctx, s, 1, 1, 1, 1);
    colorRect(ctx, s, 1, 2, 1, 1);
  },
  // Słoń opancerzony: ciemny pancerz z falkami
  slonOpancerzony: (ctx, s) => {
    drawElephantBase(ctx, s, "#8a8a8a");
    drawArmor(ctx, s, 0.15, 1.3, 0.7);
    drawArmor(ctx, s, 2.15, 1.3, 0.7);
  },
  ulepszonySlonOpanc: (ctx, s) => {
    drawElephantBase(ctx, s, "#8a8a8a");
    drawArmor(ctx, s, 0.15, 1.3, 0.7);
    drawArmor(ctx, s, 2.15, 1.3, 0.7);
    drawUpgradeStar(ctx, s, 1.5, 0.5);
  },
  // Super łucznik: koło z czerwonym listkiem (piórem)
  superLucznik: (ctx, s) => {
    colorCircle(ctx, s, 0.45, 0.55, 0.38);
    const playerColor = ctx.fillStyle;
    ctx.fillStyle = "#d63031";
    colorPolygon(ctx, s, [[0.6, 0.3], [0.95, 0.05], [0.8, 0.45]]);
    ctx.fillStyle = playerColor;
  },
  ulepszonySuperLucznik: (ctx, s) => {
    colorCircle(ctx, s, 0.45, 0.55, 0.38);
    const playerColor = ctx.fillStyle;
    ctx.fillStyle = "#d63031";
    colorPolygon(ctx, s, [[0.6, 0.3], [0.95, 0.05], [0.8, 0.45]]);
    ctx.fillStyle = playerColor;
    drawUpgradeStar(ctx, s, 0.45, 0.58);
  },
  // Kawaleria z łukiem 2: małe L z łukiem i strzałą
  kawaleriaZLukiem2: (ctx, s) => {
    drawSmallL(ctx, s);
    drawBow(ctx, s, 1.2, 1.4, 0.5);
    penArrow(ctx, s, 0.3, 1.4, 1.5, 1.4);
  },
  ulepszonaKawaleriaZLukiem2: (ctx, s) => {
    drawSmallL(ctx, s);
    drawBow(ctx, s, 1.2, 1.4, 0.5);
    penArrow(ctx, s, 0.3, 1.4, 1.5, 1.4);
    drawUpgradeStar(ctx, s, 1.5, 0.4);
  },
  // Opancerzony paladyn: paladyn z falkami pancerza
  opancerzonyPaladyn: (ctx, s) => {
    drawSmallL(ctx, s);
    penArrow(ctx, s, 1.5, 1.8, 1.5, 0.25);
    drawArmor(ctx, s, 0.15, 1.45, 0.6);
  },
  // Zwiadowca: kwadrat z łukiem
  zwiadowca: (ctx, s) => {
    colorRect(ctx, s, 0, 0, 1, 1);
    drawBow(ctx, s, 0.35, 0.5, 0.45);
  },

  // ----- TAJNE (tylko z kodu w EDYTORZE) -----
  // Jeż 2×2: brązowe kolce, brzuszek w kolorze gracza, pyszczek w prawo
  // i żółta tabliczka trzymana przed sobą
  jez: (ctx, s) => {
    const playerColor = ctx.fillStyle;
    // Kolce - brązowy zygzak na plecach
    ctx.fillStyle = "#6d4c41";
    colorPolygon(ctx, s, [
      [0.1, 1.7], [0.02, 1.3], [0.22, 1.22], [0.08, 0.85], [0.38, 0.82], [0.32, 0.45],
      [0.62, 0.58], [0.72, 0.18], [0.98, 0.48], [1.2, 0.15], [1.3, 0.58], [1.58, 0.45],
      [1.45, 0.95], [1.3, 1.7],
    ]);
    // Brzuszek w kolorze gracza
    ctx.fillStyle = playerColor;
    ctx.beginPath();
    ctx.ellipse(0.85 * s, 1.4 * s, 0.68 * s, 0.42 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pyszczek, nosek i oczko
    ctx.fillStyle = "#f3d9b1";
    colorPolygon(ctx, s, [[1.28, 0.95], [1.9, 1.32], [1.28, 1.62]]);
    inkDot(ctx, s, 1.88, 1.32, 0.08);
    inkDot(ctx, s, 1.45, 1.16, 0.06);
    // Tabliczka: patyk + żółta kartka z "napisem" (kreski)
    penLine(ctx, s, 0.75, 1.95, 0.75, 1.55);
    ctx.fillStyle = "#ffe066";
    colorRect(ctx, s, 0.35, 1.05, 0.8, 0.5);
    penLine(ctx, s, 0.45, 1.2, 1.05, 1.2);
    penLine(ctx, s, 0.45, 1.38, 0.9, 1.38);
    ctx.fillStyle = playerColor;
  },

  // Kot 1×2: głowa z uszami na górze, tułów w kolorze gracza na dole
  // i czarny rysunkowy karabin w łapach
  kotAk: (ctx, s) => {
    // Głowa z uszami
    colorPolygon(ctx, s, [
      [0.15, 0.95], [0.15, 0.32], [0.08, 0.05], [0.38, 0.2], [0.62, 0.2],
      [0.92, 0.05], [0.85, 0.32], [0.85, 0.95],
    ]);
    inkDot(ctx, s, 0.36, 0.5, 0.07);                         // oczy
    inkDot(ctx, s, 0.64, 0.5, 0.07);
    inkPolygon(ctx, s, [[0.44, 0.66], [0.56, 0.66], [0.5, 0.74]]);  // nosek
    penLine(ctx, s, 0.3, 0.72, 0.02, 0.66);                  // wąsy
    penLine(ctx, s, 0.7, 0.72, 0.98, 0.66);
    // Tułów
    colorRect(ctx, s, 0.2, 1.0, 0.6, 0.95);
    // Karabin po skosie: kolba + korpus, magazynek i lufa
    inkPolygon(ctx, s, [[0.08, 1.62], [0.58, 1.36], [0.64, 1.47], [0.14, 1.74]]);
    inkPolygon(ctx, s, [[0.42, 1.5], [0.5, 1.46], [0.58, 1.66], [0.49, 1.7]]);
    penLine(ctx, s, 0.6, 1.4, 0.96, 1.21);
  },

  // Żaba 2×2 widziana z góry: zielone nogi i ciało w ciemnozielone kropki
  // i wyłupiaste oczy
  zaba: (ctx, s) => {
    const playerColor = ctx.fillStyle;
    ctx.fillStyle = "#7cb342";   // zielony
    // Przednie łapki (w górę i na boki) i duże tylne nogi (w dół, zgięte)
    colorPolygon(ctx, s, [[0.75, 0.75], [0.3, 0.55], [0.15, 0.2], [0.35, 0.25], [0.45, 0.5], [0.8, 0.6]]);
    colorPolygon(ctx, s, [[1.25, 0.75], [1.7, 0.55], [1.85, 0.2], [1.65, 0.25], [1.55, 0.5], [1.2, 0.6]]);
    colorPolygon(ctx, s, [[0.7, 1.4], [0.2, 1.2], [0.1, 1.9], [0.45, 1.75], [0.35, 1.45], [0.75, 1.6]]);
    colorPolygon(ctx, s, [[1.3, 1.4], [1.8, 1.2], [1.9, 1.9], [1.55, 1.75], [1.65, 1.45], [1.25, 1.6]]);
    // Ciało (owal)
    ctx.beginPath();
    ctx.ellipse(1 * s, 1.08 * s, 0.48 * s, 0.68 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ciemnozielone kropki na plecach (różne rozmiary - jak prawdziwe cętki)
    ctx.fillStyle = "#33691e";
    const spots = [
      [1.0, 0.9, 0.09], [0.78, 1.05, 0.07], [1.22, 1.08, 0.08], [0.95, 1.25, 0.1],
      [0.72, 1.35, 0.06], [1.25, 1.38, 0.07], [1.05, 1.52, 0.08], [0.82, 1.6, 0.06],
      [1.18, 0.75, 0.05], [0.8, 0.78, 0.05],
    ];
    for (const [x, y, r] of spots) {
      // Samo wypełnienie, BEZ czarnej obwódki - inaczej kropki wyglądają na czarne
      ctx.beginPath();
      ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wyłupiaste oczy
    ctx.fillStyle = "#ffffff";
    colorCircle(ctx, s, 0.8, 0.5, 0.13);
    colorCircle(ctx, s, 1.2, 0.5, 0.13);
    inkDot(ctx, s, 0.8, 0.48, 0.06);
    inkDot(ctx, s, 1.2, 0.48, 0.06);
    ctx.fillStyle = playerColor;
  },

  // Chicken Jockey 2×2 z boku: biały kurczak (dziobem w prawo),
  // a na nim mały zielony zombiak w koszulce w kolorze gracza.
  // Po kodzie wieży (unit.riders > 1) zombiaki stoją jeden na drugim - jak wieża z klocków.
  chickenJockey: (ctx, s, unit) => {
    const playerColor = ctx.fillStyle;
    const riders = (unit && unit.riders) || 1;
    // --- KURCZAK ---
    // Żółte nóżki i stopy (rysujemy najpierw, żeby brzuch je przykrył od góry)
    ctx.fillStyle = "#f2d16b";
    colorRect(ctx, s, 0.72, 1.65, 0.08, 0.27);
    colorRect(ctx, s, 1.02, 1.65, 0.08, 0.27);
    colorRect(ctx, s, 0.62, 1.88, 0.28, 0.07);
    colorRect(ctx, s, 0.92, 1.88, 0.28, 0.07);
    // Białe ciało z ogonkiem z tyłu (po lewej)
    ctx.fillStyle = "#f5f5f5";
    colorPolygon(ctx, s, [[0.1, 0.8], [0.4, 1.0], [1.45, 1.0], [1.45, 1.6], [1.25, 1.72], [0.45, 1.72], [0.2, 1.45]]);
    // Skrzydło (jaśniejsza szarość na boku)
    ctx.fillStyle = "#d9d9d9";
    colorPolygon(ctx, s, [[0.55, 1.2], [1.1, 1.2], [1.0, 1.5], [0.65, 1.5]]);
    // Głowa (biały klocek z przodu)
    ctx.fillStyle = "#f5f5f5";
    colorRect(ctx, s, 1.3, 0.55, 0.45, 0.6);
    // Dziób (pomarańczowy) i czerwony "korale" pod dziobem
    ctx.fillStyle = "#e0a040";
    colorRect(ctx, s, 1.75, 0.72, 0.2, 0.17);
    ctx.fillStyle = "#d32f2f";
    colorRect(ctx, s, 1.72, 0.89, 0.12, 0.16);
    // Oko kurczaka
    inkDot(ctx, s, 1.6, 0.7, 0.05);

    // --- ZOMBIAKI (wieża) ---
    // Rysujemy najwyżej 3 - więcej by się nie zmieściło w 2 kratkach wysokości.
    // Im więcej zombiaków, tym są mniejsze (scale), żeby cała wieża weszła nad kurczaka.
    // W bok pomniejszamy słabiej niż w górę - zombiaki są wtedy krępe jak klocki, a nie chude jak patyki.
    const shown = Math.min(riders, 3);
    const scaleY = 1 / shown;
    const scaleX = (1 + scaleY) / 2;
    const riderHeight = 1.02 * scaleY;  // wysokość jednego zombiaka (od głowy do siedzenia)
    const backY = 1.05;                 // grzbiet kurczaka - tu siedzi najniższy zombiak
    // Od dołu do góry: każdy następny stoi na głowie poprzedniego
    for (let i = 0; i < shown; i++) {
      const x = 0.73 - 0.25 * scaleX;             // środek głowy zawsze w tym samym miejscu
      const y = backY - (i + 1) * riderHeight;     // lewy górny róg głowy
      drawZombieRider(ctx, s, x, y, scaleX, scaleY, playerColor, i === 0);
    }
    // Wieża wyższa niż 3: liczba jeźdźców na lewo od wieży, np. "×7"
    if (riders > 3) {
      ctx.font = "bold " + Math.round(0.4 * s) + "px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = Math.max(2, s * 0.08);
      ctx.strokeStyle = "#ffffff";   // biała obwódka, żeby liczbę było widać na każdym tle
      ctx.strokeText("×" + riders, 0.24 * s, 0.68 * s);
      ctx.fillStyle = "#1a1a1a";
      ctx.fillText("×" + riders, 0.24 * s, 0.68 * s);
      ctx.strokeStyle = "#1a1a1a";
    }
    ctx.fillStyle = playerColor;
  },
};

// Jeden zombiak-jeździec Chicken Jockeya.
// (x, y) = lewy górny róg głowy (w kratkach),
// scaleX, scaleY = wielkość w bok i w górę (1 = pełny rozmiar),
// legDown = true: noga zwisa na boku kurczaka (tylko najniższy zombiak, reszta stoi na głowach)
function drawZombieRider(ctx, s, x, y, scaleX, scaleY, playerColor, legDown) {
  // Prostokąt w "zombiakowych" współrzędnych: przesunięty do (x, y) i pomniejszony
  function part(px, py, w, h) {
    colorRect(ctx, s, x + px * scaleX, y + py * scaleY, w * scaleX, h * scaleY);
  }
  // Mała czarna kreska-oko (też przesunięta i pomniejszona)
  function eye(px) {
    inkPolygon(ctx, s, [
      [x + px * scaleX, y + 0.15 * scaleY], [x + (px + 0.1) * scaleX, y + 0.15 * scaleY],
      [x + (px + 0.1) * scaleX, y + 0.2 * scaleY], [x + px * scaleX, y + 0.2 * scaleY],
    ]);
  }
  // Małe zombiaki rysujemy cieńszym długopisem - inaczej byłyby same kreski
  const normalLine = ctx.lineWidth;
  ctx.lineWidth = Math.max(1, normalLine * Math.max(scaleY, 0.5));

  // Ciemnoniebieskie spodnie (siedzi okrakiem)
  ctx.fillStyle = "#3949ab";
  part(0.07, 0.75, 0.42, 0.27);
  if (legDown) part(0.32, 0.97, 0.17, 0.32);
  // Koszulka w KOLORZE GRACZA - po niej widać, czyja to jednostka
  ctx.fillStyle = playerColor;
  part(0.07, 0.35, 0.38, 0.42);
  // Zielone ręce wyciągnięte do przodu (jak każdy porządny zombiak)
  ctx.fillStyle = "#6aa84f";
  part(0.37, 0.39, 0.55, 0.13);
  // Zielona kwadratowa głowa
  part(0, 0, 0.5, 0.4);
  // Czarne, zaspane oczy - krótkie poziome kreski
  eye(0.12);
  eye(0.31);

  ctx.lineWidth = normalLine;
}

// =====================================================
//  RYSUNKI BUDOWLI (mury, bramy, wieże, zamek, dom)
//  Tu ctx.fillStyle = PEŁNY kolor gracza (budowle są mocniej pokolorowane niż jednostki).
//  Szare i brązowe części malujemy własnym kolorem, a kolor gracza pokazuje, czyja to budowla.
// =====================================================

const STONE_COLOR = "#a3a3a3";   // szary kamień
const WOOD_COLOR = "#8d6e63";    // brązowe drewno
const DARK_WOOD_COLOR = "#5d4037";

// Maluje kształt innym kolorem (np. szarym), a potem przywraca kolor gracza
function withColor(ctx, color, drawFn) {
  const playerColor = ctx.fillStyle;
  ctx.fillStyle = color;
  drawFn();
  ctx.fillStyle = playerColor;
}

// Mała chorągiewka w kolorze gracza (pokazuje, czyja to budowla)
function drawFlag(ctx, s, x, y) {
  penLine(ctx, s, x, y, x, y + 0.45);
  colorPolygon(ctx, s, [[x, y], [x + 0.4, y + 0.12], [x, y + 0.24]]);
}

// Brama: prostokąt 2×2 z łukiem i kratą w środku. wallColor = drewno albo kamień
function drawGate(ctx, s, wallColor) {
  withColor(ctx, wallColor, () => colorRect(ctx, s, 0, 0, 2, 2));
  // Otwór bramy: łuk u góry, proste boki
  ctx.beginPath();
  ctx.moveTo(0.4 * s, 2 * s);
  ctx.lineTo(0.4 * s, 1.1 * s);
  ctx.arc(1 * s, 1.1 * s, 0.6 * s, Math.PI, 0);
  ctx.lineTo(1.6 * s, 2 * s);
  ctx.closePath();
  withColor(ctx, "#f2f2f2", () => ctx.fill());
  ctx.stroke();
  // Krata w otworze
  ctx.save();
  ctx.clip();                       // rysujemy TYLKO w środku otworu
  for (const x of [0.7, 1, 1.3]) penLine(ctx, s, x, 0.4, x, 2);
  for (const y of [1.2, 1.5, 1.8]) penLine(ctx, s, 0.4, y, 1.6, y);
  ctx.restore();
}

const BUILDING_DRAWINGS = {
  // Dom 2×2: czerwony kwadrat z kreskami jak w zeszycie
  dom: (ctx, s) => {
    colorRect(ctx, s, 0, 0, 2, 2);
    penLine(ctx, s, 1, 0, 1, 2);
    penLine(ctx, s, 0, 1, 2, 1);
  },

  // Palisada: trzy zaostrzone pale w kolorze gracza
  palisada: (ctx, s) => {
    for (let i = 0; i < 3; i++) {
      const x = i / 3;
      colorPolygon(ctx, s, [[x, 1], [x, 0.35], [x + 1 / 6, 0], [x + 1 / 3, 0.35], [x + 1 / 3, 1]]);
    }
  },

  // Mur: szare cegły z paskiem w kolorze gracza na górze
  mur: (ctx, s) => {
    withColor(ctx, STONE_COLOR, () => colorRect(ctx, s, 0, 0, 1, 1));
    colorRect(ctx, s, 0, 0, 1, 0.3);
    penLine(ctx, s, 0, 0.65, 1, 0.65);
    penLine(ctx, s, 0.5, 0.3, 0.5, 0.65);
    penLine(ctx, s, 0.25, 0.65, 0.25, 1);
    penLine(ctx, s, 0.75, 0.65, 0.75, 1);
  },

  // Brama drewniana: brązowa, z kratą i chorągiewką
  bramaDrewniana: (ctx, s) => {
    drawGate(ctx, s, WOOD_COLOR);
    drawFlag(ctx, s, 1, 0.05);
  },

  // Brama kamienna: szara, z blankami na górze, kratą i chorągiewką
  bramaKamienna: (ctx, s) => {
    drawGate(ctx, s, STONE_COLOR);
    for (const x of [0, 0.6, 1.2, 1.7]) {
      withColor(ctx, "#f2f2f2", () => colorRect(ctx, s, x + 0.15, 0, 0.15, 0.15));  // przerwy między blankami
    }
    drawFlag(ctx, s, 1, 0.2);
  },

  // Wieża drewniana 1×3: ciemny dach, pasek w kolorze gracza, brązowy korpus z okienkiem
  wiezaDrewniana: (ctx, s) => {
    withColor(ctx, DARK_WOOD_COLOR, () => colorPolygon(ctx, s, [[0, 1], [0.5, 0.05], [1, 1]]));
    withColor(ctx, WOOD_COLOR, () => colorRect(ctx, s, 0, 1, 1, 2));
    colorRect(ctx, s, 0, 1, 1, 0.35);
    withColor(ctx, "#f2f2f2", () => colorRect(ctx, s, 0.35, 1.6, 0.3, 0.45));
  },

  // Wieża z kamienia 1×2: szara z blankami, drzwiami i kropką w kolorze gracza
  wiezaKamienna: (ctx, s) => {
    withColor(ctx, STONE_COLOR, () => {
      colorRect(ctx, s, 0, 0.25, 1, 1.75);
      colorRect(ctx, s, 0, 0, 0.3, 0.25);
      colorRect(ctx, s, 0.35, 0, 0.3, 0.25);
      colorRect(ctx, s, 0.7, 0, 0.3, 0.25);
    });
    colorCircle(ctx, s, 0.5, 0.85, 0.14);
    withColor(ctx, "#5f6b7a", () => colorPolygon(ctx, s, [[0.3, 2], [0.3, 1.6], [0.5, 1.4], [0.7, 1.6], [0.7, 2]]));
  },

  // Zamek: szary, z dwiema wieżyczkami (prawa w kolorze gracza) i dwiema bramami
  zamek: (ctx, s) => {
    withColor(ctx, STONE_COLOR, () =>
      colorPolygon(ctx, s, [[0, 0], [1, 0], [1, 1], [2, 1], [2, 0], [3, 0], [3, 1], [4, 1], [4, 3], [0, 3]])
    );
    colorRect(ctx, s, 2, 0, 1, 1);                                   // wieżyczka w kolorze gracza
    withColor(ctx, "#5f6b7a", () =>                                  // lewe drzwi (ciemne)
      colorPolygon(ctx, s, [[0.9, 3], [0.9, 2.1], [1.3, 1.7], [1.7, 2.1], [1.7, 3]])
    );
    colorPolygon(ctx, s, [[2.3, 3], [2.3, 2.1], [2.7, 1.7], [3.1, 2.1], [3.1, 3]]);  // prawe drzwi w kolorze gracza
  },
};

// =====================================================
//  UKOŚNE MURY I PALISADY
//  Gdy kawałek muru łączy się z sąsiadami TYLKO po skosie, rysujemy go jako ukośny pasek.
//  Tu (0, 0) to ŚRODEK kratki, a pasek leży poziomo - game.js obraca go o 45°.
//  Pasek ma długość przekątnej kratki (√2 ≈ 1.41), więc sięga od rogu do rogu.
// =====================================================

const HALF_DIAGONAL = Math.SQRT2 / 2;   // połowa przekątnej kratki (ok. 0.71)

const WALL_DIAGONAL_DRAWINGS = {
  // Palisada: 4 zaostrzone pale w rzędzie
  palisada: (ctx, s) => {
    const stake = (HALF_DIAGONAL * 2) / 4;   // szerokość jednego pala
    for (let i = 0; i < 4; i++) {
      const x = -HALF_DIAGONAL + i * stake;
      colorPolygon(ctx, s, [[x, 0.22], [x, -0.08], [x + stake / 2, -0.32], [x + stake, -0.08], [x + stake, 0.22]]);
    }
  },

  // Mur: szary pasek cegieł z paskiem w kolorze gracza
  mur: (ctx, s) => {
    const L = HALF_DIAGONAL;
    withColor(ctx, STONE_COLOR, () => colorRect(ctx, s, -L, -0.24, 2 * L, 0.48));
    colorRect(ctx, s, -L, -0.24, 2 * L, 0.14);
    penLine(ctx, s, -L, 0.07, L, 0.07);
    for (const x of [-0.35, 0, 0.35]) penLine(ctx, s, x, -0.1, x, 0.07);
    for (const x of [-0.53, -0.18, 0.18, 0.53]) penLine(ctx, s, x, 0.07, x, 0.24);
  },
};
