// =====================================================
//  Przerabianie animacji do gry
//
//  1. Animowany GIF jednostki/budynku (np. z ChatGPT albo Sory) wrzucasz do assets/surowe/
//     jako <klucz>_idle.gif, np. chlop_idle.gif (klucz = nazwa z data.js).
//  2. Uruchamiasz (w terminalu, w folderze gry):   node tools/convert-anim.js
//  3. Powstają lekkie pliki w assets/anim/:
//       <klucz>-podstawa.webp  - nieruchoma klatka 512×512,
//       <klucz>-klatki.webp    - klatki tylko ruszających się fragmentów,
//     i lista ART_ANIMS w art-anim.js (gra odtwarza je w powiększeniu obrazka).
//
//  Samo przerabianie robi strona tools/convert-anim.html w Edge bez okna (tools/edge-page.js).
//  Zamiast 16 MB GIF-a wychodzi kilkaset KB, bo zapisujemy tylko to, co się rusza.
// =====================================================

const fs = require("fs");
const http = require("http");
const path = require("path");
const { runPage } = require("./edge-page");

const ROOT = path.join(__dirname, "..");
const RAW = path.join(ROOT, "assets", "surowe");
const OUT = path.join(ROOT, "assets", "anim");
const LIST_FILE = path.join(ROOT, "art-anim.js");

// Fragmenty, które mają się NIE odkształcać (w pikselach GIF-a): x, y, szerokość, wysokość.
// Np. głowa chłopa - w GIF-ie z ChatGPT "puchła" razem z oddychającym tułowiem.
const LOCKS = {
  chlop: [205, 0, 145, 125],
};

// Mini-serwer z plikami gry (strona w Edge musi czytać GIF-y przez http, nie z dysku)
function startServer() {
  const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".gif": "image/gif" };
  const server = http.createServer((request, response) => {
    const file = path.join(ROOT, decodeURIComponent(request.url.split("?")[0]));
    if (!file.startsWith(ROOT)) { response.writeHead(403); response.end(); return; }
    fs.readFile(file, (error, data) => {
      if (error) { response.writeHead(404); response.end(); return; }
      response.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
      response.end(data);
    });
  });
  return new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve(server)));
}

// data URL (base64) -> plik
function saveDataUrl(dataUrl, file) {
  fs.writeFileSync(file, Buffer.from(dataUrl.split(",")[1], "base64"));
  return fs.statSync(file).size;
}

// Lista ART_ANIMS w art-anim.js - wszystkie animacje, które są w assets/anim
function writeAnimList() {
  const anims = {};
  for (const name of fs.readdirSync(OUT).filter(f => f.endsWith(".json")).sort()) {
    anims[name.replace(".json", "")] = JSON.parse(fs.readFileSync(path.join(OUT, name), "utf8"));
  }
  const text = `// =====================================================
//  ANIMACJE ILUSTRACJI - które jednostki i budynki mają ruszający się obrazek w powiększeniu.
//  TEN PLIK ROBI SKRYPT tools/convert-anim.js - nie poprawiaj go ręcznie.
//  Każda animacja: podstawa (nieruchoma klatka) + arkusz klatek ruszających się fragmentów.
//  frames = ile klatek, frameMs = ile trwa klatka, regions = fragmenty: x, y, w, h = gdzie na obrazku,
//  cols = ile klatek w rzędzie arkusza, sheetY = gdzie w arkuszu zaczynają się klatki tego fragmentu.
// =====================================================

const ART_ANIMS = ${JSON.stringify(anims, null, 2)};
`;
  fs.writeFileSync(LIST_FILE, text);
  return Object.keys(anims);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const gifs = fs.existsSync(RAW) ? fs.readdirSync(RAW).filter(f => /_idle\.gif$/i.test(f)) : [];
  if (gifs.length === 0) console.log("Brak plików *_idle.gif w assets/surowe/.");

  const server = await startServer();
  const port = server.address().port;
  try {
    for (const gif of gifs) {
      const key = gif.replace(/_idle\.gif$/i, "");
      process.stdout.write("Przerabiam " + gif + " ... ");
      let url = "http://127.0.0.1:" + port + "/tools/convert-anim.html?gif=" + encodeURIComponent(gif);
      if (LOCKS[key]) url += "&lock=" + LOCKS[key].join(",");
      const result = JSON.parse(await runPage(url));
      if (result.error) { console.log("BŁĄD: " + result.error); continue; }
      const baseFile = key + "-podstawa.webp";
      const sheetFile = key + "-klatki.webp";
      const size = saveDataUrl(result.base, path.join(OUT, baseFile)) + saveDataUrl(result.sheet, path.join(OUT, sheetFile));
      const meta = Object.assign({ base: "assets/anim/" + baseFile, sheet: "assets/anim/" + sheetFile }, result.meta);
      fs.writeFileSync(path.join(OUT, key + ".json"), JSON.stringify(meta, null, 2));
      console.log("gotowe: " + result.meta.frames + " klatek, " + result.meta.regions.length + " fragmenty, " +
        Math.round(size / 1024) + " KB (GIF: " + Math.round(fs.statSync(path.join(RAW, gif)).size / 1024) + " KB)");
    }
  } finally {
    server.close();
  }
  const list = writeAnimList();
  console.log("art-anim.js: " + (list.length ? list.join(", ") : "brak animacji"));
}

main().catch(error => {
  console.error("Nie udało się: " + error.message);
  process.exit(1);
});
