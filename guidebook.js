import {
  missions, chapters, guideSteps, currentMission, unclaimed, amount, boost, level, xp, threshold
} from './career.js?v=1.3.0';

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
  if (m?.action === 'hire') tip = s.staff.length + ' / ' + m.goal + ' 人 · 雇佣台在右侧';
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
  return go(label[m.action], 'go:' + m.action) + btn('查看库存','go:stock');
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
  let str = '<div class="card story"><div class="storyline">离线挂机　/　' + duration +
    '</div><h4>欢迎回厂，收益已入账</h4><p>自动拣货 ' + r.picked + ' 件，角色打包 ' + r.packed + ' 件，完成 ' +
    r.orders + ' 单。员工和设备打包 ' + r.staff + ' 件。</p><div class="bonus">净收入 ' + dollars(r.cash) +
    '　＋ ' + r.xp + ' 经验</div>' + (r.cost ? '<p>已扣除补货费 ' + dollars(r.cost) + '。</p>' : '') + '</div>';
  if (r.delivered) str += '<p>海外仓已销售 ' + r.delivered + ' 件，收入已到账。</p>';
  if (r.short.length) str += '<p>' + r.short.join('、') + ' 缺货，本单进度已保留。</p>';
  const n = unclaimed(s).length;
  return str + '<div class="card paths">' + btn(n ? '领取任务奖励 × ' + n : '查看任务', 'go:quests',false,'prize') +
    (r.short.length ? btn('去补货', 'go:stock') : '') + btn('回到工厂','go:play') + '</div>';
}

export function mapPanel(p, btn) {
  // Same scale on both axes. Looking out of the studio is up, physical right is right.
  const X = x => 20 + (9 - x)*12, Y = z => 14 + (15-z)*12;
  const areas = [
    [-17,-1,5,15,'#385971','生产车间','缝纫 · 设备升级'],
    [-1,9,5,15,'#3b5563','物流发货','跨境物流'],
    [-17,9,0,5,'#696252','公共走廊',''],
    [-1,9,-11,0,'#346054','仓库','自动拣货'],
    [-9,-1,-11,0,'#3f576f','工作室','站立打包'],
    [-13,-9,-11,0,'#674e48','1 号台','员工'],
    [-17,-13,-11,0,'#584d72','2 号台','师傅']
  ];
  const svg = areas.map(([l,r,t,b,col,title,sub]) => {
    const x = X(r), y = Y(b), w = (r-l)*12, h=(b-t)*12;
    return '<rect x="'+(x+1)+'" y="'+(y+1)+'" width="'+(w-2)+'" height="'+(h-2)+'" rx="4" fill="'+col+'"/>' +
      '<text x="'+(x+w/2)+'" y="'+(y+h/2)+'">'+title+'</text>' +
      '<text font-size="10" fill="#d0dce2" x="'+(x+w/2)+'" y="'+(y+h/2+16)+'">'+sub+'</text>';
  }).join('');
  const doors = [[-5.375,5,2.65],[4,5,2.2],[-5.375,0,2.65],[3.9,0,3.36],[-11,0,1.9],[-15,0,1.9]]
    .map(([x,z,w])=>'<rect x="'+(X(x)-w*6)+'" y="'+(Y(z)-2)+'" width="'+w*12+'" height="4" fill="#9feecf"/>').join('');
  return '<svg viewBox="0 0 352 340" style="width:100%;height:auto;max-height:50vh;background:#152431;border-radius:12px;stroke:none;fill:white;font-size:12px;text-anchor:middle">' +
    svg + doors + '<circle fill="#ffca54" stroke="#fff" stroke-width="2" cx="'+X(p.x)+'" cy="'+Y(p.z)+'" r="5"/></svg>' +
    '<p>黄点是你，绿线是门。站在工作室向外看，生产车间正对大门，右边依次是 1 号、2 号雇佣台。</p><div class="card paths">' +
    btn('去 1 号台','route:1') + btn('去 2 号台','route:2') + btn('去生产车间','route:shop') + btn('看教程','go:tutorial') + '</div>';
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
