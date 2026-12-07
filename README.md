# Voyiant

Reiseziele sammeln – den Tagesplan baut die App: um Wetter, Besucherzeiten,
**echte Fahrpläne** und Verkehrsmittel herum.

**Marke:** Voyiant – „From inspiration to experience.“ Claim: „Irgendwo wartet
etwas auf dich.“ / „Somewhere, something awaits.“ Technische Bezeichner
(Repo-Name, Paketname, localStorage-Key) bleiben bewusst `plan-me-travel`,
bis eine Umbenennung mit Datenmigration bewusst umgesetzt wird.

## Features

- **Karte (OpenStreetMap/Leaflet)** mit ortsgebundener Ortssuche (Nominatim,
  automatisch auf das Reiseziel begrenzt) und Kartenklick
- **Entdecken**: alle Orte der Umgebung aus OpenStreetMap – community-gepflegt,
  ohne Werbung und bezahlte Platzierungen. Filter nach Kategorie und Radius
  (1/2/5/10 km), **Klassiker** (typische Touri-Ziele: `tourism=attraction` /
  `historic` oder Wikipedia-Bekanntheit ≥ 15 Sprachversionen) und
  **Geheimtipps** (wenig bekannte Orte, ehrlich gelabelt „wenig bekannt");
  sortierbar nach Entfernung oder Bekanntheit
- **Automatische Tagesplanung**: Outdoor-Ziele auf Schönwettertage, Museen auf
  Regentage, Lichtshows/Abendziele nach Sonnenuntergang (Open-Meteo)
- **Budget**: Gesamt-Budget pro Reise; Kostenübersicht im Plan (ÖPNV-Tagespässe
  + Eintritte); Warnung, wenn der Plan das Budget übersteigt. Eintrittspreise
  sind Schätzungen (OSM-`fee`/`charge`-Tags, wo vorhanden, sonst manuell
  pflegbar) – das Budget warnt, es plant nicht um
- **Unterkunft als Hauptpunkt**: Unterkunft im Setup per Suche setzen; Tages-
  routen starten an der Unterkunft, eigene Heimatbasis-Markierung auf der
  Karte, Plantext/Kalender nennen sie als „Heimatbasis"
- **Flugticket-Export (vorbereitet, ruht)**: Komponente für den Reiseplan als
  Boarding Pass (Druck/PDF) mit Perforationslinien und **QR-Code**, der den
  kompletten Plan als Text kodiert – vollständig gebaut, aber ohne UI-Zugang;
  sie wartet auf die Backend-Phase (QR dann als Link-Tree-URL)
- **Feste Termine**: Konzerte & Co. mit fester Uhrzeit (optional festem Tag)
  bilden das chronologische Rückgrat des Tages – freie Ziele füllen die
  Lücken davor und dazwischen; feste Termine werden bei Konflikten nie
  geopfert und nie still verschoben
- **Pausen**: Mittagspause (Fenster 12:00–14:30) und optionale Kaffeepause
  (15:00–17:00), Länge pro Tag einstellbar (0 = keine)
- **Gebiets-Clustering**: Ziele derselben Gegend landen auf demselben Tag –
  nicht jeden Tag quer durch die Stadt
- **Echte Fahrpläne**: Für Berlin/Brandenburg zeigt der Plan pro Etappe die
  reale Verbindung (Linie, Abfahrtszeit, Dauer) aus dem VBB-Fahrplan
  (transport.rest). Außerhalb des VBB-Gebiets greift automatisch die
  Zeitschätzung.
- **Stoßzeiten-Ausweichen**: heuristische Besuchermodelle je Kategorie und
  Wochentag; Warnpills im Plan, wenn eine Stoßzeit nicht vermeidbar ist
- **Reisezeiten** über OSRM (Fuß/Fahrrad/Auto), ÖPNV als Schätzung mit Fallback,
  wenn der Demo-Server nicht erreichbar ist
- **Tagespass-Empfehlung**: Fahrtenzahl gegen typische Tarife, mit Link zum
  örtlichen Verkehrsverbund (kuratierte Liste, Preise sind Näherungswerte)
- **Konfliktdialog**: was nicht passt und warum; Streichen, kürzen,
  Tagesfenster erweitern oder einen Tag dazubuchen – dann neu planen
- **Deutsch/Englisch** umschaltbar
- **Exporte**: Plan per mailto an E-Mail senden; Reise-Backup (.json) + Import.
  Kalenderdatei (.ics, inkl. Pausen) und Druck-/PDF-Ansicht sind gebaut, haben
  aber aktuell keinen UI-Zugang und ruhen bis zur Backend-Phase
- **Speichern** im Browser (localStorage), mehrere Reisen verwaltbar

## Starten

```bash
npm install
npm run dev        # → http://localhost:5173
```

Weitere Befehle:

```bash
npm run build      # Produktions-Build nach dist/
npm run preview    # Build lokal ansehen
npm run test       # Unit-Tests (Vitest)
```

Backend-Skelett (B0-Phase): siehe `server/README.md`.

Zum Ausprobieren ohne eigene Suche: „Berlin-Demo laden“ in der Seitenleiste
(3 Tage, 10 Ziele, gemischte Kategorien – und echte VBB-Fahrplanverbindungen).

## Datenquellen (alle kostenlos, keine API-Keys)

| Dienst | Verwendung |
| --- | --- |
| OpenStreetMap-Tiles | Kartenbild |
| Nominatim | Ortssuche & Rückwärtssuche (max. 1 Anfrage/Sek., ortsgebunden mit Weltweit-Fallback) |
| Overpass (OSM) | Entdecken: alle Orte der Umgebung nach Kategorie/Radius |
| Wikidata / Wikipedia | Bekanntheits-Maß (Anzahl Sprachversionen) für Klassiker/Geheimtipp-Filter |
| Open-Meteo | Wettervorhersage (bis 16 Tage) + Sonnenuntergang + UTC-Offset |
| OSRM (Demo-Server) | Reisezeit-Matrix & Routengeometrie (Fuß/Fahrrad/Auto) |
| VBB via transport.rest | Echte ÖPNV-Fahrpläne (Berlin/Brandenburg), CORS offen |

Warum OpenStreetMap/Wikipedia statt Google Places? Google listet bezahlte
Platzierungen höher – die besten Orte erscheinen dort oft gar nicht erst.
OSM ist community-gepflegt, hat keine Werbung und keine bezahlten Rankings;
die Wikipedia-Sprachversionenzahl ist ein neutraler, schwer manipulierbarer
Bekanntheits-Indikator.

Die öffentlichen Demo-Server (OSRM, Nominatim, Overpass, transport.rest) sind
für leichte, persönliche Nutzung gedacht. Für eine öffentliche App: OSRM
selbst hosten, die Nominatim-Nutzungsbedingungen beachten, für Overpass
eigene Slots/Eigenbetrieb erwägen und ggf. eine eigene HAFAS-Instanz
betreiben. Für Städte außerhalb Berlin/Brandenburg braucht es einen weiteren
Fahrplan-Provider – die Schnittstelle dazu (`src/api/transit.ts`) ist
bewusst provider-agnostisch gehalten.

## Architektur

```
src/
  types.ts            Domain-Typen
  store.ts            Zustand-Store mit localStorage-Persistenz
  actions.ts          Reise-Mutationen (POI hinzufügen/ändern/entfernen)
  i18n/               de.ts, en.ts – alle UI-Texte
  api/
    nominatim.ts      Ortssuche + Rückwärtssuche (throttled, ortsgebunden)
    overpass.ts       Entdecken: OSM-Orte nach Kategorie/Radius (Mirror-Fallback)
    wikidata.ts       Bekanntheit: Anzahl Wikipedia-Sprachversionen (batched)
    wikipedia.ts      Info-Ansicht: Artikel über QID-Sitelinks oder Namenssuche
    openmeteo.ts      Wetter + UTC-Offset des Reiseziels
    osrm.ts           Reisezeit-Matrix & Routengeometrie (Cache + Fallback)
    transit.ts        Echte Fahrplanverbindungen (VBB journeys, Cache + Fallback)
  planner/
    weather.ts        Wetter-Klassifizierung (nice/cloudy/rainy) + Kategorie-Fit
    crowds.ts         Stoßzeiten-Heuristiken je Kategorie/Wochentag/Stunde
    sequence.ts       Nearest-Neighbor + 2-opt Reihenfolge-Optimierung
    plan.ts           Kernplaner v2: Zuordnung + Clustering, feste Termine als
                      chronologisches Rückgrat, Pausen, Fenster-Füllung, manuelle
                      Pins, Einschränkungen, Konflikt-Gründe
    budget.ts         Budget-Zusammenfassung (rein, getestet)
    advice.ts         Tagespass-Empfehlung + Verkehrsverbünde
    orchestrate.ts    Lädt Wetter + Matrix, startet den Planer
  components/         SetupView, PlacesView, ExplorerView, PlanView, MapView, …
  export/             ics.ts (Kalender inkl. Pausen, ruht), share.ts (Plantext/mailto),
                      boardingPass.tsx (Flugticket + QR-Payload, ruht)
```

Der Planer ist eine reine Funktion `buildPlan(trip, weather, matrix)` und
vollständig unit-getestet (`src/planner/*.test.ts`); auch der
Fahrplan-Parser, der Overpass-/Wikidata-Parser und die Zeit-Helper sind
getestet.

## Ehrliche Grenzen (MVP)

- **Keine echten Bewertungssterne**: OSM hat keine Nutzer-Ratings. Sortierung
  nach „Bekanntheit" misst, wie bekannt ein Ort ist – nicht wie gut. Echte
  Bewertungen bräuchten einen kommerziellen Provider (z. B. Foursquare,
  API-Key) – als Ausbaustufe denkbar.
- **Kein „Neu"/„Hype"-Filter**: dafür existiert keine freie, neutrale Quelle.
  Ausbau-Pfad (Idee für später): ein Backend, das anonyme Suchanfragen
  aggregiert – viele Leute suchen denselben Ort in kurzer Zeit = „Hype".
  Dafür nötig: Backend + kritische Nutzer-Masse. Datenschutz: nur anonyme,
  aggregierte Suchhäufigkeiten, keine Profile.
- **Geheimtipp = „wenig bekannt"** (kaum/kein Wikipedia-Eintrag), keine
  redaktionelle Empfehlung – ein unbekannter Ort ist nicht automatisch gut.
- **Fahrpläne nur Berlin/Brandenburg**: transport.rest betreibt aktuell nur
  noch den VBB-Endpunkt; für andere Regionen greift die Schätzung (siehe oben).
  Fahrplandaten sind Planzeiten („planned“), keine Echtzeit-Verspätungen.
- **Keine echten Popular-Times**: Google bietet sie nicht per API; Ausbau wäre
  z. B. Foursquare (API-Key nötig). Aktuell: Heuristiken.
- **Tagespass-Preise** sind Näherungen mit Link zur offiziellen Website –
  keine automatische Tarifberechnung.
- **Feste Termine** mit Uhrzeit außerhalb des Tagesfensters werden als
  Konflikt gemeldet („passt nicht ins Tagesfenster"), nie still verschoben.
- **E-Mail-Versand** über mailto (öffnet das E-Mail-Programm mit fertigen
  Text); echter Versand bräuchte ein Backend.
- **Öffnungszeiten** werden nicht validiert (außer grob über OSM-Kategorien).
- **Internet nötig**: Alle Suchen (Orte, Entdecken, Wetter, Fahrplan) laufen
  gegen Live-APIs; offline zeigt die App klare Fehlermeldungen statt stiller
  Leere.
