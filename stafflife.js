// Monetary values are cents; all outcomes are fictional game economics.
export const EVENTS=[
['黑五爆单','订单突然暴涨，是否追加促销？',[['稳健接单',.90,2800,-600,1.5,'按现有产能接单，赚取增量利润','部分订单取消，产生客服成本'],['加班扩量',.58,8000,-3500,2.8,'成功抢占黑五流量','超出产能，赔偿延迟订单'],['暂缓活动',1,0,0,1,'控制风险，保持正常经营','']]],
['大客户订单','客户要求快速交付一批牛仔裤。',[['先收订金',.87,4200,-800,1.7,'订金到账，订单利润增加','客户取消，已发生打样成本'],['先发货后收款',.56,10000,-5000,2.2,'客户按期付款','客户拖欠货款，形成坏账'],['拒绝订单',1,0,0,1,'未接高风险订单','']]],
['爆款牛仔裤','一款牛仔裤突然成为热门。',[['小批追单',.85,2200,-500,1.6,'补货及时，顺利售出','热度回落，产生少量库存损失'],['大批压货',.55,6800,-2900,2.1,'抢到旺季销量','预测错误，库存积压'],['维持库存',1,0,0,1,'保持现金流','']]],
['淡季','需求下降，库存周转放慢。',[['清理库存',.84,1600,-600,.8,'促销回笼现金','折扣未带来足够订单'],['坚持原价',.50,3200,-1700,.55,'保住利润率','销量下滑，仓储费增加'],['收缩经营',1,-200,-200,.7,'缩量调整费用 $2','']]],
['平台降价','平台要求调整售价。',[['小幅让利',.80,1500,-500,.9,'以销量弥补价差','转化未改善'],['全面降价',.52,4200,-2400,1.4,'获得流量扶持','毛利下降，促销亏损'],['不参加活动',1,0,0,.75,'保留利润，流量减少','']]],
['货代延误','物流商通知船期异常。',[['切换物流商',.82,1800,-1200,1,'及时交付，避免罚款','改运失败，增加运输支出'],['继续等待',.58,3000,-2500,.85,'原航线恢复','延误罚款'],['缩小出货',1,-300,-300,.9,'取消部分出货，支付处理费','']]],
['竞争对手降价','竞争店铺开启低价活动。',[['差异化商品',.82,2300,-600,1.1,'差异化有效，订单回升','测试广告未回本'],['价格战',.48,5200,-3200,1.5,'争取到市场份额','价格战消耗利润'],['保持价格',1,0,0,.8,'不参与价格战，短期流量下降','']]],
['设备故障','设备出现故障报警。',[['专业检修',.92,-1500,-2400,1,'设备恢复，支付检修费','需要更换零件，追加维修费'],['紧急排查',.62,-800,-3600,1,'及时定位故障，支付检修费','故障复杂，追加检修费用'],['停机等待',1,0,0,.7,'设备继续停机，等待维修','']]]
];
export function makeEvent(s,random=Math.random){const pool=EVENTS.filter(e=>e[0]!=='设备故障'||(!s.broken&&(s.equip.machine||s.equip.line||s.equip.robot)));const e=pool[Math.floor(random()*pool.length)];return {name:e[0],created:s.play}}
export function eventData(p){return EVENTS.find(e=>e[0]===p?.name)}
export function outcome(p,i,random=Math.random){const e=eventData(p),a=e?.[2][i];if(!a)return null;const ok=random()<a[1];return {name:e[0],choice:a[0],chance:a[1],ok,delta:ok?a[2]:a[3],factor:ok?a[4]:Math.min(1,a[4]),reason:ok?a[5]:a[6],broken:e[0]==='设备故障'&&i===2}}
export const STYLES=['商务西服','休闲西装','工装夹克','牛仔套装','运动套装','蕾丝边吊带外搭','舞台演出服','针织衫','学院风衬衣','复古马甲'];
export const COLORS=['藏蓝','奶白','酒红','墨绿','炭黑','雾紫'];
export const PALETTE=[0x354d67,0xe6dfce,0x8e4556,0x466854,0x323439,0x877492];
export const GAITS=['自然步','轻快摆臂','摆胯步','慢步','大步','小碎步','短腿步','手杖步','轮椅移动','轻微跛行'];
export function staffProfile(e){if(!Number.isInteger(e.outfit))e.outfit=((e.id-1)*17+(e.elder?3:0)+60)%60;if(!Number.isInteger(e.gait))e.gait=((e.id-1)*7+(e.elder?7:0)+10)%10;e.health??='正常';e.recoverAt??=0;e.workload??=0;e.hygiene=Number.isFinite(e.hygiene)?Math.max(0,Math.min(100,e.hygiene)):100;return e}
export function outfitName(e){return COLORS[e.outfit%6]+STYLES[Math.floor(e.outfit/6)%10]}
export const HEALTH=[['摔倒扭伤',35,1200],['腿部骨折',100,4500],['货物砸伤昏迷',75,3500],['疲劳不适 · 输液观察',55,2000],['过劳急症',110,6000]];
export function injuryRisk(e,random=Math.random){const p=e.energy<10?.18:e.energy<25?.055:e.workload>12?.035:.005;if(random()>=p)return null;const pool=e.energy<10?[...HEALTH,['过劳猝死',0,18000]]:HEALTH.slice(0,e.workload>8?5:4);return pool[Math.floor(random()*pool.length)]}

export const ARGUMENTS=[['天天打包，累死老子了！','先休息会儿，别冲我喊！'],['你看什么看？','你忙你的，我忙我的！'],['不服打一下？','少吵两句，赶紧干活！'],['谁把我的货拿走了？','你先看看货号！'],['这么多订单，还不给休息！','我也累啊！'],['你别抢我的打包位！','这工位不是你一个人的！']];
export const dirtyAfterPack=(h,n=1)=>Math.max(0,h-n*3.2);
export const conflictChance=(a,b,safe=false)=>Math.min(.55,(.025+Math.max(0,45-a.mood)/220+Math.max(0,45-b.mood)/220+Math.max(0,35-a.energy)/240+Math.max(0,35-b.energy)/240+Math.max(0,35-a.hygiene)/180+Math.max(0,35-b.hygiene)/180)*(safe?.45:1));
export const hitPoints=(hp,damage)=>Math.max(0,Math.min(100,hp-damage));
