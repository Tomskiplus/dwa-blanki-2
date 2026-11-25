// =====================================================
//  Nadaje nazwy pobranym obrazkom z ChatGPT
//
//  ChatGPT zapisuje pliki z nazwami typu "ChatGPT Image 25 lis 2026, 23_30_12.png".
//  Ten skrypt bierze takie pliki z assets/surowe/ w kolejności POBRANIA (od najstarszego)
//  i nadaje im po kolei klucze z tools/art-order.txt, których jeszcze nie ma.
//  Pliki, które już mają dobrą nazwę (np. chlop.png), zostawia w spokoju.
//
//  Uruchom:  node tools/name-art.js      (woła go też tools/convert-art.sh)
//  Po zmianie nazw trzeba OBEJRZEĆ obrazki - jeśli ktoś pobrał coś dwa razy, kolejność się przesunie.
// =====================================================

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const RAW = path.join(ROOT, "assets/surowe");
const ORDER_FILE = path.join(__dirname, "art-order.txt");
const PICTURE = /\.(png|jpe?g|webp)$/i;

if (!fs.existsSync(ORDER_FILE) || !fs.existsSync(RAW)) process.exit(0);   // nie ma listy albo folderu - nic do roboty

const order = fs.readFileSync(ORDER_FILE, "utf8").split(/\r?\n/).filter(Boolean);
const baseName = file => file.replace(PICTURE, "");
const files = fs.readdirSync(RAW).filter(file => PICTURE.test(file));

// Dobra nazwa = sam klucz, np. "wojownikOrlow" albo "kawaleria2". Nazwy z ChatGPT mają spacje i przecinki.
const hasKeyName = file => /^[a-zA-Z][a-zA-Z0-9]*$/.test(baseName(file));

// Które klucze już mają plik (surowy z dobrą nazwą albo gotowy w grze)?
const done = new Set(files.filter(hasKeyName).map(baseName));
for (const folder of ["units", "buildings"]) {
  const dir = path.join(ROOT, "assets", folder);
  if (fs.existsSync(dir)) fs.readdirSync(dir).forEach(file => done.add(baseName(file)));
}

// Pliki bez dobrej nazwy, od najwcześniej pobranego
const unnamed = files
  .filter(file => !hasKeyName(file))
  .map(file => ({ file, time: fs.statSync(path.join(RAW, file)).mtimeMs }))
  .sort((a, b) => a.time - b.time);

const freeKeys = order.filter(key => !done.has(key));

if (unnamed.length === 0) {
  console.log("name-art: brak plików do nazwania");
  process.exit(0);
}
if (unnamed.length > freeKeys.length) {
  console.log("name-art: UWAGA - plików bez nazwy (" + unnamed.length + ") jest więcej niż wolnych kluczy (" +
    freeKeys.length + "). Może coś pobrano dwa razy? Nazywam tylko tyle, ile się da.");
}

unnamed.slice(0, freeKeys.length).forEach((item, index) => {
  const key = freeKeys[index];
  const extension = path.extname(item.file).toLowerCase();
  fs.renameSync(path.join(RAW, item.file), path.join(RAW, key + extension));
  console.log("  " + item.file + "  ->  " + key + extension);
});
