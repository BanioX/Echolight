# Echolight · The Drowned Choir

Am Mondkai hat seit elf Jahren keine Fähre mehr angelegt. Heute Nacht klopft es in den Rohren. Drei kurze Schläge. Ein langer. Wartungsroboter LUX kennt dieses Zeichen.

![Das Leuchtfeuer am Kühlmeer](docs/img/Titel.png)

**Version 2.1** verbindet einen Action-Plattformer mit Roguelite-Modulen und Erkundung. Neun Hauptabschnitte führen durch Hafen, Schmelze und Turm. Drei optionale Kammern erzählen, wer den Leuchtturm abgeschaltet hat. Das Funkbuch behält gefundene Signale über mehrere Läufe. Mit allen drei Signalen hast du im Finale eine Wahl.

## Spielen

Mit Node.js 22.12 oder neuer und npm im Projektverzeichnis ausführen.

```sh
npm ci
npm run build
npm run preview
```

Öffne die von Vite angezeigte Adresse. Die Datei `dist/index.html` enthält das gesamte Spiel inklusive Grafiken und synthetisierter Musik. Ein Desktop-Browser mit freigegebenen lokalen Skripten kann sie direkt öffnen.

- **Flut** ist die reguläre Kampagne. Tippe im Hauptmenü auf **Flut**, um vor einem neuen Lauf auf **Sturm** zu wechseln. Mehr Gegner, 35 % zusätzliche Gegnerenergie, schnellere Salven und zusätzliche Bossangriffe. Die Einstellung ändert einen laufenden Spielstand erst beim Neustart.
- **iPhone** · Erzeuge mit `npm run build:pwa` die Dateien unter `pwa-dist/` und stelle den Inhalt über HTTPS bereit. In Safari über „Teilen“ zum Home-Bildschirm hinzufügen. Beim ersten Start online bleiben, bis „Offline bereit“ erscheint. Querformat empfohlen.
- **Windows auf Qualcomm Snapdragon** · [Desktop-Build und Installation](desktop/README.md).

| Aktion | Tastatur | Gamepad im Lauf | Touch |
|---|---|---|---|
| Laufen und Klettern | A/D oder ←/→ | Stick oder Steuerkreuz | Richtung halten |
| Springen, Luftsprung und Wandabsprung | Leertaste, W oder ↑ | A | Sprung |
| Feuern mit Zielhilfe | J oder C halten | X oder RT | Angriff |
| Waffe wechseln | Q oder E | Y | Waffennamen antippen |
| Echodash | Umschalt, K oder X | B oder RB | Dash |
| Durch Plattform, Luke oder Sturzschlag | S oder ↓ | Unten | Pfeil nach unten |
| Pause | Esc oder P | Start | Pause |

### Erste Schritte

Halte die Richtung zur massiven Wand, um hochzuklettern. Drücke Sprung, um dich abzustoßen. In der Luft löst ↓ einen Sturzschlag aus. Der Aufprall trifft Gegner in der Nähe, lädt den Dash und bricht Bodensiegel auf. Durch schwebende Plattformen kannst du im Stand mit ↓ absteigen.

Ein Dash durch Gegner lädt den nächsten Dash und den Luftsprung auf. Rote Projektile lassen sich damit zurückwerfen. Die türkisfarbene Leiste zeigt die Ladezeit. Nach jedem Abschnitt wählst du eines aus drei Modulen. Erbeutete Chips kannst du am Ende eines Laufs für dauerhafte Verbesserungen in der Werkstatt ausgeben.

![Tauchglocke mit Wandmarkierungen und einem Scharfschützen](docs/img/Tauchglocke.png)

### Unter dem Kai

In den Abschnitten 1, 4 und 7 öffnet der goldmarkierte Wächter bei seiner Niederlage auch eine Luke links vom Tor. Kehre zur leuchtenden Bodenplatte zurück, drücke ↓ und suche in der Kammer das Siegel rechts. Springe darüber und drücke im Sprung ↓. Der Fund bringt 15 Chips, bis zu zwei Herzen und eine Nachricht von Iva. Wer vorher umkehrt, kann im selben Abschnitt zur Kammer zurückkehren.

Der **Puls** ist schnell und zuverlässig. Der **Fächer** trifft auf kurze Distanz mit fünf Splittern. Die **Lanze** durchschlägt Schilde und trifft mehrere Gegner in einer Reihe. Sie steht nach dem ersten Signal dauerhaft oder nach ANKER für den aktuellen Lauf bereit. Schildwachen öffnen ihre Deckung vor dem Feuern. Weiche der Ziellinie der Scharfschützen aus. Halte Abstand, wenn ein Minenrochen zerplatzt.

## Entwicklung und Tests

```sh
npm run dev
npm test
npm run build:pwa
npm run check:offline
npm run check:ui
```

Der UI-Test braucht Python 3, Playwright für Python und Chromium im Suchpfad oder als Umgebungsvariable `CHROMIUM`. Mit `CAPTURE=1` werden die Aufnahmen in `docs/img` aktualisiert. Der Offline-Test führt das Service-Worker-Skript in einer simulierten Cache-Umgebung aus.

- `src/game.ts` berechnet Physik und Kämpfe mit 120 Schritten pro Sekunde. `src/terrain.ts` und `src/depths.ts` definieren Wege, Kammern, Waffenbeschreibungen und Funksprüche.
- `src/progression.ts` verwaltet Upgrades. `src/store.ts` liest auch laufende Spielstände aus Version 2.0. Jeder Browser und die Desktop-Version speichern getrennt unter `echolight.arcade.v2`. Ein alter Lauf behält seine aktuelle Karte bis zum nächsten Tor.
- `src/art` enthält die beiden mit OpenAI ImageGen erstellten Panoramen und ihre WebP-Fassungen. Figuren, Plattformen, Bullaugen, Licht, Logo und Symbole werden im Code gezeichnet. `src/audio.ts` erzeugt Musik und Effekte.
- `tests/game.test.ts` prüft einen automatisierten Durchlauf mit regulären Eingaben. `tests/depths.test.ts` prüft die drei Kammern separat. Der Browsertest verwendet für einzelne Szenen und das Finale vorbereitete Spielstände. Die Tests ersetzen keine Messung der Schwierigkeit mit menschlichen Spielern.
