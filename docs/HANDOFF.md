# Echolight 2.2 · Black Tide

[GitHub](https://github.com/BanioX/Echolight) · [Spielstand des Codes](https://github.com/BanioX/Echolight/commit/66d70d669b263fd0adb59e9d9c76eea112691b58) · [Startprompt](NEUE-SITZUNG.md) · [Screenshots](img)

## In einer frischen Sitzung

1. Aktuellstes `main` verwenden. Basis von 2.2 ist `6a846ca` (The Drowned Choir). Der Spielcode von 2.2 liegt in `66d70d6`. Folgecommits enthalten die Übergabe und den Balancetest. Vorhandene ungesicherte Änderungen beachten.
2. [AGENTS.md](../AGENTS.md) beschreibt die Rollen. Ein kurzer Auftrag mit Schnittstelle und Testziel genügt pro Agent. Für 2.2 haben sechs Agenten an Strecken, Gegnern, Waffen, Gegenständen, Kulissen und Musik gearbeitet. Die Leitung hat Spielmodi, Menü, HUD, Spielstände, Integration und Endtests übernommen.
3. Node 24, npm, Python 3 mit Playwright und Chromium bereitstellen. Bei abweichendem Browserpfad `CHROMIUM` setzen. Aus dem Projektordner starten.

```sh
npm ci
npm run harness
npm run dev
```

Der Harness bricht beim ersten Fehler ab. Nach einer Korrektur lässt sich der betroffene Teil zuerst einzeln starten. `npm run check:ui` braucht die Builds aus `npm run build:pwa`. Für frische Screenshots der Erweiterung `TIDE=1 npm run check:ui` verwenden. Die Dateien landen in `docs/img`.

## Was spielbar ist

**Kampagne** hat neun Abschnitte, drei optionale Kammern und zwei Enden. **Black Tide** startet im Hauptmenü ohne Freischaltbedingung. LUX muss die verstummte dritte Glocke befreien, um ein Boot vom Riff wegzulenken. Sturmdeich führt Doppelsalven ein, Glockenriff kombiniert Klettern und Kreuzfeuer, SIRENE in der Flutkammer prüft Ausweichen und Rückwürfe. Die genauen Werte stehen in [README](../README.md).

- Ein Lauf pro Spielmodus kann pausiert werden. Die drei Black-Tide-Prüfungen teilen sich einen Expeditionsplatz. Die Wahl von Flut oder Sturm gilt für neu gestartete Läufe. Die Werkstatt gilt für beide Modi. Der erste Expeditionssieg schaltet Bumerang und Splitter auch in der laufenden Kampagne frei.
- `src/expedition.ts` enthält Texte, Zeitlimit, Prüfungen und Siegbonus. `src/main.ts` verwaltet Menüs, Übergänge, Schlusswahl und die einmalige Gutschrift in `bankRun`. `src/store.ts` liest alte Spielstände mit dem Schlüssel `echolight.arcade.v2`. `active`, `surface` und `detour` gehören zur Kampagne. `tideActive`, `tideWins`, `tideBest`, `tideAttempts` und `times` gehören zur Expedition.
- `src/game.ts` enthält Simulation, Kollisionen und Kampf. `src/progression.ts` steuert Angebote und Fortschritt. Waffen-IDs 3 und 4 stehen in `src/depths.ts`, Module 12 bis 14 in `src/tideMods.ts` und `src/progression.ts`. Die ursprünglichen Modulangebote sind bei gleichem Seed unverändert.
- `src/tideTerrain.ts` baut Karten 9 bis 11. `src/tideEnemies.ts` definiert die Schussbahnen für Simulation und Warnlinien gemeinsam. `src/art/tide.ts` zeichnet die Kulissen. `src/art/scene.ts` kombiniert Hintergrund, Figuren, HUD und Effekte. Musikgebiete 5, 6 und 7 liegen in `src/audio.ts`.
- Für weitere Gebiete zuerst die Bereichsprüfungen in `isTide`, `isLast`, `begin`, `advance`, `read`, `chart` und der Audioauswahl prüfen. Aktuell gelten Stufen ab 9 als Expedition. Die Kampagne endet bei 8, die Expedition bei 11. Für eine verzweigte Welt bieten sich stabile Raum-IDs mit expliziten Ausgängen an.

## Abnahme und Auslieferung

- Der Harness für 2.2 bestand mit 74 Vitest-Fällen in acht Dateien. `tests/game.test.ts` und `tests/tideTerrain.test.ts` enthalten komplette Läufe mit normalen Eingaben für Kampagne und Springflut (Seed 1). Der Bot benutzt in der Expedition überwiegend die Lanze und wechselt für den Boss zum Puls. Ein Sieg in jeder Kombination aus Prüfung, Seed und Sturm ist damit nicht nachgewiesen.
- `tests/browser.py` prüft mit Chromium unter anderem getrennte Speicherplätze, Wechsel und Abbruch einer Prüfung, Zeitablauf, Freischaltungen, beide Kampagnenenden und Touch-Steuerung in neun Größen. Einzelne Szenen verwenden vorbereitete Zustände aus `tests/fixtures.mjs`. PWA-Neustart und Fortsetzen mit offline geschaltetem Browser sowie die Cache-Simulation sind bestanden.
- `dist/index.html` ist die eigenständige Datei. `pwa-dist/` enthält das HTTPS-Paket. Die bestehende private Echolight-Site wurde auf 2.2 aktualisiert. GitHub und das separate Hosting haben unterschiedliche Git-Historien. Ein GitHub-Push allein aktualisiert die PWA nicht. In der nächsten Sitzung die bestehende Site anhand des Namens und der Besitzrechte ermitteln, dieselbe Adresse und Sichtbarkeit behalten. Keine Zugangsdaten oder privaten Projektmetadaten im öffentlichen Repo hinterlegen.
- [Windows ARM64](../desktop/README.md) hat einen separaten Build. Beim Entpacken des 2.2-Setups wurden 73 Nutzdateien, ARM64-Kennung, Löschliste und Spielarchiv geprüft. Die gepackte App wurde in Linux-Electron zweimal mit demselben Testprofil gestartet. Das ersetzt weder einen Test von Installation und Deinstallation unter Windows auf Snapdragon noch einen iPhone-Safari-Test. Die Browserprüfungen messen keine subjektive Schwierigkeit.

## Schwierigkeit reproduzieren

`npm run balance` spielt die Seeds 1 bis 20 mit identischer Eingabestrategie in acht Konfigurationen. Die Modulwahl bevorzugt Heilung und Schutz. Version 2.2 ergab folgende Siege.

| Modus | Werkstatt | Springflut | Tiefendruck |
|---|---|---|---|
| Flut | 0/0/0 | 20 | 0 |
| Flut | 3/3/3 | 20 | 12 |
| Sturm | 0/0/0 | 0 | 0 |
| Sturm | 3/3/3 | 1 | 0 |

Der Pilot nutzt den Dash erst beim Boss. Seine Niederlagen am Deich liefern einen Vergleichswert für diesen Spielstil. Insbesondere für Sturm mit Tiefendruck fehlt ein erfolgreicher Referenzlauf. Probiere vor einer Änderung der Gegnerwerte eine zweite Strategie mit Rückwürfen auf den Strecken.

## Vorschlag für den nächsten Sprint

Ein verzweigtes Gebiet mit einer neuen Bewegungsfähigkeit, einer wiedererkennbaren Rückroute und einem Geheimraum. Vor dem Ausbau einen kleinen Test mit Rückweg, Speichern mitten im Gebiet und Wechsel in die Kampagne schreiben. Für die Schwierigkeit zuerst beobachten, wo echte Spieler in Tiefendruck Herzen verlieren. Der [Prompt](NEUE-SITZUNG.md) ist ein Vorschlag für den nächsten Auftrag.
