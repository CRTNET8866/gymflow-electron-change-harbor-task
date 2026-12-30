# Changelog

## 2026-12-30 — v1.0 Electron requirement-change task package

- Task package for ClawHunt problem 18847 ("B5 需求变更·Electron 桌面端·专家·#09834",
  platform escrow $110).
- Starting workspace: the feature-complete GymFlow Electron app (defect-free
  state of the author's `gymflow-electron-defect` package): main, preload,
  renderer model, utils, seven-record seed, 15 passing baseline cases in four
  files under `node --test` (16 entries with the helper module) and an
  in-process Electron double.
- Change to deliver, described in `instruction.md`:
  1. new `utils/month-group.js`: `MonthGroup` and `groupByMonth(records)` —
     months newest first, empty months omitted, records newest date first,
     same-date ties in input order, frozen `items`, `RangeError` on a bad date;
  2. `AppStore.count()` — the whole store size, unaffected by the filter;
  3. the IPC snapshot (`gymflow:list`, `gymflow:filter`) gains `groups`,
     `showing` and `total`; the four channel names and the write handlers stay;
  4. `renderer/app.js` `view()` gains `storeTotal`, the exact
     `Showing X of Y` text and `groups` (rows `{ id, title, date, tag }`),
     with the bare-bridge fallback.
- Reference: `solution/reference.patch` (7327 B, 4 files: `utils/month-group.js`
  new, `utils/store.js`, `utils/ipc.js`, `renderer/app.js`), `solution/solve.sh`.
- Verifier: SHA-256 guard over the five baseline test files, then `node --test`
  over the 15 baseline cases plus 19 new black-box cases (34 cases;
  `node --test` reports 35 entries including the helper module), one reward
  write.
- Baseline reward 0.0 (18 failing cases, `baseline_ok=1`); reference reward 1.0
  (35/35 entries). Mutation matrix: 12 mutants plus the untouched baseline, all
  as expected.
- Docs: provenance, licenses, run logs, mutation results, screenshots.
