# GymFlow desktop — change request: monthly grouping and a truthful "Showing X of Y"

You are the engineer on **GymFlow**, an Electron gym-class attendance app in
`/app`. The app is feature complete (main, preload, renderer model, undo,
tag-filtered list, weekly streak) and its 15 baseline test cases in four files
pass (`node --test` reports 16 entries: the 15 cases plus its helper module).
Real users have asked for a change.

## The change request

> We log a lot of classes, and the list is one long flat list. We want:
>
> 1. **monthly grouping** — the records grouped by calendar month, newest
>    month first, each group labelled `yyyy-MM` with its count;
> 2. a **"Showing X of Y"** line so it is clear how much of the store the tag
>    filter is hiding (Y is the whole store, X the visible records);
> 3. the existing behaviour must not change: the four IPC channels, the
>    `gymflow:list` snapshot, add, undo, the tag filter and `view()`'s existing
>    keys keep working exactly as they do today.

Deliver the modified `/app` tree. The five shipped test files must stay
byte-identical and keep passing.

## Environment

```
main.js            bootstrap: registers IPC handlers, opens the window
preload.js         contextBridge: window.gymflow = { list, add, undo, filter }
renderer/app.js    createAppModel(bridge) -> { refresh, add, undo, setFilter, view }
renderer/boot.js   paints the summary line and the list
utils/check-in.js  ISO date parsing/formatting (UTC), isValidIsoDate
utils/repository.js CheckInRepository: all, lastAdded, add, removeById, undo, count
utils/stats.js     weekStart, weeklyStreak, filterByTag, filterByDateRange, countByTag
utils/store.js     AppStore: repository + filterTag, list() (filtered), add, undo
utils/ipc.js       createApp({ ipcMain, store }) registers the four handlers
utils/seed.js      SEED: seven invented records (dates are literal)
test/              node:test baseline suite (15 cases) + test/helpers/electron-mock.js
```

```
cd /app
node --test
```

Node.js 22, no dependencies, no npm install, no network, no Electron binary.
Do not edit the files under `test/`.

## Required public API (the verifier calls these exact names)

### `utils/month-group.js` (new)

```js
class MonthGroup {
  constructor(label, items);  // label 'yyyy-MM', items frozen copy
  label;                      // string
  items;                      // frozen array of the records
  get count();                // items.length
}

groupByMonth(records) -> MonthGroup[]
```

`groupByMonth` rules — graded exactly:

- months come **newest first** (`'2027-01'` before `'2026-12'`), months without
  records are omitted;
- inside a month the records are ordered **newest date first**;
- records that share the same date keep the order in which they were given;
- the input array is not changed and every record appears exactly once;
- the record's calendar day (its `date` string) decides its month;
- an invalid date throws `RangeError`;
- `MonthGroup.items` is frozen (pushing into it throws) and `count` reports its
  length.

### `AppStore` (`utils/store.js`)

Add:

```js
count()   // the size of the whole store, ignoring the tag filter
```

`list()` keeps returning the filtered records.

### IPC snapshot (`utils/ipc.js`)

`gymflow:list` and `gymflow:filter` must answer with:

```js
{ records, filterTag, groups, showing, total }
```

where `records` is the (filtered) list as today, `groups` is
`groupByMonth(records)`, `showing` is `records.length` and `total` is
`store.count()`. `gymflow:add`, `gymflow:undo` and the four channel names stay
as they are.

### Renderer model (`renderer/app.js`)

`view()` keeps every existing key (`filterTag`, `total`, `rows`, `empty`,
`error`) and adds:

```js
storeTotal,   // the whole store size (the snapshot's `total`)
showing,      // the exact text `Showing X of Y`
groups,       // [{ label, count, items: [{ id, title, date, tag }] }]
```

- months newest first; inside a month newest date first, same-date records in
  the order the bridge returned them;
- `showing` is `` `Showing ${X} of ${Y}` `` with X the visible rows and Y the
  store total;
- a bridge that answers with only `{ records, filterTag }` (a bare list) must
  still work: then Y falls back to the number of rows;
- `groups` follows `add`, `undo` and `setFilter` through the existing calls.

## Constraints

- Do not change `CheckInRepository`, `utils/check-in.js`, `utils/seed.js` or the
  five baseline test files; they are checked byte-for-byte before the suite.
- `utils/stats.js` exports keep their current behaviour.
- Keep `test/` unmodified; do not add files under `test/` other than what the
  verifier copies in.

## Graded tests

The verifier runs a SHA-256 guard over the five shipped test files, then
`node --test` over the 15 baseline cases plus its own cases:

- `groupByMonth`: newest month first, empty months omitted, newest-first inside
  a month, stable same-date ties, cross-year order, no mutation, every record
  once, empty input, invalid dates, frozen items, `count`;
- `AppStore.count`: unaffected by the filter, follows add and undo;
- IPC: `groups`/`showing`/`total` on list and filter, after add, four channels
  still the only ones;
- renderer `view()`: `showing` text, `storeTotal` versus `total`, groups from
  the snapshot, a bare bridge, add and undo updates.
