// =====================================================
//  NAMALOWANE ILUSTRACJE - które jednostki i budynki mają już obrazek.
//  TEN PLIK ROBI SKRYPT tools/convert-art.sh - nie poprawiaj go ręcznie.
//  Obrazki: assets/units/<klucz>.webp i assets/buildings/<klucz>.webp (512×512).
//  Jednostka bez obrazka pokazuje w panelu rysunek z planszy.
// =====================================================

const ART_FILES = {
  units: ["armatkaTurbo", "bombarda", "chlop", "chlopUlepszony", "ciezkaKawaleria", "eOszczepnik", "eWojownikOrlow", "eWojownikOrlowUl", "halabardnik", "jez", "kawaleria1", "kawaleria2", "kawaleriaZLukiem", "kawaleriaZLukiem2", "kotAk", "lucznik", "lucznikKompozytowy", "mamut", "miniArmatka", "opancerzonyPaladyn", "oszczepnik", "paladyn", "piechur", "piechurUlepszony", "pikinier", "plonacyOszczepnik", "podwojnyHalabardnik", "shurikeniarz", "skorpion", "slon", "slonOpancerzony", "slonTrykacz", "slonZBalista", "slonZTaranem", "superLucznik", "ulan", "ulanZPancerzem", "ulepszonaArmatkaTurbo", "ulepszonaKawaleriaZLukiem2", "ulepszonaMiniArmatka", "ulepszonyLucznikKomp", "ulepszonyPaladyn", "ulepszonyPodwHalabardnik", "ulepszonySkorpion", "ulepszonySlonOpanc", "ulepszonySuperLucznik", "wlocznik", "wojownikOrlow", "wyszkolonyLucznik", "zaba", "zwiadowca"],
  buildings: ["bramaDrewniana", "bramaKamienna", "dom", "koszary", "mur", "palisada", "ratusz", "stajnia", "strzelnica", "uniwersytet", "wiezaDrewniana", "wiezaKamienna", "zamek"],
};
