#!/usr/bin/env bash
# =====================================================
#  Zrzuty ekranu gry - przeglądarka Edge bez okna ("headless") robi zdjęcia ekranów.
#  Po co? Żeby sprawdzić wygląd (np. czy napis mieści się w przycisku) bez klikania.
#
#  Użycie (w terminalu Git Bash, w folderze gry):
#     bash tests/zrzuty.sh                 -> zrzuty lądują w folderze tymczasowym
#     bash tests/zrzuty.sh C:/jakis/folder -> zrzuty lądują we wskazanym folderze
#
#  Ekran wybiera parametr w adresie, np. index.html?ekran=bot (patrz openScreenFromAddress w game.js).
#  Zrzuty NIE trafiają do repozytorium - to tylko podgląd.
# =====================================================

# Gdzie jest Edge (można podmienić: EDGE="..." bash tests/zrzuty.sh)
EDGE="${EDGE:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"

# Zamienia ścieżkę Git Basha (/c/Users/...) na taką, którą rozumie Edge (C:/Users/...)
to_windows_path() {
  if command -v cygpath >/dev/null 2>&1; then cygpath -m "$1"; else echo "$1"; fi
}

ROOT="$(to_windows_path "$(cd "$(dirname "$0")/.." && pwd)")"   # folder gry
OUT="$(to_windows_path "${1:-${TEMP:-/tmp}/dwa-blanki-zrzuty}")"  # folder na zrzuty
mkdir -p "$OUT"

if [ ! -f "$EDGE" ]; then
  echo "Nie znalazłem przeglądarki Edge: $EDGE"
  exit 1
fi

# Robi jeden zrzut: shot <nazwa> <szerokość,wysokość> <parametry adresu> [strona]
# strona = index.html (domyślnie) albo tests/telefon.html (gra w ramce telefonu 390×844 -
# Edge bez okna nie umie zrobić okna węższego niż ~500 px, więc telefon udajemy ramką)
shot() {
  local name="$1" size="$2" query="$3" page="${4:-index.html}"
  # --force-prefers-reduced-motion = "ogranicz ruch": bez animacji, więc zrzut nie łapie
  # ekranu w połowie pojawiania się (wtedy wszystko byłoby blade)
  # --user-data-dir = osobny profil (inaczej przy otwartym Edge zrzut się nie zrobi)
  "$EDGE" --headless=new --disable-gpu --hide-scrollbars --force-prefers-reduced-motion --window-size="$size" \
    --user-data-dir="$(to_windows_path "${TEMP:-/tmp}/dwa-blanki-edge")" \
    --virtual-time-budget=5000 --screenshot="$OUT/$name.png" \
    "file:///$ROOT/$page?$query" >/dev/null 2>&1
  echo "  $OUT/$name.png"
}

echo "Robię zrzuty ekranu..."

# Komputer (1280×800)
shot komputer-tytul    1280,800 "ekran=tytul"
shot komputer-single   1280,800 "ekran=single"
shot komputer-autorzy  1280,800 "ekran=autorzy"
shot komputer-edytor   1280,800 "ekran=edytor"
shot komputer-edytor-8 1280,800 "ekran=edytor&gracze=8"
shot komputer-bot      1280,800 "ekran=bot"
shot komputer-gra      1280,800 "ekran=gra"
shot komputer-baner    1280,800 "ekran=gra&baner=1"
shot komputer-gra-srednia 1280,800 "ekran=gra&plansza=srednia"
shot komputer-gra-duza 1280,800 "ekran=gra-bot&plansza=duza"
shot komputer-ratusz   1280,800 "ekran=gra&zaznacz=ratusz"
shot komputer-jednostka 1280,800 "ekran=gra&zaznacz=jednostka"
shot komputer-stawianie 1280,800 "ekran=gra&zaznacz=stawianie"
shot komputer-zwyciestwo 1280,800 "ekran=zwyciestwo"
shot komputer-pauza     1280,800 "ekran=gra-bot&pauza=pomoc"
shot komputer-multi     1280,800 "ekran=multi"
shot komputer-szukanie  1280,800 "ekran=szukanie"
shot komputer-koniec-online 1280,800 "ekran=koniec-online"
shot komputer-przegrana-online 1280,800 "ekran=przegrana-online"
shot komputer-przyblizona 1280,800 "ekran=gra-bot&plansza=duza&przybliz=2"
shot komputer-komunikat 1280,800 "ekran=gra&zaznacz=ratusz&komunikat=Za mało punktów budowy (masz 2, potrzeba 4)."
shot komputer-walka-lot 1280,800 "ekran=gra&walka=0.55"
shot komputer-walka-cel 1280,800 "ekran=gra&walka=0.97"
shot komputer-obraz     1280,800 "ekran=gra&obraz=piechur"
shot komputer-obraz-kot 1280,800 "ekran=gra&obraz=kotAk"
# Najdłuższa nazwa koloru ("Ciemnopomarańczowy 1") - czy mieści się w pigułce, na banerze i na końcu?
shot komputer-dluga-baner  900,600  "ekran=gra&kraje=1,1&baner=1"
shot komputer-dluga-ratusz 820,600  "ekran=gra&kraje=1,1&zaznacz=ratusz"
shot komputer-dluga-wygrana 900,600 "ekran=zwyciestwo&kraje=1,1"
# Koszary w 3. erze: przyciski z długimi nazwami ("Wojownik orłów") i ulepszeniami
shot komputer-koszary       1280,800 "ekran=gra&zaznacz=koszary&era=3"
shot komputer-koszary-waska 900,600  "ekran=gra&zaznacz=koszary&era=3"

# Telefon (390×844 - typowy telefon trzymany pionowo)
shot telefon-tytul     390,844  "ekran=tytul"            tests/telefon.html
shot telefon-single    390,844  "ekran=single"           tests/telefon.html
shot telefon-bot       390,844  "ekran=bot"              tests/telefon.html
shot telefon-autorzy  390,844  "ekran=autorzy"          tests/telefon.html
shot telefon-edytor-8  390,844  "ekran=edytor&gracze=8"  tests/telefon.html
shot telefon-gra       390,844  "ekran=gra-bot"          tests/telefon.html
shot telefon-ratusz    390,844  "ekran=gra&zaznacz=ratusz" tests/telefon.html
shot telefon-gra-duza  390,844  "ekran=gra-bot&plansza=duza&dotyk=1" tests/telefon.html
shot telefon-wieksza   390,844  "ekran=gra&zaznacz=ratusz&wieksza=1&dotyk=1" tests/telefon.html
shot telefon-stawianie 390,844  "ekran=gra&zaznacz=stawianie&dotyk=1" tests/telefon.html
shot telefon-zwyciestwo 390,844 "ekran=zwyciestwo"       tests/telefon.html
shot telefon-pauza     390,844  "ekran=gra&pauza=pomoc"  tests/telefon.html
shot telefon-multi     390,844  "ekran=multi"            tests/telefon.html
shot telefon-szukanie  390,844  "ekran=szukanie"         tests/telefon.html
shot telefon-koniec-online 390,844 "ekran=koniec-online" tests/telefon.html
shot telefon-dluga-baner 390,844 "ekran=gra&kraje=1,1&baner=1" tests/telefon.html
shot telefon-dluga-wygrana 390,844 "ekran=zwyciestwo&kraje=1,1" tests/telefon.html
shot telefon-koszary 390,844 "ekran=gra&zaznacz=koszary&era=3" tests/telefon.html
shot telefon-komunikat 390,844  "ekran=gra&zaznacz=ratusz&dotyk=1&komunikat=Za mało punktów budowy (masz 2, potrzeba 4)." tests/telefon.html

echo "Gotowe: $OUT"
