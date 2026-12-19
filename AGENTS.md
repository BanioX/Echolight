# Echolight entwickeln

Einstieg über [Handoff](docs/HANDOFF.md), [Auftrag](docs/NEUE-SITZUNG.md) und [README](README.md). Die Spielfigur heißt LUX. Spieltitel und Erweiterungen haben englische Namen. Low Signal hat deutsche und englische Texte, das Archiv ist deutsch. Erhalte die Lesbarkeit der Silhouetten auf dem 480 × 270 Pixel großen Spielfeld, auch auf Touch-Geräten.

## Gemeinsame Arbeit

Die Leitung plant die kreative Richtung und verteilt die Zuständigkeiten vor dem ersten Edit. Wunschbesetzung des Projektinhabers ist GPT-6.3 Astra mit Ultra für die reine Orchestrierung. Die Implementierung übernehmen sechs effiziente, kostengünstige Agenten. Geeignet sind GPT-6 Luna und GPT-6.2 Sol, sofern verfügbar. Prüfe die tatsächliche Modellauswahl. Die Leitung prüft die Integration, nimmt die Änderungen ab und veröffentlicht. Korrekturen am Code gehen an die zuständigen Agenten.

| Bereich | Eigener Code | Testziel |
|---|---|---|
| Leveldesign und Geschichte | Räume, Türen, Funktexte | Gleiche Seeds, erreichbare Hin- und Rückwege |
| Menüführung | App, Einstellungen, Speicher, Tutorial | Erststart, Sprachwechsel, Fortsetzen, Archiv |
| Spielmechanik | Simulation, Fortschritt, Waffen | Regulärer Durchlauf, Sperren, Abkürzungen, Tod |
| Gegner und Grafik | Muster, Figuren, Kulissen, HUD | Vorwarnung deckt sich mit Salve, Kontrast, reduzierte Bewegung |
| Mobil und Diagnose | Eingabe, Layout der Tasten, lokale Konsole | Mehrere Finger, Abbruch, FPS, sichere Befehle |
| Qualität und Build | Browserprüfungen, PWA, Worker | Offline-Start, alte Spielstände, Veröffentlichungspaket |

- Schreibe neue Systeme nach Möglichkeit in eigene Module. Vereinbare Namen, Datentypen, Stufen-IDs, Ereignisse und Exporte vorab. Die Spielmechanik integriert `src/game.ts`, die Menüführung `src/main.ts`. Falls mehrere Personen eine Datei bearbeiten, trenne Funktionsbereiche ausdrücklich und formatiere erst nach der Zusammenführung.
- Arbeite im passenden Checkout von BanioX/Echolight. Prüfe Branch, Remote und lokale Änderungen. Lasse fremde Änderungen und Siliziumnacht unangetastet. Nur die Leitung integriert und veröffentlicht im vereinbarten Umfang.
- Die Simulation in `src/game.ts` läuft mit 120 Hz. Behalte sie ohne DOM, Uhrzeit oder ungesetzten Zufall testbar. Karten und Modulangebote müssen aus dem Seed reproduzierbar sein. Neue IDs anhängen. Bereits gespeicherte Zahlen sind Teil des Speicherformats.
- Halte Low Signal, Kampagne, Kammern und Expedition getrennt. Eine Belohnung darf genau einmal gebucht werden. Prüfe Fortsetzen nach Menü, Reload und Offline-Start. Keine Spielstanddaten oder Zugangsdaten ins Repository schreiben.
- Teste pro Teilaufgabe mit `npm test -- tests/DATEI.test.ts`. Liefere Dateiliste, Schnittstellen, Tests und Restunsicherheiten knapp an die Leitung. Bei Übergabe `npm run harness` und `git diff --check` ausführen. Siehe README für Abhängigkeiten und Screenshots.
