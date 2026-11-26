// =====================================================
//  NAMALOWANE ILUSTRACJE - które jednostki i budynki mają już obrazek.
//  TEN PLIK ROBI SKRYPT tools/convert-art.sh - nie poprawiaj go ręcznie.
//  Obrazki: assets/units/<klucz>.webp i assets/buildings/<klucz>.webp (512×512).
//  Jednostka bez obrazka pokazuje w panelu rysunek z planszy.
// =====================================================

const ART_FILES = {
  units: ["bombarda", "chlop", "ciezkaKawaleria", "eOszczepnik", "eWojownikOrlow", "halabardnik", "kawaleria1", "kawaleria2", "kotAk", "lucznik", "miniArmatka", "oszczepnik", "paladyn", "piechur", "pikinier", "slon", "ulan", "wlocznik", "wojownikOrlow", "wyszkolonyLucznik"],
  buildings: ["koszary"],
};
