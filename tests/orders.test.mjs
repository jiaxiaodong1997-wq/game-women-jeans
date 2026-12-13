import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inWarehouse,
  inPackingArea,
  packing,
  nextJob,
  packOne,
  newOrder,
  restoreOrder,
  makePicker,
  missing,
  surplus
} from '../orders.js';
const skus = ['T35', 'T36', 'T45', 'T04', 'T01', 'T57', 'T60', 'T68'];
const pos = {
  x: 3.91,
  z: -.01
};
const fixture = () => ({
  order: newOrder(skus, true),
  inventory: Object.fromEntries(skus.map(k => [k, 120]))
});

test('packing is available along the bench, outside the lounge and warehouse', () => {
  for (const at of [packing, {x: -4.1, z: -6.25}, {x: -3.6, z: -9.4}, {x: -2.87, z: -8.8}]) {
    assert(inPackingArea(at));
    assert(!inWarehouse(at));
  }
  for (const at of [pos, {x: -4.94, z: -9.56}, {x: -2.9, z: -5.8}, {x: -4.3, z: -7.9}]) {
    assert(!inPackingArea(at));
  }
});

test('automatic route completes consecutive orders without moving between SKUs or charging twice', () => {
  const s = fixture(), pick = makePicker();
  const start = {x: 3.9, z: 1.78};
  let count = 0;
  for (let i = 0; i < 5; i++) {
    assert.equal(nextJob(s, i ? packing : start), 'warehouse');
    const fixed = Object.freeze({...pos});
    for (let tick = 0; tick < 300 && nextJob(s, fixed) === 'pick'; tick++) pick(s, fixed, .02);
    assert.deepEqual(s.order.ready, s.order.need);
    assert.equal(nextJob(s, fixed), 'station');
    assert.equal(nextJob(s, start), 'station');
    const at = {x: -3.85, z: -6.3};
    while (Object.values(s.order.ready).some(n => n > 0)) {
      assert.equal(nextJob(s, at), 'pack');
      assert(packOne(s.order));
      count++;
    }
    assert.equal(packOne(s.order), null);
    assert.deepEqual(s.order.packed, s.order.need);
    assert.equal(Object.values(s.inventory).reduce((a, b) => a + b), 960 - count);
    s.order = newOrder(skus);
  }
});

test('pack available units, stop on shortage, then resume the exact saved remainder', () => {
  const s = fixture(), pick = makePicker();
  s.inventory.T35 = 0;
  assert.equal(simulate(s, pos, pick, 300).length, 9);
  assert.equal(nextJob(s, pos), 'station');
  assert.equal(packOne(s.order), 'T36');
  s.order = restoreOrder(s.order, skus);
  assert.equal(nextJob(s, packing), 'pack');
  for (let i = 0; i < 8; i++) assert(packOne(s.order));
  assert.equal(nextJob(s, packing), 'shortage');
  assert.equal(packOne(s.order), null);
  s.inventory.T35 = 3;
  assert.equal(nextJob(s, packing), 'warehouse');
  assert.deepEqual(simulate(s, pos, pick, 300), ['T35','T35','T35']);
  for (let i = 0; i < 3; i++) assert.equal(packOne(s.order), 'T35');
  assert.deepEqual(s.order.packed, s.order.need);
  assert.equal(s.inventory.T35, 0);
});

function simulate(s, p, advance, n) {
  return Array.from({
    length: n
  }, () => advance(s, p, .02)).filter(Boolean)
}
test('doorway and whole room work, corridor and adjacent office do not', () => {
  for (const p of [pos, {
      x: 4,
      z: .17
    }, {
      x: .3,
      z: -10
    }, {
      x: 8,
      z: -4
    }]) {
    assert.equal(inWarehouse(p), true);
    const s = fixture(),
      items = simulate(s, p, makePicker(), 600);
    assert.equal(items.length, 12);
    assert.deepEqual(s.order.ready, s.order.need);
    assert.deepEqual(missing(s.order), []);
    assert.equal(Object.values(s.inventory).reduce((a, b) => a + b), 948);
  }
  for (const p of [{
      x: 1,
      z: .1
    }, {
      x: 3.9,
      z: .35
    }, {
      x: -2,
      z: -6
    }, {
      x: 4,
      z: 4.9
    }])
    assert.deepEqual(simulate(fixture(), p, makePicker(), 300), []);
});
test('exit stops picking, paused and insolvent players do not pick', () => {
  const s = fixture(),
    next = makePicker();
  assert.equal(next(s, pos, .01), 'T35');
  assert.equal(simulate(s, {
    x: -5,
    z: 1
  }, next, 120).length, 0);
  assert.equal(next(s, pos, .5, false), null);
  s.bankrupt = true;
  assert.equal(next(s, pos, .5), null);
  s.bankrupt = false;
  assert.equal(simulate(s, pos, next, 300).length, 11);
});
test('skip shortages, resume in place on restock, reserve active order', () => {
  const s = fixture(),
    next = makePicker();
  s.inventory.T35 = 1;
  assert.equal(surplus(s, 'T35'), 0);
  assert.equal(simulate(s, pos, next, 300).length, 10);
  assert.deepEqual(missing(s.order), ['T35']);
  s.inventory.T35 += 30;
  assert.equal(surplus(s, 'T35'), 28);
  assert.deepEqual(simulate(s, pos, next, 300), ['T35', 'T35']);
  assert.equal(s.inventory.T35, 28);
});
test('old mixed carried/ready/packed quantities restore exactly once', () => {
  const old = {
    need: {
      T35: 4,
      T04: 2
    },
    picked: {
      T35: 3,
      T04: 2
    },
    held: {
      T35: 1,
      T04: 2
    },
    ready: {
      T35: 1,
      T04: 0
    },
    packed: {
      T35: 1,
      T04: 0
    }
  };
  const o = restoreOrder(old, skus);
  assert.deepEqual(o.ready, {
    T35: 2,
    T04: 2
  });
  assert.deepEqual(restoreOrder(o, skus), o);
  const s = {
    order: o,
    inventory: {
      T35: 1,
      T04: 9
    }
  };
  assert.deepEqual(simulate(s, pos, makePicker(), 200), ['T35']);
  assert.deepEqual(s.inventory, {
    T35: 0,
    T04: 9
  });
  assert.deepEqual(s.order.ready, {
    T35: 3,
    T04: 2
  });
});
