# Echolight 2.1 für Windows ARM64

Öffne `Echolight-Setup-ARM64.exe` auf deinem Windows-PC mit Qualcomm Snapdragon. Das Setup installiert das Spiel für dein Benutzerkonto unter `%LOCALAPPDATA%\Programs\Echolight` und legt Verknüpfungen auf dem Desktop und im Startmenü an. Das Spiel läuft offline. Plane rund 400 MB freien Platz für die Installation ein.

Das Spiel verwendet die native ARM64-Version von Electron. Der NSIS-Installer und das Deinstallationsprogramm verwenden die in Windows integrierte x86-Emulation. Die Dateien sind nicht digital signiert. Windows kann daher einen unbekannten Herausgeber melden.

## Spielen und Entfernen

* Mit F11 oder Alt + Eingabe wechselst du zwischen Vollbild und Fenster. Esc pausiert den Lauf. Alt + F4 schließt die App.
* Die App speichert Fortschritt und Einstellungen lokal im Profil unter `%APPDATA%\Echolight`. Browser und Desktop führen separate Spielstände.
* Schließe das Spiel und öffne unter Windows 11 **Einstellungen → Apps → Installierte Apps → Echolight → Deinstallieren**. Unter Windows 10 heißt der Bereich **Apps & Features**. Alternativ kannst du im Installationsordner `Deinstallieren.exe` starten.
* Das Profil bleibt bei der Deinstallation erhalten. Wer den gesamten Fortschritt endgültig löschen möchte, kann danach den Profilordner separat entfernen.

## Unter Linux bauen

Benötigt werden Node.js 24, npm, curl, unzip, NSIS 3.11 mit den Standard-Plugins und 7-Zip. Im Stammverzeichnis des Spiels beginnen.

```sh
npm ci
npm test
npm run build
cd desktop
npm ci
archive=electron-v45.7.0-win32-arm64.zip
curl -fL "https://github.com/electron/electron/releases/download/v45.7.0/$archive" -o "$archive"
npm run package -- "$archive"
payload="$(cat build/latest)"
makensis -DPAYLOAD="$payload" -DSIZE_KB="$(du -sk "$payload" | cut -f1)" setup.nsi
node verify.mjs
```

Das Ergebnis liegt in `desktop/build/Echolight-Setup-ARM64.exe`. Das Paketierskript prüft den SHA-256-Hash von Electron vor dem Entpacken. Es erstellt die Symbole, die Versionsinformationen, das Spielarchiv und die Liste der Dateien für die Deinstallation. Die Prüfung entpackt das Setup in einen temporären Ordner. Bei abweichendem Pfad zu 7-Zip kann die Umgebungsvariable `SEVENZIP` gesetzt werden.

## Desktop-Test

Mit entpacktem Electron 45.7.0 für Linux x64 und einem aktiven Display oder Xvfb im Verzeichnis desktop ausführen.

```sh
ELECTRON=/pfad/zu/electron npm run check
```

Der Test öffnet das gepackte Spiel zweimal mit demselben temporären Profil. Er prüft Fenster, Eingabe, Bewegen, Speichern beim Schließen, Musikeinstellung, Fortsetzen und Pause. Er erzeugt einen Screenshot im ausgegebenen Testordner. Installation, Grafiktreiber, Verknüpfungen und Deinstallation auf Windows ARM64 erfordern einen separaten Test auf einem passenden PC.
