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
export function makeWeapons(T,world,player,scene){
 const {mesh,mat,cube,cyl,ball,M}=world,rig=new T.Group();player.body.add(rig);rig.position.set(.16,1.18,.34);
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
 const fx=new T.Group();scene.add(fx);const beamMat=new T.MeshBasicMaterial({color:0xffdf89,transparent:true,opacity:.8});const beam=new T.Mesh(new T.CylinderGeometry(.008,.008,1,6),beamMat);fx.add(beam);
 const flash=new T.Mesh(new T.SphereGeometry(.064,8,6),new T.MeshBasicMaterial({color:0xffd685}));fx.add(flash);fx.visible=false;let ttl=0;
 const arrowFX=new T.Group();scene.add(arrowFX);line(arrowFX,new T.Vector3(0,0,-.20),new T.Vector3(0,0,.20),wood,.009);add(arrowFX,ball,orange,0,0,.21,.022,.022,.027);arrowFX.visible=false;let travel=0,from=new T.Vector3(),to=new T.Vector3();
 function show(k){for(let i=1;i<models.length;i++)models[i].visible=i===k;rig.visible=k>0}
 function shot(k,source,end){if(k===3){from.copy(source);to.copy(end);arrowFX.position.copy(from);arrowFX.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),to.clone().sub(from).normalize());arrowFX.visible=true;travel=0;return}const d=end.clone().sub(source);beam.scale.y=Math.max(.001,d.length());beam.position.copy(source).add(end).multiplyScalar(.5);beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());flash.position.copy(source);fx.visible=true;ttl=.095;}
 function update(dt){ttl-=dt;if(ttl<=0)fx.visible=false;if(arrowFX.visible){travel+=dt*6;arrowFX.position.lerpVectors(from,to,Math.min(1,travel));if(travel>=1)arrowFX.visible=false}}
 show(0);return {show,shot,update};
}
