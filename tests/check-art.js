// =====================================================
//  Sprawdzanie ilustracji
//
//  Uruchom:  node tests/check-art.js
//  Sprawdza, czy:
//   - każdy plik z listy ART_FILES (art.js) naprawdę jest w assets/ i ma 512×512,
//   - każda jednostka i każdy budynek z data.js ma swój obrazek,
//   - na liście nie ma obrazków, których nie ma w grze (np. literówka w nazwie).
// =====================================================

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const ART_SIZE_PX = 512;

// Wczytujemy data.js i art.js tak jak przeglądarka (do jednej "piaskownicy")
const sandbox = {};
vm.createContext(sandbox);
for (const file of ["data.js", "art.js"]) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, file), "utf8"), sandbox, { filename: file });
}
const { UNIT_TYPES, BUILDING_TYPES, ART_FILES } = vm.runInContext("({ UNIT_TYPES, BUILDING_TYPES, ART_FILES })", sandbox);

// Szerokość i wysokość obrazka .webp - odczytane z nagłówka pliku (3 rodzaje webp mają inny nagłówek)
function webpSize(buffer) {
  const kind = buffer.toString("latin1", 12, 16);
  if (kind === "VP8 ") return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
  if (kind === "VP8L") {
    const bits = buffer.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (kind === "VP8X") return { width: 1 + buffer.readUIntLE(24, 3), height: 1 + buffer.readUIntLE(27, 3) };
  return null;   // to nie jest webp
}

const problems = [];
const groups = [
  { folder: "units", keys: ART_FILES.units, types: UNIT_TYPES, label: "jednostka" },
  { folder: "buildings", keys: ART_FILES.buildings, types: BUILDING_TYPES, label: "budynek" },
];

for (const group of groups) {
  for (const key of group.keys) {
    const file = path.join(ROOT, "assets", group.folder, key + ".webp");
    if (!fs.existsSync(file)) { problems.push("brak pliku assets/" + group.folder + "/" + key + ".webp"); continue; }
    const size = webpSize(fs.readFileSync(file));
    if (!size) problems.push(key + ": to nie jest plik .webp");
    else if (size.width !== ART_SIZE_PX || size.height !== ART_SIZE_PX) problems.push(key + ": ma " + size.width + "×" + size.height + " zamiast 512×512");
    if (!group.types[key]) problems.push(key + ": nie ma takiej " + (group.folder === "units" ? "jednostki" : "budowli") + " w data.js");
  }
  for (const key of Object.keys(group.types)) {
    if (!group.keys.includes(key)) problems.push(group.label + " " + key + " nie ma jeszcze obrazka");
  }
}

const total = ART_FILES.units.length + ART_FILES.buildings.length;
if (problems.length === 0) {
  console.log("✅ Ilustracje w porządku: " + total + " obrazków 512×512 (" + ART_FILES.units.length + " jednostek, " + ART_FILES.buildings.length + " budynków)");
} else {
  problems.forEach(problem => console.log("❌ " + problem));
  process.exit(1);
}
