// =====================================================
//  DŹWIĘKI (i miejsce na muzykę - faza 4)
//  Nie ma tu żadnych plików dźwiękowych: każdy dźwięk powstaje "na żywo"
//  w przeglądarce (Web Audio API), z dwóch klocków:
//   - tone()  = czysty dźwięk o danej wysokości (jak struna, flet, trąbka),
//   - noise() = szum przepuszczony przez filtr (świst, uderzenie, wybuch).
//  Każdy dźwięk gry to krótki "przepis" z tych klocków (SOUND_RECIPES niżej).
//
//  Reszta gry woła tylko:  playSound("bow")  albo  playSelectSound("unit", "piechur").
//  Przeglądarka pozwala grać dopiero po pierwszym kliknięciu - do tego czasu jest cicho.
// =====================================================

const SOUND_STORAGE_KEY = "dwaBlanki.sound";   // gdzie przeglądarka pamięta wyciszenie
const EFFECTS_VOLUME = 0.55;   // głośność efektów (0..1)
const MUSIC_VOLUME = 0.16;     // głośność muzyki - ciszej niż efekty, w tle

// Ustawienia: czy grają efekty i muzyka (domyślnie tak)
const soundSettings = { music: true, effects: true };
loadSoundSettings();

let audio = null;   // { ctx, effects, music, noise } - tworzymy po pierwszym kliknięciu

function loadSoundSettings() {
  if (typeof window === "undefined") return;   // testy w Node: nie ma przeglądarki
  try {
    const saved = JSON.parse(localStorage.getItem(SOUND_STORAGE_KEY));
    if (saved) {
      soundSettings.music = saved.music !== false;
      soundSettings.effects = saved.effects !== false;
    }
  } catch (error) {
    // zepsuty zapis - zostają ustawienia domyślne
  }
}

function saveSoundSettings() {
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, JSON.stringify(soundSettings));
  } catch (error) {
    // np. tryb prywatny bez zapisu - trudno, ustawienie działa do odświeżenia strony
  }
}

// Pierwsze kliknięcie/dotknięcie/klawisz: tworzymy "mikser" dźwięku albo go budzimy
function unlockAudio() {
  if (!audio) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;   // bardzo stara przeglądarka - gra bez dźwięku
    const ctx = new AudioContextClass();
    // Kompresor = "bezpiecznik": kilka głośnych dźwięków naraz nie zacznie charczeć
    const limiter = ctx.createDynamicsCompressor();
    limiter.connect(ctx.destination);
    const effects = ctx.createGain();
    effects.gain.value = soundSettings.effects ? EFFECTS_VOLUME : 0;
    effects.connect(limiter);
    const music = ctx.createGain();
    music.gain.value = soundSettings.music ? MUSIC_VOLUME : 0;
    music.connect(limiter);
    audio = { ctx: ctx, effects: effects, music: music, noise: makeNoiseBuffer(ctx) };
    preloadVoiceClips();   // nagrania głosów wczytują się w tle (żeby przy zaznaczeniu nie było czekania)
  }
  if (audio.ctx.state === "suspended") audio.ctx.resume();
}

// 1 sekunda białego szumu (losowe liczby) - z niej robimy świsty i uderzenia
function makeNoiseBuffer(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

// Nasłuchujemy pierwszego gestu na całej stronie (tylko w przeglądarce, nie w testach)
if (typeof document !== "undefined") {
  for (const type of ["pointerdown", "touchend", "keydown", "click"]) {
    document.addEventListener(type, unlockAudio, true);
  }
}

// =====================================================
//  KLOCKI DŹWIĘKU
//  Przepis ustawia te trzy zmienne, a tone()/noise() same je uwzględniają:
// =====================================================
let recipeDelay = 0;    // za ile sekund zacząć cały przepis (np. trafienie po locie strzały)
let recipePitch = 1;    // mnożnik wysokości (ulepszone jednostki brzmią wyżej)
let recipeVolume = 1;   // mnożnik głośności

// Czysty dźwięk. Opcje:
//  freq (Hz), to = do jakiej wysokości "zjechać", via = przez jaką (np. "i-haaa" konia),
//  dur (s), type ("sine", "triangle", "square", "sawtooth"), gain (0..1), attack (s),
//  delay (s), filter = przytłumienie wysokich tonów (Hz), vibrato = { rate (Hz), depth (Hz) }
function tone(o) {
  const ctx = audio.ctx;
  const t0 = ctx.currentTime + recipeDelay + (o.delay || 0);
  const dur = o.dur;
  const freq = o.freq * recipePitch;

  const osc = ctx.createOscillator();
  osc.type = o.type || "sine";
  osc.frequency.setValueAtTime(freq, t0);
  if (o.via) osc.frequency.linearRampToValueAtTime(o.via * recipePitch, t0 + dur * 0.4);
  if (o.to) osc.frequency.linearRampToValueAtTime(o.to * recipePitch, t0 + dur);

  const gain = ctx.createGain();
  envelope(gain.gain, t0, dur, (o.gain || 0.2) * recipeVolume, o.attack || 0.005);

  let last = osc;
  if (o.filter) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = o.filter;
    osc.connect(filter);
    last = filter;
  }
  last.connect(gain);
  gain.connect(o.out || audio.effects);

  if (o.vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = o.vibrato.rate;
    depth.gain.value = o.vibrato.depth * recipePitch;
    lfo.connect(depth);
    depth.connect(osc.frequency);
    lfo.start(t0);
    lfo.stop(t0 + dur + 0.05);
  }
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Szum przez filtr. Opcje: dur, gain, delay, attack,
//  type ("lowpass" = głuche, "highpass" = syczące, "bandpass" = świst), freq (Hz), to (Hz), q (ostrość)
function noise(o) {
  const ctx = audio.ctx;
  const t0 = ctx.currentTime + recipeDelay + (o.delay || 0);
  const source = ctx.createBufferSource();
  source.buffer = audio.noise;
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = o.type || "lowpass";
  filter.frequency.setValueAtTime(o.freq * recipePitch, t0);
  if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to * recipePitch, t0 + o.dur);
  filter.Q.value = o.q || 1;

  const gain = ctx.createGain();
  envelope(gain.gain, t0, o.dur, (o.gain || 0.2) * recipeVolume, o.attack || 0.003);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(o.out || audio.effects);
  source.start(t0, Math.random() * 0.5);   // za każdym razem inny kawałek szumu
  source.stop(t0 + o.dur + 0.05);
}

// Głośność: szybko w górę (attack), potem gaśnie do zera do końca dźwięku
function envelope(param, t0, dur, peak, attack) {
  param.setValueAtTime(0.0001, t0);
  param.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + attack);
  param.exponentialRampToValueAtTime(0.0001, t0 + dur);
}

// =====================================================
//  PRZEPISY: EFEKTY
// =====================================================

// Trąbienie słonia (też przy szarży); low = mamut (niżej)
function trumpet(low) {
  const k = low ? 0.6 : 1;
  tone({ freq: 320 * k, via: 560 * k, to: 430 * k, dur: 0.6, type: "sawtooth", gain: 0.16, attack: 0.04,
         filter: 1800 * k, vibrato: { rate: 7, depth: 14 * k } });
}

// Rżenie konia; withHooves = jeszcze "patataj" kopyt
function neigh(withHooves) {
  tone({ freq: 560, via: 950, to: 430, dur: 0.55, type: "sawtooth", gain: 0.09, attack: 0.03,
         filter: 2400, vibrato: { rate: 15, depth: 45 } });
  if (withHooves) {
    for (const d of [0.6, 0.72, 0.9, 1.02]) tone({ freq: 900, to: 550, dur: 0.05, gain: 0.16, delay: d });
  }
}

// Brzdęk cięciwy łuku
function twang() {
  tone({ freq: 230, to: 160, dur: 0.2, type: "triangle", gain: 0.28 });
  tone({ freq: 460, to: 320, dur: 0.12, type: "triangle", gain: 0.07 });
  noise({ dur: 0.03, type: "highpass", freq: 3000, gain: 0.12 });
}

// Stuk w drewno (młotek, kopyto, pukanie)
function knock(delay, pitch) {
  const f = pitch || 1;
  tone({ freq: 320 * f, to: 240 * f, dur: 0.07, gain: 0.28, delay: delay });
  noise({ dur: 0.03, type: "bandpass", freq: 1500 * f, q: 2, gain: 0.22, delay: delay });
}

// Szczęk metalu (zbroja, grot)
function clank(delay) {
  noise({ dur: 0.05, type: "bandpass", freq: 3200, q: 6, gain: 0.2, delay: delay });
  tone({ freq: 1850, dur: 0.18, gain: 0.04, delay: delay });
  tone({ freq: 2780, dur: 0.12, gain: 0.03, delay: delay });
}

// Fanfara: lista nut [wysokość, start, długość] na "trąbce"
function fanfare(notes, gain) {
  for (const [freq, start, dur] of notes) {
    tone({ freq: freq, dur: dur, type: "sawtooth", gain: gain || 0.1, attack: 0.02, filter: 2200, delay: start });
    tone({ freq: freq / 2, dur: dur, type: "triangle", gain: (gain || 0.1) * 0.6, attack: 0.02, delay: start });
  }
}

const SOUND_RECIPES = {
  // --- interfejs ---
  click: () => tone({ freq: 950, dur: 0.05, type: "triangle", gain: 0.1 }),
  error: () => {
    tone({ freq: 210, dur: 0.1, type: "square", gain: 0.05, filter: 900 });
    tone({ freq: 165, dur: 0.16, type: "square", gain: 0.05, filter: 900, delay: 0.1 });
  },
  turn: () => [523, 659, 784].forEach((f, i) => tone({ freq: f, dur: 0.6, type: "triangle", gain: 0.13, delay: i * 0.09 })),
  era: () => fanfare([[392, 0, 0.16], [523, 0.14, 0.16], [659, 0.28, 0.16], [784, 0.42, 0.7]]),
  victory: () => fanfare([[523, 0, 0.14], [523, 0.15, 0.14], [523, 0.3, 0.14], [659, 0.45, 0.35],
                          [587, 0.8, 0.14], [659, 0.95, 0.14], [784, 1.1, 0.9]], 0.11),

  // --- budowanie i ruch ---
  place: () => { knock(0); knock(0.14); },
  recruit: () => {
    tone({ freq: 392, dur: 0.15, type: "sawtooth", gain: 0.1, attack: 0.02, filter: 1600 });
    tone({ freq: 523, dur: 0.3, type: "sawtooth", gain: 0.1, attack: 0.02, filter: 1600, delay: 0.14 });
  },
  move: () => [0, 0.12].forEach(d => noise({ dur: 0.06, type: "lowpass", freq: 650, gain: 0.22, delay: d })),

  // --- ataki (nazwa = styl z animations.js) ---
  sword: () => {
    noise({ dur: 0.22, type: "bandpass", freq: 700, to: 3200, q: 1.2, gain: 0.32 });   // świst
    tone({ freq: 2600, to: 2400, dur: 0.2, type: "triangle", gain: 0.05, delay: 0.15 }); // brzdęk ostrza
    tone({ freq: 3900, dur: 0.14, gain: 0.03, delay: 0.16 });
  },
  thrust: () => {
    noise({ dur: 0.15, type: "bandpass", freq: 500, to: 1800, q: 1.5, gain: 0.3 });
    clank(0.17);
  },
  arrow: () => {
    twang();
    noise({ dur: 0.35, type: "bandpass", freq: 2600, to: 1500, q: 5, gain: 0.05, delay: 0.05 });   // świst lotu
  },
  javelin: () => noise({ dur: 0.32, type: "bandpass", freq: 400, to: 1400, q: 1.5, gain: 0.3 }),
  fireJavelin: () => {
    noise({ dur: 0.32, type: "bandpass", freq: 400, to: 1400, q: 1.5, gain: 0.28 });
    noise({ dur: 0.45, type: "lowpass", freq: 900, gain: 0.1 });   // szum ognia
    for (let i = 0; i < 6; i++) {
      noise({ dur: 0.025, type: "highpass", freq: 2200, gain: 0.1, delay: 0.04 + i * 0.06 + Math.random() * 0.02 });
    }
  },
  bolt: () => {
    tone({ freq: 140, to: 70, dur: 0.1, type: "square", gain: 0.1, filter: 800 });
    noise({ dur: 0.05, type: "highpass", freq: 2500, gain: 0.14 });
    noise({ dur: 0.15, type: "bandpass", freq: 1200, to: 2600, q: 2, gain: 0.14, delay: 0.03 });
  },
  cannon: () => {
    noise({ dur: 0.75, type: "lowpass", freq: 700, to: 60, gain: 0.8, attack: 0.002 });
    tone({ freq: 85, to: 35, dur: 0.55, gain: 0.55 });
  },
  shuriken: () => {
    noise({ dur: 0.25, type: "bandpass", freq: 3000, to: 5200, q: 3, gain: 0.1 });
    [0, 0.06, 0.12].forEach((d, i) => tone({ freq: 3200 - i * 300, dur: 0.06, gain: 0.06, delay: d }));
  },
  charge: () => {
    trumpet(false);
    noise({ dur: 0.5, type: "lowpass", freq: 220, gain: 0.3 });   // tupot
  },
  tongue: () => {
    tone({ freq: 700, to: 160, dur: 0.12, gain: 0.25 });                                  // "fiu"
    noise({ dur: 0.09, type: "lowpass", freq: 1500, gain: 0.35, delay: 0.28 });          // "plask!"
  },
  bullets: () => [0, 0.07, 0.14].forEach(d => {
    tone({ freq: 1400, to: 250, dur: 0.07, type: "square", gain: 0.06, delay: d });
    noise({ dur: 0.03, type: "highpass", freq: 1500, gain: 0.1, delay: d });
  }),
  spikes: () => {
    for (let i = 0; i < 5; i++) tone({ freq: 2400 + i * 200, to: 1200, dur: 0.05, type: "triangle", gain: 0.05, delay: i * 0.03 });
  },

  // --- trafienie i zniszczenie ---
  hit: () => {
    tone({ freq: 160, to: 60, dur: 0.15, gain: 0.42 });
    noise({ dur: 0.06, type: "lowpass", freq: 1200, gain: 0.22 });
  },
  destroyUnit: () => {
    noise({ dur: 0.5, type: "lowpass", freq: 2000, to: 150, gain: 0.28 });
    tone({ freq: 420, to: 90, dur: 0.45, type: "triangle", gain: 0.15, delay: 0.02 });
  },
  destroyBuilding: () => {
    for (let i = 0; i < 7; i++) {
      noise({ dur: 0.14, type: "lowpass", freq: 450 + Math.random() * 600, gain: 0.3, delay: i * 0.08 + Math.random() * 0.03 });
    }
    tone({ freq: 60, to: 30, dur: 0.9, gain: 0.4 });
  },
};

// =====================================================
//  GŁOSY JEDNOSTEK I BUDYNKÓW - PRAWDZIWE NAGRANIA
//  Okrzyki ("hmm", "hej!"), rżenie konia, marsz żołnierzy... to nagrania z Freesound.org
//  z licencją CC0 (wolno wszystko). Lista plików i autorów: assets/sounds/LICENCJE.md.
//  Każde nagranie: file = plik w assets/sounds/ (bez .mp3), start i dur = który kawałek
//  zagrać (w sekundach), gain = głośność (wyrównana, żeby wszystkie brzmiały podobnie głośno),
//  rate = szybkość odtwarzania (wolniej = niżej, np. mamut to zwolniony słoń).
//  Z kilku nagrań w grupie losujemy jedno - żeby się nie nudziło.
//  (start, dur i gain policzyła analiza nagrań - patrz plan animacje-i-dzwieki)
// =====================================================

const VOICE_CLIPS = {
  // chłop: "hmm?", "hm", "ugh"
  peasant: [
    { file: "peasant-1", start: 0.1, dur: 0.74, gain: 0.69 },
    { file: "peasant-2", start: 0.34, dur: 0.42, gain: 2.58 },
    { file: "peasant-3", start: 0.32, dur: 0.72, gain: 8.22 },
  ],
  // piechur: "hej!", "ha!", "hyah!", "hu-haaa!"
  foot: [
    { file: "foot-1", start: 0.12, dur: 0.44, gain: 0.67 },
    { file: "foot-2", start: 0.02, dur: 0.32, gain: 0.44 },
    { file: "foot-3", start: 0.06, dur: 0.38, gain: 0.55 },
    { file: "javelin-1", start: 0.98, dur: 1.3, gain: 3.57 },
  ],
  // włócznik: stęknięcie przy pchnięciu
  spear: [
    { file: "spear-1", start: 0.22, dur: 0.56, gain: 0.71 },
    { file: "spear-2", start: 0.06, dur: 0.44, gain: 0.64 },
  ],
  // wojownik orłów: okrzyk wojenny
  eagle: [
    { file: "eagle-1", start: 0.58, dur: 2.8, gain: 0.84 },
    { file: "eagle-2", start: 0.46, dur: 2.8, gain: 3.93 },
  ],
  // łucznik: naciąganie łuku
  archer: [
    { file: "archer-1", start: 0.02, dur: 2.16, gain: 11.46 },
  ],
  // oszczepnik: "hu-haaa!" przy rzucie
  javelin: [
    { file: "javelin-1", start: 0.98, dur: 1.3, gain: 3.57 },
    { file: "spear-2", start: 0.06, dur: 0.44, gain: 0.64 },
  ],
  // koń: rżenie
  horse: [
    { file: "horse-1", start: 0.16, dur: 1.32, gain: 3.25 },
    { file: "horse-2", start: 2.44, dur: 2.8, gain: 1.31 },
  ],
  // słoń: trąbienie
  elephant: [
    { file: "elephant-1", start: 0.1, dur: 1.32, gain: 0.99 },
  ],
  // mamut: trąbienie słonia, ale wolniej = niżej i potężniej
  mammoth: [
    { file: "elephant-1", start: 0.1, dur: 1.32, gain: 0.99, rate: 0.7 },
  ],
  // armata/balista: obsługa ciągnie ("heave!") i skrzypi drewno
  machine: [
    { file: "machine-1", start: 0.08, dur: 1.34, gain: 2.3 },
    { file: "machine-2", start: 0, dur: 2.38, gain: 0.72 },
  ],
  // shurikeniarz: świst
  ninja: [
    { file: "ninja-1", start: 0.14, dur: 0.28, gain: 0.81 },
  ],
  // kot: miau
  cat: [
    { file: "cat-1", start: 0.18, dur: 1.54, gain: 0.53 },
  ],
  // żaba: rechot
  frog: [
    { file: "frog-1", start: 0.66, dur: 0.42, gain: 4.19 },
  ],
  // jeż: węszenie
  hedgehog: [
    { file: "hedgehog-1", start: 1.3, dur: 2.2, gain: 22.19 },
  ],
  // zombiak (Chicken Jockey): jęk "uuurgh"
  zombie: [
    { file: "zombie-1", start: 0.14, dur: 0.72, gain: 3.06 },
    { file: "zombie-2", start: 0.32, dur: 1.32, gain: 5.23 },
  ],
  // ratusz: dzwonek
  townhall: [
    { file: "townhall-1", start: 0.14, dur: 2.5, gain: 1.27 },
  ],
  // koszary: marsz żołnierzy
  barracks: [
    { file: "barracks-1", start: 0.02, dur: 3, gain: 1.42 },
    { file: "barracks-2", start: 0.46, dur: 3, gain: 1.13 },
  ],
  // strzelnica: strzała trafia w tarczę
  range: [
    { file: "range-1", start: 0.04, dur: 1.5, gain: 1.27 },
  ],
  // stajnia: parsknięcie / rżenie
  stable: [
    { file: "stable-1", start: 0, dur: 0.7, gain: 3.05 },
    { file: "horse-1", start: 0.16, dur: 1.32, gain: 3.25 },
  ],
  // uniwersytet: przewracanie kartek
  university: [
    { file: "university-1", start: 0.02, dur: 0.86, gain: 3.87 },
    { file: "university-2", start: 0.06, dur: 1.74, gain: 6.14 },
  ],
  // palisada i mur: stukanie młotkiem
  wall: [
    { file: "wall-1", start: 0.8, dur: 2, gain: 1.3 },
  ],
  // brama: skrzypienie
  gate: [
    { file: "gate-1", start: 0.46, dur: 2.5, gain: 5.28 },
  ],
  // wieża: róg wojenny
  tower: [
    { file: "tower-1", start: 0.08, dur: 3, gain: 1.27 },
  ],
  // zamek: wiwatujący tłum
  castle: [
    { file: "castle-1", start: 0.08, dur: 3, gain: 3.8 },
  ],
  // dom: pukanie do drzwi
  house: [
    { file: "house-1", start: 0.26, dur: 2, gain: 0.91 },
  ],
};
let voiceFolder = "assets/sounds/";   // skąd brać nagrania (strona w innym folderze, np. próbnik, ustawia swoją ścieżkę)
const VOICE_VOLUME = 0.35;   // wspólna głośność wszystkich nagrań - tak, żeby pasowały do kliknięć i efektów
const VOICE_FADE = 0.12;   // ostatnie sekundy nagrania łagodnie cichną (bez "ucięcia")
const voiceBuffers = {};   // plik -> zdekodowany dźwięk (albo obietnica, gdy jeszcze się wczytuje)

const voiceBytes = {};     // plik -> surowe bajty mp3 pobrane z góry na ekranie ładowania (preload.js)

// Lista plików wszystkich nagrań (bez powtórek) - do wczytania z góry
function voiceClipFiles() {
  const files = Object.values(VOICE_CLIPS).flat().map(clip => clip.file);
  return [...new Set(files)];
}

// Pobiera bajty nagrania JESZCZE PRZED kliknięciem (ekran ładowania).
// Zdekodować dźwięk można dopiero po kliknięciu (wtedy powstaje "mikser"), ale pobieranie
// z internetu - najdłuższa część - jest już wtedy zrobione.
function prefetchVoiceClip(file) {
  if (!voiceBytes[file]) {
    voiceBytes[file] = fetch(voiceFolder + file + ".mp3")
      .then(response => {
        if (!response.ok) throw new Error("brak pliku");
        return response.arrayBuffer();
      });
    voiceBytes[file].catch(() => { voiceBytes[file] = null; });   // nie wyszło - później spróbujemy jeszcze raz
  }
  return voiceBytes[file];
}

// Wczytuje jedno nagranie (tylko raz - potem bierze z pamięci)
function loadVoiceClip(file) {
  if (!voiceBuffers[file]) {
    // Bajty z ekranu ładowania, a gdy ich nie ma (albo pobieranie się nie udało) - pobieramy teraz
    const bytes = (voiceBytes[file] || Promise.reject())
      .catch(() => fetch(voiceFolder + file + ".mp3").then(response => response.arrayBuffer()));
    voiceBytes[file] = null;   // bajty zużyje dekodowanie (potem są już "puste")
    voiceBuffers[file] = bytes
      .then(data => audio.ctx.decodeAudioData(data))
      .then(buffer => { voiceBuffers[file] = buffer; return buffer; })
      .catch(() => { voiceBuffers[file] = null; return null; });   // brak pliku = cisza (gra działa dalej)
  }
  return voiceBuffers[file];
}

// Po pierwszym kliknięciu wczytujemy wszystkie nagrania w tle (razem ok. 3 MB)
function preloadVoiceClips() {
  for (const clips of Object.values(VOICE_CLIPS)) {
    for (const clip of clips) loadVoiceClip(clip.file);
  }
}

// Gra jedno nagranie. Jeśli jeszcze się wczytuje - zagra, gdy się wczyta (ale tylko krótko po kliknięciu)
function playVoiceClip(clip) {
  const buffer = voiceBuffers[clip.file] || loadVoiceClip(clip.file);
  const delay = recipeDelay, rate = recipePitch * (clip.rate || 1), volume = recipeVolume;
  if (buffer instanceof AudioBuffer) {
    startVoiceClip(buffer, clip, delay, rate, volume);
    return;
  }
  if (!buffer) return;   // plik się nie wczytał
  const askedAt = audio.ctx.currentTime;
  buffer.then(loaded => {
    if (loaded && audio.ctx.currentTime - askedAt < 0.6) startVoiceClip(loaded, clip, delay, rate, volume);
  });
}

function startVoiceClip(buffer, clip, delay, rate, volume) {
  const ctx = audio.ctx;
  const t0 = ctx.currentTime + delay;
  const length = clip.dur / rate;   // wolniej odtwarzane = trwa dłużej
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  const gain = ctx.createGain();
  const level = clip.gain * volume * VOICE_VOLUME;
  gain.gain.setValueAtTime(level, t0);
  gain.gain.setValueAtTime(level, t0 + Math.max(0, length - VOICE_FADE));
  gain.gain.linearRampToValueAtTime(0, t0 + length);
  source.connect(gain);
  gain.connect(audio.effects);
  source.start(t0, clip.start, clip.dur);
}

// Przepis głosu dla grupy: losowe nagranie z listy
const SELECT_RECIPES = {};
for (const group of Object.keys(VOICE_CLIPS)) {
  SELECT_RECIPES[group] = function () {
    const clips = VOICE_CLIPS[group];
    playVoiceClip(clips[Math.floor(Math.random() * clips.length)]);
  };
}

// Kto jakim "głosem" mówi przy zaznaczeniu (każda jednostka i budynek MUSI tu być - pilnuje test)
const SELECT_SOUND_GROUPS = {
  peasant: ["chlop", "chlopUlepszony"],
  foot: ["piechur", "piechurUlepszony"],
  spear: ["wlocznik", "pikinier", "halabardnik", "podwojnyHalabardnik", "ulepszonyPodwHalabardnik"],
  eagle: ["wojownikOrlow", "eWojownikOrlow", "eWojownikOrlowUl"],
  archer: ["lucznik", "wyszkolonyLucznik", "lucznikKompozytowy", "ulepszonyLucznikKomp", "superLucznik",
           "ulepszonySuperLucznik", "zwiadowca"],
  javelin: ["oszczepnik", "eOszczepnik", "plonacyOszczepnik"],
  horse: ["kawaleria1", "kawaleria2", "ciezkaKawaleria", "paladyn", "ulepszonyPaladyn", "opancerzonyPaladyn",
          "ulan", "ulanZPancerzem", "kawaleriaZLukiem", "kawaleriaZLukiem2", "ulepszonaKawaleriaZLukiem2"],
  elephant: ["slon", "slonOpancerzony", "ulepszonySlonOpanc", "slonTrykacz", "slonZBalista", "slonZTaranem"],
  mammoth: ["mamut"],
  machine: ["miniArmatka", "ulepszonaMiniArmatka", "armatkaTurbo", "ulepszonaArmatkaTurbo", "bombarda",
            "skorpion", "ulepszonySkorpion"],
  ninja: ["shurikeniarz"],
  cat: ["kotAk"],
  frog: ["zaba"],
  hedgehog: ["jez"],
  zombie: ["chickenJockey"],
  townhall: ["ratusz"],
  barracks: ["koszary"],
  range: ["strzelnica"],
  stable: ["stajnia"],
  university: ["uniwersytet"],
  wall: ["palisada", "mur"],
  gate: ["bramaDrewniana", "bramaKamienna"],
  tower: ["wiezaDrewniana", "wiezaKamienna"],
  castle: ["zamek"],
  house: ["dom"],
};

// Odwrócona lista: klucz -> głos (np. SELECT_SOUNDS.piechur === "foot")
const SELECT_SOUNDS = {};
for (const group of Object.keys(SELECT_SOUND_GROUPS)) {
  for (const key of SELECT_SOUND_GROUPS[group]) SELECT_SOUNDS[key] = group;
}

// Ulepszone / elitarne wersje: ten sam głos, ale niżej i głośniej (jak weteran)
const UPGRADED_UNITS = ["chlopUlepszony", "piechurUlepszony", "ulepszonyPodwHalabardnik", "eWojownikOrlow",
  "eWojownikOrlowUl", "wyszkolonyLucznik", "ulepszonyLucznikKomp", "ulepszonySuperLucznik", "eOszczepnik",
  "ciezkaKawaleria", "ulepszonyPaladyn", "ulepszonaKawaleriaZLukiem2", "ulepszonySlonOpanc",
  "ulepszonaMiniArmatka", "ulepszonaArmatkaTurbo", "ulepszonySkorpion"];

// =====================================================
//  GRANIE
// =====================================================

// Gra efekt o nazwie "name". options: { delay (s), pitch, volume }
function playSound(name, options) {
  playRecipe(SOUND_RECIPES[name], options);
}

// "Głos" jednostki albo budynku przy zaznaczeniu
function playSelectSound(kind, key) {
  const upgraded = kind === "unit" && UPGRADED_UNITS.includes(key);
  playRecipe(SELECT_RECIPES[SELECT_SOUNDS[key]], upgraded ? { pitch: 0.85, volume: 1.3 } : null);
}

function playRecipe(recipe, options) {
  if (!recipe || !audio || !soundSettings.effects) return;   // wyciszone albo przed pierwszym kliknięciem
  const o = options || {};
  recipeDelay = o.delay || 0;
  recipePitch = o.pitch || 1;
  recipeVolume = o.volume || 1;
  try {
    recipe();
  } finally {
    recipeDelay = 0;
    recipePitch = 1;
    recipeVolume = 1;
  }
}

// =====================================================
//  MUZYKA
//  Utwory "Forgotten Ballads" kompozytora RandomMind (OpenGameArt.org, licencja CC0 - wolno wszystko).
//  Pliki i źródła: assets/music/ i assets/music/LICENCJE.md.
//  Menu ma swój utwór, a każda era swój - im dalsza era, tym bardziej okazała muzyka.
//  Gramy przez <audio> (strumień - muzyka rusza od razu, bez pobierania całego pliku),
//  a głośność i płynne przejścia robi Web Audio (węzeł audio.music).
//
//  start / end = gdzie w pliku zaczyna i kończy się muzyka (bez ciszy na brzegach, z pomiaru),
//  gain = wyrównanie głośności (utwory są nagrane różnie głośno).
// =====================================================

const MUSIC_TRACKS = {
  menu: { file: "menu", title: "Exploration",       start: 1.1, end: 230.0, gain: 2.0 },
  era1: { file: "era1", title: "The Bard's Tale",   start: 2.2, end: 152.0, gain: 1.1 },
  era2: { file: "era2", title: "The Old Tower Inn", start: 0.7, end: 97.3,  gain: 0.95 },
  era3: { file: "era3", title: "Minstrel Dance",    start: 0.0, end: 136.3, gain: 0.65 },
  era4: { file: "era4", title: "King's Feast",      start: 1.1, end: 129.5, gain: 0.6 },
};
const MUSIC_FADE = 2;               // ile sekund trwa płynne przejście (wyciszenie starego / wejście nowego)
let musicFolder = "assets/music/";  // strona w innym folderze (np. próbnik) ustawia swoją ścieżkę
let wantedMusic = null;             // jaki utwór POWINIEN grać (nazwa z MUSIC_TRACKS albo null = cisza)
let currentMusic = null;            // co gra teraz: { theme, element, gain, fading }

// Mówi, jaki utwór ma grać (woła to gra co klatkę - jeśli to ten sam, nic się nie dzieje)
function setMusicTheme(theme) {
  wantedMusic = MUSIC_TRACKS[theme] ? theme : null;
  syncMusic();
}

// Doprowadza muzykę do porządku: gra to, co powinno (albo cisza, gdy muzyka wyłączona)
function syncMusic() {
  if (!audio) return;   // przed pierwszym kliknięciem przeglądarka nie pozwala grać
  const theme = soundSettings.music ? wantedMusic : null;
  if (currentMusic && currentMusic.theme === theme) return;
  if (!currentMusic && !theme) return;
  if (currentMusic) fadeOutMusic(currentMusic);
  currentMusic = theme ? startMusic(theme, MUSIC_TRACKS[theme].start) : null;
}

// Zaczyna utwór od miejsca "offset" (w sekundach), z płynnym wejściem
function startMusic(theme, offset) {
  const track = MUSIC_TRACKS[theme];
  const element = new Audio(musicFolder + track.file + ".mp3");
  element.preload = "auto";
  element.currentTime = offset;
  // Niektóre przeglądarki ustawiają pozycję dopiero, gdy wiedzą coś o pliku
  element.addEventListener("loadedmetadata", () => {
    if (element.currentTime < offset) element.currentTime = offset;
  }, { once: true });

  const source = audio.ctx.createMediaElementSource(element);
  const gain = audio.ctx.createGain();
  const now = audio.ctx.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(track.gain, now + MUSIC_FADE);
  source.connect(gain);
  gain.connect(audio.music);

  const player = { theme: theme, element: element, gain: gain, fading: false };
  // Pętla: przed końcem muzyki zaczynamy ten sam utwór od nowa, z przenikaniem (bez ciszy z końca pliku)
  element.addEventListener("timeupdate", () => {
    if (player.fading || currentMusic !== player) return;
    if (element.currentTime >= track.end - MUSIC_FADE) {
      fadeOutMusic(player);
      currentMusic = startMusic(theme, track.start);
    }
  });
  element.play().catch(() => {});   // gdyby przeglądarka jeszcze nie pozwalała - spróbujemy przy następnej zmianie
  return player;
}

// Płynnie wycisza utwór, a potem go zatrzymuje i sprząta
function fadeOutMusic(player) {
  player.fading = true;
  const now = audio.ctx.currentTime;
  player.gain.gain.cancelScheduledValues(now);
  player.gain.gain.setValueAtTime(player.gain.gain.value, now);
  player.gain.gain.linearRampToValueAtTime(0, now + MUSIC_FADE);
  setTimeout(() => {
    player.element.pause();
    player.element.removeAttribute("src");   // przestaje pobierać plik
    player.gain.disconnect();
  }, MUSIC_FADE * 1000 + 100);
}

// =====================================================
//  PRZYCISKI WYCISZANIA (pasek gry i ekran tytułowy)
//  Każdy przycisk z data-sound="effects" albo data-sound="music" przełącza swoje ustawienie.
// =====================================================

function toggleSound(which) {
  soundSettings[which] = !soundSettings[which];
  saveSoundSettings();
  if (audio) {
    const node = which === "effects" ? audio.effects : audio.music;
    node.gain.setTargetAtTime(soundSettings[which] ? (which === "effects" ? EFFECTS_VOLUME : MUSIC_VOLUME) : 0,
                              audio.ctx.currentTime, 0.05);
  }
  if (which === "music") syncMusic();   // włącza albo zatrzymuje utwór (wyłączona muzyka nie pobiera plików)
  updateSoundButtons();
  if (which === "effects") playSound("click");   // słychać, że dźwięki wróciły
}

// Odświeża wygląd wszystkich przycisków (ikonka z przekreśleniem, gdy wyciszone)
function updateSoundButtons() {
  document.querySelectorAll("[data-sound]").forEach(button => {
    const which = button.dataset.sound;
    const on = soundSettings[which];
    button.setAttribute("aria-pressed", on ? "true" : "false");
    const label = (which === "music" ? "Muzyka" : "Dźwięki") + (on ? ": włączone" : ": wyłączone");
    button.setAttribute("aria-label", label);
    button.title = label + " (kliknij, żeby zmienić)";
    button.innerHTML = icon((which === "music" ? "music" : "sound") + (on ? "" : "Off"), 18);   // icon() jest w ui-menu.js
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("click", function (event) {
    const button = event.target.closest("[data-sound]");
    if (button) toggleSound(button.dataset.sound);
  });
}
