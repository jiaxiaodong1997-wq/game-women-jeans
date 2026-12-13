import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inWarehouse,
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
