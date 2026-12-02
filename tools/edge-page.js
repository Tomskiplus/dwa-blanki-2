// =====================================================
//  Uruchamianie strony w Edge "bez okna" i odbieranie jej wyniku
//  (ten sam sposób co w tools/convert-art.js: Node włącza Edge z protokołem DevTools,
//  czeka, aż strona ustawi window.pageResult = obietnica z wynikiem, i odbiera wynik).
//  Bez instalowania programów: Edge jest w Windowsie, fetch i WebSocket są wbudowane w Node.
//
//  Użycie:  const { runPage } = require("./edge-page");
//           const wynik = await runPage("http://127.0.0.1:8123/tools/strona.html");
// =====================================================

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const EDGE = process.env.EDGE || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const WAIT_MS = 180000;   // najdłużej 3 minuty (przerabianie animacji trochę trwa)

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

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

// Otwiera stronę "url" w Edge bez okna i zwraca wartość window.pageResult (gdy obietnica się spełni)
async function runPage(url) {
  // Osobny, świeży profil przeglądarki - żeby nie mieszać się z otwartym Edge
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "dwa-blanki-edge-"));
  spawn(EDGE, [
    "--headless=new", "--disable-gpu", "--no-first-run",
    "--remote-debugging-port=0",   // 0 = przeglądarka sama wybierze wolny port i zapisze go w profilu
    "--user-data-dir=" + profile,
    url,
  ], { detached: true, stdio: "ignore" }).unref();

  const portFile = path.join(profile, "DevToolsActivePort");
  const start = Date.now();
  while (!fs.existsSync(portFile) || fs.readFileSync(portFile, "utf8").trim() === "") {
    if (Date.now() - start > WAIT_MS) throw new Error("przeglądarka się nie uruchomiła");
    await sleep(200);
  }
  const base = "http://127.0.0.1:" + fs.readFileSync(portFile, "utf8").split(/\r?\n/)[0];

  let browser = null;
  try {
    let target = null;
    while (!target) {
      if (Date.now() - start > WAIT_MS) throw new Error("nie widać strony");
      const targets = await (await fetch(base + "/json/list")).json();
      target = targets.find(t => t.type === "page");
      if (!target) await sleep(200);
    }
    browser = await openSocket((await (await fetch(base + "/json/version")).json()).webSocketDebuggerUrl);
    const page = await openSocket(target.webSocketDebuggerUrl);

    // Czekamy, aż strona ustawi window.pageResult, a potem na sam wynik
    let ready = false;
    while (!ready) {
      if (Date.now() - start > WAIT_MS) throw new Error("strona nie skończyła na czas");
      const check = await devtoolsCall(page, "Runtime.evaluate", { expression: "!!window.pageResult", returnByValue: true });
      ready = check.result.value === true;
      if (!ready) await sleep(200);
    }
    const answer = await devtoolsCall(page, "Runtime.evaluate", {
      expression: "window.pageResult", awaitPromise: true, returnByValue: true,
    });
    page.close();
    if (answer.exceptionDetails) throw new Error(answer.exceptionDetails.text);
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

module.exports = { runPage };
