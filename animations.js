// =====================================================
//  ANIMACJE WALKI
//  Każdy atak ma krótką animację zależną od tego, KTO atakuje:
//  machnięcie mieczem, pchnięcie włócznią, strzała, kula armatnia, język żaby...
//  Potem trafiony mruga na czerwono, a pokonany powoli blednie i znika.
//
//  To TYLKO obrazek - obrażenia liczy attack() z rules.js od razu.
//  Dlatego zniszczony cel nie istnieje już w game.objects: rysujemy jego kopię ("ducha").
//
//  Plik nie rysuje niczego przy wczytaniu (same dane i funkcje), więc testy w Node
//  mogą go wczytać. Rysuje dopiero drawAttackEffects() - woła ją game.js co klatkę.
// =====================================================

// --- Style ataku: który atakujący ma którą animację ---
// Każda jednostka z atakiem i każdy strzelający budynek MUSI tu być (pilnuje tego test).
const ATTACK_STYLE_GROUPS = {
  // Machnięcie mieczem (albo pałką) nad atakującym, w stronę celu
  sword: ["piechur", "piechurUlepszony", "chlopUlepszony", "kawaleria1", "kawaleria2", "ciezkaKawaleria",
          "paladyn", "ulepszonyPaladyn", "opancerzonyPaladyn", "chickenJockey"],
  // Pchnięcie: grot wysuwa się do celu i wraca (działa też na dalszy zasięg - długa broń)
  thrust: ["wlocznik", "pikinier", "halabardnik", "podwojnyHalabardnik", "ulepszonyPodwHalabardnik",
           "ulan", "ulanZPancerzem", "wojownikOrlow", "eWojownikOrlow", "eWojownikOrlowUl"],
  // Strzała lecąca łukiem (łucznicy, łucznicy na słoniach, wieże i zamek)
  arrow: ["lucznik", "wyszkolonyLucznik", "lucznikKompozytowy", "ulepszonyLucznikKomp", "superLucznik",
          "ulepszonySuperLucznik", "kawaleriaZLukiem", "kawaleriaZLukiem2", "ulepszonaKawaleriaZLukiem2",
          "zwiadowca", "slon", "slonOpancerzony", "ulepszonySlonOpanc", "mamut",
          "wiezaDrewniana", "wiezaKamienna", "zamek"],
  // Oszczep (dłuższy i cięższy od strzały) i płonący oszczep (z ogniem)
  javelin: ["oszczepnik", "eOszczepnik"],
  fireJavelin: ["plonacyOszczepnik"],
  // Bełt z balisty: prosto i szybko
  bolt: ["skorpion", "ulepszonySkorpion", "slonZBalista"],
  // Kula armatnia: dym przy lufie, lot łukiem, mały wybuch
  cannon: ["miniArmatka", "ulepszonaMiniArmatka", "armatkaTurbo", "ulepszonaArmatkaTurbo", "bombarda"],
  // Wirująca gwiazdka
  shuriken: ["shurikeniarz"],
  // Szarża: atakujący "rzuca się" w stronę celu i wraca
  charge: ["slonTrykacz", "slonZTaranem"],
  // Tajne jednostki z kodów
  tongue: ["zaba"],
  bullets: ["kotAk"],
  spikes: ["jez"],
};

// Odwrócona lista: klucz jednostki/budynku -> styl (np. ATTACK_STYLES.piechur === "sword")
const ATTACK_STYLES = {};
for (const style of Object.keys(ATTACK_STYLE_GROUPS)) {
  for (const key of ATTACK_STYLE_GROUPS[style]) ATTACK_STYLES[key] = style;
}

// Styl ataku obiektu. Gdyby ktoś dodał nową jednostkę i zapomniał tu wpisać - miecz (budynek: strzała)
function attackStyleOf(obj) {
  return ATTACK_STYLES[obj.type] || (obj.kind === "building" ? "arrow" : "sword");
}

// --- Czasy (w milisekundach) ---
const HIT_FLASH_MS = 500;      // ile trafiony mruga
const FADE_MS = 800;           // ile pokonany blednie
const BURST_MS = 220;          // gwiazdka "bum" w chwili trafienia
const DAMAGE_TEXT_MS = 900;    // ile widać napis "-2" nad trafionym
const BULLET_GAP_MS = 70;      // odstęp między kulkami kota

// Liczba ograniczona do przedziału [min, max]
function clampNumber(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Ile trwa lot pocisku / ruch broni. distance = odległość w kratkach.
// impact = chwila trafienia, end = koniec rysowania broni/pocisku.
function styleTiming(style, distance) {
  switch (style) {
    case "sword":  return { impact: 220, end: 380 };
    case "thrust": return { impact: 220, end: 420 };
    case "charge": return { impact: 200, end: 420 };
    case "tongue": return { impact: 300, end: 600 };
    case "spikes": return { impact: 180, end: 260 };
    case "arrow": {
      const flight = clampNumber(160 + 45 * distance, 200, 650);
      return { impact: flight, end: flight };
    }
    case "javelin":
    case "fireJavelin": {
      const flight = clampNumber(180 + 50 * distance, 220, 700);
      return { impact: flight, end: flight };
    }
    case "bolt": {
      const flight = clampNumber(100 + 25 * distance, 120, 400);
      return { impact: flight, end: flight };
    }
    case "cannon": {
      const flight = clampNumber(220 + 50 * distance, 280, 700);
      return { impact: flight, end: flight };
    }
    case "shuriken": {
      const flight = clampNumber(150 + 35 * distance, 180, 550);
      return { impact: flight, end: flight };
    }
    case "bullets": {
      const flight = bulletFlightMs(distance);
      return { impact: flight, end: 2 * BULLET_GAP_MS + flight };
    }
    default:       return { impact: 0, end: 0 };   // samo trafienie (bez broni)
  }
}

// Lot jednej kulki kota (kot strzela bardzo daleko - lot nie może trwać wieki)
function bulletFlightMs(distance) {
  return clampNumber(80 + 12 * distance, 90, 300);
}

// --- Trwające animacje ---
let attackEffects = [];
let frozenClock = null;   // tylko do zrzutów ekranu (startFightDemo): zatrzymany zegar animacji

// Aktualny czas animacji w milisekundach
function effectClock() {
  return frozenClock !== null ? frozenClock : Date.now();
}

// Kopia obiektu (z kopią kratek) - "duch", który zostaje, nawet gdy obiekt zniknie z planszy
function copyObject(obj) {
  return Object.assign({}, obj, { cells: obj.cells.map(c => ({ x: c.x, y: c.y })) });
}

// Zaczyna animację ataku: attacker uderza w target.
// destroyed = cel już zniknął z planszy, damage = ile życia zabrano (do napisu "-2").
// Wołamy PO attack() z rules.js (u siebie, u bota i - w fazie 2 - przez internet).
function startAttackEffect(attacker, target, destroyed, damage) {
  const style = attackStyleOf(attacker);
  const from = cellsCenter(attacker.cells);   // cellsCenter jest w rules.js
  const to = cellsCenter(target.cells);
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  addEffect(style, from, to, distance, attacker, target, destroyed, damage);
}

// Samo trafienie, bez broni (np. gdy nie wiadomo, kto strzelał)
function startHitEffect(target, destroyed, damage) {
  const to = cellsCenter(target.cells);
  addEffect(null, to, to, 0, null, target, destroyed, damage);
}

function addEffect(style, from, to, distance, attacker, target, destroyed, damage) {
  const timing = styleTiming(style, distance);
  // Do kiedy animacja "zajmuje" planszę (na to czeka bot). Napis "-2" może jeszcze wisieć.
  const busy = Math.max(timing.end, timing.impact + (destroyed ? FADE_MS : HIT_FLASH_MS));
  attackEffects.push({
    style: style,
    from: from,
    to: to,
    distance: distance,
    attacker: attacker ? copyObject(attacker) : null,
    target: copyObject(target),
    destroyed: destroyed,
    damage: damage,
    impact: timing.impact,
    end: timing.end,
    busy: busy,
    total: Math.max(busy, timing.impact + DAMAGE_TEXT_MS),
    startedAt: effectClock(),
  });
  playEffectSounds(style, target, destroyed, timing.impact);
}

// Dźwięki walki (sound.js): broń od razu, a trafienie albo zniszczenie - w chwili, gdy pocisk doleci
function playEffectSounds(style, target, destroyed, impactMs) {
  if (frozenClock !== null || typeof playSound !== "function") return;   // pokaz do zrzutów / testy bez dźwięku
  if (style) playSound(style);
  let hitSound = "hit";
  if (destroyed) hitSound = target.kind === "building" ? "destroyBuilding" : "destroyUnit";
  playSound(hitSound, { delay: impactMs / 1000 });
}

// Czy jakaś walka jeszcze "trwa"? (bot czeka, aż się skończy)
function isAttackAnimating() {
  const now = effectClock();
  return attackEffects.some(effect => now - effect.startedAt < effect.busy);
}

// =====================================================
//  KONIEC GRY PO ANIMACJI
//  Ostatni cios kończy grę, ale ekran zwycięstwa pokazujemy dopiero, gdy jego animacja
//  się skończy (i jeszcze chwilę potem) - inaczej tego ciosu w ogóle nie widać.
//  Jak w Minecrafcie: po pokonaniu bossa najpierw widzisz, jak znika, a dopiero potem napisy końcowe.
// =====================================================

const END_PAUSE_MS = 400;      // ile czekać po końcu walki, zanim pokaże się ekran końca
const END_MAX_WAIT_MS = 3000;  // bezpiecznik: najpóźniej po tylu ms ekran końca i tak się pokaże

let pendingEnd = null;   // { show, startedAt, quietSince } albo null (nic nie czeka)

// Zapamiętuje, co pokazać na koniec gry (show = funkcja, np. przejście na ekran zwycięstwa)
function showEndAfterFight(show) {
  pendingEnd = { show: show, startedAt: effectClock(), quietSince: null };
}

// Czy ekran końca czeka na koniec animacji?
function hasPendingEnd() {
  return pendingEnd !== null;
}

// Rezygnujemy z ekranu końca (np. gracz wyszedł do MENU w trakcie czekania)
function cancelPendingEnd() {
  pendingEnd = null;
}

// Wołane co klatkę: gdy walka ucichła na END_PAUSE_MS (albo minął bezpiecznik) - pokazujemy koniec
function updatePendingEnd() {
  if (!pendingEnd) return;
  const now = effectClock();
  if (isAttackAnimating()) {
    pendingEnd.quietSince = null;              // dalej się bije - liczymy ciszę od nowa
  } else if (pendingEnd.quietSince === null) {
    pendingEnd.quietSince = now;               // właśnie zrobiło się cicho
  }
  const quietLongEnough = pendingEnd.quietSince !== null && now - pendingEnd.quietSince >= END_PAUSE_MS;
  const waitedTooLong = now - pendingEnd.startedAt >= END_MAX_WAIT_MS;
  if (!quietLongEnough && !waitedTooLong) return;

  const show = pendingEnd.show;
  pendingEnd = null;   // najpierw czyścimy - show() zmienia ekran, a to znowu by nas zawołało
  show();
}

// Czyści wszystko (np. nowa gra)
function clearAttackEffects() {
  attackEffects = [];
  frozenClock = null;
}

// =====================================================
//  ATAKI PRZECIWNIKA PRZEZ INTERNET
//  Z bazy przychodzi cały nowy stan gry, a nie "kto kogo zaatakował".
//  Dlatego porównujemy stan PRZED i PO (jak dwa zdjęcia planszy) i zgadujemy ataki:
//   - cel = obiekt, któremu spadło życie albo który zniknął (tylko attack() w rules.js
//     zabiera życie i usuwa obiekty - ulepszenia i nowa tura życie tylko dodają),
//   - atakujący = wróg celu, któremu wzrosło attacksUsed i który ma cel w zasięgu.
// =====================================================

// Zwraca listę [{ attacker, target, destroyed, damage }]. attacker = null, gdy nie wiadomo,
// kto strzelał (np. atak i koniec tury przyszły razem - wtedy attacksUsed jest już wyzerowane).
function detectRemoteAttacks(previousGame, nextGame) {
  if (!previousGame || !nextGame) return [];
  const before = new Map(previousGame.objects.map(obj => [obj.id, obj]));
  const after = new Map(nextGame.objects.map(obj => [obj.id, obj]));

  // Kto ile razy zaatakował (attacker = obiekt z nowego stanu - tam teraz stoi;
  // oldCells = gdzie stał przedtem, bo po strzale mógł jeszcze odejść)
  const shots = [];
  for (const obj of nextGame.objects) {
    const old = before.get(obj.id);
    const used = (obj.attacksUsed || 0) - (old ? old.attacksUsed || 0 : 0);
    if (used > 0) shots.push({ attacker: obj, oldCells: old ? old.cells : obj.cells, left: used });
  }

  const hits = [];
  for (const old of previousGame.objects) {
    const now = after.get(old.id);
    const destroyed = !now;
    if (!destroyed && now.hp >= old.hp) continue;   // nic mu się nie stało
    const damage = destroyed ? old.hp : old.hp - now.hp;

    // Najbliższy wróg, który jeszcze "ma strzał" i sięga celu
    let best = null;
    for (const shot of shots) {
      if (shot.left <= 0 || shot.attacker.owner === old.owner) continue;
      // distance jest w rules.js; liczymy od nowego albo starego miejsca atakującego (bliższego)
      const reach = Math.min(distance(shot.attacker.cells, old.cells), distance(shot.oldCells, old.cells));
      if (reach > typeOf(shot.attacker).range) continue;
      if (!best || reach < best.reach) best = { shot: shot, reach: reach };
    }
    if (best) best.shot.left--;
    hits.push({ attacker: best ? best.shot.attacker : null, target: old, destroyed: destroyed, damage: damage });
  }
  return hits;
}

// Pokazuje wykryte ataki (woła applyRemoteState w game.js)
function showRemoteAttacks(previousGame, nextGame) {
  for (const hit of detectRemoteAttacks(previousGame, nextGame)) {
    if (hit.attacker) startAttackEffect(hit.attacker, hit.target, hit.destroyed, hit.damage);
    else startHitEffect(hit.target, hit.destroyed, hit.damage);
  }
}

// =====================================================
//  RYSOWANIE (woła drawGameScreen w game.js, co klatkę)
// =====================================================

// Środek (w kratkach, np. x: 3.5) -> piksele na canvasie
function centerToPixel(center) {
  return {
    x: board.offsetX + (center.x + 0.5) * board.cell,
    y: board.offsetY + (center.y + 0.5) * board.cell,
  };
}

// Łagodny start i koniec ruchu (0 -> 1)
function easeInOut(p) {
  return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
}

function drawAttackEffects() {
  const now = effectClock();
  attackEffects = attackEffects.filter(effect => now - effect.startedAt < effect.total);

  // Warstwy po kolei: duchy pod spodem, potem mruganie, broń i pociski, na końcu napisy
  for (const effect of attackEffects) drawGhostTarget(effect, now - effect.startedAt);
  for (const effect of attackEffects) drawHitFlash(effect, now - effect.startedAt);
  for (const effect of attackEffects) drawWeapon(effect, now - effect.startedAt);
  for (const effect of attackEffects) drawExplosion(effect, now - effect.startedAt);
  for (const effect of attackEffects) drawImpact(effect, now - effect.startedAt);
}

// Pokonany: do chwili trafienia stoi normalnie, potem blednie i lekko "zapada się"
function drawGhostTarget(effect, t) {
  if (!effect.destroyed) return;
  let alpha = 1;
  let sink = 0;
  if (t >= effect.impact) {
    const p = Math.min(1, (t - effect.impact) / FADE_MS);
    alpha = 1 - p;
    sink = p * board.cell * 0.25;
  }
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(0, sink);
  drawObjectPicture(effect.target);
  ctx.restore();
}

// Rysuje jednostkę albo budynek (te same funkcje, co plansza)
function drawObjectPicture(obj) {
  if (obj.kind === "unit") drawUnit(obj);
  else drawBuilding(obj);
}

// Trafiony mruga na czerwono (3 mrugnięcia)
function drawHitFlash(effect, t) {
  const since = t - effect.impact;
  if (since < 0 || since >= HIT_FLASH_MS) return;
  const blinkOn = Math.floor(since / (HIT_FLASH_MS / 6)) % 2 === 0;
  if (!blinkOn) return;
  // Pokonany blednie - mruganie razem z nim
  const fade = effect.destroyed ? 1 - Math.min(1, since / FADE_MS) : 1;
  ctx.fillStyle = "rgba(231, 76, 60, " + (0.55 * fade) + ")";
  for (const c of effect.target.cells) {
    const p = cellToPixel(c.x, c.y);
    ctx.fillRect(p.x, p.y, board.cell, board.cell);
  }
}

// Gwiazdka w chwili trafienia + unoszący się napis "-2"
function drawImpact(effect, t) {
  const since = t - effect.impact;
  if (since < 0) return;
  const to = centerToPixel(effect.to);

  if (since < BURST_MS && effect.style !== "cannon") {   // armata ma własny wybuch
    const p = since / BURST_MS;
    ctx.save();
    ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = Math.max(2, board.cell * 0.08);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const inner = board.cell * (0.15 + 0.2 * p);
      const outer = board.cell * (0.35 + 0.35 * p);
      ctx.moveTo(to.x + Math.cos(angle) * inner, to.y + Math.sin(angle) * inner);
      ctx.lineTo(to.x + Math.cos(angle) * outer, to.y + Math.sin(angle) * outer);
    }
    ctx.stroke();
    ctx.restore();
  }

  if (effect.damage && since < DAMAGE_TEXT_MS) {
    const p = since / DAMAGE_TEXT_MS;
    const topY = Math.min(...effect.target.cells.map(c => c.y));
    const y = board.offsetY + topY * board.cell - board.cell * (0.2 + 0.6 * p);
    const size = Math.max(14, board.cell * 0.55);
    ctx.save();
    ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
    ctx.font = fontFor(size, "ui");   // fontFor jest w game.js
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(3, size * 0.25);
    ctx.strokeStyle = "#ffffff";
    const text = "-" + effect.damage;
    ctx.strokeText(text, to.x, y);
    ctx.fillStyle = "#c0392b";
    ctx.fillText(text, to.x, y);
    ctx.restore();
  }
}

// Broń albo pocisk - zależnie od stylu
function drawWeapon(effect, t) {
  if (!effect.style || t >= effect.end) return;
  switch (effect.style) {
    case "sword": drawSwordSwing(effect, t); break;
    case "thrust": drawThrust(effect, t); break;
    case "charge": drawCharge(effect, t); break;
    case "tongue": drawTongue(effect, t); break;
    case "spikes": drawSpikes(effect, t); break;
    case "bullets": drawBullets(effect, t); break;
    default: drawProjectile(effect, t); break;   // strzała, oszczep, bełt, kula, shuriken
  }
}

// Kierunek od atakującego do celu (w pikselach) i kąt
function effectGeometry(effect) {
  const from = centerToPixel(effect.from);
  const to = centerToPixel(effect.to);
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  return { from: from, to: to, length: length, dx: (to.x - from.x) / length, dy: (to.y - from.y) / length,
           angle: Math.atan2(to.y - from.y, to.x - from.x) };
}

// --- Miecz: ostrze zatacza łuk przy atakującym, od lewej do prawej strony celu ---
function drawSwordSwing(effect, t) {
  const g = effectGeometry(effect);
  const cell = board.cell;
  const pivotX = g.from.x + g.dx * cell * 0.35;
  const pivotY = g.from.y + g.dy * cell * 0.35;
  const p = easeInOut(Math.min(1, t / (effect.impact * 1.3)));
  const startAngle = g.angle - 1.1;
  const angle = startAngle + 2.2 * p;
  const blade = cell * 1.15;

  ctx.save();
  // Ślad za ostrzem (szaroniebieski - biały zniknąłby na białej kartce)
  ctx.strokeStyle = "rgba(90, 110, 150, 0.35)";
  ctx.lineWidth = cell * 0.3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, blade * 0.75, startAngle, angle);
  ctx.stroke();

  ctx.translate(pivotX, pivotY);
  ctx.rotate(angle);
  // Ostrze: srebrne z czarną obwódką
  ctx.lineWidth = cell * 0.18;
  ctx.strokeStyle = "#1a1a1a";
  ctx.beginPath();
  ctx.moveTo(cell * 0.15, 0);
  ctx.lineTo(blade, 0);
  ctx.stroke();
  ctx.lineWidth = cell * 0.1;
  ctx.strokeStyle = "#d9dde3";
  ctx.stroke();
  // Jelec (poprzeczka) i rękojeść
  ctx.lineWidth = Math.max(2, cell * 0.07);
  ctx.strokeStyle = "#6d4c2f";
  ctx.beginPath();
  ctx.moveTo(cell * 0.15, -cell * 0.14);
  ctx.lineTo(cell * 0.15, cell * 0.14);
  ctx.moveTo(0, 0);
  ctx.lineTo(cell * 0.15, 0);
  ctx.stroke();
  ctx.restore();
}

// --- Pchnięcie: drzewce z grotem wysuwa się do celu i wraca ---
function drawThrust(effect, t) {
  const g = effectGeometry(effect);
  const cell = board.cell;
  const reach = t < effect.impact
    ? easeInOut(t / effect.impact)
    : 1 - (t - effect.impact) / (effect.end - effect.impact);
  const startX = g.from.x + g.dx * cell * 0.3;
  const startY = g.from.y + g.dy * cell * 0.3;
  const stopDistance = Math.max(0, g.length - cell * 0.75);
  const tipX = startX + g.dx * stopDistance * reach + g.dx * cell * 0.45;
  const tipY = startY + g.dy * stopDistance * reach + g.dy * cell * 0.45;

  ctx.save();
  ctx.lineCap = "round";
  for (const [color, width] of [["#1a1a1a", 0.13], ["#8d6e63", 0.07]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = cell * width;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
  }
  drawSpearHead(tipX, tipY, g.angle, cell * 0.3);
  ctx.restore();
}

// Grot (trójkąt) - czubek w punkcie (x, y)
function drawSpearHead(x, y, angle, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = "#b0b6bf";
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = Math.max(1.5, size * 0.12);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-size, -size * 0.4);
  ctx.lineTo(-size, size * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// --- Szarża: półprzezroczysta kopia atakującego rzuca się do celu i wraca ---
function drawCharge(effect, t) {
  if (!effect.attacker) return;
  const g = effectGeometry(effect);
  const cell = board.cell;
  const push = t < effect.impact
    ? Math.pow(t / effect.impact, 2)
    : 1 - (t - effect.impact) / (effect.end - effect.impact);
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.translate(g.dx * cell * 0.7 * push, g.dy * cell * 0.7 * push);
  drawObjectPicture(effect.attacker);
  ctx.restore();
  // Kurz spod nóg na starcie
  if (t < effect.impact) drawPuff(g.from.x - g.dx * cell * 0.6, g.from.y - g.dy * cell * 0.6, t / effect.impact, "#a1887f");
}

// Obłoczek (kurz albo dym): progress 0 -> 1 = rośnie i znika
function drawPuff(x, y, progress, color) {
  ctx.save();
  ctx.globalAlpha = 0.6 * (1 - progress);
  ctx.fillStyle = color;
  const r = board.cell * (0.15 + 0.3 * progress);
  for (const [ox, oy] of [[-0.6, 0], [0.6, 0.1], [0, -0.5]]) {
    ctx.beginPath();
    ctx.arc(x + ox * r, y + oy * r, r * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// --- Pociski: strzała, oszczep, płonący oszczep, bełt, kula armatnia, shuriken ---
// Wysokość łuku lotu (część odległości)
const ARC_HEIGHT = { arrow: 0.12, javelin: 0.1, fireJavelin: 0.1, bolt: 0, cannon: 0.18, shuriken: 0 };

// Gdzie jest pocisk w chwili p (0 = przy atakującym, 1 = w celu)
function projectilePoint(g, style, p) {
  const arc = (ARC_HEIGHT[style] || 0) * g.length * 4 * p * (1 - p);
  return { x: g.from.x + (g.to.x - g.from.x) * p, y: g.from.y + (g.to.y - g.from.y) * p - arc };
}

function drawProjectile(effect, t) {
  const g = effectGeometry(effect);
  const p = Math.min(1, t / effect.impact);
  const point = projectilePoint(g, effect.style, p);
  const ahead = projectilePoint(g, effect.style, Math.min(1, p + 0.02));
  const angle = p < 0.98 ? Math.atan2(ahead.y - point.y, ahead.x - point.x) : g.angle;
  const cell = board.cell;

  switch (effect.style) {
    case "arrow": drawArrow(point.x, point.y, angle, cell * 0.8, false); break;
    case "javelin": drawArrow(point.x, point.y, angle, cell * 1.1, true); break;
    case "fireJavelin":
      drawFlameTrail(g, effect.style, p);
      drawArrow(point.x, point.y, angle, cell * 1.1, true);
      break;
    case "bolt": drawBolt(point.x, point.y, angle, cell * 0.9); break;
    case "cannon": drawCannonball(effect, g, point, t); break;
    case "shuriken": drawShuriken(point.x, point.y, t * 0.03, cell * 0.24); break;
  }
}

// Strzała (heavy = oszczep: dłuższy i grubszy, bez lotek)
function drawArrow(x, y, angle, length, heavy) {
  const cell = board.cell;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineCap = "round";
  ctx.strokeStyle = "#5d4037";
  ctx.lineWidth = Math.max(1.5, cell * (heavy ? 0.08 : 0.05));
  ctx.beginPath();
  ctx.moveTo(-length / 2, 0);
  ctx.lineTo(length / 2 - cell * 0.1, 0);
  ctx.stroke();
  if (!heavy) {
    // Lotki z tyłu
    ctx.strokeStyle = "#c0392b";
    ctx.lineWidth = Math.max(1.5, cell * 0.05);
    ctx.beginPath();
    ctx.moveTo(-length / 2, 0);
    ctx.lineTo(-length / 2 - cell * 0.1, -cell * 0.1);
    ctx.moveTo(-length / 2, 0);
    ctx.lineTo(-length / 2 - cell * 0.1, cell * 0.1);
    ctx.stroke();
  }
  ctx.restore();
  drawSpearHead(x + Math.cos(angle) * length / 2, y + Math.sin(angle) * length / 2, angle, cell * (heavy ? 0.26 : 0.18));
}

// Ogień za płonącym oszczepem: kilka kulek ognia w miejscach, gdzie oszczep był przed chwilą
function drawFlameTrail(g, style, p) {
  ctx.save();
  for (let i = 1; i <= 5; i++) {
    const back = p - i * 0.035;
    if (back < 0) break;
    const point = projectilePoint(g, style, back);
    ctx.globalAlpha = 0.85 - i * 0.14;
    ctx.fillStyle = i % 2 === 0 ? "#ffd23f" : "#ff7a1a";
    ctx.beginPath();
    ctx.arc(point.x, point.y, board.cell * (0.26 - i * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Bełt: krótki, gruby, z dużym grotem
function drawBolt(x, y, angle, length) {
  const cell = board.cell;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineCap = "round";
  ctx.strokeStyle = "#3e2723";
  ctx.lineWidth = Math.max(2, cell * 0.1);
  ctx.beginPath();
  ctx.moveTo(-length / 2, 0);
  ctx.lineTo(length / 2 - cell * 0.15, 0);
  ctx.stroke();
  ctx.restore();
  drawSpearHead(x + Math.cos(angle) * length / 2, y + Math.sin(angle) * length / 2, angle, cell * 0.3);
}

// Kula armatnia + dym przy lufie + wybuch w celu
function drawCannonball(effect, g, point, t) {
  const cell = board.cell;
  if (t < 400) drawPuff(g.from.x + g.dx * cell * 0.5, g.from.y + g.dy * cell * 0.5, t / 400, "#9e9e9e");
  ctx.save();
  ctx.fillStyle = "#212121";
  ctx.beginPath();
  ctx.arc(point.x, point.y, cell * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";   // błysk na kuli
  ctx.beginPath();
  ctx.arc(point.x - cell * 0.05, point.y - cell * 0.05, cell * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Wybuch kuli armatniej rysujemy jako osobny krok po trafieniu (pocisk już zniknął)
function drawExplosion(effect, t) {
  const since = t - effect.impact;
  if (effect.style !== "cannon" || since < 0 || since > 300) return;
  const to = centerToPixel(effect.to);
  const p = since / 300;
  ctx.save();
  ctx.globalAlpha = 1 - p;
  ctx.fillStyle = "#ff7a1a";
  ctx.beginPath();
  ctx.arc(to.x, to.y, board.cell * (0.3 + 0.5 * p), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath();
  ctx.arc(to.x, to.y, board.cell * (0.15 + 0.3 * p), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Shuriken: wirująca czteroramienna gwiazdka
function drawShuriken(x, y, rotation, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = "#b0b6bf";
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = Math.max(1.5, size * 0.12);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? size : size * 0.35;
    const angle = i * Math.PI / 4;
    if (i === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// --- Kot: trzy szybkie kulki po kolei ---
function drawBullets(effect, t) {
  const g = effectGeometry(effect);
  const flight = bulletFlightMs(effect.distance);
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const own = t - i * BULLET_GAP_MS;
    if (own < 0 || own > flight) continue;
    const p = own / flight;
    // Błysk przy lufie na starcie każdej kulki
    if (own < 60) {
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath();
      ctx.arc(g.from.x + g.dx * board.cell * 0.6, g.from.y + g.dy * board.cell * 0.6, board.cell * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#212121";
    ctx.beginPath();
    ctx.arc(g.from.x + (g.to.x - g.from.x) * p, g.from.y + (g.to.y - g.from.y) * p, Math.max(2, board.cell * 0.07), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// --- Jeż: wachlarz kolców leci w stronę celu ---
function drawSpikes(effect, t) {
  const g = effectGeometry(effect);
  const cell = board.cell;
  const p = Math.min(1, t / effect.impact);
  ctx.save();
  ctx.globalAlpha = t < effect.impact ? 1 : 1 - (t - effect.impact) / (effect.end - effect.impact);
  ctx.strokeStyle = "#4e342e";
  ctx.lineWidth = Math.max(1.5, cell * 0.06);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = -2; i <= 2; i++) {
    const angle = g.angle + i * 0.25;
    const distance = cell * 0.4 + (g.length - cell * 0.4) * p;
    const x = g.from.x + Math.cos(angle) * distance;
    const y = g.from.y + Math.sin(angle) * distance;
    ctx.moveTo(x - Math.cos(angle) * cell * 0.25, y - Math.sin(angle) * cell * 0.25);
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

// --- Żaba: język wyciąga się do celu, wali go ("PLASK!") i wraca ---
const TONGUE_COLOR = "#ec6f8e"; // różowy język

function drawTongue(effect, t) {
  const g = effectGeometry(effect);
  // Do trafienia język się wyciąga (0 -> 1), potem wraca (1 -> 0)
  const reach = t < effect.impact ? t / effect.impact : (effect.end - t) / (effect.end - effect.impact);
  // Język wychodzi z brzegu żaby (a nie z jej środka)
  const startX = g.from.x + g.dx * board.cell * 0.7;
  const startY = g.from.y + g.dy * board.cell * 0.7;
  const tipX = startX + (g.to.x - startX) * reach;
  const tipY = startY + (g.to.y - startY) * reach;

  ctx.save();
  // Język: gruba czarna kreska, a na niej trochę cieńsza różowa (czyli różowy z obwódką)
  ctx.lineCap = "round";
  for (const [color, width] of [["#1a1a1a", 0.26], [TONGUE_COLOR, 0.16]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = board.cell * width;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
  }
  // Kulka na końcu języka
  ctx.fillStyle = TONGUE_COLOR;
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = Math.max(1.5, board.cell * 0.06);
  ctx.beginPath();
  ctx.arc(tipX, tipY, board.cell * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Trafienie: napis "PLASK!" nad celem
  if (t > effect.impact * 0.8 && t < effect.end * 0.85) {
    drawText("PLASK!", g.to.x, g.to.y - board.cell * 0.8, Math.max(14, board.cell * 0.55), "#c0392b");
  }
}

// =====================================================
//  POKAZ DO ZRZUTÓW (index.html?ekran=gra&walka=0.5)
//  Kilka przykładowych ataków "zamrożonych" w jednej chwili - żeby zobaczyć je na zrzucie.
//  progress = jak daleko jest pocisk (0 = start, 1 = trafienie). W normalnej grze nieużywane.
// =====================================================

function startFightDemo(progress) {
  clearAttackEffects();
  frozenClock = Date.now();
  // Udawana jednostka (nie trafia do game.objects): klucz, gracz, lewy górny róg
  const fake = (key, owner, x, y) => ({
    id: -1, kind: "unit", type: key, owner: owner, hp: 1,
    cells: UNIT_TYPES[key].shape.map(([dx, dy]) => ({ x: x + dx, y: y + dy })),
  });
  // [atakujący, cel] - każda para w swoim rzędzie planszy
  const pairs = [
    [fake("piechur", 0, 5, 4), fake("piechur", 1, 6, 4)],
    [fake("wlocznik", 0, 9, 4), fake("piechur", 1, 10, 4)],
    [fake("zaba", 0, 13, 3), fake("piechur", 1, 17, 3)],
    [fake("lucznik", 0, 3, 7), fake("piechur", 1, 9, 7)],
    [fake("shurikeniarz", 0, 12, 7), fake("piechur", 1, 17, 7)],
    [fake("miniArmatka", 0, 3, 10), fake("piechur", 1, 9, 10)],
    [fake("plonacyOszczepnik", 0, 12, 10), fake("piechur", 1, 17, 10)],
  ];
  for (const [attacker, target] of pairs) {
    game.objects.push(attacker, target);   // stoją na planszy jak zwykłe jednostki
    startAttackEffect(attacker, target, false, 2);
  }
  // Ustawiamy "ile czasu minęło" dla każdej animacji
  for (const effect of attackEffects) effect.startedAt = frozenClock - effect.impact * progress;

  // Mruganie po trafieniu i pokonany w połowie znikania
  const hit = fake("piechur", 1, 4, 13);
  game.objects.push(hit);
  startHitEffect(hit, false, 3);
  attackEffects[attackEffects.length - 1].startedAt = frozenClock - 10;
  startHitEffect(fake("piechur", 1, 8, 13), true, 2);
  attackEffects[attackEffects.length - 1].startedAt = frozenClock - FADE_MS * 0.4;
}
