# Beyond the Map

Ein kurzes Einzelspieler-Abenteuer für Julian, als Spielmodul für [MatGame](https://github.com/Real-TTX/MatGame). Jules entdeckt im Brunnen des Mühlendorfs einen Durchgang. Um das Dorf vor dem Kartografen zu retten, muss er in zwei Welten drei Ringe finden.

## Spielen

[Im Portal spielen](https://games.matcloud.info/beyondthemap/) oder [im lokalen MatGame starten](http://localhost:2770/beyondthemap/). Ohne Anmeldung speichert der Browser den Fortschritt auf diesem Gerät. Mit Anmeldung verwendet das Spiel einen eigenen Speicherplatz je MatGame-Konto. Beim Wechsel der Anmeldeart bleiben beide Speicherplätze getrennt. Im Pausenmenü steht der Speicherstatus. In den Sprungpassagen setzt das Spiel am letzten festen Steg fort, im Endkampf am Anfang der Begegnung.

Für einen schnellen lokalen Test ohne Server lässt sich [index.html](src/BeyondTheMap.Module/wwwroot/index.html) direkt öffnen. Dabei verwendet das Spiel die Canvas-Variante. Das Verhalten des Browsers beim Speichern unter einem Dateipfad kann abweichen.

| Aktion | Tastatur | Gamepad |
| --- | --- | --- |
| Bewegen | WASD oder Pfeile | Linker Stick oder Steuerkreuz |
| Welt wechseln | Q oder Umschalt | RB |
| Ansprechen, eintreten, Truhe öffnen | E oder Eingabe | B, in der Draufsicht auch A |
| Springen in der Seitenansicht | Leertaste, W oder ↑ | A |
| Waffen | J und K, in der Draufsicht auch Leertaste für die Hauptwaffe | X und Y |
| Heilen | H | LB |
| Inventar | I | LT |
| Karte | M | Ansicht |
| Pause | Esc oder P | Menü |
| Ziel anzeigen | B | Pausenmenü |
| Ton oder Vollbild umschalten | T oder F | Pausenmenü |

Auf dem Touchscreen im Querformat bewegst du Jules mit dem Kreis links. Tippe auf den Kompass zum Wechseln der Welt. Die Waffen lassen sich im Inventar tauschen. Der Bogen kommt mit dem ersten Ring. Halte die Angriffstaste zum wiederholten Angreifen gedrückt.

<details>
<summary>Wenn ihr nicht weiterkommt</summary>

* Vor dem Dorfbrunnen die Welt wechseln und die Treppe untersuchen. Von der Kante aus nach rechts springen. Die gestrichelten Plattformen werden in der anderen Welt fest. Die breiten Stege mit festem Unterbau gibt es in beiden Welten.
* In der Vorderwelt über die Brücke zum Müller gehen. Der Ring aus dem Brunnen erlaubt einen zweiten Sprung in der Luft.
* Im Süden des Dorfes liegt der Sternenhain. Besiege die Wächter und berühre das linke Siegel in der Vorderwelt und das rechte in der Echowelt. Die Truhe erscheint in der Mitte.
* Mit allen drei Ringen in der Echowelt im Norden des Hains durch das Sternentor gehen. Wenn der Kartograf seinen Schild aufbaut, folge ihm in die andere Welt.
* Mara am Markt füllt die Herzen und den Trank auf. Die Perle vom Wrack in der Echowelt bringt bei ihr ein dauerhaftes zusätzliches Herz.

</details>

## MatGame betreiben

Die Ordner `BeyondTheMap` und `MatGame` liegen nebeneinander. Das Razor-Modul in `src/BeyondTheMap.Module` referenziert `MatGame.Sdk`. Das Portal stellt Spiel, Profilfortschritt und die Übersicht unter `/Admin/BeyondTheMap` bereit. Der Host startet das Spiel anonym oder angemeldet. Für den Kontospeicher nutzt das Spiel `GET` und `PUT /beyondthemap/api/save` mit der MatGame-Sitzung, CSRF-Token und Revisionsnummer. Datensätze liegen im PostgreSQL-Schema `beyondthemap`. Der Spielfortschritt stammt vom Client und ist für Einzelspieler gedacht.

Der lokale MatGame-Build erkennt den Nachbarordner über `scripts/redeploy.ps1` oder `scripts/redeploy.sh`. Wer eine eigene Spielliste mit `MATGAME_GAMES` verwendet, fügt darin `beyondthemap` hinzu und behält seine bestehenden Compose-Dateien. Für eine eingerichtete MatGame-Umgebung auf Port 2770 ergänzt `docker-compose.beyondthemap.yml` den Build-Kontext. Im Ordner MatGame unter PowerShell ausführen.

```powershell
$files = @('-f','docker-compose.local.yml','-f','docker-compose.beyondthemap.yml')
docker compose @files build web
docker compose @files up -d web
```

Wenn nur die beiden Repositories MatGame und BeyondTheMap vorliegen, lässt sich der Host mit dem Spiel im Ordner MatGame über `dotnet build src/MatGame -p:MatGameGames=beyondthemap` bauen. Der Webclient liegt fertig unter `wwwroot` und lädt keine externen Bibliotheken zur Laufzeit.

## Entwicklung

* `npm test` im Ordner BeyondTheMap führt die Tests für den Spielablauf und den lokalen und synchronisierten Speicher aus. Die Tests setzen Node.js 24 voraus.
* `npm ci` und `npm run build` erzeugen bei Änderungen an den Abhängigkeiten das lokale Three.js-Bundle und die Schriftdateien in `wwwroot/vendor`. Lizenzen liegen daneben.
* `world.js` enthält Simulation, Gebiete, Dialoge und Regeln. `play.js` verbindet Bedienung, Menüs und Speicherdienst. Die Spiellogik läuft in festen Zeitschritten von 1/120 Sekunde.
* `landscape.js` zeichnet die Umgebung mit einer orthografischen Three.js-Kamera. `jules.js` animiert Jules mit Haaren und Schal. `scene.js` fügt die Figuren aus `actors.js`, die Objekte aus `relics.js`, die Tiere und Effekte aus `atmosphere.js` und die Stege aus `passages.js` zusammen. `chart.js` zeichnet nur bereits besuchte Orte der gewählten Welt. Die Musik und Geräusche erzeugt `sound.js` im Browser.
* Die Hintergrundgrafiken, das Titelmotiv und die Dialogporträts entstanden mit dem integrierten ImageGen-Werkzeug. Die genauen Bildbeschreibungen stehen in [Bildprompts.txt](Bildprompts.txt), die beiden frühen Bildentwürfe in [Mockups](Mockups/).
