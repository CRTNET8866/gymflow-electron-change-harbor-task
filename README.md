# GymFlow desktop — monthly grouping change Harbor task package

A complete, offline, deterministically verifiable benchmark task for the
ClawHunt brief **"B5 需求变更·Electron 桌面端·专家·#09834"** (problem 18847).

## What is in the box

| Requirement | Where it lives |
| --- | --- |
| 一道完整的题 | `instruction.md`, `task.toml` |
| 初始 workspace | `environment/app/` — feature-complete Electron app, 15 passing baseline cases, no monthly grouping yet |
| 参考解 | `solution/reference.patch` + `solution/solve.sh` |
| verifier | `tests/test.sh` + `tests/cases/change.test.js` (19 new cases; 34 cases in total, `node --test` reports 35 with the helper module) |
| 独立复核 | `tests/test_review.md` |
| 来源与授权 | `docs/provenance.md`, `docs/licenses.md` |
| 实跑日志 / 变异 / 截图 | `docs/run_logs/`, `tests/run_mutations.py`, `docs/screenshots/` |

## The change request

1. `utils/month-group.js` — `MonthGroup` and `groupByMonth(records)`:
   newest month first, empty months omitted, newest date first inside a month,
   same-date ties in input order, frozen `items`, every record once,
   `RangeError` on an invalid date.
2. `AppStore.count()` — the whole store size, ignoring the tag filter.
3. IPC snapshot (`gymflow:list`, `gymflow:filter`) gains `groups`, `showing`,
   `total`; the four channel names and the write handlers stay.
4. `renderer/app.js` `view()` gains `storeTotal`, the exact `Showing X of Y`
   text and `groups` (`{ label, count, items: [{ id, title, date, tag }] }`),
   with a bare-bridge fallback.

## Verified locally (Windows, Node.js 22.18.0)

- Baseline: reward 0.0, 18 failing cases, `baseline_ok=1`.
- Reference: reward 1.0, `# tests 35 / # pass 35 / # fail 0`.
- Mutation matrix (`docs/run_logs/mutation_results.json`): 12 mutants plus the
  untouched baseline — all as expected; the SHA-256 guard catches a deleted
  baseline test even though `node --test` stays partly green.

## Verifier

```
bash tests/test.sh   # GYMFLOW_ROOT=/app GYMFLOW_CASES_DIR=/tests/cases GYMFLOW_OUT_DIR=/logs/verifier
```

1. SHA-256 of the five shipped baseline test files (`test/helpers/electron-mock.js`,
   `test/ipc.test.js`, `test/renderer.test.js`, `test/repository.test.js`,
   `test/stats.test.js`).
2. `node --test` over the 15 baseline cases + 19 new cases (34 cases; 35
   entries with the helper module).
3. One `reward.txt` / `reward.json` write; `ENV_ERROR` and no score if the
   workspace is missing.

## Applying the reference solution

```
bash solution/solve.sh
# or, from a clone of this repository (run from the repository root):
git apply --directory=environment/app solution/reference.patch
```
