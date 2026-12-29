# Kartrausch

Buntes 3D-Kartrennen im Browser von Fast-Shift_J Studios: sechs Fahrer, acht Extras, zwei Strecken (Rummelinsel und
Sahnegipfel), beide auch gespiegelt. Allein gegen sieben KI-Karts oder mit bis zu vier Personen.

- **Rennen:** drei Runden, Strecke und Schwierigkeit frei wählbar.
- **Pokal:** vier Rennen mit je zwei Runden, Punkte 10, 8, 6, 5, 4, 3, 2, 1.
- **Zeitrennen:** allein gegen die eigene beste Fahrt, mit Bronze, Silber und Gold.
- **Sterne:** 18 Erfolge und eine Tagesaufgabe schalten zwei Fahrer, sechs Lackierungen und die Spiegelstrecken frei.

Fortschritt, Bestzeiten und Geister liegen nur im Browser des Geräts. Gemeinsame Rennen zählen dafür nicht.

## Mehrspieler

**Das geht nur auf der Adresse, auf der auch der Cloudflare-Worker läuft**, nicht über GitHub Pages, eine lokal geöffnete
Datei oder das claude.ai-Artifact. Dort meldet das Spiel „Vermittler nicht erreichbar“ und bleibt allein spielbar.

1. „Mit Freunden“ antippen, „Raum eröffnen“, dann den Link teilen oder den vierstelligen Raumcode nennen.
2. Wer den Link öffnet, ist verbunden. Jeder wählt Namen und Fahrer; jeden Fahrer gibt es nur einmal.
3. Der Gastgeber wählt Strecke und Schwierigkeit und startet für alle. Die übrigen Karts fährt die KI.

Wer später kommt, übernimmt das KI-Kart seines Fahrers mitten im Rennen. Geht jemand, fährt die KI weiter. Ist der Erste
im Ziel, haben die übrigen Menschen noch 45 Sekunden. Das Menü hält ein gemeinsames Rennen nicht an. Wechselt der Gastgeber
während des Rennens den Tab oder schließt er ihn, ist es für alle vorbei; in der Lobby darf er wechseln. Name, Fahrer und
Schwierigkeit eines Raums werden nicht gespeichert.

## Auf Cloudflare veröffentlichen

Nötig sind Node.js und ein Cloudflare-Konto. Im Projektordner:

```bash
npm install
```

```bash
npm run build
```

```bash
npx wrangler deploy
```

Der Worker heißt `kartrausch` (`wrangler.jsonc`) und berührt „Letzte Zone“ nicht. Lokal ausprobieren, dann
<http://localhost:8787> öffnen:

```bash
npm run dev
```

## Aufbau

| Datei | Aufgabe |
|---|---|
| `js/rennen.js`, `js/extras.js` | Rennkern: Physik, KI, Extras. Entscheidungen (`ereignis`) sind von ihrer Wirkung (`KR.Wirkung`) getrennt |
| `js/strecke.js` | baut eine Strecke aus ihrer Beschreibung |
| `js/rummelinsel.js`, `js/sahnegipfel.js` | Verlauf und Kulisse der beiden Strecken, gemeinsame Bauteile in `js/deko.js` |
| `js/fortschritt.js`, `js/zeitrennen.js` | Sterne, Tagesaufgabe, Belohnungen; Aufnahme und Geist |
| `js/spiel.js` | Bildschirme, Eingabe, Kamera, Anzeige |
| `js/mehrspieler.js` | verbindet Raum und Rennen mit der Oberfläche; ohne sie läuft das Spiel allein weiter |
| `js/net/party.js` | Lobby: Teilnehmer, Fahrerwahl, Start, Beitritt, Weggang |
| `js/net/hostSession.js` | Rennen beim Gastgeber: führt Mitspieler nach, prüft Anfragen, verteilt Lagen und Ereignisse |
| `js/net/remoteSession.js` | Rennen beim Mitspieler: eigenes Kart sofort, alles andere vom Gastgeber |
| `js/net/puppet.js` | flüssige Bewegung fremder Karts: Netzuhr, Überblendung, Vorlauf entlang der Strecke |
| `js/net/codec.js` | Nachrichtenformat, Startzustand und `PROTOCOL` (bei Änderungen an Nachrichten oder Regeln erhöhen) |
| `js/net/relaySocket.js`, `js/net/room.js`, `worker/index.ts` | Verbindung und Vermittler, unverändert aus „Letzte Zone“ |

## Prüfen

```bash
npm test
```

```bash
npm run test:allein
```

```bash
npm run test:browser
```

`npm test` läuft ohne Browser: jede Aktion in beide Richtungen und ein ganzes Rennen mit vier Geräten. `test:allein` spielt
Rennen, Pokal, Zeitrennen, Spiegelstrecke, alte Spielstände und Gamepad im Browser durch. `test:browser` startet
`wrangler dev --local`, beide brauchen Playwright: nur WebSocket, nur HTTP, gemischt, voller Raum mit abgewiesenem Fünften,
Long-Polling, Tabwechsel, Versionsvergleich.
