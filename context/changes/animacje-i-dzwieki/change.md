---
change_id: animacje-i-dzwieki
title: Animacje ataku, ruch ilustracji, dźwięki i muzyka
status: implemented
created: 2026-12-02
updated: 2026-12-02
archived_at: null
---

## Notes

animacje ataku (miecz/strzała/kula, mruganie trafionego, powolne znikanie pokonanego), delikatny ruch ilustracji w powiększeniu (oddech, wiatr na flagach) w kodzie, dźwięki generowane w Web Audio (zaznaczenie specyficzne dla jednostki, atak, zmiana tury) i muzyka z wyciszaniem

Decyzje TATY (2026-12-02): ruch obrazków robimy w kodzie (bez wideo z Sory), dźwięki i muzykę
generujemy w kodzie przez Web Audio (bez plików i bez nowych serwisów). Claude robi to sam.

Zmiana w trakcie fazy 3 (TATA, 2026-12-02): syntezowane "głosy" i "bełkot" formantowy brzmiały słabo.
Głosy jednostek i budynków to teraz nagrania CC0 z Freesound.org (assets/sounds/, LICENCJE.md),
efekty walki i interfejsu zostają syntezowane w kodzie. ElevenLabs odrzucony (darmowy plan: tylko
niekomercyjnie i zakaz udostępniania pojedynczych plików - a repo jest publiczne).

Zmiana w fazie 4 (TATA, 2026-12-02): zamiast muzyki syntezowanej - 5 utworów CC0 RandomMind z OpenGameArt
(assets/music/, LICENCJE.md), granych strumieniem przez <audio> + Web Audio (przejścia, pętla bez ciszy z końca pliku).
Test 4.2 sprawdza dane MUSIC_TRACKS (pliki, licencje, pętla) zamiast "melodii w skali".

Zmiana w fazie 5 (TATA, 2026-12-02): oddech całego obrazu, peleryny i pióra usunięte (ruszało się tło).
Zostały flagi, wiszące chorągwie i ogień (32 ilustracje) z automatyczną maską z kolorów - niebo stoi.
Próba z GIF-em z generatora (animacja-chlop.html) odłożona - do-zrobienia.md, punkt 9 (Sora).
