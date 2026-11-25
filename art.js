// =====================================================
//  NAMALOWANE ILUSTRACJE - które jednostki i budynki mają już obrazek.
//  TEN PLIK ROBI SKRYPT tools/convert-art.sh - nie poprawiaj go ręcznie.
//  Obrazki: assets/units/<klucz>.webp i assets/buildings/<klucz>.webp (512×512).
//  Jednostka bez obrazka pokazuje w panelu rysunek z planszy.
// =====================================================

const ART_FILES = {
  units: ["chlop", "eWojownikOrlow", "halabardnik", "kotAk", "lucznik", "oszczepnik", "piechur", "pikinier", "wlocznik", "wojownikOrlow"],
  buildings: ["koszary"],
};
