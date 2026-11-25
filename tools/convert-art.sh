#!/usr/bin/env bash
# =====================================================
#  Przerabianie ilustracji do gry
#
#  1. Surowe obrazki z generatora wrzucasz do assets/surowe/ (nazwa = klucz z data.js,
#     np. piechur.png, albo nazwa z ChatGPT - wtedy klucz nada tools/name-art.js).
#     Ten folder nie trafia do gita (duże pliki).
#  2. Uruchamiasz (w terminalu Git Bash, w folderze gry):   bash tools/convert-art.sh
#  3. Skrypt robi z każdego obrazka kwadrat 512×512 .webp i zapisuje go do
#     assets/units/ albo assets/buildings/, a potem odświeża listę ART_FILES w art.js.
#
#  Jak? Przeglądarka Edge bez okna ("headless") otwiera tools/convert-art.html,
#  która rysuje obrazki na canvasie i zamienia je na .webp. Nie trzeba instalować żadnych programów.
# =====================================================

EDGE="${EDGE:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"

# Zamienia ścieżkę Git Basha (/c/Users/...) na taką, którą rozumie Edge (C:/Users/...)
to_windows_path() {
  if command -v cygpath >/dev/null 2>&1; then cygpath -m "$1"; else echo "$1"; fi
}

cd "$(dirname "$0")/.." || exit 1   # folder gry
ROOT="$(to_windows_path "$(pwd)")"

if [ ! -f "$EDGE" ]; then
  echo "Nie znalazłem przeglądarki Edge: $EDGE"
  exit 1
fi

# Najpierw nazwy: pliki pobrane z ChatGPT ("ChatGPT Image ....png") dostają klucze
# z tools/art-order.txt w kolejności pobrania (tools/name-art.js)
node tools/name-art.js || exit 1

# Lista surowych obrazków (png / jpg / jpeg / webp), które są NOWE albo ZMIENIONE
# (gotowego .webp nie ma albo jest starszy niż surowy plik) - reszty nie przerabiamy drugi raz
FILES=$(node -e '
  const fs = require("fs");
  if (!fs.existsSync("assets/surowe")) process.exit(0);
  const time = file => fs.existsSync(file) ? fs.statSync(file).mtimeMs : 0;
  const todo = fs.readdirSync("assets/surowe").filter(file => /\.(png|jpe?g|webp)$/i.test(file)).filter(file => {
    const key = file.replace(/\.[^.]+$/, "");
    const done = Math.max(time("assets/units/" + key + ".webp"), time("assets/buildings/" + key + ".webp"));
    return done < time("assets/surowe/" + file);
  });
  console.log(todo.join(","));
')
if [ -z "$FILES" ]; then
  echo "Nie ma nowych obrazków w assets/surowe/ - nie ma czego przerabiać."
else
  echo "Przerabiam: $FILES"
  # --allow-file-access-from-files = strona z dysku może czytać obrazki z dysku
  "$EDGE" --headless=new --disable-gpu --allow-file-access-from-files --virtual-time-budget=60000 \
    --dump-dom "file:///$ROOT/tools/convert-art.html?pliki=$FILES" 2>/dev/null > "${TEMP:-/tmp}/convert-art-wynik.html"

  # Node zapisuje obrazki z wyniku strony (tekst w <pre id="wynik">) do plików
  node -e '
    const fs = require("fs");
    const page = fs.readFileSync(process.argv[1], "utf8");
    const match = page.match(/<pre id="wynik">([^<]*)<\/pre>/);
    if (!match || match[1] === "") { console.log("Strona nic nie zwróciła - coś poszło nie tak."); process.exit(1); }
    const text = match[1].replace(/&quot;/g, "\"").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
    for (const item of JSON.parse(text)) {
      if (item.error) { console.log("  POMINIĘTY " + item.name + ": " + item.error); continue; }
      const out = "assets/" + item.folder + "/" + item.key + ".webp";
      fs.mkdirSync("assets/" + item.folder, { recursive: true });
      fs.writeFileSync(out, Buffer.from(item.data.split(",")[1], "base64"));
      console.log("  OK " + out + " (" + Math.round(fs.statSync(out).size / 1024) + " KB)");
    }
  ' "${TEMP:-/tmp}/convert-art-wynik.html" || exit 1
fi

# Lista ART_FILES w art.js = wszystkie obrazki, które są w assets/units i assets/buildings
node -e '
  const fs = require("fs");
  const list = folder => fs.existsSync(folder)
    ? fs.readdirSync(folder).filter(f => f.endsWith(".webp")).map(f => f.slice(0, -5)).sort()
    : [];
  const units = list("assets/units");
  const buildings = list("assets/buildings");
  const quote = keys => keys.map(k => "\"" + k + "\"").join(", ");
  const code =
    "// =====================================================\n" +
    "//  NAMALOWANE ILUSTRACJE - które jednostki i budynki mają już obrazek.\n" +
    "//  TEN PLIK ROBI SKRYPT tools/convert-art.sh - nie poprawiaj go ręcznie.\n" +
    "//  Obrazki: assets/units/<klucz>.webp i assets/buildings/<klucz>.webp (512×512).\n" +
    "//  Jednostka bez obrazka pokazuje w panelu rysunek z planszy.\n" +
    "// =====================================================\n\n" +
    "const ART_FILES = {\n" +
    "  units: [" + quote(units) + "],\n" +
    "  buildings: [" + quote(buildings) + "],\n" +
    "};\n";
  fs.writeFileSync("art.js", code);
  console.log("art.js: " + units.length + " jednostek, " + buildings.length + " budynków z obrazkiem");
'
