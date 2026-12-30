# Test review (engineer checklist) — Electron requirement-change task

Reviewer: WorkBuddy Agent (task author), checked against the customer brief's
acceptance criteria. Date: 2026-12-30.

| # | Question | Verdict | Evidence / fix |
| --- | --- | --- | --- |
| 1 | Is every required behaviour stated in instruction.md? | PASS | `utils/month-group.js` (constructor, fields, `count`, every ordering rule, frozen items, invalid date), `AppStore.count`, the IPC snapshot keys, the `view()` keys and the bare-bridge fallback are all specified with exact names. |
| 2 | Does the baseline pass before the change? | PASS | `node --test` on the untouched tree: 15 cases + one helper module = 16 entries, all passing (`# pass 16`, `# fail 0`). |
| 3 | Does the untouched tree fail the verifier? | PASS | reward 0.0, 18 failing cases, `baseline_ok=1`. |
| 4 | Does the reference pass everything? | PASS | reward 1.0, 35/35 entries, `failing_tests=0`. |
| 5 | Do partial or wrong implementations fail? | PASS | 12 mutants, all as expected: ascending months 6, oldest-first inside a month 2, reversed same-date ties 1, unfrozen items 1, dropped last record 6, filtered `count()` 3, filtered snapshot `total` 2, IPC-order groups 2, insertion order inside a month 1, `Showing X` only 4, empty `groups` 4, plain `Error` 1. |
| 6 | Does the guard catch a deleted baseline test? | PASS | Removing `test/renderer.test.js` leaves the rest green but `tests/test.sh` reports `baseline_ok=0`, reward 0.0. |
| 7 | Are the assertions black-box? | PASS | The cases call `MonthGroup`, `groupByMonth`, `AppStore.count`, `ipcMain.invoke`, `createAppModel(bridge).view()` and read the returned plain objects only. |
| 8 | Is the time logic deterministic? | PASS | Literal `yyyy-MM-dd` dates compared as strings; nothing calls `Date.now()`. |
| 9 | Does a missing module fail cleanly? | PASS | `utils/month-group.js` is required inside the `monthApi()` helper, so the untouched workspace yields 18 named failures instead of one file-level error. |
| 10 | No dependency, network, GPU or Electron binary needed? | PASS | Node.js 22 stdlib only; `test/helpers/electron-mock.js` is pure JS. |
| 11 | Does the reference stay small and idiomatic? | PASS | 4 files, 7327-byte patch; one new util module, one method, three snapshot keys, three view keys. |
| 12 | Are instructions free of implementation hints? | PASS | instruction.md states the contract (signatures, data shapes, ordering rules, exact text); it does not say how to bucket, sort or freeze. |

## Fixes this review caused

- The case file at first required `utils/month-group.js` at the top, so the
  untouched workspace failed the whole file with one error; moved the require
  into `monthApi()` (18 named failures).
- `new monthApi().MonthGroup(...)` parsed as `new (monthApi().MonthGroup())`,
  not a constructor; the reference test was rewritten to bind the class first.
- A mutant that removed the in-month sort was a no-op for the seed (the IPC
  order happens to be date order there); replaced with `.sort(() => 0)` so the
  case actually detects insertion order.
- The reference's `preload.js` briefly gained a fifth `groups` bridge method and
  the baseline "four methods" assertion would have failed; reverted, keeping
  the four-method bridge and putting the grouping in `view()`.
