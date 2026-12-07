# AGENTS.md – Arbeitskonventionen für Voyiant

Der vollständige Projektzustand (Features, Architektur, Grenzen, Roadmap) liegt im
`Voyiant-Handoff.md` **außerhalb des Repos** (lokaler Desktop) – dort zuerst lesen.
Technische Bezeichner (Repo-Name, Paketname, localStorage-Key) bleiben bewusst
`plan-me-travel`; Voyiant ist die Marke, nicht der Code-Name.

## Zustand ableiten – nicht erraten

1. **Immer zuerst `git status` + `git diff`**, bevor Dateien gelesen werden: der Arbeitszustand
   ergibt sich aus dem Working Tree, nicht aus Erinnerung oder Vermutung.
2. **Gezielte Reads statt Volltextlektüre**: dem Handoff vertrauen und nur die Dateien/Regionen
   lesen, die die aktuelle Aufgabe tatsächlich berührt. Nicht „zur Sicherheit" ganze Dateien laden.
3. **Nach jedem abgeschlossenen Paket committen** (Conventional Commits, Stil wie `git log`):
   nur mit saubem Baum ist `git diff` in der nächsten Session eine zuverlässige Zustandsquelle.

## Code-Regeln (kurz, Details im Handoff §10)

- **Planer-Logik ändern?** Erst `src/planner/*.test.ts` erweitern – `buildPlan` ist rein und die
  Suite hat mehrere echte Bugs abgefangen.
- **Numerische Eingaben:** immer `components/NumberField.tsx` verwenden (Draft + Commit bei
  Blur/Enter), nie rohe onChange-Coercion.
- **Brechende Trip-Format-Änderungen:** zustand-`version` hochzählen + `migratePersisted` in
  `store.ts` erweitern (+ Testfälle für Altformat). Neue optionale Felder über `??`-Defaults.
- **zustand-Selektoren:** nie neue Objekte/Sets pro Aufruf zurückgeben (useSyncExternalStore-Schleife).
- **i18n:** neue Keys in `de.ts` UND `en.ts` – `Dict`-Typ macht fehlende EN-Keys zum Compile-Fehler.
- **Verifikation standardmäßig:** `npx tsc --noEmit` + `npm run test`. Produktions-Build und
  Design-Gate (taste-skill lint/inspect) nur bei UI-Änderungen; Browser-E2E nur auf ausdrücklichen
  Wunsch (teuer).
