// =====================================================
//  Przerabianie ilustracji: assets/surowe/<klucz>.png -> assets/units|buildings/<klucz>.webp (512×512)
//  i nowa lista ART_FILES w art.js.  Woła go tools/convert-art.sh (najpierw nazwy, potem to).
//
//  Jak? Node uruchamia Edge bez okna ("headless") ze stroną tools/convert-art.html, która rysuje
//  obrazki na canvasie i zamienia je na .webp. Wynik odbieramy przez "DevTools Protocol" -
//  to ten sam kanał, którym łączą się narzędzia programisty (F12). Bez instalowania czegokolwiek:
//  fetch i WebSocket są wbudowane w Node.
//  (Wcześniej wynik szedł przez --dump-dom, ale gdy Edge jest otwarty, ten wynik ginie.)
// =====================================================

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = path.join(__dirname, "..");
const RAW = path.join(ROOT, "assets/surowe");
const EDGE = process.env.EDGE || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const WAIT_MS = 120000;   // najdłużej tyle czekamy na przeglądarkę

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const fileTime = file => fs.existsSync(file) ? fs.statSync(file).mtimeMs : 0;

// Które surowe obrazki są NOWE albo ZMIENIONE (gotowego .webp nie ma albo jest starszy)?
function filesToConvert() {
  if (!fs.existsSync(RAW)) return [];
  return fs.readdirSync(RAW)
    .filter(file => /\.(png|jpe?g|webp)$/i.test(file))
    .filter(file => {
      const key = file.replace(/\.[^.]+$/, "");
      const done = Math.max(
        fileTime(path.join(ROOT, "assets/units", key + ".webp")),
        fileTime(path.join(ROOT, "assets/buildings", key + ".webp")));
      return done < fileTime(path.join(RAW, file));
    });
}

// Wysyła jedno polecenie DevTools i czeka na odpowiedź
function devtoolsCall(socket, method, params) {
  devtoolsCall.nextId = (devtoolsCall.nextId || 0) + 1;
  const id = devtoolsCall.nextId;
  return new Promise((resolve, reject) => {
    const onMessage = event => {
      const message = JSON.parse(event.data);
      if (message.id !== id) return;
      socket.removeEventListener("message", onMessage);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    };
    socket.addEventListener("message", onMessage);
    socket.send(JSON.stringify({ id, method, params: params || {} }));
  });
}

// Otwiera połączenie WebSocket i czeka, aż będzie gotowe
function openSocket(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    socket.addEventListener("open", () => resolve(socket));
    socket.addEventListener("error", () => reject(new Error("nie da się połączyć z przeglądarką")));
  });
}

async function convert(files) {
  // Osobny, świeży profil przeglądarki - żeby nie mieszać się z otwartym Edge
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "dwa-blanki-edge-"));
  const pageUrl = "file:///" + path.join(__dirname, "convert-art.html").replace(/\\/g, "/") +
    "?pliki=" + files.map(encodeURIComponent).join(",");
  spawn(EDGE, [
    "--headless=new", "--disable-gpu", "--no-first-run",
    "--allow-file-access-from-files",        // strona z dysku może czytać obrazki z dysku
    "--remote-debugging-port=0",             // 0 = przeglądarka sama wybierze wolny port...
    "--user-data-dir=" + profile,
    pageUrl,
  ], { detached: true, stdio: "ignore" }).unref();

  // ...i zapisze go w pliku DevToolsActivePort w profilu
  const portFile = path.join(profile, "DevToolsActivePort");
  const start = Date.now();
  while (!fs.existsSync(portFile) || fs.readFileSync(portFile, "utf8").trim() === "") {
    if (Date.now() - start > WAIT_MS) throw new Error("przeglądarka się nie uruchomiła");
    await sleep(200);
  }
  const port = fs.readFileSync(portFile, "utf8").split(/\r?\n/)[0];
  const base = "http://127.0.0.1:" + port;

  let browser = null;
  try {
    // Szukamy karty z naszą stroną
    let target = null;
    while (!target) {
      if (Date.now() - start > WAIT_MS) throw new Error("nie widać strony convert-art.html");
      const targets = await (await fetch(base + "/json/list")).json();
      target = targets.find(t => t.type === "page" && t.url.includes("convert-art.html"));
      if (!target) await sleep(200);
    }
    browser = await openSocket((await (await fetch(base + "/json/version")).json()).webSocketDebuggerUrl);
    const page = await openSocket(target.webSocketDebuggerUrl);

    // Czekamy, aż strona skończy (window.convertResult = obietnica z wynikiem)
    let ready = false;
    while (!ready) {
      if (Date.now() - start > WAIT_MS) throw new Error("strona nie skończyła na czas");
      const check = await devtoolsCall(page, "Runtime.evaluate", { expression: "!!window.convertResult", returnByValue: true });
      ready = check.result.value === true;
      if (!ready) await sleep(200);
    }
    const answer = await devtoolsCall(page, "Runtime.evaluate", {
      expression: "window.convertResult", awaitPromise: true, returnByValue: true,
    });
    page.close();
    return answer.result.value;
  } finally {
    // Zamykamy przeglądarkę i sprzątamy tymczasowy profil
    if (browser) {
      try { await devtoolsCall(browser, "Browser.close"); } catch (error) { /* już zamknięta */ }
      browser.close();
    }
    await sleep(1000);
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch (error) { /* trudno */ }
  }
}

// Lista ART_FILES w art.js = wszystkie obrazki, które są w assets/units i assets/buildings
function writeArtList() {
  const list = folder => {
    const dir = path.join(ROOT, folder);
    return fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(".webp")).map(f => f.slice(0, -5)).sort() : [];
  };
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
  fs.writeFileSync(path.join(ROOT, "art.js"), code);
  console.log("art.js: " + units.length + " jednostek, " + buildings.length + " budynków z obrazkiem");
}

async function main() {
  const files = filesToConvert();
  if (files.length === 0) {
    console.log("Nie ma nowych obrazków w assets/surowe/ - nie ma czego przerabiać.");
  } else {
    console.log("Przerabiam: " + files.join(", "));
    const results = await convert(files);
    for (const item of results) {
      if (item.error) { console.log("  POMINIĘTY " + item.name + ": " + item.error); continue; }
      const out = path.join(ROOT, "assets", item.folder, item.key + ".webp");
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, Buffer.from(item.data.split(",")[1], "base64"));
      console.log("  OK assets/" + item.folder + "/" + item.key + ".webp (" + Math.round(fs.statSync(out).size / 1024) + " KB)");
    }
  }
  writeArtList();
}

main().catch(error => {
  console.log("Błąd: " + error.message);
  process.exit(1);
});
