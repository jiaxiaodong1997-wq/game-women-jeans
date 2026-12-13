import test from 'node:test';
import assert from 'node:assert/strict';
import {startBatch, completeBatches, queueShortage, shortage, batchStatus, countdown} from '../production.js';
import {newOrder, collectOne, packOne, surplus, nextJob, packing} from '../orders.js';
import {careerState, settleAway} from '../career.js';
import {productionPanel} from '../guidebook.js';

const skus = ['T35','T36','T45','T04','T01','T57','T60','T68'];
const start = 1200000, end = start + 30000;
const empty = () => Object.fromEntries(skus.map(k=>[k,0]));
const state = () => ({cash:1800, expense:0, gross:1800, play:20, equip:{}, inventory:empty(),
  order:newOrder(skus,true), auto:0, manual:0, orders:0, staff:[], demand:100, platform:0,
  saved:start, career:careerState(), offline:true});

test('stock and sales are gated by completion, not payment or a half-finished machine',()=>{
  const s=state(), job=startBatch(s,'T35',start);
  assert.deepEqual(job,{qty:30,start,end});
  assert.equal(s.cash,1200);
  assert.equal(s.expense,600);
  assert.equal(startBatch(s,'T35',start+3),null);
  assert.equal(startBatch(s,'unknown',start),null);
  assert.equal(s.cash,1200);
  for (const at of [start,start+1000,start+15000,end-1]) {
    assert.deepEqual(completeBatches(s,at),[]);
    assert.equal(collectOne(s),null);
    assert.equal(packOne(s.order),null);
    assert.equal(surplus(s,'T35'),0);
    assert.equal(nextJob(s,packing),'shortage');
  }
  assert.equal(countdown(job,start),'00:30');
  assert.equal(countdown(job,end-1),'00:01');
  assert.equal(batchStatus(job,end-1).label,'质检 · 30 件');
  assert.deepEqual(completeBatches(s,end),[{k:'T35',qty:30}]);
  assert.equal(s.inventory.T35,30);
  assert.equal(surplus(s,'T35'),27);
  assert.deepEqual(completeBatches(s,end+1000),[]);
  assert.equal(s.cash,1200);
  assert.equal(nextJob(s,packing),'warehouse');
});

test('production survives reload and delivers on time even if offline work is disabled',()=>{
  const s=state();
  s.offline=false;
  startBatch(s,'T35',start);
  s.equip.line=true;
  const second=startBatch(s,'T36',start+1000);
  assert.equal(second.end,start+31000);
  const loaded=JSON.parse(JSON.stringify(s));
  assert.equal(settleAway(loaded,end-1,skus),null);
  assert.equal(settleAway(loaded,end,skus).manufactured,30);
  assert.equal(loaded.inventory.T35,30);
  assert.equal(loaded.inventory.T36,0);
  assert.equal(settleAway(loaded,second.end-1,skus),null);
  assert.equal(settleAway(loaded,second.end,skus).manufactured,60);
  assert.equal(loaded.inventory.T36,60);
  assert.equal(loaded.cash,600);
  assert.equal(loaded.manual,0);
  assert.equal(settleAway(loaded,second.end,skus),null);
});

test('legacy batches keep elapsed time, paid cost and quantity across upgrades',()=>{
  const s=state();
  s.offline=false;
  s.production={T35:{start,qty:30,end:start+900000},T36:{start:start+20000,qty:60,end:start+740000}};
  s.saved=start+20000;
  assert.equal(settleAway(s,start+40000,skus).manufactured,30);
  assert.equal(s.inventory.T35,30);
  assert.equal(s.inventory.T36,0);
  assert.equal(countdown(s.production.T36,start+40000),'00:10');
  assert.equal(settleAway(s,start+50000,skus).manufactured,60);
  assert.equal(settleAway(s,start+900000,skus),null);
  assert.equal(s.inventory.T36,60);
  assert.equal(s.cash,1800);
  assert.equal(s.expense,0);
});

test('legacy timers finish before the first eligible offline packing cycle',()=>{
  const s=state();
  s.production={T35:{start,qty:30,end:start+900000}};
  const r=settleAway(s,start+33500,skus);
  assert.equal(r.manufactured,30);
  assert.equal(r.packed,1);
  assert.equal(r.cash,100);
});

test('partial order, multiple styles, insufficient cash and manual materials advance',()=>{
  const s=state();
  s.cash=600;
  s.inventory.T35=1;s.inventory.T36=3;s.inventory.T45=6;
  assert.deepEqual(shortage(s),['T35','T04']);
  assert.equal(collectOne(s),'T35');
  assert.equal(packOne(s.order),'T35');
  assert.deepEqual(queueShortage(s,start),['T35']);
  assert.deepEqual(queueShortage(s,start),[]);
  assert.equal(s.cash,0);
  assert.equal(s.loan,undefined);
  assert.equal(startBatch(s,'T45',start,true),null);
  assert(startBatch(s,'T04',start+1000,true));
  assert.equal(startBatch(s,'T04',start+1000,true),null);
  assert.equal(s.loan,600);
  assert.equal(s.expense,1200);
  while(collectOne(s)) {}
  while(packOne(s.order)) {}
  assert.equal(s.order.packed.T35,1);
  assert.equal(s.order.packed.T36,3);
  assert.equal(s.order.packed.T45,4);
  assert.equal(s.order.packed.T04,0);
  completeBatches(s,end);
  while(collectOne(s)) {}
  while(packOne(s.order)) {}
  assert.equal(s.order.packed.T35,3);
  assert.equal(s.order.packed.T04,0);
  assert.equal(s.inventory.T35,28);
  completeBatches(s,end+1000);
  while(collectOne(s)) {}
  while(packOne(s.order)) {}
  assert.deepEqual(s.order.packed,s.order.need);
  assert.equal(s.inventory.T04,28);
});

test('offline production never pays for idle time before the first batch arrives',()=>{
  const s=state();
  s.offlineStock=true;s.cash=600;
  const waiting=settleAway(s,end-1,skus);
  assert.equal(waiting.packed,0);
  assert.equal(waiting.picked,0);
  assert.equal(waiting.cost,600);
  assert.equal(s.expense,600);
  assert.equal(s.cash,0);
  assert.equal(s.production.T35.end,end);
  const atEnd=settleAway(s,end,skus);
  assert.equal(atEnd.manufactured,30);
  assert.equal(atEnd.packed,0);
  assert.equal(atEnd.picked,0);
  assert.equal(s.inventory.T35,30);
  assert.equal(settleAway(s,end+3499,skus).packed,0);
  assert.equal(settleAway(s,end+3500,skus).packed,1);
  assert.equal(s.cash,100);
  assert.equal(s.inventory.T35,27);
  assert.equal(settleAway(s,end+3500,skus),null);
});

test('offline work in a single interval respects job deadlines and staff reservations',()=>{
  const s=state();
  s.staff=[{},{}];
  s.equip.machine=true;
  startBatch(s,'T35',start);
  const result=settleAway(s,end,skus);
  assert.equal(result.manufactured,30);
  assert.equal(result.staff,0);
  assert.equal(result.packed,0);
  assert.equal(s.inventory.T35,30);
  const later=settleAway(s,end+12000,skus);
  assert.equal(later.staff,3);
  assert.equal(later.packed,3);
  assert.equal(s.inventory.T35,24);
  assert.equal(s.gross-s.expense,s.cash);
});

test('automatic offline production keeps exactly one batch per style and never spends on credit',()=>{
  const s=state();
  s.cash=2400;s.offlineStock=true;
  const r=settleAway(s,start+15000,skus);
  assert.equal(r.started,4);
  assert.equal(r.cost,2400);
  assert.deepEqual(Object.keys(s.production),['T35','T36','T45','T04']);
  assert.equal(s.cash,0);
  assert.equal(settleAway(s,end-1,skus).cost,0);
  assert.equal(settleAway(s,end,skus).manufactured,120);
  assert.equal(s.manual,0);
  const first=settleAway(s,end+3500,skus);
  assert.equal(first.picked,12);
  assert.equal(first.packed,1);
});

test('the workshop shows the pending style, a live timer and no second purchase button',()=>{
  const s=state();
  startBatch(s,'T35',start);
  const html=productionPanel(s,skus,(name,cmd)=>name+' '+cmd,end-1000);
  assert(html.includes('00:01'));
  assert(html.includes('30 秒'));
  assert(html.includes('本单缺 T35 × 3'));
  assert(html.includes('data-batch="T35"'));
  assert(!html.includes('stock:T35'));
  assert(html.includes('stock:T36'));
  assert(html.includes('route:shop'));
});
