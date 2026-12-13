import {WEAPONS,traceHit,makeWeapons,attachNpcWeapon} from './combat.js?v=1.6.1';
import {makeEvent,eventData,outcome,staffProfile,outfitName,GAITS,injuryRisk,ARGUMENTS,dirtyAfterPack,conflictChance,hitPoints} from './stafflife.js?v=1.5.1';
import {createTour} from './tour.js?v=1.4.1';
import {batchSeconds, startBatch, completeBatches, queueShortage, shortage, countdown, nextFinish} from './production.js?v=1.4.2';
import {insideFactory as oldInside} from './plan.js?v=1.4.0';
const insideFactory=(x,z)=>oldInside(x,z)&&(x<=9||(x<13.85&&z>-1.65&&z<12.95));
import * as T from './vendor/three.module.min.js';
import {
  makeFactory
} from './factory.js?v=1.6.4';
import {
  people
} from './people.js?v=1.6.0';
import {
  bay,
  newOrder,
  restoreOrder,
  makePicker,
  inWarehouse,
  inPackingArea,
  nextJob,
  packOne,
  surplus,
  missing
} from './orders.js?v=1.3.0';
import {
  careerState, syncMissions, currentMission, unclaimed, claim, level, packTime, settleAway
} from './career.js?v=1.5.1';
import {
  drawCareer, book, mapPanel, awayPanel, celebrate, productionPanel, updateClocks
} from './guidebook.js?v=1.6.4';
const $ = id => document.getElementById(id),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  sum = o => Object.values(o).reduce((a, b) => a + b, 0),
  money = v => '$' + (v / 100).toFixed(2),
  SKUS = ['T35', 'T36', 'T45', 'T04', 'T01', 'T57', 'T60', 'T68'],
  RANKS = [
    [0, '打包新人', 0],
    [10, '小包', 500],
    [20, '中包', 800],
    [30, '大包', 1200],
    [60, '超级大包', 1800],
    [100, '包王', 3000],
    [200, '包皇', 5000],
    [500, '包神', 10000],
    [1000, '包仙', 20000],
    [3000, '包圣', 50000],
    [10000, '牛仔祖师', 100000]
  ],
  WEALTH = [
    [0, '天选牛马'],
    [10000, '打工精英'],
    [100000, '小老板'],
    [1000000, '实业家'],
    [10000000, '跨境大亨'],
    [100000000, '牛仔教父'],
    [1000000000, '商业巨鳄']
  ];
const ACH = [
  ['first', '第一件牛仔裤', '亲手打包1件', 100, s => s.manual >= 1],
  ['thirty', '打包圣体', '亲手打包30件', 1000, s => s.manual >= 30],
  ['massage', '按摩大师', '按摩10次', 500, s => s.massages >= 10],
  ['jump', '仓库跑酷王', '跳跃100次', 1000, s => s.jumps >= 100],
  ['roll', '滚地葫芦', '翻滚50次', 1000, s => s.rolls >= 50],
  ['time', '牛马之王', '在线工作30分钟', 3000, s => s.play >= 1800],
  ['cash', '第一桶金', '累计收入$100', 2000, s => s.gross >= 10000],
  ['hire', '终于当老板了', '首次雇人', 1000, s => s.hired >= 1],
  ['auto', '甩手掌柜', '员工打包500件', 10000, s => s.auto >= 500],
  ['relax', '躺着赚钱', '按摩期间员工完成10件', 2000, s => s.relax >= 10],
  ['empire', '牛仔帝国', '累计雇佣20人', 50000, s => s.hired >= 20],
  ['export', '扬帆出海', '首批海外仓销售', 2500, s => s.exports > 0],
  ['rebuild', '东山再起', '破产后重启经营', 2000, s => s.restarts > 0]
];
const EQUIP = [
  ['bench', '高级打包台', 15000, '人工及员工打包速度+35%'],
  ['machine', '自动打包机', 200000, '每12秒自动装袋3件，消耗库存'],
  ['line', '牛仔生产线', 1000000, '新批次每批 $6，' + batchSeconds + ' 秒生产 60 件'],
  ['robot', '自动拣货机器人', 3000000, '每15秒自动完成4件订单'],
  ['fork', '电动叉车', 80000, '骑乘加速，便于仓库搬运'],
  ['overseas', '美国海外仓', 10000000, '解锁海外发货和高利润订单'],
  ['car', '厂区电动车', 500000, '厂区快速移动'],
  ['ai', 'AI经营助手', 350000, '提高订单流入和员工效率']
];

// A short first run of T35 introduces the production cycle after the tutorial.
// Loading a save always takes the player's own quantities, including zero.
const initialInventory = () => Object.fromEntries(SKUS.map(k => [k, k==='T35'?12:120]));

function fresh() {
  return {
    cash: 0,
    career: careerState(),
    offline: false,
    offlineStock: false,
    production: {},
    offlineSeconds: 0,
    introSeen: false,
    effects: true,
    manual: 0,
    auto: 0, fullPacked:0, fullOrders:0, fullNext:60,
    gross: 0,
    expense: 0,
    orders: 0,
    energy: 100, hygiene:100, hp:100, weapon:0, shots:0, hits:0, visualV2:false, downed:false, fights:0, washes:0, playerCare:0,
    jumps: 0,
    rolls: 0,
    massages: 0,
    play: 0,
    relax: 0,
    hired: 0,
    exports: 0,
    restarts: 0,
    staff: [],
    inventory: initialInventory(),
    demand: 120,
    rank: 0,
    ach: {},
    equip: {},
    expansion: 0,
    platform: 0,
    shipments: [],
    pendingEvent:null, eventLog:[], healthLog:[], safety:false, deaths:0,
    event: '正常运营',
    eventFactor: 1,
    eventUntil: 0,
    broken: false,
    bankrupt: false,
    loan: 0,
    nextId: 1,
    day: 1,
    order: null,
    saved: Date.now(),
    sound: true,
    quality: 'normal'
  }
}
const SAVE = 'denim-empire-v1.0';
let S = fresh();
try {
  const v = JSON.parse(localStorage.getItem(SAVE) || 'null');
  if (v && typeof v.cash === 'number' && v.inventory && Array.isArray(v.staff)) {
    S = {
      ...S,
      ...v
    };
    S.inventory = {
      ...fresh().inventory,
      ...v.inventory
    }
  }
} catch (e) {}

function makeOrder(first = false) {
  S.order = newOrder(SKUS, first)
}
S.order = restoreOrder(S.order, SKUS);
S.staff.forEach(e=>{staffProfile(e);e.hp=Number.isFinite(e.hp)?clamp(e.hp,0,100):e.health==='正常'?100:0});if(!Array.isArray(S.eventLog))S.eventLog=[];if(!Array.isArray(S.healthLog))S.healthLog=[];if(!eventData(S.pendingEvent))S.pendingEvent=null;
// Older games could roll a fault event without owning production equipment.
if (S.event === '设备故障' && !S.broken) {
  S.event = '正常运营';
  S.eventUntil = 0;
  S.eventFactor = 1;
}
const advancePicker = makePicker();
const unreserved = () => SKUS.reduce((n, k) => n + surplus(S, k), 0);
let discardSave = false;
let sleeping = false;
let previousLevel = level(S);
let awayReport = settleAway(S, Date.now(), SKUS);

function save() {
  if (discardSave || sleeping) return;
  checkGoals();
  S.saved = Date.now();
  try {
    const v = {
      ...S,
      inventory: {
        ...S.inventory
      }
    };
    for(const e of S.staff){const n=staffActors.get(e.id);if(n)e.hp=n.hp??100}
    for (const n of staffActors.values())
      if (n.reserved && n.sku) {
        v.inventory[n.sku]++;
        v.demand++
      }
    localStorage.setItem(SAVE, JSON.stringify(v))
  } catch (e) {}
}

function credit(c) {
  S.cash += c;
  S.gross += c
}

function cost(c) {
  S.cash -= c;
  S.expense += c
}

function stock() {
  return sum(S.inventory)
}

function availableSKU() {
  return SKUS.find(k => surplus(S, k) > 0)
}

function autoBatch(n, wage = 18) {
  let count = Math.min(n, Math.floor(S.demand), unreserved());
  if (S.broken || S.bankrupt || count <= 0) return 0;
  for (let i = 0; i < count; i++) {
    let k = availableSKU();
    S.inventory[k]--
  }
  S.demand -= count;
  credit(count * 100);
  cost(count * wage);
  S.auto += count;
  return count
}
let toastTimer = 0,
  audio = null;

function tone(freq = 660, len = .09) {
  if (!S.sound) return;
  try {
    audio ??= new(window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.frequency.value = freq;
    o.type = 'sine';
    g.gain.setValueAtTime(.035, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + len);
    o.connect(g);
    g.connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + len)
  } catch (e) {}
}

function toast(t, gold = false) {
  $('toast').textContent = t;
  $('toast').className = 'toast show' + (gold ? ' gold' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').className = 'toast', gold ? 3400 : 2200);
  if (gold) {
    tone(520, .16);
    setTimeout(() => tone(780, .18), 120);
    setTimeout(() => tone(1040, .22), 250)
  }
}

function coins(v) {
  $('coins').textContent = '+' + money(v);
  $('coins').className = 'coins';
  void $('coins').offsetWidth;
  $('coins').className = 'coins pop';
  tone(850, .08)
}

function victory(name, caption) {
  celebrate(name, caption, () => {
    tone(523, .13);
    setTimeout(() => tone(659, .13), 110);
    setTimeout(() => tone(784, .16), 220);
  }, S.effects);
}
function checkGoals() {
  const completed = syncMissions(S);
  const upgraded = level(S) > previousLevel;
  previousLevel = level(S);
  for (const m of completed) {
    victory('完成 · ' + m.name, (upgraded ? 'Lv.' + level(S) + '  ·  ' : '') + '可领 $' + m.cash/100 + ' ＋ ' + m.xp + ' 经验');
  }
  if (upgraded && !completed.length) toast('打包升级  ·  Lv.' + level(S) + (level(S) <= 26 ? '　获得打包加速' : ''), true);
}
function receive(id) {
  const oldLevel = level(S);
  const m = claim(S,id);
  if (!m) return;
  previousLevel = level(S);
  const message = '领取 $' + m.cash/100 + ' ＋ ' + m.xp + ' 经验';
  victory(message, level(S) > oldLevel ? '升级到 Lv.' + level(S) + (level(S)<=26 ? '  ·  打包提速' : '') : m.name + ' · 奖励已到账');
  milestones();
  save();
  if (!$('modal').hidden) renderModal();
  ui();
}

function milestones() {
  while (S.rank + 1 < RANKS.length && S.manual >= RANKS[S.rank + 1][0]) {
    S.rank++;
    const r = RANKS[S.rank];
    credit(r[2]);
    toast('晋级 · ' + r[1] + '  奖金 ' + money(r[2]), true);
    coins(r[2])
  }
  for (const [id, name, desc, reward, test] of ACH)
    if (!S.ach[id] && test(S)) {
      S.ach[id] = true;
      credit(reward);
      toast('成就解锁 · ' + name + '  ' + money(reward), true)
    }
}
const scene = new T.Scene();
scene.background = new T.Color(0xdce5ec);
scene.fog = new T.FogExp2(0xd3d7d6, .023);
function initRenderer() {
  const canvas = document.createElement('canvas');
  const opts = { antialias: true, alpha: false, powerPreference: 'high-performance' };
  try {
    const context = canvas.getContext('webgl2', opts);
    if (context) return new T.WebGLRenderer({ canvas, context, ...opts });
  } catch (e) {
    console.warn('3D compatibility mode', e);
  }
  return null;
}
const renderer = initRenderer() || (await import('./software.js?v=1.4.1')).softwareRenderer(T);
if(!S.visualV2){S.quality=renderer.software?'normal':'ultra';S.visualV2=true}if(!['normal','high','ultra'].includes(S.quality))S.quality='normal';
function pixelRatio(){const q=S.quality==='ultra'?2.25:S.quality==='high'?1.65:1.15;return Math.min(devicePixelRatio,q,Math.sqrt(3000000/Math.max(1,innerWidth*innerHeight)))}
renderer.setPixelRatio(pixelRatio());
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
$('scene').appendChild(renderer.domElement);
const camera = new T.PerspectiveCamera(innerWidth > innerHeight ? 59 : 70, innerWidth / innerHeight, .055, 65);
scene.add(new T.HemisphereLight(0xe8f0ff, 0xb9a18a, 1.35));
const sun = new T.DirectionalLight(0xfff6e5, 1.82);
sun.position.set(-4, 10, -7);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, {
  left: -20,
  right: 12,
  top: 15,
  bottom: -15,
  near: .2,
  far: 43
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = .022;
sun.shadow.bias = -.00022;
scene.add(sun);
const bounce = new T.DirectionalLight(0xd9edff, .64);
bounce.position.set(3, 4, 8);
scene.add(bounce);
// A small prefiltered indoor light environment gives metal, glass and film
// broad physically based highlights. No external texture dependency.
let envTarget=null;
if(!renderer.software){try{
 const env=new T.Scene();env.background=new T.Color(0x8c9298);
 const g=new T.BoxGeometry(1,1,1);
 const panel=(x,y,z,sx,sy,sz,color)=>{const m=new T.MeshBasicMaterial({color:new T.Color(...color),toneMapped:false});const p=new T.Mesh(g,m);p.position.set(x,y,z);p.scale.set(sx,sy,sz);env.add(p)};
 panel(0,3.5,0,12,.05,12,[.75,.79,.84]);
 for(const z of [-4,0,4])panel(0,3.35,z,7,.04,.68,[3.6,3.5,3.3]);
 panel(-6,1.3,-2,.05,2.5,6,[2.3,2.7,3.15]);panel(6,1.3,1,.05,2.5,5,[1.2,1.4,1.7]);
 panel(0,-2,0,12,.05,12,[.45,.35,.28]);
 const pmrem=new T.PMREMGenerator(renderer);envTarget=pmrem.fromScene(env,.045,.1,30);scene.environment=envTarget.texture;pmrem.dispose();env.traverse(o=>{if(o.material)o.material.dispose()});g.dispose();
}catch(error){console.warn('Indoor environment unavailable',error)}}
const world = makeFactory(T, renderer, scene, SKUS);
const {
  obs,
  targets,
  packTarget, fullTarget, staffPickSpots, staffPackSpots, beds, showers,
  draw,
  crew,
  fans,
  dynamic,
  cube,
  ball,
  cyl,
  packet,
  mat,
  mesh,
  M
} = world;

const staffActors = new Map(),officeActors=[],fixedActors=new Map();
const {
  pose, hygieneEffects,
  avatar
} = people(T, scene, world);
const player = avatar();
S.weapon=clamp(Math.trunc(+S.weapon||0),0,WEAPONS.length-1);
const arsenal=makeWeapons(T,world,player,scene,camera);
player.root.position.set(bay.x, 0, 1.78);
player.root.rotation.y = Math.PI;
for (let i = 0; i < crew.length; i++) {
  let c = crew[i],
    a = avatar(i + 1, c.elder,i===1?{bald:true,gait:0,health:'正常'}:null);
  a.root.position.set(c.x, 0, c.z);
  a.root.rotation.y = c.angle;
  pose(a, 'type');
  dynamic.push(a);
  const profile={id:'fixed-'+i,name:(c.z<0&&c.x>-9?'工作室员工':'办公室员工')+' '+(i+1),health:'正常',hp:100,mood:90,gait:0};
  a.profileData=profile;
  const n={id:i,a,seat:{...c},state:'type',stage:'idle',timer:4+i*7,cycle:0,path:[],activity:null,profile,hp:100,armed:null,fixed:true,studio:c.z<0&&c.x>-9,bulk:!!c.bulk};
  fixedActors.set(profile.id,n);if(n.studio)officeActors.push(n);
}
const upgradesVisual = {};

function addVisual(id) {
  if (upgradesVisual[id]) return;
  let g = new T.Group();
  scene.add(g);
  upgradesVisual[id] = g;
  const add = (x, y, z, w, h, d, m) => mesh(cube, m, x, y, z, w, h, d, g);
  if (id === 'machine' || id === 'line' || id === 'robot') {
    g.position.set(id === 'machine' ? -8.35 : id === 'line' ? -11.8 : -14.75, 0, 10.01);
    add(0, .43, 0, 1.45, .85, .72, M.metal);
    add(0, .96, 0, 1.45, .17, .72, M.blue);
    add(0, 1.14, 0, .5, .23, .5, M.screen);
    if (id === 'robot') add(0, .3, .65, .6, .44, .65, M.blue)
  } else if (id === 'fork' || id === 'car') {
    g.position.set(7.7, 0, 13.9);
    add(0, .35, 0, .7, .38, 1.15, id === 'fork' ? M.tape : M.blue);
    add(0, .76, .18, .56, .46, .5, M.black);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) mesh(cyl, M.black, a * .36, .2, b * .4, .36, .13, .36, g, 0, 0, Math.PI / 2);
    if (id === 'fork') {
      add(0, .65, -.66, .08, 1.2, .08, M.metal);
      for (const a of [-1, 1]) add(a * .23, .12, -1, .09, .06, .75, M.metal)
    }
  } else if (id === 'bench') {
    g.position.set(-1.72, .82, -7.83);
    add(0, .10, 0, .34, .20, .35, M.blue)
  } else if (id === 'overseas') {
    g.position.set(4, 0, 14.0);
    add(0, .65, 0, 1.8, 1.3, .75, M.blue)
  } else if (id === 'ai') {
    g.position.set(-16.06, .82, 2.35);
    add(.5, .22, 0, .34, .44, .25, M.blue)
  }
}
for (const k of Object.keys(S.equip))
  if (S.equip[k]) addVisual(k);
const cell = .32,
  OX = -16.8,
  OZ = -10.8,
  NX = Math.floor(30.6 / cell) + 1,
  NZ = Math.floor(25.6 / cell) + 1;

function free(x, z, r = .24) {
  return insideFactory(x,z) && x > -16.74 && x < 13.74 && z > -10.74 && z < 14.74 && !obs.some(o => Math.abs(x - o.x) < o.w / 2 + r && Math.abs(
    z - o.z) < o.d / 2 + r)
}
const nodes = [];
for (let j = 0; j < NZ; j++)
  for (let i = 0; i < NX; i++) {
    let x = OX + i * cell,
      z = OZ + j * cell;
    nodes.push({
      x,
      z,
      ok: free(x, z, .26)
    })
  }

function nearestNode(x, z) {
  let best = -1,
    dist = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    let a = nodes[i];
    if (!a.ok) continue;
    let d = (a.x - x) ** 2 + (a.z - z) ** 2;
    if (d < dist) {
      dist = d;
      best = i
    }
  }
  return best
}

function route(x, z, tx, tz) {
  let start = nearestNode(x, z),
    end = nearestNode(tx, tz);
  if (start < 0 || end < 0) return [];
  let open = [start],
    came = new Int32Array(nodes.length).fill(-1),
    gs = new Float32Array(nodes.length).fill(Infinity),
    closed = new Uint8Array(nodes.length);
  gs[start] = 0;
  const heur = i => Math.abs(i % NX - end % NX) + Math.abs(Math.floor(i / NX) - Math.floor(end / NX));
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++)
      if (gs[open[i]] + heur(open[i]) < gs[open[bi]] + heur(open[bi])) bi = i;
    let cur = open.splice(bi, 1)[0];
    if (cur === end) {
      let out = [];
      for (let c = end; c !== start && c >= 0; c = came[c]) out.push(nodes[c]);
      // Align an off-grid player before the first turn in a tight aisle.
      if (Math.hypot(nodes[start].x - x, nodes[start].z - z) > .14) out.push(nodes[start]);
      return out.reverse()
    }
    if (closed[cur]) continue;
    closed[cur] = 1;
    for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
      let a = cur % NX + dx,
        b = Math.floor(cur / NX) + dz;
      if (a < 0 || a >= NX || b < 0 || b >= NZ) continue;
      let n = b * NX + a;
      if (!nodes[n].ok || closed[n] || gs[cur] + 1 >= gs[n]) continue;
      gs[n] = gs[cur] + 1;
      came[n] = cur;
      open.push(n)
    }
  }
  return []
}

// Studio workers take staggered breaks; at most two leave their desks at once.
const OFFICE_ACTIVITIES=[
 {mode:'window',x:-6.56,z:-9.84,angle:Math.PI,duration:7,line:'看看窗外，眼睛休息一下。'},
 {mode:'stretch',x:-4.64,z:-5.04,angle:0,duration:6,line:'久坐伤腰，伸个懒腰！'},
 {mode:'exercise',x:-4.64,z:-2.80,angle:0,duration:8,line:'一二三四，再来一次！'},
 {mode:'split',x:-4.64,z:-7.92,angle:0,duration:7,line:'看好了，办公室一字马！'}
];
function officeRoute(o,destination,state){
 const p=o.a.root.position, path=route(p.x,p.z,destination.x,destination.z);
 if(!path.length&&Math.hypot(p.x-destination.x,p.z-destination.z)>.4)return false;
 o.path=path;o.state=state;return true;
}
function officeHome(o){
 const p=o.a.root.position;
 if(!officeRoute(o,o.exit,'return')){o.state='return';o.path=[]}
}
function officeStep(o,dt){
 const p=o.a.root.position,a=o.a;
 if(!o.path.length)return true;
 const t=o.path[0],dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz);
 if(d<.035){o.path.shift();return !o.path.length}
 const step=Math.min(d,dt*(1.25+o.id*.075)),yaw=Math.atan2(dx,dz);
 p.x+=dx/d*step;p.z+=dz/d*step;
 a.root.rotation.y+=Math.atan2(Math.sin(yaw-a.root.rotation.y),Math.cos(yaw-a.root.rotation.y))*Math.min(1,dt*12);
 return false;
}
function updateOffice(dt){
 for(const o of fixedActors.values()){
  if(o.stage==='armed'){npcShots(o.profile,o,dt);continue}
  if(o.stage==='fallen'||o.stage==='waitingCare'||o.stage==='toClinic'||o.stage==='bed'||o.stage==='returnCare'){updateFixedCare(o,dt);continue}
  if(!o.studio){pose(o.a,o.bulk?'pack':'type',dt);continue}
  const a=o.a,p=a.root.position;
  o.timer-=dt;
  let mode='type';
  if(o.state==='type'){
   if(o.timer<=0){
    if(officeActors.filter(v=>v.state!=='type').length>=2){o.timer=3+o.id*.3}
    else{
     const occupied=new Set(officeActors.filter(v=>v!==o&&v.activity).map(v=>v.activity.mode));
     // Every worker eventually tries every break, with different starting offsets.
     const seq=Array.from({length:4},(_,i)=>OFFICE_ACTIVITIES[(o.id+o.cycle+i)%4]);
     const choice=seq.find(v=>!occupied.has(v.mode)&&free(v.x,v.z,v.mode==='split'? .85:.26));
     const exit=nodes[nearestNode(o.seat.x+.72,o.seat.z)];
     if(choice&&exit&&route(exit.x,exit.z,choice.x,choice.z).length){
      o.activity=choice;o.exit=exit;o.cycle++;o.state='stand';o.timer=.8;
     }else o.timer=5;
    }
   }
  }else if(o.state==='stand'){
   mode='standup';a.transition=1-Math.max(0,o.timer)/.8;
   if(o.timer<=0){o.state='leave';o.timer=.65;a.transition=1}
  }else if(o.state==='leave'){
   mode='walk';const q=1-Math.max(0,o.timer)/.65;p.x=o.seat.x+(o.exit.x-o.seat.x)*q;p.z=o.seat.z+(o.exit.z-o.seat.z)*q;
   a.root.rotation.y=Math.PI/2;
   if(o.timer<=0&&!officeRoute(o,o.activity,'out'))officeHome(o);
  }else if(o.state==='out'||o.state==='return'){
   mode='walk';if(officeStep(o,dt)){
    if(o.state==='out'){o.state='break';o.timer=o.activity.duration;a.root.rotation.y=o.activity.angle;o.speech=o.activity.line;o.speechUntil=S.play+3.5}
    else{o.state='approachSeat';o.timer=.65}
   }
  }else if(o.state==='break'){
   mode=o.activity.mode;
   if(mode==='split'){const elapsed=o.activity.duration-o.timer;a.splitProgress=Math.min(1,Math.max(0,elapsed/1.4),Math.max(0,o.timer/1.4))}
   if(o.timer<=0)officeHome(o)
  }else if(o.state==='approachSeat'){
   mode='walk';const q=1-Math.max(0,o.timer)/.65;p.x=o.exit.x+(o.seat.x-o.exit.x)*q;p.z=o.exit.z+(o.seat.z-o.exit.z)*q;a.root.rotation.y=o.seat.angle;
   if(o.timer<=0){p.set(o.seat.x,0,o.seat.z);o.state='sit';o.timer=.8}
  }else if(o.state==='sit'){
   mode='sitdown';a.transition=1-Math.max(0,o.timer)/.8;
   if(o.timer<=0){o.state='type';o.activity=null;o.timer=15+o.id*3+Math.random()*12}
  }
  pose(a,mode,dt);
 }
 // All fixed actors are updated above.
}
function staffSpawn(e) {
  staffProfile(e);let a = avatar(e.id % 5 + 1, e.elder,e);
  a.root.position.set(-5.45, 0, .8 + (e.id % 3) * .35);
  staffActors.set(e.id, {
    a,
    stage: 'idle',
    path: [],
    timer: 0,
    sku: null,
    goal: null,
    reserved: false, patrolClock:0, packSpot:null, injuryClock:0, shower:null, hp:e.hp??100, speech:'',speechUntil:0, conflictUntil:0,armed:null,armedTarget:null,armedShots:0,armedCooldown:0,shotPose:0
  });
  return staffActors.get(e.id)
}

function setGoal(n, t, stage) {
  n.goal = t;
  n.stage = stage;
  n.path = route(n.a.root.position.x, n.a.root.position.z, t.x, t.z);
  if (!n.path.length && Math.hypot(n.a.root.position.x - t.x, n.a.root.position.z - t.z) > 1) {
    n.stage = 'idle';
    if (n.reserved) {
      S.inventory[n.sku]++;
      S.demand++;
      n.reserved = false
    }
    n.a.carry.visible = false;
    n.sku = null;
    return false
  }
  return true
}
for (const e of S.staff.slice(0, 12)) staffSpawn(e);
let action = '',
  actionTime = 0,
  packDuration = .45,
  resting = false,
  automatic = false,
  recovering = false,
  packingView = false,
  running = false,
  riding = false,
  nearest = null,
  modalTab = 'overview',
  hireOffice = 1,
  uiTick = 0,
  saveTick = 0,
  eventTick = 0,
  demandTick = 0,
  machineTick = 0,
  robotTick = 0,
  virtualTick = 0,
  payTick = 0;

function releaseStaff(n){if(n.reserved&&n.sku){S.inventory[n.sku]++;S.demand++;n.reserved=false}n.a.carry.visible=false;n.sku=null;n.path=[]}
function reportHealth(e,n,injury){
  n.armed?.show(0);n.armedTarget=null;
  const [name,seconds,fee]=injury;releaseStaff(n);e.health=name;e.recoverAt=S.play+seconds;e.workload=0;n.hp=e.hp=name.includes('击倒')||name.includes('猝死')?0:Math.min(n.hp??100,40);cost(fee);
  S.healthLog.unshift({name:e.name,condition:name,fee,day:S.day});S.healthLog=S.healthLog.slice(0,40);
  if(name==='过劳猝死'){S.deaths++;n.stage='fallen';n.timer=3;e.recoverAt=0;toast(e.name+' 过劳急症抢救无效 · 善后支出 '+money(fee),true)}
  else{n.stage='fallen';n.timer=2.2;toast(e.name+' '+name+' · 医疗支出 '+money(fee),true)}
  save()
}
function healthBed(e,n){const occupied=new Set([...staffActors.values(),...fixedActors.values()].filter(v=>v!==n&&['toClinic','bed'].includes(v.stage)).map(v=>v.bed));let i=beds.findIndex((_,i)=>!occupied.has(i));if(i<0){n.stage='waitingCare';n.timer=3;return}n.bed=i;if(!setGoal(n,beds[i].approach,'toClinic')){n.stage='waitingCare';n.bed=null;n.timer=3}}
function workAvailable(e){return e.health==='正常'}
function combatActors(){return [...staffActors.entries(),...fixedActors.entries()].map(([id,n])=>({id,n,e:n.profile||S.staff.find(v=>v.id===id)})).filter(v=>v.e&&workAvailable(v.e)&&v.n.stage!=='shower'&&v.n.a.root.visible)}
function updateFixedCare(n,dt){
 const e=n.profile,a=n.a,p=a.root.position;
 if(n.stage==='fallen'){n.timer-=dt;pose(a,'fallen',dt);if(n.timer<=0)healthBed(e,n);return}
 if(n.stage==='waitingCare'){n.timer-=dt;pose(a,'fallen',dt);if(S.play>=e.recoverAt){n.hp=e.hp=100;e.health='正常';n.stage='returnCare';n.bed=null;n.exit=nodes[nearestNode(n.seat.x+.72,n.seat.z)];n.path=n.exit?route(p.x,p.z,n.exit.x,n.exit.z):[]}else if(n.timer<=0)healthBed(e,n);return}
 if(n.stage==='toClinic'){if(n.path.length){const t=n.path[0],dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz);if(d<.07)n.path.shift();else{const step=Math.min(d,.75*dt);p.x+=dx/d*step;p.z+=dz/d*step;a.root.rotation.y=Math.atan2(dx,dz)}pose(a,'crawl',dt)}else{const b=beds[n.bed];p.set(b.x,.08,b.z);a.root.rotation.y=b.angle;n.stage='bed';n.timer=10}return}
 if(n.stage==='bed'){pose(a,'bed',dt);n.timer-=dt;if(n.timer<=0){const b=beds[n.bed];p.set(b.approach.x,0,b.approach.z);n.bed=null;n.hp=e.hp=100;e.health='正常';n.stage='returnCare';n.exit=nodes[nearestNode(n.seat.x+.72,n.seat.z)];n.path=n.exit?route(p.x,p.z,n.exit.x,n.exit.z):[];toast(e.name+' 已康复返岗')}return}
 if(n.stage==='returnCare'){if(officeStep(n,dt)){p.set(n.seat.x,0,n.seat.z);a.root.rotation.y=n.seat.angle;n.stage='idle';n.state='type';n.timer=12;n.activity=null;pose(a,'type',dt)}else pose(a,'walk',dt)}
}
const clinicTarget=targets.find(t=>t.type==='clinic');
let playerShower=null, fightClock=0, lastFight=-90, careLeft=S.downed?Math.max(0,+S.playerCare||0):0;
function speak(n,text,seconds=4){n.speech=text;n.speechUntil=S.play+seconds}
function freeShower(){return showers.find(t=>t!==playerShower&&![...staffActors.values()].some(n=>n.shower===t&&['toShower','shower'].includes(n.stage)))}
function startShower(t){if(S.downed||!canAct()||riding)return;if(!t||[...staffActors.values()].some(n=>n.shower===t&&['toShower','shower'].includes(n.stage))){toast('该淋浴间正在使用，请换一间');return}stopAutomatic();guided=null;playerShower=t;action='shower';actionTime=5;toast('淋浴清洁中 · 5 秒');}
function playerKnockdown(){if(S.downed)return;S.weapon=0;arsenal.show(0);S.hp=0;S.downed=true;S.playerCare=0;careLeft=0;action='';actionTime=0;playerShower=null;resting=recovering=riding=false;stopAutomatic();guided=null;holdPack=null;toast('你被击倒了！可爬行或点一键救治',true);save()}
function playerClinic(){if(careLeft>0)return;if(!S.downed){if(!S.bankrupt)openModal('health');return}stopAutomatic();guided=null;action='';if(!clinicTarget)return;const p=nodes[nearestNode(clinicTarget.x,clinicTarget.z)];if(!p)return;player.root.position.set(p.x,0,p.z);careLeft=8;S.playerCare=8;toast('已送医 · 8 秒恢复，医疗费 $10');cost(1000);save()}
function punch(){if(!canAct()||riding||S.downed||!$('modal').hidden)return;stopAutomatic();guided=null;const p=player.root.position;
 const closest=[...staffActors.entries()].filter(([id,n])=>S.staff.some(e=>e.id===id&&workAvailable(e))&&n.stage!=='shower'&&Math.hypot(n.a.root.position.x-p.x,n.a.root.position.z-p.z)<1.45).sort((a,b)=>Math.hypot(a[1].a.root.position.x-p.x,a[1].a.root.position.z-p.z)-Math.hypot(b[1].a.root.position.x-p.x,b[1].a.root.position.z-p.z))[0];
 action='punch';actionTime=.52;S.energy=Math.max(0,S.energy-2);
 if(!closest)return;const [id,n]=closest,e=S.staff.find(v=>v.id===id);const q=n.a.root.position;
 player.root.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);n.a.root.rotation.y=Math.atan2(p.x-q.x,p.z-q.z);releaseStaff(n);n.hp=hitPoints(n.hp??100,25);e.hp=n.hp;e.mood=Math.max(0,e.mood-12);S.fights++;
 if(n.hp<=0){reportHealth(e,n,['冲突受伤 · 击倒',45,1800]);speak(n,'我需要去医务室！')}
 else{n.stage='fight';n.timer=1.1;speak(n,'你看什么看？别动手！');S.hp=hitPoints(S.hp,10+Math.floor(Math.random()*13));if(S.hp===0)playerKnockdown();else toast('冲突！员工停工反击，生命 '+S.hp+'%');save()}
}
let lastShot=-100,hitUntil=0;
function firstPerson(){return S.weapon>0&&!S.downed&&!resting&&!recovering&&!riding&&!automatic&&!['pack','fullpack','massage','shower','jump','roll'].includes(action)&&!tour.active}
function cycleWeapon(){if(S.downed||riding||action)return;const old=S.weapon;S.weapon=(S.weapon+1)%WEAPONS.length;stopAutomatic();guided=null;if(!old&&S.weapon){pitch=0;viewPitch=0}toast('已装备：'+WEAPONS[S.weapon].name+(S.weapon?' · 第一人称':' · 第三人称'));save()}
function fireWeapon(){
 if(S.weapon===0){punch();return}
 if(!canAct()||riding||S.downed||!$('modal').hidden||tour.active)return;
 const spec=WEAPONS[S.weapon];if(S.play-lastShot<spec.delay)return;
 stopAutomatic();guided=null;lastShot=S.play;S.shots++;
 const dir=new T.Vector3(-Math.sin(viewYaw)*Math.cos(viewPitch),-Math.sin(viewPitch),-Math.cos(viewYaw)*Math.cos(viewPitch)).normalize(),p=player.root.position;
 player.root.rotation.y=Math.atan2(dir.x,dir.z);
 const source=new T.Vector3(p.x,1.49,p.z);
 const actors=combatActors().map(({id,n,e})=>({id,n,e,position:n.a.root.position,height:n.stage==='rest'||(n.fixed&&n.state==='type'&&n.stage!=='armed')?1.02:1.15,radius:.48}));
 const result=traceHit(T,source,dir,spec.range,obs,actors,source);
 const muzzle=arsenal.muzzle(S.weapon)||source;arsenal.shot(S.weapon,muzzle,result.point,!!result.hit||result.point.distanceTo(source)<spec.range-.05,true);action=S.weapon===3?'bow':'shoot';actionTime=spec.delay;S.energy=Math.max(0,S.energy-1);tone(S.weapon===3?310:115,.11);
 if(result.hit){const {n,e}=result.hit;releaseStaff(n);n.hp=hitPoints(n.hp??100,spec.damage);e.hp=n.hp;S.hits++;S.fights++;hitUntil=S.play+.22;
  if(n.hp<=0){reportHealth(e,n,['冲突受伤 · 击倒',45,1800]);speak(n,'需要救治！')}
  else{e.mood=Math.max(0,e.mood-8);if(n.stage!=='armed')beginNpcShots(n,'player');speak(n,'别动手！');toast('命中 · '+e.name+' 生命 '+n.hp+'%')}
 }else toast('射击 · 未命中');
 save()
}
function beginNpcShots(n,target){
 releaseStaff(n);n.armed??=attachNpcWeapon(T,world,n.a);n.armedKind=1+(Math.floor(Math.random()*3));n.armed.show(n.armedKind);n.armedTarget=target;n.stage='armed';n.armedShots=3;n.armedCooldown=.8;n.timer=5;n.shotPose=0;
}
function endNpcShots(n){n.armed?.show(0);n.armedTarget=null;n.stage='idle';n.shotPose=0;if(n.fixed){n.state='type';n.activity=null;n.exit=nodes[nearestNode(n.seat.x+.72,n.seat.z)];n.path=n.exit?route(n.a.root.position.x,n.a.root.position.z,n.exit.x,n.exit.z):[];n.stage='returnCare';n.timer=8}}
function npcShots(e,n,dt){
 const a=n.a;n.timer-=dt;n.armedCooldown-=dt;n.shotPose=Math.max(0,n.shotPose-dt);
 const other=n.armedTarget==='player'?null:staffActors.get(n.armedTarget),otherE=other?S.staff.find(v=>v.id===n.armedTarget):null;
 const dest=n.armedTarget==='player'?(!S.downed?player.root.position:null):other&&otherE&&workAvailable(otherE)?other.a.root.position:null;
 if(!dest||n.timer<=0||n.armedShots<=0&&n.shotPose<=0){endNpcShots(n);pose(a,'idle',dt);return}
 const p=a.root.position,dx=dest.x-p.x,dz=dest.z-p.z,d=Math.hypot(dx,dz);if(d>8){endNpcShots(n);pose(a,'idle',dt);return}
 a.root.rotation.y=Math.atan2(dx,dz);
 if(n.armedCooldown<=0&&n.armedShots>0){
  const origin=new T.Vector3(p.x,1.24,p.z),aim=new T.Vector3(dest.x,1.16,dest.z),dir=aim.sub(origin).normalize();
  const target={position:dest,height:1.16,radius:.45},spec=WEAPONS[n.armedKind];
  const r=traceHit(T,origin,dir,Math.min(8,spec.range),obs,[target],origin);
  n.armedShots--;n.armedCooldown=.9+Math.random()*.5;n.shotPose=.22;
  const flash=origin.clone().addScaledVector(dir,.34);arsenal.shot(n.armedKind,flash,r.point,!!r.hit||r.point.distanceTo(origin)<Math.min(8,spec.range)-.05,false);
  if(d<7)tone(n.armedKind===3?300:125,.07);
  if(r.hit){
   const damage=12+Math.floor(Math.random()*9);
   if(n.armedTarget==='player'){S.hp=hitPoints(S.hp,damage);playerHitUntil=S.play+.28;if(!S.hp)playerKnockdown();else toast(e.name+' 反击 · 生命 '+S.hp+'%')}
   else if(other&&otherE){other.hp=hitPoints(other.hp??100,damage);otherE.hp=other.hp;if(other.hp<=0){reportHealth(otherE,other,['冲突受伤 · 击倒',45,1800]);endNpcShots(n)}}
   save()
  }
 }
 pose(a,n.armedKind===3?'bow':n.shotPose>0?'shoot':'aim',dt);
}
let playerHitUntil=0;
function workplaceConflict(dt){
 fightClock+=dt;if(fightClock<8||S.play-lastFight<24)return;fightClock=0;
 const crewNow=[...staffActors.entries()].filter(([id,n])=>S.staff.some(e=>e.id===id&&workAvailable(e))&&['pack','toPack','pick','toZone','patrol'].includes(n.stage));
 for(let i=0;i<crewNow.length;i++)for(let j=i+1;j<crewNow.length;j++){const [id,a]=crewNow[i],[id2,b]=crewNow[j];const pa=a.a.root.position,pb=b.a.root.position;if(Math.hypot(pa.x-pb.x,pa.z-pb.z)>2.1)continue;
 const e=S.staff.find(v=>v.id===id),g=S.staff.find(v=>v.id===id2);if(Math.random()>=conflictChance(e,g,S.safety))continue;
 lastFight=S.play;const lines=ARGUMENTS[Math.floor(Math.random()*ARGUMENTS.length)];releaseStaff(a);releaseStaff(b);
 a.a.root.rotation.y=Math.atan2(pb.x-pa.x,pb.z-pa.z);b.a.root.rotation.y=Math.atan2(pa.x-pb.x,pa.z-pb.z);
 for(const [n,line] of [[a,lines[0]],[b,lines[1]]]){n.stage='argue';n.timer=3.5;n.conflictUntil=S.play+5;speak(n,line,4.5)}
 a.opponent=id2;b.opponent=id;toast(e.name+' 和 '+g.name+' 发生争吵');return
 }
}
function resolveArgument(e,n){const other=staffActors.get(n.opponent),g=S.staff.find(v=>v.id===n.opponent);n.stage='idle';if(!other||!g||other.stage!=='argue')return;
 if(Math.random()<Math.min(.65,.18+(100-e.mood+100-g.mood)/400)){if(Math.random()<.22){beginNpcShots(n,n.opponent);beginNpcShots(other,other.opponent);S.fights++;speak(n,'冲突升级！');speak(other,'停止！');save();return}n.stage=other.stage='fight';n.timer=other.timer=1.8;S.fights++;speak(n,'不服打一下？');speak(other,'别冲动！');n.hp=hitPoints(n.hp??100,30+Math.floor(Math.random()*25));other.hp=hitPoints(other.hp??100,30+Math.floor(Math.random()*25));if(n.hp<=0||Math.random()<.20){n.hp=100;reportHealth(e,n,['冲突受伤 · 击倒',45,1800])}if(other.hp<=0||Math.random()<.20){other.hp=100;reportHealth(g,other,['冲突受伤 · 击倒',45,1800])}}
 else {other.stage='idle';e.mood=Math.max(0,e.mood-5);g.mood=Math.max(0,g.mood-5);speak(n,'算了，先干活。');speak(other,'各忙各的。')}
 save()
}
function updateStaff(dt){
 for(const e of [...S.staff.slice(0,12)]){
  const n=staffActors.get(e.id)||staffSpawn(e),a=n.a;let mode='idle';hygieneEffects(a,e.hygiene,S.play*1000);if(n.stage!=='armed')n.armed?.show(0);
  if(e.health==='过劳猝死'){if(n.stage!=='fallen'){n.stage='fallen';n.timer=2}n.timer-=dt;pose(a,'fallen',dt);if(n.timer<=0){scene.remove(a.root);staffActors.delete(e.id);S.staff=S.staff.filter(v=>v.id!==e.id);save()}continue}
  if(e.health!=='正常'){
   n.armed?.show(0);
   if(!['fallen','toClinic','bed','waitingCare'].includes(n.stage)){releaseStaff(n);n.stage='fallen';n.timer=1}
   if(n.stage==='fallen'){n.timer-=dt;pose(a,'fallen',dt);if(n.timer<=0)healthBed(e,n);continue}
   if(n.stage==='waitingCare'){n.timer-=dt;pose(a,e.health==='冲突受伤 · 击倒'?'fallen':'idle',dt);if(S.play>=e.recoverAt){e.health='正常';n.hp=e.hp=100;e.energy=90;n.stage='idle';n.bed=null;save()}else if(n.timer<=0)healthBed(e,n);continue}
   if(n.stage==='bed'){pose(a,'bed',dt);if(S.play>=e.recoverAt){e.health='正常';n.hp=e.hp=100;e.energy=95;e.mood=Math.max(65,e.mood);a.root.position.set(beds[n.bed].approach.x,0,beds[n.bed].approach.z);n.stage='idle';n.bed=null;toast(e.name+' 已康复返岗');save()}continue}
  }
  if(n.stage==='toClinic'&&!n.path.length){const bed=beds[n.bed];a.root.position.set(bed.x,.08,bed.z);a.root.rotation.y=bed.angle;n.stage='bed';pose(a,'bed',dt);continue}
  if(S.bankrupt||(S.broken&&e.health==='正常')){n.armed?.show(0);if(n.stage==='armed')endNpcShots(n);pose(a,'idle',dt);continue}
  if(n.stage==='armed'){npcShots(e,n,dt);continue}
  if(n.stage==='argue'){n.timer-=dt;pose(a,'argue',dt);if(n.timer<=0)resolveArgument(e,n);continue}
  if(n.stage==='fight'){n.timer-=dt;pose(a,'punch',dt);if(n.timer<=0){n.stage='idle';e.mood=Math.max(0,e.mood-6)}continue}
  if(n.stage==='shower'){n.timer-=dt;a.root.visible=false;if(n.timer<=0){a.root.visible=true;e.hygiene=100;e.mood=Math.min(100,e.mood+18);n.shower=null;n.stage='idle';save()}continue}
  if(n.stage==='toShower'&&!n.path.length){n.stage='shower';n.timer=5;continue}
  if(n.stage==='idle'){
   if(e.hygiene<23&&freeShower()){const t=freeShower();if(setGoal(n,t,'toShower'))n.shower=t}
   else if(e.energy<20||e.mood<20){n.timer=4;n.stage='rest'}
   else if(unreserved()>0&&S.demand>=1){
    const valid=SKUS.filter(k=>surplus(S,k)>0),idx=(e.id+e.packed)%valid.length;n.sku=valid[idx];
    const rack=staffPickSpots.find(t=>t.sku===n.sku),goals=[rack,{x:bay.x+((e.id%3)-1)*.61,z:bay.z-.48*(Math.floor(e.id/3)%4)}].filter(Boolean);
    for(const t of goals){n.sku=valid[idx];if(setGoal(n,t,'toZone')){S.inventory[n.sku]--;S.demand--;n.reserved=true;break}}
   }else{n.patrolClock+=dt;if(n.patrolClock>7+e.id%5){n.patrolClock=0;setGoal(n,[{x:-5.45,z:1.8},{x:-5.5,z:6.7},{x:3.9,z:2.5}][(e.id+Math.floor(S.play/9))%3],'patrol')}}
  }else if(n.path.length){
   const t=n.path[0],dx=t.x-a.root.position.x,dz=t.z-a.root.position.z,d=Math.hypot(dx,dz);
   if(d<.08)n.path.shift();else{
    const speed=(1.8+e.skill*.17)*(e.role==='拣货优先'?1.2:1)*(S.equip.ai?1.2:1)*(e.health!=='正常'?.32:[1,1.12,.94,.73,1.14,.96,.83,.75,.9,.83][e.gait]);
    const step=Math.min(d,speed*dt);a.root.position.x+=dx/d*step;a.root.position.z+=dz/d*step;
    const face=Math.atan2(dx,dz),delta=face-a.root.rotation.y;a.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*13);
    mode=e.health==='冲突受伤 · 击倒'?'crawl':'walk';if(e.health==='正常'&&n.reserved)e.energy=Math.max(0,e.energy-dt*.16)
   }
  }else if(n.stage==='patrol')n.stage='idle';
  else if(n.stage==='toZone'){n.stage='pick';n.timer=.9;mode='pick'}
  else if(n.stage==='pick'){mode='pick';n.timer-=dt;if(n.timer<=0){a.carry.visible=true;const preferred=(e.id+e.packed)%staffPackSpots.length;for(let j=0;j<staffPackSpots.length;j++){const spot=staffPackSpots[(preferred+j)%staffPackSpots.length];const occupied=[...staffActors.values()].some(v=>v!==n&&v.packSpot===spot&&['toPack','pack'].includes(v.stage));if(!occupied||j===staffPackSpots.length-1){n.packSpot=spot;setGoal(n,spot,'toPack');break}}}}
  else if(n.stage==='toPack'){n.stage='pack';a.carry.visible=false;n.timer=(2/(1+e.skill*.12))/(S.equip.bench?1.35:1)/(e.role==='打包优先'?1.25:1);a.root.rotation.y=n.packSpot?.angle??Math.PI/2}
  else if(n.stage==='pack'){mode='pack';n.timer-=dt;if(n.timer<=0){if(n.reserved){credit(100);cost(e.elder?22:18);S.auto++;e.packed++;e.hygiene=dirtyAfterPack(e.hygiene);e.energy=Math.max(0,e.energy-3);e.mood=Math.max(0,e.mood-.35);e.workload++;if(action==='massage')S.relax++;n.reserved=false}a.carry.visible=false;n.stage='idle';n.sku=null;n.packSpot=null;const injury=(!S.safety||Math.random()<.25)?injuryRisk(e):null;if(injury)reportHealth(e,n,injury)}}
  else if(n.stage==='rest'){mode='sit';n.timer-=dt;e.energy=Math.min(100,e.energy+dt*20);e.mood=Math.min(100,e.mood+dt*10);e.workload=Math.max(0,e.workload-dt*2);if(n.timer<=0)n.stage='idle'}
  if(e.health==='正常'&&n.reserved&&mode==='walk'){n.injuryClock+=dt;if(n.injuryClock>25){n.injuryClock=0;const injury=(!S.safety||Math.random()<.25)?injuryRisk(e):null;if(injury)reportHealth(e,n,injury)}}
  if(n.stage!=='shower')a.root.visible=true;pose(a,n.stage==='fallen'?'fallen':mode,dt)
 }
}

function proximity() {
  let pos = player.root.position,
    best = null,
    d = 1.20;
  if (inFullPackingArea(pos)) return fullTarget;
  if (inPackingArea(pos)) return packTarget;
  for (const t of targets) {
    if (t === packTarget) continue;
    let k = Math.hypot(pos.x - t.x, pos.z - t.z);
    if (k < d) {
      best = t;
      d = k
    }
  }
  return best
}

function inFullPackingArea(p){return Math.abs(p.x-fullTarget.x)<2.3&&Math.abs(p.z-fullTarget.z)<.48}
function fullSize(){return Math.max(30,Math.min(200,Math.floor(S.fullNext||60)))}
function fullPack(){
 if(!canAct()||riding||!$('modal').hidden||!inFullPackingArea(player.root.position))return;
 const n=fullSize();if(S.energy<8){holdPack=null;toast('体力不足，先恢复体力');return}
 if(unreserved()<n){holdPack=null;toast('全托单需要 '+n+' 件，当前可用 '+unreserved()+' 件，请先生产');return}
 stopAutomatic();guided=null;const allocation={};let left=n;for(const k of SKUS){const q=Math.min(left,surplus(S,k));if(q){allocation[k]=q;left-=q}if(!left)break}if(left)return;
 for(const [k,q] of Object.entries(allocation))S.inventory[k]-=q;
 credit(n*35);S.fullPacked+=n;S.fullOrders++;S.energy=clamp(S.energy-8-n*.035,0,100);S.hygiene=dirtyAfterPack(S.hygiene,3);
 S.fullNext=[30,50,80,100,150,200][Math.floor(Math.random()*6)];player.root.rotation.y=0;action='fullpack';actionTime=packDuration=3+Math.min(3,n/80);holdPack=null;coins(n*35);toast('全托批量完成 '+n+' 包 · 收入 '+money(n*35),true);save();uiTick=1;
}
function canAct() {
  return !S.bankrupt && !S.downed && !action && !resting && !recovering
}

function use() {
  if (!canAct()) return;
  if (riding) {
    riding = false;
    toast('已下车');
    return
  }
  const t = proximity();
  if (!t) {
    toast('靠近打包台、办公室或设备再互动');
    return
  }
  if (t.type === 'pack') pack();
  else if(t.type==='fullpack')fullPack();
  else if (t.type === 'hire') {
    hireOffice = t.office;
    openModal('hire')
  } else if (t.type === 'office') openModal('overview');
  else if (t.type === 'upgrade') openModal('stock');
  else if (t.type === 'shipping') openModal('trade');
  else if (t.type === 'food') food();
  else if (t.type === 'lounge') rest();
  else if(t.type==='clinic')openModal('health');
  else if(t.type==='shower')startShower(t);
  else if (t.type === 'vehicle') {
    if (!S.equip.fork && !S.equip.car) {
      openModal('equipment');
      return
    }
    riding = !riding;
    toast(riding ? '驾驶模式 · 摇杆控制' : '已下车')
  }
}

const finishedBags = new T.Group();
scene.add(finishedBags);
finishedBags.position.set(-1.818, .82, -7.492);
for (let i = 0; i < 8; i++) {
  const a = mesh(packet, M.purple, 0, .035 + i * .069, 0, .412, .075, .269, finishedBags, (i % 3 - 1) * .08);
  a.visible = false;
  const l = mesh(cube, M.paper, .10, .07 + i * .069, .07, .11, .004, .075, finishedBags);
  l.visible = false
}

function updateFinishedBags() {
  let n = (S.manual + S.auto) % 8;
  finishedBags.children.forEach((a, i) => a.visible = i < n * 2)
}

function pack() {
  const p = player.root.position;
  if(inFullPackingArea(p)){fullPack();return}
  if (!inPackingArea(p) || !canAct() || riding || !$('modal').hidden) return;
  if (S.energy < 2) {
    holdPack = null;
    toast('体力不足，先按摩或休息');
    return
  }
  const o = S.order;
  if (!packOne(o)) {
    holdPack = null;
    toast('到仓库后会自动拣货');
    return
  }
  guided = null;
  player.root.rotation.y = Math.atan2(-2.25 - p.x, packTarget.z - p.z);
  if (!packingView) {
    yaw = nearestAngle(viewYaw, player.root.rotation.y - Math.PI + .65);
    pitch = .25;
    packingView = true;
  }
  credit(100);
  S.manual++;S.hygiene=dirtyAfterPack(S.hygiene);
  S.energy = clamp(S.energy - 1.4, 0, 100);
  action = 'pack';
  actionTime = packDuration = packTime(S);
  uiTick = 1;
  coins(100);
  if (!sum(o.ready)) holdPack = null;
  if (Object.keys(o.need).every(k => o.packed[k] >= o.need[k])) {
    S.orders++;
    makeOrder();
    toast(automatic ? '完成第 ' + S.orders + ' 单，继续下一单' : '订单完成！新订单已生成')
  }
  milestones();
  save()
}

function moveAction(k, d) {
  if (!canAct() || riding) return;
  if (k === 'jump') {
    S.jumps++;
    S.energy = clamp(S.energy - 2, 0, 100)
  }
  if (k === 'roll') {
    S.rolls++;
    S.energy = clamp(S.energy - 3, 0, 100)
  }
  action = k;
  actionTime = d;
  milestones()
}

function massage() {
  if (!canAct()) return;
  action = 'massage';
  actionTime = 2.4;
  S.massages++;
  toast('按摩锤上线 · 恢复体力');
  milestones()
}

function food() {
  if(S.downed)return;
  if (S.cash < 200) {
    toast('咖啡和盒饭需要 $2');
    return
  }
  cost(200);
  S.energy = Math.min(100, S.energy + 65);
  toast('补能成功 · 体力 +65');
  save()
}

function rest() {
  if(S.downed)return;
  holdPack = null;
  guided = null;
  if (resting) {
    resting = false;
    toast('休息结束');
    return
  }
  if (action) return;
  resting = true;
  riding = false;
  toast('休息恢复体力，再按一次起身')
}

function wealth() {
  return WEALTH.filter(r => S.gross - S.expense >= r[0]).at(-1)?.[1] || WEALTH[0][1]
}

function hirePrice() {
  return 3000 + Math.max(0, S.staff.length) * 1400
}

function capacity() {
  return 6 + S.expansion * 6
}

function hire() {
  const p = hirePrice();
  if (S.staff.length >= capacity() || S.cash < p) {
    toast('资金或工位不足');
    return
  }
  cost(p);
  const id = S.nextId++;
  S.staff.push({
    id,
    name: (hireOffice === 2 ? '老师傅' : '员工') + ' ' + String(id).padStart(2, '0'),
    elder: hireOffice === 2,
    skill: 1,
    energy: 100,
    mood: 90,
    loyalty: 85,
    role: '综合',
    packed: 0
  });
  staffProfile(S.staff.at(-1));S.hired++;
  if (S.staff.length <= 12) staffSpawn(S.staff.at(-1));
  milestones();
  save();
  renderModal();
  toast('招聘成功！员工开始自动工作', true)
}

function fire(id) {
  let n = staffActors.get(id);
  if (n) {
    if (n.reserved) {
      S.inventory[n.sku]++;
      S.demand++
    }
    scene.remove(n.a.root);
    staffActors.delete(id)
  }
  S.staff = S.staff.filter(e => e.id !== id);
  save();
  renderModal()
}

function expansionPrice() {
  return Math.round(10000 * Math.pow(1.8, S.expansion))
}

function expand() {
  const p = expansionPrice();
  if (S.cash < p) return;
  cost(p);
  S.expansion++;
  toast('扩张成功 · 工位 +6，订单容量提高', true);
  save();
  renderModal()
}

function buy(k) {
  let d = EQUIP.find(e => e[0] === k);
  if (!d || S.equip[k] || S.cash < d[2]) return;
  cost(d[2]);
  S.equip[k] = true;
  addVisual(k);
  save();
  renderModal();
  toast('设备已安装 · ' + d[1], true)
}

function beginProduction(k, onCredit) {
  const batch = startBatch(S, k, Date.now(), onCredit);
  if (!batch) return;
  save();
  renderModal();
  ui();
  toast(k + ' 开工 · ' + countdown(batch,Date.now()) + ' 后入库 ' + batch.qty + ' 件');
}

let lastClock = -1;
function productionTick(now) {
  // Unlike the simulation clock, real deadlines continue in the map and menus.
  const finish = nextFinish(S);
  if (finish === Infinity) return;
  if (finish <= now) {
    const completed = completeBatches(S,now);
    save();
    ui();
    if (!$('modal').hidden) renderModal();
    toast(completed.map(b=>b.k+' × '+b.qty).join('、') + ' 已入库',true);
    tone(792,.16);
  } else if (now-lastClock >= 200 || now < lastClock) {
    lastClock = now;
    if (!$('modal').hidden) {
      ui(now);
      if (modalTab === 'stock') updateClocks(S,now);
    }
  }
}

function sendShipment() {
  if (!S.equip.overseas || S.cash < 6000 || unreserved() < 60) return;
  cost(6000);
  for (let i = 0; i < 60; i++) S.inventory[availableSKU()]--;
  S.shipments.push({
    at: S.play + 90 + (S.event === '货代延误' ? 60 : 0),
    n: 60
  });
  save();
  renderModal();
  toast('海外仓发货60件，预计90秒后结算')
}

function eventNow(){if(S.pendingEvent||S.bankrupt)return;S.pendingEvent=makeEvent(S);toast('新经营事件 · '+S.pendingEvent.name+' · 点击右侧处理',true);save();openModal('events')}
function chooseEvent(i){if(!S.pendingEvent)return;const r=outcome(S.pendingEvent,i);if(!r)return;S.pendingEvent=null;S.event=r.name;S.eventFactor=r.factor;S.eventUntil=S.play+60;if(r.name==='设备故障')S.broken=r.broken;if(r.delta>=0)credit(r.delta);else cost(-r.delta);S.eventLog.unshift({...r,day:S.day});S.eventLog=S.eventLog.slice(0,35);if(S.cash<0)S.bankrupt=true;save();renderModal();toast(r.reason+' · '+(r.delta>=0?'+':'-')+money(Math.abs(r.delta)),true)}

function tick(dt) {
  if (S.bankrupt) return;
  S.play += dt;
  updateStaff(dt);workplaceConflict(dt);
  demandTick += dt;
  eventTick += dt;
  machineTick += dt;
  robotTick += dt;
  virtualTick += dt;
  payTick += dt;
  if (demandTick >= 3) {
    demandTick -= 3;
    S.demand = Math.min(250 + S.expansion * 300, S.demand + Math.max(1, Math.round((2 + S.platform * 2 + (S.equip.ai ? 2
      : 0)) * S.eventFactor)))
  }
  if (eventTick >= 95) {
    eventTick = 0;
    eventNow()
  }
  if (S.eventUntil && S.play >= S.eventUntil) {
    S.event = '正常运营';
    S.eventFactor = 1;
    S.eventUntil = 0
  }
  if (machineTick >= 12) {
    machineTick = 0;
    if (S.equip.machine) autoBatch(3, 8)
  }
  if (robotTick >= 15) {
    robotTick = 0;
    if (S.equip.robot) autoBatch(4, 7)
  }
  if (virtualTick >= 30) {
    virtualTick = 0;
    if (S.staff.length > 12) autoBatch(S.staff.slice(12).filter(workAvailable).length,20)
  }
  if (payTick >= 60) {
    payTick = 0;
    S.day++;
    if (S.staff.length || S.equip.machine || S.expansion) cost(100 + S.staff.length * 15 + S.expansion * 50);
    if (S.cash < 0) {
      S.bankrupt = true;
      toast('资金链断裂 · 工厂暂停经营', true);
      openModal('overview')
    }
  }
  for (let i = S.shipments.length - 1; i >= 0; i--) {
    let sh = S.shipments[i];
    if (sh.at <= S.play) {
      credit(sh.n * 245);
      S.exports += sh.n;
      S.shipments.splice(i, 1);
      toast('海外仓到货销售 ' + money(sh.n * 245), true)
    }
  }
  milestones()
}
const CATS = [
  ['quests', '主线任务'],
  ['tutorial', '新手教程'],
  ['overview', '经营总览'],
  ['hire', '招聘'],
  ['staff', '员工'], ['events','经营事件'], ['health','医务室'],
  ['equipment', '设备'],
  ['stock', '库存生产'],
  ['trade', '跨境物流'],
  ['ach', '成就'],
  ['map', '地图'],
  ['settings', '设置']
];

function btn(text, cmd, disabled = false, cls = '') {
  return '<button ' + (disabled ? 'disabled ' : '') + 'class="' + cls + '" data-cmd="' + cmd + '">' + text + '</button>'
}

function card(title, desc, button = '') {
  return '<div class="card row"><div><h4>' + title + '</h4><div class="muted">' + desc + '</div></div>' + button +
    '</div>'
}

let returnToReport = false;
const tour = createTour(T,$,scene,()=>{
  ui();
  frame(0,performance.now());
  if (returnToReport) {
    returnToReport = false;
    openModal('away');
  }
});
function openModal(tab) {
  if (tour.active) tour.close();
  const resume = automatic && (tab === 'stock' || tab === 'away');
  cancelInput();
  automatic = resume;
  dismissIntro();
  modalTab = tab;
  $('body').scrollTop = 0;
  $('modal').hidden = false;
  renderModal()
}

function renderModal() {
  checkGoals();
  const t = modalTab;
  $('modalTitle').textContent = t === 'away' ? '离线结算' : CATS.find(x => x[0] === t)?.[1] || '经营中心';
  $('tabs').innerHTML = CATS.map(([k, n]) => '<button data-tab="' + k + '" class="' + (t === k ? 'sel' : '') + '">' + n
    + '</button>').join('');
  let b = '';
  if (t === 'quests' || t === 'tutorial') b = book(S,btn,card,t);
  else if (t === 'away') b = awayPanel(S,awayReport,btn);
  else if (t === 'overview') {
    b = '<div class="grid">' + [
        ['现金', money(S.cash)],
        ['累计收入', money(S.gross)],
        ['运营费用', money(S.expense)],
        ['净经营收益', money(S.gross - S.expense)],
        ['角色打包', S.manual + ' 件'],
        ['全托批量打包', S.fullPacked+' 件 / '+S.fullOrders+' 批'],
        ['员工与设备打包', S.auto + ' 件'],
        ['财富称号', wealth()],
        ['经营日', S.day],
        ['待处理自动订单', Math.floor(S.demand)],
        ['总库存', stock() + ' 件']
      ].map(([k, v]) => '<div class="metric"><span class="muted">' + k + '</span><br><b>' + v + '</b></div>').join('') +
      '</div><p>经营行情：' + S.event + ' · 员工 ' + S.staff.length + '/' + capacity() + ' · 手工每件 $1</p>';
    b += card('离线挂机', '离开游戏后继续拣货、打包，回来结算。可在设置里单独允许离线自动开工。',btn(S.offline ? '关闭挂机' : '开启挂机','offline'));
    b += card('扩张工厂 · ' + S.expansion + ' 级', '增加6个模拟工位、订单容量；12名员工以外采用后台统计。', btn('扩张 ' + money(expansionPrice()), 'expand', S.cash < expansionPrice()));
    if (S.broken) b += card('设备故障', '维修后员工及机器恢复', btn('维修 $15', 'repair', S.cash < 1500));
    if (S.bankrupt) b += card('工厂破产', '选择小额救助恢复运营，或重启工厂（成就及累计记录保留）', btn('救助 $50', 'rescue') + btn('重启', 'restart',
      false, 'danger'));
    if (S.loan) b += card('救助欠款', money(S.loan), btn('还清', 'repay', S.cash < S.loan))
  } else if (t === 'hire') {
    let here = proximity();
    let atOffice = here?.type === 'hire';
    if (atOffice) hireOffice = here.office;
    b = card('1 号雇佣台 · 普通员工', '4 个工位 · 每包工资 $0.18',
      btn(atOffice && here.office===1 ? '已到达' : '带我去','route:1',atOffice && here.office===1)) +
      card('2 号雇佣台 · 全托打包区', '长桌批量作业 · 保留老师傅招聘 · 每包工资 $0.22',
      btn(atOffice && here.office===2 ? '已到达' : '带我去','route:2',atOffice && here.office===2));
    b += card('当前招聘：' + (hireOffice === 1 ? '普通员工' : '老师傅'), '当前 ' + S.staff.length + '/' + capacity() +
      ' 人；员工在仓库自动拣货，随后直接打包。', btn('雇佣 ' + money(hirePrice()), 'hire', !atOffice || S.staff.length >= capacity() || S
        .cash < hirePrice() || S.bankrupt));
    b+=card('全托批量打包','每批 30–200 件 · 每件 $0.35 · 已完成 '+S.fullPacked+' 包',btn('前往全托','route:full'));
    if (!atOffice) b += '<p>工作室出门右转 90°，沿右侧玻璃墙先到 1 号雇佣台，再到 2 号。</p>';
    if (S.staff.length >= capacity()) b += card('工位已满','扩厂后多 6 个工位。',btn('去扩厂','go:overview'));
    if (S.cash < hirePrice()) b += '<p>当前现金 ' + money(S.cash) + '，还差 ' + money(hirePrice()-S.cash) + '。</p>';
    for (const win of unclaimed(S)) b += card('✓ ' + win.name, '奖金 $' + win.cash/100 + ' · ' + win.xp + ' 经验', btn('领取奖励','claim:'+win.id,false,'prize'));
  } else if(t==='events'){
    const e=eventData(S.pendingEvent);if(e){b=card(e[0],e[1]+' · 本事件处理后结算一次');for(let i=0;i<e[2].length;i++){const a=e[2][i];b+=card(a[0],'成功概率 '+Math.round(a[1]*100)+'% ｜成功 '+(a[2]>=0?'+':'-')+money(Math.abs(a[2]))+' ｜失败 '+(a[3]>=0?'+':'-')+money(Math.abs(a[3])),btn('选择','event:'+i))}}else b='<p>目前没有待处理事件，下一次经营事件会自动弹出。</p>';for(const r of S.eventLog)b+=card('第 '+r.day+' 天 · '+r.name+' / '+r.choice,(r.ok?'成功':'失败')+' ｜'+(r.delta>=0?'+':'-')+money(Math.abs(r.delta))+' ｜'+r.reason);
  } else if(t==='health'){
    b=card('个人状态','生命 '+Math.round(S.hp)+'% ｜清洁 '+Math.round(S.hygiene)+'% ｜冲突 '+S.fights+' 次',btn('前往淋浴','showerRoute'))+card('劳动保护','医务室有3个床位；购买劳动保护可降低事故概率。事故及过劳会产生医疗和善后成本。',btn(S.safety?'已安装':'安装 $50','safety',S.safety||S.cash<5000));b+=card('在岗 / 伤病 / 累计死亡',S.staff.filter(workAvailable).length+' / '+S.staff.filter(e=>!workAvailable(e)).length+' / '+S.deaths);for(const e of S.staff.filter(e=>!workAvailable(e)))b+=card(e.name,e.health+' · '+Math.max(0,Math.ceil(e.recoverAt-S.play))+' 秒');for(const r of S.healthLog)b+=card('第 '+r.day+' 天 · '+r.name,r.condition+' ｜支出 '+money(r.fee));
  } else if (t === 'staff') {
    if (!S.staff.length) b = '<p>还没有员工。攒够 $30 后前往雇佣台。</p>';
    for (const e of S.staff) {
      b += card(e.name + ' · ' + e.role, outfitName(e)+' ｜'+GAITS[e.gait]+' ｜'+e.health+' ｜生命 '+Math.round(staffActors.get(e.id)?.hp??e.hp??100)+'% ｜清洁 '+Math.round(e.hygiene)+'% ｜熟练度 ' + e.skill + ' ｜体力 ' + Math.round(e.energy) + ' ｜心情 ' + Math.round(e
          .mood) + ' ｜忠诚 ' + Math.round(e.loyalty) + ' ｜打包 ' + e.packed, btn('培训 $5', 'train:' + e.id, S.cash < 500) +
        btn('红包 $2', 'gift:' + e.id, S.cash < 200) + btn('调岗', 'role:' + e.id, false, 'alt') + btn('辞退', 'fire:' + e
          .id, false, 'danger'))
    }
  } else if (t === 'equipment')
    for (const [id, n, p, desc] of EQUIP) b += card(n, desc, btn(S.equip[id] ? '已拥有' : money(p), 'buy:' + id, !!S.equip[
      id] || S.cash < p));
  else if (t === 'stock') {
    b = productionPanel(S, SKUS, btn, Date.now());
  } else if (t === 'trade') {
    b = card('跨境店铺 · ' + ['未开店', 'Temu', 'Temu + SHEIN', '多平台经营'][Math.min(3, S.platform)], '增加自动订单来源及经营规模。', btn(S
      .platform >= 3 ? '全部开通' : '开通 ' + money((S.platform + 1) * 10000), 'platform', S.platform >= 3 || S.cash < (S
        .platform + 1) * 10000));
    b += card('美国海外仓', S.equip.overseas ? '每票60件，运输约90秒，收入 $147；运费 $60。' : '购买美国海外仓设备后解锁。', btn('发货 $60', 'ship', !S
      .equip.overseas || S.cash < 6000 || unreserved() < 60));
    for (const sh of S.shipments) b += card('海外在途 ' + sh.n + ' 件', '预计剩余 ' + Math.ceil(sh.at - S.play) + ' 秒');
    b += card('累计海外销量', S.exports + ' 件')
  } else if (t === 'ach') {
    b = '<p>当前称号：' + RANKS[S.rank][1] + ' ｜亲手打包 ' + S.manual + ' 件</p>';
    for (const [n, r, p] of RANKS) b += card(r, n + ' 件 · 奖励 ' + money(p), n <= S.manual ? '✓ 已达成' : '');
    for (const [id, n, d, p] of ACH) b += card(n, d + ' · ' + money(p), S.ach[id] ? '✓ 已解锁' : '未解锁')
  } else if (t === 'map') {
    b = mapPanel(player.root.position,btn);
  } else if (t === 'settings') {
    b = card('离线挂机', '关网页或切到后台后，按离开时长结算。角色每包约 3.5 秒，含走路和休息，升级可加速。员工和设备按批次结算。',btn(S.offline ? '关闭挂机' : '开启挂机','offline'));
    b += card('离线自动生产', '离线挂机时，本单每缺一款花 $6 开工一批。不开启也会完成已经开工的批次。',btn(S.offlineStock ? '停止自动开工' : '允许自动开工','autoStock',!S.offline));
    b += card('任务礼花', '完成任务和领奖时显示彩带。',btn(S.effects ? '关闭礼花' : '开启礼花','effects'));
    b += card('画质 · '+({normal:'普通',high:'高',ultra:'超高'}[S.quality]||'普通'),renderer.software?'兼容渲染：光影简化，无法启用高级GPU特效。':'超高：室内环境反射、动态人物阴影、高清地面反射、材质微细节。卡顿可切回普通。',btn('切换画质','quality'));
    b += card('虚拟装备','装备按钮切换徒手、训练手枪、训练长枪、弓箭，自动切换第一人称。员工在冲突中可能持械反击。射击次数 '+S.shots+' · 命中 '+S.hits);
    b += card('音效', S.sound ? '已开启' : '已关闭', btn('切换', 'sound'));
    b += card('存档', '自动保存至本机浏览器；不跨设备同步。', btn('立即保存', 'save'));
    b += card('新游戏', '清除本机进度并重新开始。', btn('重置', 'reset', false, 'danger'))
  }
  const prize = unclaimed(S)[0];
  $('modalClaim').hidden = !prize || t === 'quests' || t === 'tutorial';
  if (prize) $('modalClaim').textContent = '领取 $' + prize.cash / 100;
  $('body').innerHTML = b;
}
$('tabs').onclick = e => {
  if (e.target.dataset.tab) {
    modalTab = e.target.dataset.tab;
    $('body').scrollTop = 0;
    renderModal()
  }
};
$('modalClaim').onclick = () => receive(unclaimed(S)[0]?.id);
$('close').onclick = () => {
  $('modal').hidden = true;
  ui()
};
$('body').onclick = e => {
  let cmd = e.target.dataset.cmd;
  if (!cmd) return;
  let [c, id] = cmd.split(':');
  if(c==='showerRoute'){const t=freeShower();if(t){$('modal').hidden=true;cancelInput();resting=riding=false;if(distance(player.root.position,t)<1.2)startShower(t);else startRoute(t)}}
  else if(c==='event')chooseEvent(+id);
  else if(c==='safety'&&!S.safety&&S.cash>=5000){cost(5000);S.safety=true;save();renderModal()}
  else if (c === 'claim') receive(id);
  else if (c === 'route') travelTo(id);
  else if (c === 'tour') tour.open(Number(id));
  else if (c === 'go') {
    if (id === 'play' || id === 'auto') {
      $('modal').hidden = true;
      if (id === 'auto' && !automatic) toggleAutomatic();
      ui();
    } else openModal(id);
  } else if (c === 'offline') toggleOffline();
  else if (c === 'autoStock' && S.offline) {
    S.offlineStock = !S.offlineStock;
    save();renderModal();
  } else if (c === 'effects') {
    S.effects = !S.effects;
    save();renderModal();
  } else if (c === 'hire') hire();
  else if (c === 'expand') expand();
  else if (c === 'buy') buy(id);
  else if (c === 'stock' || c === 'advance') beginProduction(id, c === 'advance');
  else if (c === 'ship') sendShipment();
  else if (c === 'platform' && S.platform < 3 && S.cash >= (S.platform + 1) * 10000) {
    cost((S.platform + 1) * 10000);
    S.platform++;
    save();
    renderModal()
  } else if (c === 'repair' && S.cash >= 1500) {
    cost(1500);
    S.broken = false;
    if (S.event === '设备故障') S.event = '正常运营';
    save();
    renderModal()
  } else if (c === 'rescue' && S.bankrupt) {
    const rescue = Math.max(5000, 5000 - S.cash);
    S.cash += rescue;
    S.loan += Math.ceil(rescue * 1.2);
    S.bankrupt = false;
    save();
    renderModal()
  } else if (c === 'repay' && S.cash >= S.loan) {
    cost(S.loan);
    S.loan = 0;
    save();
    renderModal()
  } else if (c === 'restart' && S.bankrupt) {
    S.restarts++;
    S.bankrupt = false;
    S.broken = false;
    S.pendingEvent=null;S.event = '正常运营';
    S.eventUntil = 0;
    S.eventFactor = 1;
    S.cash = 0;S.hp=100;S.downed=false;S.playerCare=0;S.hygiene=100;careLeft=0;
    S.loan = 0;
    for (const e of [...S.staff]) fire(e.id);
    for (const k in upgradesVisual) {
      scene.remove(upgradesVisual[k]);
      delete upgradesVisual[k]
    }
    S.equip = {};
    S.expansion = 0;
    S.platform = 0;
    S.shipments = [];
    S.production = {};
    S.offlineSeconds = 0;
    S.inventory = initialInventory();
    S.demand = 120;
    makeOrder(true);
    milestones();
    save();
    renderModal()
  } else if (['train', 'gift', 'role', 'fire'].includes(c)) {
    let s = S.staff.find(e => e.id === +id);
    if (!s) return;
    if (c === 'fire') {
      if (confirm('辞退 ' + s.name + '？')) fire(s.id)
    } else if (c === 'train' && S.cash >= 500) {
      cost(500);
      s.skill++;
      s.loyalty = Math.min(100, s.loyalty + 3)
    } else if (c === 'gift' && S.cash >= 200) {
      cost(200);
      s.mood = Math.min(100, s.mood + 25);
      s.loyalty = Math.min(100, s.loyalty + 8)
    } else if (c === 'role') {
      s.role = ['综合', '拣货优先', '打包优先'][(['综合', '拣货优先', '打包优先'].indexOf(s.role) + 1) % 3]
    }
    save();
    renderModal()
  } else if (c === 'quality') {
    S.quality=({normal:'high',high:'ultra',ultra:'normal'})[S.quality]||'normal';
    applyQuality();
    save();
    renderModal()
  } else if (c === 'sound') {
    S.sound = !S.sound;
    save();
    renderModal()
  } else if (c === 'save') {
    save();
    toast('已保存')
  } else if (c === 'reset' && confirm('确定清除本机游戏进度？')) {
    discardSave = true;
    localStorage.removeItem(SAVE);
    location.reload()
  }
};

// One route per walk. Neither mode retargets a stationary picker between styles.
let guided = null,
  holdPack = null,
  pickPose = 0,
  lastSku = '';
const nearestAngle = (origin, target) => origin + Math.atan2(Math.sin(target - origin), Math.cos(target - origin));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function dismissIntro() {
  if (!$('intro').hidden) {
    $('intro').hidden = true;
    S.introSeen = true;
  }
}

function toggleOffline() {
  S.offline = !S.offline;
  if (!S.offline) S.offlineStock = false;
  save();
  if (!$('modal').hidden) renderModal();
  ui();
  toast(S.offline ? '已开启离线挂机 · 回到游戏时结算' : '已关闭离线挂机');
}

function travelTo(id) {
  const target = targets.find(t => id==='full'?t.type==='fullpack':id === 'shop' ? t.type === 'upgrade' : t.type === 'hire' && t.office === +id);
  if (!target || S.bankrupt) return;
  $('modal').hidden = true;
  cancelInput();
  resting = riding = false;
  if (distance(player.root.position,target) <= 1.16) {
    if(id==='full'){toast('靠近全托长桌，点击批量打包');return}
    openModal(target.type === 'hire' ? 'hire' : 'stock');
    return;
  }
  startRoute(target);
  ui();
}

function objective() {
  if(inFullPackingArea(player.root.position)&&!guided&&!automatic)return null;
  if (S.bankrupt || S.downed || resting || recovering || riding || ['massage','shower','punch'].includes(action)) return null;
  if (guided?.target.type === 'hire' || guided?.target.type === 'upgrade'||guided?.target.type==='shower'||guided?.target.type==='fullpack') return guided.target;
  const job = nextJob(S, player.root.position);
  if (job === 'warehouse') return bay;
  // An existing walk ends by the parcel. A player anywhere inside the
  // marked area can always start packing immediately, even mid-route.
  if (job === 'station' || (job === 'pack' && guided?.target === packTarget)) return packTarget;
  return null;
}

function startRoute(target) {
  const p = player.root.position;
  const path = route(p.x, p.z, target.x, target.z);
  if (!path.length) {
    if (automatic) stopAutomatic('路线受阻，已停止自动');
    else toast('请往过道挪一步再试');
    return;
  }
  if ((target === packTarget||target===fullTarget) && free(target.x, target.z)) path.push(target);
  guided = {path, target};
  uiTick = 1;
}

function guide() {
  if (guided) {
    guided = null;
    return;
  }
  const target = objective();
  if (target) startRoute(target);
}

function stopAutomatic(message) {
  if (!automatic) return;
  automatic = recovering = false;
  guided = holdPack = null;
  uiTick = 1;
  if (message) toast(message);
}

function toggleAutomatic() {
  if (automatic) {
    stopAutomatic('已切换为手动');
    return;
  }
  if (S.bankrupt || S.downed || !$('modal').hidden) return;
  cancelInput();
  resting = riding = false;
  automatic = true;
  toast('全自动 · 本单缺货自动开工，每批 $6');
}

function advanceAutomatic() {
  if (!automatic) return;
  if (S.bankrupt || S.downed || !$('modal').hidden) return stopAutomatic();
  if (action) return;
  const job = nextJob(S, player.root.position);
  const launched = queueShortage(S,Date.now());
  if (launched.length) {
    save();
    toast(launched.join('、') + ' 自动开工 · 每批 $6');
    uiTick = 1;
  }
  if (job === 'shortage') {
    guided = null;
    if (!missing(S.order).some(k => S.production[k])) {
      stopAutomatic('材料费不足，点「生产」可赊料开工');
    }
    return;
  }
  // A short standing break uses the regular rest rate and never buys food.
  if (S.energy < 3 || (recovering && S.energy < 99.9)) {
    recovering = true;
    guided = null;
    return;
  }
  recovering = false;
  if (guided || job === 'pick') return;
  if (job === 'pack') pack();
  else startRoute(job === 'warehouse' ? bay : packTarget);
}

function waypoint(p) {
  if (!guided) return null;
  if (guided.target !== objective()) {
    guided = null;
    return null
  }
  const path = guided.path;
  while (path.length && distance(p, path[0]) < .05) path.shift();
  if (!path.length) {
    const arrived = guided.target;
    guided = null;
    if(arrived.type==='shower')startShower(arrived);
    if(arrived===fullTarget)toast('已到达全托长桌 · 点击批量打包');
    if (arrived.type === 'hire' || arrived.type === 'upgrade') {
      openModal(arrived.type === 'hire' ? 'hire' : 'stock');
    }
    return null
  }
  return path[0];
}

function cancelInput() {
  stopAutomatic();
  guided = null;
  holdPack = null;
  keys.clear();
  jx = jz = 0;
  jptr = lptr = null;
  $('knob').style.transform = 'translate(-50%,-50%)';
}

function autoPick(dt) {
  const pos = player.root.position;
  const sku = advancePicker(S, pos, dt, !S.downed && !resting && !recovering && !action && $('modal').hidden);
  pickPose = Math.max(0, pickPose - dt);
  if (!inWarehouse(pos)) pickPose = 0;
  if (!sku) return;
  if (guided?.target === bay) guided = null;
  lastSku = sku;
  pickPose = .28;
  const complete = !missing(S.order).length;
  if (complete) {
    toast('已拣齐 ' + sum(S.order.picked) + ' 件，' + (automatic ? '自动前往打包区' : '直接去打包台'));
    tone(880, .14);
  } else tone(366 + sum(S.order.picked) * 21, .045);
  save();
  uiTick = 1;
}

let jx = 0,
  jz = 0,
  jptr = null,
  lptr = null,
  lx = 0,
  ly = 0,
  yaw = 0,
  pitch = .148,
  viewYaw = 0,
  viewPitch = .148,
  camDist = 3.18;
const canvas = renderer.domElement,
  keys = new Set(),
  camTarget = new T.Vector3(),
  camOffset = new T.Vector3();

function joy(e) {
  let b = $('stick').getBoundingClientRect(),
    r = b.width * .32,
    x = (e.clientX - b.left - b.width / 2) / r,
    z = (e.clientY - b.top - b.height / 2) / r,
    n = Math.hypot(x, z);
  if (n > 1) {
    x /= n;
    z /= n
  }
  jx = x;
  jz = z;
  $('knob').style.transform = 'translate(calc(-50% + ' + x * r + 'px),calc(-50% + ' + z * r + 'px))'
}
$('stick').onpointerdown = e => {
  if (jptr !== null) return;
  stopAutomatic();
  guided = null;
  jptr = e.pointerId;
  $('stick').setPointerCapture(jptr);
  joy(e)
};
$('stick').onpointermove = e => {
  if (e.pointerId === jptr) joy(e)
};
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) $('stick').addEventListener(k, e => {
  if (e.pointerId === jptr) {
    jptr = null;
    jx = jz = 0;
    $('knob').style.transform = 'translate(-50%,-50%)'
  }
});
let mouseStart=null;
canvas.onpointerdown = e => {
  if (lptr !== null) return;
  mouseStart=e.pointerType==='mouse'&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()}:null;
  lptr = e.pointerId;
  if (!automatic) guided = null;
  lx = e.clientX;
  ly = e.clientY;
  canvas.setPointerCapture(lptr);
  e.preventDefault()
};
canvas.onpointermove = e => {
  if (e.pointerId !== lptr) return;
  yaw -= (e.clientX - lx) * .007;
  pitch = clamp(pitch + (e.clientY - ly) * .004, -.13, .52);
  lx = e.clientX;
  ly = e.clientY;
  e.preventDefault()
};
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(k, e => {
  if(e.pointerId===lptr){if(k==='pointerup'&&mouseStart?.id===e.pointerId&&Math.hypot(e.clientX-mouseStart.x,e.clientY-mouseStart.y)<6&&performance.now()-mouseStart.t<330)fireWeapon();mouseStart=null;lptr=null}
});
addEventListener('keydown', e => {
  if (tour.active) {
    if (e.code === 'Escape') tour.close();
    if (e.code === 'ArrowLeft') $('tourPrev').onclick();
    if (e.code === 'ArrowRight') $('tourNext').onclick();
    return;
  }
  if (!$('modal').hidden) {
    if (e.code === 'Escape') $('modal').hidden = true;
    return
  }
  dismissIntro();
  keys.add(e.code);
  if (['KeyW','KeyA','KeyS','KeyD','KeyE','KeyF','KeyG','Space'].includes(e.code)) stopAutomatic();
  if (!e.repeat && e.code === 'Space') {
    e.preventDefault();
    moveAction('jump', .68)
  }
  if (!e.repeat && e.code === 'KeyE') use();
  if (!e.repeat && e.code === 'KeyF') pack();
  if (!e.repeat && e.code === 'KeyG') guide();
  if(!e.repeat&&e.code==='KeyQ')cycleWeapon();
});
addEventListener('keyup', e => keys.delete(e.code));
function sleepGame() {
  if (sleeping) return;
  const resume = automatic;
  cancelInput();
  automatic = resume;
  save();
  sleeping = true;
}
function wakeGame() {
  if (!sleeping || document.hidden) return;
  sleeping = false;
  last = performance.now();
  awayReport = settleAway(S, Date.now(), SKUS);
  if (awayReport) {
    milestones();
    if (awayReport.seconds >= 5 || awayReport.packed || awayReport.manufactured) openModal('away');
    else if (!$('modal').hidden) renderModal();
  }
  ui();
  save();
}
addEventListener('blur', () => {
  if (document.hidden) sleepGame();
  else {const resume = automatic; cancelInput(); automatic = resume; save()}
});
addEventListener('pagehide', sleepGame);
addEventListener('pageshow', wakeGame);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sleepGame();
  else wakeGame();
});
document.addEventListener('pointerdown', e => {
  if (!$('intro').hidden && !$('intro').contains(e.target)) dismissIntro();
}, true);
function questAction() {
  const m = currentMission(S);
  if (!m) openModal('quests');
  else if (m.action === 'work') openModal('tutorial');
  else if (m.action === 'hire') travelTo('1');
  else openModal(m.action);
}
for (const [id, fn] of [
    ['quests', () => openModal('quests')],
    ['questAction', questAction],
    ['claim', () => receive(unclaimed(S)[0]?.id)],
    ['offline', toggleOffline],
    ['production', () => openModal('stock')],
    ['firstRoute', () => {dismissIntro();guide()}],
    ['skipIntro', dismissIntro],
    ['management', () => openModal('overview')],
    ['achievements', () => openModal('ach')],
    ['map', () => openModal('map')],
    ['settings', () => openModal('settings')],
    ['view', () => {
      yaw = nearestAngle(viewYaw, player.root.rotation.y + Math.PI);
      pitch = .148
    }],
    ['run', () => {
      running = !running;
      $('run').classList.toggle('active', running)
    }],
    ['jump', () => moveAction('jump', .68)],
    ['roll', () => moveAction('roll', .7)],
    ['massage', massage],
    ['rest', rest],
    ['food', food],
    ['guide', guide],
    ['auto', toggleAutomatic],
    ['interact', use],['punch',fireWeapon],['weapon',cycleWeapon],['rescuePlayer',playerClinic],['showerShortcut',()=>{const t=freeShower();if(!t||S.downed)return;stopAutomatic();resting=riding=false;if(distance(player.root.position,t)<1.2)startShower(t);else startRoute(t)}]
  ]) $(id).addEventListener('pointerdown', e => {
  e.preventDefault();
  if ($(id).disabled) return;
  if (['jump', 'roll', 'massage', 'rest', 'food', 'interact', 'guide'].includes(id)) stopAutomatic();
  fn();
  ui()
});
$('pack').onpointerdown = e => {
  e.preventDefault();
  if ((!inPackingArea(player.root.position)&&!inFullPackingArea(player.root.position)) || $('pack').disabled || holdPack !== null) return;
  stopAutomatic();
  guided = null;
  $('pack').setPointerCapture(e.pointerId);
  holdPack = e.pointerId;
  pack();
  ui();
};
for (const key of ['pointerup', 'pointercancel', 'lostpointercapture'])
  $('pack').addEventListener(key, e => {
    if (holdPack === e.pointerId) holdPack = null
  });

let lastRows = '',
  navPoint = null,
  navPath = [],
  navTarget = null,
  navOrigin = {
    x: 100,
    z: 100
  };

function ui(now = Date.now()) {
  updateFinishedBags();
  checkGoals();
  const o = S.order;
  const left = missing(o),
    held = sum(o.ready),
    picked = sum(o.picked),
    packed = sum(o.packed),
    total = sum(o.need);
  const pos = player.root.position,
    here = inWarehouse(pos),
    short = left.length && !left.some(k => S.inventory[k] > 0);
  $('cash').textContent = money(S.cash);
  const needed = shortage(S), urgent = needed.filter(k=>!S.production[k]);
  const pending = Object.values(S.production).sort((a,b)=>a.end-b.end);
  const waiting = needed.map(k=>S.production[k]).filter(Boolean).sort((a,b)=>a.end-b.end)[0];
  const next = waiting || pending[0];
  const low = SKUS.some(k => !S.production[k] && S.inventory[k] <= 6);
  $('productionLabel').textContent = urgent.length ? '缺货' : next ? countdown(next,now) : low ? '备货' : '车间';
  $('production').classList.toggle('needed', !!urgent.length);
  $('production').classList.toggle('working', !urgent.length && !!next);
  const lesson = short ? (urgent.length ? '缺货 · 点左上生产' : '完工后继续拣货') : here && left.length ? '原地等拣齐' :
    !left.length ? (inPackingArea(pos) ? (S.manual === 0 ? '点一下右下方打包' : S.manual === 1 ? '长按可连续打包' : '试试全自动') : '按带路去打包区') : '按带路 · 先进仓拣货';
  drawCareer(S, lesson);
  $('energy').style.width = S.energy + '%';
  $('energy').style.background = S.energy < 16 ? '#ff8f77' : '#71dfb1';
  $('summary').textContent = Math.round(S.energy) + '%';
  $('day').textContent = '第 ' + S.day + ' 天';
  // Keep all four completed counts visible until the packing action is available.
  const atFull=inFullPackingArea(pos)&&!riding;
  const atBench = inPackingArea(pos) && !riding;
  const bagging = atBench && held > 0;
  $('orderhead').textContent = (bagging ? '打包单' : '拣货单') + '  #' + String(S.orders + 1).padStart(2, '0');
  $('count').textContent = (bagging ? packed : picked) + ' / ' + total;
  const rows = Object.keys(o.need).map(k => {
    const count = bagging ? o.packed[k] : o.picked[k],
      done = count === o.need[k];
    const active = pickPose > 0 && lastSku === k;
    const sold = needed.includes(k) && (!bagging || !o.ready[k]);
    const badge = sold && S.production[k] ? countdown(S.production[k],now) : '缺货';
    return '<div class="orderrow ' + (done ? 'done' : active ? 'now' : sold ? (S.production[k]?'working':'out') : '') + '"><i></i><b>' + k +
      '</b><span>' + (sold ? badge : count + '/' + o.need[k]) + '</span></div>'
  }).join('');
  if (rows !== lastRows) {
    $('order').innerHTML = rows;
    lastRows = rows
  }
  $('progress').style.width = 100 * (bagging ? packed : picked) / total + '%';
  nearest = proximity();
  let hint = '进入仓库，自动拣货',
    sub = '待拣 ' + (total - picked) + ' 件',
    button = '互动';
  if (picked && left.length) sub = '已拣 ' + picked + ' 件  ·  还差 ' + (total - picked) + ' 件';
  if (here && left.length && !short) {
    hint = '自动拣货中  ·  ' + (lastSku || left[0]);
    sub = '原地等待即可  ' + picked + ' / ' + total;
  }
  if (!left.length) {
    hint = '前往工作区打包台';
    sub = '已拣齐  ·  待打包 ' + held + ' 件'
  }
  if (short) {
    hint = urgent.length ? urgent.join('、') + ' 缺货' : '生产中 · ' + countdown(waiting,now);
    sub = held ? '已拣 ' + held + ' 件可先打包' : urgent.length ? '点左上「生产」按款开工'
      : automatic ? '完工后自动继续' : here ? '站在这里，完工自动续拣' : '完工后回仓库续拣';
  }
  if (atBench && held) {
    hint = automatic ? '自动打包中' : '点按打包 · 长按连续打包';
    sub = '已打包 ' + packed + ' 件  ·  待打包 ' + held + ' 件';
  } else if (nearest) {
    button = ({
      hire: '招聘',
      office: '经营',
      lounge: '休息',
      food: '补能',
      upgrade: '生产',
      shipping: '发货',
      vehicle: '驾驶',shower:'淋浴',clinic:'医务室'
    })[nearest.type] || '互动'
  }
  if(atFull){hint='全托打包 · 本批 '+fullSize()+' 包';sub='累计 '+S.fullPacked+' 包 / '+S.fullOrders+' 批 · 可用库存 '+unreserved()+' 件';if(action==='fullpack'){hint='批量打包中';sub='剩余 '+Math.ceil(actionTime)+' 秒'}}
  if (riding) button = '下车';
  if (automatic && guided) {
    hint = guided.target === bay ? '自动前往仓库' : '自动前往打包区';
    sub = guided.target === bay ? '待拣 ' + (total - picked) + ' 件' : '待打包 ' + held + ' 件';
  }
  if (recovering) {
    hint = '自动恢复体力 · ' + Math.round(S.energy) + '%';
    sub = '约 ' + Math.ceil((100 - S.energy) / 12) + ' 秒后继续';
  }
  if (resting) {
    hint = '休息中  ·  体力恢复';
    sub = '再按休息键起身'
  }
  if (guided?.target.type === 'hire' || guided?.target.type === 'upgrade'||guided?.target.type==='shower'||guided?.target.type==='fullpack') {
    hint = '前往' + guided.target.name;
    sub = guided.target.type==='fullpack'?'到达后点击批量打包':'到达后打开面板';
  }
  if (action === 'massage') {
    hint = '按摩中  ·  恢复体力'
  }
  if (S.bankrupt) {
    hint = '工厂已暂停';
    sub = '进入经营中心处理'
  }
  const target = atFull&&!guided?null:objective();
  navPoint = null;
  if (target) {
    if (target !== navTarget || distance(navOrigin, pos) > .41) {
      navPath = route(pos.x, pos.z, target.x, target.z);
      navOrigin = {
        x: pos.x,
        z: pos.z
      };
      navTarget = target;
    }
    navPoint = navPath.find(p => distance(p, pos) > .75) || target;
    sub += '  ·  ' + Math.max(1, Math.round(navPath.length * cell)) + ' m';
  }
  $('compass').hidden = !navPoint;
  $('guide').hidden = !target || automatic;
  $('guide').textContent = guided ? '停止' : '带路';
  $('auto').disabled = S.bankrupt||S.downed;
  $('auto').setAttribute('aria-pressed', String(automatic));
  $('autoLabel').textContent = automatic ? '停止自动' : '全自动';
  if(S.downed){hint=careLeft>0?'医务室救治中':'已被击倒 · 只能爬行';sub=careLeft>0?'还需 '+Math.ceil(careLeft)+' 秒':'摇杆爬行 / 一键救治'}else if(action==='shower'){hint='淋浴清洁中';sub=Math.ceil(actionTime)+' 秒后恢复清洁值'}
  $('hygieneLabel').textContent='清洁 '+Math.round(S.hygiene)+'% · 生命 '+Math.round(S.hp)+'%';$('hygieneLabel').classList.toggle('low',S.hygiene<23||S.hp<35);$('rescuePlayer').hidden=!S.downed;$('rescuePlayer').disabled=careLeft>0;$('punch').disabled=S.downed||!!action||S.bankrupt;$('weapon').disabled=S.downed||!!action||riding;$('weapon').textContent=WEAPONS[S.weapon].name;$('punch').textContent=S.weapon?'射击':'出拳';$('crosshair').hidden=!firstPerson();$('crosshair').classList.toggle('hit',S.play<hitUntil);$('hpBar').style.width=clamp(S.hp,0,100)+'%';$('hpValue').textContent=Math.round(S.hp)+' / 100';$('showerShortcut').disabled=S.downed||!!action||S.bankrupt;
  $('hint').textContent = hint;
  $('held').textContent = sub;
  $('interact').hidden = automatic || (!riding && (!nearest || atBench));
  $('interact').disabled = !!action || resting || S.bankrupt||S.downed;
  $('interact').textContent = button;
  $('pack').hidden = (!atBench&&!atFull) || automatic;
  $('pack').disabled = (atFull?(unreserved()<fullSize()||!!action):!held) || resting || S.bankrupt || S.downed;
  $('pack').querySelector('small').textContent=atFull?'批量':'打包';
  if(atFull)$('interact').hidden=true;
  $('rest').classList.toggle('active', resting);
  $('massage').classList.toggle('active', action === 'massage');
  $('event').style.pointerEvents='auto';$('event').style.cursor='pointer';$('event').onclick=()=>openModal('events');$('event').textContent = S.pendingEvent?'⚑ '+S.pendingEvent.name+' · 点击选择':S.broken ? '设备故障 · 经营里维修' : S.event === '正常运营' ? '' : S.event;
}

function camAllowed(origin, off) {
  let max = off.length(),
    dir = off.clone().normalize();
  for (let d = .28; d < max; d += .12) {
    let x = origin.x + dir.x * d,
      y = origin.y + dir.y * d,
      z = origin.z + dir.z * d;
    if (y > 3.12 || !insideFactory(x,z) || x < -16.85 || x > 13.85 || z < -10.85 || z > 14.85 || obs.some(o => y < o.h + .07 && Math.abs(x - o.x)
        < o.w / 2 + .09 && Math.abs(z - o.z) < o.d / 2 + .09)) return Math.max(.18, d - .15)
  }
  return max
}
// Keep the player's input independent of the short reach animation.
function move(dt) {
  const p = player.root.position;
  let x = jx + (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
  let z = jz + (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0);
  let n = Math.hypot(x, z);
  if (n > .07) {
    stopAutomatic();
    guided = null;
  }
  if (n > 1) {
    x /= n;
    z /= n;
    n = 1
  }
  const next = waypoint(p);
  let dx = x * Math.cos(viewYaw) + z * Math.sin(viewYaw);
  let dz = -x * Math.sin(viewYaw) + z * Math.cos(viewYaw);
  let limit = Infinity;
  if (next) {
    limit = distance(next, p);
    dx = (next.x - p.x) / limit;
    dz = (next.z - p.z) / limit;
    n = 1;
    const look = guided.path[Math.min(4, guided.path.length - 1)];
    if (lptr === null) {
      yaw = nearestAngle(viewYaw, Math.atan2(p.x - look.x, p.z - look.z));
      pitch = .162;
    }
  }
  if (n <= .07 || (S.bankrupt&&!S.downed) || resting || recovering || ['massage','roll','punch','shower','shoot','bow','fullpack'].includes(action)||careLeft>0) return false;
  const speed = S.downed?.62:(riding ? 5 : running ? 4.2 : 2.6) * (S.energy < 15 ? .58 : 1);
  const step = Math.min(speed * dt, limit);
  const oldX = p.x,
    oldZ = p.z;
  if (free(p.x + dx * step, p.z)) p.x += dx * step;
  if (free(p.x, p.z + dz * step)) p.z += dz * step;
  const angle = nearestAngle(player.root.rotation.y, Math.atan2(dx, dz));
  player.root.rotation.y += (angle - player.root.rotation.y) * (1 - Math.exp(-dt * 17));
  if (oldX === p.x && oldZ === p.z) {
    if (step > 0 && guided) stopAutomatic('路线受阻，已停止自动');
    guided = null;
    return false
  }
  S.energy = Math.max(0, S.energy - dt * (running ? 1.2 : .3));
  return true;
}

function update(dt) {
  tick(dt);
  advanceAutomatic();
  viewYaw += (yaw - viewYaw) * (1 - Math.exp(-dt * (guided ? 7 : 21)));
  viewPitch += (pitch - viewPitch) * (1 - Math.exp(-dt * 20));
  const moving = move(dt);
  autoPick(dt);
  if (!inPackingArea(player.root.position)&&!inFullPackingArea(player.root.position)) {
    holdPack = null;
    packingView = false;
  }
  if (holdPack !== null && !action) pack();
  let mode = moving ? 'walk' : pickPose ? 'pick' : 'idle';
  if(action==='punch')mode='punch';if(action==='shower')mode='shower';if(action==='shoot')mode='shoot';if(action==='bow')mode='bow';
  if(S.downed){resting=recovering=false;mode=moving?'crawl':'fallen';if(!careLeft&&clinicTarget&&distance(player.root.position,clinicTarget)<1.05)playerClinic();if(careLeft>0){careLeft=Math.max(0,careLeft-dt);S.playerCare=careLeft;if(!careLeft){S.downed=false;S.hp=100;S.energy=90;S.playerCare=0;toast('救治完成，恢复行动');save()}}}
  hygieneEffects(player,S.hygiene,S.play*1000);
  for(const t of showers){t.waterFX.visible=playerShower===t||[...staffActors.values()].some(n=>n.stage==='shower'&&n.shower===t)}
  if (!moving && ['pack','fullpack'].includes(action)) mode = 'pack';
  if (resting || recovering) {
    mode = recovering ? 'idle' : 'sit';
    S.energy = Math.min(100, S.energy + dt * 12)
  }
  if (action === 'massage') {
    mode = 'massage';
    S.energy = Math.min(100, S.energy + dt * 30)
  }
  player.carry.visible = !S.downed&&!['shower','punch','shoot','bow'].includes(action)&&mode !== 'pack' && !resting && !riding && action !== 'massage' && sum(S.order.ready) > 0;
  const armed=firstPerson();if(armed){player.carry.visible=false;if(mode==='idle')mode=S.weapon===3?'bow':'aim'}arsenal.show(armed?S.weapon:0,armed);pose(player, mode, dt);arsenal.update(dt,moving);
  const progress = action === 'pack' ? 1 - actionTime / packDuration : 0;
  world.wrapParcel(progress, action==='pack'&&mode === 'pack' ? player.root : null);
  if (action === 'jump') player.g.position.y = Math.sin(Math.PI * actionTime / .68) * .65;
  if (action === 'roll') {
    const theta = (1 - actionTime / .7) * Math.PI * 2;
    player.g.rotation.x = theta;
    player.g.position.y = .88 * (1 - Math.cos(theta)) + .24 * Math.sin(theta / 2);
    player.g.position.z = -.87 * Math.sin(theta);
    let p = player.root.position,
      dx = Math.sin(player.root.rotation.y) * 3.7 * dt,
      dz = Math.cos(player.root.rotation.y) * 3.7 * dt;
    if (free(p.x + dx, p.z)) p.x += dx;
    if (free(p.x, p.z + dz)) p.z += dz;
  } else if(!S.downed)player.g.position.z = 0;
  if(S.downed&&mode==='fallen'){player.g.rotation.x=Math.PI/2;player.g.position.y=.20;player.g.position.z=-.75}
  if (actionTime > 0) {
    actionTime -= dt;
    if (actionTime <= 0) {
      if(action==='shower'){S.hygiene=100;S.washes++;playerShower=null;toast('洗干净啦！清洁值 100%');save()}
      action = '';
      uiTick = 1
    }
  }
  if (riding) {
    const v = upgradesVisual[S.equip.car ? 'car' : 'fork'];
    if (v) {
      v.position.copy(player.root.position);
      v.rotation.y = player.root.rotation.y + Math.PI;
      player.g.position.y = .32
    }
  }
  updateOffice(dt);
  for (const g of fans) g.rotation.y += dt * 3;
  uiTick += dt;
  saveTick += dt;
  if (uiTick > .105) {
    uiTick = 0;
    ui()
  }
  if (saveTick > 8) {
    saveTick = 0;
    save()
  }
}

function frame(dt, now) {
  world.showProduction(S.production,now);
  if (tour.active) {
    arsenal.hideView();
    for(const el of bubbleEls.values())el.hidden=true;for(const el of healthEls.values())el.hidden=true;$('crosshair').hidden=true;
    for (const g of fans) g.rotation.y += dt * 3;
    tour.draw(world,player,now,S.quality);
    return;
  }
  const p = player.root.position;
  const lift = S.downed?.48:resting ? .94 : packingView ? 1.06 : 1.17;
  camTarget.set(p.x, lift, p.z);
  camOffset.set(Math.sin(viewYaw) * Math.cos(viewPitch), Math.sin(viewPitch), Math.cos(viewYaw) * Math.cos(viewPitch))
    .multiplyScalar(innerWidth < innerHeight ? 3.85 : packingView ? 2.64 : 3.18);
  let d = camAllowed(camTarget, camOffset);
  camDist = d < camDist ? d : camDist + (d - camDist) * (1 - Math.exp(-dt * 10));
  player.root.visible = camDist > .96&&action!=='shower';
  if (!player.root.visible) camTarget.y = resting ? 1.23 : 1.54;
  camera.position.copy(camTarget).add(camOffset.normalize().multiplyScalar(camDist));
  camera.lookAt(camTarget);
  const fp=firstPerson();if(fp){player.root.visible=false;camera.position.set(p.x,1.49,p.z);const look=new T.Vector3(-Math.sin(viewYaw)*Math.cos(viewPitch),-Math.sin(viewPitch),-Math.cos(viewYaw)*Math.cos(viewPitch));camera.lookAt(camera.position.clone().add(look));camDist=0;arsenal.show(S.weapon,true)}else arsenal.hideView();
  $('crosshair').hidden=!fp;$('damageFlash').classList.toggle('active',S.play<playerHitUntil);
  if (navPoint) {
    const angle = Math.atan2(navPoint.x - p.x, p.z - navPoint.z) + viewYaw;
    $('needle').style.transform = 'rotate(' + angle + 'rad)';
  }
  for (let a of dynamic) {
    const w = a.root.position;
    a.root.visible = distance(camera.position, w) < 12.6 && !(camera.position.z < -.15 && w.z < 0 && camera.position.x
      > -1);
  }
  updateVisualShadows(now);draw(camera, now, S.quality);drawSpeech();drawHealthBars();
}
const bubbleLayer=$('speechLayer'),bubbleEls=new Map(),speechPos=new T.Vector3(),healthEls=new Map();
const healthObstacles=obs.map(o=>new T.Box3(new T.Vector3(o.x-o.w/2,0,o.z-o.d/2),new T.Vector3(o.x+o.w/2,o.h??2.8,o.z+o.d/2)));let hpOcclusionAt=0;const hpTestPoint=new T.Vector3();
function drawSpeech(){camera.updateMatrixWorld();const speaking=new Map([...staffActors,...fixedActors]);for(const [id,n] of speaking){let el=bubbleEls.get(id);if(!el){el=document.createElement('div');el.className='speechBubble';bubbleLayer.appendChild(el);bubbleEls.set(id,el)}const p=n.a.root.position;if(!n.speech||S.play>=n.speechUntil||!n.a.root.visible||distance(camera.position,p)>9){el.hidden=true;continue}speechPos.set(p.x,p.y+1.94,p.z).project(camera);if(speechPos.z<-1||speechPos.z>1||Math.abs(speechPos.x)>1.1||Math.abs(speechPos.y)>1.1){el.hidden=true;continue}el.hidden=false;el.textContent=n.speech;el.style.left=((speechPos.x*.5+.5)*100)+'%';el.style.top=((.5-speechPos.y*.5)*100)+'%'}for(const [id,el] of bubbleEls)if(!speaking.has(id)){el.remove();bubbleEls.delete(id)}}
function drawHealthBars(){
 camera.updateMatrixWorld();const seen=new Set(),now=performance.now(),check=now>=hpOcclusionAt;if(check)hpOcclusionAt=now+110;
 for(const [id,n] of [...staffActors,...fixedActors]){seen.add(id);let el=healthEls.get(id);if(!el){el=document.createElement('div');el.className='npcHealth';el.innerHTML='<span></span><i><b></b></i>';bubbleLayer.appendChild(el);healthEls.set(id,el)}
 const p=n.a.root.position,e=n.profile||S.staff.find(v=>v.id===id);
 if(!e||!n.a.root.visible||n.stage==='shower'||distance(camera.position,p)>10){el.hidden=true;continue}
 const y=['fallen','waitingCare','bed','toClinic'].includes(n.stage)&&e.health!=='正常'?.88:(n.fixed&&n.state==='type'&&n.stage!=='armed'||n.stage==='rest')?1.60:1.93;
 const worldPos=new T.Vector3(p.x,p.y+y,p.z),delta=worldPos.clone().sub(camera.position),length=delta.length(),ray=new T.Ray(camera.position,delta.normalize());
 if(check||el.occluded===undefined)el.occluded=healthObstacles.some(b=>{const q=ray.intersectBox(b,hpTestPoint);return q&&q.distanceTo(camera.position)<length-.15});const obscured=el.occluded;
 const projected=worldPos.project(camera);if(obscured||projected.z<-1||projected.z>1||Math.abs(projected.x)>1||Math.abs(projected.y)>1){el.hidden=true;continue}
 el.hidden=false;el.style.left=((projected.x*.5+.5)*100)+'%';el.style.top=((.5-projected.y*.5)*100)+'%';el.firstElementChild.textContent=e.name+' '+Math.round(n.hp??100);el.lastElementChild.firstElementChild.style.width=clamp(n.hp??100,0,100)+'%';
 }
 for(const [id,el] of healthEls)if(!seen.has(id)){el.remove();healthEls.delete(id)}
}
let nextShadow=0;
function applyQuality(){
 renderer.setPixelRatio(pixelRatio());renderer.shadowMap.needsUpdate=true;
 if(!renderer.software){const size=Math.min(renderer.capabilities.maxTextureSize||4096,S.quality==='ultra'?3072:S.quality==='high'?2048:1024);if(sun.shadow.mapSize.x!==size){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(size,size)}}
 if(!renderer.software)scene.environment=S.quality==='normal'?null:envTarget?.texture??null;
 nextShadow=0;
}
function updateVisualShadows(now){
 if(renderer.software)return;
 const ultra=S.quality==='ultra';
 const cast=a=>{for(const part of [a.body,a.head,...a.legs.flatMap(l=>[l.hip,l.knee]),...a.arms.flatMap(l=>[l.shoulder,l.elbow])])part.castShadow=ultra};
 cast(player);for(const a of dynamic)cast(a);for(const n of staffActors.values())cast(n.a);
 if(ultra&&now>=nextShadow){renderer.shadowMap.needsUpdate=true;nextShadow=now+160}
}
applyQuality();
if(S.downed&&careLeft>0&&clinicTarget){const spot=nodes[nearestNode(clinicTarget.x,clinicTarget.z)];if(spot)player.root.position.set(spot.x,0,spot.z)}
let last = performance.now();

function loop(now) {
  requestAnimationFrame(loop);
  if (renderer.software && now - last < 32) return;
  // Simulate the whole visible interval, in short steps so slow frames
  // neither slow down the conveyor nor let a player walk through walls.
  const elapsed = Math.min(.65, Math.max(0, (now - last) / 1000));
  last = now;
  if (sleeping || document.hidden) return;
  productionTick(Date.now());
  if (tour.active) return frame(elapsed,now);
  if (!$('modal').hidden) return;
  const steps = Math.max(1, Math.ceil(elapsed / .04));
  for (let i = 0; i < steps && $('modal').hidden; i++) update(elapsed / steps);
  frame(elapsed, now);
}
addEventListener('resize', () => {
  renderer.setPixelRatio(pixelRatio());renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerWidth > innerHeight ? 59 : 70;
  camera.updateProjectionMatrix();
  frame(0, performance.now());
});
milestones();
ui();
frame(0, performance.now());
$('loading').hidden = true;
$('intro').hidden = S.introSeen || S.manual > 0 || S.hired > 0 || S.play > 30;
const showReport = awayReport && (awayReport.seconds >= 5 || awayReport.packed || awayReport.manufactured);
if (globalThis.location?.hash === '#tour') {
  returnToReport = !!showReport;
  tour.open(0);
} else if (S.pendingEvent) openModal('events'); else if (showReport) openModal('away');
save();
last = performance.now();
requestAnimationFrame(loop);
