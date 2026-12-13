import {studio,workshop,offices} from './plan.js?v=1.4.0';

// Eye-level cameras share the live scene. The overview clips the roof at 2.42 m.
const views = [
  ['工作室门口','正对生产车间，向右转就是 1 号雇佣台',-5.86,-.16,-7.94,5,1.62,68],
  ['右侧玻璃办公室','1 号靠近工作室，2 号靠近生产车间',-4.48,.2,-8.98,3.78,1.42,62],
  ['从车间回望','左侧先是 2 号、再是 1 号，前面是工作室和仓库',-5.2,9.83,-6.9,.03,1.33,75],
  ['生产车间','每个机位负责一个款号，开工后亮起黄灯',-5.4,9.86,-9.98,12.65,1.31,68],
  ['全厂俯视','从工作室出发，直走去生产，右转去招聘']
];
// A narrower frame needs a different position to keep both door signs in view.
const portrait = [
  [-6.35,-.10,-7.98,4,1.52,111],
  [-4.44,.30,-8.97,4.02,1.42,89],
  [-5.15,9.2,-5.53,.1,1.05,112],
  [-5.45,9.87,-8.55,12.19,1.30,80]
];
const pins = [
  ['工作室',studio.x,-3.6],['仓库',4,-4],['生产车间',workshop.x,12.2],['物流发货',4,10],
  ...offices.map(o=>[o.n+' 号雇佣台',-12.55,o.z])
];

export function createTour(T, $, scene, onClose) {
  const wrap = $('tour'), camera = new T.PerspectiveCamera(), up = new T.Vector3(0,1,0);
  const backdrop = new T.Color(0x14252f);
  let index=0, yaw=0, pitch=0, drag=null, intro=false;
  wrap.hidden = true;
  function open(i) {
    if (wrap.hidden) intro = !$('intro').hidden;
    $('modal').hidden = true;
    $('intro').hidden = true;
    $('hud').hidden = true;
    wrap.hidden = false;
    index=(i+views.length)%views.length;
    yaw=pitch=0;
    drag=null;
    $('tourTitle').textContent = views[index][0];
    $('tourText').textContent = views[index][1];
    $('tourCount').textContent = '0' + (index+1) + ' / 0' + views.length;
    $('tourPins').hidden = index !== views.length-1;
    $('tourTip').hidden = !$('tourPins').hidden;
  }
  function close() {
    if (wrap.hidden) return;
    wrap.hidden=true;
    $('hud').hidden=false;
    $('intro').hidden=!intro;
    drag=null;
    onClose();
  }
  $('tourBack').onclick=close;
  $('tourNext').onclick=()=>open(index+1);
  $('tourPrev').onclick=()=>open(index-1);
  wrap.onpointerdown=e=>{
    if (!e.target.closest('button') && $('tourPins').hidden) {
      wrap.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    }
  };
  wrap.onpointermove=e=>{
    if (!drag || drag.id!==e.pointerId) return;
    yaw-=(e.clientX-drag.x)*.005;
    pitch=Math.min(.8,Math.max(-1,pitch-(e.clientY-drag.y)*.005));
    drag.x=e.clientX;
    drag.y=e.clientY;
  };
  wrap.onlostpointercapture=()=>{drag=null};
  function draw(world,player,now,quality) {
    const top=index===views.length-1;
    camera.aspect=innerWidth/innerHeight;
    if (top) {
      camera.near=30-2.42;
      const scale=Math.min((innerWidth-22)/28, Math.max(120,innerHeight-154)/28);
      camera.fov=2*Math.atan(innerHeight/(60*scale))*180/Math.PI;
      camera.up.set(0,0,1);
      camera.position.set(-4,30,2);
      camera.lookAt(-4,0,2);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const labels=pins.map(([title,px,pz])=>{
        const point=new T.Vector3(px,1,pz).project(camera);
        return '<span style="left:'+((point.x+1)*50)+'%;top:'+((1-point.y)*50)+'%">'+title+'</span>';
      }).join('');
      if ($('tourPins').innerHTML!==labels) $('tourPins').innerHTML=labels;
    } else {
      camera.near=.055;
      const narrow = camera.aspect<1.26;
      const [x,z,tx,tz,th,fov]=narrow?portrait[index]:views[index].slice(2);
      const width = narrow ? Math.tan(fov*Math.PI/360)*.47 : [1.09,.84,1.59,.9][index];
      camera.fov=Math.max(narrow?67:fov,2*Math.atan(width/camera.aspect)*180/Math.PI);
      camera.up.copy(up);
      camera.position.set(x,1.67,z);
      camera.lookAt(tx,th,tz);
      camera.rotateOnWorldAxis(up,yaw);
      camera.rotateX(pitch);
      camera.updateProjectionMatrix();
    }
    player.root.visible=top;
    for (const actor of world.dynamic) actor.root.visible=true;
    const bg=scene.background;
    if (top) scene.background=backdrop;
    world.draw(camera,now,quality);
    scene.background=bg;
  }
  return {open,close,draw,get active(){return !wrap.hidden}};
}
