# Echolight · Low Signal

LUX kehrt zum Mondkai zurück, als ein altes Klopfzeichen aus den Rohren dringt. Iva ist im Maschinenraum eingeschlossen. Der Hüter hält die dritte Glocke und den Notaufzug fest.

![Echolight Low Signal am Mondkai](docs/img/LowSignal-Titel.png)

**Version 3.2 · Low Signal** ist ein umfangreiches Story-Metroidvania am nächtlichen Meer und unter dem tiefen Hafen. Erkunde **28 verbundene Räume** über fünf Biome (Mondkai & Turm, Tiefenflügel, Werft, Glasriff, Eiskammer & Tiefster Grund), lerne neue Bewegungen und Werkzeuge schrittweise und kehre mit Abkürzungen in bekannte Bereiche zurück. LUX’ Puls zielt automatisch; acht Waffen schaltest du im Verlauf frei und wechselst sie selbst. Sammle acht zweisprachige **Echobänder** für das vollständige Funkbuch und stelle dich fünf mehrphasigen Bossen bis zum Monolith im Tiefsten Grund. Chips, Werkstatt und die Modulauswahl am Tor bleiben im Archiv. Nach jedem Bosskampf kannst du alle Wege weiter erkunden.

![Erste Bewegung und Tutorial](docs/img/LowSignal-Tutorial.png)

Spiele direkt unter [echolight.hyseni-alban.workers.dev](https://echolight.hyseni-alban.workers.dev/) oder lokal mit Node.js 22.12 oder neuer.

```sh
npm ci
npm run dev
```

Öffne die von Vite angezeigte Adresse. Für ein eigenständiges Paket nutze `npm run build`. Die Datei `dist/index.html` enthält Spiel, Grafik und synthetisierte Musik. Für iPhone installierst du das HTTPS-Paket mit `npm run build:pwa` aus `pwa-dist/`. Öffne die Seite in Safari, füge sie über „Teilen“ zum Home-Bildschirm hinzu und warte beim ersten Start online, bis „Offline bereit“ erscheint.

- **Sprache** Wechsle zwischen Deutsch und Englisch über DE/EN im Hauptmenü. Geschichte, Hinweise und Bedienung folgen der gewählten Sprache.
- **Mobil** Querformat empfohlen. Berühre die linke Spielfläche, um den Bewegungsstick einzublenden. Angriff, Sprung und Dash liegen rechts.
- **Tastatur** A/D oder Pfeile zum Laufen, Leertaste/W/↑ zum Springen, J/C zum Angreifen, Q/E zum Waffenwechsel, Umschalt/K/X für Dash und Esc/P für Pause.
- **Gamepad** Stick oder Steuerkreuz zum Laufen, A zum Springen, X zum Angriff, B für Dash und Y zum Waffenwechsel.
- **Fähigkeiten & Waffen** Am Turmfuß werden Puls und **Magnetlasso** verfügbar. Das Lasso zieht Funde, **Zugstecker** (sofortige Heilung, Schild oder Boost), Signalglocken und Gegner heran – oder schwingt LUX an **Zugankern** über Abgründe. Im Pumpenraum trifft die **Elektropeitsche** mehrere Gegner mit Kettenfunken, löscht rote Schüsse, bricht Risswände, gibt in der Luft kurzen Auftrieb und entlädt **Stromspulen**. Der Luftkern schaltet den Luftsprung frei, der Obere Gang den Dash, die Galerie den **Wirbel** und ein Dash-Siegel den **Sucher**. In der Turbinenkammer folgt der **Schallbogen** (durchdringt Gegner und schlägt Signalglocken). In der Werft (Nietwerk) wartet die **Blitzlanze** (bricht Risswände und lädt Stromspulen aus der Ferne), in der Eiskammer (Eisrelais) der **Gezeitenstoß** (Rundum-Impuls gegen Schüsse, Glocken, Spulen und Schotten). **Sprungpads**, fahrende **Fähren**, **Aufwinde** und brüchige **Risswände** sorgen in allen fünf Biomen für Abwechslung. Tippe auf den Waffennamen, um zwischen freigeschalteten Waffen zu wechseln.
- **Echobänder & Bosse** Acht Echobänder erzählen die Geschichte des tiefen Hafens (Band 03 fällt beim Wrackbagger in Raum 27). Fünf Bosse – Klöppel (19), Herold (23), Wrackbagger (27), Frostleviathan (35) und Monolith (39, fünf Phasen) – schalten dauerhafte Herzboni und das erweiterte Ende frei.
- **Hilfe** Kurze Hinweise erscheinen beim ersten Besuch eines Raums. Der Puls zielt automatisch.
- **Diagnose und FPS** Öffne die Einstellungen und aktiviere Debug-Konsole oder FPS-Anzeige. In der Diagnosekonsole zeigt `help` die Befehle `status`, `position`, `actors`, `room`, `fps` und `clear`. Die Abfragen lesen lokale Spielwerte.
- **Spielstände** Low Signal, Kampagne und Black Tide haben getrennte Fortsetzungen. Ein neuer Lauf überschreibt nur den Spielstand des gewählten Modus.

![Glockengalerie und Hüter](docs/img/LowSignal-Galerie.png)

## Archiv · Version 2.2

Die Kampagne **The Drowned Choir** und **Black Tide** bleiben im Archiv verfügbar. Die Kampagne führt durch neun Hauptabschnitte; drei optionale Kammern erzählen, wer den Leuchtturm abgeschaltet hat. Mit allen drei Signalen ändert sich das Finale.

Öffne im Hauptmenü **Archiv**, um Kampagne oder Black Tide fortzusetzen. Die alten Modi bleiben deutschsprachig und behalten ihre eigenen Spielstände.

| Aktion | Tastatur | Gamepad im Lauf | Touch |
|---|---|---|---|
| Laufen und Klettern | A/D oder ←/→ | Stick oder Steuerkreuz | Richtung halten |
| Springen, Luftsprung und Wandabsprung | Leertaste, W oder ↑ | A | Sprung |
| Feuern mit Zielhilfe | J oder C halten | X oder RT | Angriff |
| Waffe wechseln | Q oder E | Y | Waffennamen antippen |
| Echodash | Umschalt, K oder X | B oder RB | Dash |
| Durch Plattform, Luke oder Sturzschlag | S oder ↓ | Unten | Pfeil nach unten |
| Pause | Esc oder P | Start | Pause |

### Erste Schritte im Archiv

Halte die Richtung zur massiven Wand, um hochzuklettern. Drücke Sprung, um dich abzustoßen. In der Luft löst ↓ einen Sturzschlag aus. Der Aufprall trifft Gegner in der Nähe, lädt den Dash und bricht Bodensiegel auf. Durch schwebende Plattformen kannst du im Stand mit ↓ absteigen.

Ein Dash durch Gegner lädt den nächsten Dash und den Luftsprung auf. Rote Projektile lassen sich damit zurückwerfen. Die türkisfarbene Leiste zeigt die Ladezeit. Nach jedem Abschnitt wählst du eines aus drei Modulen. Erbeutete Chips kannst du am Ende eines Laufs für dauerhafte Verbesserungen in der Werkstatt ausgeben.

![Tauchglocke mit Wandmarkierungen und einem Scharfschützen](docs/img/Tauchglocke.png)

### Unter dem Kai

In den Abschnitten 1, 4 und 7 öffnet der goldmarkierte Wächter bei seiner Niederlage auch eine Luke links vom Tor. Kehre zur leuchtenden Bodenplatte zurück, drücke ↓ und suche in der Kammer das Siegel rechts. Springe darüber und drücke im Sprung ↓. Der Fund bringt 15 Chips, bis zu zwei Herzen und eine Nachricht von Iva. Wer vorher umkehrt, kann im selben Abschnitt zur Kammer zurückkehren.

Der **Puls** ist schnell und zuverlässig. Der **Fächer** trifft auf kurze Distanz mit fünf Splittern. Die **Lanze** durchschlägt Schilde und trifft mehrere Gegner in einer Reihe. Sie steht nach dem ersten Signal dauerhaft oder nach ANKER für den aktuellen Lauf bereit. Schildwachen öffnen ihre Deckung vor dem Feuern. Weiche der Ziellinie der Scharfschützen aus. Halte Abstand, wenn ein Minenrochen zerplatzt.

## Black Tide

![Sturmdeich im Zeitmodus](docs/img/Sturmdeich.png)

Der **Sturmdeich** belohnt Sprünge über die doppelten Bodenwellen der Gleiter. Im **Glockenriff** erfassen Prismen deine Position. Warte kurz auf die Ziellinien und verlasse den Kreuzungspunkt. Suche auf den hohen Stegen nach Schutzmuscheln. Auf den unteren Wegen entladen Batterien einen Blitz gegen alle sichtbaren Gegner und räumen gegnerische Geschosse ab.

| Prüfung | Bedingung | Siegbonus |
|---|---|---|
| Überfahrt | Überlebe beide Strecken und die Flutkammer | 25 Chips |
| Springflut | Schaffe alle drei Abschnitte in 120 Sekunden Spielzeit | 60 Chips |
| Tiefendruck | Doppelter erlittener Schaden und keine automatische Heilung am Tor | 90 Chips |

Die Prüfung lässt sich vor dem Start mit **Sturm** kombinieren. Werkstatt und Chips gelten für beide Spielstände. Bestzeiten gelten je Prüfung über beide Schwierigkeitsgrade. Eine neue Expedition ersetzt nach Bestätigung nur den bisherigen Black-Tide-Lauf.

![Glockenriff mit Kletterwand und Prisma](docs/img/Glockenriff.png)

Alle fünf Waffen stehen ab dem Ablegen bereit. Bewege dich nach dem Wurf, um den **Bumerang** auf dem Rückweg durch eine zweite Gruppe zu lenken. Der **Splitter** detoniert beim Aufprall oder am Ende seiner Reichweite. Nach dem ersten Sieg kannst du beide Waffen auch am Mondkai wählen.

An jedem Tor ist ein Expeditionsmodul unter den drei Angeboten. **Tiefenstern** schickt beim Sturzschlag neun Strahlen durch die Gegner. **Gegenstrom** belohnt zurückgeworfene Schüsse mit einem frischen Dash und drei Sekunden Schnellfeuer. **Notpanzer** gibt bei kritischer Gesundheit einen Schild.

![SIRENE in der Flutkammer](docs/img/Sirene.png)

**SIRENE** bündelt Schüsse von der Decke, lässt Säulen aufsteigen, sendet zwei unterschiedlich schnelle Ringe aus und fegt quer über das Deck. Unter halber Energie kommt ein fünftes Muster hinzu. Hebe den Dash für enge Lücken auf.

## Entwicklung und Tests

[Übergabe](docs/HANDOFF.md) · [Prompt für eine neue Sitzung](docs/NEUE-SITZUNG.md) · [Zusammenarbeit](AGENTS.md)

Nach `npm ci` führt **`npm run harness`** Build, Vitest, Offline-Simulation und Browser-Tests in einem Schritt aus. Die Browser-Tests verwenden die Ausgaben von `npm run build:pwa`. Für die Low-Signal-Aufnahmen starte `LOW=1 npm run check:ui`.

```sh
npm run dev
npm test
npm run build:pwa
npm run check:offline
npm run check:ui
LOW=1 npm run check:ui
npm run check:https -- https://example.org/
```

Mit `npm run balance` vergleichst du 160 automatisierte Läufe. Die Tabelle zeigt Siege, Bestzeiten und Niederlagen je Abschnitt. Mit `npm run balance -- 5` reduzierst du den Test auf fünf Karten je Kombination. Die Ergebnisse beschreiben die feste Strategie des Testspielers.

Der UI-Test braucht Python 3, Playwright für Python und Chromium im Suchpfad oder als Umgebungsvariable `CHROMIUM`. Installiere die Python-Bindings bei Bedarf mit `python -m pip install playwright`. Mit `TIDE=1` werden nur Titel und Black Tide aufgenommen. Mit `LOW=1` werden Szenen von Low Signal aufgenommen. Mit `CAPTURE=1` werden die Aufnahmen in `docs/img` aktualisiert. Die Low-Signal-Bilder heißen `LowSignal-Titel.png`, `LowSignal-Tutorial.png`, `LowSignal-Karte.png`, `LowSignal-Galerie.png`, `LowSignal-Kloeppel.png`, `LowSignal-Mobil.png` und `LowSignal-Touch.png`. Der Offline-Test prüft den Service Worker in einer simulierten Cache-Umgebung. Der Browsertest startet die PWA anschließend mit deaktiviertem Netzwerk erneut und setzt die Expedition fort.

- `src/game.ts` berechnet Physik und Kämpfe mit 120 Schritten pro Sekunde. `src/terrain.ts` und `src/depths.ts` definieren Wege, Kammern, Waffenbeschreibungen und Funksprüche.
- `src/progression.ts` verwaltet Upgrades. `src/store.ts` liest auch laufende Spielstände aus Version 2.0. Jeder Browser und die Desktop-Version speichern getrennt unter `echolight.arcade.v2`. Ein alter Lauf behält seine aktuelle Karte bis zum nächsten Tor.
- `src/art` enthält die beiden mit OpenAI ImageGen erstellten Panoramen und ihre WebP-Fassungen. Figuren, Plattformen, Bullaugen, Licht, Logo und Symbole werden im Code gezeichnet. `src/audio.ts` erzeugt Musik und Effekte.
- `tests/game.test.ts` prüft einen automatisierten Durchlauf mit regulären Eingaben. `tests/depths.test.ts` prüft die drei Kammern separat. Der Browsertest verwendet für einzelne Szenen und das Finale vorbereitete Spielstände. Die Tests ersetzen keine Messung der Schwierigkeit mit menschlichen Spielern.
