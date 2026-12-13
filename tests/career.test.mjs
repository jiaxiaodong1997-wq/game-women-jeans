import test from 'node:test';
import assert from 'node:assert/strict';
import {collectOne, newOrder, packOne, missing} from '../orders.js';
import {careerState, missions, currentMission, syncMissions, claim, unclaimed, xp, level, boost,
  packTime, settleAway} from '../career.js';

const skus = ['T35','T36','T45','T04','T57'];
const sum = values => Object.values(values).reduce((a,b)=>a+b,0);
function fixture() {
  return {order:newOrder(skus,true), inventory:Object.fromEntries(skus.map(k=>[k,120])),
    manual:0, auto:0, cash:0, gross:0, expense:0, saved:10000, offline:false, demand:120,
    orders:0, hired:0, staff:[], expansion:0, platform:0, exports:0, equip:{}, career:careerState()};
}

test('first three bags unlock separately and can be claimed later only once', () => {
  const s=fixture(), startTime=packTime(s);
  assert.equal(level(s),1);
  assert.equal(currentMission(s).id,'one');
  assert.equal(claim(s,'one'),null);
  for (const id of ['one','two','three']) {
    assert.equal(currentMission(s).id,id);
    s.manual++;
    assert.deepEqual(syncMissions(s).map(m=>m.id),[id]);
    assert.deepEqual(syncMissions(s),[]);
  }
  assert.equal(unclaimed(s).length,3);
  for(const id of ['one','two','three']) {
    assert(claim(s,id));
    assert.equal(claim(s,id),null);
  }
  assert.equal(s.cash,2100);
  assert.equal(s.gross,2100);
  assert.equal(xp(s),120);
  assert.equal(level(s),3);
  assert(packTime(s)<startTime);
  assert.equal(currentMission(s).id,'fund');
  s.cash=2999;
  assert.deepEqual(syncMissions(s),[]);
  s.cash=3000;
  assert.equal(syncMissions(s)[0].id,'fund');
  s.cash=0;
  assert.equal(currentMission(s).id,'firstHire');
  assert.equal(claim(s,'fund').cash,2800);
});

test('campaign persists staffing peaks and waits for a sold shipment to finish', () => {
  const s=fixture();
  s.manual=12;s.hired=1;s.staff=[{}];
  syncMissions(s);
  assert.equal(currentMission(s).id,'trio');
  s.staff=Array(10).fill({});s.expansion=1;syncMissions(s);
  assert.equal(currentMission(s).id,'expand3');
  s.staff=[];syncMissions(s);assert.equal(s.career.peakStaff,10);
  s.expansion=3;s.staff=Array(20).fill({});syncMissions(s);
  assert.equal(currentMission(s).id,'bench');
  s.equip={bench:true,machine:true,line:true,robot:true,overseas:true};s.platform=1;
  syncMissions(s);
  assert.equal(currentMission(s).id,'empire');
  s.exports=60;syncMissions(s);
  assert.equal(currentMission(s),undefined);
  assert.equal(s.career.done.length,19);
  for(const m of missions) assert(claim(s,m.id));
  const loaded=JSON.parse(JSON.stringify(s));
  assert.deepEqual(unclaimed(loaded),[]);
  assert.deepEqual(syncMissions(loaded),[]);
  assert.equal(boost(s),50);
});

test('offline work is opt-in, survives short intervals, and cannot pay twice', () => {
  const s=fixture();
  assert.equal(settleAway(s,50000,skus),null);
  assert.equal(sum(s.inventory),600);
  s.offline=true;
  assert.equal(settleAway(s,52000,skus).packed,0);
  const r=settleAway(s,54000,skus);
  assert.equal(r.picked,12);
  assert.equal(r.packed,1);
  assert.equal(r.cash,100);
  assert.equal(r.xp,10);
  assert.equal(sum(s.order.ready),11);
  assert.equal(sum(s.inventory),588);
  assert.equal(settleAway(s,54000,skus),null);
  s.bankrupt=true;
  assert.equal(settleAway(s,85000,skus),null);
  assert.equal(s.cash,100);
});

test('away work finishes a partially packed order without deducting picked items twice', () => {
  const s=fixture();
  for(let i=0;i<5;i++) collectOne(s);
  for(let i=0;i<2;i++) packOne(s.order);
  s.manual=2;s.offline=true;
  const r=settleAway(s,s.saved+36000,skus);
  assert.equal(r.picked,7);
  assert.equal(r.packed,10);
  assert.equal(r.orders,1);
  assert.equal(s.manual,12);
  assert.equal(s.cash,1000);
  assert.equal(sum(s.inventory),588);
  assert.equal(s.expense,0);
});

test('stock exhaustion pauses, timed production resumes a five-hour absence in batches', () => {
  const s=fixture();
  s.inventory.T35=0;s.offline=true;
  const r=settleAway(s,s.saved+80000,skus);
  assert.equal(r.packed,9);
  assert.equal(r.cost,0);
  assert.deepEqual(missing(s.order),['T35']);
  assert.deepEqual(r.short,['T35']);
  const before=sum(s.inventory);
  s.offlineStock=true;
  const long=settleAway(s,s.saved+5*3600000,skus);
  assert(long.packed>3000 && long.orders>250);
  assert(long.manufactured>0 && long.manufactured<=5*3600/30*skus.length*30);
  assert.equal(long.started*30,long.manufactured+Object.keys(s.production).length*30);
  assert(long.cost>0);
  assert.equal(long.cost%600,0);
  assert.equal(long.cash,long.packed*100-long.cost);
  assert.equal(sum(s.inventory),before+long.manufactured-long.picked);
  assert(Object.values(s.inventory).every(n=>n>=0));
  assert.equal(s.cash,s.gross-s.expense);
});

test('offline employee batches cannot consume a reserved style', () => {
  const s=fixture();
  s.staff=[{}];s.offline=true;
  s.inventory={T35:0,T36:3,T45:4,T04:2,T57:2};
  const r=settleAway(s,s.saved+70000,skus);
  assert.equal(r.packed,9);
  assert.equal(r.staff,2);
  assert.equal(r.xp,94);
  assert.equal(r.cash,900+164);
  assert.deepEqual(missing(s.order),['T35']);
  assert.equal(sum(s.inventory),0);
});

test('a shipment counts once when it arrives while away', () => {
  const s=fixture();
  s.offline=true;s.play=50;
  s.shipments=[{at:s.play+90,n:60}];
  assert.equal(settleAway(s,s.saved+40000,skus).delivered,0);
  assert.equal(settleAway(s,s.saved+52000,skus).delivered,60);
  assert.equal(s.shipments.length,0);
  assert.equal(s.exports,60);
  assert.equal(settleAway(s,s.saved+20000,skus).delivered,0);
  assert.equal(s.gross,s.manual*100+14700);
});
