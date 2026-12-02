# 🧹 Family Task Card

> 🌐 **Deutsch** (diese Seite) · [English](README.md)

![Family Task Card – ein Board pro Person mit Aufgaben, Punkten, Leveln, Serien, Einkauf und Wochen-Rangliste](https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/board.png)

> **Status: nutzbar (v0.23.0).** Alles unter [Funktionen](#funktionen) ist da.
> Die Karte liest `todo.*`-Listen live, schreibt beim Abhaken zurück und passt
> sich jeder Integration an – was als Nächstes kommt, steht in
> [ROADMAP.de.md](ROADMAP.de.md).

Eine **gamifizierte Familien-Aufgaben-/Ämtli-Karte** für
[Home Assistant](https://www.home-assistant.io/) – für Erwachsene und Kinder
spielerisch bedienbar, im Look der
[Family Board Card](https://github.com/renespeaker/ha-family-board-card) und
**theme-aware** (nutzt durchgehend HA-CSS-Variablen, passt sich also dem
Dashboard-Theme an).

## Idee

Aufgaben pro Person – mit Avataren aus den `person.*`-Entitäten, Farbe je
Familienmitglied, Punkten und Belohnungen. **Provider-übergreifend**, weil die
Karte auf Home Assistants `todo.*`-Entities aufsetzt: Apple Erinnerungen,
Todoist, Google Tasks, Bring! und lokale To-do-Listen liefern alle solche
Entities – Abhaken in der Karte hakt die Aufgabe **bidirektional** auch in der
Quell-App ab. Kein separater Cloud-Account für Kinder nötig, alles läuft in HA.

## Funktionen

<p align="center">
  <a href="#kinder-modus"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/kid.png" alt="Kinder-Modus: große Kacheln für ein Kind" width="257"></a>
  <a href="#kiosk-modus-wandtablet"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/kiosk.png" alt="Kiosk-Modus: der „Wer ist da?“-Bildschirm" width="339"></a>
  <br>
  <a href="#eisenhower-ansicht-für-eltern"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/eisenhower.png" alt="Eisenhower-Ansicht für die Eltern" width="295"></a>
  <a href="#nachtbildschirm"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/night.png" alt="Nachtbildschirm mit großer Uhr" width="330"></a>
</p>

**Aufgaben**

- **Eine Spalte pro Person** – mit Avatar, Farbe, Punkten und Level, gefüllt aus
  [jeder To-do-Liste](#plattformen--provider-ios--android): Apple Erinnerungen,
  Google Tasks, Todoist, Microsoft To Do, Bring! oder eine lokale Liste. Wer in
  der Karte abhakt, hakt auch in der App ab.
- **[Kurzschrift im Titel](#kurzschrift-im-titel-person-punkte)** – „Zimmer
  aufräumen @Lina +20“, in irgendeiner App getippt oder dem Sprachassistenten
  gesagt, legt fest, wessen Aufgabe es ist und was sie wert ist. Eine gemeinsame
  Liste reicht für die ganze Familie.
- **[Kontext-Aufgaben](#kontext-aufgaben)** – Aufgaben reagieren auf Wetter,
  Anwesenheit, Kalender oder jeden Sensor: ausgeblendet, hervorgehoben oder
  dringend.
- **[Gruppen & Filter nach Fälligkeit](#gruppen--filter-nach-fälligkeit)** –
  Überfällig, Heute, Bald, Später; oder nur das, was ansteht.
- **[Private Aufgaben](#private-aufgaben)** – eine Aufgabe mit `#privat`
  erscheint nur als 🔒 Privat, damit das Familien-Tablet kein Geschenk verrät.
- **[Einkaufen mit Bring!](#einkaufen-mit-bring)** – der ganze Einkauf als eine
  Aufgabe mit Punkten.
- **[Eisenhower-Ansicht](#eisenhower-ansicht-für-eltern)** – ein
  Prioritäten-Raster für die Eltern.

**Reihum**

- **[Auto-Rotation](#auto-rotation-reihum)** – gemeinsame Ämtli wandern jede
  Woche oder jeden Tag zur nächsten Person und öffnen sich jede Runde neu.
- **Sie weiß, wer weg ist** – die anderen springen ein, und wer weg war, gleicht
  es später aus.
- **Ämtli abgeben** – an jemand anderen, als Gefallen oder für Punkte.
- **[Fairness-Anzeige](#fairness-anzeige)** – der Anteil jeder Person an der
  Arbeit neben dem vereinbarten Anteil.

**Punkte & Belohnungen**

- **[Level, Abzeichen & Rangliste](#level-abzeichen--rangliste)** – mit dem
  Punktekonto auch Serien und eine Rangliste für Woche oder Monat.
- **[Belohnungs-Shop](#belohnungs-shop)** – Punkte mit Eltern-PIN einlösen oder
  anfragen und per Push freigeben lassen.
- **[Punktekonto](#punktekonto-optionale-integration)** (optionale Integration) –
  Punkte bleiben dauerhaft, Ämtli bringen Punkte, dazu Statistik und ein
  Punkte-Sensor pro Person.
- **[Feier-Aktionen](#feier-aktionen-erfolg-fühlbar-machen)** – ein Licht wird
  grün, ein Ton, eine Ansage oder ein Push, wenn jemand fertig ist.

**Am Wandtablet**

- **[Kinder-Modus](#kinder-modus)** – große Kacheln, antippen = erledigt,
  Konfetti.
- **[Kiosk-Modus](#kiosk-modus-wandtablet)** – ein „Wer ist da?“-Bildschirm; ein
  NFC-Tag oder die Anwesenheit wählt die Person, danach räumt er sich selbst auf.
- **[Nachtbildschirm](#nachtbildschirm)** – nachts eine ruhige Uhr; Antippen oder
  ein Bewegungsmelder weckt ihn.

**Einrichtung & Aussehen**

- **[Visueller Editor](#konfiguration)** – jede Option ohne YAML, auch am Handy.
- **[Theme-aware](#dark-mode--farbschema)** mit Dark-Mode-Schalter und
  [Reglern](#darstellung-anpassen-größe-schrift-bilder) für Größe, Schrift und
  Bilder.
- **[Design „Klar“](#theme-pro-karte--design-klar)** – ruhige, gruppierte
  Listen mit großem Titel, hell und dunkel; oder ein beliebiges installiertes
  Theme nur für diese Karte.
- **Deutsch und Englisch**, je nach Sprache von Home Assistant.

Was als Nächstes kommt (Ortserinnerungen, Foto-Beweis, weitere Sprachen …),
steht in [ROADMAP.de.md](ROADMAP.de.md).

## Zusammenspiel mit der Family Board Card

Gleiche Design-Sprache, dieselben `person.*`-Entitäten und **dieselbe
Personen-Palette** – die liegt als gespiegelte Datei in beiden Projekten, damit
dieselbe Person auf beiden Karten dieselbe Farbe hat.

Seit Board v0.27 kann die [Family Board Card](https://github.com/renespeaker/ha-family-board-card)
zusätzlich fällige Aufgaben aus denselben `todo.*`-Listen als Chips anzeigen.

**Beide Karten sind trotzdem vollständig eigenständig.** Keine setzt die andere
voraus, sie sprechen nicht miteinander, sondern jede für sich mit Home
Assistant. Wer nur eine von beiden installiert, merkt von der anderen nichts.

## Plattformen & Provider (iOS / Android)

Die Karte läuft überall, wo Home Assistant läuft – im Browser und **in der HA-
Companion-App auf iPhone/iPad und Android**. Das Layout ist **responsiv**: auf
dem Handy stapeln sich die Personen-Spalten, Bedien­elemente sind touch-groß, der
Kinder-Modus ist fürs Wandtablet gemacht.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/phone.png" alt="Die Karte auf dem Handy: die Personen-Spalten untereinander" width="260"></p>

Weil die Karte auf `todo.*`-Entities aufsetzt, ist sie **provider- und plattform-
übergreifend** – die jeweilige HA-Integration liefert die Liste, die Karte nutzt
sie **ohne anbieterspezifischen Code**. Und: die Karte erkennt die **Fähigkeiten**
jeder Liste (`supported_features`) – kann eine Liste nicht abgehakt werden, zeigt
sie die Aufgaben schreibgeschützt (🔒) statt ins Leere zu tippen.

| Provider | HA-Integration | Konto | Lesen · Abhaken |
|---|---|---|:---:|
| 🍎 **Apple Erinnerungen** | [CalDAV](https://www.home-assistant.io/integrations/caldav/) (iCloud) | Apple-ID | ✅ · ✅ |
| 🟦 **Google Tasks** | [Google Tasks](https://www.home-assistant.io/integrations/google_tasks/) | Google | ✅ · ✅ |
| 🔴 **Todoist** | [Todoist](https://www.home-assistant.io/integrations/todoist/) | Todoist | ✅ · ✅ |
| 🛒 **Bring!** | [Bring!](https://www.home-assistant.io/integrations/bring/) | Bring! | ✅ · ✅ |
| 📝 **Lokale To-do-Liste** | HA-nativ | – | ✅ · ✅ |
| 🟦 **Microsoft To Do** | [MS365 To Do](https://github.com/RogerSelwyn/MS365-ToDo) (HACS, Community) | Microsoft | ✅ · ✅ ([Anleitung](docs/microsoft-todo.de.md)) |
| 🟡 **Google Keep** | keine offizielle | Google | ⚠️ inoffiziell |

> „Android" ist keine App – Android-Nutzer nehmen meist **Google Tasks,
> Microsoft To Do oder Todoist**. Alle drei sind abgedeckt. **Microsoft To Do**
> hat (noch) keine offizielle HA-Integration, läuft aber zuverlässig über die
> Community-Integration *MS365 To Do* – mit
> [**bebilderter Schritt-für-Schritt-Anleitung**](docs/microsoft-todo.de.md).

### Provider einrichten (Kurzanleitungen)

Alle Wege enden gleich: Die Liste erscheint als `todo.*`-Entity, die du hier im
**Editor pro Person** auswählst. Abhaken in der Karte synchronisiert zurück.

- **🍎 Apple Erinnerungen** — HA-Integration *CalDAV* hinzufügen, iCloud-CalDAV-URL
  + Apple-ID + **app-spezifisches Passwort**
  ([appleid.apple.com](https://appleid.apple.com) → Anmeldung & Sicherheit).
- **🟦 Google Tasks** — HA-Integration *Google Tasks*, per Google-Login verbinden;
  jede Tasks-Liste wird ein `todo.*`.
- **🔴 Todoist** — HA-Integration *Todoist* mit deinem API-Token.
- **🟦 Microsoft To Do** — Community-Integration *MS365 To Do* (HACS) plus eine
  Entra-App bei Microsoft. Das ist der aufwendigste Weg (~15 Min.), deshalb gibt
  es dafür eine [**bebilderte Anleitung**](docs/microsoft-todo.de.md). Wichtig:
  beim Einrichten **„Enable update“** anhaken, sonst sind die Listen nur lesbar.
- **🛒 Bring!** — HA-Integration *Bring!* mit Bring!-Account (siehe unten).
- **📝 Lokal** — Einstellungen → Geräte & Dienste → Helfer → *To-do-Liste*.

**Push/Deep-Links:** Benachrichtigungen (z. B. „Einkauf steht an", „X ist
fertig") verschickst du über `notify.mobile_app_*`; zum Öffnen einer App/URL
nutzt iOS `url`, Android `clickAction` (Beispiel: `examples/bring-push-automation.yaml`).

## Installation

Die Family Task Card ist eine **Lovelace-Karte** (Frontend) – genau wie die
Family Board Card. Es gibt **keine Integration** zum Hinzufügen und **kein
Neustart** nötig.

### Über den Marketplace oder HACS (empfohlen)

[![Family Task Card im Marketplace oder in HACS öffnen](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=renespeaker&repository=ha-family-task-card&category=plugin)

1. Ab Home Assistant 2026.11: **Einstellungen → Marketplace**, nach **„Family
   Task Card"** suchen und installieren. Ältere Versionen: dasselbe in **HACS**.
   Der Button oben öffnet das Richtige, die Ressource wird automatisch angelegt.
2. Browser einmal **hart neu laden** (Strg+Shift+R), damit die Karte geladen wird.
3. Dashboard → Karte hinzufügen → nach **„Family Task Card"** suchen.

> **Noch nicht zu finden?** Dann füge sie als benutzerdefiniertes Repository hinzu
> (*Custom repositories* im Marketplace oder in HACS):
> `https://github.com/renespeaker/ha-family-task-card`, Typ **Dashboard**.

### Manuell (ohne HACS)

1. `family-task-card.js` aus diesem Repo nach `config/www/` kopieren.
2. Einstellungen → **Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**:
   URL `/local/family-task-card.js`, Typ **JavaScript-Modul**.
3. Browser hart neu laden, dann Karte hinzufügen.

> **Von einer früheren Version als Integration installiert?** Entferne die alte
> „Family Task Card"-Integration unter *Geräte & Dienste* und deinstalliere sie
> in HACS, dann installiere die Karte wie oben als **Dashboard**.

## Konfiguration

Die Karte wird pro Person mit einer oder mehreren `todo.*`-Listen konfiguriert –
im selben Stil wie die Family Board Card mit `persons`. Am einfachsten geht das
über den **visuellen Editor** (Karte im Dashboard bearbeiten): Personen
hinzufügen/sortieren, `person.*` & `todo.*`-Listen per Auswahlfeld zuordnen,
Farbe wählen, Punkte & Ziel setzen – funktioniert auch am Handy. Ein Klick auf
**„Personen erkennen"** übernimmt vorhandene `person.*`-Entitäten.

**Jede Option lässt sich im Editor einstellen** – YAML ist nicht nötig. Die
Einstellungen sind in aufklappbare Bereiche gegliedert (*Allgemein · Modus ·
Aufgaben & Filter · Ämtli-Rotation · Punkte & Level · Einkauf · Darstellung*),
dazu kommen Bereiche für **Belohnungen**, **Kontext-Regeln** und
**Feier-Aktionen** (mit dem Aktions-Editor von Home Assistant für Licht, Ton,
Ansagen und Pushes). Jede Person hat **Listen-Einstellungen** für jede Liste:
*wichtig* (Eisenhower-Ansicht), *Aufgaben ohne Termin ausblenden* und *nur
fällig in … Tagen*. Wer lieber YAML schreibt:

```yaml
type: custom:family-task-card
title: Familien-Aufgaben
points_per_task: 10   # Punkte pro erledigter Aufgabe (Standard 10)
goal: 200             # optionales Familienziel -> Fortschrittsbalken
show_completed: false # erledigte Aufgaben (ausgegraut) mitanzeigen
persons:
  - name: Mama
    person: person.mama          # optional -> Avatar + Anzeigename
    lists: todo.mama_aufgaben     # eine Liste ...
  - name: Papa
    person: person.papa
    lists:
      - todo.papa_aufgaben        # ... oder mehrere
      - todo.einkauf_bring
  - name: Lina
    color: "#FB7185"              # optionaler Farb-Override
    lists: todo.lina_aemtli
```

| Option            | Typ                | Beschreibung                                             |
|-------------------|--------------------|---------------------------------------------------------|
| `persons`         | Liste (Pflicht)    | Familienmitglieder; je Person `name`/`person`/`lists`.  |
| `persons[].lists` | Entität(en)        | `todo.*`-Entität(en), die zu dieser Person gehören.     |
| `persons[].person`| `person.*`         | optional – liefert Avatar & Anzeigename.                |
| `persons[].color` | Farbe              | optional – überschreibt die Palette.                    |
| `persons[].points_entity` | `input_number` | Guthaben-Helfer (eingelöste Punkte) für den Shop.  |
| `persons[].share` | Zahl | optional – vereinbarter Anteil an der Arbeit in Prozent, für die Fairness-Anzeige. |
| `persons[].away_entity` | Entität | optional – „an", solange die Person weg ist; die Rotation überspringt sie (siehe unten). |
| `title`           | Text               | Kartentitel.                                             |
| `points_per_task` | Zahl               | Punkte je erledigter Aufgabe (Standard 10).             |
| `goal`            | Zahl               | Familien-Punkteziel → Fortschrittsbalken.               |
| `show_completed`  | Bool               | erledigte Aufgaben ausgegraut mitanzeigen.              |
| `kid_mode`        | Bool               | großes, tippbares Kinder-Layout (Avatar-Umschalter).    |
| `shopping_lists`  | Entität(en)        | `todo.*`-Listen (z. B. Bring!) als eine „Einkauf"-Kachel. |
| `shopping_points` | Zahl               | Punkte für einen erledigten Einkauf (Std. = pro Aufgabe). |
| `bring_deeplink`  | Text               | Ziel des „In Bring! öffnen"-Buttons (Std. web.getbring.com). |
| `highlight_overdue` | Bool             | überfällige Aufgaben als dringend markieren (Std. an).  |
| `context_rules`   | Liste              | Regeln, die auf HA-Zustände reagieren (siehe unten).    |
| `rewards`         | Liste              | Belohnungen für den Shop (`name`, `cost`, `emoji`).     |
| `parent_pin`      | Text/Zahl          | PIN für die Eltern-Freigabe beim Einlösen.              |
| `celebrate`       | Objekt             | HA-Services bei Erfolg (Licht/Sound/TTS/Push, siehe unten). |
| `level_size`      | Zahl               | Punkte pro Level (Std. 100, 0 = aus).                   |
| `level_emojis`    | Liste              | Abzeichen je Level-Stufe (optional).                    |
| `show_leaderboard`| Bool               | Rangliste der Personen nach Punkten unter dem Board.    |
| `show_fairness`   | Bool               | Fairness-Anzeige: Anteil jeder Person an den Punkten (siehe unten). |
| `fairness_period` | Text               | Fairness für `week` (Std.), `month` oder `all`; Woche/Monat braucht `points_backend`. |
| `theme`           | Text               | Farbschema: `auto` (HA-Theme, Std.) / `dark` / `light`. |
| `ha_theme`        | Text               | ein installiertes Home-Assistant-Theme, nur für diese Karte (siehe unten). |
| `style`           | Text               | Design der Karte: `classic` (Standard) oder `clean` – „Klar“ (siehe unten). |
| `active_person_entity` | Entität       | Karte folgt der aktiven Person (NFC/Anwesenheit); leer = manuell. |
| `kiosk`           | Bool               | Wandtablet-Modus: „Wer ist dran?"-Ruhebildschirm + Auto-Rückkehr. |
| `auto_return`     | Zahl               | Sek. Inaktivität bis zurück zum Auswahl-Bildschirm (Std. 30, 0 = nie). |
| `night_start` | Uhrzeit | Nachtbildschirm ab dieser Zeit (z. B. `"21:00"`): ruhige, dunkle Uhr; Antippen weckt die Karte. Braucht `night_end`. |
| `night_end` | Uhrzeit | Ende des Nachtbildschirms (z. B. `"06:30"`). |
| `night_wake_entity` | Entität / Liste | Bewegungs- oder Präsenzmelder: solange einer `on` meldet, bleibt die Karte wach, danach noch eine Weile. |
| `allow_add`       | Bool               | „Aufgabe hinzufügen"-Feld je Person (Std. an).          |
| `title_tags`      | Bool               | Kurzschrift im Titel: `@Name` macht eine Aufgabe zu der dieser Person, `+20` legt ihre Punkte fest (siehe unten). |
| `private_patterns` | Liste | Text in Titel oder Beschreibung (z. B. `#privat`), der eine Aufgabe nur als „Privat“ zeigt (siehe unten). |
| `sort`            | Text               | Sortierung offener Aufgaben: `manual` / `due` / `alpha`. |
| `hide_empty`      | Bool               | Personen ohne offene Aufgaben ausblenden.               |
| `due_soon`        | Zahl               | Aufgaben in den nächsten X Tagen als „Bald fällig" markieren. |
| `group_by_due`    | Bool               | Board: offene Aufgaben nach Fälligkeit gruppieren; Später/Ohne Termin zugeklappt (siehe unten). |
| `hide_undated`    | Bool               | Offene Aufgaben ohne Termin ausblenden (pro Liste überschreibbar). |
| `show_within`     | Zahl               | Nur Aufgaben zeigen, die in N Tagen fällig sind, Überfälliges immer; `0` = heute (pro Liste überschreibbar). |
| `eisenhower`      | Bool               | Eltern-Ansicht: Raster dringend × wichtig statt Spalten (siehe unten). |
| `urgent_within`   | Zahl               | Eisenhower: in N Tagen fällig gilt als dringend (Std. 2). |
| `scale`           | Zahl (%)           | Gesamte Kartengröße (Zoom über alles). Std. 100.        |
| `font_scale`      | Zahl (%)           | Nur Schriftgröße. Std. 100.                             |
| `avatar_scale`    | Zahl (%)           | Nur Avatare/Bilder und Karten-Icon. Std. 100.           |
| `rotation`        | Bool               | Auto-Rotation: Ämtli aus `rotation_lists` wechseln reihum (siehe unten). |
| `rotation_lists`  | Entität(en)        | Gemeinsame `todo.*`-Ämtli-Liste(n), die rotieren.       |
| `rotation_period` | Text               | `week` (Std., ab Montag) oder `day`.                    |
| `rotation_persons`| Liste              | Wer mitmacht (Personenname oder `person.*`); Std. alle. |
| `rotation_reset`  | Bool               | Ämtli zu Beginn jeder Runde wieder öffnen (Std. an).    |
| `chore_swap`      | Bool               | Mit `points_backend`: ein Ämtli dieser Runde an jemand anderen abgeben, auf Wunsch gegen Punkte (siehe unten). |
| `catch_up`        | Bool               | Mit `points_backend`: Wer vertreten wurde, übernimmt später ein Ämtli des Helfers (siehe unten). |
| `points_backend`  | Bool               | Punkte in der optionalen [Family Task Card Integration](https://github.com/renespeaker/ha-family-task-integration) buchen (siehe unten). |
| `reward_approval` | Bool               | Mit `points_backend`: Belohnungen werden angefragt und per Push freigegeben (siehe unten). |
| `leaderboard_period` | Text            | Mit `points_backend`: Rangliste nach `all` (Std.), `week` oder `month`. |
| `show_streak`     | Bool               | Mit `points_backend`: „⚡ 5" neben dem Namen – Tage am Stück mit einer Aufgabe. |

### Darstellung anpassen (Größe, Schrift, Bilder)

Im **visuellen Editor** (Karte → Bearbeiten) gibt es drei Schieberegler, mit denen
du das Aussehen ohne YAML anpasst — praktisch, weil z. B. der Kinder-Modus bewusst
größer ist:

- **Kartengröße (`scale`)** — zoomt die **ganze** Karte (Layout, Schrift und Bilder
  zusammen). Ideal, um eine Kinder-Card insgesamt kleiner oder größer zu machen.
- **Schriftgröße (`font_scale`)** — passt **nur den Text** an (zusätzlich zur
  Kartengröße), z. B. gut lesbar aus der Entfernung am Wandtablet.
- **Avatar-/Bildgröße (`avatar_scale`)** — passt **nur Avatare/Bilder** und das
  Karten-Icon an.

Alle drei sind in Prozent; **100 % = Standard** (nichts ändert sich). Sie wirken
in Board-, Kinder- und Kiosk-Modus.

```yaml
type: custom:family-task-card
scale: 90 # ganze Karte auf 90 %
font_scale: 120 # Text aber 120 % (gut lesbar)
avatar_scale: 140 # große Avatare
persons:
  - { name: Lina, person: person.lina, lists: todo.lina_aemtli }
```

### Kinder-Modus

Mit `kid_mode: true` zeigt die Karte ein **großes, tippbares Einzel-Kind-Layout**
fürs Wandtablet: oben ein Avatar-Umschalter (wer ist dran?), darunter XL-Kacheln
mit Emoji, ein Punkte-/Ziel-Balken und ein kurzes Konfetti-Feedback beim Abhaken.
Ideal als eigene Karte auf einem Kinder-Dashboard, während das volle Board für
die Eltern bleibt.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/kid.png" alt="Kinder-Modus: Avatar-Auswahl oben, große Kacheln, Punkte, Level und Serie" width="460"></p>

### Auto-Rotation (reihum)

Kein Streit mehr, wer letzte Woche die Spülmaschine hatte: Mit **Auto-Rotation**
wechseln Ämtli aus einer gemeinsamen Liste **reihum** zwischen den Personen –
wöchentlich (ab Montag) oder täglich. Einschalten im visuellen Editor unter
**Auto-Rotation (reihum)**; die Einstellungen erscheinen, sobald der Schalter an
ist.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/rotation.png" alt="Auto-Rotation: Ben ist weg, also übernehmen Lina und Mama seine Ämtli (🤝 statt Ben); Mama gleicht ein Ämtli aus, das Lina für sie gemacht hat (↩️); die anderen Ämtli zeigen, wer als Nächstes dran ist (🔄)" width="760"></p>

- **Eine gemeinsame Ämtli-Liste**, z. B. eine lokale To-do-Liste `todo.aemtli`
  mit „Müll rausbringen", „Spülmaschine ausräumen", „Tisch decken". Nimm eine
  eigene Liste nur dafür und trag sie nicht zusätzlich bei einer Person ein.
- **Faire Verteilung, aus dem Kalender berechnet** – jede Person bekommt ihren
  Teil, in der nächsten Runde wandert jedes Ämtli eins weiter. Alle Geräte
  (Handy, Wandtablet, Kiosk) zeigen dasselbe; gespeichert wird nichts.
- Jedes Ämtli zeigt, **wer als Nächstes dran ist** („🔄 nächste Woche: Ben").
- **Jede Runde wieder offen** – zu Beginn einer Runde öffnen sich abgehakte Ämtli
  wieder. Die Karte hält dafür jedes Ämtli auf „fällig am letzten Tag der Runde";
  so zählt auch Abhaken in einer anderen App (z. B. am Handy). Das braucht eine
  Liste, die ein Fälligkeitsdatum speichern kann (die lokale To-do-Liste kann
  das); sonst *Ämtli jede Runde wieder öffnen* ausschalten und per Automation
  zurücksetzen.
- **Punkte für Ämtli nur mit Punktekonto** – Ämtli starten jede Runde neu, live
  berechnete Punkte wären also jeden Montag wieder weg. Mit dem
  [Punktekonto](#punktekonto-optionale-integration) geben Ämtli
  einmal pro Runde Punkte.
- **Weg? Die anderen übernehmen.** Gib einer Person eine `away_entity` – etwas,
  das „an" ist, solange sie weg ist, z. B. ein `input_boolean` für Urlaub oder
  Klassenfahrt oder einen Kalender, der während eines Eintrags „an" ist. Ihre
  Ämtli gehen an die anderen, zuerst an wen am wenigsten hat; alle anderen
  behalten ihre eigenen. Das Ämtli sagt, wessen es ist („🤝 statt Ben"), die
  Spalte zeigt „✈️ weg", und die Punkte bekommt, wer es gemacht hat. Ist der
  Schalter wieder aus, gilt die normale Reihenfolge. Im Editor heißt das
  *Abwesend, solange an* im Personen-Formular.
- **Später nachholen.** Mit `catch_up: true` (*Nachholen nach Abwesenheit*)
  merkt sich das Punktekonto, wer für wen eingesprungen ist. Wieder zu Hause,
  übernimmt Ben in einer späteren Runde für jedes Ämtli, das Lina für ihn
  erledigt hat, eines von ihren („↩️ Ausgleich für Lina"); hat er es abgehakt,
  ist es ausgeglichen. Haken weg macht den jeweiligen Teil rückgängig. Das
  braucht das [Punktekonto](#punktekonto-optionale-integration) (Integration ab
  v0.5.0).
- **Ämtli abgeben.** Mit `chore_swap: true` (*Ämtli abgeben* im Editor) kann,
  wer in dieser Runde ein Ämtli hat, es mit 🔁 jemand anderem anbieten – als
  Gefallen oder für 5, 10 oder 20 eigene Punkte. Die andere Person sieht
  „🔁 Lina gibt dir Geschirr spülen · +10 ⭐" und übernimmt oder lehnt ab; das
  Ämtli zeigt dann „🔁 von Lina", und seine Punkte bekommt, wer es erledigt.
  Offene Angebote lassen sich mit ✕ zurückziehen, und jedes Angebot endet mit
  seiner Runde. Das braucht das [Punktekonto](#punktekonto-optionale-integration)
  (Integration ab v0.4.0), das die Angebote speichert und die Punkte überträgt.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/swap.png" alt="Ämtli abgeben: Lina hat Ben Geschirr spülen für 10 Punkte angeboten; Ben sieht das Angebot mit Übernehmen" width="560"></p>

```yaml
type: custom:family-task-card
rotation: true
rotation_lists: todo.aemtli        # eine oder mehrere gemeinsame Listen
rotation_period: week              # week (ab Montag) | day
rotation_persons: [Lina, Ben]      # optional, Standard: alle Personen der Karte
# rotation_reset: false            # Ämtli nicht automatisch wieder öffnen
persons:
  - { name: Lina, person: person.lina, lists: todo.lina }
  - { name: Ben,  person: person.ben,  lists: todo.ben,
      away_entity: input_boolean.ben_weg }    # optional: übersprungen, solange an
  - { name: Mama, person: person.mama, lists: todo.mama }
```

### Einkaufen mit Bring!

> **Voraussetzung:** Für die Bring!-Nutzung brauchst du die
> [**Bring!-Integration**](https://www.home-assistant.io/integrations/bring/) in
> Home Assistant und einen **Bring!-Account** beim Anbieter (die kostenlose
> Bring!-App). Die Integration stellt deine Bring!-Liste als `todo.*`-Entity
> bereit – die diese Karte dann verwendet. Ohne Bring! funktioniert die Karte
> normal mit allen anderen `todo.*`-Listen.

Listen unter `shopping_lists` (z. B. eine Bring!-Liste aus der HA-Bring-
Integration) werden **als eine „Einkauf"-Kachel** dargestellt: 🛒 + Anzahl der
Artikel + ein **„In Bring! öffnen"**-Button. Antippen der Kachel erledigt den
ganzen Einkauf – jeder offene Artikel wird abgehakt und **synchron zurück in die
Quell-Liste** geschrieben. Für einen erledigten Einkauf gibt es `shopping_points`.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/shopping.png" alt="Papas Spalte: der Einkauf als eine Kachel mit 3 Artikeln und einem Öffnen-Button; „Milch @Lina“ aus derselben Liste ist Linas eigene Aufgabe geworden" width="560"></p>

```yaml
type: custom:family-task-card
shopping_lists: todo.einkauf_bring
shopping_points: 20
# bring_deeplink: "https://web.getbring.com"   # optional
persons:
  - name: Papa
    person: person.papa
    lists:
      - todo.papa_aufgaben
      - todo.einkauf_bring    # dieselbe Liste der Person zuweisen -> zählt für sie
```

Den **Push aufs Handy**, der Bring! direkt öffnet, übernimmt eine Home-
Assistant-Automation (nicht die Karte) – eine fertige Vorlage liegt unter
[`examples/bring-push-automation.yaml`](examples/bring-push-automation.yaml).

> Hinweis: Einen offiziellen Deep-Link auf eine *bestimmte* Bring!-Liste gibt es
> öffentlich nicht; der Button öffnet Bring! allgemein. Die Punkte für Einkäufe
> werden live aus dem Listenzustand geschätzt – oder dauerhaft gebucht mit dem
> [Punktekonto](#punktekonto-optionale-integration).

### Kontext-Aufgaben

Die HA-Superkraft: Aufgaben **reagieren auf den Zustand deines Zuhauses**
(Wetter, Anwesenheit, Kalender, Sensoren). Zwei Ebenen:

**1. Überfällig automatisch** – Aufgaben mit überschrittenem Fälligkeitsdatum
(`due`) werden ohne Konfiguration als **dringend** markiert (⚠️, roter Akzent,
Chip „Überfällig"). Abschaltbar mit `highlight_overdue: false`.

**2. `context_rules`** – eigene Regeln. Trifft die Bedingung auf `entity` zu,
bekommen passende Aufgaben den `effect`:

- `hide` – ausblenden (z. B. Gießen überspringen, wenn es regnet)
- `highlight` – hervorheben (farbiger Rahmen)
- `urgent` – als dringend markieren (⚠️, z. B. Müll am Abfuhr-Vorabend)

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/context.png" alt="Papa ist unterwegs, es regnet und morgen ist Abfuhr: Müll ist dringend, das Fahrrad überfällig, der Einkauf hervorgehoben, und Garten gießen ist ausgeblendet" width="400"></p>

```yaml
type: custom:family-task-card
persons:
  - name: Papa
    lists: todo.haushalt
context_rules:
  # Gießen ausblenden, wenn das Wetter auf Regen steht
  - match: "gieß|blumen|pflanze"
    entity: weather.home
    state: rainy
    effect: hide
  # Müll dringend machen, wenn der Abfuhr-Sensor morgen meldet
  - match: "müll|tonne"
    entity: binary_sensor.muellabfuhr_morgen
    state: "on"
    effect: urgent
    label: "Morgen Abfuhr!"
  # Einkauf hervorheben, wenn jemand unterwegs ist (Anwesenheit)
  - match: "einkauf"
    entity: person.papa
    state: not_home
    effect: highlight
    label: "Du bist unterwegs"
```

Bedingungen je Regel: `state` (ein Wert oder Liste), `above`/`below` (numerisch),
oder ganz ohne → „Zustand ist an/aktiv". `invert: true` dreht die Bedingung um.
Ohne `match`/`lists` gilt die Regel für alle Aufgaben; `lists` schränkt auf
bestimmte `todo.*`-Listen ein.

> Die **Eskalations-Push** („nicht rechtzeitig erledigt") ist – wie bei Bring! –
> eine HA-Automation, nicht Kartencode. Die Karte macht die **sichtbare**
> Eskalation (Dringend-Markierung); den Push kannst du an denselben Sensoren
> aufhängen.

### Belohnungs-Shop

Punkte lassen sich gegen **Belohnungen** einlösen – mit **Eltern-Freigabe per
PIN**. Belohnungen definierst du in `rewards`; die PIN in `parent_pin`.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/rewards.png" alt="Belohnungen im Kinder-Modus: Guthaben, Belohnungen zum Anfragen und eine, die auf Freigabe wartet" width="460"></p>

Damit ausgegebene Punkte **dauerhaft** gespeichert werden (auch nach Neuladen/
Neustart), bekommt jede Person einen HA-Helfer **`input_number`**, der die
**bereits eingelösten** Punkte hält. **Guthaben = verdient − eingelöst.**

```yaml
type: custom:family-task-card
parent_pin: "1234"
rewards:
  - { name: "30 Min Tablet", cost: 50, emoji: "📱" }
  - { name: "Eis", cost: 30, emoji: "🍦" }
  - { name: "Kino", cost: 200, emoji: "🎬" }
persons:
  - name: Lina
    lists: todo.lina_aemtli
    points_entity: input_number.lina_eingeloest   # input_number-Helfer anlegen
```

Bedienung: 🎁-Button in der Personen-Spalte (bzw. im Kinder-Modus) öffnet den
Shop. „Einlösen" ist nur aktiv, wenn das Guthaben reicht; danach fragt die Karte
die **Eltern-PIN** ab und bucht bei Erfolg vom `input_number` ab.

> Ohne `points_entity` (oder das
> [Punktekonto](#punktekonto-optionale-integration)) zeigt der Shop
> die Belohnungen nur an (Einlösen deaktiviert). Der **asynchrone Freigabe-Ablauf**
> („Kind stellt Antrag, Eltern bestätigen später per Push") ist
> mit dem [Punktekonto](#punktekonto-optionale-integration)
> verfügbar (`reward_approval`); Foto-Beweis ist geplant.

### Punktekonto (optionale Integration)

Standardmäßig berechnet die Karte Punkte live aus den abgehakten Aufgaben –
nichts zu installieren, aber Punkte verschwinden, wenn eine Liste geleert wird,
und Ämtli, die jede Runde wieder öffnen, können keine bekommen. Für Punkte, die
**bleiben**, installiere die eigene
[**Family Task Card Integration**](https://github.com/renespeaker/ha-family-task-integration)
(im Marketplace oder in HACS nach **„Family Task Card Integration"** suchen) und
schalte im visuellen Editor **„Punktekonto nutzen (Family Task Card Integration)"** ein
(`points_backend: true`).

- **Abgehakte Aufgaben werden gebucht** – auch solche, die in einer anderen App
  abgehakt wurden. Jede Aufgabe wird einmal gebucht, auch wenn Handy und
  Wandtablet sie beide melden.
- **Punkte bleiben**, wenn du erledigte Aufgaben löschst; Level und Rangliste
  nutzen die gebuchten Punkte.
- **Ämtli geben Punkte** – einmal pro Runde, für die Person, die dran war.
- **Haken in der Karte entfernen** nimmt die Punkte zurück.
- **Belohnungen werden vom Konto bezahlt** (`family_tasks.redeem`) – kein
  `input_number`-Helfer nötig; bei zu wenig Punkten wird abgelehnt. Die
  Eltern-PIN gilt weiterhin.
- Ein **Einkauf** zählt, wenn er in der Karte abgeschlossen wird.
- Jede Person bekommt einen Sensor wie `sensor.lina_punkte` für Verlauf und
  Automationen. Personen werden über ihre `person`-Entität erkannt, sonst über
  den `name`.

Ohne installierte Integration ändert der Schalter nichts.

#### Belohnungs-Freigabe per Push

Mit Punktekonto kannst du **„Belohnungs-Freigabe per Push"** einschalten
(`reward_approval: true`). Dann steht im Shop **Anfragen** statt *Einlösen*:

- Die Punkte werden sofort **reserviert** – niemand kann mehr anfragen, als
  übrig ist – und die Eltern bekommen eine **Push-Nachricht mit „Freigeben" /
  „Ablehnen"** aufs Handy.
- Bis dahin steht bei der Belohnung **„⏳ wartet auf Freigabe"**, und das
  Guthaben zeigt nur die noch freien Punkte.
- **Freigeben** gibt die Punkte aus, **Ablehnen** gibt sie wieder frei; danach
  verschwindet die Push auch von den Handys der anderen Eltern.
- Mit gesetzter **Eltern-PIN** können Eltern auch direkt in der Karte
  entscheiden (✓ / ✕, mit PIN). Ohne PIN gibt es diese Knöpfe nicht – Kinder
  können ihre Anfragen also nicht selbst freigeben.

Wer die Push bekommt, stellst du in der Integration ein: Einstellungen → Geräte &
Dienste → Family Task Card Integration → **Konfigurieren**.

#### Statistik

Mit Punktekonto (Integration ab v0.3.0) gibt es zwei weitere Opt-in-Optionen:

- **Rangliste für** *diese Woche* oder *diesen Monat* (`leaderboard_period:
  week` / `month`, Standard: gesamt) – jeden Montag ein neues Rennen, so hat
  auch wer insgesamt hinten liegt eine Chance.
- **Serien anzeigen (⚡)** (`show_streak: true`) – „⚡ 5" neben dem Namen: Tage am
  Stück mit mindestens einer Aufgabe, ab 2 Tagen. Zählt weiter, bis heute die
  erste Aufgabe erledigt ist, und endet nach einem ausgelassenen Tag.

```yaml
type: custom:family-task-card
points_backend: true
reward_approval: true               # optional: Belohnungen per Push freigeben
persons:
  - { name: Lina, person: person.lina, lists: todo.lina }
```

### Feier-Aktionen (Erfolg fühlbar machen)

Die Karte kann bei Erfolg **beliebige Home-Assistant-Services** aufrufen – so
wird aus einem Häkchen ein kleiner Moment: Licht kurz grün, ein Jingle, eine
TTS-Ansage oder ein Push an die Eltern. Ideal fürs Wandtablet.

```yaml
type: custom:family-task-card
celebrate:
  on: all_done            # all_done | task | reward  (oder eine Liste)
  actions:
    - service: light.turn_on
      data: { entity_id: light.kinderzimmer, rgb_color: [0, 255, 0], brightness_pct: 100 }
    - service: tts.google_translate_say
      data: { entity_id: media_player.kueche, message: "{name} hat alles geschafft!" }
    - service: notify.mobile_app_papa
      data: { message: "{name} ist fertig 🎉" }
persons:
  - name: Lina
    lists: todo.lina_aemtli
```

- **`on`** wählt den Moment: `all_done` (Person hat nichts Offenes mehr –
  Standard), `task` (jede erledigte Aufgabe) oder `reward` (Belohnung eingelöst).
  Mehrere gleichzeitig als Liste möglich. Gefeiert wird auf dem Bildschirm, auf
  dem abgehakt oder eingelöst wurde – auch mit mehreren offenen Dashboards kommt
  eine Ansage also nur einmal. In anderen Apps Erledigtes löst nichts aus.
- **`actions`** laufen nacheinander und werden wie in HA-Automationen geschrieben
  (der visuelle Editor nutzt den Aktionseditor von Home Assistant): Aktionen
  (`action`/`service` + `data`/`target`), Szenen, **Verzögerungen** und
  **Bedingungen** (Zustand, Zahlenwert, Zeit, und/oder/nicht) – eine nicht
  erfüllte Bedingung beendet den Ablauf. Ausgeschaltete Schritte werden
  übersprungen, ebenso Schritte, die nur Home Assistant selbst ausführen kann
  (Geräte-Aktionen, Auswahl, Wiederholen …); eine Bedingung, die die Karte nicht
  prüfen kann, gilt als nicht erfüllt. Für mehr ein Skript anlegen und hier
  aufrufen (`script.turn_on`). Verzögerungen laufen im Browser – das Dashboard
  muss so lange offen bleiben.
- Platzhalter: **`{name}`** (Person) und **`{task}`** (Aufgaben-/Belohnungsname)
  werden in allen Text-Werten ersetzt.

> Die Konfetti-Animation auf dem Bildschirm läuft ohnehin. Fürs Wandtablet siehe
> **Kiosk-Modus** und **Personenwechsel per NFC / Anwesenheit** weiter unten.

### Level, Abzeichen & Rangliste

Jede Person sammelt mit erledigten Aufgaben **Level** – rein aus den verdienten
Punkten berechnet, ohne zusätzliche Einrichtung. Neben dem Namen erscheint ein
**Abzeichen-Chip** (z. B. „🏅 L3"). Mit `show_leaderboard: true` gibt es zusätzlich
eine **Rangliste** unter dem Board (🥇🥈🥉).

```yaml
type: custom:family-task-card
level_size: 100                       # Punkte pro Level (Standard 100, 0 = aus)
level_emojis: ["🌱", "⭐", "🔥", "🏅", "🏆", "👑"]   # optional, je Stufe
show_leaderboard: true
persons:
  - { name: Lina, lists: todo.lina_aemtli }
  - { name: Ben, lists: todo.ben_aemtli }
```

> Level & Rangliste nutzen die **verdienten** Punkte (nicht das Shop-Guthaben) –
> beides ist stateless aus den `todo`-Listen abgeleitet.

### Fairness-Anzeige

Die Rangliste fragt, wer vorne liegt; die **Fairness-Anzeige** fragt, ob die
Arbeit gerecht verteilt ist – zwischen den Kindern und auch zwischen den Eltern.
Mit `show_fairness: true` zeigt ein Balken in den Farben der Personen, welchen
Anteil der Punkte jede geschafft hat, z. B. **„Mama 58 % · Papa 42 %"**. Es zählen
Punkte statt Aufgaben – eine große Arbeit mit mehr Punkten
([`+30`](#kurzschrift-im-titel-person-punkte)) zählt also mehr.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/fairness.png" alt="Fairness-Anzeige unter dem Board: Mama 60 %, Papa 40 % diese Woche, beide mit Soll 50 %" width="560"></p>

- **Vereinbarte Anteile:** Gib einer Person `share: 40` (*Soll-Anteil an der
  Arbeit* im Personen-Formular). Der Balken zeigt dann „Soll 40 %" mit ✓ (bis
  5 Punkte daneben), ▲ (mehr als vereinbart) oder ▼ (weniger).
- **Zeitraum:** Mit dem [Punktekonto](#punktekonto-optionale-integration) gilt
  der Balken für diese Woche (`fairness_period: week`, Standard) oder diesen
  Monat; ohne Punktekonto für alles, was abgehakt in den Listen steht.
- Er steht unter dem Board und unter der Eisenhower-Ansicht, der Ansicht für die
  Eltern.

```yaml
type: custom:family-task-card
show_fairness: true
persons:
  - { name: Mama, lists: todo.mama, share: 50 }
  - { name: Papa, lists: todo.papa, share: 50 }
```

### Dark Mode / Farbschema

Die Karte ist **theme-aware**: Mit einem dunklen Home-Assistant-Theme wird sie
automatisch dunkel – ganz ohne Konfiguration. Wenn du das Farbschema **fest**
setzen willst (z. B. Wandtablet immer dunkel, egal welches Dashboard-Theme),
nutze `theme`:

![Das Board im dunklen Farbschema](https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/dark.png)

```yaml
type: custom:family-task-card
theme: dark        # auto (Standard, folgt HA) | dark | light
persons:
  - { name: Lina, lists: todo.lina_aemtli }
```

Der Schalter überschreibt die Farbvariablen **nur innerhalb dieser Karte** –
Akzentfarbe (Personen-Palette, `--primary-color`) bleibt erhalten.

### Theme pro Karte & Design „Klar“

**Ein Theme für diese Karte.** Ein Home-Assistant-Theme gilt meist für ein
ganzes Dashboard. Mit `ha_theme` bekommt eine Karte ihr eigenes: unter
*Darstellung → Theme für diese Karte* jedes installierte Theme wählen. Hat das
Theme einen hellen und einen dunklen Modus, folgt es dem von Home Assistant.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/ha-theme.png" alt="Die Karte mit eigenem dunklem Theme auf einem hellen Dashboard" width="560"></p>

**Das Design „Klar“.** `style: clean` (*Darstellung → Design → Klar*) gibt der
Karte einen ruhigen Look:

- die Aufgaben jeder Person als eine gruppierte Liste mit runden Haken, Zeilen
  von mindestens 44 px und 17-px-Schrift unter einem großen Titel;
- unter dem Titel das heutige Datum und die offenen Aufgaben;
- ein Segment-Schalter, um eine Person oder alle zu zeigen (2 bis 5 Personen);
- Punkte, Level und Plätze in Worten, kleine gezeichnete Symbole statt Emojis;
- die Systemschrift des Geräts und Farben mit mindestens 4,5 : 1 Kontrast für
  Text;
- hell oder dunkel wie Home Assistant; `theme: dark` oder `light` erzwingt
  weiterhin eins.

„Klar“ bringt eigene Farben mit, ein Theme ändert sie also nicht. Kinder-Modus
und Kiosk behalten ihren verspielten Look und übernehmen Schrift und Farben.

<p align="center">
  <img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/clean.png" alt="Das Design „Klar“: großer Titel, Segment-Schalter und die Aufgaben jeder Person als gruppierte Liste" width="410">
  <img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/clean-dark.png" alt="Das Design „Klar“ im Dunkelmodus" width="410">
</p>

```yaml
type: custom:family-task-card
style: clean          # classic (Standard) | clean
# ha_theme: Midnight  # oder: ein installiertes Theme, nur für diese Karte
```

### Kiosk-Modus (Wandtablet)

Für ein fest an der Wand hängendes Tablet/Display: `kiosk: true` macht daraus eine
**geteilte Familien-Station**.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/kiosk.png" alt="Kiosk-Modus: der „Wer ist dran?“-Bildschirm mit großen Avataren" width="640"></p>

- **Ruhebildschirm „Wer ist dran?"** — große Avatare aller Personen. Antippen des
  eigenen Gesichts → die eigenen Aufgaben erscheinen (großes Kinder-Layout).
- **Auto-Rückkehr** — nach `auto_return` Sekunden ohne Bedienung (Standard 30)
  geht es automatisch zurück zum Auswahl-Bildschirm. `0` = nie.
- **Freihändig** — kombiniert mit `active_person_entity` weckt ein **NFC-Tag** oder
  **Anwesenheit** direkt die richtige Person (ohne Tippen), und nach Inaktivität
  wird wieder aufgeräumt.

```yaml
type: custom:family-task-card
kiosk: true
auto_return: 30                                   # Sekunden (0 = nie)
active_person_entity: input_select.aktives_kind   # optional: NFC/Anwesenheit
persons:
  - { name: Lina, person: person.lina, lists: todo.lina_aemtli }
  - { name: Ben,  person: person.ben,  lists: todo.ben_aemtli }
```

So wird das Wandtablet zur „Antippen → meine Ämtli → fertig"-Station, die sich
von selbst wieder in den neutralen Zustand zurücksetzt.

### Personenwechsel per NFC / Anwesenheit

Setzt du `active_person_entity`, **folgt die Karte automatisch der aktiven
Person**: Der Zustand dieser Entität (ein `input_select`, `sensor` oder
`person.*`) nennt, wer gerade dran ist – im Kinder-Modus wird diese Person
fokussiert, im Board hervorgehoben. Freihändig, ohne Antippen.

```yaml
type: custom:family-task-card
kid_mode: true
active_person_entity: input_select.aktives_kind   # Wert = Name / person.* / Anzeigename
persons:
  - { name: Lina, person: person.lina, lists: todo.lina_aemtli }
  - { name: Ben,  person: person.ben,  lists: todo.ben_aemtli }
```

Die **Erkennung** macht Home Assistant und setzt die Entität – z. B.:

- **NFC-Tag am Tablet:** Die HA-Companion-App scannt den Tag → eine Automation
  setzt `input_select.aktives_kind` auf das Kind. (Perfekt für Nicht-Leser:
  Chip dran → seine Aufgaben erscheinen.)
- **Anwesenheit/Raum:** Präsenzmelder + `person.*`/BLE setzen die Entität auf die
  Person, die den Raum betritt.
- **Button/Sprache:** Ein Dashboard-Button oder Sprachbefehl setzt sie.

Matching: der Wert der Entität wird mit `name`, der `person.*`-Entität und dem
Anzeigenamen jeder Person verglichen (Groß-/Kleinschreibung egal). Leeres Feld =
klassisches manuelles Umschalten.

### Nachtbildschirm

Mit `night_start` und `night_end` wird die Karte nachts zum ruhigen, dunklen
Bildschirm: große Uhr, Datum und wie viele Aufgaben noch offen sind – keine
hellen Kacheln mehr am Abend an der Wand. Antippen holt die Aufgaben für
`auto_return` Sekunden (mindestens 2 Minuten) zurück; das Antippen weckt nur
und hakt nichts ab. Mit `night_wake_entity` weckt ein Bewegungs- oder
Präsenzmelder die Karte, sobald jemand vorbeikommt.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/night.png" alt="Nachtbildschirm: große Uhr, Datum und wie viele Aufgaben noch offen sind" width="460"></p>

```yaml
night_start: "21:00"
night_end: "06:30"
night_wake_entity: binary_sensor.flur_bewegung   # optional
```

### Eisenhower-Ansicht (für Eltern)

Ein eigener Modus für Erwachsene, die priorisieren wollen: **„Eisenhower-Ansicht
(für Eltern)"** einschalten (`eisenhower: true`), dann zeigt die Karte alle
offenen Aufgaben ihrer Personen in einem 2×2-Raster statt in Spalten:

![Eisenhower-Ansicht: Jetzt erledigen, Einplanen, Delegieren und Später, mit der Person an jeder Aufgabe](https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/eisenhower.png)

| | dringend | nicht dringend |
|---|---|---|
| **wichtig** | 🔴 Jetzt erledigen | 🗓 Einplanen |
| **nicht wichtig** | 👥 Delegieren | 💤 Später |

- **Dringend** ergibt sich aus der Fälligkeit: überfällig oder in
  `urgent_within` Tagen fällig (Standard 2).
- **Wichtig** setzt du selbst: ein **„!" am Titelanfang** („!Steuer abgeben" –
  das „!" wird im Raster nicht angezeigt) oder eine ganze Liste mit
  `important: true`.
- Jede Kachel zeigt Farbe und Namen der Person; Abhaken funktioniert wie immer.
  Die Filter (`hide_undated`, `show_within`) gelten auch hier.
- Zwei Spalten, sobald die Karte breit genug ist, auf dem Handy untereinander.
- Gedacht als eigene Karte für Eltern – Kinder- und Kiosk-Modus haben Vorrang
  und bleiben, wie sie sind.

```yaml
type: custom:family-task-card
title: Eltern
eisenhower: true
urgent_within: 2
persons:
  - name: Mama
    lists:
      - todo.mama
      - entity: todo.papierkram  # alles hier gilt als wichtig
        important: true
  - { name: Papa, lists: todo.papa }
```

### Gruppen & Filter nach Fälligkeit

Lange Listen – z. B. Todoist mit Aufgaben, die Monate im Voraus geplant sind
oder gar kein Datum haben – lassen sich übersichtlich halten. Alle drei Optionen
sind standardmäßig aus:

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/groups.png" alt="Aufgaben nach Fälligkeit gruppiert: Überfällig, Heute und Bald; Später und Ohne Termin zugeklappt" width="400"></p>

- **Nach Fälligkeit gruppieren** (`group_by_due: true`, Board) – offene Aufgaben
  unter 🔴 *Überfällig* · 📌 *Heute* · 📅 *Bald* (7 Tage) · 🗓 *Später* ·
  📥 *Ohne Termin*. *Später* und *Ohne Termin* sind zugeklappt; ein Tipp öffnet
  sie. Nicht im Kinder-Modus.
- **Aufgaben ohne Termin ausblenden** (`hide_undated: true`).
- **Nur zeigen, was bald fällig ist** (`show_within: 7`) – Aufgaben, die in den
  nächsten 7 Tagen fällig sind; Überfälliges bleibt immer. `show_within: 0`
  zeigt nur heute und Überfälliges.

Die Filter gelten für die eigenen Listen einer Person (auch im Kinder- und
Kiosk-Modus), nicht für Ämtli der Rotation oder Einkäufe, und sie ändern keine
Punkte. Jede Liste kann die Einstellung der Karte überschreiben:

```yaml
type: custom:family-task-card
group_by_due: true
show_within: 30                     # für die ganze Karte
persons:
  - name: Mama
    lists:
      - todo.haushalt               # folgt der Karte
      - entity: todo.todoist_inbox  # eigene Einstellungen
        hide_undated: true
        show_within: 7
      - entity: todo.projekte       # alle Aufgaben, trotz 30 Tagen der Karte
        show_within: -1
```

Im visuellen Editor sind das die **Listen-Einstellungen** der Person: Sie zeigen
zuerst die Werte der Karte; was du dort änderst, gilt nur für diese Liste.

So können dieselben Listen auf einer Karte als volle Liste und auf einer zweiten
als Übersicht „was ansteht" dienen (`hide_undated: true`, `show_within: 0`).

### Kurzschrift im Titel (@Person, +Punkte)

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/tags.png" alt="Links eine gemeinsame Familien-Liste, so wie getippt: „Zimmer aufräumen @Lina +20“, „Katze füttern @Ben +5“, „Gassi gehen @Lina @Ben +10“ …; rechts die Karte: jede Aufgabe in der richtigen Spalte, ohne die Kürzel" width="760"></p>

Mit `title_tags: true` kann der Titel einer Aufgabe sagen, wem sie gehört und
was sie wert ist – in jeder App getippt oder dem Sprachassistenten gesagt
(„Hey Siri, füge ‚Zimmer aufräumen @Lina +20' zu Familie hinzu"):

- **`@Name`** macht die Aufgabe zu der dieser Person, egal in welcher Liste sie
  steht. Eine gemeinsame Liste „Familie" reicht: Jede Aufgabe landet in der
  richtigen Spalte. Der Vorname genügt, die Personen-Entität geht auch (`@lina`
  für `person.lina`); nennt eine Aufgabe mehrere Personen, gehört sie jeder von
  ihnen.
- **`+20`** legt die Punkte für diese Aufgabe fest (sonst `points_per_task`).
- Die Karte zeigt nur **„Zimmer aufräumen"**. Ein Name, den die Karte nicht
  kennt, eine E-Mail-Adresse oder „2+1" bleiben Teil des Titels.
- Auf einer **Rotationsliste** bleibt ein Ämtli mit `@Name` bei dieser Person;
  die anderen wechseln sich weiter ab.
- Auf einer **Einkaufsliste** verlässt „Milch @Ben" den Einkauf und wird Bens
  eigene Aufgabe.
- Eine Aufgabe, die in der Spalte einer Person hinzugefügt wird, bekommt deren
  `@Name`, wenn andere die Liste mitbenutzen – so landet sie bei ihr und nicht
  bei allen.
- Mit dem [Punktekonto](#punktekonto-optionale-integration) bekommt jede
  genannte Person die Punkte; Haken weg nimmt sie allen wieder ab.

### Private Aufgaben

Das Familien-Tablet zeigt die Aufgaben aller – auch „Geburtstagsgeschenk für
Mia kaufen“. Mit `private_patterns` erscheint eine Aufgabe, deren Titel oder
Beschreibung eines der Muster enthält, nur als **🔒 Privat**: auf dem Board, im
Kinder-Modus, im Kiosk und in der Eisenhower-Ansicht, auch in Feier-Aktionen
und im Punktebuch. Abhaken geht weiter, `!` markiert sie weiter als wichtig, und
`@Name` entscheidet weiter, wessen Aufgabe sie ist.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/de/private.png" alt="Mamas Spalte auf dem Familien-Board: „Geburtstagsgeschenk für Lina #privat“ erscheint nur als 🔒 Privat, mit Fälligkeit" width="560"></p>

```yaml
private_patterns:
  - "#privat"
```

### Aufgaben hinzufügen, Sortierung & Sprache

- **➕ Aufgabe hinzufügen** — unter jeder Person erscheint ein Eingabefeld; Enter
  legt die Aufgabe via `todo.add_item` an – aber nur, wo die Liste das
  unterstützt (die Karte prüft die Fähigkeiten). Abschaltbar mit `allow_add: false`.
- **🔽 Sortierung** — `sort: due` (nach Fälligkeit) oder `sort: alpha`
  (alphabetisch); Standard `manual` (Reihenfolge der Liste). Dringende/
  hervorgehobene Aufgaben stehen immer oben.
- **🙈 Leere ausblenden** — `hide_empty: true` versteckt Personen ohne offene
  Aufgaben.
- **⏰ Bald fällig** — `due_soon: 2` hebt Aufgaben hervor, die in den nächsten 2
  Tagen fällig sind (überfällige bleiben „dringend").
- **🌐 Sprache** — die Karte ist **zweisprachig (Deutsch/Englisch)** und richtet
  sich automatisch nach der HA-Oberflächensprache.

Ein vollständiges Beispiel liegt unter
[`examples/dashboard-card.yaml`](examples/dashboard-card.yaml).

## Aufbau des Repos

```
src/
├── ha-family-task-card.ts  Quelle der Lovelace-Karte (Lit + TypeScript)
├── editor.ts               Visueller Karten-Editor (jede Option, in Abschnitten)
├── localize.ts             Texte auf Deutsch und Englisch
├── rotation.ts             Auto-Rotation: wer dran ist, aus dem Kalender
├── tags.ts                 Kurzschrift im Titel (@Person, +Punkte)
├── emoji.ts                das Emoji einer Kachel, aus Wörtern im Titel
├── celebrate.ts            Feier-Aktionen (Schritte aus dem HA-Aktionseditor)
├── lists.ts                die Listen einer Person und ihre Einstellungen
├── *.test.ts               Tests (Vitest) gegen ein nachgebautes Home Assistant
└── shared/                 mit der Family Board Card gespiegelt (Personen-Palette)
family-task-card.js         Gebaute Karte (Rollup-Output, wird eingecheckt)
hacs.json                   HACS-Metadaten (Lovelace/Dashboard-Karte)
ROADMAP.md / ROADMAP.de.md  Vision, MVP & Roadmap (englisch / deutsch)
examples/                   Beispiel-Dashboards & Bring!-Push-Automation
docs/                       Anleitungen (z. B. Microsoft To Do, bebildert; englisch / deutsch)
assets/screenshots/         Bilder der README (englisch / deutsch)
tools/                      Hilfsskripte (Palette-Abgleich, Anleitungs-Bilder, Screenshots)
```

## Entwicklung

Die Karte wird mit TypeScript + [Lit](https://lit.dev/) geschrieben und mit
Rollup zu einem einzelnen Bundle gebaut – nach `family-task-card.js` im
Repo-Root, das HACS als Dashboard-Ressource ausliefert. Diese Datei wird
eingecheckt (die CI prüft, dass sie zum Stand von `src/` passt).

```bash
npm install        # Abhängigkeiten
npm run build      # src/ → gebaute Karte
npm run watch      # Neu bauen bei Änderungen
npm run lint       # Typecheck (tsc --noEmit)
npm test           # Vitest (Karte gegen ein nachgebautes Home Assistant)
npm run format     # Prettier
```

Die Bilder der README sind echte Screenshots der gebauten Karte mit
Beispieldaten; `node tools/make-screenshots.mjs` erzeugt sie neu (nach
`npm run build` und `npm i --no-save playwright-core`, mit installiertem Chromium).

Getestet wird die Karte als Komponente: [`src/card.test.ts`](src/card.test.ts)
rendert sie mit happy-dom gegen ein nachgebautes Home Assistant und prüft, was
am Ende wirklich dasteht – Spalten und offene Aufgaben je Person, Punkte,
Abhaken (schreibt es wirklich `todo.update_item`?), schreibgeschützte Listen,
Einkaufs-Kachel, Fälligkeiten, Kindermodus und die Zweisprachigkeit. Ein
Browser wird dafür nicht gebraucht.

Die GitHub-Actions bauen und testen bei jedem Push (`CI`), prüfen die
HACS-Struktur (`Validate`) und hängen bei einem Release die gebaute Karte als
Asset an (`Release`).

## Mitwirken

Frühe Phase – Ideen und Feedback willkommen über die
[Issues](https://github.com/renespeaker/ha-family-task-card/issues).

## Lizenz

Siehe [LICENSE](LICENSE).
