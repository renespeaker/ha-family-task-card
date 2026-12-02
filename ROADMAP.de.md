# Family Task Card — Roadmap

> 🌐 **Deutsch** (diese Seite) · [English](ROADMAP.md)

Vision, MVP und geplante Ausbaustufen. Grundlage sind die bisherigen
Design-Entscheidungen und ein interaktives Konzept-Mockup (Erwachsenen-Board,
Kinder-Modus, Handy-Konfig, Kontext-Aufgaben, Belohnungs-Shop, Kiosk-Moment,
Einkaufen mit Bring!).

## Leitidee

> Mach aus jeder To-do (Apple Erinnerungen, Todoist, Google Tasks, HA, Bring!)
> eine **smarte, gamifizierte** Familien-Aufgabe, die auf die echte Welt
> reagiert.

Der unfaire Vorteil gegenüber Standalone-Apps: **Kontext aus Home Assistant**
(Kalender, Wetter, Anwesenheit, Sensoren) plus die Aufgaben an einem Ort – und
das im Look der Family Board Card.

## Architektur-Prinzipien

- **Provider-agnostisch über `todo.*`-Entities.** Apple Erinnerungen (CalDAV/
  iCloud), Todoist, Google Tasks, Bring! und lokale To-do-Listen erscheinen in
  HA als `todo`-Entities. Die Karte liest/schreibt diese → **bidirektional**,
  ohne pro Anbieter eigenen Code.
- **Theme-aware.** Durchgehend HA-CSS-Variablen (`--card-background-color`,
  `--primary-text-color`, `--divider-color`, Akzent = `--primary-color`),
  gleiche Personen-Palette wie die Family Board Card.
- **Gamification als eigene Ebene.** Zuständigkeit, Punkte, Belohnungen und
  Freigaben verwaltet die Family Task Card obendrauf (Bring!/todo-Listen kennen
  keine „Zuständigkeit").
- **Lokal & privat.** Kein separater Cloud-Account für Kinder.
- **Reine Lovelace-Karte.** Auslieferung als HACS-Dashboard-Karte (wie die
  Family Board Card) – keine Integration, kein Neustart. Die optionale
  [Family Task Card Integration](https://github.com/renespeaker/ha-family-task-integration)
  ergänzt ein dauerhaftes Punktekonto, Freigaben per Push, Statistik und das
  Abgeben von Ämtli; die Karte läuft auch ohne sie.

## MVP (v0.x)

Ziel: eine benutzbare, abgestimmte Karte mit dem Kern-Loop.

- [x] Karte (Erwachsenen-Board) im Family-Board-Look: Spalten pro Person,
      Avatar, Kacheln mit Emoji + `border-left`-Akzent, Abhaken schreibt ins
      `todo`-Entity zurück (liest live via `todo/item/list`).
- [x] Punkte & Familienziel-Fortschritt (Punkte je erledigter Aufgabe,
      Familienziel als Fortschrittsbalken).
- [x] Zuordnung Familienmitglieder (`person.*`) ↔ `todo.*`-Listen –
      **über die Karten-Konfiguration** (`persons`), wie bei der Family Board
      Card. Ein visueller Editor (Handy-Konfig) folgt weiter unten.
- [x] **Visueller Karten-Editor** (`LovelaceCardEditor`) – Personen (hinzufügen/
      sortieren/entfernen), `person.*` & `todo.*`-Listen per Auswahlfeld, Farbe,
      Punkte & Ziel per UI statt YAML; „Personen erkennen" übernimmt `person.*`.
      Funktioniert auch am Handy.
- [x] **Kinder-Modus** (`kid_mode`) – großes, tippbares Einzel-Kind-Layout fürs
      Wandtablet: Avatar-Umschalter oben, XL-Aufgabenkacheln mit Emoji, Punkte-
      Ziel-Balken und Konfetti-Feedback beim Abhaken.
- [x] **Einkaufen mit Bring!** (Karten-Teil) – `shopping_lists` zeigt eine
      Bring!-Liste als eine „Einkauf"-Kachel mit 🛒, Artikel-Anzahl, Punkten
      (`shopping_points`) und „In Bring! öffnen"-Button; Abhaken erledigt den
      ganzen Einkauf synchron. Push-Zustellung als HA-Automation-Vorlage
      (`examples/bring-push-automation.yaml`), nicht als Kartencode.

> **Architektur-Entscheidung.** Die Karte liest/schreibt `todo`-Entities direkt
> im Frontend (`hass.callWS` / `todo.update_item`) und wird per Karten-
> Konfiguration eingerichtet – genau wie die Family Board Card. Ausgeliefert als
> reine **HACS-Lovelace-Karte** (kein Integration/Neustart). Persistente
> Gamification (Punkte-Historie, Belohnungs-Freigaben, abgegebene Ämtli) liegt in
> einem **optionalen Backend**, der Family Task Card Integration (siehe
> Punktekonto unten).

## Killer-Features (nach MVP)

- [x] **Kontext-Aufgaben** – überfällige Aufgaben werden automatisch als dringend
      markiert; `context_rules` reagieren auf beliebige HA-Entities (Wetter,
      Anwesenheit, Kalender, Sensoren) und blenden Aufgaben aus, heben sie hervor
      oder markieren sie als dringend. Eskalations-Push bleibt HA-Automation.
- [x] **Belohnungs-Shop mit Eltern-Freigabe** – `rewards` in der Config, Guthaben
      = verdient − eingelöst (eingelöst in einem `input_number` je Person),
      Einlösen mit **Eltern-PIN** direkt in der Karte (Board & Kinder-Modus).
      Offen (Backend): Foto-Beweis, Taschengeld-Automatik. Freigabe per Push:
      siehe unten.
- [x] **Feier-Aktionen** – Erfolg über HA fühlbar machen: `celebrate.actions`
      ruft beliebige HA-Services (Licht/Sound/TTS/Push) bei `all_done` / `task` /
      `reward`, mit `{name}`/`{task}`-Platzhaltern.
- [x] **Personenwechsel per NFC/Anwesenheit** – `active_person_entity`: die Karte
      folgt der aktiven Person (Kinder-Modus fokussiert, Board hebt hervor); HA
      setzt die Entität per NFC-Tag/Anwesenheit/Button.
- [x] **Kiosk-Layout** – dediziertes Wandtablet-Layout (`kiosk`): Ruhebildschirm
      „Wer ist dran?" mit großen Avataren, Antippen fokussiert die Person, und
      `auto_return` kehrt nach Inaktivität automatisch zur Auswahl zurück.
- [x] **Darstellungs-Regler** – im visuellen Editor: `scale` (ganze Karte),
      `font_scale` (nur Schrift) und `avatar_scale` (nur Avatare/Bilder), je in %.

## Später / Roadmap

- [x] Einzel-Item einer Person zuweisen (statt „ganzer Einkauf") – mit
      `title_tags`: „Milch @Ben" wird Bens eigene Aufgabe.
- [x] **Kurzschrift im Titel** – `title_tags`: „Zimmer aufräumen @Lina +20", in jeder
      App getippt oder dem Sprachassistenten gesagt, macht die Aufgabe zu Linas und
      20 Punkte wert; eine gemeinsame Liste reicht für die ganze Familie.
- [ ] Standort-Erinnerung (Geofence) & Auto-Zuweisung „wer unterwegs ist".
- [x] Faire Auto-Rotation wiederkehrender Ämtli („reihum") – `rotation`: Schalter
      im Editor, wöchentliche/tägliche Runden aus dem Kalender, Ämtli öffnen sich
      jede Runde neu, Hinweis „nächste Woche: …"; mit Punktekonto geben Ämtli Punkte.
- [x] **Die Rotation weiß, wer weg ist** – `persons[].away_entity`: Solange sie an
      ist (Urlaubs-Schalter, Kalender-Eintrag), übernehmen die anderen die Ämtli
      dieser Person, wer am wenigsten hat zuerst („🤝 statt Ben"). Mit `catch_up`
      holt sie das in einer späteren Runde nach („↩️ Ausgleich für Lina",
      Integration ab v0.5.0).
- [x] **Ämtli abgeben** – `chore_swap`: ein Ämtli dieser Runde jemand anderem
      anbieten, als Gefallen oder gegen Punkte; die andere Person übernimmt oder
      lehnt ab (Punktekonto, Integration ab v0.4.0).
- [x] **Punktekonto** (optionale
      [Family Task Card Integration](https://github.com/renespeaker/ha-family-task-integration), Phase 1) –
      `points_backend`: Punkte dauerhaft gebucht, einmal pro Aufgabe (bei Ämtli
      einmal pro Runde), Haken entfernen nimmt sie zurück, Belohnungen vom Konto
      bezahlt, ein Punkte-Sensor pro Person.
- [x] **Belohnungs-Freigabe per Push** (Integration v0.2.0) – `reward_approval`:
      Kinder fragen an, Punkte werden reserviert, Eltern geben per Push frei oder
      lehnen ab (oder in der Karte mit Eltern-PIN).
- [x] **Statistik** (Integration v0.3.0) – Rangliste für diese Woche/diesen
      Monat (`leaderboard_period`), Serien „⚡ 5" (`show_streak`). Als Nächstes:
      Foto-Beweis.
- [x] **Fairness-Anzeige** – `show_fairness`: ein Balken mit dem Anteil jeder
      Person an den Punkten (mit Punktekonto diese Woche/diesen Monat), verglichen
      mit einem vereinbarten Anteil pro Person (`persons[].share`).
- [x] **Private Aufgaben** – `private_patterns`: eine Aufgabe mit z. B. `#privat`
      erscheint nur als „🔒 Privat“ – auf dem Board, im Kinder-Modus, im Kiosk und
      in der Eisenhower-Ansicht, auch in Feier-Aktionen und im Punktekonto.
- [x] **Nachtbildschirm** – `night_start` / `night_end`: nachts eine ruhige,
      dunkle Uhr statt heller Kacheln; Antippen oder ein Bewegungsmelder
      (`night_wake_entity`) holt die Aufgaben für eine Weile zurück.
- [x] Level & Abzeichen (aus verdienten Punkten) + Familien-Rangliste
      (`level_size`, `level_emojis`, `show_leaderboard`). Offen: Avatare-Fortschritt,
      ein Punkte-Verlauf in der Karte.
- [x] **Aufgabe hinzufügen** direkt in der Karte (`todo.add_item`, wo die Liste
      CREATE unterstützt; `allow_add`).
- [x] **Sortierung & Filter** offener Aufgaben (`sort`, `hide_empty`, `due_soon`).
- [x] **Gruppen & Filter nach Fälligkeit** – `group_by_due` (Überfällig / Heute /
      Bald / Später / Ohne Termin, die letzten beiden zugeklappt), `hide_undated`,
      `show_within`; Listen können die Karte überschreiben (`- entity: …`).
- [x] **Eisenhower-Ansicht** (eigener Modus für Eltern, nicht für Kinder) –
      `eisenhower`: dringend aus der Fälligkeit (`urgent_within`), wichtig über
      „!" am Titelanfang oder `important: true` an einer Liste.
- [x] **Alles im visuellen Editor** – Einstellungen in aufklappbaren Bereichen,
      Bereiche für Belohnungen, Kontext-Regeln und Feier-Aktionen (Aktions-Editor
      von HA), Schalter pro Liste; ein Test prüft, dass jede dokumentierte Option
      im Menü steht.
- [x] **Zweisprachig (DE/EN)** – Sprache aus der HA-Oberfläche (`localize.ts`).
- [x] **Theme-aware + Dark-Mode-Schalter** – folgt dem HA-Theme; `theme:
      auto|dark|light` erzwingt ein Farbschema karten-intern (z. B. Wandtablet).
- [x] **Theme pro Karte** – `ha_theme`: ein beliebiges installiertes
      Home-Assistant-Theme nur für diese Karte, in seinem hellen oder dunklen Modus.
- [x] **Design „Klar“** – `style: clean`: ruhige, gruppierte Listen unter einem
      großen Titel, runde Haken, Zeilen von mindestens 44 px, Systemschrift und
      keine Emojis; ein Segment-Schalter zeigt eine Person oder alle; hell und dunkel.
- [ ] Vorlese-/Symbolmodus für Nicht-Leser; Ämtli-Pakete nach Alter.
- [x] **Fällige Aufgaben in der Family Board Card** – seit Board v0.27 zeigt jene
      Karte fällige Aufgaben aus denselben `todo.*`-Listen als Chips. Beide Karten
      bleiben eigenständig, keine setzt die andere voraus. Offen: nichts geplant –
      eine engere Kopplung würde Einzelinstallationen zerschlagen.
- [ ] Weitere Sprachen (aktuell DE/EN).
- [x] **Englische Dokumentation** – README und Roadmap sind englisch zuerst, die
      deutschen Fassungen liegen als `README.de.md` / `ROADMAP.de.md` daneben.
- [x] **Fähigkeits-Erkennung** – Karte liest `supported_features` der `todo`-
      Entity; nicht abhakbare Listen werden schreibgeschützt (🔒) statt Leertipp.
- [x] **Microsoft To Do** – über die Community-Integration *MS365 To Do*
      (HACS, Microsoft Graph), mit bebilderter Anleitung inkl. Entra-App
      ([docs/microsoft-todo.de.md](docs/microsoft-todo.de.md)). Karte liest
      Mitternachts-Zeitstempel als ganztägige Fälligkeit (sonst wäre „heute
      fällig“ ab 00:00 „überfällig“). Eigene Graph-Integration bewusst verworfen.

## Provider-Matrix

Die Karte funktioniert mit **jeder** HA-`todo`-Integration und passt sich deren
Fähigkeiten an. Beliebte Anbieter:

| Provider              | Lesen | Abhaken | Anmerkung                          |
|-----------------------|:-----:|:-------:|------------------------------------|
| Lokale To-do-Liste    |  ✅   |   ✅    | HA-nativ                           |
| Apple Erinnerungen    |  ✅   |   ✅    | via CalDAV/iCloud-`todo`           |
| Todoist               |  ✅   |   ✅    | offizielle Integration             |
| Google Tasks          |  ✅   |   ✅    | offizielle Integration             |
| Bring!                |  ✅   |   ✅    | geteilte Liste; Zuweisung in Karte |
| Microsoft To Do       |  ✅   |   ✅    | via *MS365 To Do* (HACS); [Anleitung](docs/microsoft-todo.de.md) |
| Google Keep           |  ⚠️   |   ⚠️    | keine offizielle Integration       |

Legende: ✅ über die jeweilige HA-`todo`-Integration; ⚠️ nur über Community-
Lösungen/Bridge.
