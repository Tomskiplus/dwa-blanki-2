// =====================================================
//  "ŻYWE" ILUSTRACJE - flagi, chorągwie i ogień w powiększeniu
//  Gdy klikniesz obrazek jednostki/budynku, w dużym okienku flagi powiewają, a ogień migocze.
//  Jak? Najpierw program "wycina" flagę z obrazka - jak różdżka w programie graficznym:
//  zaznacza piksele w kolorze materiału (kremowy albo czerwony) i zostawia tylko kawałek
//  przyczepiony do drzewca (chmury nie są przyczepione, więc zostają na miejscu).
//  Potem w każdej klatce przesuwa tylko te piksele falą (sinusem): przy drzewcu nic,
//  im dalej - tym mocniej. Niebo i reszta obrazka stoją.
//  Tylko w powiększeniu. Przy "ogranicz ruch" (ustawienie systemu) - zwykły obrazek.
// =====================================================

// Rodzaje ruchu: amp = ile pikseli (na obrazku 512×512) faluje wolny koniec,
// speed = ile fal na sekundę, waves = ile fal mieści się na długości flagi
const MOTION_KINDS = {
  flag:  { amp: 6, speed: 0.8, waves: 1.3 },    // flaga na wietrze
  cloth: { amp: 3.5, speed: 0.35, waves: 0.8 }, // chorągiew wisząca na murze
  fire:  { amp: 4, speed: 2.5, waves: 2 },      // ogień
};

// Gdzie są flagi: x, y, w, h = prostokąt w pikselach obrazka (512×512), w którym program
// szuka materiału; fixed = która krawędź jest przyczepiona ("left" = drzewce po lewej,
// "top" = chorągiew wisi z góry); kind = rodzaj ruchu. Obrazki, których tu nie ma, stoją.
const ART_MOTION = {
  // --- budynki ---
  bramaDrewniana: [{ x: 285, y: 5, w: 110, h: 72, fixed: "left", kind: "flag" }],
  bramaKamienna: [{ x: 242, y: 5, w: 125, h: 72, fixed: "left", kind: "flag" }],
  koszary: [{ x: 432, y: 8, w: 80, h: 70, fixed: "left", kind: "flag" }],
  ratusz: [
    { x: 275, y: 5, w: 115, h: 65, fixed: "left", kind: "flag" },
    { x: 193, y: 290, w: 30, h: 52, fixed: "top", kind: "cloth" },
    { x: 368, y: 296, w: 25, h: 52, fixed: "top", kind: "cloth" },
  ],
  stajnia: [{ x: 410, y: 5, w: 80, h: 60, fixed: "left", kind: "flag" }],
  strzelnica: [
    { x: 95, y: 2, w: 75, h: 50, fixed: "left", kind: "flag" },
    { x: 145, y: 207, w: 42, h: 75, fixed: "top", kind: "cloth" },
    { x: 457, y: 233, w: 33, h: 82, fixed: "top", kind: "cloth" },
  ],
  uniwersytet: [
    { x: 195, y: 256, w: 42, h: 82, fixed: "top", kind: "cloth" },
    { x: 445, y: 263, w: 30, h: 75, fixed: "top", kind: "cloth" },
  ],
  wiezaDrewniana: [{ x: 274, y: 5, w: 105, h: 62, fixed: "left", kind: "flag" }],
  zamek: [
    { x: 105, y: 22, w: 65, h: 50, fixed: "left", kind: "flag" },
    { x: 414, y: 28, w: 65, h: 52, fixed: "left", kind: "flag" },
    { x: 89, y: 160, w: 33, h: 100, fixed: "top", kind: "cloth" },
    { x: 414, y: 173, w: 35, h: 88, fixed: "top", kind: "cloth" },
  ],
  // --- jednostki ---
  armatkaTurbo: [
    { x: 50, y: 15, w: 130, h: 95, fixed: "left", kind: "flag" },
    { x: 254, y: 22, w: 112, h: 62, fixed: "left", kind: "flag" },
  ],
  bombarda: [{ x: 150, y: 15, w: 92, h: 62, fixed: "left", kind: "flag" }],
  chlop: [{ x: 18, y: 50, w: 52, h: 70, fixed: "left", kind: "flag" }],
  chlopUlepszony: [{ x: 20, y: 50, w: 52, h: 70, fixed: "left", kind: "flag" }],
  ciezkaKawaleria: [{ x: 262, y: 30, w: 120, h: 50, fixed: "right", kind: "flag" }],
  halabardnik: [{ x: 18, y: 62, w: 52, h: 85, fixed: "left", kind: "flag" }],
  kawaleria2: [{ x: 255, y: 32, w: 125, h: 62, fixed: "right", kind: "flag" }],
  kotAk: [{ x: 78, y: 60, w: 45, h: 120, fixed: "left", kind: "flag" }],
  mamut: [{ x: 70, y: 5, w: 60, h: 58, fixed: "left", kind: "flag" }],
  miniArmatka: [{ x: 120, y: 12, w: 68, h: 55, fixed: "left", kind: "flag" }],
  piechur: [{ x: 25, y: 85, w: 62, h: 82, fixed: "left", kind: "flag" }],
  piechurUlepszony: [{ x: 22, y: 22, w: 62, h: 95, fixed: "left", kind: "flag" }],
  pikinier: [{ x: 18, y: 135, w: 55, h: 62, fixed: "left", kind: "flag" }],
  plonacyOszczepnik: [{ x: 325, y: 7, w: 107, h: 53, fixed: "right", kind: "fire" }],
  podwojnyHalabardnik: [
    { x: 447, y: 143, w: 33, h: 126, fixed: "top", kind: "cloth" },
    { x: 40, y: 123, w: 40, h: 133, fixed: "top", kind: "cloth" },
  ],
  skorpion: [{ x: 48, y: 12, w: 112, h: 75, fixed: "left", kind: "flag" }],
  slonOpancerzony: [{ x: 65, y: 5, w: 90, h: 80, fixed: "left", kind: "flag" }],
  slonTrykacz: [{ x: 10, y: 8, w: 160, h: 65, fixed: "right", kind: "flag" }],
  slonZBalista: [{ x: 92, y: 3, w: 122, h: 55, fixed: "right", kind: "flag" }],
  ulan: [{ x: 295, y: 28, w: 95, h: 70, fixed: "right", kind: "flag" }],
  ulanZPancerzem: [{ x: 240, y: 2, w: 140, h: 70, fixed: "right", kind: "flag" }],
  ulepszonaArmatkaTurbo: [{ x: 100, y: 15, w: 45, h: 62, fixed: "left", kind: "flag" }],
  ulepszonySkorpion: [
    { x: 76, y: 5, w: 80, h: 58, fixed: "left", kind: "flag" },
    { x: 196, y: 55, w: 35, h: 38, fixed: "left", kind: "flag" },
  ],
  wlocznik: [{ x: 28, y: 58, w: 56, h: 58, fixed: "left", kind: "flag" }],
};

const ART_SIZE_PX = 512;   // ilustracje mają 512×512
const MASK_EDGE = 14;      // kawałek materiału musi dotykać przyczepionej krawędzi (w tylu pikselach)

let artMotion = null;          // trwający ruch: { canvas, ctx, parts, startedAt, frame }
let artMotionAlways = false;   // true = ruch nawet przy "ogranicz ruch" (tylko podgląd w galerii, nie w grze)

// Czy użytkownik prosi system o mniej animacji ("ogranicz ruch")?
function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Czy piksel wygląda jak materiał flagi (kremowy albo czerwony) albo ogień
function isClothPixel(r, g, b) {
  const cream = r > 150 && r - b > 10 && g - b > 2 && g > 120;
  const red = r > 110 && r - g > 45 && r - b > 35;
  return cream || red;
}
function isFirePixel(r, g, b) {
  return r > 180 && g > 60 && r - b > 80;
}

// Zaczyna ruch dla obrazka <img> w powiększeniu (key = klucz jednostki/budynku).
// Podmienia <img> na <canvas> tej samej klasy (ten sam rozmiar i ramka z CSS).
let artAssetPrefix = "";   // strona w innym folderze (np. galeria) ustawia, gdzie są pliki gry, np. "../../"

function startArtMotion(img, key) {
  stopArtMotion();
  if (!img || (prefersReducedMotion() && !artMotionAlways)) return;
  // Gotowa animacja (art-anim.js, robi ją tools/convert-anim.js)? Ma pierwszeństwo przed flagami
  if (typeof ART_ANIMS !== "undefined" && ART_ANIMS[key]) {
    startArtAnimation(img, ART_ANIMS[key]);
    return;
  }
  const regions = ART_MOTION[key];
  if (!regions) return;
  const begin = () => {
    if (!img.isConnected) return;   // okienko zdążyło się zamknąć albo zmienić
    const canvas = document.createElement("canvas");
    canvas.width = ART_SIZE_PX;
    canvas.height = ART_SIZE_PX;
    canvas.className = img.className;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, ART_SIZE_PX, ART_SIZE_PX);
    let pixels;
    try {
      pixels = ctx.getImageData(0, 0, ART_SIZE_PX, ART_SIZE_PX).data;
    } catch (error) {
      return;   // gra otwarta z pliku (file://) - przeglądarka nie pozwala czytać pikseli; obrazek stoi
    }
    const parts = regions.map(region => buildMovingPart(pixels, region));
    img.replaceWith(canvas);
    artMotion = { canvas: canvas, ctx: ctx, parts: parts, startedAt: performance.now(), frame: 0 };
    drawArtFrame();
  };
  if (img.complete && img.naturalWidth) begin();
  else img.addEventListener("load", begin, { once: true });
}

// Zatrzymuje ruch (zamknięte okienko - nie liczymy klatek w tle)
function stopArtMotion() {
  if (!artMotion) return;
  cancelAnimationFrame(artMotion.frame);
  artMotion = null;
}

// Przygotowuje jedną flagę: maskę (które piksele się ruszają) i kopię pikseli wokół niej
function buildMovingPart(pixels, region) {
  const kind = MOTION_KINDS[region.kind];
  const margin = Math.ceil(kind.amp) + 2;   // flaga może się wychylić poza swój prostokąt
  const box = {
    x: Math.max(0, region.x - margin), y: Math.max(0, region.y - margin),
  };
  box.w = Math.min(ART_SIZE_PX, region.x + region.w + margin) - box.x;
  box.h = Math.min(ART_SIZE_PX, region.y + region.h + margin) - box.y;

  const mask = findClothMask(pixels, region);
  const zone = growZone(mask, region, box, margin);   // gdzie w ogóle coś może się zmienić
  const cloth = softClothMask(mask, region, box);     // gdzie jest materiał (miękki brzeg)

  // Kopia pikseli z pudełka (z niej bierzemy kolory w każdej klatce)
  const base = new Uint8ClampedArray(box.w * box.h * 4);
  for (let y = 0; y < box.h; y++) {
    const from = ((box.y + y) * ART_SIZE_PX + box.x) * 4;
    base.set(pixels.subarray(from, from + box.w * 4), y * box.w * 4);
  }
  return { region: region, kind: kind, box: box, zone: zone, cloth: cloth, base: base, out: new ImageData(box.w, box.h) };
}

// Maska materiału w prostokącie: piksele w kolorze materiału, z których zostaje jeden
// spójny kawałek - największy przyczepiony do drzewca (ogień: po prostu największy)
function findClothMask(pixels, region) {
  const w = region.w, h = region.h;
  const test = region.kind === "fire" ? isFirePixel : isClothPixel;
  const marked = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = ((region.y + y) * ART_SIZE_PX + region.x + x) * 4;
      if (test(pixels[i], pixels[i + 1], pixels[i + 2])) marked[y * w + x] = 1;
    }
  }
  const nearFixed = (x, y) => {
    if (region.fixed === "left") return x < MASK_EDGE;
    if (region.fixed === "right") return x >= w - MASK_EDGE;
    if (region.fixed === "top") return y < MASK_EDGE;
    return y >= h - MASK_EDGE;
  };
  // Kawałki szukamy "zalewaniem" (jak wiadro z farbą w programie graficznym)
  const label = new Int32Array(w * h).fill(-1);
  let best = -1, bestSize = 0, count = 0;
  for (let start = 0; start < w * h; start++) {
    if (!marked[start] || label[start] >= 0) continue;
    let size = 0, touches = false;
    const stack = [start];
    label[start] = count;
    while (stack.length) {
      const p = stack.pop();
      const x = p % w, y = (p - x) / w;
      size++;
      if (nearFixed(x, y)) touches = true;
      if (x > 0 && marked[p - 1] && label[p - 1] < 0) { label[p - 1] = count; stack.push(p - 1); }
      if (x < w - 1 && marked[p + 1] && label[p + 1] < 0) { label[p + 1] = count; stack.push(p + 1); }
      if (y > 0 && marked[p - w] && label[p - w] < 0) { label[p - w] = count; stack.push(p - w); }
      if (y < h - 1 && marked[p + w] && label[p + w] < 0) { label[p + w] = count; stack.push(p + w); }
    }
    if ((touches || region.kind === "fire") && size > bestSize) { best = count; bestSize = size; }
    count++;
  }
  const mask = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) if (label[p] === best) mask[p] = 1;
  return mask;
}

// Strefa, w której cokolwiek może się zmienić: materiał poszerzony o "margin"
// (flaga może się wychylić na niebo). Poza strefą piksele zawsze zostają jak w oryginale.
function growZone(mask, region, box, margin) {
  const zone = new Uint8Array(box.w * box.h);
  const ox = region.x - box.x, oy = region.y - box.y;
  for (let y = 0; y < region.h; y++) {
    for (let x = 0; x < region.w; x++) {
      if (!mask[y * region.w + x]) continue;
      for (let yy = Math.max(0, oy + y - margin); yy <= Math.min(box.h - 1, oy + y + margin); yy++) {
        for (let xx = Math.max(0, ox + x - margin); xx <= Math.min(box.w - 1, ox + x + margin); xx++) {
          zone[yy * box.w + xx] = 1;
        }
      }
    }
  }
  return zone;
}

// Maska materiału w pudełku z miękkim brzegiem (średnia z kwadratu 3×3) -
// dzięki temu brzeg flagi płynnie przechodzi w niebo, bez "schodków"
function softClothMask(mask, region, box) {
  const hard = new Float32Array(box.w * box.h);
  const ox = region.x - box.x, oy = region.y - box.y;
  for (let y = 0; y < region.h; y++) {
    for (let x = 0; x < region.w; x++) hard[(oy + y) * box.w + ox + x] = mask[y * region.w + x];
  }
  const soft = new Float32Array(box.w * box.h);
  for (let y = 0; y < box.h; y++) {
    for (let x = 0; x < box.w; x++) {
      let sum = 0, count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const yy = y + dy, xx = x + dx;
          if (yy < 0 || yy >= box.h || xx < 0 || xx >= box.w) continue;
          sum += hard[yy * box.w + xx];
          count++;
        }
      }
      soft[y * box.w + x] = sum / count;
    }
  }
  return soft;
}

// Jedna klatka: przeliczamy tylko piksele flag (reszta obrazka stoi)
function drawArtFrame() {
  if (!artMotion) return;
  // Okienko zamknięte (dowolnym sposobem)? Koniec ruchu
  if (artView.hidden || !artMotion.canvas.isConnected) {   // artView jest w ui-panel.js (albo w galerii)
    stopArtMotion();
    return;
  }
  const seconds = (performance.now() - artMotion.startedAt) / 1000;
  for (const part of artMotion.parts) drawMovingPart(artMotion.ctx, part, seconds);
  artMotion.frame = requestAnimationFrame(drawArtFrame);
}

// Każdy piksel pudełka patrzy, co "przyjeżdża" do niego z miejsca przesuniętego o falę:
//  - jeśli przyjeżdża materiał flagi - pokazuje materiał (flaga faluje),
//  - jeśli sam był flagą, a flaga "odjechała" - pokazuje niebo spod przesunięcia,
//  - jeśli to niebo i nic nie przyjeżdża - zostaje DOKŁADNIE jak w oryginale (niebo nie faluje).
function drawMovingPart(ctx, part, seconds) {
  const { region, kind, box, zone, cloth, base, out } = part;
  const data = out.data;
  const phase = seconds * kind.speed * 2 * Math.PI;
  const sideways = region.fixed === "left" || region.fixed === "right";   // flaga z boku: fala w pionie
  const length = sideways ? region.w : region.h;

  for (let y = 0; y < box.h; y++) {
    for (let x = 0; x < box.w; x++) {
      const i = y * box.w + x;
      const k = i * 4;
      if (!zone[i]) {
        data[k] = base[k]; data[k + 1] = base[k + 1]; data[k + 2] = base[k + 2]; data[k + 3] = 255;
        continue;
      }
      // d = odległość od przyczepionej krawędzi (0 = przy drzewcu, 1 = wolny koniec)
      const along = sideways ? box.x + x - region.x : box.y + y - region.y;
      let d = Math.min(1, Math.max(0, along / length));
      if (region.fixed === "right" || region.fixed === "bottom") d = 1 - d;
      const shift = kind.amp * d * Math.sin(phase - d * kind.waves * 2 * Math.PI);
      // Skąd wziąć kolor: przesunięcie bywa ułamkowe (np. 2,3 px) - mieszamy dwa sąsiednie
      // piksele (2 i 3), żeby brzegi flagi były gładkie, a nie "schodkowe"
      const from = (sideways ? y : x) - shift;
      const low = Math.floor(from);
      const mix = from - low;
      const limit = (sideways ? box.h : box.w) - 1;
      const p1 = Math.min(limit, Math.max(0, low));
      const p2 = Math.min(limit, Math.max(0, low + 1));
      const i1 = sideways ? p1 * box.w + x : y * box.w + p1;
      const i2 = sideways ? p2 * box.w + x : y * box.w + p2;
      // Ile materiału przyjeżdża (źródło) i ile materiału było tu (cel)
      const clothFrom = cloth[i1] + (cloth[i2] - cloth[i1]) * mix;
      const clothHere = cloth[i];
      const a = 1 - (1 - clothFrom) * (1 - clothHere);   // 0 = niebo zostaje, 1 = bierzemy przesunięty kolor
      const s1 = i1 * 4, s2 = i2 * 4;
      for (let c = 0; c < 3; c++) {
        const source = base[s1 + c] + (base[s2 + c] - base[s1 + c]) * mix;
        data[k + c] = base[k + c] + (source - base[k + c]) * a;
      }
      data[k + 3] = 255;
    }
  }
  ctx.putImageData(out, box.x, box.y);
}

// =====================================================
//  GOTOWE ANIMACJE (art-anim.js)
//  Podstawa = nieruchoma klatka; na niej rysujemy klatki ruszających się fragmentów
//  (np. tułów i koszyk chłopa) z arkusza. Między klatkami płynnie przenikamy.
// =====================================================

function startArtAnimation(img, anim) {
  const base = new Image();
  const sheet = new Image();
  base.src = artAssetPrefix + anim.base;
  sheet.src = artAssetPrefix + anim.sheet;
  Promise.all([base.decode(), sheet.decode()]).then(() => {
    if (!img.isConnected) return;   // okienko zdążyło się zamknąć
    const canvas = document.createElement("canvas");
    canvas.width = ART_SIZE_PX;
    canvas.height = ART_SIZE_PX;
    canvas.className = img.className;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(base, 0, 0, ART_SIZE_PX, ART_SIZE_PX);
    img.replaceWith(canvas);
    artMotion = { canvas: canvas, ctx: ctx, anim: anim, sheet: sheet, startedAt: performance.now(), frame: 0 };
    drawAnimationFrame();
  }).catch(() => {});   // pliki się nie wczytały (np. gra z pliku) - zostaje zwykły obrazek
}

function drawAnimationFrame() {
  if (!artMotion) return;
  if (artView.hidden || !artMotion.canvas.isConnected) {   // okienko zamknięte - koniec
    stopArtMotion();
    return;
  }
  const { ctx, anim, sheet } = artMotion;
  const t = (performance.now() - artMotion.startedAt) / anim.frameMs;
  const frame = Math.floor(t) % anim.frames;
  const next = (frame + 1) % anim.frames;
  const mix = t - Math.floor(t);
  const blend = mix * mix * (3 - 2 * mix);   // łagodne przejście do następnej klatki
  for (const region of anim.regions) {
    ctx.globalAlpha = 1;
    drawAnimationTile(ctx, sheet, region, frame);
    ctx.globalAlpha = blend;
    drawAnimationTile(ctx, sheet, region, next);
  }
  ctx.globalAlpha = 1;
  artMotion.frame = requestAnimationFrame(drawAnimationFrame);
}

// Klatka "index" fragmentu "region" z arkusza -> na swoje miejsce na obrazku
function drawAnimationTile(ctx, sheet, region, index) {
  const sx = (index % region.cols) * region.w;
  const sy = region.sheetY + Math.floor(index / region.cols) * region.h;
  ctx.drawImage(sheet, sx, sy, region.w, region.h, region.x, region.y, region.w, region.h);
}
