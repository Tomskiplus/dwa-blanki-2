// =====================================================
//  Lista ilustracji do zrobienia "po kolei" w ChatGPT
//
//  Uruchom:  node tools/art-list.js
//  Robi dwa pliki:
//   - context/changes/nowy-wyglad-ui/chatgpt-lista.md - jedna wiadomość do wklejenia w ChatGPT
//     (styl + zasady + wszystkie brakujące obrazki po kolei)
//   - tools/art-order.txt - te same klucze w tej samej kolejności (z niej korzysta tools/name-art.js,
//     który nadaje pobranym plikom dobre nazwy)
//  Opisy bierze z context/changes/nowy-wyglad-ui/ilustracje.md i pomija obrazki, które już są w grze.
//  Ulepszone wersje (D3 = osobne obrazki) idą NA KONIEC listy - żeby numery wcześniejszych się nie zmieniły.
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

// Wiersze tabel: | ✔ | klucz | nazwa | opis |
const items = [];
const upgrades = [];   // ulepszone wersje - dokładamy je na sam koniec
const subjects = {};   // opis każdego obrazka (klucz -> opis) - do trybu --paczka
const upgradeSections = {};   // klucz -> czy to ulepszona wersja (true/false)
let section = "";
for (const line of text.split("\n")) {
  if (line.startsWith("#")) section = line;
  const cells = line.split("|").map(cell => cell.trim());
  // Wiersz z obrazkiem ma w pierwszej kolumnie ☐ albo ✅ (nagłówek "Klucz" i kreski pomijamy)
  if (cells.length < 6 || !["☐", "✅"].includes(cells[1]) || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(cells[2])) continue;
  const [, , key, name, subject] = cells;
  subjects[key] = subject;
  upgradeSections[key] = section.includes("Ulepszone");
  if (subject.startsWith("*(") || alreadyDone(key)) continue;   // próbka albo już zrobione
  (section.includes("Ulepszone") ? upgrades : items).push({ key, name, subject });
}

// =====================================================
//  TRYB PACZKI:  node tools/art-list.js --paczka 10
//  Krótka wiadomość na NOWĄ rozmowę w ChatGPT z N kolejnymi brakującymi obrazkami.
//  Numery = te same co na dużej liście (kolejność z tools/art-order.txt, której tu NIE zmieniamy).
//  Po co? W długiej rozmowie ChatGPT zaczyna się mylić - świeża rozmowa i krótki prompt pomagają.
// =====================================================
const batchFlag = process.argv.indexOf("--paczka");
if (batchFlag !== -1) {
  const size = Number(process.argv[batchFlag + 1]) || 10;
  const order = fs.readFileSync(OUT_ORDER, "utf8").split(/\r?\n/).filter(Boolean);
  const batch = order
    .map((key, index) => ({ key, number: index + 1 }))
    .filter(item => !alreadyDone(item.key))
    .slice(0, size);
  if (batch.length === 0) {
    console.log("Wszystkie obrazki z listy są już w grze!");
    process.exit(0);
  }
  // Klucze ulepszonych wersji (sekcja "Ulepszone" w ilustracje.md) - dla nich dodatkowa linijka w prompcie
  const upgradeKeys = Object.keys(subjects).filter(key => upgradeSections[key]);
  const first = batch[0].number;
  const last = batch[batch.length - 1].number;
  const shortMessage =
`Paint ${batch.length} separate images for a family board game, ONE image per reply.
Style (same for all): Italian Renaissance oil painting, rich warm colors, soft sfumato, fine detail.
Square 1:1. One subject, large, centered, fully visible, three-quarter view. Detailed landscape
background, softer and slightly blurred. Muted earth-tone clothing; shields and flags plain cream
with no emblem. Family-friendly: no blood, no violence shown.
The picture itself: NO border, NO white margin, NO caption, NO letters or numbers inside it - painting edge to edge.
${batch.some(item => upgradeKeys.includes(item.key)) ? "Upgraded units: same kind as the basic unit, but richer and more impressive - finer armor, gold trim.\n" : ""}Write "<number> – <key>" only in your chat reply text, above the image. Then wait until I write "dalej".

${batch.map(item => item.number + " – " + item.key + ": " + subjects[item.key]).join("\n")}

Start with ${first}.`;
  const outBatch = path.join(ROOT, "context/changes/nowy-wyglad-ui/chatgpt-paczka.md");
  fs.writeFileSync(outBatch,
`# Paczka obrazków ${first}–${last} – krótka wiadomość do NOWEJ rozmowy w ChatGPT

Zrobione przez \`node tools/art-list.js --paczka ${size}\`.

1. W ChatGPT zacznij **nową rozmowę** (stara długa rozmowa się „zaśmieca” i ChatGPT myli obrazki).
2. Dołącz jeden gotowy obrazek jako wzór stylu, np. \`assets/surowe/paladyn.png\`, i dopisz pod nim:
   \`Use this image only as the style reference.\`
3. Wklej wiadomość z ramki. Po każdym obrazku: pobierz go, napisz \`dalej\`.
4. Na koniec napisz do Claude „są obrazki”. Claude i tak ogląda każdy obrazek i przydziela go według treści.

\`\`\`
${shortMessage}
\`\`\`
`);
  console.log("Paczka " + first + "–" + last + ": " + path.relative(ROOT, outBatch));
  process.exit(0);
}
const firstUpgrade = items.length + 1;   // numer pierwszej ulepszonej wersji na liście
items.push(...upgrades);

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

## Dopisek – gdy rozmowa w ChatGPT już trwa ze starą listą (48 obrazków)

Ulepszone wersje (decyzja D3: osobne obrazki) są na końcu listy, więc wcześniejsze numery się nie zmieniły.
Jeśli stara wiadomość jest już wysłana, wyślij w tej samej rozmowie ten dopisek (po prostu między obrazkami):

\`\`\`
Please add these ${upgrades.length} images to the END of the list (same STYLE and RULES). The series now has ${total} images in total:
${upgrades.map((item, index) => (firstUpgrade + index) + ". " + item.key + " – " + item.subject).join("\n")}
\`\`\`
`;

fs.writeFileSync(OUT_MESSAGE, doc);
fs.writeFileSync(OUT_ORDER, items.map(item => item.key).join("\n") + "\n");
console.log("Gotowe: " + total + " obrazków na liście");
console.log("  " + path.relative(ROOT, OUT_MESSAGE));
console.log("  " + path.relative(ROOT, OUT_ORDER));
