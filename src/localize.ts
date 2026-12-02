import type { HomeAssistant } from "custom-card-helpers";

/**
 * Tiny localization layer (English default, German for German interfaces). The
 * card is used across families in different languages; strings are picked from
 * the running Home Assistant UI language. Add a key here and reference it via
 * `t(hass, key)`.
 */

export type Lang = "de" | "en";

type Entry = { de: string; en: string };

const STRINGS: Record<string, Entry> = {
  subtitle: { de: "Familien-Aufgaben", en: "Family tasks" },
  open: { de: "offen", en: "open" },
  all: { de: "Alle", en: "All" },
  show_whom: { de: "Wen zeigen", en: "Show whom" },
  points: { de: "Punkte", en: "points" },
  all_done_board: { de: "Alles erledigt 🎉", en: "All done 🎉" },
  all_done_kid: { de: "Alles geschafft!", en: "All done!" },
  shopping: { de: "Einkauf", en: "Shopping" },
  items: { de: "Artikel", en: "items" },
  open_app: { de: "Öffnen", en: "Open" },
  open_in_bring: { de: "In Bring! öffnen", en: "Open in Bring!" },
  today: { de: "heute", en: "today" },
  overdue: { de: "Überfällig", en: "Overdue" },
  due_soon: { de: "Bald fällig", en: "Due soon" },
  no_toggle: {
    de: "Diese Liste unterstützt kein Abhaken",
    en: "This list can't be checked off",
  },
  add_task: { de: "Aufgabe hinzufügen…", en: "Add task…" },
  private: { de: "Privat", en: "Private" },
  rewards: { de: "Belohnungen", en: "Rewards" },
  balance: { de: "Guthaben", en: "Balance" },
  no_wallet_1: { de: "Kein Guthaben-Helfer (", en: "No points helper (" },
  no_wallet_2: {
    de: ") gesetzt – Einlösen ist deaktiviert.",
    en: ") set — redeeming is disabled.",
  },
  redeem: { de: "Einlösen", en: "Redeem" },
  request: { de: "Anfragen", en: "Request" },
  waiting: { de: "wartet auf Freigabe", en: "waiting for approval" },
  approve: { de: "Freigeben", en: "Approve" },
  deny: { de: "Ablehnen", en: "Deny" },
  parent_pin: { de: "Eltern-PIN:", en: "Parent PIN:" },
  cancel: { de: "Abbrechen", en: "Cancel" },
  wrong_pin: { de: "Falsche PIN", en: "Wrong PIN" },
  leaderboard: { de: "🏆 Rangliste", en: "🏆 Leaderboard" },
  lb_week: { de: "diese Woche", en: "this week" },
  lb_month: { de: "diesen Monat", en: "this month" },
  lb_all: { de: "Gesamt", en: "All time" },
  fairness: { de: "⚖️ Fairness", en: "⚖️ Fair share" },
  fair_target: { de: "Soll", en: "target" },
  fair_ok: { de: "wie vereinbart", en: "as agreed" },
  fair_more: { de: "mehr als vereinbart", en: "more than agreed" },
  fair_less: { de: "weniger als vereinbart", en: "less than agreed" },
  fair_none: { de: "Noch nichts erledigt", en: "Nothing done yet" },
  streak_title: { de: "{n} Tage am Stück", en: "{n} days in a row" },
  level: { de: "Level", en: "Level" },
  to_next: { de: "zum nächsten", en: "to next" },
  goal: { de: "Ziel", en: "Goal" },
  // editor
  persons: { de: "Personen", en: "Persons" },
  detect_persons: { de: "Personen erkennen", en: "Detect persons" },
  detect_persons_hint: {
    de: "person.*-Entitäten übernehmen",
    en: "Import person.* entities",
  },
  no_persons: { de: "Noch keine Person. Füge eine hinzu.", en: "No person yet. Add one." },
  add_person: { de: "+ Person hinzufügen", en: "+ Add person" },
  color: { de: "Farbe", en: "Color" },
  color_auto: { de: "Automatisch (Palette)", en: "Automatic (palette)" },
  move_up: { de: "Nach oben", en: "Move up" },
  move_down: { de: "Nach unten", en: "Move down" },
  remove: { de: "Entfernen", en: "Remove" },
  person_fallback: { de: "Person", en: "Person" },
  sort_manual: { de: "Manuell", en: "Manual" },
  sort_due: { de: "Nach Fälligkeit", en: "By due date" },
  sort_alpha: { de: "Alphabetisch", en: "Alphabetical" },
  theme_auto: { de: "Automatisch (HA-Theme)", en: "Automatic (HA theme)" },
  theme_dark: { de: "Dunkel", en: "Dark" },
  theme_light: { de: "Hell", en: "Light" },
  style_classic: { de: "Klassisch", en: "Classic" },
  style_clean: { de: "Klar", en: "Clean" },
  who_is_it: { de: "Wer ist dran?", en: "Who's there?" },
  add_reward: { de: "+ Belohnung hinzufügen", en: "+ Add reward" },
  add_rule: { de: "+ Regel hinzufügen", en: "+ Add rule" },
  effect_highlight: { de: "Hervorheben", en: "Highlight" },
  effect_urgent: { de: "Dringend", en: "Urgent" },
  effect_hide: { de: "Ausblenden", en: "Hide" },
  on_all_done: { de: "Alles geschafft", en: "All done" },
  on_task: { de: "Jede Aufgabe", en: "Every task" },
  on_reward: { de: "Belohnung eingelöst", en: "Reward redeemed" },
  matrix_sub: { de: "Wichtig × dringend", en: "Important × urgent" },
  quad_do: { de: "🔴 Jetzt erledigen", en: "🔴 Do now" },
  quad_do_hint: { de: "wichtig & dringend", en: "important & urgent" },
  quad_plan: { de: "🗓 Einplanen", en: "🗓 Schedule" },
  quad_plan_hint: { de: "wichtig, nicht dringend", en: "important, not urgent" },
  quad_delegate: { de: "👥 Delegieren", en: "👥 Delegate" },
  quad_delegate_hint: { de: "dringend, nicht wichtig", en: "urgent, not important" },
  quad_later: { de: "💤 Später", en: "💤 Later" },
  quad_later_hint: { de: "weder dringend noch wichtig", en: "neither urgent nor important" },
  grp_overdue: { de: "🔴 Überfällig", en: "🔴 Overdue" },
  grp_today: { de: "📌 Heute", en: "📌 Today" },
  grp_soon: { de: "📅 Bald", en: "📅 Soon" },
  grp_later: { de: "🗓 Später", en: "🗓 Later" },
  grp_undated: { de: "📥 Ohne Termin", en: "📥 No date" },
  rot_next_week: { de: "nächste Woche", en: "next week" },
  rot_next_day: { de: "morgen", en: "tomorrow" },
  rot_cover: { de: "statt", en: "instead of" },
  rot_evens: { de: "Ausgleich für", en: "making up for" },
  away: { de: "✈️ weg", en: "✈️ away" },
  swap: { de: "Abgeben", en: "Hand over" },
  swap_to: { de: "an", en: "to" },
  swap_points: { de: "Punkte", en: "Points" },
  swap_offer: { de: "Anbieten", en: "Offer" },
  swap_offered: { de: "angeboten an", en: "offered to" },
  swap_incoming: { de: "gibt dir", en: "offers you" },
  swap_take: { de: "Übernehmen", en: "Take over" },
  swap_decline: { de: "Ablehnen", en: "Decline" },
  swap_withdraw: { de: "Angebot zurückziehen", en: "Withdraw the offer" },
  swap_from: { de: "von", en: "from" },
  swap_failed: {
    de: "Hat nicht geklappt – genug Punkte?",
    en: "That didn't work – enough points?",
  },
  rot_week: { de: "Wöchentlich (ab Montag)", en: "Weekly (from Monday)" },
  rot_day: { de: "Täglich", en: "Daily" },
  err_no_persons: {
    de: '"persons" muss eine Liste sein (mind. eine Person).',
    en: '"persons" must be a list with at least one person.',
  },
};

export function langOf(hass?: HomeAssistant): Lang {
  // `hass` is not there yet while setConfig validates, and that is exactly when
  // an error message has to be readable - so fall back to the browser language
  // before falling back to the documented German default.
  // English is the last resort, not German: this card ships worldwide, and its
  // sister card (Family Board) falls back the same way - a French user should
  // not end up with one English and one German card side by side.
  const l = (
    hass?.locale?.language ||
    (typeof navigator === "undefined" ? "" : navigator.language) ||
    "en"
  ).toLowerCase();
  return l.startsWith("de") ? "de" : "en";
}

export function t(hass: HomeAssistant | undefined, key: string): string {
  const e = STRINGS[key];
  if (!e) return key;
  return e[langOf(hass)] ?? e.de;
}
