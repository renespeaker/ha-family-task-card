import { LitElement, html, css, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import type { HomeAssistant, LovelaceCardEditor } from "custom-card-helpers";
import type { CelebrateConfig, ContextRule, FamilyTaskConfig, Reward } from "./ha-family-task-card";
import { entityOf, listRefs, listsOf, type ListRef } from "./lists";
import { langOf, t, type Lang } from "./localize";
import { PERSON_PALETTE } from "./shared/person-palette";

interface PersonConfig {
  name?: string;
  person?: string;
  color?: string;
  lists?: ListRef | ListRef[];
  goal?: number;
  points_entity?: string;
  share?: number;
  away_entity?: string;
}

/** Family Board Card palette, offered as one-click color chips. */
const PALETTE = PERSON_PALETTE;

/** Settings form (flat data). Sort/theme options are localized in `_schema()`. */
const SORT_VALUES = ["manual", "due", "alpha"] as const;
const THEME_VALUES = ["auto", "dark", "light"] as const;
const STYLE_VALUES = ["classic", "clean"] as const;
const ROTATION_PERIODS = ["week", "day"] as const;
const LEADERBOARD_PERIODS = ["all", "week", "month"] as const;
const FAIRNESS_PERIODS = ["week", "month", "all"] as const;

/** ha-form selectors the forms share. */
const TEXT = { text: {} };
const BOOL = { boolean: {} };
const num = (min: number, max: number, step = 1) => ({ number: { min, max, mode: "box", step } });
const pct = (min: number, max: number) => ({
  number: { min, max, mode: "slider", step: 5, unit_of_measurement: "%" },
});
const pick = (domain: string, multiple = false) => ({
  entity: { filter: { domain }, ...(multiple ? { multiple } : {}) },
});

/** One ha-form per person, with entity pickers filtered by domain. */
const PERSON_SCHEMA = [
  { name: "name", selector: TEXT },
  { name: "person", selector: pick("person") },
  { name: "lists", selector: pick("todo", true) },
  { name: "goal", selector: num(0, 100000) },
  { name: "points_entity", selector: pick("input_number") },
];

/** What can say "away": a switch-like helper, or a calendar that is on during an entry. */
const AWAY_PICK = {
  entity: {
    filter: ["input_boolean", "binary_sensor", "calendar", "schedule", "switch"].map((domain) => ({
      domain,
    })),
  },
};

type Bi = { de: string; en: string };

/** A number the user entered (an emptied field arrives as undefined). */
const isNum = (v: unknown): v is number => typeof v === "number" && !isNaN(v);

/** Fields that hold a list but are typed as text: level badges, rule states. */
const splitBadges = (s: string): string[] => s.split(/[\s,]+/).filter(Boolean);
const splitStates = (s: string): string[] =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
const asList = (v: string | string[] | undefined): string[] =>
  Array.isArray(v) ? v : v ? [v] : [];

/** Titles of the collapsible sections. */
const SECTIONS: Record<string, Bi> = {
  general: { de: "Allgemein", en: "General" },
  mode: { de: "Modus", en: "Mode" },
  tasks: { de: "Aufgaben & Filter", en: "Tasks & filters" },
  rotation: { de: "Ämtli-Rotation", en: "Chore rotation" },
  points: { de: "Punkte & Level", en: "Points & levels" },
  shopping: { de: "Einkauf (Bring!)", en: "Shopping (Bring!)" },
  look: { de: "Darstellung", en: "Appearance" },
  rewards: { de: "Belohnungen", en: "Rewards" },
  rules: { de: "Kontext-Regeln", en: "Context rules" },
  celebrate: { de: "Feier-Aktionen", en: "Celebrate actions" },
  list_settings: { de: "Listen-Einstellungen", en: "List settings" },
};

const EFFECTS = ["highlight", "urgent", "hide"] as const;
const CELEBRATE_ON = ["all_done", "task", "reward"] as const;

/** One reward in the shop. */
const REWARD_SCHEMA = [
  { name: "name", selector: TEXT },
  { name: "cost", selector: num(1, 100000) },
  { name: "emoji", selector: TEXT },
];

/** The parent PIN above the rewards. */
const PIN_SCHEMA = [{ name: "parent_pin", selector: TEXT }];

/** Per-list settings under a person (filters, Eisenhower importance). */
const LIST_SCHEMA = [
  { name: "important", selector: BOOL },
  { name: "hide_undated", selector: BOOL },
  { name: "show_within", selector: num(0, 365) },
];

/** Bilingual labels / helpers for the forms (falls back to the raw key). */
const LABELS: Record<string, Bi> = {
  title: { de: "Titel", en: "Title" },
  theme: { de: "Farbschema", en: "Color scheme" },
  points_per_task: { de: "Punkte pro Aufgabe", en: "Points per task" },
  goal: { de: "Ziel (Punkte)", en: "Goal (points)" },
  show_completed: { de: "Erledigte anzeigen", en: "Show completed" },
  kid_mode: { de: "Kinder-Modus", en: "Kid mode" },
  eisenhower: { de: "Eisenhower-Ansicht (für Eltern)", en: "Eisenhower view (for parents)" },
  urgent_within: { de: "Dringend: fällig in … Tagen", en: "Urgent: due within … days" },
  active_person_entity: { de: "Aktive Person (Entität)", en: "Active person (entity)" },
  kiosk: { de: "Kiosk-Modus (Wandtablet)", en: "Kiosk mode (wall tablet)" },
  auto_return: { de: "Auto-Rückkehr (Sek.)", en: "Auto-return (sec)" },
  night_start: { de: "Nachtbildschirm ab", en: "Night screen from" },
  night_end: { de: "Nachtbildschirm bis", en: "Night screen until" },
  night_wake_entity: { de: "Bei Bewegung aufwecken", en: "Wake on motion" },
  highlight_overdue: { de: "Überfällige hervorheben", en: "Highlight overdue" },
  shopping_lists: { de: "Einkaufslisten (Bring!)", en: "Shopping lists (Bring!)" },
  shopping_points: { de: "Punkte pro Einkauf", en: "Points per shopping trip" },
  bring_deeplink: { de: "Bring!-Link", en: "Bring! link" },
  parent_pin: { de: "Eltern-PIN (Belohnungen)", en: "Parent PIN (rewards)" },
  points_backend: {
    de: "Punktekonto nutzen (Family Task Card Integration)",
    en: "Use points ledger (Family Task Card Integration)",
  },
  reward_approval: {
    de: "Belohnungs-Freigabe per Push",
    en: "Reward approval by push",
  },
  level_size: { de: "Punkte pro Level", en: "Points per level" },
  show_leaderboard: { de: "Rangliste anzeigen", en: "Show leaderboard" },
  leaderboard_period: { de: "Rangliste für", en: "Leaderboard for" },
  show_fairness: { de: "Fairness-Anzeige", en: "Fair-share bar" },
  fairness_period: { de: "Fairness für", en: "Fair share for" },
  share: { de: "Soll-Anteil an der Arbeit (%)", en: "Agreed share of the work (%)" },
  away_entity: { de: "Abwesend, solange an", en: "Away while on" },
  show_streak: { de: "Serien anzeigen (⚡)", en: "Show streaks (⚡)" },
  rotation: { de: "Auto-Rotation (reihum)", en: "Auto-rotation (take turns)" },
  rotation_lists: { de: "Ämtli-Listen (reihum)", en: "Chore lists (rotating)" },
  rotation_period: { de: "Wechsel", en: "Rotate" },
  rotation_persons: { de: "Wer macht mit?", en: "Who takes part?" },
  rotation_reset: { de: "Ämtli jede Runde wieder öffnen", en: "Reopen chores every round" },
  chore_swap: {
    de: "Ämtli abgeben (auf Wunsch gegen Punkte)",
    en: "Hand over chores (for points if you like)",
  },
  catch_up: { de: "Nachholen nach Abwesenheit", en: "Make up for it after being away" },
  style: { de: "Design", en: "Design" },
  ha_theme: { de: "Theme für diese Karte", en: "Theme for this card" },
  scale: { de: "Kartengröße", en: "Card size" },
  font_scale: { de: "Schriftgröße", en: "Font size" },
  avatar_scale: { de: "Avatar-/Bildgröße", en: "Avatar / picture size" },
  sort: { de: "Sortierung", en: "Sort" },
  hide_empty: { de: "Leere Personen ausblenden", en: "Hide empty persons" },
  due_soon: { de: "Bald fällig (Tage)", en: "Due soon (days)" },
  group_by_due: { de: "Nach Fälligkeit gruppieren", en: "Group by due date" },
  hide_undated: { de: "Aufgaben ohne Termin ausblenden", en: "Hide tasks without a date" },
  show_within: { de: "Nur fällig in den nächsten … Tagen", en: "Only due within … days" },
  allow_add: { de: "Aufgabe-hinzufügen-Feld", en: "Add-task field" },
  private_patterns: { de: "Private Aufgaben", en: "Private tasks" },
  title_tags: {
    de: "Kurzschrift im Titel (@Person, +Punkte)",
    en: "Shorthand in titles (@person, +points)",
  },
  name: { de: "Name", en: "Name" },
  level_emojis: { de: "Level-Abzeichen", en: "Level badges" },
  cost: { de: "Preis (Punkte)", en: "Price (points)" },
  emoji: { de: "Emoji", en: "Emoji" },
  important: { de: "Wichtig (Eisenhower)", en: "Important (Eisenhower)" },
  match: { de: "Titel enthält", en: "Title contains" },
  entity: { de: "Entität", en: "Entity" },
  state: { de: "Wenn Zustand", en: "When state" },
  effect: { de: "Wirkung", en: "Effect" },
  label: { de: "Hinweis", en: "Note" },
  invert: { de: "Umkehren (wenn NICHT)", en: "Invert (when NOT)" },
  on: { de: "Wann feiern", en: "When to celebrate" },
  actions: { de: "Aktionen", en: "Actions" },
  person: { de: "Person (Avatar)", en: "Person (avatar)" },
  lists: { de: "Aufgabenlisten (todo.*)", en: "Task lists (todo.*)" },
  points_entity: { de: "Guthaben-Helfer (input_number)", en: "Points helper (input_number)" },
};
const HELPERS: Record<string, Bi> = {
  theme: {
    de: "Farbschema der Karte erzwingen (unabhängig vom Dashboard-Theme). Standard: dem HA-Theme folgen.",
    en: "Force the card's color scheme (independent of the dashboard theme). Default: follow the HA theme.",
  },
  points_per_task: {
    de: "Punkte je erledigter Aufgabe (Standard 10).",
    en: "Points per completed task (default 10).",
  },
  goal: {
    de: "Familien-Punkteziel für den Fortschrittsbalken. 0 = aus.",
    en: "Family points goal for the progress bar. 0 = off.",
  },
  show_completed: {
    de: "Erledigte Aufgaben ausgegraut mitanzeigen.",
    en: "Also show completed tasks (dimmed).",
  },
  eisenhower: {
    de: "Statt Spalten pro Person ein 2×2-Raster: Jetzt erledigen / Einplanen / Delegieren / Später. Dringend = überfällig oder bald fällig; wichtig = „!“ am Titelanfang oder Liste mit „Wichtig“ (Listen-Einstellungen der Person). Kinder- und Kiosk-Modus haben Vorrang.",
    en: "Instead of person columns, a 2×2 grid: Do now / Schedule / Delegate / Later. Urgent = overdue or due soon; important = “!” at the start of the title or a list marked “Important” (the person's list settings). Kid and kiosk mode take precedence.",
  },
  urgent_within: {
    de: "Aufgaben, die in so vielen Tagen fällig sind, gelten als dringend (Überfälliges immer). Standard 2.",
    en: "Tasks due within this many days count as urgent (overdue always). Default 2.",
  },
  kid_mode: {
    de: "Großes, tippbares Layout fürs Kinder-Tablet (Avatar oben zum Wechseln).",
    en: "Big, tappable layout for the kids' tablet (avatar switcher on top).",
  },
  active_person_entity: {
    de: "Entität (input_select/input_text/Sensor), deren Wert die aktive Person nennt (Name, person.* oder Anzeigename) – die Karte fokussiert sie automatisch (z. B. per NFC-Tag/Anwesenheit). Leer = manuell umschalten.",
    en: "Entity (input_select/input_text/sensor) whose value names the active person (name, person.* or display name) — the card focuses them automatically (e.g. via NFC tag/presence). Empty = switch manually.",
  },
  kiosk: {
    de: "Wandtablet-Modus: Ruhebildschirm 'Wer ist dran?' mit großen Avataren; Antippen (oder NFC/Anwesenheit) zeigt die Aufgaben, nach Inaktivität geht es zurück.",
    en: "Wall-tablet mode: an idle 'Who's there?' screen with big avatars; tapping (or NFC/presence) shows the tasks, and it returns after inactivity.",
  },
  night_start: {
    de: "Wandtablet: nachts ein ruhiger, dunkler Bildschirm mit Uhr; Antippen zeigt die Aufgaben wieder.",
    en: "Wall tablet: a calm, dark screen with a clock at night; a tap brings the tasks back.",
  },
  night_end: { de: "Morgens: zurück zu den Aufgaben.", en: "Morning: back to the tasks." },
  night_wake_entity: {
    de: "Bewegungs- oder Präsenzmelder: meldet er „an“, wacht die Karte auf wie nach einem Antippen.",
    en: "Motion or presence sensor: when it reports “on”, the card wakes like after a tap.",
  },
  auto_return: {
    de: "Sekunden Inaktivität bis zurück zum 'Wer ist dran?'-Bildschirm (Standard 30, 0 = nie).",
    en: "Seconds of inactivity before returning to the 'Who's there?' screen (default 30, 0 = never).",
  },
  highlight_overdue: {
    de: "Aufgaben mit überschrittenem Fälligkeitsdatum als dringend markieren (Standard an). Eigene Regeln unter „Kontext-Regeln“.",
    en: "Mark tasks past their due date as urgent (default on). Your own rules under “Context rules”.",
  },
  shopping_lists: {
    de: "Diese todo.*-Listen (z. B. Bring!) werden als eine 'Einkauf'-Kachel gezeigt; Abhaken erledigt den ganzen Einkauf.",
    en: "These todo.* lists (e.g. Bring!) show as one 'shopping' tile; checking it off completes the whole trip.",
  },
  shopping_points: {
    de: "Punkte für einen erledigten Einkauf (Standard = Punkte pro Aufgabe).",
    en: "Points for a finished shopping trip (default = points per task).",
  },
  bring_deeplink: {
    de: "Ziel des 'In Bring! öffnen'-Buttons (Standard web.getbring.com).",
    en: "Target of the 'Open in Bring!' button (default web.getbring.com).",
  },
  reward_approval: {
    de: "Kinder fragen Belohnungen an, die Punkte werden reserviert, und die Eltern geben per Push frei oder lehnen ab. Wer die Push bekommt, stellst du in der Family Task Card Integration ein (Konfigurieren). Mit Eltern-PIN geht die Freigabe auch in der Karte.",
    en: "Kids request rewards, the points are reserved, and the parents approve or deny by push. Who gets the push is set in the Family Task Card Integration (Configure). With a parent PIN, requests can also be decided in the card.",
  },
  points_backend: {
    de: "Punkte dauerhaft im Punktekonto der Family Task Card Integration buchen: Sie bleiben, wenn Listen geleert werden, Ämtli geben Punkte, Einlösen läuft übers Konto. Braucht die installierte Integration, sonst bleibt alles wie bisher.",
    en: "Book points permanently in the ledger of the Family Task Card Integration: they stay when lists are cleared, chores earn points, rewards are paid from it. Needs the integration installed, otherwise nothing changes.",
  },
  parent_pin: {
    de: "PIN, die zum Einlösen einer Belohnung abgefragt wird (Eltern-Freigabe). Leer = ohne PIN.",
    en: "PIN asked when redeeming a reward (parent approval). Empty = no PIN.",
  },
  level_size: {
    de: "Punkte pro Level (aus verdienten Punkten). Standard 100, 0 = keine Level.",
    en: "Points per level (from earned points). Default 100, 0 = no levels.",
  },
  leaderboard_period: {
    de: "Gesamt, diese Woche oder diesen Monat. Woche/Monat braucht das Punktekonto (Family Task Card Integration), sonst wird gesamt gezählt.",
    en: "All time, this week or this month. Week/month needs the points ledger (Family Task Card Integration), otherwise all time is used.",
  },
  show_fairness: {
    de: "Ein Balken unter dem Board zeigt, welchen Anteil der Punkte jede Person geschafft hat – z. B. „Mama 58 % · Papa 42 %“. Aufgaben mit mehr Punkten zählen mehr. Pro Person lässt sich ein Soll-Anteil eintragen.",
    en: "A bar under the board shows each person's share of the points – e.g. “Mom 58% · Dad 42%”. Tasks worth more count for more. Each person can get an agreed share.",
  },
  fairness_period: {
    de: "Diese Woche (ab Montag), diesen Monat oder gesamt. Woche/Monat braucht das Punktekonto (Family Task Card Integration), sonst zählt, was abgehakt in den Listen steht.",
    en: "This week (from Monday), this month or all time. Week/month needs the points ledger (Family Task Card Integration), otherwise it counts what is checked off in the lists.",
  },
  away_entity: {
    de: "Für die Ämtli-Rotation: ein Schalter, der „an“ ist, solange die Person weg ist – z. B. ein input_boolean für Urlaub oder Klassenfahrt, oder ein Kalender, der während eines Eintrags „an“ ist. Ihre Ämtli übernehmen dann die anderen.",
    en: "For the chore rotation: something that is “on” while this person is away – e.g. an input_boolean for a holiday or a school trip, or a calendar that is on during an entry. The others take over their chores.",
  },
  share: {
    de: "Für die Fairness-Anzeige: welcher Anteil der Arbeit für diese Person vereinbart ist, z. B. 40. Leer = kein Soll.",
    en: "For the fair-share bar: the share of the work agreed for this person, e.g. 40. Empty = none.",
  },
  show_streak: {
    de: "Zeigt „⚡ 5“ neben dem Namen: an wie vielen Tagen am Stück jemand mindestens eine Aufgabe erledigt hat (ab 2 Tagen). Braucht das Punktekonto (Family Task Card Integration).",
    en: "Shows “⚡ 5” next to the name: how many days in a row someone has done at least one task (from 2 days). Needs the points ledger (Family Task Card Integration).",
  },
  show_leaderboard: {
    de: "Rangliste der Personen nach verdienten Punkten unter dem Board anzeigen.",
    en: "Show a ranking of persons by earned points under the board.",
  },
  rotation: {
    de: "Ämtli aus gemeinsamen Listen wechseln automatisch reihum zwischen den Personen – täglich oder wöchentlich. Aus = aus.",
    en: "Chores from shared lists automatically take turns between persons – daily or weekly. Off = off.",
  },
  rotation_lists: {
    de: "Eigene todo.*-Liste(n) nur für Ämtli, z. B. Müll, Spülmaschine, Tisch decken. Nicht zusätzlich bei einer Person eintragen.",
    en: "Dedicated todo.* list(s) just for chores, e.g. bins, dishwasher, set the table. Don't also add them to a person.",
  },
  rotation_period: {
    de: "Wie oft die Ämtli weiterwandern. Wöchentlich beginnt jede Runde am Montag.",
    en: "How often chores move on. Weekly rounds start on Monday.",
  },
  rotation_persons: {
    de: "Nichts gewählt = alle Personen der Karte machen mit.",
    en: "Nothing selected = every person on the card takes part.",
  },
  rotation_reset: {
    de: "Abgehakte Ämtli zu Beginn der nächsten Runde wieder öffnen (die Karte setzt dafür die Fälligkeit auf das Rundenende). Ämtli geben nur mit Punktekonto (Family Task Card Integration) Punkte, weil sie jede Runde neu starten.",
    en: "Reopen checked-off chores when the next round starts (the card sets their due date to the end of the round). Chores only earn points with the points ledger (Family Task Card Integration), as they start over every round.",
  },
  chore_swap: {
    de: "Wer dran ist, kann ein Ämtli dieser Runde mit 🔁 jemand anderem anbieten, auf Wunsch gegen Punkte. Die andere Person übernimmt oder lehnt ab; die Punkte wandern mit. Braucht das Punktekonto (Family Task Card Integration ab v0.4.0).",
    en: "Whoever has a chore this round can offer it to someone else with 🔁, for points if they like. The other person takes it over or says no; the points move along. Needs the points ledger (Family Task Card Integration v0.4.0 or newer).",
  },
  catch_up: {
    de: "Wer für jemanden eingesprungen ist, bekommt es zurück: Ist die Person wieder da, übernimmt sie in einer späteren Runde ein Ämtli des Helfers („↩️ Ausgleich für Lina“). Braucht das Punktekonto (Family Task Card Integration ab v0.5.0) und ein „Abwesend“-Feld bei den Personen.",
    en: "Whoever covered for someone gets it back: once that person is back, they do one of the helper's chores in a later round (“↩️ making up for Lina”). Needs the points ledger (Family Task Card Integration v0.5.0 or newer) and an “Away” field on the persons.",
  },
  style: {
    de: "Klar: ruhige Listen mit großem Titel, runden Haken und ohne Emojis; folgt hell und dunkel und bringt eigene Farben mit.",
    en: "Clean: calm lists with a large title, round check circles and no emoji; follows light and dark and brings its own colours.",
  },
  ha_theme: {
    de: "Ein installiertes Home-Assistant-Theme nur für diese Karte. Leer: wie das Dashboard.",
    en: "An installed Home Assistant theme for this card only. Empty: like the dashboard.",
  },
  scale: {
    de: "Gesamte Karte vergrößern/verkleinern (Zoom über alles: Layout, Schrift, Bilder). 100 % = Standard.",
    en: "Enlarge/shrink the whole card (zoom over everything: layout, text, pictures). 100 % = default.",
  },
  font_scale: {
    de: "Nur die Schriftgröße anpassen (zusätzlich zur Kartengröße). 100 % = Standard.",
    en: "Adjust the text size only (on top of the card size). 100 % = default.",
  },
  avatar_scale: {
    de: "Nur Avatare/Bilder und das Karten-Icon anpassen. 100 % = Standard.",
    en: "Adjust avatars/pictures and the card icon only. 100 % = default.",
  },
  sort: {
    de: "Reihenfolge der offenen Aufgaben je Person.",
    en: "Order of the open tasks per person.",
  },
  hide_empty: {
    de: "Personen ohne offene Aufgaben ausblenden.",
    en: "Hide persons that have no open tasks.",
  },
  group_by_due: {
    de: "Board: offene Aufgaben unter Überfällig / Heute / Bald / Später / Ohne Termin; Später und Ohne Termin sind zugeklappt. Nicht im Kinder-Modus.",
    en: "Board: open tasks under Overdue / Today / Soon / Later / No date; Later and No date start collapsed. Not in kid mode.",
  },
  hide_undated: {
    de: "Offene Aufgaben ohne Fälligkeitsdatum nicht anzeigen. Jede Liste kann abweichen (Listen-Einstellungen der Person).",
    en: "Don't show open tasks without a due date. Each list can differ (the person's list settings).",
  },
  show_within: {
    de: "Nur Aufgaben zeigen, die in so vielen Tagen fällig sind; Überfälliges immer. 0 = nur heute. Leer = alle. Jede Liste kann abweichen.",
    en: "Only show tasks due within this many days; overdue always. 0 = today only. Empty = all. Each list can differ.",
  },
  due_soon: {
    de: "Aufgaben, die in den nächsten X Tagen fällig sind, hervorheben. 0 = aus.",
    en: "Highlight tasks due within the next X days. 0 = off.",
  },
  allow_add: {
    de: "Ein Eingabefeld pro Person zum Anlegen neuer Aufgaben (nur wo die Liste es unterstützt).",
    en: "An input field per person to add new tasks (only where the list supports it).",
  },
  private_patterns: {
    de: "Text in Titel oder Beschreibung, z. B. „#privat“ – die Aufgabe erscheint nur als „Privat“ (etwa Geschenke, die die Kinder nicht sehen sollen).",
    en: "Text in the title or description, e.g. “#private” – the task shows only as “Private” (gifts the kids shouldn't see, say).",
  },
  title_tags: {
    de: "„Zimmer aufräumen @Lina +20“ ist Linas Aufgabe und bringt 20 Punkte – egal in welcher Liste, ob in der App getippt oder dem Sprachassistenten gesagt. Die Karte zeigt nur „Zimmer aufräumen“. Nach dem @ geht der Name (auch nur der Vorname) oder die Personen-Entität; unbekannte Namen bleiben stehen.",
    en: "“Tidy room @Lina +20” is Lina's task and worth 20 points – in any list, typed in an app or told to a voice assistant. The card shows just “Tidy room”. After the @ goes the name (the first name is enough) or the person entity; unknown names stay as they are.",
  },
  level_emojis: {
    de: "Ein Abzeichen pro Level, durch Leerzeichen getrennt, z. B. 🌱 ⭐ 🔥 🏅 🏆 👑. Leer = Standard.",
    en: "One badge per level, separated by spaces, e.g. 🌱 ⭐ 🔥 🏅 🏆 👑. Empty = default.",
  },
  important: {
    de: "Alle Aufgaben dieser Liste gelten in der Eisenhower-Ansicht als wichtig.",
    en: "Every task of this list counts as important in the Eisenhower view.",
  },
  match: {
    de: "Ein Text im Titel oder mehrere mit | getrennt, z. B. gieß|blumen; Groß-/Kleinschreibung egal. Leer = alle Aufgaben.",
    en: "Text in the title, or several separated by |, e.g. water|plants; case doesn't matter. Empty = all tasks.",
  },
  state: {
    de: "Zustand der Entität, z. B. rainy. Mehrere mit Komma = einer davon.",
    en: "State of the entity, e.g. rainy. Several with commas = any of them.",
  },
  label: {
    de: "Kurzer Hinweis auf der Kachel, z. B. „Morgen Abfuhr!“ (bei Hervorheben/Dringend).",
    en: "Short note on the tile, e.g. “Bins tomorrow!” (with highlight/urgent).",
  },
  on: {
    de: "Alles geschafft = wenn eine Person alles erledigt hat; Aufgabe = bei jeder Aufgabe; Belohnung = beim Einlösen. Gefeiert wird auf dem Bildschirm, auf dem abgehakt wurde. In Texten stehen {name} und {task} für Person und Aufgabe.",
    en: "All done = when a person finished everything; task = on every task; reward = when redeeming. It runs on the screen where the task was checked off. In texts, {name} and {task} stand for person and task.",
  },
  actions: {
    de: "Laufen nacheinander: Aktionen, Szenen, Verzögerungen und Bedingungen (Zustand, Zahlenwert, Zeit, und/oder/nicht). Geräte-Aktionen, Auswahl & Co. werden übersprungen – dafür ein Skript aufrufen.",
    en: "Run one after another: actions, scenes, delays and conditions (state, numeric, time, and/or/not). Device actions, choose & co. are skipped – call a script for those.",
  },
  person: {
    de: "Optional: person.* liefert Avatarbild & Anzeigename.",
    en: "Optional: person.* provides the avatar picture & display name.",
  },
  lists: {
    de: "Eine oder mehrere todo.*-Listen, die zu dieser Person gehören.",
    en: "One or more todo.* lists that belong to this person.",
  },
  points_entity: {
    de: "input_number, das die bereits eingelösten Punkte dieser Person speichert (Guthaben = verdient − eingelöst).",
    en: "input_number storing this person's already-redeemed points (balance = earned − spent).",
  },
};

/** Helpers of the per-list form: it starts from the card's settings. */
const LIST_HELPERS: Record<string, Bi> = {
  hide_undated: {
    de: "Wie die Karte, bis du es hier umstellst.",
    en: "Like the card until you change it here.",
  },
  show_within: {
    de: "Wie die Karte, bis du es hier änderst. 0 = nur heute. Leer = alle, auch wenn die Karte begrenzt.",
    en: "Like the card until you change it here. 0 = today only. Empty = all, even if the card limits.",
  },
};

export class FamilyTaskCardEditor extends LitElement implements LovelaceCardEditor {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @state() private _config!: FamilyTaskConfig;

  public setConfig(config: FamilyTaskConfig): void {
    this._config = config;
  }

  /** Text as typed into fields that hold a list ("🌱 ⭐ ", "rainy, "). */
  private _drafts: Record<string, string> = {};

  /**
   * What such a field shows: the typed text while it still means the stored
   * value (so a space or comma at the end survives), else the stored value.
   */
  private _draft(
    key: string,
    stored: string | string[] | undefined,
    split: (s: string) => string[],
    sep: string,
  ): string {
    const list = asList(stored);
    const typed = this._drafts[key];
    if (typed !== undefined && split(typed).join("\n") === list.join("\n")) return typed;
    return list.join(sep);
  }

  private get _persons(): PersonConfig[] {
    return Array.isArray(this._config.persons) ? this._config.persons : [];
  }

  /** Settings data with shopping_lists normalized and defaults reflected. */
  private get _settingsData(): Record<string, unknown> {
    const s = this._config.shopping_lists;
    const shopping_lists = Array.isArray(s) ? s : s ? [s] : [];
    // These default to on -> show the toggles on unless explicitly off.
    const highlight_overdue = this._config.highlight_overdue !== false;
    const allow_add = this._config.allow_add !== false;
    const r = this._config.rotation_lists;
    const rotation_lists = Array.isArray(r) ? r : r ? [r] : [];
    const rotation_period = this._config.rotation_period ?? "week";
    const rotation_reset = this._config.rotation_reset !== false;
    const level_emojis = this._draft("level_emojis", this._config.level_emojis, splitBadges, " ");
    // Appearance sliders default to 100 % so they start centered, not at min.
    const scale = this._config.scale ?? 100;
    const font_scale = this._config.font_scale ?? 100;
    const avatar_scale = this._config.avatar_scale ?? 100;
    return {
      ...this._config,
      shopping_lists,
      highlight_overdue,
      allow_add,
      scale,
      font_scale,
      avatar_scale,
      rotation_lists,
      rotation_period,
      rotation_reset,
      level_emojis, // shown as text, stored as a list
    };
  }

  private get _lang(): Lang {
    return langOf(this.hass);
  }

  /** One collapsible section of the settings form; values stay flat. */
  private _section(name: string, icon: string, schema: unknown[], expanded = false) {
    return {
      type: "expandable",
      name: "",
      title: SECTIONS[name]?.[this._lang] ?? name,
      icon,
      flatten: true,
      expanded,
      schema,
    };
  }

  /** Settings schema in sections; select options are localized here. */
  private _schema() {
    const c = this._config;
    return [
      this._section(
        "general",
        "mdi:card-text-outline",
        [
          { name: "title", selector: TEXT },
          { name: "theme", selector: this._select(THEME_VALUES, (v) => `theme_${v}`) },
        ],
        true,
      ),
      this._section("mode", "mdi:view-dashboard-variant-outline", [
        { name: "kid_mode", selector: BOOL },
        { name: "eisenhower", selector: BOOL },
        ...(c.eisenhower ? [{ name: "urgent_within", selector: num(0, 60) }] : []),
        { name: "kiosk", selector: BOOL },
        ...(c.kiosk ? [{ name: "auto_return", selector: num(0, 3600, 5) }] : []),
        { name: "night_start", selector: { time: {} } },
        { name: "night_end", selector: { time: {} } },
        ...(c.night_start
          ? [
              {
                name: "night_wake_entity",
                selector: {
                  entity: {
                    filter: [{ domain: "binary_sensor" }, { domain: "input_boolean" }],
                    multiple: true,
                  },
                },
              },
            ]
          : []),
        {
          name: "active_person_entity",
          selector: {
            entity: {
              filter: [{ domain: "input_select" }, { domain: "input_text" }, { domain: "sensor" }],
            },
          },
        },
      ]),
      this._section("tasks", "mdi:format-list-checks", [
        { name: "show_completed", selector: BOOL },
        { name: "allow_add", selector: BOOL },
        { name: "title_tags", selector: BOOL },
        { name: "private_patterns", selector: { text: { multiple: true } } },
        { name: "hide_empty", selector: BOOL },
        { name: "highlight_overdue", selector: BOOL },
        { name: "sort", selector: this._select(SORT_VALUES, (v) => `sort_${v}`) },
        { name: "due_soon", selector: num(0, 60) },
        { name: "group_by_due", selector: BOOL },
        { name: "hide_undated", selector: BOOL },
        { name: "show_within", selector: num(0, 365) },
      ]),
      this._section("rotation", "mdi:rotate-3d-variant", [
        { name: "rotation", selector: BOOL },
        ...(c.rotation ? this._rotationSchema() : []),
      ]),
      this._section("points", "mdi:star-circle-outline", [
        { name: "points_per_task", selector: num(0, 1000) },
        { name: "goal", selector: num(0, 100000) },
        { name: "level_size", selector: num(0, 100000, 10) },
        { name: "level_emojis", selector: TEXT },
        { name: "show_leaderboard", selector: BOOL },
        ...(c.show_leaderboard
          ? [
              {
                name: "leaderboard_period",
                selector: this._select(LEADERBOARD_PERIODS, (v) =>
                  v === "all" ? "lb_all" : `lb_${v}`,
                ),
              },
            ]
          : []),
        { name: "show_fairness", selector: BOOL },
        ...(c.show_fairness
          ? [
              {
                name: "fairness_period",
                selector: this._select(FAIRNESS_PERIODS, (v) => `lb_${v}`),
              },
            ]
          : []),
        { name: "show_streak", selector: BOOL },
        { name: "points_backend", selector: BOOL },
        ...(c.points_backend ? [{ name: "reward_approval", selector: BOOL }] : []),
      ]),
      this._section("shopping", "mdi:cart-outline", [
        { name: "shopping_lists", selector: pick("todo", true) },
        { name: "shopping_points", selector: num(0, 100000) },
        { name: "bring_deeplink", selector: TEXT },
      ]),
      this._section("look", "mdi:palette-outline", [
        { name: "style", selector: this._select(STYLE_VALUES, (v) => `style_${v}`) },
        { name: "ha_theme", selector: { theme: {} } },
        { name: "scale", selector: pct(50, 200) },
        { name: "font_scale", selector: pct(70, 200) },
        { name: "avatar_scale", selector: pct(50, 250) },
      ]),
    ];
  }

  /** A choice of fixed values with localized labels (a dropdown by default). */
  private _select(
    values: readonly string[],
    key: (v: string) => string,
    look: Record<string, unknown> = { mode: "dropdown" },
  ) {
    return {
      select: { ...look, options: values.map((v) => ({ value: v, label: t(this.hass, key(v)) })) },
    };
  }

  /** Rotation settings, shown only while the switch is on. */
  private _rotationSchema() {
    const persons = this._persons.map((p, i) => ({
      value: p.name || p.person || `${i + 1}`,
      label: p.name || p.person || `${t(this.hass, "person_fallback")} ${i + 1}`,
    }));
    return [
      { name: "rotation_lists", selector: pick("todo", true) },
      { name: "rotation_period", selector: this._select(ROTATION_PERIODS, (v) => `rot_${v}`) },
      {
        name: "rotation_persons",
        selector: { select: { multiple: true, mode: "list", options: persons } },
      },
      { name: "rotation_reset", selector: BOOL },
      { name: "chore_swap", selector: BOOL },
      { name: "catch_up", selector: BOOL },
    ];
  }

  private _emit(config: FamilyTaskConfig): void {
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config } }));
  }

  private _label = (s: { name: string }): string => LABELS[s.name]?.[this._lang] ?? s.name;
  private _helper = (s: { name: string }): string | undefined => HELPERS[s.name]?.[this._lang];
  private _listHelper = (s: { name: string }): string | undefined =>
    (LIST_HELPERS[s.name] ?? HELPERS[s.name])?.[this._lang];

  private _settingsChanged(ev: CustomEvent): void {
    ev.stopPropagation();
    const raw = ev.detail.value as Record<string, unknown>;
    const next = { ...raw } as FamilyTaskConfig;
    // Drop empty optional fields so the YAML stays tidy.
    if (!next.title) delete next.title;
    if (!next.goal) delete next.goal;
    if (!next.show_completed) delete next.show_completed;
    if (!next.kid_mode) delete next.kid_mode;
    if (!next.eisenhower) delete next.eisenhower;
    // 0 means something here (never / no points), so only drop an empty field
    if (!isNum(next.urgent_within)) delete next.urgent_within;
    if (!isNum(next.points_per_task)) delete next.points_per_task;
    if (!isNum(next.level_size)) delete next.level_size;
    if (!isNum(next.shopping_points)) delete next.shopping_points;
    if (!next.bring_deeplink) delete next.bring_deeplink;
    // a PIN may be the number 0 ("0000" in YAML)
    if (next.parent_pin === undefined || next.parent_pin === null || next.parent_pin === "")
      delete next.parent_pin;
    if (!next.points_backend) delete next.points_backend;
    if (!next.reward_approval) delete next.reward_approval;
    if (!next.show_leaderboard) delete next.show_leaderboard;
    if (!next.leaderboard_period || next.leaderboard_period === "all")
      delete next.leaderboard_period;
    if (!next.show_fairness) delete next.show_fairness;
    if (!next.fairness_period || next.fairness_period === "week") delete next.fairness_period;
    if (!next.show_streak) delete next.show_streak;
    if (!next.hide_empty) delete next.hide_empty;
    if (!next.title_tags) delete next.title_tags;
    if (!next.private_patterns?.length) delete next.private_patterns;
    if (!next.night_start) delete next.night_start;
    if (!next.night_end) delete next.night_end;
    if (
      !(Array.isArray(next.night_wake_entity)
        ? next.night_wake_entity.length
        : next.night_wake_entity)
    )
      delete next.night_wake_entity;
    if (!next.due_soon) delete next.due_soon;
    if (!next.group_by_due) delete next.group_by_due;
    if (!next.hide_undated) delete next.hide_undated;
    // 0 is meaningful ("only today and overdue"), so only drop an empty field
    if (!isNum(next.show_within)) delete next.show_within;
    if (!next.sort || next.sort === "manual") delete next.sort;
    if (!next.theme || next.theme === "auto") delete next.theme;
    if (!next.style || next.style === "classic") delete next.style;
    if (!next.ha_theme?.trim()) delete next.ha_theme;
    if (!next.active_person_entity) delete next.active_person_entity;
    if (!next.kiosk) delete next.kiosk;
    if (!isNum(next.auto_return)) delete next.auto_return; // 0 = never
    // Appearance: 100 % is the default look -> store only a real deviation.
    if (!next.scale || next.scale === 100) delete next.scale;
    if (!next.font_scale || next.font_scale === 100) delete next.font_scale;
    if (!next.avatar_scale || next.avatar_scale === 100) delete next.avatar_scale;
    // Rotation: switching it off keeps the settings, so switching back on restores them.
    if (!next.rotation) delete next.rotation;
    if (!next.rotation_period || next.rotation_period === "week") delete next.rotation_period;
    if (!next.rotation_persons?.length) delete next.rotation_persons;
    if (next.rotation_reset !== false) delete next.rotation_reset;
    if (!next.chore_swap) delete next.chore_swap;
    if (!next.catch_up) delete next.catch_up;
    if (Array.isArray(next.rotation_lists)) {
      if (next.rotation_lists.length === 0) delete next.rotation_lists;
      else if (next.rotation_lists.length === 1) next.rotation_lists = next.rotation_lists[0];
    }
    // Level badges: typed as "🌱 ⭐ 🔥" (spaces or commas), stored as a list.
    const typed = String((next as { level_emojis?: unknown }).level_emojis ?? "");
    this._drafts.level_emojis = typed;
    const emojis = splitBadges(typed);
    if (emojis.length) next.level_emojis = emojis;
    else delete next.level_emojis;
    // Defaults are on: store only the explicit "off"; drop the redundant "on".
    if (next.highlight_overdue) delete next.highlight_overdue;
    if (next.allow_add) delete next.allow_add;
    if (Array.isArray(next.shopping_lists)) {
      if (next.shopping_lists.length === 0) delete next.shopping_lists;
      else if (next.shopping_lists.length === 1) next.shopping_lists = next.shopping_lists[0];
    }
    // A field the tidy-up removed (switched off, emptied, back to default) must
    // leave the config too – merging alone would bring the old value back.
    const merged = { ...this._config, ...next, persons: this._persons } as Record<string, unknown>;
    for (const key of Object.keys(raw)) if (!(key in next)) delete merged[key];
    this._emit(merged as unknown as FamilyTaskConfig);
  }

  /** The person form; the fair-share and rotation fields only where they apply. */
  private _personSchema() {
    const c = this._config;
    return [
      ...PERSON_SCHEMA,
      ...(c?.show_fairness ? [{ name: "share", selector: num(0, 100) }] : []),
      ...(c?.rotation ? [{ name: "away_entity", selector: AWAY_PICK }] : []),
    ];
  }

  private _personChanged(idx: number, ev: CustomEvent): void {
    ev.stopPropagation();
    const value = { ...ev.detail.value } as PersonConfig;
    if (!value.color) delete value.color;
    if (!value.goal) delete value.goal;
    if (!value.points_entity) delete value.points_entity;
    if (!isNum(value.share)) delete value.share; // 0 % is a real agreement
    if (!value.away_entity) delete value.away_entity;
    // The picker only knows entity ids: keep per-list settings ({ entity, … })
    // for lists that are still picked.
    if (Array.isArray(value.lists)) {
      const before = listRefs(this._persons[idx] ?? {}).filter(
        (r): r is Exclude<ListRef, string> => typeof r === "object",
      );
      const lists: ListRef[] = (value.lists as string[]).map(
        (e) => before.find((r) => r.entity === e) ?? e,
      );
      // Collapse a single plain list back to a string for tidy YAML.
      if (lists.length === 0) delete value.lists;
      else value.lists = lists.length === 1 && typeof lists[0] === "string" ? lists[0] : lists;
    }
    const persons = this._persons.map((p, i) => (i === idx ? value : p));
    this._emit({ ...this._config, persons });
  }

  /** Normalize a person's lists to entity ids for the multi-entity picker. */
  private _personData(p: PersonConfig): PersonConfig {
    return { ...p, lists: listsOf(p) };
  }

  private _setPersonColor(idx: number, color?: string): void {
    const persons = this._persons.map((p, i) => {
      if (i !== idx) return p;
      const next = { ...p };
      if (color) next.color = color;
      else delete next.color;
      return next;
    });
    this._emit({ ...this._config, persons });
  }

  private _addPerson(): void {
    const persons = [...this._persons, { name: "", person: "", lists: "" }];
    this._emit({ ...this._config, persons });
  }

  private _removePerson(idx: number): void {
    const persons = this._persons.filter((_, i) => i !== idx);
    this._emit({ ...this._config, persons });
  }

  private _movePerson(idx: number, delta: number): void {
    const persons = [...this._persons];
    const target = idx + delta;
    if (target < 0 || target >= persons.length) return;
    [persons[idx], persons[target]] = [persons[target], persons[idx]];
    this._emit({ ...this._config, persons });
  }

  /** Seed a row per person.* entity that isn't configured yet (lists stay empty). */
  private _autoDetect(): void {
    const known = new Set(this._persons.map((p) => p.person).filter(Boolean));
    const detected = Object.keys(this.hass.states)
      .filter((e) => e.startsWith("person."))
      .filter((e) => !known.has(e))
      .map((e) => ({
        name: (this.hass.states[e].attributes?.friendly_name as string) || "",
        person: e,
        lists: "",
      }));
    if (detected.length === 0) return;
    const base = this._persons.filter((p) => p.name || p.person || listRefs(p).length > 0);
    this._emit({ ...this._config, persons: [...base, ...detected] });
  }

  private _personColor(p: PersonConfig, idx: number): string {
    return p.color || PALETTE[idx % PALETTE.length];
  }

  /* ---- rewards ---------------------------------------------------- */

  private get _rewardList(): Reward[] {
    return Array.isArray(this._config.rewards) ? this._config.rewards : [];
  }

  private _setRewards(rewards: Reward[]): void {
    const next = { ...this._config };
    if (rewards.length) next.rewards = rewards;
    else delete next.rewards;
    this._emit(next);
  }

  private _rewardChanged(idx: number, ev: CustomEvent): void {
    ev.stopPropagation();
    const v = ev.detail.value as Partial<Reward>;
    const reward: Reward = { name: String(v.name ?? ""), cost: Number(v.cost) || 0 };
    if (v.emoji) reward.emoji = String(v.emoji);
    this._setRewards(this._rewardList.map((r, i) => (i === idx ? reward : r)));
  }

  private _addReward(): void {
    this._setRewards([...this._rewardList, { name: "", cost: 50, emoji: "🎁" }]);
  }

  private _removeReward(idx: number): void {
    this._setRewards(this._rewardList.filter((_, i) => i !== idx));
  }

  private _pinChanged(ev: CustomEvent): void {
    ev.stopPropagation();
    const pin = (ev.detail.value as { parent_pin?: string }).parent_pin;
    const next = { ...this._config };
    if (pin) next.parent_pin = pin;
    else delete next.parent_pin;
    this._emit(next);
  }

  /* ---- context rules ---------------------------------------------- */

  private get _rules(): ContextRule[] {
    return Array.isArray(this._config.context_rules) ? this._config.context_rules : [];
  }

  private _ruleSchema() {
    return [
      { name: "match", selector: TEXT },
      { name: "entity", selector: { entity: {} } },
      { name: "state", selector: TEXT },
      { name: "effect", selector: this._select(EFFECTS, (v) => `effect_${v}`) },
      { name: "label", selector: TEXT },
      { name: "invert", selector: BOOL },
    ];
  }

  /** A rule as the form shows it: several states as "a, b". */
  private _ruleData(r: ContextRule, idx: number) {
    return { ...r, state: this._draft(`rule${idx}`, r.state, splitStates, ", ") };
  }

  private _setRules(rules: ContextRule[]): void {
    const next = { ...this._config };
    if (rules.length) next.context_rules = rules;
    else delete next.context_rules;
    this._emit(next);
  }

  private _ruleChanged(idx: number, ev: CustomEvent): void {
    ev.stopPropagation();
    // Merge into the old rule: options the form doesn't show (lists, above,
    // below) stay as they are in YAML.
    const rule = { ...this._rules[idx], ...ev.detail.value } as ContextRule & { state?: unknown };
    const typed = String(rule.state ?? "");
    this._drafts[`rule${idx}`] = typed;
    const states = splitStates(typed);
    if (states.length === 0) delete rule.state;
    else rule.state = states.length === 1 ? states[0] : states;
    if (!rule.match) delete rule.match;
    if (!rule.label) delete rule.label;
    if (!rule.invert) delete rule.invert;
    this._setRules(this._rules.map((r, i) => (i === idx ? rule : r)));
  }

  private _addRule(): void {
    this._setRules([...this._rules, { entity: "", effect: "highlight" }]);
  }

  private _removeRule(idx: number): void {
    this._setRules(this._rules.filter((_, i) => i !== idx));
  }

  /* ---- celebrate actions ------------------------------------------ */

  private _celebrateSchema() {
    return [
      {
        name: "on",
        selector: this._select(CELEBRATE_ON, (v) => `on_${v}`, { multiple: true, mode: "list" }),
      },
      // Home Assistant's own action editor (light, sound, TTS, push …)
      { name: "actions", selector: { action: {} } },
    ];
  }

  private _celebrateData() {
    const c = this._config.celebrate;
    const on = c?.on ? (Array.isArray(c.on) ? c.on : [c.on]) : ["all_done"];
    return { on, actions: c?.actions ?? [] };
  }

  private _celebrateChanged(ev: CustomEvent): void {
    ev.stopPropagation();
    const v = ev.detail.value as { on?: string[]; actions?: unknown };
    const actions = (
      Array.isArray(v.actions) ? v.actions : v.actions ? [v.actions] : []
    ) as CelebrateConfig["actions"];
    const on = (Array.isArray(v.on) ? v.on : []) as NonNullable<CelebrateConfig["on"]>[];
    const next = { ...this._config };
    const celebrate: CelebrateConfig = { actions };
    // "all done" alone is the default and needs no line in the YAML
    if (on.length && !(on.length === 1 && on[0] === "all_done")) {
      celebrate.on = (on.length === 1 ? on[0] : on) as CelebrateConfig["on"];
    }
    // Without actions there is nothing to store – unless a moment was picked
    // first, which must stay while the actions are added.
    if (actions.length === 0 && !celebrate.on) delete next.celebrate;
    else next.celebrate = celebrate;
    this._emit(next);
  }

  /* ---- per-list settings ------------------------------------------ */

  /** The card's "only due within" in days, or -1 for every task. */
  private get _cardWithin(): number {
    const w = this._config.show_within;
    return isNum(w) && w >= 0 ? w : -1;
  }

  /** A list's settings as they apply: its own, else the card's. */
  private _listData(ref: ListRef) {
    const own: Partial<Exclude<ListRef, string>> = typeof ref === "string" ? {} : ref;
    const within = isNum(own.show_within) ? own.show_within : this._cardWithin;
    return {
      important: own.important ?? false,
      hide_undated: own.hide_undated ?? this._config.hide_undated ?? false,
      show_within: within >= 0 ? within : undefined, // empty = every task
    };
  }

  /**
   * Store a list as { entity, … } while it differs from the card, else as a
   * plain id that follows the card.
   */
  private _listSettingsChanged(idx: number, entity: string, ev: CustomEvent): void {
    ev.stopPropagation();
    const v = ev.detail.value as {
      important?: boolean;
      hide_undated?: boolean;
      show_within?: number;
    };
    const settings: Record<string, unknown> = {};
    if (v.important) settings.important = true;
    if (!!v.hide_undated !== !!this._config.hide_undated) settings.hide_undated = !!v.hide_undated;
    // An emptied field shows every task, even when the card limits: -1.
    const within = isNum(v.show_within) && v.show_within >= 0 ? v.show_within : -1;
    if (within !== this._cardWithin) settings.show_within = within;
    const persons = this._persons.map((p, i) => {
      if (i !== idx) return p;
      const lists: ListRef[] = listRefs(p).map((r) =>
        entityOf(r) === entity
          ? Object.keys(settings).length
            ? ({ entity, ...settings } as ListRef)
            : entity
          : r,
      );
      return { ...p, lists: lists.length === 1 && typeof lists[0] === "string" ? lists[0] : lists };
    });
    this._emit({ ...this._config, persons });
  }

  private _listName(entity: string): string {
    return (this.hass.states[entity]?.attributes?.friendly_name as string) || entity;
  }

  protected render() {
    if (!this._config || !this.hass) return nothing;

    return html`
      <div class="editor">
        <ha-form
          .hass=${this.hass}
          .data=${this._settingsData}
          .schema=${this._schema()}
          .computeLabel=${this._label}
          .computeHelper=${this._helper}
          @value-changed=${this._settingsChanged}
        ></ha-form>

        ${this._panel(
          "rewards",
          html`
            <ha-form
              .hass=${this.hass}
              .data=${{ parent_pin: this._config.parent_pin ?? "" }}
              .schema=${PIN_SCHEMA}
              .computeLabel=${this._label}
              .computeHelper=${this._helper}
              @value-changed=${this._pinChanged}
            ></ha-form>
            ${this._rewardList.map(
              (r, idx) => html`
                <div class="row">
                  <ha-form
                    .hass=${this.hass}
                    .data=${r}
                    .schema=${REWARD_SCHEMA}
                    .computeLabel=${this._label}
                    @value-changed=${(e: CustomEvent) => this._rewardChanged(idx, e)}
                  ></ha-form>
                  ${this._removeButton(() => this._removeReward(idx))}
                </div>
              `,
            )}
            <button class="add" @click=${this._addReward}>${t(this.hass, "add_reward")}</button>
          `,
        )}
        ${this._panel(
          "rules",
          html`
            ${this._rules.map(
              (r, idx) => html`
                <div class="row">
                  <ha-form
                    .hass=${this.hass}
                    .data=${this._ruleData(r, idx)}
                    .schema=${this._ruleSchema()}
                    .computeLabel=${this._label}
                    .computeHelper=${this._helper}
                    @value-changed=${(e: CustomEvent) => this._ruleChanged(idx, e)}
                  ></ha-form>
                  ${this._removeButton(() => this._removeRule(idx))}
                </div>
              `,
            )}
            <button class="add" @click=${this._addRule}>${t(this.hass, "add_rule")}</button>
          `,
        )}
        ${this._panel(
          "celebrate",
          html`<ha-form
            .hass=${this.hass}
            .data=${this._celebrateData()}
            .schema=${this._celebrateSchema()}
            .computeLabel=${this._label}
            .computeHelper=${this._helper}
            @value-changed=${this._celebrateChanged}
          ></ha-form>`,
        )}

        <div class="section">
          <div class="section-head">
            <span>${t(this.hass, "persons")}</span>
            <button
              class="link"
              @click=${this._autoDetect}
              title=${t(this.hass, "detect_persons_hint")}
            >
              ${t(this.hass, "detect_persons")}
            </button>
          </div>

          ${this._persons.map((p, idx) => this._personRow(p, idx))}
          ${
            this._persons.length === 0
              ? html`<div class="empty">${t(this.hass, "no_persons")}</div>`
              : nothing
          }

          <button class="add" @click=${this._addPerson}>${t(this.hass, "add_person")}</button>
        </div>
      </div>
    `;
  }

  /** A collapsible panel in the style of the settings sections. */
  private _panel(name: string, body: unknown) {
    return html`<ha-expansion-panel outlined .header=${SECTIONS[name][this._lang]}
      >${body}</ha-expansion-panel
    >`;
  }

  private _removeButton(onClick: () => void) {
    return html`<ha-icon-button
      .path=${"M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"}
      title=${t(this.hass, "remove")}
      @click=${onClick}
    ></ha-icon-button>`;
  }

  private _personRow(p: PersonConfig, idx: number) {
    const color = this._personColor(p, idx);
    const title = p.name || p.person || `${t(this.hass, "person_fallback")} ${idx + 1}`;
    return html`
      <div class="person">
        <div class="person-head">
          <span class="dot" style="background:${color}"></span>
          <span class="ptitle">${title}</span>
          <span class="spacer"></span>
          <ha-icon-button
            .path=${"M7,15L12,10L17,15H7Z"}
            title=${t(this.hass, "move_up")}
            .disabled=${idx === 0}
            @click=${() => this._movePerson(idx, -1)}
          ></ha-icon-button>
          <ha-icon-button
            .path=${"M7,10L12,15L17,10H7Z"}
            title=${t(this.hass, "move_down")}
            .disabled=${idx === this._persons.length - 1}
            @click=${() => this._movePerson(idx, 1)}
          ></ha-icon-button>
          ${this._removeButton(() => this._removePerson(idx))}
        </div>

        <ha-form
          .hass=${this.hass}
          .data=${this._personData(p)}
          .schema=${this._personSchema()}
          .computeLabel=${this._label}
          .computeHelper=${this._helper}
          @value-changed=${(e: CustomEvent) => this._personChanged(idx, e)}
        ></ha-form>

        ${
          listRefs(p).length
            ? html`<ha-expansion-panel
                outlined
                .header=${SECTIONS.list_settings[this._lang]}
                class="lists"
              >
                ${listRefs(p).map((ref) => {
                  const entity = entityOf(ref);
                  return html`
                    <div class="list-name">${this._listName(entity)}</div>
                    <ha-form
                      .hass=${this.hass}
                      .data=${this._listData(ref)}
                      .schema=${LIST_SCHEMA}
                      .computeLabel=${this._label}
                      .computeHelper=${this._listHelper}
                      @value-changed=${(e: CustomEvent) => this._listSettingsChanged(idx, entity, e)}
                    ></ha-form>
                  `;
                })}
              </ha-expansion-panel>`
            : nothing
        }

        <div class="colors">
          <span class="colors-label">${t(this.hass, "color")}</span>
          ${PALETTE.map(
            (c) => html`
              <button
                class="swatch ${p.color === c ? "active" : ""}"
                style="background:${c}"
                title=${c}
                @click=${() => this._setPersonColor(idx, c)}
              ></button>
            `,
          )}
          <button
            class="swatch auto ${!p.color ? "active" : ""}"
            title=${t(this.hass, "color_auto")}
            @click=${() => this._setPersonColor(idx, undefined)}
          >
            A
          </button>
        </div>
      </div>
    `;
  }

  static styles = css`
    .editor {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-weight: 600;
      margin-bottom: 8px;
    }
    .link {
      background: none;
      border: none;
      color: var(--primary-color);
      cursor: pointer;
      font: inherit;
      padding: 0;
    }
    .person {
      border: 1px solid var(--divider-color);
      border-radius: 12px;
      padding: 10px 12px;
      margin-bottom: 10px;
    }
    .person-head {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
    }
    .dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      flex: none;
    }
    .ptitle {
      font-weight: 600;
    }
    .spacer {
      flex: 1 1 auto;
    }
    .colors {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
    }
    .colors-label {
      font-size: 0.85em;
      color: var(--secondary-text-color);
      margin-right: 4px;
    }
    .swatch {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      border: 2px solid transparent;
      cursor: pointer;
      padding: 0;
    }
    .swatch.active {
      border-color: var(--primary-text-color);
    }
    .swatch.auto {
      background: var(--secondary-background-color);
      color: var(--primary-text-color);
      font-size: 11px;
      font-weight: 700;
      border-radius: 6px;
    }
    .add {
      width: 100%;
      padding: 10px;
      border-radius: 10px;
      border: 1px dashed var(--divider-color);
      background: none;
      color: var(--primary-color);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .row {
      display: flex;
      align-items: flex-start;
      gap: 4px;
      border-bottom: 1px solid var(--divider-color);
      padding: 8px 0;
    }
    .row ha-form {
      flex: 1 1 auto;
    }
    ha-expansion-panel {
      --expansion-panel-content-padding: 0 12px 12px;
    }
    .lists {
      margin-top: 8px;
    }
    .list-name {
      font-weight: 600;
      margin: 10px 0 4px;
    }
    .empty {
      color: var(--secondary-text-color);
      font-size: 0.9em;
      padding: 6px 2px 10px;
    }
  `;
}

if (!customElements.get("family-task-card-editor")) {
  customElements.define("family-task-card-editor", FamilyTaskCardEditor);
}
