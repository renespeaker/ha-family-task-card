# Family Task Card — Roadmap

> 🌐 **English** (this page) · [Deutsch](ROADMAP.de.md)

Vision, MVP and planned stages. It builds on the design decisions so far and on
an interactive concept mock-up (grown-up board, kid mode, phone configuration,
context tasks, reward shop, the kiosk moment, shopping with Bring!).

## Guiding idea

> Turn every to-do (Apple Reminders, Todoist, Google Tasks, HA, Bring!) into a
> **smart, gamified** family task that reacts to the real world.

The unfair advantage over standalone apps: **context from Home Assistant**
(calendar, weather, presence, sensors) plus the tasks in one place — in the look
of the Family Board Card.

## Architecture principles

- **Provider-agnostic through `todo.*` entities.** Apple Reminders (CalDAV/
  iCloud), Todoist, Google Tasks, Bring! and local to-do lists all appear in HA
  as `todo` entities. The card reads and writes those → **bidirectional**,
  without a line of per-provider code.
- **Theme-aware.** HA CSS variables throughout (`--card-background-color`,
  `--primary-text-color`, `--divider-color`, accent = `--primary-color`), and the
  same person palette as the Family Board Card.
- **Gamification as its own layer.** Ownership, points, rewards and approvals are
  managed by the Family Task Card on top (Bring! and todo lists have no notion of
  "who is responsible").
- **Local & private.** No separate cloud account for children.
- **A plain Lovelace card.** Shipped as a HACS dashboard card (like the Family
  Board Card) — no integration, no restart. The optional
  [Family Task Card Integration](https://github.com/renespeaker/ha-family-task-integration)
  adds a persistent points ledger, approvals by push, statistics and handing
  chores over; the card works without it.

## MVP (v0.x)

The goal: a usable, coherent card with the core loop.

- [x] The card (grown-up board) in the Family Board look: a column per person,
      avatar, tiles with an emoji and a `border-left` accent, checking off writes
      back to the `todo` entity (read live via `todo/item/list`).
- [x] Points and family-goal progress (points per completed task, the family goal
      as a progress bar).
- [x] Mapping family members (`person.*`) ↔ `todo.*` lists — **through the card
      configuration** (`persons`), as in the Family Board Card. A visual editor
      (phone configuration) follows below.
- [x] **Visual card editor** (`LovelaceCardEditor`) — people (add/reorder/remove),
      `person.*` and `todo.*` lists through pickers, colour, points and goal
      through the UI instead of YAML; "detect people" picks up `person.*`. Works
      on a phone too.
- [x] **Kid mode** (`kid_mode`) — a big, tappable single-child layout for the wall
      tablet: avatar switcher at the top, XL task tiles with emoji, a points/goal
      bar and confetti feedback on check-off.
- [x] **Shopping with Bring!** (the card's part) — `shopping_lists` shows a Bring!
      list as a single "shopping" tile with 🛒, an item count, points
      (`shopping_points`) and an "open in Bring!" button; checking it off completes
      the whole trip in sync. Push delivery ships as an HA automation template
      (`examples/bring-push-automation.yaml`), not as card code.

> **Architecture decision.** The card reads and writes `todo` entities directly
> from the frontend (`hass.callWS` / `todo.update_item`) and is set up through the
> card configuration — exactly like the Family Board Card. Shipped as a plain
> **HACS Lovelace card** (no integration, no restart). Persistent gamification
> (points history, reward approvals, chore hand-overs) lives in an **optional
> backend**, the Family Task Card Integration (see the points ledger below).

## Killer features (after the MVP)

- [x] **Context tasks** — overdue tasks are marked urgent automatically;
      `context_rules` react to any HA entity (weather, presence, calendar,
      sensors) and hide tasks, highlight them or flag them as urgent. The
      escalation push stays an HA automation.
- [x] **Reward shop with parental approval** — `rewards` in the config, balance =
      earned − redeemed (redeemed held in an `input_number` per person), redeeming
      behind a **parent PIN** right in the card (board and kid mode). Open
      (backend): photo proof, automatic pocket money. Approval by push: see below.
- [x] **Celebrate actions** — make success tangible through HA:
      `celebrate.actions` calls any HA service (light/sound/TTS/push) on
      `all_done` / `task` / `reward`, with `{name}`/`{task}` placeholders.
- [x] **Person switch by NFC/presence** — `active_person_entity`: the card follows
      the active person (kid mode focuses, the board highlights); HA sets the
      entity from an NFC tag, presence or a button.
- [x] **Kiosk layout** — a dedicated wall-tablet layout (`kiosk`): a "whose turn
      is it?" idle screen with large avatars, tapping focuses that person, and
      `auto_return` goes back to the selection after a while.
- [x] **Appearance sliders** — in the visual editor: `scale` (the whole card),
      `font_scale` (text only) and `avatar_scale` (avatars/pictures only), each in %.

## Later / roadmap

- [x] Assign a single item to a person (instead of "the whole shopping trip") — with
      `title_tags`: "Milk @Ben" becomes Ben's own task.
- [x] **Shorthand in titles** — `title_tags`: "Tidy room @Lina +20", typed into any
      app or told to a voice assistant, makes the task Lina's and worth 20 points;
      one shared list is enough for the whole family.
- [ ] Location reminders (geofence) and auto-assignment to "whoever is out".
- [x] Fair auto-rotation of recurring chores ("taking turns") — `rotation`: switch
      in the editor, weekly/daily rounds worked out from the calendar, chores reopen
      each round, "next week: …" hint; chores earn points with the points ledger.
- [x] **The rotation knows who is away** — `persons[].away_entity`: while it is on
      (a holiday switch, a calendar entry), the others take over that person's
      chores, the one with the fewest first ("🤝 instead of Ben"). With `catch_up`
      they make up for it in a later round ("↩️ making up for Lina", integration
      v0.5.0).
- [x] **Hand a chore over** — `chore_swap`: offer a chore of this round to someone
      else, as a favour or for points; they take it over or say no (points ledger,
      integration v0.4.0).
- [x] **Points ledger** (optional
      [Family Task Card Integration](https://github.com/renespeaker/ha-family-task-integration), phase 1) —
      `points_backend`: points booked for good, once per task (and once per round
      for chores), unchecking takes them back, rewards paid from the ledger, a
      points sensor per person.
- [x] **Reward approval by push** (integration v0.2.0) — `reward_approval`: kids
      request, points are reserved, parents approve/deny from the push (or in the
      card with the parent PIN).
- [x] **Statistics** (integration v0.3.0) — leaderboard for this week/month
      (`leaderboard_period`), streaks "⚡ 5" (`show_streak`). Next: photo proof.
- [x] **Fair share** — `show_fairness`: a bar with each person's share of the
      points (this week/month with the ledger), compared with an agreed share per
      person (`persons[].share`).
- [x] **Private tasks** — `private_patterns`: a task tagged e.g. `#private` shows
      only as "🔒 Private" — on the board, in kid mode, in the kiosk and the
      Eisenhower view, and in celebrate actions and the points ledger.
- [x] **Night screen** — `night_start` / `night_end`: a calm, dark clock at night
      instead of bright tiles; a tap or a motion sensor (`night_wake_entity`)
      brings the tasks back for a while.
- [x] Levels and badges (from earned points) plus a family leaderboard
      (`level_size`, `level_emojis`, `show_leaderboard`). Open: avatar progress,
      a points history in the card.
- [x] **Add a task** right in the card (`todo.add_item`, wherever the list
      supports CREATE; `allow_add`).
- [x] **Sorting and filtering** of open tasks (`sort`, `hide_empty`, `due_soon`).
- [x] **Due-date groups & filters** — `group_by_due` (Overdue / Today / Soon /
      Later / No date, the last two collapsed), `hide_undated`, `show_within`;
      lists can override the card (`- entity: …`).
- [x] **Eisenhower view** (own mode for parents, not for kids) — `eisenhower`:
      urgent from the due date (`urgent_within`), important via "!" at the start
      of the title or `important: true` on a list.
- [x] **Everything in the visual editor** — settings in collapsible sections,
      panels for rewards, context rules and celebrate actions (HA action editor),
      per-list switches; a test checks that every documented option is in the menu.
- [x] **Bilingual (EN/DE)** — the language follows the HA interface (`localize.ts`).
- [x] **Theme-aware plus a dark-mode switch** — follows the HA theme; `theme:
      auto|dark|light` forces a colour scheme inside the card (for a wall tablet, say).
- [x] **A theme per card** — `ha_theme`: any installed Home Assistant theme for
      just this card, in its light or dark mode.
- [x] **Clean design** — `style: clean`: calm grouped lists under a large title,
      round check circles, rows of at least 44 px, the system font and no emoji;
      a segmented control shows one person or everyone; light and dark.
- [ ] A read-aloud / symbol mode for children who cannot read yet; chore packs by age.
- [x] **Due tasks in the Family Board Card** — since board v0.27 that card can show
      due tasks from the same `todo.*` lists as chips. Both cards stay independent:
      neither requires the other. Open: nothing planned — a deeper coupling would
      break single-card installs.
- [ ] More languages (currently EN/DE).
- [x] **English documentation** — README and roadmap are English first, with the
      German versions alongside as `README.de.md` / `ROADMAP.de.md`.
- [x] **Capability detection** — the card reads `supported_features` of the `todo`
      entity; lists that cannot be checked off are shown read-only (🔒) instead of
      swallowing taps.
- [x] **Microsoft To Do** — via the community integration *MS365 To Do* (HACS,
      Microsoft Graph), with an illustrated guide incl. the Entra app
      ([docs/microsoft-todo.md](docs/microsoft-todo.md)). The card reads midnight
      timestamps as all-day due dates (otherwise "due today" would turn "overdue"
      at 00:00). Building our own Graph integration was deliberately dropped.

## Provider matrix

The card works with **any** HA `todo` integration and adapts to what it can do.
The popular ones:

| Provider           | Read | Check off | Note                                  |
|--------------------|:----:|:---------:|---------------------------------------|
| Local to-do list   |  ✅  |    ✅     | native to HA                          |
| Apple Reminders    |  ✅  |    ✅     | via the CalDAV/iCloud `todo` entity   |
| Todoist            |  ✅  |    ✅     | official integration                  |
| Google Tasks       |  ✅  |    ✅     | official integration                  |
| Bring!             |  ✅  |    ✅     | shared list; assignment lives in the card |
| Microsoft To Do    |  ✅  |    ✅     | via *MS365 To Do* (HACS); [guide](docs/microsoft-todo.md) |
| Google Keep        |  ⚠️  |    ⚠️     | no official integration               |

Legend: ✅ through that provider's HA `todo` integration; ⚠️ only through
community solutions or a bridge.
