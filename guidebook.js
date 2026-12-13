import {studio, workshop, officeWall, offices} from './plan.js?v=1.4.0';
import {bay, remaining} from './orders.js?v=1.3.0';
import {batchCost, batchStatus, recipe, shortage} from './production.js?v=1.4.2';
import {
  missions, chapters, guideSteps, currentMission, unclaimed, amount, boost, level, xp, threshold
} from './career.js?v=1.4.2';

const $ = id => document.getElementById(id);
const dollars = cents => '$' + (cents / 100).toLocaleString('en-US', {maximumFractionDigits: 2});
const pad = n => String(n).padStart(2, '0');
const stepName = m => pad(missions.indexOf(m) + 1) + ' · ' + m.name;
const prize = m => dollars(m.cash) + ' ＋ ' + m.xp + ' 经验';
const progress = (s, m) => m.track === 'peakCash'
  ? dollars(Math.min(m.goal, amount(s, m))) + ' / $30'
  : Math.min(m.goal, amount(s, m)) + ' / ' + m.goal;
const label = {work:'操作教程', hire:'去招聘', overview:'去扩厂', equipment:'去升级', trade:'去出海'};

export function drawCareer(s, hint) {
  const c = s.career, m = currentMission(s), pending = unclaimed(s);
  const lv = level(s);
  const job = !m ? '帝国创始人' : c.peakStaff >= 20 ? '厂长' : c.peakStaff >= 10 ? '主管' :
    c.peakStaff >= 1 ? '小老板' : s.manual >= 10 ? '熟练工' : '打包牛马';
  $('rank').textContent = 'Lv.' + lv + ' ' + job;
  $('next').textContent = (xp(s) - threshold(lv)) + '/' + (threshold(lv + 1) - threshold(lv)) + ' 经验';
  $('rankbar').style.width = (xp(s) - threshold(lv)) / (threshold(lv + 1) - threshold(lv)) * 100 + '%';
  $('step').textContent = m ? pad(c.done.length + 1) + ' / ' + missions.length + ' ›' : '已通关 ›';
  $('missionName').textContent = m?.name || '牛仔帝国创始人';
  let tip = m ? progress(s,m) + ' · 奖 ' + dollars(m.cash) : '主线完成，继续经营';
  if (m?.action === 'work') tip = m.track === 'peakCash' ? progress(s,m) + ' · 继续打包' : hint;
  if (m?.action === 'hire') tip = s.staff.length + ' / ' + m.goal + ' 人 · 出门右转 90°';
  if (m?.id === 'empire' && s.shipments.length) tip = '运输中 · ' + Math.ceil(s.shipments[0].at - s.play) + ' 秒';
  $('missionTip').textContent = tip;
  $('questAction').textContent = label[m?.action] || '看主线';
  $('claim').hidden = !pending.length;
  if (pending.length) $('claim').textContent = '领奖 ' + dollars(pending[0].cash);
  $('offline').setAttribute('aria-pressed', String(s.offline));
  $('offlineLabel').textContent = s.offline ? '已开' : '关';
}

function links(s, m, btn) {
  if (!m) return '';
  const go = (title, cmd) => btn(title, cmd, false, 'prize');
  if (m.action === 'hire') return go('带路到 1 号台','route:1') + btn('带路到 2 号台','route:2') + btn('扩厂','go:overview');
  if (m.action === 'work') return go('返回工厂','go:play') + btn('开启全自动','go:auto');
  return go(label[m.action], 'go:' + m.action) + btn('库存生产','go:stock');
}

export function book(s, btn, card, tab) {
  const m = currentMission(s), pending = unclaimed(s), c = s.career;
  const intro = '<div class="card story"><div class="storyline">牛仔帝国　/　' +
    (m ? '第 ' + m.chapter + ' 章 · ' + chapters[m.chapter - 1] : '终章 · 帝国创始人') +
    '</div><h4>' + (m ? stepName(m) + '　' + progress(s,m) : '你建立了自己的牛仔帝国') +
    '</h4><p>' + (m ? m.lesson : '从第一只快递袋到第一批海外订单，你不再是打包牛马。继续经营，看看你的工厂能做多大。') +
    '</p><span class="bonus">' + (m ? '完成奖励　' + prize(m) : '全部 ' + missions.length + ' 个任务已完成') +
    '</span><div class="paths">' + links(s, m, btn) + '</div></div>';
  let body = intro;
  for (const win of pending) {
    body += card('✓ ' + stepName(win), prize(win), btn('领取奖励','claim:' + win.id,false,'prize'));
  }
  body += '<p>当前 Lv.' + level(s) + '　累计 ' + xp(s) + ' 经验　打包速度 +' + boost(s) + '%　距升级 ' +
    (threshold(level(s)+1)-xp(s)) + ' 经验</p>';
  if (tab === 'tutorial') {
    body += '<h3>从入厂到出海</h3>' + guideSteps.map(([title, text],i) =>
      '<div class="card"><h4>' + pad(i+1) + '　' + title + '</h4>' + text + '</div>').join('');
  } else {
    body += card('从头学怎么玩', '移动、打包、雇佣、库存、挂机和出海', btn('看教程','go:tutorial'));
    let chapter = 0;
    for (const goal of missions) {
      if (goal.chapter !== chapter) {
        chapter = goal.chapter;
        body += '<h3>第 ' + chapter + ' 章　' + chapters[chapter-1] + '</h3>';
      }
      const state = c.claimed.includes(goal.id) ? '已领取' : c.done.includes(goal.id) ? '可领取' : goal === m ? '进行中' : '未解锁';
      body += '<details' + (goal === m ? ' class="current"' : '') + '><summary>' + stepName(goal) +
        '　<span class="muted">' + state + '</span></summary><p>' + goal.lesson + '</p><b>' + prize(goal) + '</b></details>';
    }
  }
  return body;
}

export function awayPanel(s, r, btn) {
  const elapsed = r.seconds;
  const duration = Math.floor(elapsed/3600) + ' 小时 ' + Math.floor(elapsed/60)%60 + ' 分 ' + elapsed%60 + ' 秒';
  const inProgress = Object.keys(s.production || {});
  let str = '<div class="card story"><div class="storyline">离开工厂　/　' + duration +
    '</div><h4>' + (s.offline ? '欢迎回厂，收益已结算' : '生产完工，成品已入库') + '</h4>';
  if (s.offline) str += '<p>自动拣货 ' + r.picked + ' 件，角色打包 ' + r.packed + ' 件，完成 ' +
    r.orders + ' 单。员工和设备打包 ' + r.staff + ' 件。</p><div class="bonus">净收入 ' + dollars(r.cash) +
    '　＋ ' + r.xp + ' 经验</div>';
  if (r.started) str += '<p>新开工 ' + r.started + ' 批，已扣材料费 ' + dollars(r.cost) + '。</p>';
  if (r.manufactured) str += '<p class="complete">' + r.completed.join('、') + ' 共完工 ' + r.manufactured + ' 件。</p>';
  str += '</div>';
  if (r.delivered) str += '<p>海外仓已销售 ' + r.delivered + ' 件，收入已到账。</p>';
  if (inProgress.length) str += '<p>正在生产　' + inProgress.join('、') + '</p>';
  const short = shortage(s).filter(k=>!s.production[k]);
  if (short.length) str += '<p>' + short.join('、') + ' 仍缺货，开工后继续本单。</p>';
  const n = unclaimed(s).length;
  return str + '<div class="card paths">' + btn(n ? '领取任务奖励 × ' + n : '查看任务', 'go:quests',false,'prize') +
    btn('查看生产', 'go:stock') + btn('回到工厂','go:play') + '</div>';
}

export function mapPanel(p, btn) {
  // Same scale on both axes. Walking out of the studio is up, physical right is right.
  const X = x => 20 + (14 - x)*12, Y = z => 14 + (15-z)*12;
  const areas = [
    [9,13.9,5.7,13,'#427369','员工医务室','3 个床位'],
    [9,13.9,-1.7,5.7,'#526779','淋浴休息区','3 个淋浴间'],
    [-17,-1,workshop.z,15,'#385971','生产车间','按款生产 · 设备升级'],
    [-1,9,5,15,'#3b5563','物流发货','跨境物流'],
    [-1,9,0,5,'#57584f','公共走廊',''],
    [officeWall,-1,0,workshop.z,'#57584f','',''],
    [-1,9,-11,0,'#346054','仓库','自动拣货'],
    [officeWall,-1,-11,0,'#3f576f','工作室','站立打包'],
    [-17,officeWall,0,workshop.z/2,'#79564b','1 号雇佣台','4 个工位'],
    [-17,officeWall,workshop.z/2,workshop.z,'#635376','2 号雇佣台','全托批量打包']
  ];
  const svg = areas.map(([l,r,t,b,col,title,sub]) => {
    const x = X(r), y = Y(b), w = (r-l)*12, h=(b-t)*12;
    return '<rect x="'+(x+1)+'" y="'+(y+1)+'" width="'+(w-2)+'" height="'+(h-2)+'" rx="4" fill="'+col+'"/>' +
      '<text x="'+(x+w/2)+'" y="'+(y+h/2+(sub?-2:4))+'">'+title+'</text>' +
      '<text font-size="10" fill="#d0dce2" x="'+(x+w/2)+'" y="'+(y+h/2+14)+'">'+sub+'</text>';
  }).join('');
  const doors = [studio,workshop,{x:4,z:5,width:2.2},{x:bay.x,z:0,width:bay.right-bay.left}]
    .map(({x,z,width})=>'<rect x="'+(X(x)-width*6)+'" y="'+(Y(z)-2)+'" width="'+width*12+'" height="4" fill="#9feecf"/>').join('')
    + [{x:9,z:3,width:2.2},{x:9,z:7.5,width:3.6},...offices].map(({x,z,width})=>'<rect x="'+(X(x)-2)+'" y="'+(Y(z)-width*6)+'" width="4" height="'+width*12+'" fill="#9feecf"/>').join('');
  const a = X(studio.x), b = Y(offices[0].z), c = X(officeWall)-6, d = Y(offices[1].z);
  return '<div class="card paths" style="margin-top:0">' + btn('看厂区实景','tour:0',false,'prize') + btn('3D 俯视','tour:4') +
    btn('去 1 号台','route:1') + btn('去 2 号台','route:2') + btn('去全托长桌','route:full') + btn('去生产车间','route:shop') + btn('去淋浴','showerRoute') + '</div>' +
    '<svg viewBox="0 0 410 340" style="width:100%;height:auto;max-height:50vh;background:#152431;border-radius:12px;stroke:none;fill:white;font-size:12px;text-anchor:middle">' +
    svg + doors + '<path d="M'+a+' '+(Y(0)+9)+' V'+b+' H'+c+' M'+a+' '+b+' V'+d+' H'+c+'" fill="none" stroke="#ffcf78" stroke-dasharray="3 4" stroke-width="2"/>' +
    [b,d].map(y=>'<path d="M'+(c-4)+' '+(y-4)+' l5 4 -5 4" stroke="#ffcf78" fill="none"/>').join('') +
    '<text x="284" y="245" fill="#ffcf78" font-weight="bold">出门右转 90°</text><text x="284" y="266" font-size="11">近 1 号 · 远 2 号</text>' +
    '<circle fill="#ffca54" stroke="#fff" stroke-width="2" cx="'+X(p.x)+'" cy="'+Y(p.z)+'" r="5"/></svg>' +
    '<p>黄点是你，绿线是门。从工作室出门，直走到生产车间。右手边两间玻璃办公室并排，近处 1 号，远处 2 号。</p>';
}

export function productionPanel(s,skus,btn,now) {
  const {qty,seconds} = recipe(s), price = dollars(batchCost);
  const short = shortage(s), count = Object.keys(s.production).length;
  const priority = k => short.includes(k) ? 0 : s.production[k] ? 1 : 2;
  const keys = skus.slice().sort((a,b)=>priority(a)-priority(b) || s.inventory[a]-s.inventory[b]);
  let body = '<section class="card mill"><div class="line"><b>生产车间</b><span>' + count + ' / ' + skus.length +
    ' 台运转中</span></div><strong>' + qty + ' 件 / 批　' + seconds + ' 秒　' + price + '</strong>' +
    '<div>不同款可同时开工。离开游戏也计时，完工自动入库。</div>' +
    '<div class="millActions"><span>现金 ' + dollars(s.cash) + '</span>' +
    btn('去车间','route:shop') + btn('升级设备','go:equipment',false,'alt') + '</div></section>';
  if (short.length) body += '<div class="cutNote">本单缺 ' + short.map(k=>k+' × '+(remaining(s.order,k)-s.inventory[k])).join('、') +
    '。已拣的货可先打包。</div>';
  if (s.bankrupt) body += '<p>工厂暂停，请在经营总览申请救助。</p>';
  else if (s.cash < batchCost) body += '<p class="muted">材料费还差 ' + dollars(batchCost-s.cash) +
    '。可先打包、领奖，或为本单缺货款赊料，在经营总览还款。</p>';
  body += '<div class="batches">';
  for (const k of keys) {
    const batch = s.production[k], credit = s.cash < batchCost && short.includes(k);
    const left = remaining(s.order,k), low = s.inventory[k] < left || s.inventory[k] === 0;
    body += '<div class="card batch '+(batch?'busy':low?'low':'')+'"><div class="line"><strong>'+k+
      '</strong><span>库存 '+s.inventory[k]+' 件</span></div>';
    if (batch) {
      const status = batchStatus(batch,now);
      body += '<div data-batch="'+k+'"><div class="line"><span>'+status.label+'</span><b>'+status.time+
        '</b></div><div class="bar"><i style="width:'+(status.fraction*100)+'%"></i></div></div>';
    } else {
      const label = low ? (left?'本单缺 '+(left-s.inventory[k])+' 件':'已售罄') : s.inventory[k]<=6?'库存偏低':left?'本单待拣 '+left+' 件':'可提前备货';
      body += '<div class="line"><span>'+label+'</span>' +
        btn((credit ? '赊料开工 ' : '开工 ') + price, (credit?'advance:':'stock:')+k,
          s.bankrupt || (!credit && s.cash<batchCost),low?'prize':'')+'</div>';
    }
    body += '</div>';
  }
  return body+'</div><p class="muted">全自动会为本单缺货款开工，每款每批 ' + price +
    '，现金不足时暂停。离线自动开工需另在设置中开启。升级生产线只影响新批次。</p>';
}

export function updateClocks(s,now) {
  for (const el of $('body').querySelectorAll?.('[data-batch]') || []) {
    const b = s.production[el.dataset.batch];
    if (!b) continue;
    const status = batchStatus(b,now);
    el.querySelector('span').textContent = status.label;
    el.querySelector('b').textContent = status.time;
    el.querySelector('i').style.width = (status.fraction*100)+'%';
  }
}

const queue = [];
let showing = false;
export function celebrate(title, description, chime, motion) {
  queue.push({title,description,chime,motion});
  if (!showing) showNext();
}
function showNext() {
  const item = queue.shift();
  if (!item) {showing = false;return}
  showing = true;
  const panel = $('celebrate');
  $('awardName').textContent = item.title;
  $('awardText').textContent = item.description;
  panel.hidden = false;
  item.chime();
  const duration = queue.length ? 1350 : 1800;
  if (item.motion && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches && panel.animate) {
    panel.animate([{transform:'translate(-50%,-18px)',opacity:0},{transform:'translate(-50%,0)',opacity:1}],{duration:240,easing:'ease-out'});
    const colors = ['#ffcf64','#81eac2','#ff8a72','#9bc6ff','#ffffff','#d7a2ff'];
    for (const dir of [1,-1]) {
      const origin = dir === 1 ? '13%' : '87%';
      const pop = document.createElement('i');
      pop.textContent = '🎉';
      pop.className = 'poppers';
      pop.style.left = origin;
      $('confetti').appendChild(pop);
      pop.animate([{transform:'translate(-50%,-50%) scaleX('+dir+') scale(.55)'},
        {transform:'translate(-50%,-50%) scaleX('+dir+') scale(1.2)',offset:.24},
        {transform:'translate(-50%,-50%) scaleX('+dir+') scale(1)',opacity:0}],{duration:900,fill:'forwards'});
      for (let n=0;n<27;n++) {
        const paper = document.createElement('i');
        Object.assign(paper.style,{left:origin,background:colors[n%colors.length],width:'5px',height:(5+Math.random()*8)+'px'});
        $('confetti').appendChild(paper);
        const vx = dir * (Math.random()*.62-.09) * innerWidth, vy = (.79+Math.random()*.71) * innerHeight;
        const frames = Array.from({length:11},(_,i)=>{
          const t=i/10;
          return {transform:'translate('+vx*t+'px,'+(-vy*t+innerHeight*1.65*t*t)+'px) rotate('+(n+520*t)+'deg) scaleX('+Math.cos(t*13)+')',opacity:Math.min(1,4*(1-t))};
        });
        paper.animate(frames,{duration:1030+Math.random()*245,fill:'forwards'});
      }
    }
  }
  setTimeout(()=>{
    panel.hidden=true;
    $('confetti').textContent='';
    showNext();
  },duration);
}
