#!/usr/bin/env bash
# =====================================================
#  Przerabianie ilustracji do gry
#
#  1. Surowe obrazki z generatora wrzucasz do assets/surowe/ (nazwa = klucz z data.js,
#     np. piechur.png, albo nazwa z ChatGPT - wtedy klucz nada tools/name-art.js).
#     Ten folder nie trafia do gita (duże pliki).
#  2. Uruchamiasz (w terminalu Git Bash, w folderze gry):   bash tools/convert-art.sh
#  3. Każdy NOWY albo ZMIENIONY obrazek staje się kwadratem 512×512 .webp w
#     assets/units/ albo assets/buildings/, a lista ART_FILES w art.js się odświeża.
#
#  Szczegóły: tools/name-art.js (nazwy) i tools/convert-art.js (przerabianie przez Edge bez okna).
#  Inna ścieżka do Edge:  EDGE="C:/.../msedge.exe" bash tools/convert-art.sh
# =====================================================

cd "$(dirname "$0")/.." || exit 1   # folder gry

# Najpierw nazwy: pliki pobrane z ChatGPT dostają klucze z tools/art-order.txt w kolejności pobrania
node tools/name-art.js || exit 1

# Potem przerabianie i nowa lista ART_FILES
node tools/convert-art.js
