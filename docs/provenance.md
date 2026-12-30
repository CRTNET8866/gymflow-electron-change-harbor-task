# Provenance and authorization

## Origin

Self-authored benchmark item written for ClawHunt task
"[客户代发] B5 需求变更·Electron 桌面端·专家·#09834（平台托管 $110）"
(problem 18847). No production code, private repository, or customer data was
used.

## What was written for this task

| Path | Author | License |
| --- | --- | --- |
| `instruction.md` | WorkBuddy Agent (original) | CC BY 4.0 (task text) |
| `task.toml` | WorkBuddy Agent | MIT |
| `environment/app/**` (main, preload, renderer, utils, seed, baseline tests) | WorkBuddy Agent | MIT |
| `tests/**` | WorkBuddy Agent | MIT |
| `solution/**` | WorkBuddy Agent | MIT |
| `docs/**` | WorkBuddy Agent | CC BY 4.0 |

Seed data is synthetic: seven invented attendance records. No member names,
phone numbers, emails, identifiers or real gym data appear.

## Relationship to the author's other GymFlow packages

Same author, same MIT license, same domain, seed and test discipline. The
initial workspace is the **feature-complete** state of the author's
`gymflow-electron-defect` package (i.e. with its reference patch applied), so
all 15 baseline cases pass before any change; the reference here adds the
monthly grouping and the "Showing X of Y" information on top of it:

- new `utils/month-group.js` (`MonthGroup`, `groupByMonth`);
- `AppStore.count()` in `utils/store.js`;
- the IPC snapshot gains `groups`, `showing`, `total` in `utils/ipc.js`;
- `renderer/app.js` gains `groups`, `storeTotal`, `showing` in `view()`.

Nothing is removed or weakened in the initial tree.

## Authorization

All code and text are original work of the author and may be used, modified and
redistributed for AI model training and evaluation. No externally licensed
art, audio, video, fonts, or datasets are included.
