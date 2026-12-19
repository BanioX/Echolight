# Echolight entwickeln

Einstieg über [Handoff](docs/HANDOFF.md) und [README](README.md). Die Spielfigur heißt LUX. Spieltitel und Erweiterungen haben englische Namen, UI und Geschichte sind auf Deutsch. Erhalte die Lesbarkeit der Silhouetten auf dem 480 × 270 Pixel großen Spielfeld, auch auf Touch-Geräten.

## Gemeinsame Arbeit

Bei einer Erweiterung mit mehreren Agenten verteilt die Leitung die Zuständigkeiten vor dem ersten Edit. Kleine Aufgaben brauchen nur die betroffenen Bereiche. Eine mögliche Aufteilung für eine große Erweiterung ist folgende.

| Bereich | Eigener Code | Testziel |
|---|---|---|
| Strecken | Terrain-Generatoren, Karten | Gleiche Seeds, erreichbare Wege und Belohnungen |
| Waffen | Schussverhalten, Waffendaten | Treffer, Rückflug, Schilde und Freischaltung |
| Gegner | Angriffsmuster und Figuren | Vorwarnung deckt sich mit Salve, beide Schwierigkeitsgrade |
| Gegenstände | Module, Loot und Sprites | Heilung, Grenzwerte und Kombinationen |
| Grafik | Hintergrundebenen und Partikel | Kontrast, reduzierte Bewegung und Bildkosten |
| Musik | Web Audio | Lautstärke, Stummschaltung und Gebietswechsel |
| Leitung | Integration, Speicher, Menüs und QA | Vollständiger Lauf, alte Spielstände, PWA und Übergabe |

- Schreibe neue Systeme nach Möglichkeit in eigene Module. Vereinbare Namen, Datentypen, Stufen-IDs, Ereignisse und Exporte vorab. Die Leitung integriert gemeinsame Dateien wie `src/game.ts` und `src/main.ts`. Falls mehrere Personen eine Datei bearbeiten, trenne Funktionsbereiche ausdrücklich und formatiere erst nach der Zusammenführung.
- Arbeite im passenden Checkout von BanioX/Echolight. Prüfe Branch, Remote und lokale Änderungen. Lasse fremde Änderungen und Siliziumnacht unangetastet. Nur die Leitung integriert und veröffentlicht im vereinbarten Umfang.
- Die Simulation in `src/game.ts` läuft mit 120 Hz. Behalte sie ohne DOM, Uhrzeit oder ungesetzten Zufall testbar. Karten und Modulangebote müssen aus dem Seed reproduzierbar sein. Neue IDs anhängen. Bereits gespeicherte Zahlen sind Teil des Speicherformats.
- Halte Kampagne, Kammern und Expedition getrennt. Eine Belohnung darf genau einmal gebucht werden. Prüfe Fortsetzen nach Menü, Reload und Offline-Start. Keine Spielstanddaten oder Zugangsdaten ins Repository schreiben.
- Teste pro Teilaufgabe mit `npm test -- tests/DATEI.test.ts`. Liefere Dateiliste, Schnittstellen, Tests und Restunsicherheiten knapp an die Leitung. Bei Übergabe `npm run harness` und `git diff --check` ausführen. Siehe README für Abhängigkeiten und Screenshots.
