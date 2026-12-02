import { LitElement, html, css, nothing, PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import type { HomeAssistant, LovelaceCard, LovelaceCardConfig } from "custom-card-helpers";
import { t } from "./localize";
import { PERSON_PALETTE } from "./shared/person-palette";
import { assignChores, roundBounds, roundFix, roundIndex, type RotationPeriod } from "./rotation";
import { runActions, type CelebrateAction, type Vars } from "./celebrate";
import { listRefs, listsOf, type ListFilter, type ListRef } from "./lists";
import { nameKeys, parseTags, tagFor, type PersonNames, type TitleTags } from "./tags";
import { emojiFor } from "./emoji";

/**
 * Family Task Card — a gamified family task / chore card for Home Assistant.
 *
 * A per-person board in the visual language of the Family Board Card. It reads
 * `todo.*` items live (Apple Reminders, Todoist, Google Tasks, Bring!, local
 * lists all expose these), renders tinted task tiles per person, and checking a
 * task writes back to the source list. On top: a points / family-goal layer, a
 * big tappable kid mode, Bring!/shopping lists shown as one aggregated "Einkauf"
 * tile, context rules that react to Home Assistant state (hide / highlight /
 * mark urgent), a reward shop (redeem points, parent PIN), celebrate actions
 * that fire HA services (light / sound / TTS / push) on success, and levels /
 * badges / a leaderboard derived from earned points. It adapts to each todo
 * integration's `supported_features` (read-only lists show 🔒, creatable lists
 * get an add-task field), sorts/filters open tasks, and is bilingual (DE/EN via
 * the HA UI language), and can follow an `active_person_entity` to switch the
 * focused person hands-free (NFC / presence). A `kiosk` mode turns it into a
 * wall-tablet station: an idle "who's there?" picker with big avatars, tap to
 * open a person's tasks, and auto-return to the picker after inactivity. The
 * visual editor also exposes appearance sliders — `scale` (whole card),
 * `font_scale` (text) and `avatar_scale` (avatars/pictures), each in percent.
 * With `rotation` switched on, chores from shared lists take turns between the
 * persons, round by round (see rotation.ts). With `points_backend` on and the
 * optional Family Task Card Integration installed, points are booked in its ledger.
 * Open tasks can be grouped by due date and filtered (`group_by_due`,
 * `hide_undated`, `show_within`, also per list). For parents there is an
 * Eisenhower view (`eisenhower`): urgent × important instead of columns.
 * With `title_tags`, a title can say whose task it is and what it is worth:
 * "Zimmer aufräumen @Lina +20" (see tags.ts).
 */

const CARD_NAME = "Family Task Card";
const REPO = "https://github.com/renespeaker/ha-family-task-card";
const DEFAULT_POINTS = 10;
const DEFAULT_BRING_LINK = "https://web.getbring.com";
const DEFAULT_LEVEL_SIZE = 100;
const DEFAULT_LEVEL_EMOJIS = ["🌱", "⭐", "🔥", "🏅", "🏆", "👑"];
const RETRY_MS = 10000; // a list that failed to load is tried again after this
// HA TodoListEntityFeature flags.
const TODO_CREATE_ITEM = 1; // add new items
const TODO_UPDATE_ITEM = 4; // check off / reopen items
const TODO_SET_DUE_DATE = 16; // set a due date (rotation keeps chores in their round)

/* Same person palette as the Family Board Card: one mirrored file, so the same
   person is the same colour on both cards. */
const FALLBACK_COLORS = PERSON_PALETTE;

/** Fair share: this close to the agreed share (percentage points) counts as kept. */
const FAIR_SLACK = 5;
const FAIR_MARK = { ok: "✓", more: "▲", less: "▼" } as const;
/** What a chore handed over can be worth to the one taking it. */
const SWAP_POINTS = [0, 5, 10, 20];

/** No shorthand while title_tags is off (never written to). */
const NO_TAGS: ReadonlyMap<string, TitleTags> = new Map();

/** Drawn icons for the clean design, which shows no emoji. */
const STAR_ICON = html`<svg class="ico star" viewBox="0 0 24 24" aria-hidden="true">
  <path
    d="M12 2.8l2.75 5.6 6.15.9-4.45 4.33 1.05 6.12L12 16.87l-5.5 2.9 1.05-6.13L3.1 9.3l6.15-.9L12 2.8z"
  ></path>
</svg>`;
const BOLT_ICON = html`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M13.5 2 4 14h7l-1.5 8L19 10h-7l1.5-8z"></path>
</svg>`;

const CYCLE_ICON = html`<svg class="ico line" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M20 12a8 8 0 0 1-14.3 4.9"></path>
  <path d="M4 12a8 8 0 0 1 14.3-4.9"></path>
  <path d="M18.5 3v4.5H14"></path>
  <path d="M5.5 21v-4.5H10"></path>
</svg>`;

/** A text without the emoji it starts or ends with ("🔄 next week: Ben"). */
function noEmoji(s: string): string {
  return s.replace(
    /^\p{Extended_Pictographic}\uFE0F?\s*|\s*\p{Extended_Pictographic}\uFE0F?$/gu,
    "",
  );
}

interface PersonConfig {
  name?: string;
  person?: string; // person.* entity -> avatar (entity_picture) + friendly name
  color?: string; // optional override; default falls back to the palette
  // todo.* entity/entities that belong to this person; an entry may also be
  // { entity, hide_undated, show_within } to filter just that list
  lists?: ListRef | ListRef[];
  goal?: number; // optional per-person points goal
  points_entity?: string; // input_number holding this person's SPENT points (reward shop)
  share?: number; // agreed share of the work in percent (fair-share bar)
  away_entity?: string; // "on" while away (input_boolean, calendar …): the rotation skips them
}

/** A reward that can be redeemed in the shop for points. */
export interface Reward {
  name: string;
  cost: number;
  emoji?: string;
}

type CelebrateTrigger = "all_done" | "task" | "reward";

/** Make success tangible: fire HA actions (light/sound/TTS/push) on a moment. */
export interface CelebrateConfig {
  on?: CelebrateTrigger | CelebrateTrigger[]; // when to fire. default "all_done"
  actions: CelebrateAction[]; // as the HA action editor writes them, see celebrate.ts
}

export interface FamilyTaskConfig extends LovelaceCardConfig {
  persons: PersonConfig[];
  title?: string;
  points_per_task?: number; // points earned per completed task. default 10
  goal?: number; // family points goal -> progress bar
  show_completed?: boolean; // also list completed tasks (dimmed). default false
  kid_mode?: boolean; // big, tappable single-child layout (wall tablet). default false
  shopping_lists?: string | string[]; // todo.* lists shown as one aggregated "Einkauf" tile
  shopping_points?: number; // points for a finished shopping trip. default = points_per_task
  bring_deeplink?: string; // URL for the "In Bring! öffnen" button. default web.getbring.com
  context_rules?: ContextRule[]; // react to HA state: hide / highlight / mark urgent
  highlight_overdue?: boolean; // mark tasks past their due date as urgent. default true
  rewards?: Reward[]; // reward shop: things to redeem points for
  parent_pin?: string | number; // PIN required to redeem a reward (parent approval)
  celebrate?: CelebrateConfig; // fire HA services on success (light/sound/TTS/push)
  level_size?: number; // points per level (from earned). default 100. 0 disables levels
  level_emojis?: string[]; // badge per level tier (cycled/clamped)
  show_leaderboard?: boolean; // show a ranking of persons by earned points
  sort?: "manual" | "due" | "alpha"; // order of open tasks within a person. default manual
  hide_empty?: boolean; // hide persons with no open tasks (and nothing to show)
  due_soon?: number; // mark tasks due within N days as "due soon" (highlight)
  allow_add?: boolean; // show an "add task" field per person (needs a creatable list). default true
  private_patterns?: string[]; // text in title or description that shows a task only as "Private"
  title_tags?: boolean; // "@Lina" in a title makes it Lina's task, "+20" sets its points. default off
  theme?: "auto" | "dark" | "light"; // force the card's color scheme. default auto (HA theme)
  ha_theme?: string; // an installed Home Assistant theme, for this card only. default: the dashboard's
  style?: "classic" | "clean"; // the card's design: classic (default) or clean – calm grouped lists
  active_person_entity?: string; // entity whose state names the person to focus (NFC/presence)
  night_start?: string; // "21:00": from here a calm, dark night screen with a clock
  night_end?: string; // "06:30": back to the tasks
  night_wake_entity?: string | string[]; // motion/presence sensors: "on" wakes the night screen
  kiosk?: boolean; // wall-tablet mode: idle "who's there?" picker + auto-return
  auto_return?: number; // seconds of inactivity before returning to the picker. default 30, 0 = never
  scale?: number; // overall card size in % (zoom). default 100
  font_scale?: number; // text size in % on top of the theme. default 100
  avatar_scale?: number; // avatar / picture size in %. default 100
  rotation?: boolean; // auto-rotation: chores in rotation_lists take turns between persons
  rotation_lists?: string | string[]; // shared todo.* lists whose chores rotate
  rotation_period?: RotationPeriod; // how often chores move on. default "week" (Monday)
  rotation_persons?: string[]; // who takes part (person name or person.*). default everyone
  rotation_reset?: boolean; // reopen chores at the start of each round. default true
  chore_swap?: boolean; // hand a chore of this round to someone else, maybe for points (ledger). default off
  catch_up?: boolean; // who was covered for while away does one of the helper's chores later (ledger). default off
  points_backend?: boolean; // book points in the Family Task Card Integration (when installed). default off
  reward_approval?: boolean; // with points_backend: rewards are requested, parents approve by push. default off
  leaderboard_period?: "all" | "week" | "month"; // rank by points of this week/month (points ledger). default all
  hide_undated?: boolean; // hide open tasks without a due date (lists can override). default off
  show_within?: number; // only show open tasks due within N days; overdue always (lists can override)
  group_by_due?: boolean; // board: group open tasks by due date, later/undated collapsed. default off
  eisenhower?: boolean; // parents' view: urgent/important matrix instead of the board. default off
  urgent_within?: number; // Eisenhower: due within N days (or overdue) counts as urgent. default 2
  show_fairness?: boolean; // fair-share bar: each person's share of the points. default off
  fairness_period?: "week" | "month" | "all"; // with the points ledger. default week
  show_streak?: boolean; // "⚡ 5" next to the name: days in a row with a task (points ledger). default off
}

/** A person's points as the ledger sensor reports them. */
interface LedgerView {
  earned: number;
  redeemed: number;
  reserved: number; // held by open reward requests and chore offers
  transferred: number; // points handed over for chores: received minus paid
  pending: PendingRequest[];
  offers: ChoreOffer[];
  weekPoints: number;
  monthPoints: number;
  streak: number;
}

/** A chore of this round handed to someone else (from the ledger sensors). */
interface ChoreOffer {
  id: string;
  key: string; // "entity|uid|last day of the round", as the card books the chore
  chore: string;
  from: string; // ledger person keys
  to: string;
  points: number;
  until: string;
  accepted: boolean;
}

/** A chore done for someone who was away; settled once they did one in return. */
interface ChoreCover {
  key: string; // the chore done for them, as the card books it ("…|last day of round")
  helper: string; // ledger person keys
  absent: string;
  chore: string;
  settled_by: string | null; // the chore that evened it out
}

/** A reward request waiting for a parent (from the ledger sensor). */
interface PendingRequest {
  id: string;
  reward: string;
  points: number;
}

/**
 * Who does a rotating chore this round and next; `covers`: for someone away,
 * `handedBy`: taken over from that person this round, `evens`: done in return
 * for that person, who covered for this one earlier (catch_up).
 */
interface RotationTurn {
  now: number;
  next: number;
  covers?: number;
  handedBy?: number;
  evens?: number; // done in return for this person, who covered earlier
}

/** What the parent PIN confirms: a redemption, or a decision on a request. */
type PinAction =
  | { personIdx: number; reward: Reward }
  | { personIdx: number; requestId: string; approve: boolean };

interface LevelInfo {
  level: number; // 1-based level
  pct: number; // progress into the current level (0-100)
  emoji: string; // badge for this level tier
}

/** Level derived purely from earned points (no persistence needed). */
function levelInfo(earned: number, size: number, emojis: string[]): LevelInfo | null {
  if (!size || size <= 0) return null;
  const level = Math.floor(earned / size) + 1;
  const pct = Math.round(((earned % size) / size) * 100);
  const emoji = emojis[Math.min(level - 1, emojis.length - 1)] ?? "⭐";
  return { level, pct, emoji };
}

/**
 * A context rule reacts to Home Assistant state. When its condition on `entity`
 * is met, matching tasks get its `effect`: hidden (e.g. skip watering when it
 * rains), highlighted, or marked urgent (e.g. bins out the evening before).
 */
export interface ContextRule {
  entity: string; // the HA entity to evaluate
  effect: "hide" | "highlight" | "urgent";
  match?: string; // regex on the task summary (case-insensitive). default: all tasks
  lists?: string | string[]; // restrict to these todo.* lists
  state?: string | string[]; // condition: entity state equals one of these
  above?: number; // numeric condition: entity state > above
  below?: number; // numeric condition: entity state < below
  invert?: boolean; // flip the condition (e.g. apply when NOT home)
  label?: string; // chip shown on highlighted / urgent tasks
}

interface TodoItem {
  uid: string;
  summary: string;
  status: "needs_action" | "completed";
  due?: string;
  description?: string;
  /** Set by the card: details withheld, only "Private" is shown. */
  private?: boolean;
}

/** A todo item paired with the entity it lives in, so write-back knows the target. */
interface OwnedItem {
  entity: string;
  item: TodoItem;
}

type ContextFlag = "none" | "highlight" | "urgent";

/** An open task plus the context flag / label the rules gave it. */
interface DecoratedItem extends OwnedItem {
  flag: ContextFlag;
  label?: string;
}

/** A shopping list (e.g. Bring!) shown as one aggregated "Einkauf" tile. */
interface ShoppingEntry {
  entity: string;
  name: string;
  open: OwnedItem[];
}

/** Everything one person's column / kid view needs, computed once. */
interface PersonView {
  tasksOpen: DecoratedItem[];
  tasksDone: OwnedItem[];
  shopOpen: ShoppingEntry[];
  earned: number;
  openCount: number;
  spent: number; // points already redeemed (from points_entity), 0 if none
  balance: number; // earned - spent, the spendable total
  hasWallet: boolean; // true when a points_entity is configured for this person
  requests?: PendingRequest[]; // open reward requests (points ledger only)
  weekPoints?: number; // points ledger only: earned this week / month
  monthPoints?: number;
  streak?: number; // points ledger only: days in a row with a task
}

function personColor(p: PersonConfig, idx: number): string {
  return p.color || FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
}

/** Eisenhower quadrants: urgent × important. */
type Quadrant = "do" | "plan" | "delegate" | "later";
const QUADRANTS: Quadrant[] = ["do", "plan", "delegate", "later"];
const DEFAULT_URGENT_DAYS = 2;

function quadrantOf(urgent: boolean, important: boolean): Quadrant {
  if (important) return urgent ? "do" : "plan";
  return urgent ? "delegate" : "later";
}

/** "!Steuer abgeben" marks a task as important (Eisenhower view). */
function isMarkedImportant(summary: string): boolean {
  return summary.trimStart().startsWith("!");
}

function stripImportant(summary: string): string {
  return summary.trimStart().replace(/^!+\s*/, "");
}

/** Due-date groups for the board (group_by_due). */
type DueGroup = "overdue" | "today" | "soon" | "later" | "undated";
const DUE_GROUPS: DueGroup[] = ["overdue", "today", "soon", "later", "undated"];
const COLLAPSED_GROUPS = new Set<DueGroup>(["later", "undated"]);
const SOON_DAYS = 7;

function dueGroup(item: TodoItem): DueGroup {
  const due = parseDue(item.due);
  if (!due) return "undated";
  if (isOverdue(item)) return "overdue";
  const d = daysFromToday(due.day);
  return d <= 0 ? "today" : d <= SOON_DAYS ? "soon" : "later";
}

/**
 * A time of day as the Home Assistant profile wants it: "12" or "24" hours,
 * else the way the HA language ("language") or this device ("system") writes
 * it. A 12-hour time has no leading zero ("9:42 PM"), a 24-hour one does
 * ("06:30").
 */
function timeFormat(lang: string | undefined, format: string | undefined): Intl.DateTimeFormat {
  let h12 = format === "12";
  if (format !== "12" && format !== "24") {
    const o = new Intl.DateTimeFormat(format === "system" ? undefined : lang, {
      hour: "numeric",
    }).resolvedOptions();
    h12 = o.hour12 ?? (o.hourCycle === "h11" || o.hourCycle === "h12");
  }
  return new Intl.DateTimeFormat(lang, {
    hour: h12 ? "numeric" : "2-digit",
    minute: "2-digit",
    hourCycle: h12 ? "h12" : "h23",
  });
}

interface Due {
  /** Local calendar day the task is due on (midnight, local time). */
  day: Date;
  /** Exact moment for a timed task; undefined for an all-day one. */
  at?: Date;
}

/**
 * Read a todo `due` value. HA sends a date (`2026-09-24`) or a datetime. Some
 * providers express an all-day due date as a midnight timestamp — Microsoft To
 * Do does (`2026-09-24T00:00:00+02:00`, or midnight UTC). Taken literally, such
 * a task would turn "overdue" in the first minutes of its own due day, so a
 * datetime at exactly midnight (local or UTC) counts as all-day.
 */
function parseDue(due: string | undefined): Due | undefined {
  if (!due) return undefined;
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(due);
  if (ymd) return { day: new Date(+ymd[1], +ymd[2] - 1, +ymd[3]) };
  const d = new Date(due);
  if (isNaN(d.getTime())) return undefined;
  if (d.getHours() + d.getMinutes() + d.getSeconds() + d.getMilliseconds() === 0) {
    return { day: new Date(d.getFullYear(), d.getMonth(), d.getDate()) };
  }
  if (d.getUTCHours() + d.getUTCMinutes() + d.getUTCSeconds() + d.getUTCMilliseconds() === 0) {
    return { day: new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) };
  }
  return { day: new Date(d.getFullYear(), d.getMonth(), d.getDate()), at: d };
}

/** Whole calendar days from today to `day` (negative = past). Summer-time safe. */
function daysFromToday(day: Date): number {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round(
    (Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) - today) / 86400000,
  );
}

/** A task is overdue once its due day (all-day) or due moment (timed) has passed. */
function isOverdue(item: TodoItem): boolean {
  const due = parseDue(item.due);
  if (!due) return false;
  return due.at ? due.at.getTime() < Date.now() : daysFromToday(due.day) < 0;
}

/** A task is "due soon" when due today or within the next `days` calendar days. */
function dueSoon(item: TodoItem, days: number): boolean {
  const due = parseDue(item.due);
  if (!due || days <= 0 || isOverdue(item)) return false;
  return daysFromToday(due.day) <= days;
}

/**
 * Does a rule's `match` fit the title? Plain text ("C++", "Müll (Bio") or a
 * pattern ("gieß|blumen"), case doesn't matter. A broken pattern counts as text.
 */
function titleMatches(match: string, summary: string): boolean {
  if (summary.toLowerCase().includes(match.toLowerCase())) return true;
  try {
    return new RegExp(match, "i").test(summary);
  } catch {
    return false;
  }
}

/** Does a rule target this task (by title and/or list)? */
function ruleApplies(rule: ContextRule, summary: string, entity: string): boolean {
  if (rule.lists) {
    const arr = Array.isArray(rule.lists) ? rule.lists : [rule.lists];
    if (!arr.includes(entity)) return false;
  }
  if (rule.match && !titleMatches(rule.match, summary)) return false;
  return true;
}

/** Is a rule's condition on its entity currently met? */
function ruleConditionMet(rule: ContextRule, st: { state: string } | undefined): boolean {
  let met = false;
  if (st) {
    if (rule.state !== undefined) {
      const arr = Array.isArray(rule.state) ? rule.state : [rule.state];
      met = arr.includes(st.state);
    } else if (rule.above !== undefined || rule.below !== undefined) {
      const n = Number(st.state);
      if (!isNaN(n)) {
        met = true;
        if (rule.above !== undefined && !(n > rule.above)) met = false;
        if (rule.below !== undefined && !(n < rule.below)) met = false;
      }
    } else {
      // No explicit condition -> treat a truthy state as met (on/home/open/...).
      met = !["off", "unavailable", "unknown", "", "none", "false"].includes(
        st.state.toLowerCase(),
      );
    }
  }
  return rule.invert ? !met : met;
}

export class FamilyTaskCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config?: FamilyTaskConfig;

  /** todo entity_id -> its items, fetched via websocket. */
  @state() private _items: Record<string, TodoItem[]> = {};

  /** Remember each todo entity's last state signature to know when to refetch. */
  private _sig: Record<string, string> = {};
  private _loading = false;
  /** A refresh was asked for while one was running: run it once that is done. */
  private _refreshAgain = false;
  /** When a list that failed to load may be tried again. */
  private _retryAt: Record<string, number> = {};
  /** Checks sent to HA but not confirmed yet ("entity|uid"), so a reload can't undo them. */
  private _sending = new Map<string, { status: TodoItem["status"] }>();

  /** Kid mode: index of the child currently in focus, and a brief celebration. */
  @state() private _activeKid = 0;
  @state() private _burst = false;
  private _burstTimer?: number;

  /** Reward shop: which person's shop is open (board), PIN entry + feedback. */
  @state() private _shopPerson: number | null = null;
  @state() private _kidShopOpen = false;
  @state() private _pending: PinAction | null = null;
  @state() private _pin = "";
  @state() private _pinError = false;

  /** Per-person open-count from the last render, to detect "all done" moments. */
  private _prevOpen: Record<number, number> = {};
  /** Persons with a task checked off on this device since the last render. */
  private _checkedHere = new Set<number>();

  /** Last seen state of active_person_entity, to react only on change. */
  private _lastActive: string | undefined;

  /** Kiosk mode: idle picker vs. a person's tasks, plus the inactivity timer. */
  @state() private _kioskIdle = true;
  private _kioskTimer?: number;

  public static async getConfigElement() {
    await import("./editor");
    return document.createElement("family-task-card-editor");
  }

  public static getStubConfig(hass?: HomeAssistant): FamilyTaskConfig {
    const firstTodo = hass
      ? Object.keys(hass.states).find((e) => e.startsWith("todo."))
      : undefined;
    return {
      type: "custom:family-task-card",
      title: t(hass, "subtitle"),
      persons: [{ name: "Person 1", lists: firstTodo ? [firstTodo] : [] }],
    };
  }

  public setConfig(config: FamilyTaskConfig): void {
    if (!config || !Array.isArray(config.persons)) {
      // setConfig runs before `hass` is set, so this falls back to the browser
      // language rather than the HA profile language.
      throw new Error(t(this.hass, "err_no_persons"));
    }
    this._config = { points_per_task: DEFAULT_POINTS, ...config };
  }

  public getCardSize(): number {
    const rows = this._config?.persons?.length ?? 1;
    return 2 + Math.min(rows, 4);
  }

  protected willUpdate(changed: PropertyValues): void {
    if ((changed.has("hass") || changed.has("_config")) && this.hass && this._config) {
      this._refresh();
    }
    // movement in the room wakes the night screen, for a while after it stops too
    if (changed.has("hass")) {
      const motion = this._motion;
      if ((motion || this._hadMotion) && this._nightWindow()) {
        this._wakeUntil = Date.now() + this._wakeMs;
      }
      this._hadMotion = motion;
    }
  }

  /* ---- night screen (night_start / night_end) ---------------------- */
  private _wakeUntil = 0;
  private _hadMotion = false;
  private _eatClick = false;
  private _nightTimer?: number;

  /** Minutes of the day for "HH:MM" or "HH:MM:SS", or null. */
  private static _clockMin(v?: string): number | null {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(v ?? "").trim());
    if (!m) return null;
    const min = Number(m[1]) * 60 + Number(m[2]);
    return min >= 0 && min < 1440 ? min : null;
  }

  /** Inside the configured night hours (may cross midnight)? */
  private _nightWindow(): boolean {
    const from = FamilyTaskCard._clockMin(this._config?.night_start);
    const to = FamilyTaskCard._clockMin(this._config?.night_end);
    if (from === null || to === null || from === to) return false;
    const now = new Date();
    const min = now.getHours() * 60 + now.getMinutes();
    return from < to ? min >= from && min < to : min >= from || min < to;
  }

  /** How long a tap or movement keeps the tasks on screen: auto_return, at least 2 minutes. */
  private get _wakeMs(): number {
    return Math.max(Number(this._config?.auto_return) || 0, 120) * 1000;
  }

  private get _motion(): boolean {
    const ids = this._config?.night_wake_entity;
    const list = Array.isArray(ids) ? ids : ids ? [ids] : [];
    return list.some((id) => this.hass?.states[id]?.state === "on");
  }

  /** The night screen shows: night hours, not woken by a tap or by movement. */
  private get _night(): boolean {
    return this._nightWindow() && Date.now() >= this._wakeUntil && !this._motion;
  }

  private _onNightTap = (): void => {
    if (!this._nightWindow()) return;
    // the tap only wakes the card; it must not check off the tile below
    if (this._night) this._eatClick = true;
    this._wakeUntil = Date.now() + this._wakeMs;
    this.requestUpdate();
  };

  private _onNightClick = (e: Event): void => {
    if (!this._eatClick) return;
    this._eatClick = false;
    e.stopPropagation();
    e.preventDefault();
  };

  private _renderNight() {
    const now = new Date();
    const lang = this.hass?.locale?.language || undefined;
    const time = timeFormat(lang, this.hass?.locale?.time_format).format(now);
    const date = new Intl.DateTimeFormat(lang, {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(now);
    let open = 0;
    for (const p of this._config!.persons) open += this._personView(p).openCount;
    return html`<ha-card class="night">
      <div class="night-time">${time}</div>
      <div class="night-date">${date}</div>
      <div class="night-foot">🌙 ${open ? html`${open} ${this._t("open")}` : "✓"}</div>
    </ha-card>`;
  }

  /** Fetch todo items for any configured list whose entity state changed. */
  private async _refresh(): Promise<void> {
    if (!this.hass || !this._config) return;
    if (this._loading) {
      this._refreshAgain = true;
      return;
    }
    const entities = new Set<string>();
    for (const p of this._config.persons) for (const e of listsOf(p)) entities.add(e);
    for (const e of this._rotationLists()) entities.add(e);

    const now = Date.now();
    const stale: string[] = [];
    for (const e of entities) {
      const st = this.hass.states[e];
      const sig = st ? `${st.state}|${st.last_changed}` : "missing";
      const retry = this._retryAt[e] !== undefined && now >= this._retryAt[e];
      if (this._sig[e] === sig && !retry) continue;
      this._sig[e] = sig;
      // A list that is gone or not ready (e.g. while HA restarts) keeps its
      // tasks: HA would list it empty, which looks like everything got done.
      if (this._isReady(e)) stale.push(e);
    }
    if (stale.length === 0) return;

    this._loading = true;
    try {
      const fetched: Record<string, TodoItem[]> = {};
      await Promise.all(
        stale.map(async (entity_id) => {
          try {
            const res = await this.hass!.callWS<{ items: TodoItem[] }>({
              type: "todo/item/list",
              entity_id,
            });
            delete this._retryAt[entity_id];
            fetched[entity_id] = this._withSending(entity_id, res?.items ?? []);
          } catch (err) {
            // Keep what we have and try again on a later update.
            this._retryAt[entity_id] = Date.now() + RETRY_MS;
          }
        }),
      );
      // Only the lists just loaded: others may have been checked off meanwhile.
      if (Object.keys(fetched).length) this._items = { ...this._items, ...fetched };
    } finally {
      this._loading = false;
    }
    if (this._refreshAgain) {
      this._refreshAgain = false;
      this._refresh();
    }
  }

  /** The list exists and HA has loaded it (not unavailable / unknown). */
  private _isReady(entity: string): boolean {
    const state = this.hass?.states[entity]?.state;
    return state !== undefined && state !== "unavailable" && state !== "unknown";
  }

  /** Apply checks that are still on their way to HA to freshly loaded items. */
  private _withSending(entity: string, items: TodoItem[]): TodoItem[] {
    if (this._sending.size === 0) return items;
    return items.map((it) => {
      const sent = this._sending.get(`${entity}|${it.uid}`);
      return sent && sent.status !== it.status ? { ...it, status: sent.status } : it;
    });
  }

  private _shoppingSet(): Set<string> {
    const raw = this._config?.shopping_lists;
    const arr = raw ? (Array.isArray(raw) ? raw : [raw]) : [];
    return new Set(arr.filter(Boolean));
  }

  private _listName(entity: string): string {
    return (this.hass?.states[entity]?.attributes?.friendly_name as string) || this._t("shopping");
  }

  private _bringLink(): string {
    return this._config?.bring_deeplink || DEFAULT_BRING_LINK;
  }

  private _levelInfo(earned: number): LevelInfo | null {
    const size = this._config?.level_size ?? DEFAULT_LEVEL_SIZE;
    const emojis = this._config?.level_emojis ?? DEFAULT_LEVEL_EMOJIS;
    return levelInfo(earned, size, emojis);
  }

  private _t(key: string): string {
    return t(this.hass, key);
  }

  /** A text without the emoji it starts or ends with, in the clean design. */
  private _tc(key: string): string {
    const s = this._t(key);
    return this._clean() ? noEmoji(s) : s;
  }

  private _themeClass(): string {
    const th = this._config?.theme;
    const scheme = th === "dark" ? "theme-dark" : th === "light" ? "theme-light" : "";
    if (!this._clean()) return scheme;
    return `${scheme} clean${this._cleanDark() ? " clean-dark" : ""}`.trim();
  }

  /** style: clean – the calm design with grouped lists. */
  private _clean(): boolean {
    return this._config?.style === "clean";
  }

  /** Clean is dark when the card is set to dark, else when Home Assistant is. */
  private _cleanDark(): boolean {
    const th = this._config?.theme;
    if (th === "dark" || th === "light") return th === "dark";
    return !!this._themes()?.darkMode;
  }

  /** Can this todo list's items be checked off? (UPDATE_TODO_ITEM capability.) */
  private _canToggle(entity: string): boolean {
    const sf = this.hass?.states[entity]?.attributes?.supported_features;
    if (typeof sf !== "number") return true; // unknown -> assume editable
    return (sf & TODO_UPDATE_ITEM) !== 0;
  }

  /** Can new items be added to this list? (CREATE_TODO_ITEM capability.) */
  private _canCreate(entity: string): boolean {
    const sf = this.hass?.states[entity]?.attributes?.supported_features;
    if (typeof sf !== "number") return true;
    return (sf & TODO_CREATE_ITEM) !== 0;
  }

  /** First non-shopping list of a person that supports adding items. */
  private _addEntityFor(p: PersonConfig): string | undefined {
    const shopping = this._shoppingSet();
    return this._ownLists(p).find((e) => !shopping.has(e) && this._canCreate(e));
  }

  /* ---- auto-rotation ("take turns") -------------------------------- */

  /** Shared chore lists that rotate (empty while the switch is off). */
  private _rotationLists(): string[] {
    const c = this._config;
    if (!c?.rotation || !c.rotation_lists) return [];
    const raw = Array.isArray(c.rotation_lists) ? c.rotation_lists : [c.rotation_lists];
    return raw.filter(Boolean);
  }

  /** A person's own lists; a rotation list belongs to the rotation, not to them. */
  private _ownLists(p: PersonConfig): string[] {
    const rot = this._rotationLists();
    return rot.length ? listsOf(p).filter((e) => !rot.includes(e)) : listsOf(p);
  }

  /** Indices (into persons) of everyone taking part, in card order. */
  private _rotationGroup(): number[] {
    const persons = this._config?.persons ?? [];
    const pick = this._config?.rotation_persons ?? [];
    const all = persons.map((_, i) => i);
    if (pick.length === 0) return all;
    const wanted = new Set(pick.map((s) => s.toLowerCase()));
    const group = all.filter((i) => {
      const p = persons[i];
      return [p.name, p.person].some((k) => k && wanted.has(k.toLowerCase()));
    });
    return group.length ? group : all;
  }

  private _rotationPeriod(): RotationPeriod {
    return this._config?.rotation_period === "day" ? "day" : "week";
  }

  private _rotCache?: {
    items: Record<string, TodoItem[]>;
    tags: ReadonlyMap<string, TitleTags>;
    sig: string;
    map: Map<string, RotationTurn>;
  };

  /** Persons (indices) whose away_entity is on right now. */
  private _away(): Set<number> {
    const out = new Set<number>();
    (this._config?.persons ?? []).forEach((p, i) => {
      const st = p.away_entity ? this.hass?.states[p.away_entity]?.state : undefined;
      if (st?.toLowerCase() === "on") out.add(i);
    });
    return out;
  }

  /**
   * Making up for it (catch_up): whoever was covered for, and is back, does
   * one of the helper's chores – one for every chore owed from an earlier
   * round, the helper's chores taken in a fixed order. A chore that evened one
   * out this round stays with whoever did it.
   */
  private _catchUp(
    map: Map<string, RotationTurn>,
    covers: ChoreCover[],
    end: string,
    away: Set<number>,
    group: number[],
  ): void {
    const evened = new Set<string>();
    for (const c of covers) {
      if (!c.settled_by?.endsWith(end)) continue;
      const key = c.settled_by.slice(0, -end.length);
      const turn = map.get(key);
      const to = this._personIndexByKey(c.absent);
      const helper = this._personIndexByKey(c.helper);
      if (!turn || to < 0 || helper < 0) continue;
      map.set(key, { ...turn, now: to, evens: helper });
      evened.add(key);
    }
    const thisRound = end.slice(1);
    const owed = new Map<string, { to: number; helper: number; n: number }>();
    for (const c of covers) {
      if (c.settled_by || c.key.slice(c.key.lastIndexOf("|") + 1) >= thisRound) continue;
      const to = this._personIndexByKey(c.absent);
      const helper = this._personIndexByKey(c.helper);
      if (to < 0 || helper < 0 || away.has(to) || !group.includes(to)) continue;
      const pair = `${to}>${helper}`;
      const known = owed.get(pair);
      if (known) known.n += 1;
      else owed.set(pair, { to, helper, n: 1 });
    }
    for (const { to, helper, n } of owed.values()) {
      const theirs = [...map.entries()]
        .filter(
          ([key, t]) =>
            t.now === helper &&
            t.covers === undefined &&
            t.evens === undefined &&
            t.handedBy === undefined &&
            !evened.has(key),
        )
        .map(([key]) => key)
        .sort();
      for (const key of theirs.slice(0, n))
        map.set(key, { ...map.get(key)!, now: to, evens: helper });
    }
  }

  /**
   * "entity|uid" -> who does it this round and next round. A chore of someone
   * who is away goes to whoever present has the fewest so far (ties take
   * turns by round); the others keep their own chores.
   */
  private _rotationMap(): Map<string, RotationTurn> {
    const lists = this._rotationLists();
    const group = this._rotationGroup();
    const period = this._rotationPeriod();
    const round = roundIndex(new Date(), period);
    const away = this._away();
    const present = group.filter((i) => !away.has(i));
    const taken = this._offers().filter((o) => o.accepted);
    const covers = this._covers();
    const sig = [
      lists.join(","),
      group.join(","),
      period,
      round,
      present.join(","),
      taken.map((o) => `${o.key}>${o.to}`).join(","),
      covers.map((c) => `${c.key}>${c.settled_by ?? ""}`).join(","),
    ].join("|");
    const tags = this._tagMap();
    const c = this._rotCache;
    if (c && c.items === this._items && c.tags === tags && c.sig === sig) return c.map;
    // A chore whose "@" names someone stays theirs; the others take turns.
    const chores = lists.flatMap((entity) =>
      (this._items[entity] ?? [])
        .filter((item) => !this._taggedFor(entity, item))
        .map((item) => ({ key: `${entity}|${item.uid}`, item: this._shown(entity, item) })),
    );
    const byPos = assignChores(chores, group.length, round);
    const map = new Map<string, RotationTurn>();
    // Nobody there, or everybody: the usual turns.
    const covering = present.length > 0 && present.length < group.length;
    const load = new Map<number, number>(present.map((i) => [i, 0]));
    const orphans: string[] = [];
    for (const [key, a] of byPos) {
      const owner = group[a.now];
      map.set(key, { now: owner, next: group[a.next] });
      if (covering && away.has(owner)) orphans.push(key);
      else if (load.has(owner)) load.set(owner, load.get(owner)! + 1);
    }
    const order = present.map((_, k) => present[(k + round) % present.length]);
    for (const key of orphans) {
      const pick = order.reduce((best, i) => (load.get(i)! < load.get(best)! ? i : best));
      const turn = map.get(key)!;
      map.set(key, { ...turn, now: pick, covers: turn.now });
      load.set(pick, load.get(pick)! + 1);
    }
    const end = `|${roundBounds(round, period).end}`;
    this._catchUp(map, covers, end, away, group);
    // A chore handed over this round belongs to whoever took it.
    for (const o of taken) {
      if (!o.key.endsWith(end)) continue;
      const key = o.key.slice(0, -end.length);
      const turn = map.get(key);
      const to = this._personIndexByKey(o.to);
      if (!turn || to < 0) continue;
      const from = this._personIndexByKey(o.from);
      map.set(key, { ...turn, now: to, handedBy: from >= 0 ? from : turn.now });
    }
    this._rotCache = { items: this._items, tags, sig, map };
    return map;
  }

  /** "next week: Ben" for a rotating chore, or undefined. */
  private _rotationHint(owned: OwnedItem): string | undefined {
    const persons = this._config?.persons ?? [];
    if (this._rotationGroup().length < 2) return undefined;
    const a = this._rotationMap().get(`${owned.entity}|${owned.item.uid}`);
    if (!a) return undefined;
    if (a.handedBy !== undefined) {
      return `🔁 ${this._t("swap_from")} ${this._personName(persons[a.handedBy], a.handedBy)}`;
    }
    if (a.evens !== undefined) {
      return `↩️ ${this._t("rot_evens")} ${this._personName(persons[a.evens], a.evens)}`;
    }
    if (a.covers !== undefined) {
      return `🤝 ${this._t("rot_cover")} ${this._personName(persons[a.covers], a.covers)}`;
    }
    const when = this._t(this._rotationPeriod() === "day" ? "rot_next_day" : "rot_next_week");
    return `🔄 ${when}: ${this._personName(persons[a.next], a.next)}`;
  }

  /* ---- handing chores over (chore_swap, points ledger) ----------- */

  /** Lina offers a chore of this round; the picked person and points. */
  @state() private _offering: { entity: string; item: TodoItem; from: number } | null = null;
  @state() private _offerTo: number | null = null;
  @state() private _offerPoints = 0;
  @state() private _offerFailed = false;

  /** Opt-in, and only with the rotation and an integration that knows offers. */
  private _swapOn(): boolean {
    return (
      !!this._config?.chore_swap &&
      this._backendOn() &&
      !!this.hass?.services?.family_tasks?.offer_chore &&
      this._rotationLists().length > 0
    );
  }

  private _offerCache?: { states: unknown; list: ChoreOffer[] };

  /** Every open or taken chore offer, from all ledger sensors. */
  private _offers(): ChoreOffer[] {
    if (!this._swapOn()) return [];
    const states = this.hass?.states ?? {};
    if (this._offerCache?.states === states) return this._offerCache.list;
    const byId = new Map<string, ChoreOffer>();
    for (const st of Object.values(states)) {
      const a = st.attributes ?? {};
      if (!st.entity_id?.startsWith("sensor.") || typeof a.person !== "string") continue;
      if (!Array.isArray(a.offers)) continue;
      for (const o of a.offers as ChoreOffer[]) {
        if (o && typeof o.id === "string" && typeof o.key === "string") byId.set(o.id, o);
      }
    }
    const list = [...byId.values()];
    this._offerCache = { states, list };
    return list;
  }

  /** Opt-in, and only with the rotation and an integration that keeps covers. */
  private _catchUpOn(): boolean {
    return (
      !!this._config?.catch_up &&
      this._backendOn() &&
      !!this.hass?.services?.family_tasks?.cover &&
      this._rotationLists().length > 0
    );
  }

  private _coverCache?: { states: unknown; list: ChoreCover[] };

  /** Every chore done for someone away, from all ledger sensors (catch_up). */
  private _covers(): ChoreCover[] {
    if (!this._catchUpOn()) return [];
    const states = this.hass?.states ?? {};
    if (this._coverCache?.states === states) return this._coverCache.list;
    const byKey = new Map<string, ChoreCover>();
    for (const st of Object.values(states)) {
      const a = st.attributes ?? {};
      if (!st.entity_id?.startsWith("sensor.") || typeof a.person !== "string") continue;
      if (!Array.isArray(a.covers)) continue;
      for (const c of a.covers as ChoreCover[]) {
        if (c && typeof c.key === "string" && !byKey.has(c.key)) byKey.set(c.key, c);
      }
    }
    const list = [...byKey.values()];
    this._coverCache = { states, list };
    return list;
  }

  /** Card index of a person named by their ledger key, or -1. */
  private _personIndexByKey(key: string): number {
    return (this._config?.persons ?? []).findIndex((p, i) => this._personKey(p, i) === key);
  }

  /** Last day of the current round (YYYY-MM-DD). */
  private _roundEnd(): string {
    const period = this._rotationPeriod();
    return roundBounds(roundIndex(new Date(), period), period).end;
  }

  /** This round's turn of a rotating chore that can be handed over, else undefined. */
  private _swapTurn(owned: OwnedItem): RotationTurn | undefined {
    if (!this._swapOn() || owned.item.status === "completed") return undefined;
    if (!this._rotationLists().includes(owned.entity)) return undefined;
    return this._rotationMap().get(`${owned.entity}|${owned.item.uid}`);
  }

  /** The open offer for a chore of this round, if there is one. */
  private _openOffer(entity: string, item: TodoItem): ChoreOffer | undefined {
    const key = this._awardKey(entity, item);
    return this._offers().find((o) => !o.accepted && o.key === key);
  }

  /** Open offers to this person, for chores of this round. */
  private _incoming(idx: number): ChoreOffer[] {
    const p = this._config?.persons[idx];
    if (!p) return [];
    const me = this._personKey(p, idx);
    const end = `|${this._roundEnd()}`;
    return this._offers().filter((o) => !o.accepted && o.to === me && o.key.endsWith(end));
  }

  private _startOffer(owned: OwnedItem, from: number): void {
    this._offering = { entity: owned.entity, item: owned.item, from };
    this._offerTo = null;
    this._offerPoints = 0;
    this._offerFailed = false;
  }

  private async _sendOffer(): Promise<void> {
    const off = this._offering;
    const to = this._offerTo;
    if (!off || to === null || !this.hass) return;
    const persons = this._config!.persons;
    try {
      await this.hass.callService("family_tasks", "offer_chore", {
        key: this._awardKey(off.entity, off.item),
        person: this._personKey(persons[off.from], off.from),
        to: this._personKey(persons[to], to),
        points: this._offerPoints,
        chore: off.item.summary,
        until: this._roundEnd(),
      });
      this._offering = null;
    } catch (err) {
      this._offerFailed = true; // e.g. not enough points left
    }
  }

  /** Take a chore over, turn it down, or withdraw one's own offer. */
  private _answerOffer(id: string, accept: boolean): void {
    this.hass
      ?.callService("family_tasks", "answer_offer", { offer_id: id, accept })
      .catch(() => undefined);
  }

  /** "Hand over: Bins" – to whom, and for how many points. */
  private _offerPanel(idx: number) {
    const off = this._offering;
    if (!off || off.from !== idx) return nothing;
    const persons = this._config!.persons;
    const away = this._away();
    const others = this._rotationGroup().filter((i) => i !== idx && !away.has(i));
    const balance = this._personView(persons[idx]).balance;
    return html`
      <div class="offer">
        <div class="offer-head">🔁 ${this._t("swap")}: ${off.item.summary}</div>
        <div class="offer-row">
          <span class="offer-label">${this._t("swap_to")}</span>
          ${others.map(
            (i) =>
              html`<button
                class="chip ${this._offerTo === i ? "on" : ""}"
                style="--pc:${personColor(persons[i], i)}"
                @click=${() => (this._offerTo = i)}
              >
                ${this._personName(persons[i], i)}
              </button>`,
          )}
        </div>
        <div class="offer-row">
          <span class="offer-label">${this._t("swap_points")}</span>
          ${SWAP_POINTS.map(
            (n) =>
              html`<button
                class="chip ${this._offerPoints === n ? "on" : ""}"
                ?disabled=${n > balance}
                @click=${() => (this._offerPoints = n)}
              >
                ${n ? `+${n}` : "0"}
              </button>`,
          )}
        </div>
        ${this._offerFailed ? html`<div class="offer-err">${this._t("swap_failed")}</div>` : nothing}
        <div class="offer-row end">
          <button class="reward-btn" ?disabled=${this._offerTo === null} @click=${this._sendOffer}>
            ${this._t("swap_offer")}
          </button>
          <button
            class="pin-cancel"
            title=${this._t("cancel")}
            @click=${() => (this._offering = null)}
          >
            ✕
          </button>
        </div>
      </div>
    `;
  }

  /** "Lina offers you Bins · +10 ⭐ [Take over] [✕]" */
  private _incomingRows(idx: number) {
    const persons = this._config?.persons ?? [];
    return this._incoming(idx).map((o) => {
      const from = this._personIndexByKey(o.from);
      const name = from >= 0 ? this._personName(persons[from], from) : o.from;
      return html`
        <div class="offer-in">
          <span class="offer-in-text"
            >🔁 ${name} ${this._t("swap_incoming")} <b>${o.chore}</b>${
              o.points ? ` · +${o.points} ⭐` : ""
            }</span
          >
          <button class="reward-btn approve" @click=${() => this._answerOffer(o.id, true)}>
            ${this._t("swap_take")}
          </button>
          <button
            class="reward-btn deny"
            title=${this._t("swap_decline")}
            @click=${() => this._answerOffer(o.id, false)}
          >
            ✕
          </button>
        </div>
      `;
    });
  }

  /** The 🔁 button of a chore (or ✕ to withdraw its open offer); nothing if it can't move. */
  private _swapButton(owned: OwnedItem, kid = false) {
    const turn = this._swapTurn(owned);
    if (!turn || turn.handedBy !== undefined) return nothing;
    const open = this._openOffer(owned.entity, owned.item);
    const stop = (e: Event) => e.stopPropagation();
    return open
      ? html`<button
          class="swap-btn ${kid ? "kid" : ""}"
          title=${this._t("swap_withdraw")}
          aria-label=${this._t("swap_withdraw")}
          @click=${(e: Event) => {
            stop(e);
            this._answerOffer(open.id, false);
          }}
          @keydown=${stop}
        >
          ✕
        </button>`
      : html`<button
          class="swap-btn ${kid ? "kid" : ""}"
          title=${this._t("swap")}
          aria-label=${this._t("swap")}
          @click=${(e: Event) => {
            stop(e);
            this._startOffer(owned, turn.now);
          }}
          @keydown=${stop}
        >
          ${this._clean() && !kid ? CYCLE_ICON : "🔁"}
        </button>`;
  }

  /** "⏳ offered to Ben · +10" while an offer for this chore is open. */
  private _offerNote(owned: OwnedItem): string | undefined {
    if (!this._swapTurn(owned)) return undefined;
    const open = this._openOffer(owned.entity, owned.item);
    if (!open) return undefined;
    const persons = this._config?.persons ?? [];
    const to = this._personIndexByKey(open.to);
    const name = to >= 0 ? this._personName(persons[to], to) : open.to;
    return `⏳ ${this._t("swap_offered")} ${name}${open.points ? ` · +${open.points}` : ""}`;
  }

  private _canSetDue(entity: string): boolean {
    const sf = this.hass?.states[entity]?.attributes?.supported_features;
    if (typeof sf !== "number") return true;
    return (sf & TODO_SET_DUE_DATE) !== 0;
  }

  /** Writes already sent this round, so a slow refetch does not repeat them. */
  private _rotSent = new Set<string>();

  /** Keep every rotation chore in the current round (see rotation.ts). */
  private _maintainRotation(): void {
    const c = this._config;
    if (!c?.rotation || c.rotation_reset === false || !this.hass) return;
    const period = this._rotationPeriod();
    const bounds = roundBounds(roundIndex(new Date(), period), period);
    for (const entity of this._rotationLists()) {
      const items = this._items[entity];
      if (!items || !this._isReady(entity)) continue;
      if (!this._canToggle(entity) || !this._canSetDue(entity)) continue;
      for (const item of items) {
        const fix = roundFix(item, bounds);
        if (!fix) continue;
        const key = `${entity}|${item.uid}|${bounds.end}`;
        if (this._rotSent.has(key)) continue;
        this._rotSent.add(key);
        this.hass
          .callService("todo", "update_item", { entity_id: entity, item: item.uid, ...fix })
          .catch(() => this._rotSent.delete(key));
      }
    }
  }

  /* ---- shorthand in titles: "Zimmer aufräumen @Lina +20" (title_tags) -- */

  private _tagCache?: {
    items: Record<string, TodoItem[]>;
    config: FamilyTaskConfig;
    hass?: HomeAssistant;
    names: string;
    map: Map<string, TitleTags>;
  };

  /** What each person can be called after "@". */
  private _personNames(): PersonNames[] {
    return (this._config?.persons ?? []).map((p) => ({
      name: p.name,
      person: p.person,
      friendly: p.person
        ? (this.hass?.states[p.person]?.attributes?.friendly_name as string | undefined)
        : undefined,
    }));
  }

  /** The shorthand of every loaded task that has some, by "entity|uid"; empty while off. */
  private _tagMap(): ReadonlyMap<string, TitleTags> {
    const cfg = this._config;
    if (!cfg?.title_tags) return NO_TAGS;
    const c = this._tagCache;
    if (c && c.items === this._items && c.config === cfg) {
      if (c.hass === this.hass) return c.map;
      if (JSON.stringify(this._personNames()) === c.names) {
        c.hass = this.hass;
        return c.map;
      }
    }
    const names = this._personNames();
    const keys = nameKeys(names);
    const map = new Map<string, TitleTags>();
    for (const [entity, items] of Object.entries(this._items)) {
      for (const item of items) {
        const tags = parseTags(item.summary, keys);
        if (tags.title !== item.summary) map.set(`${entity}|${item.uid}`, tags);
      }
    }
    this._tagCache = {
      items: this._items,
      config: cfg,
      hass: this.hass,
      names: JSON.stringify(names),
      map,
    };
    return map;
  }

  /** The persons a task's "@" names, or undefined when it names nobody (its list decides). */
  private _taggedFor(entity: string, item: TodoItem): number[] | undefined {
    const who = this._tagMap().get(`${entity}|${item.uid}`)?.persons;
    return who?.length ? who : undefined;
  }

  /** What a task is worth: its "+N", else points_per_task. */
  private _pointsOf(entity: string, item: TodoItem): number {
    return (
      this._tagMap().get(`${entity}|${item.uid}`)?.points ??
      this._config?.points_per_task ??
      DEFAULT_POINTS
    );
  }

  /** A task as the card shows it: without its shorthand, and private ones without their title. */
  private _shown(entity: string, item: TodoItem): TodoItem {
    const tags = this._tagMap().get(`${entity}|${item.uid}`);
    const shown = tags ? { ...item, summary: tags.title } : item;
    if (!this._isPrivate(item)) return shown;
    // "!" still marks it important; everything else stays with the list
    const mark = isMarkedImportant(item.summary) ? "! " : "";
    return {
      ...shown,
      summary: `${mark}${this._t("private")}`,
      description: undefined,
      private: true,
    };
  }

  /** A private pattern in the title or the description (case ignored). */
  private _isPrivate(item: TodoItem): boolean {
    const pats = this._config?.private_patterns;
    if (!Array.isArray(pats) || pats.length === 0) return false;
    const text = `${item.summary ?? ""} ${item.description ?? ""}`.toLowerCase();
    return pats.some((p) => {
      const pat = String(p).trim().toLowerCase();
      return pat.length > 0 && text.includes(pat);
    });
  }

  /** Every list the card shows tasks from: the persons' lists and the rotation lists. */
  private _shownLists(): string[] {
    const all = new Set<string>();
    for (const p of this._config?.persons ?? []) for (const e of listsOf(p)) all.add(e);
    for (const e of this._rotationLists()) all.add(e);
    return [...all];
  }

  /** Tasks whose "@" names this person, from any list the card shows. */
  private _taggedTasks(idx: number): OwnedItem[] {
    if (!this._config?.title_tags) return [];
    const out: OwnedItem[] = [];
    for (const entity of this._shownLists()) {
      for (const item of this._items[entity] ?? []) {
        if (this._taggedFor(entity, item)?.includes(idx)) out.push({ entity, item });
      }
    }
    return out;
  }

  /**
   * A task typed into a person's column, on a list others share too, gets
   * "@Name" (title_tags on): so it lands with that person, not with everyone.
   */
  private _tagNew(text: string, entity: string, idx: number): string {
    const cfg = this._config;
    if (!cfg?.title_tags || idx < 0) return text;
    const sharing = cfg.persons.filter((p) => this._ownLists(p).includes(entity)).length;
    if (sharing < 2) return text;
    const names = this._personNames();
    if (parseTags(text, nameKeys(names)).persons.length) return text; // says whose it is
    const tag = tagFor(idx, names, this._personName(cfg.persons[idx], idx));
    return tag ? `${text} ${tag}` : text;
  }

  private async _addTask(entity: string, input: HTMLInputElement, idx = -1): Promise<void> {
    if (!this.hass) return;
    const typed = input.value.trim();
    if (!typed) return;
    input.value = "";
    try {
      await this.hass.callService("todo", "add_item", {
        entity_id: entity,
        item: this._tagNew(typed, entity, idx),
      });
      this._sig[entity] = ""; // force a refetch so the new item appears
      this._refresh();
    } catch (err) {
      input.value = typed; // restore on failure
    }
  }

  /** Split a person's lists into tasks + shopping trips and tally points. */
  private _personView(p: PersonConfig): PersonView {
    const cfg = this._config!;
    const shopPts = cfg.shopping_points ?? cfg.points_per_task ?? DEFAULT_POINTS;
    const shopping = this._shoppingSet();
    const idx = cfg.persons.indexOf(p);

    const rawOpen: OwnedItem[] = [];
    const tasksDone: OwnedItem[] = [];
    const shopOpen: ShoppingEntry[] = [];
    let earned = 0;

    for (const entity of this._ownLists(p)) {
      // A task whose "@" names someone is theirs, wherever it is (see below).
      const items: OwnedItem[] = (this._items[entity] ?? [])
        .filter((item) => !this._taggedFor(entity, item))
        .map((item) => ({ entity, item: this._shown(entity, item) }));
      if (shopping.has(entity)) {
        const open = items.filter((o) => o.item.status !== "completed");
        const done = items.filter((o) => o.item.status === "completed");
        if (open.length > 0) shopOpen.push({ entity, name: this._listName(entity), open });
        // Best-effort, stateless: a trip counts as done when items were checked
        // off and none remain open. Real points history moves to the integration.
        else if (done.length > 0) earned += shopPts;
      } else {
        const filter = this._listFilter(p, entity);
        for (const o of items) {
          if (o.item.status === "completed") {
            tasksDone.push(o);
            earned += this._pointsOf(entity, o.item);
          } else if (this._visible(o.item, filter)) rawOpen.push(o);
        }
      }
    }
    // Rotation chores earn no live points: they reopen every round, and points
    // that vanish each Monday would only hurt. The points ledger keeps them.
    const rot = this._rotationLists();
    // Tasks named for this person ("@Lina") from any list the card shows; an
    // item of a shopping list leaves the trip and becomes a task of its own.
    for (const { entity, item } of this._taggedTasks(idx)) {
      const o = { entity, item: this._shown(entity, item) };
      const rotating = rot.includes(entity);
      if (item.status === "completed") {
        tasksDone.push(o);
        if (!rotating) earned += this._pointsOf(entity, item);
      } else if (rotating || this._visible(item, this._listFilter(p, entity))) rawOpen.push(o);
    }
    // Rotation chores this person has this round.
    if (rot.length) {
      const map = this._rotationMap();
      for (const entity of rot) {
        for (const item of this._items[entity] ?? []) {
          if (map.get(`${entity}|${item.uid}`)?.now !== idx) continue;
          const o = { entity, item: this._shown(entity, item) };
          (item.status === "completed" ? tasksDone : rawOpen).push(o);
        }
      }
    }
    // Sort, then context rules can hide, highlight or flag open tasks as urgent.
    const tasksOpen = this._decorate(this._sortOpen(rawOpen));

    const counts = {
      tasksOpen,
      tasksDone,
      shopOpen,
      openCount: tasksOpen.length + shopOpen.length,
    };
    if (this._backendOn()) {
      // Points live in the ledger: kept when lists are cleared, chores count too.
      const l = this._ledger(this._personKey(p, idx));
      const booked = l?.earned ?? 0;
      const spent = l?.redeemed ?? 0;
      const reserved = l?.reserved ?? 0;
      return {
        ...counts,
        earned: booked,
        spent,
        // what is still spendable; points handed over for chores count here
        balance: booked - spent - reserved + (l?.transferred ?? 0),
        hasWallet: true,
        requests: l?.pending ?? [],
        weekPoints: l?.weekPoints ?? 0,
        monthPoints: l?.monthPoints ?? 0,
        streak: l?.streak ?? 0,
      };
    }
    const hasWallet = !!p.points_entity;
    const spent = hasWallet ? this._spent(p) : 0;
    return { ...counts, earned, spent, balance: earned - spent, hasWallet };
  }

  /* ---- points ledger (optional Family Task Card Integration) -------- */

  /** Opt-in, and only while the integration is actually installed. */
  private _backendOn(): boolean {
    return !!this._config?.points_backend && !!this.hass?.services?.family_tasks?.award;
  }

  /** How a person is named in the ledger: their person.* entity, else their name. */
  private _personKey(p: PersonConfig, idx: number): string {
    return p.person || p.name || `person_${idx + 1}`;
  }

  private _ledgerCache?: { states: unknown; map: Map<string, LedgerView> };

  /** Points and open requests of a person, read from their ledger sensor. */
  private _ledger(key: string): LedgerView | undefined {
    const states = this.hass?.states ?? {};
    if (this._ledgerCache?.states !== states) {
      const map = new Map<string, LedgerView>();
      for (const st of Object.values(states)) {
        const a = st.attributes ?? {};
        if (!st.entity_id?.startsWith("sensor.") || typeof a.person !== "string") continue;
        if (typeof a.earned !== "number") continue;
        map.set(a.person, {
          earned: a.earned,
          redeemed: Number(a.redeemed) || 0,
          reserved: Number(a.reserved) || 0,
          transferred: Number(a.transferred) || 0,
          pending: Array.isArray(a.pending) ? (a.pending as PendingRequest[]) : [],
          offers: Array.isArray(a.offers) ? (a.offers as ChoreOffer[]) : [],
          weekPoints: Number(a.week_points) || 0,
          monthPoints: Number(a.month_points) || 0,
          streak: Number(a.streak) || 0,
        });
      }
      this._ledgerCache = { states, map };
    }
    return this._ledgerCache.map.get(key);
  }

  /** The ledger key of a checked-off task; a rotating chore counts once per round. */
  private _awardKey(entity: string, item: TodoItem): string {
    if (!this._rotationLists().includes(entity)) return `${entity}|${item.uid}`;
    const period = this._rotationPeriod();
    return `${entity}|${item.uid}|${roundBounds(roundIndex(new Date(), period), period).end}`;
  }

  /**
   * The ledger keys of a checked-off task: one per person it is for. A task
   * named for several persons ("@Mama @Papa") pays each of them; the first
   * keeps the plain key.
   */
  private _awardKeys(entity: string, item: TodoItem): string[] {
    const base = this._awardKey(entity, item);
    const who = this._taggedFor(entity, item);
    if (!who || who.length < 2) return [base];
    const persons = this._config!.persons;
    return who.map((i, n) => (n === 0 ? base : `${base}|${this._personKey(persons[i], i)}`));
  }

  /** Keys already sent this session; the integration ignores repeats anyway. */
  private _reported = new Set<string>();

  private _award(key: string, personIdx: number, points: number, task: string): void {
    if (this._reported.has(key) || !this.hass) return;
    this._reported.add(key);
    const p = this._config!.persons[personIdx];
    // On failure the key stays marked; the next page load tries again.
    this.hass
      .callService("family_tasks", "award", {
        key,
        person: this._personKey(p, personIdx),
        points,
        task,
      })
      .catch(() => undefined);
  }

  /**
   * Report every checked-off task the card can see, also ones checked off in
   * another app. Repeats are harmless: the ledger books each key once.
   */
  private _reportCompletions(): void {
    if (!this._backendOn()) return;
    const cfg = this._config!;
    const shopping = this._shoppingSet();
    const rot = this._rotationLists();
    const period = this._rotationPeriod();
    const bounds = roundBounds(roundIndex(new Date(), period), period);
    const title = (entity: string, item: TodoItem) => this._shown(entity, item).summary;
    cfg.persons.forEach((p, idx) => {
      for (const entity of this._ownLists(p)) {
        if (shopping.has(entity)) continue; // trips are booked when completed in the card
        for (const item of this._items[entity] ?? []) {
          if (item.status !== "completed" || this._taggedFor(entity, item)) continue;
          this._award(
            `${entity}|${item.uid}`,
            idx,
            this._pointsOf(entity, item),
            title(entity, item),
          );
        }
      }
    });
    // A task named for persons ("@Lina") pays each of them, from any list; a
    // rotating one only this round: last round's are reopened, not paid again.
    if (cfg.title_tags) {
      for (const entity of this._shownLists()) {
        for (const item of this._items[entity] ?? []) {
          const who = this._taggedFor(entity, item);
          if (!who || item.status !== "completed") continue;
          if (rot.includes(entity) && roundFix(item, bounds)) continue;
          const keys = this._awardKeys(entity, item);
          const pts = this._pointsOf(entity, item);
          who.forEach((i, n) => this._award(keys[n], i, pts, title(entity, item)));
        }
      }
    }
    if (!rot.length) return;
    const map = this._rotationMap();
    for (const entity of rot) {
      for (const item of this._items[entity] ?? []) {
        // Only chores of this round: last round's are reopened, not credited again.
        if (item.status !== "completed" || roundFix(item, bounds)) continue;
        const a = map.get(`${entity}|${item.uid}`);
        if (!a) continue;
        const key = this._awardKey(entity, item);
        this._award(key, a.now, this._pointsOf(entity, item), title(entity, item));
        if (this._catchUpOn()) this._noteCover(key, a, title(entity, item));
      }
    }
  }

  /** Covers / chores done in return already sent this session. */
  private _coverSent = new Set<string>();

  /** Tell the ledger who covered for whom, or that a chore evened it out (catch_up). */
  private _noteCover(key: string, a: RotationTurn, chore: string): void {
    const persons = this._config!.persons;
    const who = (i: number) => this._personKey(persons[i], i);
    if (!this.hass || this._coverSent.has(key)) return;
    if (a.covers !== undefined) {
      this._coverSent.add(key);
      this.hass
        .callService("family_tasks", "cover", {
          key,
          person: who(a.now),
          absent: who(a.covers),
          chore,
        })
        .catch(() => this._coverSent.delete(key));
    } else if (a.evens !== undefined) {
      this._coverSent.add(key);
      this.hass
        .callService("family_tasks", "even_out", { key, person: who(a.now), helper: who(a.evens) })
        .catch(() => this._coverSent.delete(key));
    }
  }

  /** The filter for one of a person's lists: its own settings, else the card's. */
  private _listFilter(p: PersonConfig, entity: string): ListFilter {
    const ref = listRefs(p).find((r) => typeof r !== "string" && r.entity === entity);
    const own: ListFilter = typeof ref === "object" ? ref : {};
    return {
      hide_undated: own.hide_undated ?? this._config?.hide_undated,
      show_within: own.show_within ?? this._config?.show_within,
    };
  }

  /** Should an open task show? Overdue tasks always do. */
  private _visible(item: TodoItem, f: ListFilter): boolean {
    const due = parseDue(item.due);
    if (!due) return !f.hide_undated;
    if (typeof f.show_within !== "number" || f.show_within < 0) return true;
    return isOverdue(item) || daysFromToday(due.day) <= f.show_within;
  }

  /** Index of the person a (non-rotation) list belongs to, or -1. */
  private _ownerIndex(entity: string): number {
    return (this._config?.persons ?? []).findIndex((p) => this._ownLists(p).includes(entity));
  }

  /** Points already redeemed, read from the person's input_number (0 if unset). */
  private _spent(p: PersonConfig): number {
    if (!p.points_entity) return 0;
    const n = Number(this.hass?.states[p.points_entity]?.state);
    return isNaN(n) ? 0 : n;
  }

  /** Order open items by the configured sort (before flag-ranking). */
  private _sortOpen(items: OwnedItem[]): OwnedItem[] {
    const mode = this._config?.sort ?? "manual";
    if (mode === "manual") return items;
    const dueKey = (it: TodoItem) => {
      const due = parseDue(it.due);
      return due ? (due.at ?? due.day).getTime() : Infinity;
    };
    const arr = [...items];
    if (mode === "alpha") arr.sort((a, b) => a.item.summary.localeCompare(b.item.summary));
    else if (mode === "due") arr.sort((a, b) => dueKey(a.item) - dueKey(b.item));
    return arr;
  }

  /** Apply context rules + overdue/due-soon detection to open tasks; drop hidden ones. */
  private _decorate(open: OwnedItem[]): DecoratedItem[] {
    const rules = this._config?.context_rules ?? [];
    const overdueOn = this._config?.highlight_overdue !== false;
    const dueSoonDays = this._config?.due_soon;
    const out: DecoratedItem[] = [];

    for (const o of open) {
      let hidden = false;
      let flag: ContextFlag = "none";
      let label: string | undefined;

      for (const rule of rules) {
        if (!ruleApplies(rule, o.item.summary, o.entity)) continue;
        if (!ruleConditionMet(rule, this.hass?.states[rule.entity])) continue;
        if (rule.effect === "hide") {
          hidden = true;
          break;
        }
        if (rule.effect === "urgent") {
          flag = "urgent";
          label = rule.label ?? label;
        } else if (rule.effect === "highlight" && flag !== "urgent") {
          flag = "highlight";
          label = label ?? rule.label;
        }
      }
      if (hidden) continue;

      if (flag === "none" && dueSoonDays && dueSoon(o.item, dueSoonDays)) {
        flag = "highlight";
        label = label ?? this._t("due_soon");
      }
      if (overdueOn && isOverdue(o.item)) {
        flag = "urgent";
        label = label ?? this._t("overdue");
      }
      out.push({ ...o, flag, label });
    }

    // Urgent first, then highlighted, then the rest — order within stays stable.
    const rank = (f: ContextFlag) => (f === "urgent" ? 0 : f === "highlight" ? 1 : 2);
    return out
      .map((d, i) => ({ d, i }))
      .sort((a, b) => rank(a.d.flag) - rank(b.d.flag) || a.i - b.i)
      .map(({ d }) => d);
  }

  /** Complete a whole shopping trip: check off every open item (syncs to source). */
  private async _completeShopping(entry: ShoppingEntry): Promise<void> {
    await Promise.all(entry.open.map((o) => this._toggle(o.entity, o.item, true)));
    const owner = this._ownerIndex(entry.entity);
    if (this._backendOn() && owner >= 0) {
      const cfg = this._config!;
      const pts = cfg.shopping_points ?? cfg.points_per_task ?? DEFAULT_POINTS;
      const today = new Date().toLocaleDateString("sv"); // YYYY-MM-DD, local
      this._award(`${entry.entity}|trip|${today}`, owner, pts, entry.name);
    }
    this._fireCelebrate("task", { name: this._ownerName(entry.entity), task: entry.name });
  }

  /* ---- reward shop ------------------------------------------------ */

  private _rewards(): Reward[] {
    return this._config?.rewards ?? [];
  }

  /** Rewards are requested and approved by push (needs the points ledger). */
  private _approvalOn(): boolean {
    return (
      this._backendOn() &&
      !!this._config?.reward_approval &&
      !!this.hass?.services?.family_tasks?.request_reward
    );
  }

  private _hasPin(): boolean {
    const pin = this._config?.parent_pin;
    return pin !== undefined && pin !== null && pin !== "";
  }

  /** Ask for a reward: points are reserved, the parents decide by push. */
  private async _requestReward(personIdx: number, reward: Reward): Promise<void> {
    const p = this._config?.persons[personIdx];
    if (!p || !this.hass) return;
    this._celebrate();
    try {
      await this.hass.callService("family_tasks", "request_reward", {
        person: this._personKey(p, personIdx),
        points: reward.cost,
        reward: reward.name,
      });
    } catch (err) {
      this._shopPerson = personIdx; // e.g. too few points left
    }
  }

  /** A parent decides a request in the card (only offered with a parent PIN). */
  private _startDecide(personIdx: number, requestId: string, approve: boolean): void {
    this._pending = { personIdx, requestId, approve };
    this._pin = "";
    this._pinError = false;
  }

  private async _decide(requestId: string, approve: boolean): Promise<void> {
    if (!this.hass) return;
    await this.hass.callService("family_tasks", approve ? "approve" : "deny", {
      request_id: requestId,
    });
  }

  /** Start redeeming: ask for the parent PIN, or redeem directly if none set. */
  private _startRedeem(personIdx: number, reward: Reward): void {
    if (this._approvalOn()) {
      this._requestReward(personIdx, reward);
      return;
    }
    const pin = this._config?.parent_pin;
    if (pin === undefined || pin === null || pin === "") {
      this._doRedeem(personIdx, reward);
      return;
    }
    this._pending = { personIdx, reward };
    this._pin = "";
    this._pinError = false;
  }

  private _confirmRedeem(): void {
    if (!this._pending) return;
    if (this._pin === String(this._config?.parent_pin ?? "")) {
      const action = this._pending;
      if ("requestId" in action) {
        this._cancelRedeem();
        this._decide(action.requestId, action.approve);
      } else {
        this._doRedeem(action.personIdx, action.reward);
      }
    } else {
      this._pinError = true;
    }
  }

  private _cancelRedeem(): void {
    this._pending = null;
    this._pin = "";
    this._pinError = false;
  }

  /** Deduct the reward's cost by raising the person's SPENT input_number. */
  private async _doRedeem(personIdx: number, reward: Reward): Promise<void> {
    const p = this._config?.persons[personIdx];
    if (!p || !this.hass) return;
    if (this._backendOn()) {
      this._pending = null;
      this._pin = "";
      this._pinError = false;
      this._celebrate();
      try {
        await this.hass.callService("family_tasks", "redeem", {
          person: this._personKey(p, personIdx),
          points: reward.cost,
          reward: reward.name,
        });
        this._fireCelebrate("reward", { name: this._personName(p, personIdx), task: reward.name });
      } catch (err) {
        this._shopPerson = personIdx; // e.g. too few points: leave the shop open
      }
      return;
    }
    if (!p.points_entity) return;
    const newSpent = this._spent(p) + reward.cost;
    this._pending = null;
    this._pin = "";
    this._pinError = false;
    this._celebrate();
    try {
      await this.hass.callService("input_number", "set_value", {
        entity_id: p.points_entity,
        value: newSpent,
      });
      this._fireCelebrate("reward", { name: this._personName(p, personIdx), task: reward.name });
    } catch (err) {
      // Leave the shop open so the parent can retry.
      this._shopPerson = personIdx;
    }
  }

  private _personName(p: PersonConfig, idx: number): string {
    return (
      p.name ||
      (p.person ? (this.hass?.states[p.person]?.attributes?.friendly_name as string) : "") ||
      `${this._t("person_fallback")} ${idx + 1}`
    );
  }

  private async _toggle(entityId: string, item: TodoItem, silent = false): Promise<void> {
    if (!this.hass) return;
    const status = item.status === "completed" ? "needs_action" : "completed";
    // Optimistic update for instant feedback; _refresh reconciles on state change.
    const key = `${entityId}|${item.uid}`;
    const sent: { status: TodoItem["status"] } = { status };
    this._sending.set(key, sent);
    if (status === "completed") {
      for (const i of this._ownersOf(entityId, item)) this._checkedHere.add(i);
    }
    this._items = {
      ...this._items,
      [entityId]: (this._items[entityId] ?? []).map((it) =>
        it.uid === item.uid ? { ...it, status } : it,
      ),
    };
    try {
      await this.hass.callService("todo", "update_item", {
        entity_id: entityId,
        item: item.uid,
        status,
      });
      if (status === "needs_action" && this._backendOn()) {
        // Unchecked in the card: take the points back (a reopened chore keeps them).
        for (const key of this._awardKeys(entityId, item)) {
          this._reported.delete(key);
          await this.hass.callService("family_tasks", "revoke", { key });
        }
      }
      if (status === "completed" && !silent) {
        this._fireCelebrate("task", { name: this._ownerName(entityId, item), task: item.summary });
      }
    } catch (err) {
      // Revert on failure.
      this._sig[entityId] = "";
      this._refresh();
    } finally {
      if (this._sending.get(key) === sent) this._sending.delete(key);
    }
  }

  protected render() {
    if (!this._config) return nothing;
    const cfg = this._config;
    if (this._night) return this._renderNight();
    if (cfg.kiosk && cfg.persons.length > 0) return this._renderKiosk();
    if (cfg.kid_mode && cfg.persons.length > 0) return this._renderKid();
    if (cfg.eisenhower) return this._renderMatrix();
    let familyEarned = 0;
    const columns = cfg.persons.map((p, idx) => {
      const view = this._personView(p);
      familyEarned += view.earned;
      return { p, idx, view };
    });
    const showDone = cfg.show_completed;
    const clean = this._clean();
    let visible = cfg.hide_empty
      ? columns.filter((c) => c.view.openCount > 0 || (showDone && c.view.tasksDone.length > 0))
      : columns;
    // Clean: the person picked in the segmented control, or everyone.
    const pick = clean && this._segmentsShown(columns.length) ? this._cleanPick : null;
    if (pick !== null && columns.some((c) => c.idx === pick)) {
      visible = columns.filter((c) => c.idx === pick);
    }

    // The editor suggests "Family tasks" as title – don't say it twice.
    const title = (cfg.title || CARD_NAME).trim();
    const sub = clean
      ? this._cleanSubtitle(visible.reduce((n, c) => n + c.view.openCount, 0))
      : this._t("subtitle");
    return html`
      <ha-card class=${this._themeClass()}>
        <div class="head">
          <div class="badge">🧹</div>
          <div class="head-text">
            <div class="title">${title}</div>
            ${sub.toLowerCase() !== title.toLowerCase() ? html`<div class="sub">${sub}</div>` : nothing}
          </div>
          ${this._goalBar(familyEarned)}
        </div>
        ${clean ? this._segments(columns) : nothing}

        <div class="board">${visible.map((c) => this._column(c.p, c.idx, c.view))}</div>
        ${this._leaderboard(columns)} ${this._fairness(columns)}
      </ha-card>
    `;
  }

  /* ---- style: clean ------------------------------------------------- */

  /** The person shown alone in the clean design, or null for everyone. */
  @state() private _cleanPick: number | null = null;

  /** A segmented control shows 2 to 5 persons, plus "All". */
  private _segmentsShown(persons: number): boolean {
    return persons >= 2 && persons <= 5;
  }

  /** Clean: "All · Lina · Ben · Mom" to show one person or everyone. */
  private _segments(columns: { p: PersonConfig; idx: number }[]) {
    if (!this._segmentsShown(columns.length)) return nothing;
    const items = [
      { label: this._t("all"), idx: null as number | null },
      ...columns.map((c) => ({ label: this._personName(c.p, c.idx), idx: c.idx as number | null })),
    ];
    return html`
      <div class="seg" role="group" aria-label=${this._t("show_whom")}>
        ${items.map((it) => {
          const on = this._cleanPick === it.idx;
          return html`<button
            type="button"
            class="seg-btn ${on ? "on" : ""}"
            aria-pressed=${on ? "true" : "false"}
            @click=${() => {
              this._cleanPick = it.idx;
            }}
          >
            ${it.label}
          </button>`;
        })}
      </div>
    `;
  }

  /** Clean header: today's date and how many tasks are open. */
  private _cleanSubtitle(open: number): string {
    const lang = this.hass?.locale?.language || "de";
    const day = new Intl.DateTimeFormat(lang, {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(new Date());
    return `${day} · ${open} ${this._t("open")}`;
  }

  /* ---- Eisenhower view (parents) ------------------------------------ */

  /**
   * Every open task of the card in a 2×2 grid. Urgent comes from the due date
   * (overdue or due within `urgent_within` days); important is set by hand —
   * a "!" at the start of the title, or `important: true` on a list.
   */
  private _renderMatrix() {
    const cfg = this._config!;
    const urgentDays = cfg.urgent_within ?? DEFAULT_URGENT_DAYS;
    type Entry = { o: DecoratedItem; idx: number; who: string[]; important: boolean };
    // A list several persons share shows each task once, with all their names.
    const tasks = new Map<string, Entry>();
    const columns = cfg.persons.map((p, idx) => ({ p, idx, view: this._personView(p) }));
    columns.forEach(({ p, idx, view }) => {
      for (const o of view.tasksOpen) {
        const key = `${o.entity}|${o.item.uid}`;
        const name = this._personName(p, idx);
        const important = this._listImportant(p, o.entity);
        const known = tasks.get(key);
        if (!known) tasks.set(key, { o, idx, who: [name], important });
        else {
          known.who.push(name);
          known.important ||= important;
        }
      }
    });
    const cells = new Map<Quadrant, Entry[]>(QUADRANTS.map((q) => [q, []]));
    for (const entry of tasks.values()) {
      const { item, flag } = entry.o;
      const due = parseDue(item.due);
      // urgent: overdue, due soon, or marked urgent by a context rule
      const urgent =
        flag === "urgent" || isOverdue(item) || (!!due && daysFromToday(due.day) <= urgentDays);
      const important = entry.important || isMarkedImportant(item.summary);
      cells.get(quadrantOf(urgent, important))!.push(entry);
    }
    const byDue = (a: { o: DecoratedItem }, b: { o: DecoratedItem }) => {
      const da = parseDue(a.o.item.due);
      const db = parseDue(b.o.item.due);
      return (
        ((da?.at ?? da?.day)?.getTime() ?? Infinity) - ((db?.at ?? db?.day)?.getTime() ?? Infinity)
      );
    };
    return html`
      <ha-card class=${this._themeClass()}>
        <div class="head">
          <div class="badge">🧭</div>
          <div class="head-text">
            <div class="title">${cfg.title || CARD_NAME}</div>
            <div class="sub">${this._t("matrix_sub")}</div>
          </div>
        </div>
        <div class="matrix">
          <div class="quad-grid">
            ${QUADRANTS.map((q) => {
              const list = cells.get(q)!.sort(byDue);
              return html`
                <div class="quad ${q}">
                  <div class="quad-head">
                    <span>${this._tc(`quad_${q}`)}</span
                    ><span class="grp-count">${list.length}</span>
                  </div>
                  <div class="quad-hint">${this._t(`quad_${q}_hint`)}</div>
                  ${
                    list.length
                      ? list.map(({ o, idx, who }) =>
                          this._tile(
                            o,
                            personColor(cfg.persons[idx], idx),
                            false,
                            o.flag,
                            o.label,
                            {
                              title: stripImportant(o.item.summary),
                              who: who.join(" & "),
                            },
                          ),
                        )
                      : html`<div class="quad-empty">—</div>`
                  }
                </div>
              `;
            })}
          </div>
        </div>
        ${this._fairness(columns)}
      </ha-card>
    `;
  }

  /** Is this list marked important (`- entity: …, important: true`)? */
  private _listImportant(p: PersonConfig, entity: string): boolean {
    return listRefs(p).some((r) => typeof r === "object" && r.entity === entity && !!r.important);
  }

  private _leaderboard(columns: { p: PersonConfig; idx: number; view: PersonView }[]) {
    if (!this._config?.show_leaderboard || columns.length < 2) return nothing;
    const clean = this._clean();
    // Clean: plain ranks and "70 points" instead of medals and stars.
    const medals = clean ? [] : ["🥇", "🥈", "🥉"];
    // This week / month needs the points ledger; without it, rank all-time.
    const period = this._backendOn() ? (this._config?.leaderboard_period ?? "all") : "all";
    const score = (v: PersonView): number =>
      period === "week"
        ? (v.weekPoints ?? 0)
        : period === "month"
          ? (v.monthPoints ?? 0)
          : v.earned;
    const ranked = [...columns].sort((a, b) => score(b.view) - score(a.view));
    return html`
      <div class="leaderboard">
        <div class="lb-title">
          ${this._tc("leaderboard")}${
            period === "all"
              ? nothing
              : html` · ${this._t(period === "week" ? "lb_week" : "lb_month")}`
          }
        </div>
        ${ranked.map(
          (r, i) => html`
            <div class="lb-row">
              <span class="lb-rank">${medals[i] ?? `${i + 1}.`}</span>
              <span class="lb-dot" style="background:${personColor(r.p, r.idx)}"></span>
              <span class="lb-name">${this._personName(r.p, r.idx)}</span>
              <span class="lb-pts"
                >${clean ? `${score(r.view)} ${this._t("points")}` : `⭐ ${score(r.view)}`}</span
              >
            </div>
          `,
        )}
      </div>
    `;
  }

  /**
   * Fair share: what part of the work each person did, as one bar in their
   * colours – points, so a task worth more ("+30") counts for more. With an
   * agreed share per person (persons[].share) it says whether that holds.
   */
  private _fairness(columns: { p: PersonConfig; idx: number; view: PersonView }[]) {
    if (!this._config?.show_fairness || columns.length < 2) return nothing;
    // This week / month needs the points ledger; without it, count what the lists hold.
    const period = this._backendOn() ? (this._config.fairness_period ?? "week") : "all";
    const score = (v: PersonView): number =>
      Math.max(
        0,
        period === "week"
          ? (v.weekPoints ?? 0)
          : period === "month"
            ? (v.monthPoints ?? 0)
            : v.earned,
      );
    const total = columns.reduce((sum, c) => sum + score(c.view), 0);
    const fmt = new Intl.NumberFormat(this.hass?.locale?.language || "de", { style: "percent" });
    const rows = columns.map((c) => {
      const share = total > 0 ? score(c.view) / total : 0;
      const target = typeof c.p.share === "number" && c.p.share >= 0 ? c.p.share : undefined;
      // within 5 percentage points counts as "as agreed"
      const diff = target === undefined ? 0 : Math.round(share * 100) - target;
      const mark: keyof typeof FAIR_MARK =
        Math.abs(diff) <= FAIR_SLACK ? "ok" : diff > 0 ? "more" : "less";
      return { ...c, name: this._personName(c.p, c.idx), share, target, mark };
    });
    return html`
      <div class="fairness">
        <div class="lb-title">
          ${this._tc("fairness")}${
            period === "all"
              ? nothing
              : html` · ${this._t(period === "week" ? "lb_week" : "lb_month")}`
          }
        </div>
        ${
          total > 0
            ? html`<div class="fair-bar">
                  ${rows.map((r) =>
                    r.share > 0
                      ? html`<div
                          class="fair-seg"
                          style="flex:${r.share};background:${personColor(r.p, r.idx)}"
                          title="${r.name} ${fmt.format(r.share)}"
                        ></div>`
                      : nothing,
                  )}
                </div>
                <div class="fair-legend">
                  ${rows.map(
                    (r) => html`
                      <span class="fair-item">
                        <span class="lb-dot" style="background:${personColor(r.p, r.idx)}"></span>
                        <span class="fair-name">${r.name}</span>
                        <span class="fair-pct">${fmt.format(r.share)}</span>
                        ${
                          r.target === undefined
                            ? nothing
                            : html`<span
                                class="fair-target ${r.mark}"
                                title=${this._t(`fair_${r.mark}`)}
                                >${this._t("fair_target")} ${fmt.format(r.target / 100)}
                                ${FAIR_MARK[r.mark]}</span
                              >`
                        }
                      </span>
                    `,
                  )}
                </div>`
            : html`<div class="fair-none">${this._t("fair_none")}</div>`
        }
      </div>
    `;
  }

  /** "✈️ away" while a person's away_entity is on. */
  private _awayChip(idx: number) {
    if (!this._away().has(idx)) return nothing;
    return html`<span class="lvl away">${this._t("away")}</span>`;
  }

  /** "⚡ 5": days in a row with a task, from two days on (points ledger only). */
  private _streakChip(view: PersonView, big = false) {
    const n = view.streak ?? 0;
    if (!this._config?.show_streak || !this._backendOn() || n < 2) return nothing;
    return html`<span
      class="lvl streak ${big ? "kid-lvl" : ""}"
      title=${this._t("streak_title").replace("{n}", String(n))}
      >${this._clean() ? BOLT_ICON : "⚡"} ${n}</span
    >`;
  }

  /* ---- kiosk mode (wall tablet) ----------------------------------- */

  private _autoReturnSecs(): number {
    return this._config?.auto_return ?? 30;
  }

  /** Restart the inactivity timer that returns the kiosk to the idle picker. */
  private _resetKioskTimer(): void {
    if (this._kioskTimer) clearTimeout(this._kioskTimer);
    const secs = this._autoReturnSecs();
    if (!this._config?.kiosk || secs <= 0) return;
    this._kioskTimer = window.setTimeout(() => {
      this._kioskIdle = true;
    }, secs * 1000);
  }

  /** Wake the kiosk onto a person and (re)start the inactivity timer. */
  private _wakeKiosk(idx: number): void {
    this._activeKid = idx;
    this._kioskIdle = false;
    this._resetKioskTimer();
  }

  private _renderKiosk() {
    // Any interaction keeps the current person on screen; inactivity returns
    // to the "who's there?" picker.
    const keepAwake = () => {
      if (!this._kioskIdle) this._resetKioskTimer();
    };
    const body = this._kioskIdle ? this._renderKioskPicker() : this._renderKid();
    return html`<div class="kiosk-wrap" @pointerdown=${keepAwake} @keydown=${keepAwake}>
      ${body}
    </div>`;
  }

  private _renderKioskPicker() {
    const cfg = this._config!;
    const themeClass = this._themeClass();
    let familyEarned = 0;
    for (const p of cfg.persons) familyEarned += this._personView(p).earned;
    return html`
      <ha-card class="kiosk-idle ${themeClass}">
        <div class="kiosk-title">${this._t("who_is_it")}</div>
        <div class="kiosk-people">${cfg.persons.map((p, idx) => this._kioskAvatar(p, idx))}</div>
        <div class="kiosk-foot">⭐ ${familyEarned}</div>
      </ha-card>
    `;
  }

  private _kioskAvatar(p: PersonConfig, idx: number) {
    const color = personColor(p, idx);
    const name = this._personName(p, idx);
    const st = p.person ? this.hass?.states[p.person] : undefined;
    const pic = st?.attributes?.entity_picture as string | undefined;
    const initials = name.slice(0, 2).toUpperCase();
    const open = this._personView(p).openCount;
    return html`
      <button class="kiosk-person" @click=${() => this._wakeKiosk(idx)}>
        ${
          pic
            ? html`<div
                class="kiosk-av"
                style="background-image:url('${pic}');box-shadow:0 0 0 4px ${color}"
              ></div>`
            : html`<div class="kiosk-av initials" style="background:${color}">${initials}</div>`
        }
        <div class="kiosk-name">${name}</div>
        <div class="kiosk-open">${open ? html`${open} ${this._t("open")}` : "✓"}</div>
      </button>
    `;
  }

  public connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("pointerdown", this._onNightTap);
    this.addEventListener("click", this._onNightClick, true);
    // the night screen's clock, and the switch at night_start / night_end
    if (!this._nightTimer) this._nightTimer = window.setInterval(() => this._nightTick(), 30_000);
    // Back on screen (e.g. after another dashboard view): count down again.
    if (this._config?.kiosk && !this._kioskIdle) this._resetKioskTimer();
  }

  private _nightTick(): void {
    if (this._config?.night_start && this._config?.night_end) this.requestUpdate();
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("pointerdown", this._onNightTap);
    this.removeEventListener("click", this._onNightClick, true);
    if (this._nightTimer) {
      clearInterval(this._nightTimer);
      this._nightTimer = undefined;
    }
    if (this._burstTimer) clearTimeout(this._burstTimer);
    this._burst = false;
    if (this._kioskTimer) clearTimeout(this._kioskTimer);
  }

  /* ---- kid mode --------------------------------------------------- */

  private _renderKid() {
    const cfg = this._config!;
    const persons = cfg.persons;
    const idx = Math.min(this._activeKid, persons.length - 1);
    const p = persons[idx];
    const color = personColor(p, idx);
    const name = this._personName(p, idx);
    const view = this._personView(p);
    const earned = view.earned;
    const openCount = view.openCount;
    const goal = p.goal ?? cfg.goal;
    const pct = goal && goal > 0 ? Math.min(100, Math.round((earned / goal) * 100)) : 0;
    const allDone = openCount === 0;
    const hasShop = this._rewards().length > 0;
    const points = view.hasWallet ? view.balance : earned;
    const lvl = this._levelInfo(earned);

    return html`
      <ha-card class="kid ${this._themeClass()}" style="--pc:${color}">
        ${
          persons.length > 1
            ? html`<div class="kid-people">
                ${persons.map((pp, i) => this._kidAvatar(pp, i, i === idx))}
              </div>`
            : nothing
        }

        <div class="kid-hero">
          ${this._kidAvatar(p, idx, false, true)}
          <div class="kid-hero-text">
            <div class="kid-name">
              ${name}${lvl ? html`<span class="lvl kid-lvl">${lvl.emoji} L${lvl.level}</span>` : nothing}${this._streakChip(view, true)}
            </div>
            <div class="kid-stars">
              ${view.hasWallet ? "💰" : "⭐"}
              ${points}${openCount ? html` · ${openCount} ${this._t("open")}` : nothing}
            </div>
          </div>
          ${
            hasShop
              ? html`<button
                  class="kid-shop-btn ${this._kidShopOpen ? "active" : ""}"
                  title=${this._t("rewards")}
                  @click=${() => {
                    this._kidShopOpen = !this._kidShopOpen;
                    this._cancelRedeem();
                  }}
                >
                  🎁
                </button>`
              : nothing
          }
        </div>

        ${
          goal && goal > 0
            ? html`<div class="kid-bar"><div class="kid-fill" style="width:${pct}%"></div></div>`
            : nothing
        }
        ${
          hasShop && this._kidShopOpen
            ? this._shopPanel(idx, view.balance, view.hasWallet, view.requests)
            : html`<div class="kid-tasks">
                ${this._incomingRows(idx)}${this._offerPanel(idx)}
                ${
                  allDone
                    ? html`<div class="kid-alldone">
                        🎉
                        <div>${this._t("all_done_kid")}</div>
                      </div>`
                    : html`${view.shopOpen.map((s) => this._kidShopping(s, color))}
                      ${view.tasksOpen.map((o) => this._kidTask(o, color))}`
                }
              </div>`
        }
        ${this._burst ? html`<div class="burst">⭐</div>` : nothing}
      </ha-card>
    `;
  }

  private _kidAvatar(p: PersonConfig, idx: number, active: boolean, big = false) {
    const color = personColor(p, idx);
    const name = this._personName(p, idx);
    const st = p.person ? this.hass?.states[p.person] : undefined;
    const pic = st?.attributes?.entity_picture as string | undefined;
    const initials = name.slice(0, 2).toUpperCase();
    const cls = `kid-av ${big ? "big" : ""} ${active ? "active" : ""}`;
    const style = pic
      ? `background-image:url('${pic}');box-shadow:0 0 0 3px ${color}`
      : `background:${color}`;
    const inner = pic ? nothing : html`<span>${initials}</span>`;
    return big
      ? html`<div class="${cls}" style="${style}">${inner}</div>`
      : html`<button
          class="${cls}"
          style="${style}"
          title=${name}
          @click=${() => (this._activeKid = idx)}
        >
          ${inner}
        </button>`;
  }

  private _kidTask(owned: DecoratedItem, color: string) {
    const { entity, item, flag, label } = owned;
    const emoji = flag === "urgent" ? "⚠️" : this._emoji(entity, item);
    const editable = this._canToggle(entity);
    const sub = label ?? this._offerNote(owned) ?? this._rotationHint(owned);
    const swap = this._swapButton(owned, true);
    const task = html`
      <button
        class="kid-task ${flag}"
        style="--pc:${color}"
        ?disabled=${!editable}
        title=${editable ? "" : this._t("no_toggle")}
        @click=${() => this._kidComplete(entity, item)}
      >
        <span class="kid-emoji">${emoji}</span>
        <span class="kid-task-title">
          ${item.summary}${sub ? html`<span class="kid-sub">${sub}</span>` : nothing}
        </span>
        <span class="kid-check">${editable ? "◯" : "🔒"}</span>
      </button>
    `;
    return swap === nothing ? task : html`<div class="kid-row">${task}${swap}</div>`;
  }

  private _kidShopping(entry: ShoppingEntry, color: string) {
    return html`
      <button
        class="kid-task"
        style="--pc:${color}"
        @click=${() => this._kidCompleteShopping(entry)}
      >
        <span class="kid-emoji">🛒</span>
        <span class="kid-task-title">
          ${entry.name}
          <span class="kid-sub">${entry.open.length} ${this._t("items")}</span>
        </span>
        <a
          class="bring-open"
          href=${this._bringLink()}
          target="_blank"
          rel="noopener"
          @click=${(e: MouseEvent) => e.stopPropagation()}
        >
          ${this._t("open_app")}
        </a>
      </button>
    `;
  }

  private _celebrate(): void {
    this._burst = true;
    if (this._burstTimer) clearTimeout(this._burstTimer);
    this._burstTimer = window.setTimeout(() => {
      this._burst = false;
    }, 900);
  }

  /* ---- celebrate: fire HA services on a success moment ------------ */

  /** The persons a task belongs to (a rotating chore: whoever does it this round). */
  private _ownersOf(entity: string, item: TodoItem): number[] {
    const tagged = this._taggedFor(entity, item);
    if (tagged) return tagged;
    if (this._rotationLists().includes(entity)) {
      const a = this._rotationMap().get(`${entity}|${item.uid}`);
      return a ? [a.now] : [];
    }
    const persons = this._config?.persons ?? [];
    return persons.flatMap((p, i) => (this._ownLists(p).includes(entity) ? [i] : []));
  }

  /** Name of the person a task belongs to (for {name}); rotation chores go by turn. */
  private _ownerName(entity: string, item?: TodoItem): string | undefined {
    const persons = this._config?.persons ?? [];
    const tagged = item ? this._taggedFor(entity, item) : undefined;
    if (tagged) return tagged.map((i) => this._personName(persons[i], i)).join(" & ");
    if (item && this._rotationLists().includes(entity)) {
      const a = this._rotationMap().get(`${entity}|${item.uid}`);
      return a ? this._personName(persons[a.now], a.now) : undefined;
    }
    for (let i = 0; i < persons.length; i++) {
      if (this._ownLists(persons[i]).includes(entity)) return this._personName(persons[i], i);
    }
    return undefined;
  }

  private _fireCelebrate(trigger: CelebrateTrigger, vars: Vars): void {
    const c = this._config?.celebrate;
    if (!c || !this.hass || !Array.isArray(c.actions)) return;
    const on = c.on ? (Array.isArray(c.on) ? c.on : [c.on]) : ["all_done"];
    if (!on.includes(trigger)) return;
    runActions(c.actions, vars, {
      state: (entity) => this.hass?.states[entity],
      call: async (domain, service, data, target) => {
        if (this.hass) await this.hass.callService(domain, service, data, target);
      },
      wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      now: () => new Date(),
    }).catch(() => {});
  }

  /** Detect per-person "all done" transitions (open>0 -> 0) and celebrate them. */
  protected updated(): void {
    this.toggleAttribute("night", this._night);
    if (!this._config) return;

    this._applyAppearance();
    this._maintainRotation();
    this._reportCompletions();

    // Follow active_person_entity: when its state changes (NFC tag, presence,
    // a button), focus that person. Manual taps stay until the entity changes.
    const ent = this._config.active_person_entity;
    if (ent) {
      const raw = this.hass?.states[ent]?.state;
      if (raw !== this._lastActive) {
        this._lastActive = raw;
        const idx = this._activePersonIndex();
        if (idx >= 0) {
          // A tag scan / presence change picks the person and wakes the kiosk.
          if (this._config.kiosk) this._wakeKiosk(idx);
          else this._activeKid = idx;
        }
      }
    }

    // "All done" is celebrated where the last task was checked off: every open
    // dashboard sees the lists change, but the actions should run only once.
    const here = this._checkedHere;
    this._checkedHere = new Set();
    if (!this._config.celebrate) return;
    this._config.persons.forEach((p, idx) => {
      const open = this._personView(p).openCount;
      const prev = this._prevOpen[idx];
      this._prevOpen[idx] = open;
      if (here.has(idx) && prev !== undefined && prev > 0 && open === 0) {
        this._fireCelebrate("all_done", { name: this._personName(p, idx) });
      }
    });
  }

  /**
   * Appearance controls (visual editor): scale the whole card, its text and its
   * avatars/pictures independently. Defaults (all 100 %) keep today's look.
   * - scale        -> `zoom` on the host, scales everything (layout included)
   * - font_scale   -> `--ftc-fs`, multiplies the em-relative text base
   * - avatar_scale -> `--ftc-av`, multiplies avatar / picture / header-icon sizes
   */
  private _applyAppearance(): void {
    const c = this._config;
    const pct = (v: number | undefined, min: number, max: number): number => {
      const n = typeof v === "number" && isFinite(v) ? v : 100;
      return Math.min(max, Math.max(min, n)) / 100;
    };
    const fs = pct(c?.font_scale, 50, 300);
    const av = pct(c?.avatar_scale, 40, 400);
    const sc = pct(c?.scale, 40, 400);
    this.style.setProperty("--ftc-fs", String(fs));
    this.style.setProperty("--ftc-av", String(av));
    // zoom scales the whole card uniformly; clear it at 100 % so nothing lingers.
    this.style.setProperty("zoom", sc === 1 ? "" : String(sc));
    this._applyHaTheme();
  }

  /* ---- ha_theme: an installed HA theme, for this card only ---------- */

  /** The variables the chosen theme set on this card, to take back on a change. */
  private _themeVars: string[] = [];
  private _themeKey?: { name: string; theme: unknown; dark: boolean };

  /**
   * Apply the theme named by ha_theme to this card, the way Home Assistant
   * applies a theme to a view: its variables, and those of its light or dark
   * mode (`modes`), as CSS custom properties on the card. They reach into the
   * card, so every look that follows the HA theme follows this one.
   */
  private _applyHaTheme(): void {
    const name = this._config?.ha_theme?.trim() ?? "";
    const themes = this._themes();
    const theme = name ? themes?.themes?.[name] : undefined;
    const dark = !!themes?.darkMode;
    const k = this._themeKey;
    if (k && k.name === name && k.theme === theme && k.dark === dark) return;
    this._themeKey = { name, theme, dark };
    for (const v of this._themeVars) this.style.removeProperty(v);
    this._themeVars = [];
    if (!theme || typeof theme !== "object") return;
    const { modes, ...base } = theme as Record<string, unknown>;
    const mode = (modes as Record<string, Record<string, unknown>> | undefined)?.[
      dark ? "dark" : "light"
    ];
    for (const [key, val] of Object.entries({ ...base, ...(mode ?? {}) })) {
      if (typeof val !== "string" && typeof val !== "number") continue;
      const prop = `--${key}`;
      this.style.setProperty(prop, String(val));
      this._themeVars.push(prop);
    }
  }

  /** Home Assistant's themes: the installed ones, and whether dark mode is on. */
  private _themes():
    { themes?: Record<string, Record<string, unknown>>; darkMode?: boolean } | undefined {
    return (
      this.hass as unknown as {
        themes?: { themes?: Record<string, Record<string, unknown>>; darkMode?: boolean };
      }
    )?.themes;
  }

  /** Index of the person named by active_person_entity (name / entity / label), or -1. */
  private _activePersonIndex(): number {
    const ent = this._config?.active_person_entity;
    const raw = ent ? this.hass?.states[ent]?.state : undefined;
    if (!raw || ["unknown", "unavailable", ""].includes(raw)) return -1;
    const v = raw.toLowerCase();
    const persons = this._config?.persons ?? [];
    for (let i = 0; i < persons.length; i++) {
      const p = persons[i];
      if (p.person && p.person.toLowerCase() === v) return i;
      if (this._personName(p, i).toLowerCase() === v) return i;
      const fn = p.person
        ? (this.hass?.states[p.person]?.attributes?.friendly_name as string | undefined)
        : undefined;
      if (fn && fn.toLowerCase() === v) return i;
    }
    return -1;
  }

  private async _kidComplete(entity: string, item: TodoItem): Promise<void> {
    this._celebrate();
    await this._toggle(entity, item);
  }

  private async _kidCompleteShopping(entry: ShoppingEntry): Promise<void> {
    this._celebrate();
    await this._completeShopping(entry);
  }

  private _goalBar(earned: number) {
    const goal = this._config?.goal;
    // Clean: a drawn star instead of the emoji.
    const star = this._clean() ? STAR_ICON : "⭐";
    if (!goal || goal <= 0) {
      return html`<div class="fam-pts">${star} ${earned}</div>`;
    }
    const pct = Math.max(0, Math.min(100, Math.round((earned / goal) * 100)));
    return html`
      <div class="goal">
        <div class="goal-top">
          <span>${star} ${earned}</span><span class="goal-target">${this._t("goal")} ${goal}</span>
        </div>
        <div class="bar"><div class="fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }

  private _column(p: PersonConfig, idx: number, view: PersonView) {
    const color = personColor(p, idx);
    const name = this._personName(p, idx);
    const st = p.person ? this.hass?.states[p.person] : undefined;
    const pic = st?.attributes?.entity_picture as string | undefined;
    const initials = name.slice(0, 2).toUpperCase();
    const showDone = this._config?.show_completed;
    const isEmpty = view.openCount === 0 && (!showDone || view.tasksDone.length === 0);
    const hasShop = this._rewards().length > 0;
    const shopOpen = this._shopPerson === idx;
    const points = view.hasWallet ? view.balance : view.earned;
    const lvl = this._levelInfo(view.earned);
    const addEntity = this._config?.allow_add === false ? undefined : this._addEntityFor(p);
    const isActive = this._config?.active_person_entity ? this._activePersonIndex() === idx : false;

    return html`
      <div class="col ${isActive ? "active" : ""}" style="--pc:${color}">
        <div class="col-head">
          ${
            pic
              ? html`<div
                  class="avatar"
                  style="background-image:url('${pic}');box-shadow:0 0 0 2px ${color}55"
                ></div>`
              : html`<div class="avatar initials" style="background:${color}">${initials}</div>`
          }
          <div class="col-meta">
            <div class="pname">
              <span class="pname-txt">${name}</span>
              ${
                lvl
                  ? html`<span
                      class="lvl"
                      title="${this._t("level")} ${lvl.level} · ${lvl.pct}% ${this._t("to_next")}"
                      >${
                        this._clean()
                          ? `${this._t("level")} ${lvl.level}`
                          : `${lvl.emoji} L${lvl.level}`
                      }</span
                    >`
                  : nothing
              }
              ${this._streakChip(view)}${this._awayChip(idx)}
            </div>
            <div class="pstatus">
              ${view.openCount} ${this._t("open")} ·
              ${
                this._clean()
                  ? `${points} ${this._t("points")}`
                  : `${view.hasWallet ? "💰" : "⭐"} ${points}`
              }
            </div>
          </div>
          ${
            hasShop
              ? html`<button
                  class="shop-toggle ${shopOpen ? "active" : ""}"
                  title=${this._t("rewards")}
                  @click=${() => {
                    this._shopPerson = shopOpen ? null : idx;
                    this._cancelRedeem();
                  }}
                >
                  🎁
                </button>`
              : nothing
          }
        </div>

        <div class="tiles">
          ${this._incomingRows(idx)}
          ${isEmpty ? html`<div class="empty">${this._tc("all_done_board")}</div>` : nothing}
          ${view.shopOpen.map((s) => this._shoppingTile(s, color))}
          ${
            this._config!.group_by_due
              ? this._groupedTiles(idx, view.tasksOpen, color)
              : view.tasksOpen.map((o) => this._tile(o, color, false, o.flag, o.label))
          }
          ${showDone ? view.tasksDone.map((o) => this._tile(o, color, true)) : nothing}
        </div>

        ${
          addEntity
            ? html`<div class="add-row">
                <input
                  class="add-input"
                  type="text"
                  placeholder=${this._t("add_task")}
                  @keydown=${(e: KeyboardEvent) => {
                    if (e.key === "Enter")
                      this._addTask(addEntity, e.target as HTMLInputElement, idx);
                  }}
                />
              </div>`
            : nothing
        }
        ${this._offerPanel(idx)}
        ${shopOpen ? this._shopPanel(idx, view.balance, view.hasWallet, view.requests) : nothing}
      </div>
    `;
  }

  /** Expanded collapsible groups, as "personIdx|group". */
  @state() private _expanded: Record<string, boolean> = {};

  /** Open tasks under due-date headings; "later" and "no date" start collapsed. */
  private _groupedTiles(idx: number, tasks: DecoratedItem[], color: string) {
    const groups = new Map<DueGroup, DecoratedItem[]>();
    for (const o of tasks) {
      const g = dueGroup(o.item);
      groups.set(g, [...(groups.get(g) ?? []), o]);
    }
    return DUE_GROUPS.filter((g) => groups.has(g)).map((g) => {
      const items = groups.get(g)!;
      const key = `${idx}|${g}`;
      const collapsible = COLLAPSED_GROUPS.has(g);
      const open = !collapsible || !!this._expanded[key];
      return html`
        <div
          class="grp-head ${g} ${collapsible ? "collapsible" : ""}"
          role=${collapsible ? "button" : nothing}
          tabindex=${collapsible ? 0 : nothing}
          aria-expanded=${collapsible ? String(open) : nothing}
          @click=${collapsible ? () => this._toggleGroup(key) : nothing}
          @keydown=${
            collapsible
              ? (e: KeyboardEvent) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    this._toggleGroup(key);
                  }
                }
              : nothing
          }
        >
          <span>${this._tc(`grp_${g}`)}</span>
          <span class="grp-count">${items.length}${collapsible ? (open ? " ▾" : " ▸") : ""}</span>
        </div>
        ${open ? items.map((o) => this._tile(o, color, false, o.flag, o.label)) : nothing}
      `;
    });
  }

  private _toggleGroup(key: string): void {
    this._expanded = { ...this._expanded, [key]: !this._expanded[key] };
  }

  private _shopPanel(
    personIdx: number,
    balance: number,
    hasWallet: boolean,
    requests: PendingRequest[] = [],
  ) {
    const rewards = this._rewards();
    const pending = this._pending?.personIdx === personIdx ? this._pending : null;
    const approval = this._approvalOn();
    return html`
      <div class="shop">
        <div class="shop-head">
          <span>🎁 ${this._t("rewards")}</span>
          <span class="shop-balance"
            >${this._t("balance")} ${hasWallet ? "💰" : "⭐"} ${balance}</span
          >
        </div>
        ${
          hasWallet
            ? nothing
            : html`<div class="shop-note">
                ${this._t("no_wallet_1")}<code>points_entity</code>,
                <code>input_number</code>${this._t("no_wallet_2")}
              </div>`
        }
        ${rewards.map((r) => {
          const affordable = hasWallet && balance >= r.cost;
          return html`
            <div class="reward ${affordable ? "" : "locked"}">
              <span class="reward-emoji">${r.emoji || "🎁"}</span>
              <span class="reward-name">${r.name}</span>
              <span class="reward-cost">⭐ ${r.cost}</span>
              <button
                class="reward-btn"
                ?disabled=${!affordable}
                @click=${() => this._startRedeem(personIdx, r)}
              >
                ${this._t(approval ? "request" : "redeem")}
              </button>
            </div>
          `;
        })}
        ${requests.map(
          (q) => html`
            <div class="reward waiting">
              <span class="reward-emoji">⏳</span>
              <span class="reward-name"
                >${q.reward}<span class="reward-wait">${this._t("waiting")}</span></span
              >
              <span class="reward-cost">⭐ ${q.points}</span>
              ${
                this._hasPin()
                  ? html`<button
                        class="reward-btn approve"
                        title=${this._t("approve")}
                        @click=${() => this._startDecide(personIdx, q.id, true)}
                      >
                        ✓
                      </button>
                      <button
                        class="reward-btn deny"
                        title=${this._t("deny")}
                        @click=${() => this._startDecide(personIdx, q.id, false)}
                      >
                        ✕
                      </button>`
                  : nothing
              }
            </div>
          `,
        )}
        ${pending ? this._pinRow() : nothing}
      </div>
    `;
  }

  private _pinRow() {
    return html`
      <div class="pin ${this._pinError ? "err" : ""}">
        <span class="pin-label">${this._t("parent_pin")}</span>
        <input
          class="pin-input"
          type="password"
          inputmode="numeric"
          autocomplete="off"
          .value=${this._pin}
          @input=${(e: Event) => {
            this._pin = (e.target as HTMLInputElement).value;
            this._pinError = false;
          }}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key === "Enter") this._confirmRedeem();
            if (e.key === "Escape") this._cancelRedeem();
          }}
        />
        <button class="pin-ok" @click=${this._confirmRedeem}>OK</button>
        <button class="pin-cancel" title=${this._t("cancel")} @click=${this._cancelRedeem}>
          ✕
        </button>
        ${this._pinError ? html`<span class="pin-msg">${this._t("wrong_pin")}</span>` : nothing}
      </div>
    `;
  }

  private _shoppingTile(entry: ShoppingEntry, color: string) {
    const count = entry.open.length;
    const editable = this._canToggle(entry.entity);
    return html`
      <div
        class="tile shopping ${editable ? "" : "readonly"}"
        style="--pc:${color}"
        role=${editable ? "button" : "listitem"}
        tabindex=${editable ? 0 : -1}
        @click=${editable ? () => this._completeShopping(entry) : nothing}
        @keydown=${
          editable
            ? (e: KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  this._completeShopping(entry);
                }
              }
            : nothing
        }
      >
        <div class="check">${editable ? "" : "🔒"}</div>
        <div class="tile-emoji">🛒</div>
        <div class="tile-text">
          <div class="tile-title">${entry.name}</div>
          <div class="tile-due">${count} ${this._t("items")}</div>
        </div>
        <a
          class="bring-open"
          href=${this._bringLink()}
          target="_blank"
          rel="noopener"
          title=${this._t("open_in_bring")}
          aria-label=${this._t("open_in_bring")}
          @click=${(e: MouseEvent) => e.stopPropagation()}
        >
          <span class="bo-text">${this._t("open_app")}</span
          ><span class="bo-icon" aria-hidden="true">↗</span>
        </a>
      </div>
    `;
  }

  private _tile(
    owned: OwnedItem,
    color: string,
    completed: boolean,
    flag: ContextFlag = "none",
    label?: string,
    matrix?: { title: string; who: string },
  ) {
    const { entity, item } = owned;
    const emoji = flag === "urgent" ? "⚠️" : this._emoji(entity, item);
    const editable = this._canToggle(entity);
    const rotHint = completed
      ? undefined
      : ((matrix ? undefined : this._offerNote(owned)) ?? this._rotationHint(owned));
    return html`
      <div
        class="tile ${completed ? "done" : flag} ${editable ? "" : "readonly"}"
        style="--pc:${color}"
        title=${editable ? "" : this._t("no_toggle")}
        role=${editable ? "button" : "listitem"}
        tabindex=${editable ? 0 : -1}
        @click=${editable ? () => this._toggle(entity, item) : nothing}
        @keydown=${
          editable
            ? (e: KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  this._toggle(entity, item);
                }
              }
            : nothing
        }
      >
        <div class="check">${completed ? "✓" : editable ? "" : "🔒"}</div>
        <div class="tile-emoji">${emoji}</div>
        <div class="tile-text">
          <div class="tile-title">${matrix ? matrix.title : item.summary}</div>
          ${
            matrix
              ? html`${label ? html`<div class="tile-flag">${label}</div>` : nothing}
                  <div class="tile-due">
                    ${matrix.who}${item.due ? ` · ${this._formatDue(item.due)}` : ""}
                  </div>`
              : label
                ? html`<div class="tile-flag">${label}</div>`
                : rotHint
                  ? this._clean()
                    ? html`<div class="tile-due rot">${noEmoji(rotHint)}</div>`
                    : html`<div class="tile-due">${rotHint}</div>`
                  : item.due
                    ? html`<div class="tile-due">${this._formatDue(item.due)}</div>`
                    : nothing
          }
        </div>
        ${completed || matrix ? nothing : this._swapButton(owned)}
      </div>
    `;
  }

  /** A shopping item named for one person ("Milch @Ben") is still shopping. */
  private _emoji(entity: string, item: TodoItem): string {
    if (item.private) return "🔒";
    return this._shoppingSet().has(entity) ? "🛒" : emojiFor(item.summary);
  }

  private _formatDue(raw: string): string {
    // Short & locale-aware; a timed task (e.g. a reminder) also shows its time.
    const due = parseDue(raw);
    if (!due) return raw;
    const lang = this.hass?.locale?.language || "de";
    const day =
      daysFromToday(due.day) === 0
        ? this._t("today")
        : new Intl.DateTimeFormat(lang, {
            weekday: "short",
            day: "numeric",
            month: "short",
          }).format(due.day);
    if (!due.at) return day;
    const time = timeFormat(lang, this.hass?.locale?.time_format).format(due.at);
    return `${day}, ${time}`;
  }

  static styles = css`
    :host {
      --pc: var(--primary-color);
    }
    /* Optional forced color scheme (theme: dark|light). Overrides the HA theme
       variables only within this card, so a wall tablet can stay dark/light. */
    ha-card.theme-dark {
      --card-background-color: #1b1c20;
      --ha-card-background: #1b1c20;
      --primary-text-color: #e4e4e7;
      --secondary-text-color: #9aa0a6;
      --divider-color: rgba(255, 255, 255, 0.12);
      --secondary-background-color: #26272c;
      color-scheme: dark;
    }
    ha-card.theme-light {
      --card-background-color: #ffffff;
      --ha-card-background: #ffffff;
      --primary-text-color: #1f2933;
      --secondary-text-color: #6b7280;
      --divider-color: rgba(0, 0, 0, 0.12);
      --secondary-background-color: #f3f4f6;
      color-scheme: light;
    }
    ha-card {
      padding: 16px;
      font-family: var(--ha-font-family-body, var(--mdc-typography-font-family, inherit));
      color: var(--primary-text-color);
      background: var(--card-background-color, var(--ha-card-background));
      /* font_scale: base for all em-relative text; default 1 = no change */
      font-size: calc(1em * var(--ftc-fs, 1));
    }
    .head {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .head-text {
      flex: 1 1 auto;
      min-width: 0;
    }
    .badge {
      width: calc(42px * var(--ftc-av, 1));
      height: calc(42px * var(--ftc-av, 1));
      border-radius: 12px;
      flex: none;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: calc(22px * var(--ftc-av, 1));
      background: color-mix(in srgb, var(--primary-color) 14%, var(--card-background-color, #fff));
    }
    .title {
      font-size: 1.2em;
      font-weight: 700;
      line-height: 1.2;
    }
    .sub {
      color: var(--secondary-text-color);
      font-size: 0.85em;
      margin-top: 2px;
    }
    .fam-pts {
      font-weight: 700;
      font-size: 1.05em;
      white-space: nowrap;
    }
    .goal {
      width: 140px;
      flex: none;
    }
    .goal-top {
      display: flex;
      justify-content: space-between;
      font-size: 0.8em;
      font-weight: 600;
      margin-bottom: 4px;
    }
    .goal-target {
      color: var(--secondary-text-color);
      font-weight: 500;
    }
    .bar {
      height: 8px;
      border-radius: 6px;
      background: var(--divider-color);
      overflow: hidden;
    }
    .fill {
      height: 100%;
      border-radius: 6px;
      background: var(--primary-color);
      transition: width 0.3s ease;
    }
    .board {
      margin-top: 16px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 12px;
    }
    .col {
      background: color-mix(in srgb, var(--pc) 6%, var(--card-background-color, #fff));
      border: 1px solid var(--divider-color);
      border-radius: 14px;
      padding: 10px;
      min-width: 0;
    }
    /* the person named by active_person_entity (NFC / presence) */
    .col.active {
      border-color: var(--pc);
      box-shadow: 0 0 0 2px var(--pc);
      background: color-mix(in srgb, var(--pc) 12%, var(--card-background-color, #fff));
    }
    .col-head {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 8px;
    }
    .avatar {
      width: calc(36px * var(--ftc-av, 1));
      height: calc(36px * var(--ftc-av, 1));
      border-radius: 50%;
      background-size: cover;
      background-position: center;
      flex: none;
    }
    .avatar.initials {
      display: flex;
      align-items: center;
      justify-content: center;
      color: #11181f;
      font-weight: 700;
      font-size: calc(13px * var(--ftc-av, 1));
    }
    .col-meta {
      min-width: 0;
    }
    .pname {
      font-weight: 600;
      font-size: 0.98em;
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .pname-txt {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .lvl {
      flex: none;
      font-size: 0.72em;
      font-weight: 700;
      padding: 1px 7px;
      border-radius: 999px;
      white-space: nowrap;
      color: var(--pc, var(--primary-color));
      background: color-mix(in srgb, var(--pc) 16%, var(--card-background-color, #fff));
    }
    .pstatus {
      font-size: 0.78em;
      color: var(--secondary-text-color);
    }
    .tiles {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .empty {
      font-size: 0.85em;
      color: var(--secondary-text-color);
      padding: 8px 4px;
    }
    .add-row {
      margin-top: 8px;
    }
    .add-input {
      width: 100%;
      box-sizing: border-box;
      padding: 8px 10px;
      border-radius: 10px;
      border: 1px dashed var(--divider-color);
      background: transparent;
      color: var(--primary-text-color);
      font: inherit;
      font-size: 0.9em;
    }
    .add-input:focus {
      outline: none;
      border-style: solid;
      border-color: var(--pc);
    }
    .tile {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px;
      border-radius: 10px;
      cursor: pointer;
      background: color-mix(in srgb, var(--pc) 12%, var(--card-background-color, #fff));
      border-left: 3px solid var(--pc);
      transition:
        transform 0.08s ease,
        opacity 0.2s ease;
    }
    .tile:hover {
      transform: translateY(-1px);
    }
    .tile:focus-visible {
      outline: 2px solid var(--pc);
      outline-offset: 1px;
    }
    .tile.done {
      opacity: 0.55;
    }
    .tile.done .tile-title {
      text-decoration: line-through;
    }
    .tile.readonly {
      cursor: default;
    }
    .tile.readonly:hover {
      transform: none;
    }
    .tile.readonly .check {
      border-color: var(--divider-color);
      font-size: 12px;
    }
    .tile.highlight {
      box-shadow: 0 0 0 2px color-mix(in srgb, var(--pc) 55%, transparent);
    }
    .tile.urgent {
      background: color-mix(
        in srgb,
        var(--error-color, #db4437) 16%,
        var(--card-background-color, #fff)
      );
      border-left-color: var(--error-color, #db4437);
    }
    .tile.urgent .check {
      border-color: var(--error-color, #db4437);
    }
    .tile-flag {
      display: inline-block;
      margin-top: 3px;
      font-size: 0.72em;
      font-weight: 700;
      color: var(--error-color, #db4437);
      text-transform: uppercase;
      letter-spacing: 0.02em;
    }
    .tile.highlight .tile-flag {
      color: color-mix(in srgb, var(--pc) 80%, var(--primary-text-color));
    }
    .check {
      width: 22px;
      height: 22px;
      flex: none;
      border-radius: 6px;
      border: 2px solid var(--pc);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      font-weight: 700;
      color: #fff;
      background: transparent;
    }
    .tile.done .check {
      background: var(--pc);
    }
    .tile-emoji {
      font-size: 18px;
      flex: none;
    }
    .tile-text {
      min-width: 0;
    }
    .tile-title {
      font-size: 0.95em;
      font-weight: 500;
      line-height: 1.25;
      overflow-wrap: anywhere;
    }
    .tile-due {
      font-size: 0.75em;
      color: var(--secondary-text-color);
      margin-top: 2px;
    }
    .tile.shopping {
      container-type: inline-size;
    }
    .tile.shopping .tile-text {
      flex: 1 1 auto;
    }
    .bring-open {
      flex: none;
      align-self: center;
      display: inline-flex;
      align-items: center;
      min-height: 34px;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 0.78em;
      font-weight: 700;
      text-decoration: none;
      color: #fff;
      background: var(--pc);
      white-space: nowrap;
    }
    .bring-open .bo-icon {
      display: none;
    }
    /* Narrow columns (many persons): a compact ↗ leaves room for the list name. */
    @container (max-width: 300px) {
      .bring-open {
        width: 34px;
        padding: 0;
        justify-content: center;
        font-size: 1em;
      }
      .bring-open .bo-text {
        display: none;
      }
      .bring-open .bo-icon {
        display: inline;
      }
    }

    /* ---- kid mode ---- */
    ha-card.kid {
      padding: 18px;
      position: relative;
      overflow: hidden;
    }
    .kid-people {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }
    .kid-av {
      width: calc(48px * var(--ftc-av, 1));
      height: calc(48px * var(--ftc-av, 1));
      border-radius: 50%;
      background-size: cover;
      background-position: center;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #11181f;
      font-weight: 800;
      font-size: calc(16px * var(--ftc-av, 1));
      opacity: 0.55;
      transition:
        opacity 0.15s ease,
        transform 0.15s ease;
    }
    .kid-av.active {
      opacity: 1;
      transform: scale(1.08);
    }
    .kid-av.big {
      width: calc(72px * var(--ftc-av, 1));
      height: calc(72px * var(--ftc-av, 1));
      font-size: calc(24px * var(--ftc-av, 1));
      opacity: 1;
    }
    .kid-hero {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 12px;
    }
    .kid-name {
      font-size: 1.7em;
      font-weight: 800;
      line-height: 1.1;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .kid-lvl {
      font-size: 0.5em;
    }
    .kid-stars {
      font-size: 1.05em;
      font-weight: 700;
      color: var(--secondary-text-color);
      margin-top: 2px;
    }
    .kid-bar {
      height: 14px;
      border-radius: 10px;
      background: var(--divider-color);
      overflow: hidden;
      margin-bottom: 16px;
    }
    .kid-fill {
      height: 100%;
      border-radius: 10px;
      background: var(--pc);
      transition: width 0.4s ease;
    }
    .kid-tasks {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .kid-task {
      display: flex;
      align-items: center;
      gap: 14px;
      width: 100%;
      padding: 16px 18px;
      border-radius: 16px;
      border: none;
      cursor: pointer;
      text-align: left;
      font: inherit;
      color: var(--primary-text-color);
      background: color-mix(in srgb, var(--pc) 16%, var(--card-background-color, #fff));
      border-left: 6px solid var(--pc);
      transition:
        transform 0.1s ease,
        box-shadow 0.1s ease;
    }
    .kid-task:hover {
      transform: translateY(-2px);
    }
    .kid-task:active {
      transform: scale(0.98);
    }
    .kid-task.highlight {
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--pc) 60%, transparent);
    }
    .kid-task.urgent {
      background: color-mix(
        in srgb,
        var(--error-color, #db4437) 20%,
        var(--card-background-color, #fff)
      );
      border-left-color: var(--error-color, #db4437);
    }
    .kid-task.urgent .kid-sub {
      color: var(--error-color, #db4437);
    }
    .kid-emoji {
      font-size: 34px;
      flex: none;
    }
    /* A chore that can be handed over: the big tile plus its 🔁 button. */
    .kid-row {
      display: flex;
      gap: 8px;
    }
    .kid-row .kid-task {
      flex: 1 1 auto;
      min-width: 0;
    }
    .swap-btn {
      flex: none;
      margin-left: auto;
      width: 32px;
      height: 32px;
      border: none;
      border-radius: 50%;
      font: inherit;
      font-size: 15px;
      line-height: 1;
      cursor: pointer;
      color: var(--primary-text-color);
      background: color-mix(in srgb, var(--pc) 22%, var(--card-background-color, #fff));
    }
    .swap-btn.kid {
      margin-left: 0;
      width: 56px;
      height: auto;
      border-radius: 16px;
      font-size: 24px;
    }
    .offer {
      margin-top: 10px;
      padding: 10px;
      border-radius: 12px;
      background: var(--secondary-background-color);
      border: 1px solid var(--divider-color);
    }
    .offer-head {
      font-weight: 700;
      margin-bottom: 8px;
      overflow-wrap: anywhere;
    }
    .offer-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-top: 6px;
    }
    .offer-row.end {
      justify-content: flex-end;
    }
    .offer-label {
      font-size: 0.85em;
      color: var(--secondary-text-color);
      min-width: 52px;
    }
    .chip {
      border: 1px solid var(--divider-color);
      border-radius: 999px;
      padding: 5px 12px;
      font: inherit;
      font-size: 0.85em;
      font-weight: 600;
      cursor: pointer;
      color: var(--primary-text-color);
      background: var(--card-background-color, #fff);
    }
    .chip.on {
      border-color: var(--pc, var(--primary-color));
      background: color-mix(in srgb, var(--pc, var(--primary-color)) 22%, transparent);
    }
    .chip:disabled {
      opacity: 0.4;
      cursor: default;
    }
    .offer-err {
      margin-top: 6px;
      font-size: 0.8em;
      font-weight: 700;
      color: var(--error-color, #db4437);
    }
    .offer-in {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 10px;
      background: color-mix(in srgb, var(--pc) 16%, var(--card-background-color, #fff));
      border: 1px dashed var(--pc);
    }
    .offer-in-text {
      flex: 1 1 auto;
      font-size: 0.9em;
      overflow-wrap: anywhere;
    }
    .kid-task-title {
      flex: 1 1 auto;
      font-size: 1.25em;
      font-weight: 700;
      overflow-wrap: anywhere;
    }
    .kid-sub {
      display: block;
      font-size: 0.7em;
      font-weight: 600;
      color: var(--secondary-text-color);
      margin-top: 2px;
    }
    .kid-check {
      flex: none;
      font-size: 30px;
      color: var(--pc);
      font-weight: 700;
    }
    .kid-alldone {
      text-align: center;
      padding: 28px 10px;
      font-size: 1.4em;
      font-weight: 800;
    }
    .kid-alldone > div {
      font-size: 0.75em;
      margin-top: 6px;
    }
    .burst {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 120px;
      pointer-events: none;
      animation: burst 0.9s ease-out forwards;
    }
    @keyframes burst {
      0% {
        transform: scale(0.3);
        opacity: 0;
      }
      30% {
        transform: scale(1.1);
        opacity: 1;
      }
      100% {
        transform: scale(1.6);
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .burst {
        animation: none;
        display: none;
      }
    }

    /* ---- kiosk idle picker ---- */
    ha-card.night {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 260px;
      padding: 32px 16px;
      background: #0b0b0f;
      color: #d4d4d4;
    }
    .night-time {
      font-size: 72px;
      font-weight: 700;
      line-height: 1;
      font-variant-numeric: tabular-nums;
      color: #e5e5e5;
    }
    .night-date {
      font-size: 20px;
      color: #9a9a9a;
    }
    .night-foot {
      margin-top: 12px;
      font-size: 16px;
      color: #9a9a9a;
    }
    ha-card.kiosk-idle {
      padding: 24px;
      min-height: 60vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 24px;
    }
    .kiosk-title {
      font-size: 2em;
      font-weight: 800;
    }
    .kiosk-people {
      display: flex;
      flex-wrap: wrap;
      gap: 22px;
      justify-content: center;
    }
    .kiosk-person {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      border: none;
      background: none;
      cursor: pointer;
      font: inherit;
      color: var(--primary-text-color);
      padding: 8px;
      border-radius: 18px;
      transition: transform 0.12s ease;
    }
    .kiosk-person:hover,
    .kiosk-person:active {
      transform: scale(1.05);
    }
    .kiosk-av {
      width: calc(104px * var(--ftc-av, 1));
      height: calc(104px * var(--ftc-av, 1));
      border-radius: 50%;
      background-size: cover;
      background-position: center;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #11181f;
      font-weight: 800;
      font-size: calc(34px * var(--ftc-av, 1));
    }
    .kiosk-name {
      font-size: 1.2em;
      font-weight: 700;
    }
    .kiosk-open {
      font-size: 0.9em;
      color: var(--secondary-text-color);
    }
    .kiosk-foot {
      font-size: 1.2em;
      font-weight: 700;
      color: var(--secondary-text-color);
    }

    /* ---- reward shop ---- */
    .shop-toggle,
    .kid-shop-btn {
      flex: none;
      border: none;
      cursor: pointer;
      background: color-mix(in srgb, var(--pc) 16%, var(--card-background-color, #fff));
      border-radius: 10px;
      font-size: 16px;
      line-height: 1;
      min-width: 38px;
      min-height: 38px;
      padding: 6px 8px;
    }
    .kid-shop-btn {
      font-size: 26px;
      padding: 10px 12px;
      border-radius: 14px;
      margin-left: auto;
    }
    .shop-toggle.active,
    .kid-shop-btn.active {
      box-shadow: 0 0 0 2px var(--pc);
    }
    .shop {
      margin-top: 10px;
      padding: 10px;
      border-radius: 12px;
      background: var(--secondary-background-color);
      border: 1px solid var(--divider-color);
    }
    .shop-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-weight: 700;
      margin-bottom: 8px;
    }
    .shop-balance {
      font-size: 0.9em;
    }
    .shop-note {
      font-size: 0.8em;
      color: var(--secondary-text-color);
      margin-bottom: 8px;
      line-height: 1.4;
    }
    .shop code {
      font-size: 0.9em;
      background: color-mix(in srgb, var(--primary-color) 12%, transparent);
      padding: 0 4px;
      border-radius: 4px;
    }
    .reward {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 6px;
      border-top: 1px solid var(--divider-color);
    }
    .reward.locked {
      opacity: 0.55;
    }
    /* A requested reward waiting for a parent (reward approval). */
    .reward.waiting {
      background: color-mix(in srgb, var(--pc) 10%, transparent);
      border-radius: 10px;
    }
    .reward-wait {
      display: block;
      font-size: 0.8em;
      font-weight: 400;
      color: var(--secondary-text-color);
    }
    .reward-btn.approve,
    .reward-btn.deny {
      min-width: 0;
      padding-left: 10px;
      padding-right: 10px;
    }
    .reward-emoji {
      font-size: 20px;
      flex: none;
    }
    .reward-name {
      flex: 1 1 auto;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .reward-cost {
      flex: none;
      font-size: 0.85em;
      font-weight: 700;
      color: var(--secondary-text-color);
    }
    .reward-btn {
      flex: none;
      border: none;
      border-radius: 999px;
      min-height: 36px;
      padding: 6px 14px;
      font: inherit;
      font-weight: 700;
      font-size: 0.82em;
      color: #fff;
      background: var(--pc, var(--primary-color));
      cursor: pointer;
    }
    .reward-btn:disabled {
      background: var(--disabled-text-color, #9aa0a6);
      cursor: default;
    }
    .pin {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid var(--divider-color);
    }
    .pin-label {
      font-size: 0.85em;
      font-weight: 600;
    }
    .pin-input {
      width: 84px;
      padding: 6px 8px;
      border-radius: 8px;
      border: 1px solid var(--divider-color);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
      font: inherit;
    }
    .pin.err .pin-input {
      border-color: var(--error-color, #db4437);
    }
    .pin-ok,
    .pin-cancel {
      border: none;
      border-radius: 8px;
      padding: 6px 10px;
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    .pin-ok {
      color: #fff;
      background: var(--pc, var(--primary-color));
    }
    .pin-cancel {
      background: var(--secondary-background-color);
      color: var(--primary-text-color);
    }
    .pin-msg {
      font-size: 0.8em;
      font-weight: 700;
      color: var(--error-color, #db4437);
    }

    /* ---- leaderboard ---- */
    .leaderboard {
      margin-top: 16px;
      padding: 12px;
      border-radius: 14px;
      background: color-mix(in srgb, var(--primary-color) 5%, var(--card-background-color, #fff));
      border: 1px solid var(--divider-color);
    }
    .lb-title {
      font-weight: 700;
      margin-bottom: 8px;
    }
    .lb-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 5px 0;
    }
    .lb-rank {
      flex: none;
      width: 26px;
      text-align: center;
      font-weight: 700;
    }
    .lb-dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      flex: none;
    }
    .fairness {
      margin-top: 16px;
      padding: 12px;
      border-radius: 14px;
      background: color-mix(in srgb, var(--primary-color) 5%, var(--card-background-color, #fff));
      border: 1px solid var(--divider-color);
    }
    .leaderboard + .fairness {
      margin-top: 10px;
    }
    .fair-bar {
      display: flex;
      gap: 2px;
      height: 14px;
      border-radius: 7px;
      overflow: hidden;
    }
    .fair-seg {
      min-width: 4px;
    }
    .fair-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 16px;
      margin-top: 10px;
      font-size: 0.92em;
    }
    .fair-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .fair-name {
      font-weight: 600;
    }
    .fair-pct {
      font-weight: 700;
    }
    .fair-target {
      color: var(--secondary-text-color);
      font-size: 0.92em;
    }
    .fair-target.more,
    .fair-target.less {
      color: var(--warning-color, #f59e0b);
      font-weight: 600;
    }
    .fair-none {
      color: var(--secondary-text-color);
      font-size: 0.92em;
    }
    .lb-name {
      flex: 1 1 auto;
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .lvl.away {
      background: color-mix(in srgb, var(--secondary-text-color) 14%, transparent);
      color: var(--secondary-text-color);
    }
    .lvl.streak {
      background: color-mix(in srgb, #ff7043 16%, transparent);
      color: #e64a19;
    }
    /* Eisenhower view: 2×2 on wide cards, stacked on phones. */
    .matrix {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 12px;
      margin-top: 12px;
      container-type: inline-size;
    }
    .quad-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 12px;
    }
    /* two columns once the card itself is wide enough, not the window
       (after the base rule, so it wins) */
    @container (min-width: 520px) {
      .quad-grid {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      }
    }
    .quad {
      min-width: 0;
      border-radius: 14px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      background: var(--secondary-background-color, #f3f4f6);
      border-top: 4px solid var(--q, var(--divider-color));
    }
    .quad.do {
      --q: var(--error-color, #db4437);
    }
    .quad.plan {
      --q: var(--primary-color, #03a9f4);
    }
    .quad.delegate {
      --q: var(--warning-color, #ffa600);
    }
    .quad.later {
      --q: var(--disabled-text-color, #9aa0a6);
    }
    .quad-head {
      display: flex;
      justify-content: space-between;
      font-weight: 700;
    }
    .quad-hint {
      font-size: 0.78em;
      color: var(--secondary-text-color);
      margin-top: -4px;
    }
    .quad-empty {
      color: var(--secondary-text-color);
      text-align: center;
      padding: 6px 0;
    }
    /* Due-date groups on the board (group_by_due). */
    .grp-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.78em;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--secondary-text-color);
      margin: 6px 2px 0;
    }
    .grp-head.overdue {
      color: var(--error-color, #db4437);
    }
    .grp-head.collapsible {
      cursor: pointer;
      padding: 6px 8px;
      border-radius: 8px;
      background: var(--secondary-background-color, #f3f4f6);
    }
    .grp-count {
      font-weight: 600;
    }
    .lb-pts {
      flex: none;
      font-weight: 700;
      color: var(--secondary-text-color);
    }

    /* ---- phones: tighten spacing, let the header wrap ---- */
    @media (max-width: 480px) {
      ha-card {
        padding: 12px;
      }
      ha-card.kid {
        padding: 14px;
      }
      .head {
        flex-wrap: wrap;
        gap: 8px 10px;
      }
      /* points / goal drop to their own full-width line under the title */
      .goal,
      .fam-pts {
        flex: 1 1 100%;
        width: auto;
      }
      .board {
        margin-top: 12px;
        gap: 10px;
      }
      .kid-hero {
        flex-wrap: wrap;
      }
      .kid-shop-btn {
        margin-left: 0;
      }
      .kid-name {
        font-size: 1.45em;
      }
    }

    /* Drawn icons (the clean design shows no emoji). */
    .ico {
      width: 1.1em;
      height: 1.1em;
      flex: none;
      vertical-align: -0.2em;
      fill: currentColor;
    }
    .ico.star {
      fill: var(--clean-star, #ff9500);
    }
    .ico.line {
      fill: none;
      stroke: currentColor;
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    /* ---- style: clean – calm grouped lists after Apple's Human Interface
       Guidelines: the system font, 17 px text with a large title, rows of at
       least 44 px, round check circles and system colours with text contrast
       of 4.5:1. It follows light and dark mode and brings its own colours. */
    ha-card.clean {
      --clean-page: #f2f2f7;
      --clean-cell: #ffffff;
      --clean-label: #000000;
      --clean-sec: #6c6c70;
      --clean-sep: #d1d1d6;
      --clean-ring: #8e8e93;
      --clean-accent: #1e6ef4;
      --clean-red: #e9152d;
      --clean-orange: #b04a00;
      --clean-star: #ff8d28;
      --clean-fill: rgba(118, 118, 128, 0.12);
      --clean-seg-on: #ffffff;
      --clean-plus: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='11' fill='%231e6ef4'/%3E%3Cpath d='M12 7v10M7 12h10' stroke='%23ffffff' stroke-width='2.4' stroke-linecap='round'/%3E%3C/svg%3E");
      --clean-cycle: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 12a8 8 0 0 1-14.3 4.9'/%3E%3Cpath d='M4 12a8 8 0 0 1 14.3-4.9'/%3E%3Cpath d='M18.5 3v4.5H14'/%3E%3Cpath d='M5.5 21v-4.5H10'/%3E%3C/svg%3E");
      --clean-warn: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3.5 2.5 20h19L12 3.5z'/%3E%3Cpath d='M12 10v4.5'/%3E%3Cpath d='M12 17.5h.01'/%3E%3C/svg%3E");
      --card-background-color: var(--clean-page);
      --ha-card-background: var(--clean-page);
      --secondary-background-color: var(--clean-cell);
      --primary-text-color: var(--clean-label);
      --secondary-text-color: var(--clean-sec);
      --divider-color: var(--clean-sep);
      --primary-color: var(--clean-accent);
      --error-color: var(--clean-red);
      --warning-color: var(--clean-orange);
      color-scheme: light;
      padding: 20px;
      font-family:
        -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    ha-card.clean.clean-dark {
      --clean-page: #000000;
      --clean-cell: #1c1c1e;
      --clean-label: #ffffff;
      --clean-sec: #aeaeb2;
      --clean-sep: #3a3a3c;
      --clean-accent: #5cb8ff;
      --clean-red: #ff6165;
      --clean-orange: #ffa056;
      --clean-star: #ff9230;
      --clean-fill: rgba(118, 118, 128, 0.24);
      --clean-seg-on: #636366;
      --clean-plus: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='11' fill='%235cb8ff'/%3E%3Cpath d='M12 7v10M7 12h10' stroke='%231c1c1e' stroke-width='2.4' stroke-linecap='round'/%3E%3C/svg%3E");
      color-scheme: dark;
    }
    /* 17 px body text, scaled by font_scale; kid mode and the kiosk keep their sizes */
    ha-card.clean:not(.kid):not(.kiosk-idle) {
      font-size: calc(17px * var(--ftc-fs, 1));
    }
    ha-card.clean .head {
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 10px 24px;
    }
    ha-card.clean .badge {
      display: none;
    }
    ha-card.clean .head-text {
      min-width: 12em;
    }
    ha-card.clean .title {
      font-size: 2em;
      line-height: 1.2;
      font-weight: 700;
      letter-spacing: 0.012em;
    }
    ha-card.clean .sub {
      font-size: 0.882em;
      margin-top: 2px;
    }
    ha-card.clean .goal {
      width: 12em;
    }
    ha-card.clean .goal-top,
    ha-card.clean .fam-pts {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.882em;
      font-weight: 600;
    }
    ha-card.clean .goal-top {
      justify-content: space-between;
      margin-bottom: 6px;
    }
    ha-card.clean .goal-top > span:first-child {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    ha-card.clean .bar {
      height: 6px;
      border-radius: 3px;
      background: var(--clean-fill);
    }
    ha-card.clean .fill {
      border-radius: 3px;
    }
    /* segmented control: All · Lina · Ben … */
    ha-card.clean .seg {
      display: flex;
      gap: 2px;
      margin-top: 18px;
      padding: 4px;
      border-radius: 12px;
      background: var(--clean-fill);
    }
    ha-card.clean .seg-btn {
      flex: 1 1 0;
      min-width: 0;
      min-height: 36px;
      padding: 0 8px;
      border: 0;
      border-radius: 9px;
      background: transparent;
      color: var(--clean-label);
      font: inherit;
      font-size: 0.882em;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      cursor: pointer;
    }
    ha-card.clean .seg-btn.on {
      background: var(--clean-seg-on);
      font-weight: 600;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
    }
    ha-card.clean .seg-btn:focus-visible {
      outline: 2px solid var(--clean-accent);
      outline-offset: 1px;
    }
    ha-card.clean .board {
      margin-top: 20px;
      gap: 24px 20px;
      grid-template-columns: repeat(auto-fit, minmax(13em, 1fr));
      align-items: start;
    }
    ha-card.clean .col,
    ha-card.clean .col.active {
      padding: 0;
      border: 0;
      border-radius: 0;
      background: none;
      box-shadow: none;
    }
    ha-card.clean .col.active .avatar {
      outline: 3px solid var(--pc);
      outline-offset: 2px;
    }
    ha-card.clean .col-head {
      gap: 12px;
      margin: 0 4px 10px;
    }
    ha-card.clean .avatar.initials {
      background: color-mix(in srgb, var(--pc) 22%, var(--clean-cell)) !important;
      color: color-mix(in srgb, var(--pc) 50%, var(--clean-label));
    }
    ha-card.clean .pname {
      flex-wrap: wrap;
      gap: 4px 6px;
      font-size: 1.176em;
      font-weight: 600;
    }
    ha-card.clean .pname-txt {
      white-space: normal;
    }
    ha-card.clean .lvl {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 2px 8px;
      font-size: 0.6em;
      font-weight: 600;
      color: color-mix(in srgb, var(--pc) 50%, var(--clean-label));
      background: color-mix(in srgb, var(--pc) 18%, transparent);
    }
    ha-card.clean .lvl.streak {
      color: var(--clean-orange);
      background: color-mix(in srgb, var(--clean-star) 18%, transparent);
    }
    ha-card.clean .lvl.away {
      color: var(--clean-sec);
      background: var(--clean-fill);
    }
    ha-card.clean .pstatus {
      font-size: 0.765em;
      margin-top: 1px;
    }
    /* a person's tasks: one grouped list with inset separators */
    ha-card.clean .tiles {
      gap: 0;
      background: var(--clean-cell);
      border-radius: 12px;
      overflow: hidden;
    }
    ha-card.clean .tile {
      position: relative;
      gap: 12px;
      min-height: 44px;
      box-sizing: border-box;
      padding: 9px 16px 9px 14px;
      border-radius: 0;
      border-left: 0;
      background: none;
      box-shadow: none;
      transition: background-color 0.15s ease;
    }
    ha-card.clean .tile:hover {
      transform: none;
      background: var(--clean-fill);
    }
    ha-card.clean .tile:focus-visible {
      outline: 2px solid var(--clean-accent);
      outline-offset: -2px;
    }
    ha-card.clean .tile::after {
      content: "";
      position: absolute;
      left: 50px;
      right: 0;
      bottom: 0;
      height: 1px;
      background: var(--clean-sep);
    }
    ha-card.clean .tile:last-child::after {
      display: none;
    }
    ha-card.clean .tile-emoji {
      display: none;
    }
    ha-card.clean .tile-text {
      flex: 1 1 auto;
    }
    ha-card.clean .tile-title {
      font-size: 1em;
      font-weight: 400;
      line-height: 1.3;
    }
    ha-card.clean .tile-due {
      font-size: 0.882em;
      margin-top: 1px;
    }
    /* rotation hints: a drawn cycle instead of 🔄 / 🤝 / ↩️ / 🔁 */
    ha-card.clean .tile-due.rot {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    ha-card.clean .tile-due.rot::before {
      content: "";
      flex: none;
      width: 1em;
      height: 1em;
      background: currentColor;
      -webkit-mask: var(--clean-cycle) center / contain no-repeat;
      mask: var(--clean-cycle) center / contain no-repeat;
    }
    ha-card.clean .tile-flag {
      display: flex;
      align-items: center;
      gap: 4px;
      margin-top: 1px;
      font-size: 0.882em;
      font-weight: 600;
      letter-spacing: 0;
      text-transform: none;
    }
    ha-card.clean .tile-flag::before {
      content: "";
      flex: none;
      width: 1em;
      height: 1em;
      background: currentColor;
      -webkit-mask: var(--clean-warn) center / contain no-repeat;
      mask: var(--clean-warn) center / contain no-repeat;
    }
    ha-card.clean .tile.urgent {
      background: none;
    }
    ha-card.clean .tile.urgent .tile-flag {
      color: var(--clean-red);
    }
    ha-card.clean .tile.highlight .tile-flag {
      color: var(--clean-orange);
    }
    ha-card.clean .tile.highlight .tile-flag::before {
      width: 0.5em;
      height: 0.5em;
      border-radius: 50%;
      -webkit-mask: none;
      mask: none;
    }
    ha-card.clean .check {
      width: 24px;
      height: 24px;
      box-sizing: border-box;
      border-radius: 50%;
      border: 2px solid var(--clean-ring);
      font-size: 13px;
      color: #fff;
    }
    ha-card.clean .tile.urgent .check {
      border-color: var(--clean-red);
    }
    ha-card.clean .tile.readonly .check {
      border-style: dashed;
    }
    ha-card.clean .tile.done {
      opacity: 1;
    }
    ha-card.clean .tile.done .tile-title {
      text-decoration: none;
      color: var(--clean-sec);
    }
    ha-card.clean .tile.done .check {
      border-color: transparent;
      background: color-mix(in srgb, var(--pc) 70%, #000);
    }
    ha-card.clean .swap-btn:not(.kid) {
      width: 36px;
      height: 36px;
      color: var(--clean-accent);
      background: color-mix(in srgb, var(--clean-accent) 12%, transparent);
    }
    ha-card.clean .offer-in {
      border: 0;
      border-radius: 0;
      padding: 10px 16px;
      background: color-mix(in srgb, var(--pc) 12%, var(--clean-cell));
    }
    ha-card.clean .bring-open {
      min-height: 32px;
      padding: 4px 14px;
      font-size: 0.882em;
      font-weight: 700;
      color: var(--clean-accent);
      background: color-mix(in srgb, var(--clean-accent) 14%, transparent);
    }
    ha-card.clean .empty {
      padding: 12px 16px;
      font-size: 0.882em;
    }
    ha-card.clean .grp-head {
      margin: 0;
      padding: 10px 16px 4px;
      font-size: 0.765em;
      font-weight: 600;
      letter-spacing: 0;
      text-transform: none;
    }
    ha-card.clean .grp-head.collapsible {
      padding: 10px 16px;
      border-radius: 0;
      background: none;
    }
    /* "+ New task" as the last row */
    ha-card.clean .add-row {
      margin-top: 8px;
    }
    ha-card.clean .add-input {
      min-height: 44px;
      padding: 10px 16px 10px 48px;
      border: 0;
      border-radius: 12px;
      background: var(--clean-cell) var(--clean-plus) 14px center / 22px 22px no-repeat;
      color: var(--clean-label);
      font-size: 1em;
    }
    ha-card.clean .add-input::placeholder {
      color: var(--clean-accent);
      opacity: 1;
    }
    ha-card.clean .add-input:focus {
      outline: 2px solid var(--clean-accent);
      outline-offset: -2px;
    }
    /* leaderboard and fair share as grouped lists under a section title */
    ha-card.clean .leaderboard,
    ha-card.clean .fairness,
    ha-card.clean .leaderboard + .fairness {
      margin-top: 28px;
      padding: 0;
      border: 0;
      border-radius: 0;
      background: none;
    }
    ha-card.clean .lb-title {
      margin: 0 4px 10px;
      font-size: 1.176em;
      font-weight: 600;
    }
    ha-card.clean .lb-row {
      position: relative;
      gap: 12px;
      min-height: 48px;
      box-sizing: border-box;
      padding: 0 16px;
      background: var(--clean-cell);
    }
    ha-card.clean .lb-title + .lb-row {
      border-radius: 12px 12px 0 0;
    }
    ha-card.clean .lb-row:last-child {
      border-radius: 0 0 12px 12px;
    }
    ha-card.clean .lb-row::after {
      content: "";
      position: absolute;
      left: 16px;
      right: 0;
      bottom: 0;
      height: 1px;
      background: var(--clean-sep);
    }
    ha-card.clean .lb-row:last-child::after {
      display: none;
    }
    ha-card.clean .lb-rank {
      width: 1.2em;
      text-align: left;
      color: var(--clean-sec);
      font-weight: 600;
    }
    ha-card.clean .lb-name {
      font-weight: 400;
    }
    ha-card.clean .lb-pts {
      font-size: 0.882em;
      font-weight: 400;
      color: var(--clean-sec);
    }
    ha-card.clean .fair-bar {
      height: 10px;
      border-radius: 5px;
    }
    ha-card.clean .fair-legend,
    ha-card.clean .fair-none {
      margin-top: 12px;
      padding: 12px 16px;
      border-radius: 12px;
      background: var(--clean-cell);
    }
    /* Eisenhower: each quadrant a grouped list */
    ha-card.clean .quad {
      gap: 0;
      padding: 12px 0 4px;
      border-radius: 12px;
      background: var(--clean-cell);
    }
    ha-card.clean .quad-head,
    ha-card.clean .quad-hint,
    ha-card.clean .quad-empty {
      padding-left: 16px;
      padding-right: 16px;
    }
    ha-card.clean .quad-hint {
      margin: 2px 0 6px;
    }
    @media (max-width: 480px) {
      ha-card.clean {
        padding: 16px;
      }
      ha-card.clean .goal {
        flex: 1 1 100%;
        width: auto;
      }
    }
  `;
}

if (!customElements.get("family-task-card")) {
  customElements.define("family-task-card", FamilyTaskCard);
}

(window as any).customCards = (window as any).customCards || [];
(window as any).customCards.push({
  type: "family-task-card",
  name: CARD_NAME,
  description:
    "Gamified family task / chore card for Home Assistant — per-person tasks, points, kid mode and rewards, provider-agnostic via todo entities (Apple Reminders, Todoist, Google Tasks, Bring!).",
  preview: true,
  documentationURL: REPO,
});
