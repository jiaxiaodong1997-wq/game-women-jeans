import {missing, remaining} from './orders.js?v=1.3.0';

// One dedicated sewing machine per style. Only finished stock exists in inventory.
export const batchCost = 600;
export const batchSeconds = 30;
export const recipe = s => ({qty:s.equip.line ? 60 : 30, seconds:batchSeconds});

// Keep the original start, materials payment and quantity on older saves.
// Apply this before offline settlement so only time after completion earns money.
export function shortenSavedBatches(s) {
  for (const batch of Object.values(s.production || {})) {
    batch.end = Math.min(batch.end, batch.start + batchSeconds * 1000);
  }
}
export const shortage = s => missing(s.order).filter(k => s.inventory[k] < remaining(s.order,k));
export const nextFinish = s => Math.min(...Object.values(s.production || {}).map(b => b.end));

export function startBatch(s, k, now, onCredit = false) {
  s.production ??= {};
  if (s.bankrupt || !Object.hasOwn(s.inventory,k) || s.production[k]) return null;
  // An explicit materials advance can rescue an unfillable order, never automatic.
  if (s.cash < batchCost) {
    if (!onCredit || !shortage(s).includes(k)) return null;
    s.loan = (s.loan || 0) + batchCost;
    s.cash += batchCost;
  }
  s.cash -= batchCost;
  s.expense += batchCost;
  const {qty, seconds} = recipe(s);
  return s.production[k] = {qty, start:now, end:now + seconds * 1000};
}
export function queueShortage(s, now) {
  const started = [];
  for (const k of shortage(s)) {
    if (startBatch(s,k,now)) started.push(k);
  }
  return started;
}
export function completeBatches(s, now) {
  const finished = [];
  for (const [k,b] of Object.entries(s.production || {})) {
    if (b.end > now) continue;
    s.inventory[k] += b.qty;
    finished.push({k,qty:b.qty});
    delete s.production[k];
  }
  return finished;
}

export function countdown(b, now) {
  const seconds = Math.max(0,Math.ceil((b.end - now)/1000));
  const two = n => String(n).padStart(2,'0');
  return two(Math.floor(seconds/60)) + ':' + two(seconds%60);
}
export function batchStatus(b, now) {
  const fraction = Math.max(0, Math.min(1, (now - b.start) / (b.end - b.start)));
  const stage = fraction < .15 ? '裁剪' : fraction < .7 ? '缝制' : fraction < .9 ? '水洗' : '质检';
  return {fraction, label:stage + ' · ' + b.qty + ' 件', time:countdown(b,now)};
}
