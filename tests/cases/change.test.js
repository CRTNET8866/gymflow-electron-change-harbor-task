'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { SEED } = require('../utils/seed.js');
const { AppStore } = require('../utils/store.js');
// Required inside the tests, so a workspace where the module does not exist
// yet reports one failure per behaviour instead of one file-level crash.
function monthApi() {
  return require('../utils/month-group.js');
}
const { createApp } = require('../utils/ipc.js');
const { createBridge } = require('../preload.js');
const { createAppModel } = require('../renderer/app.js');
const { createIpcMain, createIpcRenderer } = require('./helpers/electron-mock.js');

function appWithIpc() {
  const ipcMain = createIpcMain();
  createApp({ ipcMain, store: new AppStore() });
  const bridge = createBridge(createIpcRenderer(ipcMain));
  return { ipcMain, bridge, model: createAppModel(bridge) };
}

// ------------------------------------------------------------ month-group.js

test('groupByMonth puts the newest month first and omits empty months', () => {
  const groups = monthApi().groupByMonth(SEED);
  assert.deepEqual(groups.map((g) => g.label), ['2026-12', '2026-11']);
  assert.deepEqual(groups.map((g) => g.count), [2, 5]);
});

test('groupByMonth orders the records of a month newest date first', () => {
  const groups = monthApi().groupByMonth(SEED);
  assert.deepEqual(groups[1].items.map((r) => r.date), [
    '2026-11-24',
    '2026-11-17',
    '2026-11-10',
    '2026-11-09',
    '2026-11-02',
  ]);
  assert.deepEqual(groups[0].items.map((r) => r.id), ['c07', 'c06']);
});

test('groupByMonth orders months across a year boundary', () => {
  const records = [
    { id: 'a', date: '2026-12-20' },
    { id: 'b', date: '2027-01-05' },
    { id: 'c', date: '2026-01-31' },
  ];
  assert.deepEqual(monthApi().groupByMonth(records).map((g) => g.label), ['2027-01', '2026-12', '2026-01']);
});

test('groupByMonth keeps the given order for records with the same date', () => {
  const records = [
    { id: 'x', date: '2026-11-02' },
    { id: 'y', date: '2026-11-02' },
    { id: 'z', date: '2026-11-05' },
    { id: 'w', date: '2026-11-02' },
  ];
  const items = monthApi().groupByMonth(records)[0].items;
  assert.deepEqual(items.map((r) => r.id), ['z', 'x', 'y', 'w']);
});

test('groupByMonth keeps every record exactly once and does not change the input', () => {
  const before = SEED.map((r) => r.id);
  const groups = monthApi().groupByMonth(SEED);
  const seen = groups.flatMap((g) => g.items.map((r) => r.id)).sort();
  assert.deepEqual(seen, before.slice().sort());
  assert.deepEqual(SEED.map((r) => r.id), before);
  assert.equal(groups.flatMap((g) => g.items).length, SEED.length);
});

test('groupByMonth returns no groups for no records', () => {
  assert.deepEqual(monthApi().groupByMonth([]), []);
});

test('MonthGroup.items is frozen and count reports its length', () => {
  const group = monthApi().groupByMonth(SEED)[0];
  assert.equal(group.count, group.items.length);
  assert.throws(() => {
    group.items.push({ id: 'nope' });
  });
});

test('groupByMonth ignores the time of day and uses the calendar day', () => {
  const records = [
    { id: 'a', date: '2026-11-02' },
    { id: 'b', date: '2026-11-02' },
    { id: 'c', date: '2026-10-31' },
  ];
  const groups = monthApi().groupByMonth(records);
  assert.deepEqual(groups.map((g) => g.label), ['2026-11', '2026-10']);
  assert.equal(groups[0].count, 2);
  assert.equal(groups[1].count, 1);
});

test('groupByMonth throws RangeError on an invalid date', () => {
  assert.throws(() => monthApi().groupByMonth([{ id: 'a', date: '2026-02-30' }]), RangeError);
  assert.throws(() => monthApi().groupByMonth([{ id: 'a', date: 'nope' }]), RangeError);
});

test('a MonthGroup can be built directly with a label and items', () => {
  const items = [{ id: 'a', date: '2026-11-02' }];
  const MonthGroup = monthApi().MonthGroup;
  const group = new MonthGroup('2026-11', items);
  assert.equal(group.label, '2026-11');
  assert.equal(group.count, 1);
  assert.equal(group.items[0].id, 'a');
});

// ------------------------------------------------------------ AppStore count

test('AppStore.count reports the whole store, not the filtered list', () => {
  const store = new AppStore();
  assert.equal(store.count(), 7);
  store.setFilterTag('cardio');
  assert.equal(store.list().length, 2);
  assert.equal(store.count(), 7);
});

test('AppStore.count follows add and undo', () => {
  const store = new AppStore();
  store.add({ className: 'Boxing', date: '2026-12-15', tag: 'cardio' });
  assert.equal(store.count(), 8);
  store.undo();
  assert.equal(store.count(), 7);
});

// ------------------------------------------------------------ IPC snapshot

test('gymflow:list and gymflow:filter return groups, showing and total', async () => {
  const { ipcMain } = appWithIpc();
  const list = await ipcMain.invoke('gymflow:list');
  assert.deepEqual(list.groups.map((g) => g.label), ['2026-12', '2026-11']);
  assert.equal(list.showing, 7);
  assert.equal(list.total, 7);
  assert.deepEqual(list.records.map((r) => r.date), SEED.map((r) => r.date));

  const filtered = await ipcMain.invoke('gymflow:filter', 'cardio');
  assert.equal(filtered.showing, 2);
  assert.equal(filtered.total, 7);
  assert.deepEqual(filtered.groups.map((g) => g.label), ['2026-11']);
});

test('gymflow:list after add reports the new showing and total', async () => {
  const { ipcMain } = appWithIpc();
  await ipcMain.invoke('gymflow:add', { className: 'Boxing', date: '2026-12-15', tag: 'cardio' });
  const list = await ipcMain.invoke('gymflow:list');
  assert.equal(list.showing, 8);
  assert.equal(list.total, 8);
  assert.equal(list.groups[0].label, '2026-12');
  assert.equal(list.groups[0].count, 3);
});

test('the four IPC channels are still the only ones registered', () => {
  const { ipcMain } = appWithIpc();
  assert.deepEqual(
    [...ipcMain.handlers.keys()].sort(),
    ['gymflow:add', 'gymflow:filter', 'gymflow:list', 'gymflow:undo'],
  );
});

// ------------------------------------------------------------ renderer model

test('view() carries showing, storeTotal and the monthly groups', async () => {
  const { model } = appWithIpc();
  const view = await model.refresh();
  assert.equal(view.total, 7);
  assert.equal(view.storeTotal, 7);
  assert.equal(view.showing, 'Showing 7 of 7');
  assert.deepEqual(view.groups.map((g) => g.label), ['2026-12', '2026-11']);
  assert.deepEqual(view.groups[0].items.map((r) => r.title), ['Yoga', 'Strength']);
  assert.deepEqual(Object.keys(view.groups[0].items[0]).sort(), ['date', 'id', 'tag', 'title']);
});

test('the filter narrows showing but not storeTotal, and the groups follow', async () => {
  const { model } = appWithIpc();
  await model.refresh();
  const view = await model.setFilter('cardio');
  assert.equal(view.total, 2);
  assert.equal(view.storeTotal, 7);
  assert.equal(view.showing, 'Showing 2 of 7');
  assert.deepEqual(view.groups.map((g) => g.label), ['2026-11']);
  assert.equal(view.groups[0].count, 2);
});

test('view() works over a bridge that returns only records and filterTag', async () => {
  const model = createAppModel({
    list: async () => ({ records: [{ id: 'a', date: '2026-11-02', className: 'Yoga', tag: 'mobility' }], filterTag: '' }),
    add: async () => null,
    undo: async () => ({ removed: null }),
    filter: async () => ({ records: [], filterTag: '' }),
  });
  const view = await model.refresh();
  assert.equal(view.showing, 'Showing 1 of 1');
  assert.deepEqual(view.groups.map((g) => g.label), ['2026-11']);
});

test('the renderer groups follow an add and an undo', async () => {
  const { model } = appWithIpc();
  let view = await model.refresh();
  view = await model.add({ className: 'Boxing', date: '2026-12-15', tag: 'cardio' });
  assert.equal(view.showing, 'Showing 8 of 8');
  assert.equal(view.groups[0].count, 3);
  view = await model.undo();
  assert.equal(view.showing, 'Showing 7 of 7');
  assert.equal(view.groups[0].count, 2);
});
