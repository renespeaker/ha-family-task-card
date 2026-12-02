# 🧹 Family Task Card

> 🌐 **English** (this page) · [Deutsch](README.de.md)

![Family Task Card – a board per person with tasks, points, levels, streaks, a shopping trip and the weekly leaderboard](https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/board.png)

> **Status: usable (v0.23.0).** Everything under [Features](#features) is in.
> The card reads `todo.*` lists live, writes back on check-off and adapts to
> every integration — what's next is in [ROADMAP.md](ROADMAP.md).

A **gamified family task / chore card** for
[Home Assistant](https://www.home-assistant.io/) — playful for grown-ups **and**
kids, in the look of the
[Family Board Card](https://github.com/renespeaker/ha-family-board-card) and
**theme-aware** (uses HA CSS variables throughout, so it follows your dashboard
theme).

## Idea

Tasks per person — with avatars from your `person.*` entities, a color per family
member, points and rewards. **Provider-agnostic**, because the card builds on
Home Assistant's `todo.*` entities: Apple Reminders, Todoist, Google Tasks,
Bring! and local to-do lists all expose such entities — checking a task in the
card checks it off **bidirectionally** in the source app too. No separate cloud
account for kids, everything stays in HA.

## Features

<p align="center">
  <a href="#kid-mode"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/kid.png" alt="Kid mode: big tiles for one child" width="257"></a>
  <a href="#kiosk-mode-wall-tablet"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/kiosk.png" alt="Kiosk mode: the “Who's there?” screen" width="339"></a>
  <br>
  <a href="#eisenhower-view-for-parents"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/eisenhower.png" alt="Eisenhower view for the parents" width="295"></a>
  <a href="#night-screen"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/night.png" alt="Night screen with a big clock" width="330"></a>
</p>

**Tasks**

- **A column per person** — avatar, colour, points and level, filled from
  [any to-do list](#platforms--providers-ios--android): Apple Reminders, Google
  Tasks, Todoist, Microsoft To Do, Bring! or a local list. Checking a task off in
  the card checks it off in that app too.
- **[Shorthand in titles](#shorthand-in-titles-person-points)** — "Tidy room
  @Lina +20", typed into any app or told to a voice assistant, says whose task
  it is and what it is worth. One shared list is enough for the whole family.
- **[Context tasks](#context-tasks)** — tasks react to weather, presence, the
  calendar or any sensor: hidden, highlighted or marked urgent.
- **[Due-date groups & filters](#due-date-groups--filters)** — Overdue, Today,
  Soon, Later; or just what is due.
- **[Private tasks](#private-tasks)** — a task tagged `#private` shows only as
  🔒 Private, so the family tablet doesn't give a present away.
- **[Shopping with Bring!](#shopping-with-bring)** — the whole shopping trip as
  one task with points.
- **[Eisenhower view](#eisenhower-view-for-parents)** — a priority grid for the
  parents.

**Taking turns**

- **[Auto-rotation](#auto-rotation-take-turns)** — shared chores move to the next
  person every week or day and reopen each round.
- **It knows who is away** — the others step in, and later the one who was away
  makes up for it.
- **Hand a chore over** — to someone else, as a favour or for points.
- **[Fair share](#fair-share)** — each person's share of the work next to the
  share you agreed on.

**Points & rewards**

- **[Levels, badges & leaderboard](#levels-badges--leaderboard)** — with the
  points ledger also streaks and a weekly or monthly ranking.
- **[Reward shop](#reward-shop)** — redeem points behind a parent PIN, or ask and
  get approval by push.
- **[Points ledger](#points-ledger-optional-integration)** (optional integration)
  — points kept for good, chores that earn points, statistics and a points sensor
  per person.
- **[Celebrate actions](#celebrate-actions-make-success-tangible)** — a light
  turns green, a sound, an announcement or a push when someone is done.

**On the wall tablet**

- **[Kid mode](#kid-mode)** — big tiles, tap to complete, confetti.
- **[Kiosk mode](#kiosk-mode-wall-tablet)** — a "Who's there?" screen; an NFC tag
  or presence picks the person, and afterwards it tidies itself back up.
- **[Night screen](#night-screen)** — a calm clock at night; a tap or a motion
  sensor wakes it.

**Setup & look**

- **[Visual editor](#configuration)** — every option without YAML, on a phone
  too.
- **[Theme-aware](#dark-mode--color-scheme)** with a dark-mode switch, and
  [sliders](#appearance-size-text-pictures) for size, text and pictures.
- **[Clean design](#theme-per-card--the-clean-design)** — calm grouped lists
  with a large title, light and dark; or any installed theme for just this
  card.
- **English and German**, following the Home Assistant language.

What's next (location reminders, photo proof, more languages …) is in
[ROADMAP.md](ROADMAP.md).

## How it works with the Family Board Card

The same design language, the same `person.*` entities and **the same person
palette** – kept as a mirrored file in both projects, so the same person has the
same colour on both cards.

Since board v0.27 the [Family Board Card](https://github.com/renespeaker/ha-family-board-card)
can additionally show due tasks from the same `todo.*` lists as chips.

**Both cards still stand entirely on their own.** Neither requires the other,
they never talk to each other — each talks to Home Assistant. Install just one
and you will never notice the other exists.

## Platforms & providers (iOS / Android)

The card runs everywhere Home Assistant runs — in the browser and **in the HA
Companion app on iPhone/iPad and Android**. The layout is **responsive**: on a
phone the person columns stack, controls are touch-sized, and kid mode is built
for a wall tablet.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/phone.png" alt="The card on a phone: the person columns stack" width="260"></p>

Because the card builds on `todo.*` entities, it is **provider- and
platform-agnostic** — the respective HA integration supplies the list and the
card uses it **without provider-specific code**. It also detects each list's
**capabilities** (`supported_features`): a list that can't be checked off is
shown read-only (🔒) instead of a dead tap.

| Provider | HA integration | Account | Read · Check off |
|---|---|---|:---:|
| 🍎 **Apple Reminders** | [CalDAV](https://www.home-assistant.io/integrations/caldav/) (iCloud) | Apple ID | ✅ · ✅ |
| 🟦 **Google Tasks** | [Google Tasks](https://www.home-assistant.io/integrations/google_tasks/) | Google | ✅ · ✅ |
| 🔴 **Todoist** | [Todoist](https://www.home-assistant.io/integrations/todoist/) | Todoist | ✅ · ✅ |
| 🛒 **Bring!** | [Bring!](https://www.home-assistant.io/integrations/bring/) | Bring! | ✅ · ✅ |
| 📝 **Local to-do list** | HA-native | – | ✅ · ✅ |
| 🟦 **Microsoft To Do** | [MS365 To Do](https://github.com/RogerSelwyn/MS365-ToDo) (HACS, community) | Microsoft | ✅ · ✅ ([guide](docs/microsoft-todo.md)) |
| 🟡 **Google Keep** | none official | Google | ⚠️ unofficial |

> "Android" is not an app — Android users mostly use **Google Tasks, Microsoft
> To Do or Todoist**. All three are covered. **Microsoft To Do** has no official
> HA integration (yet), but works reliably through the community integration
> *MS365 To Do* — with an
> [**illustrated step-by-step guide**](docs/microsoft-todo.md).

### Setting up a provider (quick guides)

All paths end the same way: the list shows up as a `todo.*` entity that you pick
**per person in the editor**. Checking off in the card syncs back.

- **🍎 Apple Reminders** — add the *CalDAV* HA integration with the iCloud CalDAV
  URL + Apple ID + an **app-specific password**
  ([appleid.apple.com](https://appleid.apple.com) → Sign-In & Security).
- **🟦 Google Tasks** — add the *Google Tasks* HA integration and sign in with
  Google; each Tasks list becomes a `todo.*`.
- **🔴 Todoist** — add the *Todoist* HA integration with your API token.
- **🟦 Microsoft To Do** — community integration *MS365 To Do* (HACS) plus an
  Entra app at Microsoft. It's the most involved path (~15 min), so there's an
  [**illustrated guide**](docs/microsoft-todo.md). Important: tick
  **"Enable update"** during setup, otherwise the lists are read-only.
- **🛒 Bring!** — add the *Bring!* HA integration with a Bring! account (see below).
- **📝 Local** — Settings → Devices & Services → Helpers → *To-do list*.

**Push / deep links:** notifications (e.g. "Shopping is due", "X is done") go
through `notify.mobile_app_*`; to open an app/URL use `url` on iOS and
`clickAction` on Android (example: `examples/bring-push-automation.yaml`).

## Installation

The Family Task Card is a **Lovelace card** (frontend) — just like the Family
Board Card. There is **no integration** to add and **no restart** required.

### Via the Marketplace or HACS (recommended)

[![Open the Family Task Card in the Marketplace or HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=renespeaker&repository=ha-family-task-card&category=plugin)

1. Home Assistant 2026.11 or newer: **Settings → Marketplace**, search for
   **"Family Task Card"** and install it. Older versions: the same in **HACS**.
   The button above opens the right one, and the resource is registered
   automatically.
2. **Hard-refresh** the browser once (Ctrl+Shift+R) so the card loads.
3. Dashboard → Add card → search for **"Family Task Card"**.

> **Not listed yet?** Add it as a custom repository (*Custom repositories* in the
> Marketplace or in HACS): `https://github.com/renespeaker/ha-family-task-card`,
> type **Dashboard**.

### Manual (without HACS)

1. Copy `family-task-card.js` from this repo to `config/www/`.
2. Settings → **Dashboards → ⋮ → Resources → Add resource**: URL
   `/local/family-task-card.js`, type **JavaScript module**.
3. Hard-refresh the browser, then add the card.

> **Installed an earlier version as an integration?** Remove the old "Family
> Task Card" integration under *Devices & services* and uninstall it in HACS,
> then install the card as a **Dashboard** as above.

## Configuration

The card is configured per person with one or more `todo.*` lists — the same way
the Family Board Card uses `persons`. Easiest via the **visual editor** (edit the
card on the dashboard): add/sort persons, assign `person.*` & `todo.*` lists from
pickers, choose a color, set points & a goal — works on the phone too. **"Detect
persons"** imports existing `person.*` entities.

**Every option can be set in the editor** — no YAML needed. The settings are
grouped into collapsible sections (*General · Mode · Tasks & filters · Chore
rotation · Points & levels · Shopping · Appearance*), followed by panels for
**rewards**, **context rules** and **celebrate actions** (with Home Assistant's
own action editor for lights, sounds, announcements and pushes). Each person
has **list settings** for every list: *important* (Eisenhower view), *hide tasks
without a date* and *only due within … days*. If you prefer YAML:

```yaml
type: custom:family-task-card
title: Family tasks
points_per_task: 10   # points per completed task (default 10)
goal: 200             # optional family goal -> progress bar
show_completed: false # also show completed tasks (dimmed)
persons:
  - name: Mom
    person: person.mom          # optional -> avatar + display name
    lists: todo.mom_tasks       # one list ...
  - name: Dad
    person: person.dad
    lists:
      - todo.dad_tasks          # ... or several
      - todo.shopping_bring
  - name: Lina
    color: "#FB7185"            # optional color override
    lists: todo.lina_chores
```

| Option | Type | Description |
|---|---|---|
| `persons` | list (required) | Family members; each with `name`/`person`/`lists`. |
| `persons[].lists` | entity/entities | `todo.*` entity/entities belonging to this person. |
| `persons[].person` | `person.*` | optional — provides avatar & display name. |
| `persons[].color` | color | optional — overrides the palette. |
| `persons[].points_entity` | `input_number` | balance helper (redeemed points) for the shop. |
| `persons[].share` | number | optional — agreed share of the work in percent, for the fair-share bar. |
| `persons[].away_entity` | entity | optional — "on" while this person is away; the rotation skips them (see below). |
| `title` | text | card title. |
| `points_per_task` | number | points per completed task (default 10). |
| `goal` | number | family points goal → progress bar. |
| `show_completed` | bool | also show completed tasks (dimmed). |
| `kid_mode` | bool | big, tappable kid layout (avatar switcher). |
| `shopping_lists` | entity/entities | `todo.*` lists (e.g. Bring!) shown as one "shopping" tile. |
| `shopping_points` | number | points for a finished shopping trip (default = per task). |
| `bring_deeplink` | text | target of the "Open in Bring!" button (default web.getbring.com). |
| `highlight_overdue` | bool | mark overdue tasks as urgent (default on). |
| `context_rules` | list | rules that react to HA state (see below). |
| `rewards` | list | rewards for the shop (`name`, `cost`, `emoji`). |
| `parent_pin` | text/number | PIN for the parent approval on redeeming. |
| `celebrate` | object | HA services on success (light/sound/TTS/push, see below). |
| `level_size` | number | points per level (default 100, 0 = off). |
| `level_emojis` | list | badge per level tier (optional). |
| `show_leaderboard` | bool | ranking of persons by points under the board. |
| `show_fairness` | bool | fair-share bar: each person's share of the points (see below). |
| `fairness_period` | text | fair-share bar for `week` (default), `month` or `all`; week/month need `points_backend`. |
| `theme` | text | color scheme: `auto` (HA theme, default) / `dark` / `light`. |
| `ha_theme` | text | an installed Home Assistant theme, for this card only (see below). |
| `style` | text | the card's design: `classic` (default) or `clean` (see below). |
| `active_person_entity` | entity | card follows the active person (NFC/presence); empty = manual. |
| `kiosk` | bool | wall-tablet mode: idle "Who's there?" picker + auto-return. |
| `auto_return` | number | seconds of inactivity before returning to the picker (default 30, 0 = never). |
| `night_start` | time | night screen from this time (e.g. `"21:00"`): a calm, dark clock; a tap wakes the card. Needs `night_end`. |
| `night_end` | time | end of the night screen (e.g. `"06:30"`). |
| `night_wake_entity` | entity / list | motion or presence sensor(s): while one reports `on` the card stays awake, and a while after. |
| `allow_add` | bool | "add task" field per person (default on). |
| `title_tags` | bool | shorthand in titles: `@Name` makes a task that person's, `+20` sets its points (see below). |
| `private_patterns` | list | text in a title or description (e.g. `#private`) that shows a task only as “Private” (see below). |
| `sort` | text | order of open tasks: `manual` / `due` / `alpha`. |
| `hide_empty` | bool | hide persons with no open tasks. |
| `due_soon` | number | mark tasks due within X days as "due soon". |
| `group_by_due` | bool | board: group open tasks by due date; later/undated collapsed (see below). |
| `hide_undated` | bool | hide open tasks without a due date (lists can override). |
| `show_within` | number | only show tasks due within N days, overdue always; `0` = today (lists can override). |
| `eisenhower` | bool | parents' view: urgent × important grid instead of columns (see below). |
| `urgent_within` | number | Eisenhower: due within N days counts as urgent (default 2). |
| `scale` | number (%) | overall card size (zoom over everything). default 100. |
| `font_scale` | number (%) | text size only. default 100. |
| `avatar_scale` | number (%) | avatars/pictures and the card icon only. default 100. |
| `rotation` | bool | auto-rotation: chores from `rotation_lists` take turns between persons (see below). |
| `rotation_lists` | entity/entities | shared `todo.*` chore list(s) that rotate. |
| `rotation_period` | text | `week` (default, from Monday) or `day`. |
| `rotation_persons` | list | who takes part (person name or `person.*`); default everyone. |
| `rotation_reset` | bool | reopen chores at the start of each round (default on). |
| `chore_swap` | bool | with `points_backend`: hand a chore of this round to someone else, for points if you like (see below). |
| `catch_up` | bool | with `points_backend`: whoever was covered for while away does one of the helper's chores later (see below). |
| `points_backend` | bool | book points in the optional [Family Task Card Integration](https://github.com/renespeaker/ha-family-task-integration) (see below). |
| `reward_approval` | bool | with `points_backend`: rewards are requested and approved by push (see below). |
| `leaderboard_period` | text | with `points_backend`: rank by `all` (default), `week` or `month`. |
| `show_streak` | bool | with `points_backend`: "⚡ 5" next to the name — days in a row with a task. |

### Kid mode

With `kid_mode: true` the card shows a **big, tappable single-child layout** for
the wall tablet: an avatar switcher on top (whose turn is it?), XL tiles with
emoji below, a points/goal bar and a short confetti feedback on check-off. Great
as its own card on a kids' dashboard while the full board stays for the parents.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/kid.png" alt="Kid mode: avatar switcher on top, big tiles, points, level and streak" width="460"></p>

### Appearance (size, text, pictures)

The **visual editor** (card → Edit) has three sliders to adjust the look without
YAML — handy because kid mode, for example, is intentionally larger:

- **Card size (`scale`)** — zooms the **whole** card (layout, text and pictures
  together). Ideal to make a kids' card overall smaller or larger.
- **Font size (`font_scale`)** — adjusts **text only** (on top of the card size),
  e.g. for good legibility from across the room on a wall tablet.
- **Avatar / picture size (`avatar_scale`)** — adjusts **avatars/pictures** and
  the card icon only.

All three are in percent; **100 % = default** (nothing changes). They apply in
board, kid and kiosk mode.

```yaml
type: custom:family-task-card
scale: 90 # whole card at 90 %
font_scale: 120 # but text at 120 % (easy to read)
avatar_scale: 140 # big avatars
persons:
  - { name: Lina, person: person.lina, lists: todo.lina_chores }
```

### Auto-rotation (take turns)

No more arguing about who did the dishwasher last week: with **auto-rotation**
on, chores from a shared list **take turns** between persons — weekly (from
Monday) or daily. Switch it on in the visual editor under
**Auto-rotation (take turns)**; the settings appear once the switch is on.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/rotation.png" alt="Auto-rotation: Ben is away, so Lina and Mom do his chores (🤝 instead of Ben); Mom makes up for a chore Lina did for her (↩️); the other chores show who is next (🔄)" width="760"></p>

- **One shared chore list**, e.g. a local to-do list `todo.chores` with "Take out
  the bins", "Empty the dishwasher", "Set the table". Use a list just for this and
  don't also add it to a person.
- **Fair split, worked out from the calendar** — everyone gets their share, and
  next round each chore moves on to the next person. Every device (phone, wall
  tablet, kiosk) shows the same thing; nothing is stored.
- Each chore shows **who's next** ("🔄 next week: Ben").
- **Reopens every round** — at the start of a round, checked-off chores open
  again. The card keeps each chore due on the last day of the round, so a chore
  checked off in any app (e.g. on the phone) also counts. This needs a list that
  can hold a due date (the local to-do list can); otherwise turn
  *Reopen chores every round* off and reopen them with an automation.
- **Points for chores only with the points ledger** — chores start over every
  round, so live points would vanish every Monday. With the
  [points ledger](#points-ledger-optional-integration) chores earn
  points once per round.
- **Away? The others take over.** Give a person an `away_entity` – anything
  that is "on" while they are away, e.g. an `input_boolean` for a holiday or a
  school trip, or a calendar that is on during an entry. Their chores go to the
  others, to whoever has the fewest first; everyone else keeps their own. The
  chore says whose it is ("🤝 instead of Ben"), the column shows "✈️ away", and
  the points go to whoever did it. Once the switch is off, the usual turns
  apply again. In the editor this is *Away while on* in the person form.
- **Make up for it later.** With `catch_up: true` (*Make up for it after being
  away*) the ledger remembers who covered for whom. Back home, Ben does one of
  Lina's chores in a later round for every chore she did for him
  ("↩️ making up for Lina"); once he has checked it off, it's even. Unchecking
  either chore undoes its part. This needs the
  [points ledger](#points-ledger-optional-integration) (integration v0.5.0 or
  newer).
- **Hand a chore over.** With `chore_swap: true` (*Hand over chores* in the
  editor) whoever has a chore this round can offer it to someone else with 🔁 –
  as a favour or for 5, 10 or 20 of their points. The other person sees
  "🔁 Lina offers you Do the dishes · +10 ⭐" and takes it over or says no; the
  chore then shows "🔁 from Lina" and its points go to whoever does it. Open
  offers can be withdrawn with ✕, and every offer ends with its round. This
  needs the [points ledger](#points-ledger-optional-integration) (integration
  v0.4.0 or newer), which keeps the offers and moves the points.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/swap.png" alt="Handing a chore over: Lina has offered Do the dishes to Ben for 10 points; Ben sees the offer with Take over" width="560"></p>

```yaml
type: custom:family-task-card
rotation: true
rotation_lists: todo.chores        # one or more shared lists
rotation_period: week              # week (from Monday) | day
rotation_persons: [Lina, Ben]      # optional, default: everyone on the card
# rotation_reset: false            # don't reopen chores automatically
persons:
  - { name: Lina, person: person.lina, lists: todo.lina }
  - { name: Ben,  person: person.ben,  lists: todo.ben,
      away_entity: input_boolean.ben_away }   # optional: skipped while on
  - { name: Mom,  person: person.mom,  lists: todo.mom }
```

### Shopping with Bring!

> **Prerequisite:** Bring! needs the
> [**Bring! integration**](https://www.home-assistant.io/integrations/bring/) in
> Home Assistant and a **Bring! account** (the free Bring! app). The integration
> exposes your Bring! list as a `todo.*` entity, which this card then uses.
> Without Bring! the card works normally with any other `todo.*` lists.

Lists under `shopping_lists` (e.g. a Bring! list from the HA Bring integration)
are shown **as one "shopping" tile**: 🛒 + item count + an **"Open in Bring!"**
button. Tapping the tile completes the whole trip — every open item is checked
off and written **back to the source list**. A finished trip is worth
`shopping_points`.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/shopping.png" alt="Dad's column: the shopping trip as one tile with 3 items and an Open button; “Milk @Lina” on the same list became Lina's own task" width="560"></p>

```yaml
type: custom:family-task-card
shopping_lists: todo.shopping_bring
shopping_points: 20
# bring_deeplink: "https://web.getbring.com"   # optional
persons:
  - name: Dad
    person: person.dad
    lists:
      - todo.dad_tasks
      - todo.shopping_bring    # assign the same list to the person -> counts for them
```

The **push to the phone** that opens Bring! is a Home Assistant automation (not
the card) — a ready template is in
[`examples/bring-push-automation.yaml`](examples/bring-push-automation.yaml).

> Note: there is no public deep link to a *specific* Bring! list; the button
> opens Bring! in general. Shopping points are currently estimated live from the
> list state — or booked for good with the
> [points ledger](#points-ledger-optional-integration).

### Context tasks

The HA superpower: tasks **react to the state of your home** (weather, presence,
calendar, sensors). Two layers:

**1. Overdue automatically** — tasks past their due date (`due`) are marked
**urgent** with no configuration (⚠️, red accent, "Overdue" chip). Turn off with
`highlight_overdue: false`.

**2. `context_rules`** — your own rules. When the condition on `entity` is met,
matching tasks get the `effect`:

- `hide` — hide (e.g. skip watering when it rains)
- `highlight` — emphasize (colored border)
- `urgent` — mark as urgent (⚠️, e.g. bins the evening before pickup)

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/context.png" alt="Dad is out, it is raining and the bins go out tomorrow: the bins are urgent, the bike is overdue, the shopping is highlighted, and watering the garden is hidden" width="400"></p>

```yaml
type: custom:family-task-card
persons:
  - name: Dad
    lists: todo.household
context_rules:
  # hide watering when the weather is rainy
  - match: "water|plant|flower"
    entity: weather.home
    state: rainy
    effect: hide
  # bins urgent when the pickup sensor reports tomorrow
  - match: "bin|trash|garbage"
    entity: binary_sensor.bin_pickup_tomorrow
    state: "on"
    effect: urgent
    label: "Bins tomorrow!"
  # highlight shopping when someone is away (presence)
  - match: "shopping|groceries"
    entity: person.dad
    state: not_home
    effect: highlight
    label: "You're out"
```

Conditions per rule: `state` (a value or list), `above`/`below` (numeric), or
none → "state is on/active". `invert: true` flips the condition. Without
`match`/`lists` the rule applies to all tasks; `lists` restricts it to specific
`todo.*` lists.

> The **escalation push** ("not done in time") is — like Bring! — an HA
> automation, not card code. The card does the **visible** escalation (urgent
> marking); hook the push onto the same sensors.

### Reward shop

Points can be redeemed for **rewards** — with **parent approval via PIN**. Define
rewards in `rewards`; the PIN in `parent_pin`.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/rewards.png" alt="Reward shop in kid mode: the balance, rewards to request and one waiting for approval" width="460"></p>

So spent points persist (across reloads/restarts), each person gets an HA helper
**`input_number`** that holds the **already-redeemed** points. **Balance = earned
− redeemed.**

```yaml
type: custom:family-task-card
parent_pin: "1234"
rewards:
  - { name: "30 min tablet", cost: 50, emoji: "📱" }
  - { name: "Ice cream", cost: 30, emoji: "🍦" }
  - { name: "Cinema", cost: 200, emoji: "🎬" }
persons:
  - name: Lina
    lists: todo.lina_chores
    points_entity: input_number.lina_redeemed   # create an input_number helper
```

Usage: the 🎁 button in the person column (or in kid mode) opens the shop.
"Redeem" is only active when the balance is enough; then the card asks for the
**parent PIN** and, on success, raises the `input_number`.

> Without `points_entity` (or the
> [points ledger](#points-ledger-optional-integration)) the shop only
> displays the rewards (redeeming disabled). The **asynchronous approval flow**
> ("kid requests, parents confirm later via push") is
> available with the [points ledger](#points-ledger-optional-integration)
> (`reward_approval`); photo proof is on the roadmap.

### Points ledger (optional integration)

By default the card works out points live from checked-off tasks — nothing to
install, but points disappear when a list is cleared, and chores that reopen
every round can't earn any. For points that **stay**, install the separate
[**Family Task Card Integration**](https://github.com/renespeaker/ha-family-task-integration)
(in the Marketplace or HACS, search for **"Family Task Card Integration"**) and
switch on **"Use points ledger (Family Task Card Integration)"** in the visual editor
(`points_backend: true`).

- **Checked-off tasks are booked** in the ledger — also ones checked off in
  another app. Every task is booked once, even if phone and wall tablet both
  report it.
- **Points stay** when you clear completed tasks; levels and the leaderboard use
  the booked points.
- **Chores earn points** — once per round, for whoever had the chore.
- **Unchecking a task in the card** takes its points back.
- **Rewards are paid from the ledger** (`family_tasks.redeem`) — no
  `input_number` helper needed; it refuses when there are too few points. The
  parent PIN still applies.
- A **shopping trip** counts when it is completed in the card.
- Each person gets a sensor like `sensor.lina_points` for history graphs and
  automations. People are matched by their `person` entity, else by `name`.

Without the integration installed, the switch changes nothing.

#### Reward approval by push

With the ledger on, switch on **"Reward approval by push"** (`reward_approval:
true`). Then the shop button says **Request** instead of *Redeem*:

- The points are **reserved** at once — nobody can ask for more than is left —
  and the parents get a **push with "Approve" / "Deny"** on their phones.
- Until then the reward shows **"⏳ waiting for approval"**, and the balance
  shows only the points still free.
- **Approve** spends the points, **Deny** frees them again; the push then
  disappears from the other parents' phones.
- With a **parent PIN** set, parents can also decide right in the card (✓ / ✕,
  PIN required). Without a PIN the buttons are not shown, so kids can't approve
  their own requests.

Who gets the push is set in the integration: Settings → Devices & services →
Family Task Card Integration → **Configure**.

#### Statistics

With the ledger on (integration v0.3.0 or newer), two more opt-in options:

- **Leaderboard for** *this week* or *this month* (`leaderboard_period: week` /
  `month`, default all time) — a fresh race every Monday, so whoever is behind
  all-time still has a chance.
- **Show streaks (⚡)** (`show_streak: true`) — "⚡ 5" next to the name: days in
  a row with at least one task, from two days on. It still counts until the
  day's first task is done and ends after a missed day.

```yaml
type: custom:family-task-card
points_backend: true
reward_approval: true               # optional: approve rewards by push
persons:
  - { name: Lina, person: person.lina, lists: todo.lina }
```

### Celebrate actions (make success tangible)

On success the card can call **any Home Assistant services** — turning a checkmark
into a moment: light briefly green, a jingle, a TTS announcement or a push to the
parents. Great for the wall tablet.

```yaml
type: custom:family-task-card
celebrate:
  on: all_done            # all_done | task | reward  (or a list)
  actions:
    - service: light.turn_on
      data: { entity_id: light.kids_room, rgb_color: [0, 255, 0], brightness_pct: 100 }
    - service: tts.google_translate_say
      data: { entity_id: media_player.kitchen, message: "{name} finished everything!" }
    - service: notify.mobile_app_dad
      data: { message: "{name} is done 🎉" }
persons:
  - name: Lina
    lists: todo.lina_chores
```

- **`on`** picks the moment: `all_done` (person has nothing open — default),
  `task` (each completed task) or `reward` (reward redeemed). Several at once as
  a list. It fires on the screen where the task was checked off or the reward
  redeemed — so with several dashboards open, an announcement still plays once.
  Tasks finished in other apps don't trigger it.
- **`actions`** run one after another, written like in HA automations (the visual
  editor uses Home Assistant's own action editor): actions (`action`/`service` +
  `data`/`target`), scenes, **delays** and **conditions** (state, numeric state,
  time, and/or/not) — a condition that isn't met ends the run. Switched-off steps
  are skipped, and so are steps only Home Assistant itself can run (device
  actions, choose, repeat …); a condition the card can't check counts as not
  met. For more, write a script and call it here (`script.turn_on`). Delays run
  in the browser, so the dashboard has to stay open until they're over.
- Placeholders: **`{name}`** (person) and **`{task}`** (task/reward name) are
  substituted in all text values.

> The on-screen confetti animation runs anyway. See **Kiosk mode** and **Person
> switch via NFC / presence** below for the wall-tablet setup.

### Levels, badges & leaderboard

Each person earns **levels** from completed tasks — computed purely from earned
points, with no extra setup. A **badge chip** appears next to the name (e.g.
"🏅 L3"). With `show_leaderboard: true` you also get a **ranking** under the board
(🥇🥈🥉).

```yaml
type: custom:family-task-card
level_size: 100                       # points per level (default 100, 0 = off)
level_emojis: ["🌱", "⭐", "🔥", "🏅", "🏆", "👑"]   # optional, per tier
show_leaderboard: true
persons:
  - { name: Lina, lists: todo.lina_chores }
  - { name: Ben, lists: todo.ben_chores }
```

> Levels & leaderboard use the **earned** points (not the shop balance) — both
> are derived statelessly from the `todo` lists.

### Fair share

A leaderboard asks who is ahead; the **fair-share bar** asks whether the work is
shared fairly – between the kids, and between the parents too. With
`show_fairness: true` a bar in the persons' colours shows what part of the
points each of them earned, e.g. **"Mom 58 % · Dad 42 %"**. Points rather than
tasks, so a big job worth more ([`+30`](#shorthand-in-titles-person-points))
counts for more.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/fairness.png" alt="Fair-share bar under the board: Mom 60 %, Dad 40 % this week, both with a target of 50 %" width="560"></p>

- **Agreed shares:** give a person `share: 40` (*Agreed share of the work* in the
  person form). The bar then shows "target 40 %" with ✓ (within 5 points),
  ▲ (more than agreed) or ▼ (less).
- **Period:** with the [points ledger](#points-ledger-optional-integration) the
  bar covers this week (`fairness_period: week`, default) or this month; without
  it, everything checked off in the lists.
- It sits under the board and under the Eisenhower view, the parents' view.

```yaml
type: custom:family-task-card
show_fairness: true
persons:
  - { name: Mom, lists: todo.mom, share: 50 }
  - { name: Dad, lists: todo.dad, share: 50 }
```

### Dark mode / color scheme

The card is **theme-aware**: with a dark Home Assistant theme it turns dark
automatically — no configuration. To **force** the color scheme (e.g. a wall
tablet always dark, regardless of the dashboard theme), use `theme`:

![The board in dark mode](https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/dark.png)

```yaml
type: custom:family-task-card
theme: dark        # auto (default, follows HA) | dark | light
persons:
  - { name: Lina, lists: todo.lina_chores }
```

The switch overrides the color variables **only inside this card** — the accent
(person palette, `--primary-color`) is kept.

### Theme per card & the clean design

**A theme for this card.** A Home Assistant theme usually applies to a whole
dashboard. With `ha_theme` one card gets its own: pick any installed theme
under *Appearance → Theme for this card*. A theme with a light and a dark mode
follows Home Assistant's.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/ha-theme.png" alt="The card with a dark theme of its own on a light dashboard" width="560"></p>

**The clean design.** `style: clean` (*Appearance → Design → Clean*) gives the
card a calm look:

- each person's tasks as one grouped list with round check circles, rows at
  least 44 px tall and 17 px text under a large title;
- today's date and the open tasks under the title;
- a segmented control to show one person or everyone (2 to 5 persons);
- points, levels and ranks in words, and small drawn symbols instead of emoji;
- the device's system font, and colours with a text contrast of at least 4.5:1;
- light or dark like Home Assistant; `theme: dark` or `light` still forces one.

It brings its own colours, so a theme doesn't change them. Kid mode and the
kiosk keep their playful look and take over the font and the colours.

<p align="center">
  <img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/clean.png" alt="The clean design: a large title, a segmented control and each person's tasks as a grouped list" width="410">
  <img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/clean-dark.png" alt="The clean design in dark mode" width="410">
</p>

```yaml
type: custom:family-task-card
style: clean          # classic (default) | clean
# ha_theme: Midnight  # or: an installed theme, for this card only
```

### Person switch via NFC / presence

Set `active_person_entity` and the card **follows the active person
automatically**: the state of that entity (an `input_select`, `sensor` or
`person.*`) names whose turn it is — kid mode focuses that person, the board
highlights them. Hands-free, no tapping.

```yaml
type: custom:family-task-card
kid_mode: true
active_person_entity: input_select.active_kid   # value = name / person.* / display name
persons:
  - { name: Lina, person: person.lina, lists: todo.lina_chores }
  - { name: Ben,  person: person.ben,  lists: todo.ben_chores }
```

Home Assistant does the **detection** and sets the entity — e.g.:

- **NFC tag on the tablet:** the HA Companion app scans the tag → an automation
  sets `input_select.active_kid` to the child. (Great for non-readers: tap the
  chip → their tasks appear.)
- **Presence/room:** a presence sensor + `person.*`/BLE set the entity to the
  person entering the room.
- **Button/voice:** a dashboard button or voice command sets it.

Matching: the entity value is compared to each person's `name`, their `person.*`
entity and their display name (case-insensitive). Empty field = classic manual
switching.

### Kiosk mode (wall tablet)

For a tablet/display mounted on the wall: `kiosk: true` turns it into a **shared
family station**.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/kiosk.png" alt="Kiosk mode: the “Who's there?” screen with big avatars" width="640"></p>

- **Idle "Who's there?" screen** — big avatars of everyone. Tap your own face →
  your tasks appear (the big kid layout).
- **Auto-return** — after `auto_return` seconds without input (default 30) it
  goes back to the picker on its own. `0` = never.
- **Hands-free** — combined with `active_person_entity`, an **NFC tag** or
  **presence** wakes the right person directly (no tapping), and after inactivity
  it tidies itself back up.

```yaml
type: custom:family-task-card
kiosk: true
auto_return: 30                                 # seconds (0 = never)
active_person_entity: input_select.active_kid   # optional: NFC/presence
persons:
  - { name: Lina, person: person.lina, lists: todo.lina_chores }
  - { name: Ben,  person: person.ben,  lists: todo.ben_chores }
```

That makes the wall tablet a "tap → my chores → done" station that resets itself
back to the neutral state.

### Night screen

With `night_start` and `night_end` the card turns into a calm, dark screen at
night: a big clock, the date and how many tasks are still open – no bright
tiles on the wall in the evening. A tap brings the tasks back for
`auto_return` seconds (at least 2 minutes); the tap only wakes the card and
checks nothing off. With `night_wake_entity` a motion or presence sensor wakes
it as soon as someone walks by.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/night.png" alt="Night screen: a big clock, the date and how many tasks are still open" width="460"></p>

```yaml
night_start: "21:00"
night_end: "06:30"
night_wake_entity: binary_sensor.hallway_motion   # optional
```

### Eisenhower view (for parents)

A separate mode for grown-ups who want to prioritise: switch on **"Eisenhower
view (for parents)"** (`eisenhower: true`) and the card shows all open tasks of
its persons in a 2×2 grid instead of columns:

![Eisenhower view: Do now, Schedule, Delegate and Later, with the person on every task](https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/eisenhower.png)

| | urgent | not urgent |
|---|---|---|
| **important** | 🔴 Do now | 🗓 Schedule |
| **not important** | 👥 Delegate | 💤 Later |

- **Urgent** comes from the due date: overdue, or due within `urgent_within`
  days (default 2).
- **Important** is set by you: a **"!" at the start of the title**
  ("!File taxes" — the "!" is not shown in the grid), or a whole list with
  `important: true`.
- Each tile shows the person's colour and name; checking off works as usual.
  The filters (`hide_undated`, `show_within`) apply too.
- Two columns once the card is wide enough, stacked on phones.
- Meant as its own card for parents — kid and kiosk mode take precedence and
  stay as they are.

```yaml
type: custom:family-task-card
title: Parents
eisenhower: true
urgent_within: 2
persons:
  - name: Mom
    lists:
      - todo.mom
      - entity: todo.paperwork   # everything here counts as important
        important: true
  - { name: Dad, lists: todo.dad }
```

### Due-date groups & filters

Long lists — e.g. Todoist with tasks planned months ahead or without a date —
can be kept tidy. All three options are off by default:

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/groups.png" alt="Tasks grouped by due date: Overdue, Today and Soon; Later and No date collapsed" width="400"></p>

- **Group by due date** (`group_by_due: true`, board) — open tasks under
  🔴 *Overdue* · 📌 *Today* · 📅 *Soon* (7 days) · 🗓 *Later* · 📥 *No date*.
  *Later* and *No date* start collapsed; a tap opens them. Not used in kid mode.
- **Hide tasks without a date** (`hide_undated: true`).
- **Only show what's due soon** (`show_within: 7`) — tasks due within the next
  7 days; overdue tasks always stay. `show_within: 0` shows only today and
  overdue.

The filters apply to a person's own lists (also in kid and kiosk mode), not to
rotating chores or shopping trips, and they don't change any points. Each list
can override the card's setting:

```yaml
type: custom:family-task-card
group_by_due: true
show_within: 30                     # card-wide
persons:
  - name: Mom
    lists:
      - todo.chores                 # follows the card
      - entity: todo.todoist_inbox  # its own settings
        hide_undated: true
        show_within: 7
      - entity: todo.projects       # every task, despite the card's 30 days
        show_within: -1
```

In the visual editor these are the person's **list settings**: they start from
the card's values; whatever you change there applies to that list only.

The same lists can serve as a full list on one card and as a "what's due"
overview on another (`hide_undated: true`, `show_within: 0`).

### Shorthand in titles (@person, +points)

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/tags.png" alt="Left, one shared Family list as typed: “Tidy your room @Lina +20”, “Feed the cat @Ben +5”, “Walk the dog @Lina @Ben +10” …; right, the card: every task in the right column, without the tags" width="760"></p>

With `title_tags: true` a task's title can say whose it is and what it is
worth – typed into any app, or told to a voice assistant ("Hey Siri, add
'Tidy room @Lina +20' to Family"):

- **`@Name`** makes the task that person's, whichever list it is on. One shared
  "Family" list is enough: every task lands in the right column. The first name
  will do, and so will the person entity (`@lina` for `person.lina`); a task
  naming several persons belongs to each of them.
- **`+20`** sets the points for this task (otherwise `points_per_task`).
- The card shows just **"Tidy room"**. A name the card doesn't know, an e-mail
  address or "2+1" stay part of the title.
- On a **rotation list**, a chore with `@Name` stays with that person; the
  others keep taking turns.
- On a **shopping list**, "Milk @Ben" leaves the shopping trip and becomes Ben's
  own task.
- A task added in a person's column, on a list others share too, gets their
  `@Name`, so it lands with them and not with everyone.
- With the [points ledger](#points-ledger-optional-integration) every person
  named gets the points; unchecking the task takes them back from all of them.

### Private tasks

The family tablet shows everyone's tasks – including “Buy Mia's birthday
present”. With `private_patterns` a task whose title or description contains
one of the patterns shows only as **🔒 Private**: on the board, in kid mode, in
the kiosk and in the Eisenhower view, and also in celebrate actions and the
points ledger. It can still be checked off, `!` still marks it important and
`@Name` still decides whose it is.

<p align="center"><img src="https://raw.githubusercontent.com/renespeaker/ha-family-task-card/main/assets/screenshots/en/private.png" alt="Mom's column on the family board: “Birthday present for Lina #private” shows only as 🔒 Private, with its due date" width="560"></p>

```yaml
private_patterns:
  - "#private"
```

### Add tasks, sorting & language

- **➕ Add task** — an input field appears under each person; Enter creates the
  task via `todo.add_item` — but only where the list supports it (the card checks
  capabilities). Turn off with `allow_add: false`.
- **🔽 Sorting** — `sort: due` (by due date) or `sort: alpha` (alphabetical);
  default `manual` (list order). Urgent/highlighted tasks always stay on top.
- **🙈 Hide empty** — `hide_empty: true` hides persons with no open tasks.
- **⏰ Due soon** — `due_soon: 2` highlights tasks due within the next 2 days
  (overdue ones stay "urgent").
- **🌐 Language** — the card is **bilingual (German/English)** and follows the HA
  UI language automatically.

A full example is in
[`examples/dashboard-card.yaml`](examples/dashboard-card.yaml).

## Repository layout

```
src/
├── ha-family-task-card.ts  source of the Lovelace card (Lit + TypeScript)
├── editor.ts               visual card editor (every option, in sections)
├── localize.ts             texts in English and German
├── rotation.ts             auto-rotation: whose turn it is, from the calendar
├── tags.ts                 shorthand in titles (@person, +points)
├── emoji.ts                the emoji on a tile, from words in the title
├── celebrate.ts            celebrate actions (steps from HA's action editor)
├── lists.ts                a person's lists and their settings
├── *.test.ts               tests (Vitest) against a mocked Home Assistant
└── shared/                 mirrored with the Family Board Card (person palette)
family-task-card.js         built card (Rollup output, committed)
hacs.json                   HACS metadata (Lovelace/dashboard card)
ROADMAP.md / ROADMAP.de.md  vision, MVP & roadmap (English / German)
examples/                   example dashboards & the Bring! push automation
docs/                       guides (e.g. Microsoft To Do, illustrated; English / German)
assets/screenshots/         README pictures (English / German)
tools/                      helper scripts (palette check, guide pictures, screenshots)
```

## Development

The card is written in TypeScript + [Lit](https://lit.dev/) and bundled with
Rollup into a single file — `family-task-card.js` at the repo root, which HACS
serves as a dashboard resource. That file is committed (CI checks it matches the
`src/` state).

```bash
npm install        # dependencies
npm run build      # src/ → built card
npm run watch      # rebuild on change
npm run lint       # typecheck (tsc --noEmit)
npm test           # Vitest (card against a mocked Home Assistant)
npm run format     # Prettier
```

The README pictures are real screenshots of the built card with sample data;
`node tools/make-screenshots.mjs` renders them again (after `npm run build` and
`npm i --no-save playwright-core`, with Chromium installed).

The GitHub Actions build & test on every push (`CI`), validate the HACS structure
(`Validate`) and attach the built card as a release asset (`Release`).

## Contributing

Early phase — ideas and feedback welcome via the
[Issues](https://github.com/renespeaker/ha-family-task-card/issues).

## License

See [LICENSE](LICENSE).
