// =====================================================
//  Lista ilustracji do zrobienia "po kolei" w ChatGPT
//
//  Uruchom:  node tools/art-list.js
//  Robi dwa pliki:
//   - context/changes/nowy-wyglad-ui/chatgpt-lista.md - jedna wiadomość do wklejenia w ChatGPT
//     (styl + zasady + wszystkie brakujące obrazki po kolei)
//   - tools/art-order.txt - te same klucze w tej samej kolejności (z niej korzysta tools/name-art.js,
//     który nadaje pobranym plikom dobre nazwy)
//  Opisy bierze z context/changes/nowy-wyglad-ui/ilustracje.md, pomija obrazki, które już są w grze,
//  i ulepszone wersje (decyzja D3 jeszcze otwarta).
// =====================================================

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SOURCE = path.join(ROOT, "context/changes/nowy-wyglad-ui/ilustracje.md");
const OUT_MESSAGE = path.join(ROOT, "context/changes/nowy-wyglad-ui/chatgpt-lista.md");
const OUT_ORDER = path.join(__dirname, "art-order.txt");

const text = fs.readFileSync(SOURCE, "utf8");

// Blok stylu = pierwszy blok ``` po nagłówku "BLOK STYLU"
const styleStart = text.indexOf("## BLOK STYLU");
const styleBlock = text.slice(styleStart).split("```")[1].trim().replace(/\s*\n\s*/g, " ");

// Czy obrazek już jest w grze?
function alreadyDone(key) {
  return ["units", "buildings"].some(folder => fs.existsSync(path.join(ROOT, "assets", folder, key + ".webp")));
}

// Wiersze tabel: | ✔ | klucz | nazwa | opis |  - pomijamy sekcję ulepszonych wersji
const items = [];
let section = "";
for (const line of text.split("\n")) {
  if (line.startsWith("#")) section = line;
  const cells = line.split("|").map(cell => cell.trim());
  // Wiersz z obrazkiem ma w pierwszej kolumnie ☐ albo ✅ (nagłówek "Klucz" i kreski pomijamy)
  if (cells.length < 6 || !["☐", "✅"].includes(cells[1]) || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(cells[2])) continue;
  if (section.includes("Ulepszone")) continue;
  const [, , key, name, subject] = cells;
  if (subject.startsWith("*(") || alreadyDone(key)) continue;   // próbka albo już zrobione
  items.push({ key, name, subject });
}

const total = items.length;
const list = items.map((item, index) => (index + 1) + ". " + item.key + " – " + item.subject).join("\n");

const message =
`I am making ${total} illustrations for my family's browser game. Please create them one by one.

STYLE (use it for every image, never change it):
${styleBlock}

RULES:
- Exactly ONE image per reply, square 1:1, following the STYLE.
- Above each image write one short line: "<number>/${total} – <key>" (for example "1/${total} – ${items[0] ? items[0].key : "chlop"}").
- After each image stop and wait. When I write "dalej", make the next image from the list.
- When I write "jeszcze raz", make the same image again (same number).
- Keep the same painting style, light and level of detail for the whole series.

LIST:
${list}

Start now with number 1.`;

const doc =
`# Wiadomość do ChatGPT – wszystkie ilustracje po kolei

Zrobione przez \`node tools/art-list.js\` (z opisów w \`ilustracje.md\`). Obrazków na liście: **${total}**.

## Jak używać (TATA)
1. W ChatGPT otwórz **nową rozmowę**. Najlepiej dołącz do niej obrazek \`assets/surowe/piechur.png\`
   jako wzór stylu i dopisz na początku: "This image is the style reference."
2. Skopiuj całą wiadomość z ramki niżej i wyślij.
3. Po każdym obrazku: **pobierz go** (do \`assets/surowe/\`, nazwy nie trzeba zmieniać), potem napisz \`dalej\`.
   - Obrazek się nie udał? Napisz \`jeszcze raz\` i pobierz **tylko** ten udany.
   - **Ważne:** pobieraj po kolei, jeden plik na numer. Nazwy nadaje potem \`tools/name-art.js\`
     według kolejności pobrania.
4. ChatGPT ma limit obrazków na kilka godzin. Gdy go złapie, wróć do **tej samej rozmowy** później i napisz \`dalej\`.
5. Co jakiś czas (albo na końcu) napisz do Claude „są obrazki”. Claude nada nazwy, sprawdzi każdy
   obrazek, czy pasuje do numeru, zmniejszy je i wstawi do gry.

## Wiadomość do skopiowania

\`\`\`
${message}
\`\`\`
`;

fs.writeFileSync(OUT_MESSAGE, doc);
fs.writeFileSync(OUT_ORDER, items.map(item => item.key).join("\n") + "\n");
console.log("Gotowe: " + total + " obrazków na liście");
console.log("  " + path.relative(ROOT, OUT_MESSAGE));
console.log("  " + path.relative(ROOT, OUT_ORDER));
