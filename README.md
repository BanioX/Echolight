# Echolight

Ein Action-Plattformer mit Roguelite-Fortschritt. Der letzte Leuchtturm des Kühlmeers läuft auf Reserve. Spiele LUX, durchquere die Gießerei und erobere den Kern zurück.

![LUX am Mondkai](docs/img/Mondkai.png)

## Spielen

**Windows auf Qualcomm Snapdragon** · [Desktop-Version installieren oder bauen](desktop/README.md)

Die vollständige Fassung steckt in dist/index.html. Ein aktueller Browser mit JavaScript genügt. Wenn dein Browser lokale Dateien blockiert, kannst du aus dem Projektverzeichnis einen lokalen Server starten.

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Öffne dann http://127.0.0.1:3000. Für den Ton einmal ins Menü klicken. Am Handy ist Querformat am besten.

| Aktion | Tastatur | Gamepad im Lauf |
|---|---|---|
| Laufen | A, D oder Pfeile | Linker Stick oder Steuerkreuz |
| Springen, in der Luft erneut springen | Leertaste, W oder ↑ | A |
| Puls mit Zielhilfe | J oder C halten | X oder RT |
| Echodash | Umschalt, K oder X | B oder RB |
| Von einer schwebenden Plattform absteigen | S oder ↓ | Unten |
| Pause | Esc oder P | Start |

Halte den Sprung für mehr Höhe. Ein Dash durch einen Gegner lädt den Dash und die Luftsprünge auf. Mehrere Treffer in schneller Folge erhöhen die Kette. Ein Dash durch rote Projektile schickt sie zurück. Das hilft besonders gegen die Bosse. Die türkisfarbene Leiste unter den Herzen zeigt, wann das nächste Manöver bereit ist.

Besiege den goldmarkierten Wächter vor jedem Tor. Die mittlere Leiste zeigt den Weg durchs Gebiet oder die Lebensenergie eines Bosses. Kristalle geben fünf Sekunden Schnellfeuer, Herzen reparieren LUX. Nach jedem Abschnitt wählst du eines aus drei Modulen. Gesammelte Chips wandern am Ende eines Laufs in die Werkstatt. Die dort gekauften Verbesserungen gelten ab dem nächsten Lauf. Nach einem Sieg kannst du unter Bestwerte den schwereren Sturm einschalten.

Die Pause speichert den laufenden Abschnitt mit Positionen, Gegnern und Projektilen. Der Browser speichert lokal unter echolight.arcade.v2. Unterschiedliche Webadressen und lokale Dateien können getrennte Spielstände haben. Bei blockiertem Browserspeicher bleibt der Stand bis zum Schließen im Arbeitsspeicher.

## Entwickeln

Node.js 22 oder neuer und npm. Die Browserprüfung braucht zusätzlich Python 3, Playwright für Python und Chromium. CHROMIUM darf den ausführbaren Pfad angeben.

```sh
npm ci
npm run dev
npm test
npm run build
npm run check:ui
```

CAPTURE=1 aktualisiert beim Browsertest die Screenshots. Ein temporärer Webserver liefert ausschließlich die fertige Fassung aus. Der Build enthält alle Laufzeitressourcen.

* src/game.ts enthält die Simulation mit festen Schritten, src/terrain.ts die Kurse, src/progression.ts die Module und src/store.ts den Spielstand.
* src/art enthält die beiden mit OpenAI ImageGen erzeugten Illustrationen für Menü und Panoramen. LUX, Gegner, Plattformen, Beute, Licht, Logo und Symbole entstehen im Code. src/audio.ts komponiert und synthetisiert Musik und Effekte.
* src/input.ts bündelt Tastatur, Gamepad und Touch. src/main.ts koordiniert Menüs und Lauf.

