import {batchCost, batchSeconds, shortenSavedBatches, completeBatches, nextFinish, queueShortage, shortage} from './production.js?v=1.4.2';
// Campaign state is stored with the order. Rewards, like the existing ledger, use cents.
import {newOrder, missing, collectOne, packOne, surplus} from './orders.js?v=1.3.0';

const task = (id, chapter, name, track, goal, reward, xp, action, lesson) =>
  ({id, chapter, name, track, goal, cash: reward * 100, xp, action, lesson});

export const missions = [
  task('one', 1, '打第 1 个包', 'manual', 1, 5, 20, 'work',
    '推左下摇杆进仓，或按「带路」。站在仓库入口就会拣齐所有款号。拣齐后再按「带路」去工作室，进黄线点一下「打包」。每包挣 $1 和 10 经验。'),
  task('two', 1, '打第 2 个包', 'manual', 2, 7, 30, 'work',
    '留在黄线内再点一下「打包」。右侧清单会从已拣数量切换为已打包数量。按住「打包」就会连续装袋，松手即停。'),
  task('three', 1, '打第 3 个包', 'manual', 3, 9, 40, 'work',
    '试试「全自动」，角色会自己走路、拣货、打包、接单。遇到缺货会按款开工，每批 $6。点「停止自动」或推摇杆就能接管。手动完成也算。'),
  task('fund', 1, '攒够 $30', 'peakCash', 3000, 28, 60, 'work',
    '领取前 3 份奖励共 $21，继续打包，把手头现金攒到 $30。经验升级能加快打包。体力不足可以免费休息，T35 开局库存少，点「生产」可提前备货。每批 $6，' + batchSeconds + ' 秒入库 30 件。'),
  task('firstHire', 2, '雇第 1 名员工', 'peakStaff', 1, 120, 90, 'hire',
    '从工作室出门右转 90° 就是 1 号雇佣台，沿着同一面玻璃墙往前是 2 号。点下方带路，到门口后点「雇佣 $30」。普通员工每包工资 $0.18，老师傅 $0.22。两处都能完成任务。'),
  task('trio', 2, '组建 3 人小队', 'peakStaff', 3, 180, 110, 'hire',
    '领完上一步的 $120，在任一雇佣台继续招聘。第 2 人 $44，第 3 人 $58。员工自己拣货和打包，给你留出当前订单所需的库存。'),
  task('expand1', 2, '第一次扩厂', 'peakExpansion', 1, 470, 140, 'overview',
    '打开「经营 → 经营总览」，花 $100 扩张。初始 6 个工位，每扩一次增加 6 个。扩厂后能雇 12 人。'),
  task('six', 2, '带出 6 人班组', 'peakStaff', 6, 330, 150, 'hire',
    '再招 3 名员工。每招一人，下一人的雇佣费就涨 $14。到「员工」页可以培训、发红包、调整分工。'),
  task('ten', 2, '招聘到 10 人', 'peakStaff', 10, 670, 240, 'hire',
    '继续招到 10 人。若现金不足，回去开全自动，或打开离线挂机。员工也会消耗库存，记得留钱补货。'),
  task('expand3', 3, '扩至 24 个工位', 'peakExpansion', 3, 1020, 300, 'overview',
    '在「经营总览」继续扩两次，分别花 $180 和 $324。达到 3 级即可容纳 24 人。注意每分钟运营费，现金别见底。'),
  task('fifteen', 3, '招聘到 15 人', 'peakStaff', 15, 1350, 350, 'hire',
    '从 10 人增加到 15 人。前 12 名员工有现场模型，更多员工在后台按批次打包。到「经营总览」看库存和订单。'),
  task('twenty', 3, '招聘到 20 人', 'peakStaff', 20, 2800, 600, 'hire',
    '把在岗人数提高到 20。两处雇佣台的员工合并计数。工位不足先扩厂，现金不够就先接单、领奖。'),
  task('bench', 3, '升级打包台', 'bench', 1, 500, 400, 'equipment',
    '工作室正对面是生产车间。打开「设备」，用 $150 买高级打包台，提高角色和员工的打包效率。'),
  task('machine', 3, '开动打包机', 'machine', 1, 3800, 500, 'equipment',
    '花 $2,000 购入自动打包机。它每 12 秒最多处理 3 件。若设备发生故障，去「经营总览」维修。'),
  task('shop', 4, '开第一家跨境店', 'platform', 1, 6300, 550, 'trade',
    '打开「跨境物流」，花 $100 开通 Temu，增加订单来源。之后还可开通 SHEIN 和多平台经营。'),
  task('line', 4, '投产牛仔生产线', 'line', 1, 34000, 800, 'equipment',
    '花 $10,000 购入牛仔生产线。升级后每批 $6，' + batchSeconds + ' 秒产出 60 件。已开工的批次保留原产量。'),
  task('robot', 4, '升级智能仓库', 'robot', 1, 99500, 1200, 'equipment',
    '在「设备」中花 $30,000 购买自动拣货机器人。它每 15 秒最多处理 4 件。领取建仓资金，准备出海。'),
  task('port', 4, '建立美国海外仓', 'overseas', 1, 3600, 1500, 'equipment',
    '花 $100,000 开通美国海外仓。首票货需要 60 件可用库存和 $60 运费。库存不够，先到「生产」按款开工。'),
  task('empire', 4, '建立牛仔帝国', 'exports', 60, 50000, 3000, 'trade',
    '到「跨境物流」发出 60 件。正常运输需要 90 秒，货代延误时再等 60 秒。首票到仓并完成销售，你就从打包牛马逆袭成了牛仔帝国创始人。')
];
export const chapters = ['重生牛仔厂', '从一个人到一支队', '开自己的工厂', '牛仔卖到全世界'];
export const guideSteps = [
  ['重生第一天', '你重生在一家牛仔厂，成了按件计酬的打包牛马。从第一个包挣起，招到 20 人，开工厂、做跨境，把第一批牛仔裤卖到美国。'],
  ['移动和转向', '左下摇杆或 WASD 走路，拖动画面转视角。「视角」回正镜头，「奔跑」切换速度。点「地图」查看自己的黄点和各个门口。'],
  ['拣一整单', '点「带路」去仓库。走进入口松手，站着就能自动拣齐多个款号。右上方显示各款进度。拣货时扣库存，包好后才结算。'],
  ['装袋和升级', '再点「带路」到工作室黄线内。点一下打包一件，长按连续打包，松手或离开就停。键盘 E 可互动，F 打包，G 带路。每包 $1、10 经验，员工或设备每包贡献 2 经验。每升一级，角色打包速度增加 2%，最多加 50%。'],
  ['缺货和生产', '点左上「生产」选款开工。每批花 $6，' + batchSeconds + ' 秒做 30 件。每款有独立机位，能同时做不同款。已拣的货先打包，缺货款完工才入库，原单进度保留。关掉游戏也会计时。全自动会为当前订单缺的款开工，等货到继续拣。'],
  ['领取任务奖金', '右上方显示当前目标。完成后点金色「领奖」拿现金和经验，点任务标题可以查看所有步骤。已完成的任务会保留，漏领也能补领。'],
  ['自动工作和离线', '全自动负责在线移动和打包，推摇杆接管。离线挂机单独开关，切到后台或关闭网页也能计时，回来统一结算。离线有货就做，缺货就等。可在设置里允许离线自动开工，每批 $6。存档只在当前浏览器。'],
  ['从 $30 到 20 人', '站在工作室向外看，正对面是生产车间，右侧玻璃墙和工作室成直角，先到 1 号，再到 2 号。攒到 $30 招第一个人。满 6 个工位后，在「经营总览」每扩一次增加 6 个工位，扩到 3 级可招 20 人。'],
  ['经营和周转', '生产中的牛仔裤暂不计入库存。员工每包净赚约 $0.78～$0.82，另有每分钟运营费。经营总览可查账、维修、扩厂。资金断裂时可选择救助。'],
  ['建厂和出海', '升级打包台、购入打包机，开店引入订单，再建设生产线、智能仓和海外仓。最后发出首票 60 件并等到销售结算，完成主线。']
];

export function careerState() {
  return {done: [], claimed: [], peakCash: 0, peakStaff: 0, peakExpansion: 0, bonusXP: 0};
}
export function amount(s, m) {
  if (m.track in s.career) return s.career[m.track];
  if (m.track in s) return s[m.track];
  return s.equip[m.track] ? 1 : 0;
}
export function syncMissions(s) {
  const c = s.career;
  c.peakCash = Math.max(c.peakCash, s.cash, s.hired ? 3000 : 0);
  c.peakStaff = Math.max(c.peakStaff, s.staff.length);
  c.peakExpansion = Math.max(c.peakExpansion, s.expansion);
  const completed = [];
  for (let i = c.done.length; i < missions.length; i++) {
    const m = missions[i];
    if (amount(s, m) < m.goal) break;
    c.done.push(m.id);
    completed.push(m);
  }
  return completed;
}
export const currentMission = s => missions[s.career.done.length];
export const unclaimed = s => missions.filter(m => s.career.done.includes(m.id) && !s.career.claimed.includes(m.id));
export const xp = s => s.manual * 10 + s.auto * 2 + s.career.bonusXP;
export const level = s => Math.floor(Math.sqrt(1 + xp(s) / 10));
export const threshold = lv => 10 * (lv * lv - 1);
export const boost = s => Math.min(50, 2 * (level(s) - 1));
export const packTime = s => (s.equip.bench ? .28 : .45) / (1 + boost(s) / 100);

export function claim(s, id) {
  const m = unclaimed(s).find(m => m.id === id);
  if (!m) return null;
  s.career.claimed.push(id);
  s.career.bonusXP += m.xp;
  s.cash += m.cash;
  s.gross += m.cash;
  return m;
}

// Advance a saved order in chronological order. Time spent waiting for fabric
// cannot be applied to stock that only became available at the end of a break.
export function settleAway(s, now, skus) {
  shortenSavedBatches(s);
  let t = s.saved;
  const from = t, elapsed = Math.max(0,(now-from)/1000);
  s.saved = now;
  const report = {seconds:Math.floor(elapsed), picked:0, packed:0, staff:0, orders:0,
    cost:0, short:[], cash:0, xp:0, delivered:0, started:0, manufactured:0, completed:[]};
  const receive = at => {
    for (const {k,qty} of completeBatches(s,at)) {
      report.manufactured += qty;
      if (!report.completed.includes(k)) report.completed.push(k);
    }
  };
  if (!s.offline || s.bankrupt || !elapsed) {
    receive(now);
    return report.manufactured ? report : null;
  }

  const startCash = s.cash, beforeXP = xp(s);
  const staff = s.broken ? [] : [[32000,s.staff.filter(e=>!e.health||e.health==='正常').length],[12000,s.equip.machine?3:0],
    [15000,s.equip.robot?4:0]].filter(([,units]) => units);
  const nextCycle = period => from + (Math.floor((t-from)/period)+1)*period;
  const crewWork = units => {
    for (const k of skus) {
      const n = Math.min(surplus(s,k), Math.floor(s.demand), units);
      if (!n) continue;
      s.inventory[k] -= n;
      s.demand -= n;
      report.staff += n;
      s.auto += n;
      s.cash += n*82;
      s.gross += n*100;
      s.expense += n*18;
      units -= n;
      if (!units) break;
    }
  };
  const arrivals = (s.shipments || []).map(sh => ({sh, at:from+Math.max(0,Math.ceil((sh.at-s.play)*1000))}));
  function deliver() {
    for (let i=arrivals.length-1; i>=0; i--) {
      const {sh,at} = arrivals[i];
      if (at > t) continue;
      report.delivered += sh.n;
      s.cash += sh.n*245;
      s.gross += sh.n*245;
      s.exports += sh.n;
      arrivals.splice(i,1);
      s.shipments.splice(i,1);
    }
  }
  let work = Math.round((s.offlineSeconds || 0)*1000);
  receive(t);
  deliver();
  while (t < now) {
    s.career.peakCash = Math.max(s.career.peakCash, s.cash);
    if (s.offlineStock) {
      const added = queueShortage(s,t);
      report.started += added.length;
      report.cost += added.length * batchCost;
    }
    const o = s.order;
    const canPack = !s.downed && (Object.values(o.ready).some(n => n > 0) || missing(o).some(k => s.inventory[k]>0));
    if (!canPack) work = 0;
    const rate = Math.round((s.equip.bench ? 3000 : 3500) / (1+boost(s)/100));
    const bagAt = canPack ? t + Math.max(1,rate-work) : Infinity;
    // If all styles are reserved, skip idle employee cycles instead of banking them.
    const crewReady = staff.length && skus.some(k => surplus(s,k)>0);
    const cycles = crewReady ? staff.map(([period,units]) => [nextCycle(period),units]) : [];
    const until = Math.min(now, bagAt, nextFinish(s), ...cycles.map(c=>c[0]), ...arrivals.map(a=>a.at));
    if (!s.broken) {
      const ticks = Math.floor((until-from)/7000)-Math.floor((t-from)/7000);
      s.demand = Math.min(5000,s.demand + ticks*(1+s.platform));
    }
    if (canPack) work += until-t;
    t = until;
    if (t === bagAt) {
      work = 0;
      while (collectOne(s)) report.picked++;
      if (packOne(o)) {
        report.packed++;
        s.manual++;
        s.hygiene=Math.max(0,(s.hygiene??100)-3.2);
        s.cash += 100;
        s.gross += 100;
        if (Object.keys(o.need).every(k => o.need[k] === o.packed[k])) {
          s.order = newOrder(skus);
          report.orders++;
          s.orders++;
        }
      }
    }
    for (const [at,units] of cycles) if (at === t) crewWork(units);
    deliver();
    receive(t);
  }
  for (const {sh} of arrivals) sh.at -= elapsed;
  s.offlineSeconds = work/1000;
  s.career.peakCash = Math.max(s.career.peakCash, s.cash);
  report.short = shortage(s);
  report.cash = s.cash-startCash;
  report.xp = xp(s)-beforeXP;
  return report;
}
