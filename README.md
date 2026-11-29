# Plan me Travel

Reiseziele sammeln – den Tagesplan baut die App: um Wetter, Besucherzeiten,
**echte Fahrpläne** und Verkehrsmittel herum.

## Features

- **Karte (OpenStreetMap/Leaflet)** mit Ortssuche (Nominatim) und Kartenklick
- **Automatische Tagesplanung**: Outdoor-Ziele auf Schönwettertage, Museen auf
  Regentage, Lichtshows/Abendziele nach Sonnenuntergang (Open-Meteo)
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
- **Exporte**: Kalenderdatei (.ics), Reise-Backup (.json) + Import,
  Druck-/PDF-Ansicht, Plan per mailto an E-Mail senden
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

Zum Ausprobieren ohne eigene Suche: „Berlin-Demo laden“ in der Seitenleiste
(3 Tage, 10 Ziele, gemischte Kategorien – und echte VBB-Fahrplanverbindungen).

## Datenquellen (alle kostenlos, keine API-Keys)

| Dienst | Verwendung |
| --- | --- |
| OpenStreetMap-Tiles | Kartenbild |
| Nominatim | Ortssuche & Rückwärtssuche (max. 1 Anfrage/Sek.) |
| Open-Meteo | Wettervorhersage (bis 16 Tage) + Sonnenuntergang + UTC-Offset |
| OSRM (Demo-Server) | Reisezeit-Matrix & Routengeometrie (Fuß/Fahrrad/Auto) |
| VBB via transport.rest | Echte ÖPNV-Fahrpläne (Berlin/Brandenburg), CORS offen |

Die öffentlichen Demo-Server (OSRM, Nominatim, transport.rest) sind für
leichte, persönliche Nutzung gedacht. Für eine öffentliche App: OSRM selbst
hosten, die Nominatim-Nutzungsbedingungen beachten und ggf. eine eigene
HAFAS-Instanz betreiben. Für Städte außerhalb Berlin/Brandenburg braucht es
einen weiteren Fahrplan-Provider – die Schnittstelle dazu
(`src/api/transit.ts`) ist bewusst provider-agnostisch gehalten.

## Architektur

```
src/
  types.ts            Domain-Typen
  store.ts            Zustand-Store mit localStorage-Persistenz
  actions.ts          Reise-Mutationen (POI hinzufügen/ändern/entfernen)
  i18n/               de.ts, en.ts – alle UI-Texte
  api/
    nominatim.ts      Ortssuche + Rückwärtssuche (throttled)
    openmeteo.ts      Wetter + UTC-Offset des Reiseziels
    osrm.ts           Reisezeit-Matrix & Routengeometrie (Cache + Fallback)
    transit.ts        Echte Fahrplanverbindungen (VBB journeys, Cache + Fallback)
  planner/
    weather.ts        Wetter-Klassifizierung (nice/cloudy/rainy) + Kategorie-Fit
    crowds.ts         Stoßzeiten-Heuristiken je Kategorie/Wochentag/Stunde
    sequence.ts       Nearest-Neighbor + 2-opt Reihenfolge-Optimierung
    plan.ts           Kernplaner: Zuordnung, Tagesbudget, Zeiten, Konflikte
    advice.ts         Tagespass-Empfehlung + Verkehrsverbünde
    orchestrate.ts    Lädt Wetter + Matrix, startet den Planer
  components/         SetupView, PlacesView, PlanView, MapView, ConflictDialog, …
  export/             ics.ts (Kalender), share.ts (Plantext/mailto)
```

Der Planer ist eine reine Funktion `buildPlan(trip, weather, matrix)` und
vollständig unit-getestet (`src/planner/*.test.ts`); auch der
Fahrplan-Parser ist getestet (`src/api/transit.test.ts`).

## Ehrliche Grenzen (MVP)

- **Fahrpläne nur Berlin/Brandenburg**: transport.rest betreibt aktuell nur
  noch den VBB-Endpunkt; für andere Regionen greift die Schätzung (siehe oben).
  Fahrplandaten sind Planzeiten („planned“), keine Echtzeit-Verspätungen.
- **Keine echten Popular-Times**: Google bietet sie nicht per API; Ausbau wäre
  z. B. Foursquare (API-Key nötig). Aktuell: Heuristiken.
- **Tagespass-Preise** sind Näherungen mit Link zur offiziellen Website –
  keine automatische Tarifberechnung.
- **E-Mail-Versand** über mailto (öffnet das E-Mail-Programm mit fertigen
  Text); echter Versand bräuchte ein Backend.
- **Öffnungszeiten** werden nicht validiert (außer grob über OSM-Kategorien).
