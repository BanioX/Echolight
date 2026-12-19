# Echolight vom Handytest bis zur Veröffentlichung

## Technische Entscheidung

Die feste Simulation, Canvas und Web Audio bleiben der gemeinsame Kern. Ein Wechsel der Engine ist für die geplanten Plattformen nicht erforderlich. Vor einer Portierung die plattformspezifischen Dienste für Eingabe, Speichern, Pause, Sound und Erfolge hinter kleine Schnittstellen stellen. Weiterhin mit identischen aufgezeichneten Eingaben testen.

Godot ist eine mögliche spätere Option, wenn viele bewegliche Objekte, aufwendige Kamerafahrten oder der Bedarf nach einem visuellen Editor die Produktion ausbremsen. Dann nur Mondkai und Pumpenraum in Godot 4 mit 120 Physikschritten pro Sekunde nachbauen. Eingabelatenz, Speicher, Ladezeit, Sprunghöhen, Touch, Speicherimport und Export auf Mobilgeräten vergleichen. Erst bei einem messbaren Vorteil migrieren. Keine zwei vollständigen Spielversionen parallel pflegen.

## Spielgestaltung und Lernkurve

Jeder Bereich braucht eine unverwechselbare Tätigkeit. Zuerst sicher ausprobieren, dann Rhythmus verändern und schließlich mit einer bekannten Bewegung kombinieren. Eine optionale Route darf deutlich schwerer sein. Die Hauptroute bleibt nach einem Fehler schnell wieder erreichbar.

| Etappe | Nächster Spieltest | Erfolgskriterium |
|---|---|---|
| Kai | Laufen, kurzer und gehaltener Sprung, erster Funkkontakt | Erste Tür ohne Hilfe auf dem Handy finden |
| Turm | Nahschlag und Puls je nach Abstand, Rücksprung über Gegner | Schlag und Landung sofort am Bild und Ton unterscheiden |
| Pumpen | Wasserstöße im Takt, später wechselnde Höhen | Noch vor dem Absprung sehen, wo LUX landet |
| Oberer Gang | Kurze und lange Lücken, Dash und sichere Rückwege | Zwei Wege mit unterschiedlichem Timing entdecken |
| Galerie | Abpraller, Pendel und Gegenfeuer | Angriffe gezielt zum Überqueren nutzen |
| Glocke | Den akustischen Rhythmus aus der Geschichte im Angriffsmuster hören | Jede Gefahr auch ohne Ton rechtzeitig erkennen |

Die Tabelle ist ein Entwicklungsplan. Für jede neue Idee vor dem Ausbau eine kurze spielbare Strecke testen. Wenn Spieler dieselbe Eingabe durchgehend halten können, ist mehr Variation nötig. Nach Zweifeln an der Steuerung zuerst Eingabepuffer und lesbare Landeflächen prüfen.

## Reihenfolge der Freigaben

1. **Handy und PWA.** Auf echtem iPhone und Android Hoch- und Querformat, linke und rechte Hand, Geräte mit Aussparung, Audio nach App-Wechsel, Pause, Offline-Start und Versionswechsel mit altem Spielstand prüfen. Ziel sind stabile 60 Bilder pro Sekunde auf dem Referenzgerät. Mit 30 und 120 Hz denselben Spielverlauf prüfen.
2. **itch.io und eigene Website.** Das eigenständige HTML als index.html im Stamm eines ZIP bereitstellen. Einbettung im iframe mit Tastaturfokus, Skalierung, Vollbild und eingeschränktem Browserspeicher testen. Die PWA separat auf eigener Herkunft halten. Speicherübertragung vor dem Wechsel der Adresse anbieten.
3. **Steam.** Bestehenden Desktop-Prototyp als Ausgangspunkt nehmen. Windows x64, Linux und Steam Deck vor weiteren Plattformen testen. Controller auch im Menü, frei belegbare Tasten, Hotplug, Offline-Modus, Cloud-Save-Konflikte und Update-Rollback prüfen. Demo, Store-Grafiken, Trailer, Inhaltsangaben und Testzweig vorbereiten.
4. **iOS und Android.** Lokale Spielressourcen etwa mit Capacitor bündeln. Lebenszyklus, persistente Dateien, Berechtigungen, Zurück-Taste, App-Signierung, Datenschutz und Altersfreigaben prüfen. Erst über TestFlight und interne Android-Tests verteilen. Store-Anforderungen und gerätespezifischen Mehrwert vor Einreichung kontrollieren.

Vor Verkauf Rechte und Herkunft von Bildern, Schriften, Audio und Abhängigkeiten dokumentieren, nötige KI-Angaben bei den Stores machen. Schwierigkeit, Textgröße, Kontrast, reduzierte Bewegung und alternative Bedienelemente mit externen Testern prüfen. Ein öffentlicher Release braucht reproduzierbaren Build, Sicherung, Wiederherstellung und einen getesteten Rückweg zur vorigen Version.

## Spielstandcode und späterer Spiele-Hub

Zunächst einen lokalen Export mit Spiel-ID, Formatversion, Inhaltsversion, Modus, Seed, Checkpoint, Fähigkeiten, besuchten Räumen und einmaligen Funden vorsehen. Den vollständigen Altstand zusätzlich als Datei sichern. Importcode als kopierbaren Text anbieten. Größe begrenzen, Format und Werte streng prüfen, Beschädigung erkennen, vor dem Import Raum und Spielzeit anzeigen. Vor dem Ersetzen eine wiederherstellbare Kopie anlegen. Tests umfassen Hin- und Rücktransfer, alte Versionen, falsches Spiel, abgebrochenen Import und doppelte Belohnungen. Ein kurzer geräteübergreifender Abholcode erfordert einen späteren Dienst mit Ablaufzeit und einmaliger Einlösung.

Der Hub bleibt außerhalb dieser Version. Später eine Bibliothek mit getrennten Ansichten für erworbene und zuletzt gespielte Titel, Weiterspielen, Wiki je Inhaltsversion und optionaler Synchronisierung planen. Ein Spielstand belegt keinen Kauf. Nur bestätigte Plattformrechte für Besitz nutzen. Einbettungen dürfen nur ausdrücklich zugelassenen Ursprüngen und anhand validierter Nachrichten antworten. Bei konkurrierenden Fortschritten beide Kopien behalten und die Entscheidung dem Spieler zeigen. Gastspiel, Offline-Nutzung und lokale Sicherungen bleiben unabhängig vom Konto.
