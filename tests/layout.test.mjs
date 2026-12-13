import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../vendor/three.module.min.js';
import {officeWall, insideFactory, offices as doors} from '../plan.js';
import {mapPanel} from '../guidebook.js';
import {makeFactory} from '../factory.js';
import {packing, inPackingArea, inWarehouse} from '../orders.js';

// Draw the geometry using the real scene builder. Texture painting is a no-op
// in Node, but keep its text so that each door sign can be located by name.
function canvas() {
  const words = [];
  const gradient = () => ({addColorStop() {}});
  const ctx = new Proxy({
    fillText(text) { words.push(text); },
    createLinearGradient: gradient, createRadialGradient: gradient
  }, {get: (obj, k) => obj[k] ?? (() => {})});
  return {words, getContext: () => ctx};
}
test('signs belong to the correct rooms, both offices and the packing aisle are accessible', () => {
  const old = globalThis.document;
  try {
    globalThis.document = {createElement: canvas};
    const scene = new T.Scene();
    const renderer = {software:true, capabilities:{getMaxAnisotropy:()=>1}};
    const world = makeFactory(T,renderer,scene,['T35','T36','T45','T04','T01','T57','T60','T68']);
    const signs = scene.children.filter(o=>o.material?.map?.image?.height===168);
    assert(signs.length>=12);
    for (const sign of signs) {
      assert(sign.position.y>1.5 && sign.position.y<3.3,sign.material.map.image.words.join(' '));
    }
    const pos = label => signs.find(o=>o.material.map.image.words.includes(label)).position;
    const studio=pos('工作室 · 打包'), shop=pos('生产车间');
    assert.equal(studio.x,shop.x);
    assert(shop.z>studio.z);
    const offices=world.targets.filter(t=>t.type==='hire');
    assert.equal(offices.length,2);
    assert.equal(offices[0].x,offices[1].x);
    assert(studio.x > offices[0].x && studio.z < offices[0].z && offices[0].z < offices[1].z && offices[1].z < shop.z);
    const facing = name => signs.find(o=>o.material.map.image.words.includes(name)).getWorldDirection(new T.Vector3());
    const front = facing('工作室 · 打包');
    assert(front.dot(facing('生产车间')) < -.999);
    for(const {n,x,z} of doors){
      const label = n+' 号雇佣台', out = facing(label);
      assert(Math.abs(out.dot(front)) < 1e-6 && out.x > .999);
      assert.equal(pos(label).z,z);
      assert.equal(offices[n-1].z,z);
      const inside = pos(n===1?'招聘 · 普通员工':'招聘 · 老师傅');
      assert.equal(inside.z,z);
      assert(inside.x < x && pos(label).x > x && offices[n-1].x < x);
    }
    assert.equal(world.crew.filter(a=>a.x < officeWall && a.z < 4.7 && !a.elder).length,4);
    assert.equal(world.crew.filter(a=>a.x < officeWall && a.z > 4.7 && a.elder).length,2);
    assert(!insideFactory(-13,-3));
    const clear = (x,z) => assert(!world.obs.some(o=> Math.abs(o.x-x)<o.w/2+.26 && Math.abs(o.z-z)<o.d/2+.26),x+','+z);
    for(let z=-1;z<11.12;z+=.08) clear(studio.x,z);
    for(const office of offices) for(let x=studio.x;x>office.x;x-=.08) clear(x,office.z);
    const svg = mapPanel(studio,(_,cmd)=>cmd);
    assert.equal((svg.match(/width="4" height="23.28"/g)||[]).length,2);
    for (const route of ['route:1','route:2','route:shop']) assert(svg.includes(route));
    assert.equal(world.targets.filter(t=>t.type==='pack').length,1);
    assert(inPackingArea(world.packTarget) && !inWarehouse(packing));
    for (const t of [...offices,world.packTarget,world.targets.find(t=>t.type==='upgrade')]) {
      assert(!world.obs.some(o=>Math.abs(o.x-t.x)<o.w/2+.24 && Math.abs(o.z-t.z)<o.d/2+.24),t.name);
    }
  } finally {
    if (old) globalThis.document=old;
    else delete globalThis.document;
  }
});
