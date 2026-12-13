// Coordinates in metres. The warehouse doorway is shared with the scene builder.
export const bay = Object.freeze({
  left: 2.22,
  right: 5.58,
  x: 3.9,
  z: -0.85
});
// The tape, walking destination and manual interaction share one work area.
export const packing = Object.freeze({
  left: -4.16,
  right: -1.28,
  back: -9.54,
  front: -6.12,
  x: -2.86,
  z: -7.94
});
export function inPackingArea({x, z}) {
  return x >= packing.left && x <= packing.right && z >= packing.back && z <= packing.front;
}
export function inWarehouse({
  x,
  z
}) {
  return x > -1 && x < 9 && z > -11
    && (z <= 0 || (z <= .20 && x > bay.left && x < bay.right));
}

export function newOrder(skus, first = false) {
  const need = {},
    picked = {},
    ready = {},
    packed = {};
  const pool = skus.slice();
  for (let i = 0; i < (first ? 4 : 3); i++) {
    const k = pool.splice(first ? 0 : Math.floor(Math.random() * pool.length), 1)[0];
    need[k] = first ? [3, 3, 4, 2][i] : 1 + Math.floor(Math.random() * 4);
    picked[k] = ready[k] = packed[k] = 0;
  }
  return {
    need,
    picked,
    ready,
    packed
  };
}

// v1.0 already deducted carried items. Convert them without touching cash or stock.
export function restoreOrder(old, skus) {
  if (!old?.need) return newOrder(skus, true);
  const active = skus.filter(k => Number.isInteger(old.need[k]) && old.need[k] > 0);
  if (!active.length) return newOrder(skus, true);
  const order = {
    need: {},
    picked: {},
    ready: {},
    packed: {}
  };
  for (const k of Object.keys(old.need).filter(k => active.includes(k))) {
    const total = order.need[k] = old.need[k];
    const read = prop => Math.max(0, Math.floor(+old[prop]?.[k] || 0));
    const done = order.packed[k] = Math.min(total, read('packed'));
    order.picked[k] = Math.min(total, Math.max(read('picked'), done + read('ready') + read('held')));
    order.ready[k] = order.picked[k] - done;
  }
  return order;
}
export const remaining = (o, k) => (o.need[k] || 0) - (o.picked[k] || 0);
export const missing = o => Object.keys(o.need).filter(k => remaining(o, k) > 0);
export const surplus = (s, k) => Math.max(0, s.inventory[k] - remaining(s.order, k));

// Derive the next step from the live order so a saved or partly packed order
// can start automation anywhere. Exhaust usable stock before asking for more.
export function nextJob({order, inventory}, pos) {
  if (missing(order).some(k => inventory[k] > 0)) {
    return inWarehouse(pos) ? 'pick' : 'warehouse';
  }
  if (Object.values(order.ready).some(n => n > 0)) {
    return inPackingArea(pos) ? 'pack' : 'station';
  }
  return 'shortage';
}

export function packOne(order) {
  const k = Object.keys(order.ready).find(k => order.ready[k] > 0);
  if (!k) return null;
  order.ready[k]--;
  order.packed[k]++;
  return k;
}

export function collectOne({
  order: o,
  inventory
}) {
  const k = Object.keys(o.need).find(k => remaining(o, k) > 0 && inventory[k] >= 1);
  if (!k) return null;
  inventory[k]--;
  o.picked[k]++;
  o.ready[k]++;
  return k;
}

// A single clock owned by the player. No intervals, queued callbacks or movement.
export function makePicker() {
  let cooldown = 0;
  return function advance(state, position, dt, active = true) {
    if (!active || state.bankrupt || !inWarehouse(position)) {
      cooldown = 0;
      return null;
    }
    cooldown -= dt;
    if (cooldown > 1e-6) return null;
    const sku = collectOne(state);
    cooldown = sku ? .24 : 0;
    return sku;
  };
}
