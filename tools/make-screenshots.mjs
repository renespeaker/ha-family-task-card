#!/usr/bin/env node
/**
 * Screenshots for the README: renders the built card (family-task-card.js)
 * with sample data in headless Chromium, once in English and once in German.
 *
 *   rm -f family-task-card.js && npm run build
 *   npm i --no-save playwright-core
 *   node tools/make-screenshots.mjs        # -> assets/screenshots/{en,de}/*.png
 *
 * Chromium comes from CHROME_PATH, else the first one found below. Due dates
 * are relative to today, so the pictures always look current.
 */
import { chromium } from "playwright-core";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BUNDLE = join(ROOT, "family-task-card.js");
const OUT = join(ROOT, "assets", "screenshots");

const CHROME = [
  process.env.CHROME_PATH,
  "/opt/pw-browsers/chromium",
  "/opt/pw-browsers/chromium-1194/chrome-linux/chrome",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
].find((p) => p && existsSync(p));

/* ---- sample family ------------------------------------------------- */

// Friendly animal avatars instead of photos.
const AVATARS = {
  lina: ["🦊", "#FFE4D6"],
  ben: ["🐼", "#DBEAFE"],
  mom: ["🦉", "#FCE7F3"],
  dad: ["🐻", "#FEF3C7"],
};

// [summary, due in days (null = no date), done?]
const TEXT = {
  en: {
    title: "Our family",
    parents: "Parents",
    momsTasks: "Mom's tasks",
    dadsTasks: "Dad's tasks",
    kids: "Kids",
    shopping: "Groceries",
    names: { lina: "Lina", ben: "Ben", mom: "Mom", dad: "Dad" },
    binLabel: "Bins tomorrow!",
    outLabel: "You're out",
    privateTag: "#private",
    familyList: "Family",
    typedIn: "typed into any app",
    lists: {
      family: [
        ["Tidy your room @Lina +20", 0],
        ["Homework @Lina", 1],
        ["Feed the cat @Ben +5", null],
        ["Set the table @Ben", 0],
        ["Walk the dog @Lina @Ben +10", 2],
      ],
      dad_ctx: [
        ["Clean the windows", 3],
        ["Do the shopping", null],
        ["Water the garden", null],
        ["Take out the bins", null],
        ["Fix the bike", -2],
      ],
      mom_p: [
        ["Cook dinner", 0],
        ["Birthday present for Lina #private", 2],
        ["Do the laundry", 1],
      ],
      rota: [
        ["Do the dishes", "round"],
        ["Walk the dog", "round"],
        ["Set the table", "round"],
        ["Feed the cat", "round"],
        ["Do the laundry", "round"],
        ["Water the plants", "round"],
      ],
      ben_trip: [["Homework", 3]],
      groceries: [
        ["Milk @Lina", null],
        ["Bread", null],
        ["Apples", null],
        ["Coffee", null],
      ],
      lina: [
        ["Tidy your room", 0],
        ["Homework", 1],
        ["Feed the cat", null, true],
        ["Water the plants", null, true],
        ["Make your bed", null, true],
      ],
      ben: [
        ["Take out the bins", null],
        ["Set the table", 0],
        ["Laundry", null, true],
      ],
      mom: [
        ["Cook dinner", 0],
        ["Do the laundry", 1],
        ["Water the garden", 2],
        ["Book dentist", 9],
        ["Clean the kitchen", null, true],
      ],
      dad: [
        ["Fix the bike", -2],
        ["Clean the windows", 3],
        ["Wash the car", null, true],
      ],
      shopping: [
        ["Milk", null],
        ["Bread", null],
        ["Apples", null],
        ["Coffee", null],
      ],
      chores: [
        ["Do the dishes", "round"],
        ["Walk the dog", "round"],
      ],
      mom_e: [
        ["!File taxes", 1],
        ["Call grandma", 0],
        ["!Renew passport", 21],
        ["Sort photos", null],
        ["Plan summer holiday", null],
      ],
      dad_e: [
        ["Fix the bike", -2],
        ["Take out the bins", null],
        ["!Car insurance", 5],
        ["Clean the windows", 12],
      ],
      long: [
        ["Cancel gym membership", -3],
        ["Call grandma", 0],
        ["Book dentist", 4],
        ["Birthday present for Ben", 6],
        ["Renew passport", 21],
        ["Paint the fence", 40],
        ["Sort photos", null],
        ["Plan summer holiday", null],
        ["Pay the bills", null, true],
        ["Return the parcel", null, true],
      ],
    },
    rewards: [
      { name: "30 min tablet", cost: 50, emoji: "📱" },
      { name: "Ice cream", cost: 30, emoji: "🍦" },
      { name: "Stay up late", cost: 80, emoji: "🌙" },
      { name: "Movie night", cost: 120, emoji: "🎬" },
    ],
  },
  de: {
    title: "Unsere Familie",
    parents: "Eltern",
    momsTasks: "Mamas Aufgaben",
    dadsTasks: "Papas Aufgaben",
    kids: "Kinder",
    shopping: "Einkauf",
    names: { lina: "Lina", ben: "Ben", mom: "Mama", dad: "Papa" },
    binLabel: "Morgen Abfuhr!",
    outLabel: "Du bist unterwegs",
    privateTag: "#privat",
    familyList: "Familie",
    typedIn: "so in irgendeine App getippt",
    lists: {
      family: [
        ["Zimmer aufräumen @Lina +20", 0],
        ["Hausaufgaben @Lina", 1],
        ["Katze füttern @Ben +5", null],
        ["Tisch decken @Ben", 0],
        ["Gassi gehen @Lina @Ben +10", 2],
      ],
      dad_ctx: [
        ["Fenster putzen", 3],
        ["Einkaufen", null],
        ["Garten gießen", null],
        ["Müll rausbringen", null],
        ["Fahrrad reparieren", -2],
      ],
      mom_p: [
        ["Abendessen kochen", 0],
        ["Geburtstagsgeschenk für Lina #privat", 2],
        ["Wäsche waschen", 1],
      ],
      rota: [
        ["Geschirr spülen", "round"],
        ["Gassi gehen", "round"],
        ["Tisch decken", "round"],
        ["Katze füttern", "round"],
        ["Wäsche aufhängen", "round"],
        ["Blumen gießen", "round"],
      ],
      ben_trip: [["Hausaufgaben", 3]],
      groceries: [
        ["Milch @Lina", null],
        ["Brot", null],
        ["Äpfel", null],
        ["Kaffee", null],
      ],
      lina: [
        ["Zimmer aufräumen", 0],
        ["Hausaufgaben", 1],
        ["Katze füttern", null, true],
        ["Blumen gießen", null, true],
        ["Bett machen", null, true],
      ],
      ben: [
        ["Müll rausbringen", null],
        ["Tisch decken", 0],
        ["Wäsche aufhängen", null, true],
      ],
      mom: [
        ["Abendessen kochen", 0],
        ["Wäsche waschen", 1],
        ["Garten gießen", 2],
        ["Zahnarzt-Termin", 9],
        ["Küche putzen", null, true],
      ],
      dad: [
        ["Fahrrad reparieren", -2],
        ["Fenster putzen", 3],
        ["Auto waschen", null, true],
      ],
      shopping: [
        ["Milch", null],
        ["Brot", null],
        ["Äpfel", null],
        ["Kaffee", null],
      ],
      chores: [
        ["Geschirr spülen", "round"],
        ["Gassi gehen", "round"],
      ],
      mom_e: [
        ["!Steuer abgeben", 1],
        ["Oma anrufen", 0],
        ["!Reisepass verlängern", 21],
        ["Fotos sortieren", null],
        ["Sommerurlaub planen", null],
      ],
      dad_e: [
        ["Fahrrad reparieren", -2],
        ["Müll rausbringen", null],
        ["!Autoversicherung", 5],
        ["Fenster putzen", 12],
      ],
      long: [
        ["Fitnessstudio kündigen", -3],
        ["Oma anrufen", 0],
        ["Zahnarzt-Termin", 4],
        ["Geburtstagsgeschenk für Ben", 6],
        ["Reisepass verlängern", 21],
        ["Zaun streichen", 40],
        ["Fotos sortieren", null],
        ["Sommerurlaub planen", null],
        ["Rechnungen bezahlen", null, true],
        ["Paket zurückschicken", null, true],
      ],
    },
    rewards: [
      { name: "30 Min. Tablet", cost: 50, emoji: "📱" },
      { name: "Eis", cost: 30, emoji: "🍦" },
      { name: "Länger aufbleiben", cost: 80, emoji: "🌙" },
      { name: "Filmabend", cost: 120, emoji: "🎬" },
    ],
  },
};

// The points ledger (Family Task Card Integration): week points and streaks.
const LEDGER = {
  lina: { earned: 260, redeemed: 50, week_points: 70, month_points: 210, streak: 6 },
  ben: { earned: 180, redeemed: 0, week_points: 50, month_points: 150, streak: 3 },
  mom: { earned: 120, redeemed: 0, week_points: 30, month_points: 90, streak: 0 },
  dad: { earned: 90, redeemed: 0, week_points: 20, month_points: 70, streak: 2 },
};

/* ---- scenes -------------------------------------------------------- */

// The same colour for a person in every picture (palette order of the card).
const COLORS = { lina: "#8B7CF6", ben: "#34D399", mom: "#FBBF24", dad: "#FB7185" };

const who = (t, key, lists) => ({
  name: t.names[key],
  person: `person.${key}`,
  color: COLORS[key],
  lists,
});

function persons(t, keys) {
  const lists = {
    lina: "todo.lina",
    ben: "todo.ben",
    mom: "todo.mom",
    dad: ["todo.dad", "todo.shopping"],
  };
  return keys.map((k) => who(t, k, lists[k]));
}

function binRule(t) {
  return {
    match: "bin|müll",
    entity: "binary_sensor.bin_day_tomorrow",
    state: "on",
    effect: "urgent",
    label: t.binLabel,
  };
}

const rotation = (t) => ({
  rotation: true,
  rotation_lists: "todo.chores",
  rotation_persons: [t.names.lina, t.names.ben],
});

/** The clean design: three persons, points, a streak and this week's ranking. */
const cleanFamily = (t) => ({
  title: t.title,
  style: "clean",
  goal: 1000,
  points_backend: true,
  show_streak: true,
  show_leaderboard: true,
  leaderboard_period: "week",
  context_rules: [binRule(t)],
  ...rotation(t),
  persons: persons(t, ["lina", "ben", "mom"]),
});

/** An installed Home Assistant theme, as hass.themes holds it (ha_theme). */
const MIDNIGHT = {
  "primary-color": "#60a5fa",
  "primary-text-color": "#e5e7eb",
  "secondary-text-color": "#9aa4b2",
  "card-background-color": "#121a2b",
  "ha-card-background": "#121a2b",
  "divider-color": "rgba(255,255,255,0.10)",
};

const SCENES = {
  board: {
    width: 1000,
    config: (t) => ({
      title: t.title,
      goal: 1000,
      points_backend: true,
      show_streak: true,
      show_leaderboard: true,
      leaderboard_period: "week",
      shopping_lists: "todo.shopping",
      context_rules: [binRule(t)],
      ...rotation(t),
      persons: persons(t, ["lina", "ben", "mom", "dad"]),
    }),
  },
  kid: {
    width: 560,
    config: (t) => ({
      kid_mode: true,
      points_backend: true,
      show_streak: true,
      reward_approval: true,
      rewards: t.rewards,
      context_rules: [binRule(t)],
      ...rotation(t),
      persons: persons(t, ["lina", "ben"]),
    }),
  },
  rewards: {
    width: 560,
    click: ".kid-shop-btn",
    config: (t) => ({
      kid_mode: true,
      points_backend: true,
      show_streak: true,
      reward_approval: true,
      rewards: t.rewards,
      persons: persons(t, ["lina", "ben"]),
    }),
    pending: true,
  },
  kiosk: {
    width: 760,
    height: 640,
    config: (t) => ({
      kiosk: true,
      points_backend: true,
      shopping_lists: "todo.shopping",
      context_rules: [binRule(t)],
      ...rotation(t),
      persons: persons(t, ["lina", "ben", "mom", "dad"]),
    }),
  },
  swap: {
    width: 760,
    offer: true, // Lina or Ben offers the first chore to the other one
    config: (t) => ({
      title: t.title,
      points_backend: true,
      chore_swap: true,
      allow_add: false,
      ...rotation(t),
      persons: [who(t, "lina", []), who(t, "ben", [])],
    }),
  },
  fairness: {
    width: 760,
    config: (t) => ({
      title: t.parents,
      points_backend: true,
      show_fairness: true,
      persons: [
        { ...who(t, "mom", "todo.mom"), share: 50 },
        { ...who(t, "dad", "todo.dad"), share: 50 },
      ],
    }),
  },
  eisenhower: {
    width: 860,
    config: (t) => ({
      title: t.parents,
      eisenhower: true,
      context_rules: [binRule(t)],
      persons: [who(t, "mom", "todo.mom_e"), who(t, "dad", "todo.dad_e")],
    }),
  },
  groups: {
    width: 460,
    config: (t) => ({
      title: t.momsTasks,
      group_by_due: true,
      allow_add: false,
      persons: [who(t, "mom", "todo.long")],
    }),
  },
  dark: {
    width: 1000,
    dark: true,
    config: (t) => ({
      ...SCENES.board.config(t),
      theme: "dark",
    }),
  },
  night: {
    width: 560,
    at: "21:42", // the clock shows today at this time
    config: (t) => ({
      night_start: "21:00",
      night_end: "06:30",
      persons: persons(t, ["lina", "ben", "mom", "dad"]),
    }),
  },
  tags: {
    width: 900,
    before: true, // the shared list as typed, left of the card
    config: (t) => ({
      title: t.kids,
      title_tags: true,
      points_backend: true,
      allow_add: false,
      persons: [who(t, "lina", "todo.family"), who(t, "ben", "todo.family")],
    }),
  },
  private: {
    width: 760,
    config: (t) => ({
      title: t.title,
      private_patterns: [t.privateTag],
      points_backend: true,
      allow_add: false,
      persons: [who(t, "lina", "todo.lina"), who(t, "mom", "todo.mom_p")],
    }),
  },
  rotation: {
    width: 960,
    // Ben is on a school trip; last week Lina did one of Mom's chores
    states: { "input_boolean.ben_away": "on" },
    ledger: {
      lina: {
        covers: [
          {
            key: "todo.rota|rota-x|2026-01-04",
            helper: "person.lina",
            absent: "person.mom",
            chore: "",
            settled_by: null,
          },
        ],
      },
    },
    config: (t) => ({
      title: t.title,
      points_backend: true,
      catch_up: true,
      rotation: true,
      rotation_lists: "todo.rota",
      allow_add: false,
      persons: [
        who(t, "lina", []),
        { ...who(t, "ben", "todo.ben_trip"), away_entity: "input_boolean.ben_away" },
        who(t, "mom", []),
      ],
    }),
  },
  context: {
    width: 460,
    // Dad is out, it rains, the bins go out tomorrow
    states: { "person.dad": "not_home", "weather.home": "rainy" },
    config: (t) => ({
      title: t.dadsTasks,
      points_backend: true,
      allow_add: false,
      context_rules: [
        binRule(t),
        {
          match: "shopping|einkauf",
          entity: "person.dad",
          state: "not_home",
          effect: "highlight",
          label: t.outLabel,
        },
        { match: "garden|garten", entity: "weather.home", state: "rainy", effect: "hide" },
      ],
      persons: [who(t, "dad", "todo.dad_ctx")],
    }),
  },
  shopping: {
    width: 760,
    config: (t) => ({
      title: t.title,
      title_tags: true,
      shopping_lists: "todo.groceries",
      points_backend: true,
      allow_add: false,
      persons: [who(t, "lina", "todo.lina"), who(t, "dad", ["todo.dad", "todo.groceries"])],
    }),
  },
  clean: {
    width: 900,
    config: (t) => cleanFamily(t),
  },
  "clean-dark": {
    width: 900,
    dark: true,
    config: (t) => ({ ...cleanFamily(t), theme: "dark" }),
  },
  "ha-theme": {
    width: 760,
    themes: { darkMode: false, themes: { Midnight: MIDNIGHT } },
    config: (t) => ({
      title: t.title,
      ha_theme: "Midnight",
      points_backend: true,
      show_streak: true,
      allow_add: false,
      context_rules: [binRule(t)],
      ...rotation(t),
      persons: persons(t, ["lina", "ben"]),
    }),
  },
  phone: {
    width: 360,
    height: 1600,
    phone: true, // in a simple phone frame
    config: (t) => ({
      title: t.title,
      points_backend: true,
      show_streak: true,
      context_rules: [binRule(t)],
      ...rotation(t),
      persons: persons(t, ["lina", "ben"]),
    }),
  },
};

/** The "tags" scene: the shared list as it was typed, tags in colour. */
function beforePanel(t) {
  const rows = t.lists.family
    .map(([summary]) => {
      const text = summary.replace(/(^|\s)([@+][\p{L}\p{N}_-]+)/gu, "$1<b>$2</b>");
      return `<div class="src-row"><span class="src-dot"></span><span>${text}</span></div>`;
    })
    .join("");
  return (
    `<div class="src"><div class="src-head">📝 ${t.familyList}</div>` +
    `<div class="src-sub">${t.typedIn}</div>${rows}</div><div class="src-arrow">→</div>`
  );
}

/** Today at "HH:MM" in Berlin, the time zone of the pictures. */
function berlinToday(hhmm) {
  const now = new Date();
  const zone = { timeZone: "Europe/Berlin" };
  const ymd = new Intl.DateTimeFormat("en-CA", zone).format(now); // YYYY-MM-DD
  const gmt = new Intl.DateTimeFormat("en-US", { ...zone, timeZoneName: "longOffset" })
    .formatToParts(now)
    .find((p) => p.type === "timeZoneName").value; // "GMT+01:00", or "GMT"
  return new Date(`${ymd}T${hhmm}:00${gmt.slice(3) || "Z"}`);
}

/* ---- page ---------------------------------------------------------- */

const page = (
  { width, dark, before, phone },
  t,
) => `<!doctype html><html><head><meta charset="utf-8"><style>
  :root {
    --primary-background-color: ${dark ? "#111318" : "#f2f4f7"};
    --primary-text-color: ${dark ? "#e6e8eb" : "#1c1c1e"};
    --secondary-text-color: ${dark ? "#9aa0a6" : "#6b7280"};
    --card-background-color: ${dark ? "#1c1f26" : "#ffffff"};
    --primary-color: #03a9f4;
    --divider-color: ${dark ? "rgba(255,255,255,.12)" : "rgba(0,0,0,.12)"};
    --ha-card-border-radius: 16px;
    --ha-font-family-body: Inter, Roboto, "Noto Sans", sans-serif;
  }
  html, body { margin: 0; background: var(--primary-background-color); }
  body { font-family: Inter, Roboto, "Noto Sans", sans-serif; -webkit-font-smoothing: antialiased; }
  #shot { width: ${width}px; padding: 20px; box-sizing: content-box; }
  #shot.before { display: flex; align-items: flex-start; gap: 14px; }
  #card { flex: 1; min-width: 0; }
  #shot.phone { border: 10px solid #1f2937; border-radius: 44px; padding: 30px 12px; }
  .src {
    width: 290px; flex: none; padding: 16px 18px; border-radius: 16px;
    background: var(--card-background-color); color: var(--primary-text-color);
    box-shadow: 0 1px 3px rgba(0, 0, 0, .08);
  }
  .src-head { font-size: 19px; font-weight: 700; }
  .src-sub { margin: 2px 0 10px; font-size: 13px; color: var(--secondary-text-color); }
  .src-row {
    display: flex; align-items: center; gap: 10px; padding: 10px 0;
    border-top: 1px solid var(--divider-color); font-size: 15px;
  }
  .src-row b { color: #0284c7; font-weight: 650; }
  .src-dot { width: 16px; height: 16px; flex: none; border: 2px solid #9ca3af; border-radius: 50%; }
  .src-arrow { align-self: center; font-size: 30px; color: var(--secondary-text-color); }
</style></head><body><div id="shot" class="${before ? "before" : ""} ${phone ? "phone" : ""}">${
  before ? beforePanel(t) : ""
}<div id="card"></div></div></body></html>`;

/** Runs in the page: fake Home Assistant + the card. */
/** In the page: whoever has this chore this round offers it to the other one, for 10 points. */
async function offerFirstChore(title) {
  const el = document.querySelector("family-task-card");
  const owner = [...el.shadowRoot.querySelectorAll(".col")].findIndex((c) =>
    c.textContent.includes(title),
  );
  const who = ["lina", "ben"];
  const h = el.hass;
  const { items } = await h.callWS({ type: "todo/item/list", entity_id: "todo.chores" });
  const item = items.find((i) => i.summary === title);
  const offer = {
    id: "o1",
    key: `todo.chores|${item.uid}|${item.due}`,
    chore: title,
    from: `person.${who[owner]}`,
    to: `person.${who[1 - owner]}`,
    points: 10,
    until: item.due,
    accepted: false,
  };
  const states = { ...h.states };
  for (const w of who) {
    const s = states[`sensor.${w}_points`];
    states[`sensor.${w}_points`] = { ...s, attributes: { ...s.attributes, offers: [offer] } };
  }
  el.hass = { ...h, states };
  await new Promise((r) => setTimeout(r, 300));
}

function mount({
  config,
  lang,
  lists,
  names,
  avatars,
  ledger,
  pending,
  extraStates,
  extraLedger,
  themes,
}) {
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const day = (offset) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offset);
    return ymd(d);
  };
  // Rotation chores belong to this week's round: due on its Sunday.
  const sunday = 6 - ((new Date().getDay() + 6) % 7);

  const items = {};
  for (const [list, rows] of Object.entries(lists)) {
    items[`todo.${list}`] = rows.map(([summary, due, done], i) => ({
      uid: `${list}-${i}`,
      summary,
      status: done ? "completed" : "needs_action",
      ...(due === null || due === undefined ? {} : { due: day(due === "round" ? sunday : due) }),
    }));
  }

  const states = {};
  for (const [entity, list] of Object.entries(items)) {
    states[entity] = {
      entity_id: entity,
      state: String(list.filter((i) => i.status !== "completed").length),
      last_changed: new Date().toISOString(),
      attributes: {
        friendly_name: names[entity] ?? entity.split(".")[1],
        supported_features: 1 | 2 | 4 | 16,
      },
    };
  }
  for (const [key, [emoji, bg]] of Object.entries(avatars)) {
    // double quotes only: the card puts the picture into url('…')
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120">` +
      `<circle cx="60" cy="60" r="60" fill="${bg}"/>` +
      `<text x="60" y="66" font-size="64" text-anchor="middle" dominant-baseline="middle">${emoji}</text></svg>`;
    states[`person.${key}`] = {
      entity_id: `person.${key}`,
      state: "home",
      attributes: {
        friendly_name: key,
        entity_picture: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
      },
    };
    const l = ledger[key];
    const waiting = pending && key === "lina";
    states[`sensor.${key}_points`] = {
      entity_id: `sensor.${key}_points`,
      state: String(l.earned - l.redeemed - (waiting ? 30 : 0)),
      attributes: {
        person: `person.${key}`,
        ...l,
        reserved: waiting ? 30 : 0,
        pending: waiting
          ? [
              {
                id: "r1",
                reward: config.rewards?.[1]?.name ?? "",
                points: 30,
                at: new Date().toISOString(),
              },
            ]
          : [],
        ...(extraLedger[key] ?? {}),
      },
    };
  }
  for (const [entity, state] of Object.entries(extraStates)) {
    states[entity] = { entity_id: entity, attributes: {}, ...states[entity], state };
  }
  states["binary_sensor.bin_day_tomorrow"] = {
    entity_id: "binary_sensor.bin_day_tomorrow",
    state: "on",
    attributes: {},
  };

  const service = {};
  const hass = {
    locale: { language: lang },
    language: lang,
    states,
    services: {
      family_tasks: {
        award: service,
        revoke: service,
        redeem: service,
        adjust: service,
        request_reward: service,
        approve: service,
        deny: service,
        offer_chore: service,
        answer_offer: service,
        cover: service,
        even_out: service,
      },
    },
    callWS: async (msg) => ({ items: items[msg.entity_id] ?? [] }),
    callService: async () => {},
    ...(themes ? { themes } : {}),
  };
  const el = document.createElement("family-task-card");
  el.setConfig({ type: "custom:family-task-card", ...config });
  el.hass = hass;
  document.getElementById("card").appendChild(el);
}

/* ---- run ----------------------------------------------------------- */

if (!existsSync(BUNDLE)) throw new Error("family-task-card.js missing – run `npm run build` first");
if (!CHROME) throw new Error("No Chromium found – set CHROME_PATH");

const browser = await chromium.launch({ executablePath: CHROME });
const only = process.argv.slice(2);
for (const lang of ["en", "de"]) {
  const t = TEXT[lang];
  mkdirSync(join(OUT, lang), { recursive: true });
  for (const [name, scene] of Object.entries(SCENES)) {
    if (only.length && !only.includes(name)) continue;
    const ctx = await browser.newContext({
      viewport: { width: scene.width + (scene.phone ? 60 : 40), height: scene.height ?? 900 },
      deviceScaleFactor: 2,
      locale: lang === "de" ? "de-DE" : "en-GB",
      timezoneId: "Europe/Berlin",
    });
    const tab = await ctx.newPage();
    if (scene.at) await tab.clock.setFixedTime(berlinToday(scene.at));
    await tab.setContent(page(scene, t));
    // Home Assistant's <ha-card> is a block; outside HA it would be inline.
    await tab.evaluate(() =>
      customElements.define(
        "ha-card",
        class extends HTMLElement {
          constructor() {
            super();
            this.attachShadow({ mode: "open" }).innerHTML =
              "<style>:host{display:block}</style><slot></slot>";
          }
        },
      ),
    );
    await tab.addScriptTag({ path: BUNDLE, type: "module" });
    await tab.waitForFunction(() => customElements.get("family-task-card"));
    await tab.evaluate(mount, {
      config: scene.config(t),
      lang,
      lists: t.lists,
      names: { "todo.shopping": t.shopping, "todo.groceries": t.shopping },
      avatars: AVATARS,
      ledger: LEDGER,
      pending: !!scene.pending,
      extraStates: scene.states ?? {},
      extraLedger: scene.ledger ?? {},
      themes: scene.themes,
    });
    await tab.waitForTimeout(600);
    if (scene.offer) await tab.evaluate(offerFirstChore, t.lists.chores[0][0]);
    if (scene.click) {
      await tab.locator(scene.click).first().click();
      await tab.waitForTimeout(400);
    }
    await tab.evaluate(() => document.fonts.ready);
    const file = join(OUT, lang, `${name}.png`);
    await tab.locator("#shot").screenshot({ path: file });
    console.log("wrote", file.replace(ROOT + "/", ""));
    await ctx.close();
  }
}
await browser.close();
