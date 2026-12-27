# Kartrausch

Buntes 3D-Kartrennen im Browser von Fast-Shift_J Studios: vier Fahrer, acht Extras, drei Runden über die Rummelinsel.
Allein gegen sieben KI-Karts oder mit bis zu vier Personen.

## Mehrspieler

**Das geht nur auf der Adresse, auf der auch der Cloudflare-Worker läuft**, nicht über GitHub Pages, eine lokal geöffnete
Datei oder das claude.ai-Artifact. Dort meldet das Spiel „Vermittler nicht erreichbar“ und bleibt allein spielbar.

1. „Mit Freunden“ antippen, „Raum eröffnen“, dann den Link teilen oder den vierstelligen Raumcode nennen.
2. Wer den Link öffnet, ist verbunden. Jeder wählt Namen und Fahrer; jeden Fahrer gibt es nur einmal.
3. Der Gastgeber wählt die Schwierigkeit und startet für alle. Die übrigen Karts fährt die KI.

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
npm run test:browser
```

`npm test` läuft ohne Browser: jede Aktion in beide Richtungen und ein ganzes Rennen mit vier Geräten. `test:browser` startet
`wrangler dev --local` und braucht Playwright: nur WebSocket, nur HTTP, gemischt, voller Raum mit abgewiesenem Fünften,
Long-Polling, Tabwechsel, Versionsvergleich.
