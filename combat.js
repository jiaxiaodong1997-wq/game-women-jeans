// Fictional arcade equipment. No real weapon models or physical ballistics.
export const WEAPONS=[
 {name:'徒手',damage:25,range:1.45,delay:.52},
 {name:'训练手枪',damage:28,range:15,delay:.43},
 {name:'训练长枪',damage:42,range:20,delay:.7},
 {name:'弓箭',damage:35,range:18,delay:.85}
];
export function traceHit(T,origin,dir,limit,obstacles,actors,source){
  // Abstract gameplay collision: walls and props block the ray.
  let nearest=limit,hit=null;
  const ray=new T.Ray(origin,dir),at=new T.Vector3();
  for(const o of obstacles){
    const box=new T.Box3(new T.Vector3(o.x-o.w/2,0,o.z-o.d/2),new T.Vector3(o.x+o.w/2,o.h??2.8,o.z+o.d/2));
    const p=ray.intersectBox(box,at);
    if(p){const d=p.distanceTo(origin);if(d<nearest){nearest=d;hit=null}}
  }
  for(const target of actors){
    const p=target.position,center=new T.Vector3(p.x,p.y+(target.height??1.13),p.z);
    const point=ray.intersectSphere(new T.Sphere(center,target.radius??.43),at);
    if(!point)continue;const d=point.distanceTo(origin);
    // A third-person camera must not shoot through a wall beside the player.
    if(d>=nearest||point.distanceTo(source)>limit)continue;
    const path=point.clone().sub(source),length=path.length();
    const direct=new T.Ray(source,path.normalize());let blocked=false;
    for(const o of obstacles){const box=new T.Box3(new T.Vector3(o.x-o.w/2,0,o.z-o.d/2),new T.Vector3(o.x+o.w/2,o.h??2.8,o.z+o.d/2));const q=direct.intersectBox(box,new T.Vector3());if(q&&q.distanceTo(source)<length-.05){blocked=true;break}}
    if(!blocked){nearest=d;hit=target}
  }
  return {hit,point:ray.at(nearest,new T.Vector3())};
}
function weaponRig(T,world,parent){
 const {mesh,mat,cube,cyl,ball,M}=world,rig=new T.Group();parent.add(rig);
 const dark=mat(0x29333d,.37,.3),metal=mat(0x72828f,.28,.5),wood=mat(0x966b44,.65),orange=mat(0xf49a3e,.37),models=[null];
 const add=(p,g,m,x,y,z,w,h,d,rx=0,rz=0)=>mesh(g,m,x,y,z,w,h,d,p,0,rx,rz);
 for(let k=1;k<=2;k++){const p=new T.Group();rig.add(p);const len=k===1?.28:.59;
  add(p,cube,dark,0,.06,len*.36,.09,.10,len);
  add(p,cyl,metal,0,.06,len*.88,.055,.22,.055,Math.PI/2);
  add(p,cube,orange,0,.06,len*.88+.095,.067,.07,.045);
  add(p,cube,dark,0,-.075,.05,.075,.16,.09,.15);
  add(p,cube,metal,0,.12,len*.35,.045,.035,.15);
  if(k===2){add(p,cube,dark,0,.01,-.13,.075,.12,.25);add(p,cube,dark,0,-.065,.22,.085,.13,.1)}
  models.push(p);
 }
 const bow=new T.Group();rig.add(bow);
 const pts=Array.from({length:15},(_,i)=>{const t=(i-7)/7;return new T.Vector3(0,t*.44,.15+.19*(1-t*t))});
 const curve=new T.CatmullRomCurve3(pts);bow.add(new T.Mesh(new T.TubeGeometry(curve,22,.017,6,false),wood));
 const line=(p,a,b,m,r)=>{const d=b.clone().sub(a);const obj=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),6),m);obj.position.copy(a).add(b).multiplyScalar(.5);obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());p.add(obj)};
 line(bow,pts[0],pts.at(-1),metal,.004);line(bow,new T.Vector3(0,0,.04),new T.Vector3(0,0,.54),wood,.008);
 add(bow,ball,orange,0,0,.55,.021,.021,.027);models.push(bow);

 const tips=[0,.34,.615,.55]; // display coordinates only
 function show(k){for(let i=1;i<models.length;i++)models[i].visible=i===k;rig.visible=k>0}
 show(0);return {rig,models,tips,show};
}
export function makeWeapons(T,world,player,scene,camera=null){
 const {mesh,mat,cube,cyl,ball}=world,third=weaponRig(T,world,player.body);
 third.rig.position.set(.16,1.18,.34);
 const view=camera?weaponRig(T,world,camera):null;
 let equipped=0,recoil=0,bob=0;
 if(view){
  // Camera-local forearms and gripping hands, rendered separately from the body.
  const hand=mat(0xd5a482,.82),sleeve=mat(0xe4dfd4,.87),cuff=mat(0xd2cec6,.8);
  const add=(g,m,x,y,z,sx,sy,sz,rx=0,rz=0)=>mesh(g,m,x,y,z,sx,sy,sz,view.rig,0,rx,rz);
  for(const s of [-1,1]){
   add(ball,sleeve,s*.15,-.31,-.10,.085,.16,.09,-.48,s*.15);
   add(ball,cuff,s*.12,-.22,-.025,.077,.055,.07,-.5);
   add(ball,hand,s*.10,-.155,.035,.061,.13,.059,-.68,s*.20);
   add(ball,hand,s*.055,-.055,.105,.061,.073,.043,-.2,s*.22);
   for(let i=0;i<4;i++)add(ball,hand,s*.035,-.075+i*.024,.139,.038,.016,.031,0,s*.18);
   add(ball,hand,s*.105,-.015,.087,.026,.06,.027,0,-s*.35);
  }
  view.rig.rotation.y=Math.PI;
  view.rig.traverse(o=>{o.layers.set(1);o.castShadow=false;o.receiveShadow=false;if(o.isMesh){o.material=o.material.clone();o.material.depthTest=false;o.material.depthWrite=false;o.renderOrder=100}});
  camera.layers.enable(1);scene.add(camera);
 }
 // Pooled short-lived effects so simultaneous NPC and player shots remain visible.
 const pool=[],gold=new T.MeshBasicMaterial({color:0xffe4ae,transparent:true,opacity:.8,depthWrite:false});
 const orange=new T.MeshBasicMaterial({color:0xff9d3f,transparent:true,opacity:.85,depthWrite:false});
 const pale=new T.MeshBasicMaterial({color:0xfff9dc,transparent:true,opacity:.95,depthWrite:false});
 for(let i=0;i<12;i++){
  const root=new T.Group();scene.add(root);
  const bolt=new T.Mesh(new T.SphereGeometry(.016,8,6),gold.clone());root.add(bolt);
  const tracer=new T.Mesh(new T.CylinderGeometry(.009,.003,1,6),gold.clone());root.add(tracer);
  const flash=new T.Group();root.add(flash);
  for(let j=0;j<5;j++){const spark=new T.Mesh(new T.ConeGeometry(.045,.24,6),j%2?pale:orange);spark.rotation.set(Math.PI/2+(j-2)*.21,0,j*.85);flash.add(spark)}
  const lamp=new T.PointLight(0xffc079,0,2.8,2);flash.add(lamp);
  const smoke=new T.Mesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0xaca8a2,transparent:true,opacity:.22,depthWrite:false}));root.add(smoke);
  const impact=new T.Group();root.add(impact);const particles=[];
  for(let j=0;j<9;j++){const q=new T.Mesh(new T.SphereGeometry(.022,5,4),j%2?orange:pale);impact.add(q);particles.push(q)}
  const arrow=new T.Group();root.add(arrow);mesh(cyl,mat(0x916b43,.65),0,0,0,.015,.40,.015,arrow,0,Math.PI/2);mesh(ball,mat(0xf29c45,.4),0,0,.20,.023,.023,.035,arrow);
  root.visible=false;pool.push({root,bolt,tracer,flash,lamp,smoke,impact,particles,arrow,age:10,source:new T.Vector3(),end:new T.Vector3(),dir:new T.Vector3(),duration:.1,kind:1,hit:false});
 }
 let cursor=0;
 function show(k,first=false){equipped=k;third.show(first?0:k);if(view)view.show(first?k:0)}
 function shot(k,source,end,hit=false,local=false){
  const fx=pool[cursor++%pool.length];fx.root.visible=true;fx.age=0;fx.kind=k;fx.hit=hit;fx.source.copy(source);fx.end.copy(end);
  const d=end.clone().sub(source),length=d.length();fx.dir.copy(length>.001?d.normalize():new T.Vector3(0,0,-1));
  fx.duration=k===3?Math.max(.09,Math.min(.38,length*.025)):Math.max(.045,Math.min(.16,length*.009));
  fx.flash.position.copy(source);fx.flash.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),fx.dir);fx.flash.visible=k!==3;fx.lamp.intensity=k===3?0:3.5;
  fx.smoke.position.copy(source);fx.smoke.scale.setScalar(.035);fx.smoke.material.opacity=.2;fx.impact.position.copy(end);fx.impact.visible=false;
  fx.bolt.visible=k!==3;fx.tracer.visible=k!==3;fx.arrow.visible=k===3;fx.arrow.position.copy(source);fx.arrow.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),fx.dir);
  if(local)recoil=1;
 }
 function update(dt,moving=false){
  recoil=Math.max(0,recoil-dt*6);bob+=dt*(moving?10:2.2);
  if(view){const r=recoil;view.rig.position.set(.22+Math.sin(bob)*.009,-.255+Math.cos(bob*2)*.006+r*.048,-.60+r*.075);view.rig.rotation.set(-r*.10,Math.PI,Math.sin(bob)*.006);if(equipped===3)view.rig.position.x=.16}
  for(const fx of pool){if(!fx.root.visible)continue;fx.age+=dt;const t=Math.min(1,fx.age/fx.duration),p=fx.source.clone().lerp(fx.end,t),tail=fx.source.clone().lerp(fx.end,Math.max(0,t-.24));
   fx.bolt.visible=fx.kind!==3&&t<1;fx.bolt.position.copy(p);fx.tracer.visible=fx.kind!==3&&t<1;
   const d=p.clone().sub(tail);fx.tracer.position.copy(p).add(tail).multiplyScalar(.5);fx.tracer.scale.y=Math.max(.001,d.length());if(d.lengthSq()>.000001)fx.tracer.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
   fx.arrow.visible=fx.kind===3&&t<1;fx.arrow.position.copy(p);fx.flash.visible=fx.kind!==3&&fx.age<.055;fx.lamp.intensity=fx.flash.visible?3.5*(1-fx.age/.055):0;
   fx.smoke.visible=fx.kind!==3&&fx.age<.28;fx.smoke.position.copy(fx.source).addScaledVector(fx.dir,fx.age*.18);fx.smoke.position.y+=fx.age*.19;fx.smoke.scale.setScalar(.03+fx.age*.19);fx.smoke.material.opacity=.21*Math.max(0,1-fx.age/.28);
   const q=fx.age-fx.duration;fx.impact.visible=q>=0&&q<.18&&fx.hit;for(let j=0;j<fx.particles.length;j++){const a=j*2.4;fx.particles[j].position.set(Math.cos(a)*q*.65,Math.sin(a)*q*.6+.02,Math.sin(a*1.5)*q*.65);fx.particles[j].scale.setScalar(Math.max(.05,1-q*5))}
   if(q>.32)fx.root.visible=false;
  }
 }
 function muzzle(k){if(!view||!view.rig.visible)return null;view.rig.updateWorldMatrix(true,false);return view.rig.localToWorld(new T.Vector3(0,.06,view.tips[k]||.35))}
 return {show,shot,update,muzzle,hideView:()=>{if(view)view.rig.visible=false}};
}
export function attachNpcWeapon(T,world,a){const r=weaponRig(T,world,a.body);r.rig.position.set(.16,1.18,.34);return {show:r.show,rig:r.rig};}
