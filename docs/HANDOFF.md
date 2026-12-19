# Echolight 3.2 · Low Signal (The Deep Harbor)

[Cloudflare-PWA spielen](https://echolight.hyseni-alban.workers.dev/) · [Repository](https://github.com/BanioX/Echolight) · [Neue Sitzung](NEUE-SITZUNG.md) · [Archiv der Übergabe 2.2](BLACK-TIDE-2.2.md)

## Wer die nächste Runde leitet

Der Projektinhaber wünscht **GPT-6.3 Astra mit Ultra ausschließlich für die Orchestrierung**. Das ist die gewünschte Konfiguration für eine neue Sitzung. Prüfe die verfügbaren Modelle und benenne Abweichungen. Für die Entwicklung von Low Signal kamen GPT-6 Luna und GPT-6.2 Sol zum Einsatz. Die Leitung entwickelt die kreative Richtung, vereinbart die Schnittstellen, prüft die Ergebnisse zusammen und gibt die Veröffentlichung frei. Die sechs kostengünstigen Spezialisten schreiben den Code und beheben die bei der Abnahme gefundenen Fehler.

Vor der ersten Änderung an einem Spielsystem legt die Leitung für jedes Teammitglied Dateien, Schnittstellen und ein beobachtbares Testziel fest. [AGENTS.md](../AGENTS.md) enthält die Zuständigkeiten. Leveldesign, Menüführung und Spielmechanik liegen in getrennten Händen. Die drei weiteren Rollen sind Gegner und Grafik, mobile Bedienung und Diagnose sowie Tests und PWA. Nur die Leitung committet und veröffentlicht. Halte die gemeinsame Arbeitskopie frei von Zugangsdaten, privaten Hosting-Metadaten und echten Spielständen. Siliziumnacht bleibt unberührt.

## Was das Spiel ausmacht

Black Tide 2.2 auf Basis von `e15b191` ist die Referenz für Pixelart, Figur, Licht, Klang und Bewegung. Der Einstieg von Low Signal hat eine eigene Dramaturgie. LUX hört Ivas Ruf am Kai. Auf sicherem Boden reichen Laufen und ein Sprung. Erst im Turm bekommt der Spieler den Puls. Jede spätere Fähigkeit öffnet eine Stelle, die der Spieler bereits gesehen haben kann. Der Hüter an der dritten Glocke gehört zur Geschichte des Notaufzugs. Er tritt erst am Ende auf. Das Spiel erklärt die Sturmsperre vor dem Kampf.

Für weitere Kapitel gilt der Rhythmus **beobachten, gefahrlos üben, kombinieren, wiedererkennen**. Erzähle mit kurzen Funksprüchen und der Umgebung. Eine neue Mechanik braucht einen Verwendungszweck in der Welt und einen verständlichen Hinweis im Spiel. Die Geschichte verzichtet auf einen Hangar. Chips, Werkstatt und zufällige Modulauswahl gehören zum deutschsprachigen Archiv. Die Echo-Prüfung in Low Signal vergibt einmalig einen Schild.

## Weg durch den Code

| Bereich | Einstieg | Beim Ändern beachten |
|---|---|---|
| Welt | `src/lowWorld.ts`, `src/lowChapters.ts` | IDs 12–39 (5 Biome), Türen mit Bodenhöhe, Gegenrichtung, Signalglocken, Abkürzungen und Texte in DE/EN |
| Spielfluss | `src/low.ts`, `src/lowMechanics.ts`, `src/lowToys.ts`, `src/game.ts` | 120 Hz, feste Seeds, Wiederkehr, einmalige Funde, Echobänder (0–7), Fähren, Sprungpads, Risswände, Aufwinde, Glocken |
| Kampf & Grafik | `src/lowArms.ts`, `src/lowEnemies.ts`, `src/art/low.ts`, `src/art/lowChapters.ts`, `src/art/lowBosses.ts` | Warnung und Treffer müssen denselben Ursprung und dieselbe Flugbahn haben; 480×270 Pixelart beibehalten |
| Bedienung | `src/main.ts`, `src/lowChart.ts`, `src/input.ts`, `src/controls.css` | 28-Raum-Übersicht, Tutorial (28-Bit-Maske), aktive Finger, Tastatur, Gamepad, Sprachwechsel in Pause |
| Messung | `src/diagnostics.ts` | FPS und Konsole sind optional. Nur lokale, lesende Diagnose ohne Codeausführung |
| Spielstände | `src/store.ts`, `src/progression.ts` | Schlüssel `echolight.arcade.v2` beibehalten. IDs anhängen, optionale Felder (`barriers`, `tapes`, `dredgerClear`, `leviathanClear`, `abyssClear`) |

Die Geschichte nutzt `lowActive`. Kampagne und Kammern nutzen `active`, `surface` und `detour`. Black Tide nutzt `tideActive`. Ein neues Spiel darf nur den gewählten Platz nach Bestätigung ersetzen. Der Browser trennt Daten nach Ursprung und Profil. Ein Wechsel zwischen der privaten PWA und dem Cloudflare-Worker übernimmt deshalb keine lokalen Spielstände.

In **Version 3.2** wächst Low Signal auf **28 verbundene Räume (`12–39`)** über fünf Biome: Mondkai & Turm (`12–19`), Tiefenflügel (`20–23`), Werft (`24–27`), Glasriff & Spiegeltor (`28–31`), Eiskammer (`32–35`) und Tiefster Grund (`36–39`). Neue Waffen sind **Blitzlanze** (ID `10`, Nietwerk Raum `26`) und **Gezeitenstoß** (ID `11`, Eisrelais Raum `32`). Neue Welt-Elemente in `src/lowToys.ts` sind fahrende Fähren (`movers`), Sprungpads (`pads`), brüchige Risswände (`barriers`) und acht zweisprachige **Echobänder** (`tapes`, Band 03 / ID `2` fällt beim Wrackbagger in Raum `27`). Fünf neue Standardgegner (`urchin`, `barnacle`, `jelly`, `beetle`, `owl`) und drei weitere mehrphasige Bosse (**Wrackbagger** `27`, **Frostleviathan** `35`, **Monolith** `39` mit 5 Phasen) ergänzen Klöppel (`19`) und Herold (`23`). Mit allen acht Echobändern erscheint im Finale ein erweitertes Ende. `package-lock.json` bleibt auf `wrangler@4.160.0` synchronisiert.

## Harness für die laufende Weiterentwicklung

1. **Eine Beobachtung pro Iteration festhalten.** Beispiel für den nächsten Spieltest ist der Rückweg vom Pumpwerk. Finden neue Spieler die erhöhte Tür ohne Hilfe? Notiere anonym Raum, Eingabegerät, Seed, erste Fehlaktion und Zeit bis zum Erkennen. Keine Telemetrie hochladen.
2. **Den Ablauf reproduzieren.** Schreibe einen kleinen fehlschlagenden Test mit festen Eingaben. Prüfe auch den Gegenfall vor dem Fund der Fähigkeit. Zeichne bei einem Steuerungsproblem zusätzlich den tatsächlichen Touch-Ablauf im Browsertest nach.
3. **Eine gezielte Änderung testen.** Das zuständige Teammitglied ändert die betroffene Mechanik oder den Hinweis. Erst gezielt mit `npm test -- tests/low.test.ts` prüfen, dann die Route inklusive Rückweg, Tod und Reload erneut durchspielen. Alte Seeds dienen als Vergleich.
4. **Gemeinsam abnehmen.** Node 24, Python 3 mit Playwright und Chromium verwenden. Nach `npm ci` müssen `npm run harness`, `npm run check:worker` und `git diff --check` durchlaufen. Bei Bedarf `CHROMIUM` setzen. Screenshots im Hoch- und Querformat prüfen. Joystick, zweiter Finger, Pause und Wechsel in den Hintergrund dürfen keine Aktion festhalten. Der Joystick verschwindet beim Loslassen.
5. **Veröffentlichen und nachmessen.** Geprüften Commit nach `main` pushen. Cloudflare baut mit `npm run build` und veröffentlicht mit `npx wrangler deploy`. Die Worker-Konfiguration liefert `pwa-dist/` aus. `dist/index.html` ist die eigenständige Desktop-Datei. Prüfe auf der Produktionsadresse Version, Manifest, JavaScript, Icons und bestätigten Offline-Start. Der öffentliche Worker und die bestehende private Echolight-Site sind getrennte Ziele mit eigener Historie. Bei der privaten Site nur das geprüfte PWA-Paket aktualisieren und Adresse sowie Zugriffsrechte bewahren.
6. **Den Befund zurück ins Projekt schreiben.** Aufnahme, Test, Commit und nächste konkrete offene Designfrage in der Übergabe verlinken. Wiederhole den Zyklus bei jeder Erweiterung. Der Harness prüft den Build. Über Schwierigkeit, Story und Veröffentlichung entscheidet die Leitung anhand der Tests und des Spielgefühls.

Der historische Befehl `npm run balance` misst die Expeditionsstrategie von Black Tide. Diese Siege sind kein Maß für die Verständlichkeit von Low Signal.

## Veröffentlichung über mehrere Plattformen

Die [Roadmap](PLATTFORMEN.md) beschreibt die nächsten Ausbaustufen für Spielgefühl, Handy, itch.io, Steam, Apps und übertragbare Spielstände. Bevorzuge kleine, geprüfte Commits auf main. Teste nach jedem veröffentlichten Paket die Produktionsadresse mit `npm run check:https -- https://echolight.hyseni-alban.workers.dev/`. Neue Bilder entstehen mit `LOW=1 npm run check:ui`.
