// =====================================================
//  EKRAN ŁADOWANIA - zanim pojawi się menu
//
//  Po co?
//  1. Przeglądarka pozwala grać dźwięk dopiero po kliknięciu. Przycisk ROZPOCZNIJ
//     to takie kliknięcie - po nim od razu gra muzyka menu.
//  2. W tym czasie wczytujemy z góry ilustracje, animacje, czcionki i głosy jednostek
//     (ok. 9 MB). Potem obrazki w panelu i okrzyki pojawiają się od razu.
//     Muzyki NIE wczytujemy z góry (26 MB) - gra "strumieniowo", od pierwszych sekund.
//  3. Bezpiecznik: gdy internet jest wolny, przycisk pojawia się najpóźniej po PRELOAD_MAX_MS,
//     a reszta wczytuje się w tle.
//
//  Adresy testowe z "?ekran=..." pomijają ten ekran (game.js).
// =====================================================

const PRELOAD_MAX_MS = 6000;   // najdłużej tyle czekamy na przycisk ROZPOCZNIJ
const preloadedImages = [];    // trzymamy wczytane obrazki, żeby przeglądarka ich nie wyrzuciła z pamięci

// Adresy wszystkich obrazków do wczytania z góry: ilustracje (art.js) i gotowe animacje (art-anim.js).
// Czysta funkcja (bez okienek) - test sprawdza, że każdy plik istnieje.
function preloadImageUrls() {
  const urls = [];
  for (const key of ART_FILES.units) urls.push("assets/units/" + key + ".webp");
  for (const key of ART_FILES.buildings) urls.push("assets/buildings/" + key + ".webp");
  for (const anim of Object.values(ART_ANIMS)) urls.push(anim.base, anim.sheet);
  return urls;
}

// Wczytuje jeden obrazek; obietnica spełnia się zawsze (błąd = trudno, obrazek dojdzie później)
function preloadImage(url) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = resolve;
    img.onerror = resolve;
    img.src = url;
    preloadedImages.push(img);
  });
}

// Startuje ładowanie i pokazuje postęp na pasku. fontsLoading = obietnica czcionek z game.js.
function startPreload(fontsLoading) {
  const tasks = [fontsLoading.catch(() => {})];
  for (const url of preloadImageUrls()) tasks.push(preloadImage(url));
  for (const file of voiceClipFiles()) tasks.push(prefetchVoiceClip(file).catch(() => {}));   // sound.js

  let done = 0;
  showPreloadProgress(0, tasks.length);
  for (const task of tasks) {
    task.then(() => {
      done++;
      showPreloadProgress(done, tasks.length);
      if (done === tasks.length) showStartButton("Gotowe!");
    });
  }
  // Bezpiecznik: wolny internet - przycisk i tak się pojawia, reszta wczytuje się w tle
  setTimeout(() => showStartButton("Reszta wczyta się w tle."), PRELOAD_MAX_MS);
}

// Pasek: wypełnienie w procentach + napis
function showPreloadProgress(done, total) {
  const percent = Math.round(done / total * 100);
  document.getElementById("load-fill").style.width = percent + "%";
  document.getElementById("load-text").textContent = "Wczytuję… " + percent + "%";
}

// Chowa pasek i pokazuje ROZPOCZNIJ (tylko raz)
function showStartButton(note) {
  const button = document.getElementById("load-start");
  if (!button.hidden) return;
  document.getElementById("load-bar").hidden = true;
  document.getElementById("load-text").textContent = note;
  button.hidden = false;
  if (currentScreen === "loading") button.focus();   // Enter albo spacja też zaczynają
}
