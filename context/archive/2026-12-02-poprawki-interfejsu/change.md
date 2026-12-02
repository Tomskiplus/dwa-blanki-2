---
change_id: poprawki-interfejsu
title: Poprawki interfejsu – dymki na telefonie, licznik ruchu, podświetlenie, opóźnienie zwycięstwa
status: archived
created: 2026-12-02
updated: 2026-12-02
archived_at: 2026-12-02T18:01:41Z
---

## Notes

Poprawki interfejsu z context/foundation/do-zrobienia.md punkt 8: (1) na telefonie stuknięcie w elementy paska u góry (punkty budowy, bonus +1, era, kwadraciki graczy) pokazuje dymek z tekstem, który na komputerze jest w atrybucie title (index.html ok. linii 258-260, ui-panel.js renderHud: hud.era.title i title kwadracików graczy); (2) licznik ruchu w karcie jednostki ma pokazywać „zostało/razem”, np. 4/13 (dziś ui-panel.js ok. linii 367 pokazuje samo squad.points z getSquadOfUnit w rules.js: points = minFree + game.buildPoints) – trzeba ustalić, co znaczy „razem”; (3) na komputerze jednostka pod myszką delikatnie się wyróżnia (jasna obwódka / lekkie uniesienie – zaproponuj); (4) do decyzji: opóźnić ekran zwycięstwa o ok. 1 s, żeby było widać animację ostatniego ciosu.
