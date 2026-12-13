import {studio, workshop, officeWall, offices} from './plan.js?v=1.4.0';
import {
  forms
} from './forms.js';
import {
  surfaces,
  floorSurface
} from './materials.js?v=1.6.0';
import {
  bay, packing
} from './orders.js?v=1.3.0';

export function makeFactory(T, renderer, scene, SKUS) {
  const obs = [],
    targets = [],
    fans = [],
    crew = [],
    dynamic = [],
    batches = new Map();
  const cube = new T.BoxGeometry(1, 1, 1),
    ball = new T.SphereGeometry(1, 10, 7),
    cyl = new T.CylinderGeometry(.5, .5, 1, 16),
    tmp = new T.Object3D();

  function mat(c, r = .72, m = 0, extra = {}) {
    return new T.MeshStandardMaterial({
      color: c,
      roughness: r,
      metalness: m,
      ...extra
    })
  }

  function tex(w, h, fn) {
    let c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    let ctx = c.getContext('2d');
    fn(ctx, w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = Math.min(12, renderer.capabilities.getMaxAnisotropy());
    return t
  }
  let seed = 2371;

  function rnd() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296
  }
  const {
    profile,
    packet,
    sackGeo
  } = forms(T);
  const {
    M,
    cloth
  } = surfaces(T, renderer, scene, tex, mat, rnd);
  const contact = [],
    warehouseOnly = new T.Group();
  scene.add(warehouseOnly);
  let rackBatch = false;

  function mesh(g, m, x, y, z, sx, sy, sz, parent = scene, ry = 0, rx = 0, rz = 0) {
    const a = new T.Mesh(g, m);
    a.position.set(x, y, z);
    a.scale.set(sx, sy, sz);
    a.rotation.set(rx, ry, rz);
    a.castShadow = true;
    a.receiveShadow = true;
    parent.add(a);
    return a
  }

  function batch(g, m, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
    const k = g.uuid + m.uuid + (rackBatch ? "-r" : "");
    let b = batches.get(k);
    if (!b) {
      b = {
        g,
        m,
        arr: [],
        rackBatch
      };
      batches.set(k, b)
    }
    tmp.position.set(x, y, z);
    tmp.scale.set(sx, sy, sz);
    tmp.rotation.set(rx, ry, rz);
    tmp.updateMatrix();
    b.arr.push(tmp.matrix.clone())
  }

  function box(x, y, z, w, h, d, m, solid = false, ry = 0) {
    batch(cube, m, x, y, z, w, h, d, ry);
    if (solid) obs.push({
      x,
      z,
      w: Math.abs(Math.cos(ry)) * w + Math.abs(Math.sin(ry)) * d,
      d: Math.abs(Math.cos(ry)) * d + Math.abs(Math.sin(ry)) * w,
      h: y + h / 2
    })
  }

  function obstacle(x, z, w, d, h) {
    obs.push({
      x,
      z,
      w,
      d,
      h
    })
  }

  function flush() {
    for (const {
        g,
        m,
        arr,
        rackBatch
      }
      of batches.values()) {
      const im = new T.InstancedMesh(g, m, arr.length);
      arr.forEach((a, i) => im.setMatrixAt(i, a));
      im.castShadow = ![M.wall, M.glass, M.frost, M.light, M.ceiling, M.beam, M.window, M.curtain, M.metal, M.barcode, M
        .pipe
      ].includes(m);
      im.receiveShadow = true;
      im.computeBoundingSphere();
      (rackBatch ? warehouseOnly : scene).add(im);
    }
    batches.clear();
  }

  function pipe(x, y, z, d, h, m, axis = 'y') {
    batch(cyl, m, x, y, z, d, h, d, 0, axis === 'z' ? Math.PI / 2 : 0, axis === 'x' ? Math.PI / 2 : 0);
  }

  function flat(m, x, y, z, w, h, ry = 0, rx = 0) {
    const a = mesh(new T.PlaneGeometry(w, h), m, x, y, z, 1, 1, 1, scene, ry, rx);
    a.castShadow = false;
    return a;
  }

  function plaque(id, title, en, x, y, z, w, ry = 0) {
    const t = tex(768, 168, (c, W, H) => {
      c.fillStyle = '#112c40';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#efba60';
      c.fillRect(0, 0, 9, H);
      c.font = 'bold 94px Noto,sans-serif';
      c.fillText(id, 33, 117);
      c.fillStyle = '#66808c';
      c.fillRect(180, 27, 2, 112);
      c.fillStyle = '#fff9ef';
      c.font = 'bold 71px Noto,sans-serif';
      c.fillText(title, 218, 90, 535);
      c.font = 'bold 32px Noto,sans-serif';
      c.fillStyle = '#a9cbd6';
      c.fillText(en, 222, 139, 520);
    });
    const h = w * 168 / 768;
    box(x, y, z, w + .036, h + .027, .058, M.black, false, ry);
    flat(new T.MeshBasicMaterial({
      map: t
    }), x + Math.sin(ry) * .032, y, z + Math.cos(ry) * .032, w, h, ry);
  }

  function wall(x, z, w, d, glass = false) {
    box(x, 1.67, z, w, 3.34, d, glass ? M.glass : M.wall, true);
    let hor = w > d;
    const strip = (y, h, m, t = .024) => box(x, y, z, w + (hor ? 0 : t), h, d + (hor ? t : 0), m);
    strip(.07, .14, M.metal);
    strip(3.24, .078, M.metal);
    if (glass) {
      strip(1.18, .98, M.frost, .008);
      for (const y of [.6, 1.75]) strip(y, .022, M.frost, .011);
    }
    const L = hor ? w : d,
      count = Math.ceil(L / (glass ? 1.6 : 1.22));
    for (let i = 1; i < count; i++) {
      const u = L * (i / count - .5);
      box(x + (hor ? u : 0), 1.66, z + (hor ? 0 : u), hor ? (glass ? .042 : .009) : w + .014, 3.26, hor ? d + .014 : (
        glass ? .042 : .009), glass ? M.metal : M.beam);
    }
  }

  function wallWithDoors(z, start, end, doors, glass = false) {
    let a = start;
    for (let [l, r] of [...doors, [end, end]]) {
      if (l > a) wall((a + l) / 2, z, l - a, .12, glass);
      if (l === r) break;
      box((r + l) / 2, 3.02, z, r - l, .65, .13, M.wall);
      for (let x of [l, r]) box(x, 1.35, z, .076, 2.7, .18, M.silver);
      box((l + r) / 2, 2.7, z, r - l, .055, .18, M.metal);
      a = r;
    }
  }
  // L-shaped hall. The office facade is a separate wall, perpendicular to
  // the studio front. The same door coordinates drive the map and the AI.
  function officeDoor({n,x,z,width}) {
    const left = z - width/2, right = z + width/2;
    const first = (n-1)*workshop.z/2, last = n*workshop.z/2;
    wall(x, (first+left)/2, .12, left-first, true);
    wall(x, (last+right)/2, .12, last-right, true);
    box(x, 3.02, z, .14, .65, width, M.wall);
    box(x, 2.695, z, .18, .058, width, M.metal);
    for (const edge of [left,right]) {
      box(x, 1.35, edge, .172, 2.7, .062, M.silver);
      box(x+.091, .07, edge, .038, .14, .12, M.black);
    }
    // Brushed metal pull on the parked sliding panel.
    box(x+.085, 1.33, left-.63, .018, 2.64, 1.2, M.glass);
    box(x+.096, 1.16, left-.63, .012, 1.02, 1.2, M.frost);
    pipe(x+.17, 1.14, left-.18, .032, .56, M.silver);
    for (const y of [.923,1.357]) pipe(x+.13, y, left-.18, .022, .097, M.metal, 'x');
    plaque('0'+n, n+' 号雇佣台', n===1?'HIRING  /  TEAM':'FULL-SERVICE PACKING',
      x+.105, 2.955, z, 1.96, Math.PI/2);
    plaque('0'+n, n===1?'招聘 · 普通员工':'全托打包区', 'EXIT  /  MAIN HALL',
      x-.11, 2.955, z, 1.93, -Math.PI/2);
    for (const side of [-1,1]) box(x-.7,.007,z+side*.8,1.38,.007,.034,M.tape);
    box(x-1.39,.007,z,.034,.007,1.63,M.tape);
    targets.push({type:'hire', office:n, x:x-.94, z, name:n===1?'1 号雇佣台':'2 号雇佣台 · 全托打包区'});
  }
  wall(9,-4.55,.14,12.9);
  wall(9,4.95,.14,1.5);
  wall(9,12.15,.14,5.7);
  // Two new accessible rooms on the right of the main hall.
  wall(13.9,5.65,.14,14.7);wall(11.45,-1.7,4.9,.14);wall(11.45,13,4.9,.14);
  wall(11.45,5.7,4.9,.14);
  box(11.45,3.4,5.65,4.9,.12,14.7,M.ceiling);
  box(11.45,-.055,5.65,4.9,.11,14.7,M.desk);
  for(let x=9.25;x<13.9;x+=.58)for(let z=-1.4;z<13;z+=.58){box(x,.005,z,.565,.011,.565,M.desk)}
  for(const z of [1.4,4,8,11.4])box(11.5,3.25,z,1.85,.06,.46,M.light);
  plaque('05','员工医务室','FIRST AID',9.08,2.9,6.9,2.05,Math.PI/2);
  plaque('06','淋浴 · 休息','SHOWERS / REST',8.88,2.9,3.2,2.05,-Math.PI/2);
  wall(-17, 7.5, .14, 15);
  wall(0, -11, 18, .14);
  wall(-4, 15, 26, .14);
  wall(-1, -5.5, .13, 11);
  wall(officeWall, -5.5, .13, 11);
  wall(-13, 0, 8, .14);
  wall(-13, workshop.z/2, 8, .13, true);
  for (const office of offices) officeDoor(office);
  box(officeWall+.072, 1.666, workshop.z/2, .265, 3.33, .4, M.beam, true);
  const opening = door => [[door.x-door.width/2, door.x+door.width/2]];
  wallWithDoors(studio.z, officeWall, -1, opening(studio), true);
  wallWithDoors(0, -1, 9, [[bay.left, bay.right]]);
  wallWithDoors(workshop.z, -17, -1, opening(workshop));
  wall(-1, 10, .12, 10);
  wallWithDoors(5, -1, 9, [[2.9, 5.1]]);
  plaque('01', '工作室 · 打包', 'STUDIO  /  PACKING', studio.x, 2.91, .102, 2.04);
  plaque('02', '仓库拣货区', 'WAREHOUSE', bay.x, 2.91, .102, 2.12);
  plaque('03', '生产车间', 'PRODUCTION', workshop.x, 2.91, workshop.z-.105, 2.16, Math.PI);
  plaque('04', '物流发货', 'DISPATCH', 4, 2.91, 4.9, 1.96, Math.PI);
  plaque('01', '工作室  →', 'EXIT  /  PACKING', bay.x, 2.98, -.11, 2.08, Math.PI);
  plaque('↑', '车间  ·  雇佣 →', 'WORKSHOP  /  HIRING', studio.x, 2.94, -.11, 2.30, Math.PI);
  plaque('↑', '工作室  ·  仓库', 'STUDIO  /  WAREHOUSE', workshop.x, 2.94, workshop.z+.11, 2.35);

  function windowWall(x, z, w) {
    const dir = Math.sign(-z);
    flat(M.window, x, 1.9, z + dir * .094, w, 2.35, dir > 0 ? 0 : Math.PI);
    for (let y of [.72, 2.35, 3.08]) box(x, y, z + dir * .14, w, .043, .065, M.silver);
    for (let i = 0; i <= 6; i++) box(x + (i / 6 - .5) * w, 1.9, z + dir * .14, .045, 2.38, .065, M.silver);
    box(x, .69, z + dir * .21, w + .08, .075, .34, M.desk);
    pipe(x, 3.12, z + dir * .31, .035, w + .2, M.metal, 'x');
    for (let side of [-1, 1]) {
      for (let j = 0; j < 12; j++) {
        let r = j * .43,
          xx = x + side * (w / 2 - j * .088);
        batch(cube, M.curtain, xx, 1.78, z + dir * (.29 + .039 * Math.sin(r * 5)), .144, 2.63 + rnd() * .037, .017, (j %
          2 ? .77 : -.77));
      }
    }
  }
  for (let x of [-5, 3.9]) windowWall(x, -11, x < 0 ? 5.94 : 7.63);
  for (const {z} of offices) {
    flat(M.window, -16.90, 1.918, z, 3.48, 2.22, Math.PI/2);
    for (const side of [-1,0,1]) box(-16.84, 1.92, z+side*1.735, .05, 2.24, .046, M.silver);
    box(-16.82, .79, z, .28, .09, 3.58, M.desk);
  }
  for (const x of [-13, -5, 4]) windowWall(x, 15, 6.68);
  box(-4, 3.4, 2, 26, .12, 26, M.ceiling);
  for (const [cx, cz, w, d] of [
      [-5, -5.5, 8, 11],
      [-13, workshop.z/2, 8, workshop.z]
    ]) {
    for (let i = 0; i <= 13; i++) box(cx + (i / 13 - .5) * w, 3.333, cz, .013, .015, d, M.metal);
    const count = Math.round(d / .61);
    for (let j = 0; j <= count; j++) box(cx, 3.333, cz + (j / count - .5) * d, w, .016, .013, M.metal);
    for (let x of [cx - 2.46, cx, cx + 2.46])
      for (let j = 2; j < count; j += 4) {
        let zz = cz + ((j + .5) / count - .5) * d;
        box(x, 3.322, zz, .616, .04, d / count, M.silver);
        box(x, 3.294, zz, .57, .016, d / count - .055, M.light);
      }
  }
  for (let z of [-9, -5.85, -2, 7.1, 10.5, 13.7]) {
    box(4, 3.21, z, 10, .27, .27, M.beam);
    for (let x of [1.22, 3.93, 6.63]) {
      box(x, 3.041, z, 1.36, .062, .139, M.metal);
      for (let dz of [-.04, .04]) pipe(x, 2.991, z + dz, .043, 1.29, M.light, 'x');
    }
  }
  for (const z of [10.4, 13.6]) {
    box(-9, 3.21, z, 16, .27, .27, M.beam);
    for (const x of [-15, -12, -8.9, -5.375, -2.4]) {
      box(x, 3.04, z, 1.46, .07, .161, M.metal);
      pipe(x, 2.99, z, .05, 1.37, M.light, 'x');
    }
  }
  for (let x of [-8.5, -5.1, -1.5, 2.5, 6, 8.7]) {
    box(x, 3.215, 2.5, .27, .25, 5, M.beam);
    box(x, 3.06, 2.5, .18, .059, 1.69, M.metal);
    box(x, 3.018, 2.5, .145, .04, 1.6, M.light);
  }
  for (let z of [.65, 4.49]) {
    pipe(0, 3.156, z, .086, 17.91, M.pipe, 'x');
    for (let x = -8.7; x < 9; x += 2.2) {
      pipe(x, 3.156, z, .11, .05, M.black, 'x');
      pipe(x, 3.24, z, .022, .14, M.metal);
      pipe(x + .16, 3.083, z, .027, .158, M.pipe);
      pipe(x + .16, 3.009, z, .066, .02, M.silver);
    }
  }
  for (const z of [5.25, 8.38]) {
    box(-5,3.19,z,8,.29,.28,M.beam);
    for (const x of [-7.2,-3.1]) {
      box(x,3.03,z,1.57,.06,.145,M.metal);
      pipe(x,2.99,z,.046,1.51,M.light,'x');
    }
  }
  pipe(-8.25,3.025,4.7,.082,9.38,M.pipe,'z');
  for (let z=.38;z<9.4;z+=1.65) {
    pipe(-8.25,3.025,z,.11,.06,M.black,'z');
    pipe(-8.25,3.165,z,.02,.3,M.metal);
  }
  for (const [x,z] of [[-6.6,2.45],[-3.3,2.5],[.54,2.5],[4.4,2.5],[7.4,2.5],[-5.375,6.75]]) {
    const fan = new T.Group();
    fan.position.set(x, 2.87, z);
    scene.add(fan);
    pipe(x, 3.12, z, .037, .445, M.silver);
    pipe(x, 2.864, z, .21, .131, M.desk);
    for (let i = 0; i < 3; i++) {
      let a = i * 2 * Math.PI / 3;
      mesh(cube, M.desk, Math.sin(a) * .39, -.071, Math.cos(a) * .39, .127, .027, .635, fan, a);
    }
    fans.push(fan);
  }

  function pile(x, y, z, n, idx = 0, scale = 1, shipping = false, ry = 0) {
    for (let i = 0; i < n; i++) {
      const X = x + (rnd() - .5) * .061,
        Z = z + (rnd() - .5) * .052,
        h = .079 * scale;
      const a = ry + (rnd() - .5) * (rackBatch ? .207 : .39),
        Y = y + h * (.48 + i * .886);
      const material = shipping ? M.purple : M.denim[(idx + (rnd() < .22 ? 1 : 0)) % 8];
      batch(packet, material, X, Y, Z, (.525 + rnd() * .047) * scale, h, (.39 + rnd() * .058) * scale, a, (rnd() - .5) *
        .094, (rnd() - .5) * .123);
      if (i === n - 1 || (!rackBatch && rnd() < .12)) {
        const angle = a + .15;
        box(X + .12 * scale * Math.cos(angle) + .2 * scale * Math.sin(angle), Y + .002, Z + .207 * scale * Math.cos(
          angle) - .12 * scale * Math.sin(angle), .089 * scale, .042 * scale, .007 * scale, M.barcode, false, angle);
      }
      if (i === n - 1) box(X + .085 * scale, Y + h * .524, Z + .046 * scale, .14 * scale, .003, .086 * scale, M.barcode,
        false, a);
    }
  }

  function sack(x, z, scale = 1, idx = 2, height = 1) {
    const w = .92 * scale,
      h = height * (.77 + rnd() * .12) * scale;
    batch(sackGeo, M.sack, x, 0, z, w, h, w * .93, rnd() * .73 - .34);
    const n = 2 + Math.floor(rnd() * 5);
    pile(x, h * .839, z, n, idx, scale * 1.24, false, rnd() * .72 - .36);
    if (n > 2) pile(x + .035, h * .84 + n * .087 * scale, z, 2, idx, scale * 1.11, false, rnd() * .6 - .33);
    obstacle(x, z, w * .963, w * .87, h + .13 + n * .077);
  }

  function carton(x, z, n = 2) {
    for (let j = 0; j < n; j++) {
      let a = (rnd() - .5) * .084;
      box(x + (rnd() - .5) * .035, .285 + j * .57, z, .666, .57, .545, M.box, false, a);
      box(x, .572 + j * .57, z, .072, .006, .544, M.stripe, false, a);
    }
    obstacle(x, z, .67, .56, n * .57);
  }

  function pallet(x, z, layers = 4) {
    for (let i = 0; i < layers; i++) {
      let h = .168 * i;
      for (let j = -1; j <= 1; j++) {
        box(x + j * .516, h + .025, z, .162, .05, .974, M.blue);
        for (let k = -1; k <= 1; k++) box(x + j * .509, h + .081, z + .401 * k, .16, .098, .165, M.blue);
      }
      for (let k = -5; k <= 5; k++) box(x + k * .109, h + .146, z, .071, .044, .97, M.blue);
      for (let k = -3; k <= 3; k++) box(x, h + .144, z + k * .155, 1.19, .038, .04, M.blue);
    }
    obstacle(x, z, 1.2, .98, layers * .168);
  }

  function table(x, z, w = 1.6, d = .76) {
    box(x, .79, z, w, .048, d, M.desk, true);
    box(x, .748, z, w - .06, .052, d - .055, M.silver);
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        const xx = x + a * (w / 2 - .075),
          zz = z + b * (d / 2 - .075);
        box(xx, .38, zz, .045, .76, .045, M.metal);
        box(xx, .023, zz, .062, .046, .062, M.black);
        contact.push({
          x: xx,
          z: zz,
          w: .06,
          d: .06,
          h: .24
        });
      }
  }

  function stool(x, z) {
    pipe(x, .459, z, .38, .062, M.wood);
    pipe(x, .407, z, .32, .045, M.wood);
    for (let a of [-1, 1]) {
      for (let b of [-1, 1]) batch(cyl, M.wood, x + a * .124, .211, z + b * .124, .045, .434, .045, 0, -b * .115, a *
        .115);
      box(x + a * .125, .172, z, .022, .022, .267, M.wood);
      box(x, .145, z + a * .125, .268, .022, .022, M.wood);
    }
    contact.push({
      x,
      z,
      w: .36,
      d: .36,
      h: .42
    });
  }

  function monitor(x, z, a) {
    const s = Math.sin(a),
      c = Math.cos(a);
    box(x, .824, z, .25, .019, .18, M.black, false, a);
    box(x, .954, z, .059, .265, .05, M.metal, false, a);
    box(x, 1.176, z, .575, .348, .043, M.black, false, a);
    box(x + s * .024, 1.18, z + c * .024, .55, .316, .007, M.screen, false, a);
    box(x + s * .344, .833, z + c * .344, .422, .027, .135, M.black, false, a);
    for (let i = 0; i < 5; i++) box(x + s * (.287 + .026 * i), .85, z + c * (.287 + .026 * i), .4, .006, .018, M.metal,
      false, a);
    batch(ball, M.black, x + s * .34 + c * .31, .838, z + c * .34 - s * .31, .038, .022, .058, a);
  }

  function plant(x, y, z, s = 1) {
    pipe(x, y + .07 * s, z, .177 * s, .138 * s, M.paper);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39;
      batch(ball, M.green, x + .07 * s * Math.sin(a), y + (.187 + .05 * rnd()) * s, z + .07 * s * Math.cos(a), .048 * s,
        .028 * s, .116 * s, a, -rnd() * .92);
    }
  }

  function officeDesk(x, z, a = 0, elder = false, width = 1.74) {
    const s = Math.sin(a),
      c = Math.cos(a);
    table(x, z, Math.abs(s) > .5 ? .85 : width, Math.abs(s) > .5 ? width : .85);
    monitor(x - s * .116, z - c * .116, a);
    box(x + c * .57, .864, z - s * .57, .254, .102, .24, M.paper, false, a);
    box(x + c * .57, .92, z - s * .57, .252, .012, .229, M.blue, false, a);
    box(x + c * .562, .32, z - s * .562, .204, .573, .41, M.black, false, a);
    if (rnd() < .57) plant(x - c * .64, .815, z + s * .64);
    else pile(x - c * .565, .817, z + s * .565, 3, 1, .72, false, a);
    pipe(x - c * .382, .907, z + s * .382, .079, .18, M.desk);
    pipe(x - c * .382, 1.005, z + s * .382, .081, .023, M.black);
    let sx = x + s * .708,
      sz = z + c * .708;
    box(sx, .433, sz, .453, .081, .442, M.leather, false, a);
    box(sx + s * .217, .785, sz + c * .217, .443, .63, .069, M.leather, false, a);
    pipe(sx, .193, sz, .073, .385, M.metal);
    for (let i = 0; i < 5; i++) {
      let t = i * 1.257;
      box(sx + .124 * Math.sin(t), .084, sz + .124 * Math.cos(t), .038, .042, .26, M.black, false, t);
      batch(ball, M.black, sx + .25 * Math.sin(t), .039, sz + .25 * Math.cos(t), .044, .04, .042);
    }
    obstacle(sx, sz, .47, .47, 1.36);
    crew.push({
      x: sx,
      z: sz,
      angle: a + Math.PI,
      elder
    });
  }

  // Workroom. Keep the central aisle open between the door and the window sofa.
  for (const z of [-8.84, -6.61, -4.38, -2.14]) officeDesk(-8.04, z, Math.PI / 2);
  const packTarget = {
    type: 'pack',
    x: packing.x,
    z: packing.z,
    name: '打包台'
  };
  targets.push(packTarget);
  table(-2.01, -7.9, 1.055, 2.88);
  stool(-2.16, packing.z);
  // Leave the floor in front of the bench clear for standing work.
  for (const [z, sign] of [[packing.front, -1], [packing.back, 1]]) {
    box(packing.left + .33, .005, z, .66, .007, .045, M.tape);
    box(packing.left, .005, z + sign * .33, .045, .007, .66, M.tape);
  }
  pile(-2.003, .818, -8.93, 7, 1, .95, false, .12);
  pile(-1.85, .01, -8.86, 6, 1, 1.03, false, .32);
  pile(-1.85, .009, -6.85, 7, 2, .98, false, -.28);
  pile(-1.77, .82, -6.81, 4, 0, .66, false, -.38);
  sack(-1.77, -6.04, .9, 0, .97);
  for (let j = 0; j < 2; j++) pile(-2.83 + j * .12, .007, -3.41 + j * .65, 5, 2, .92, false, -.47);
  obstacle(-2.75, -3.09, .73, 1.15, .46);

  pile(-1.78, .82, -8.36, 3, 5, .71);
  const wrap = new T.Group();
  scene.add(wrap);
  wrap.position.set(-2.248, .844, -7.943);
  const jeans = mesh(packet, M.denim[1], 0, 0, 0, .439, .062, .334, wrap, Math.PI / 2);
  const mailer = mesh(packet, M.purple, 0, 0, 0, .467, .071, .361, wrap, Math.PI / 2);
  const sticker = mesh(cube, M.barcode, 0, .039, .072, .112, .004, .084, wrap);

  function wrapParcel(phase, worker) {
    const f = Math.min(1, Math.max(0, (phase - .13) * 1.72));
    jeans.visible = f < .97;
    mailer.visible = f > .02;
    sticker.visible = phase > .72;
    mailer.scale.x = .467 * f;
    mailer.position.z = (1 - f) * .235;
    // Near the tape, fold in hand instead of reaching across empty space.
    const p = worker?.position;
    if (p && Math.hypot(p.x + 2.248, p.z - packing.z) > .79) {
      const face = worker.rotation.y;
      wrap.position.set(p.x + .53 * Math.sin(face), .865, p.z + .53 * Math.cos(face));
      wrap.rotation.y = face - Math.PI / 2;
    } else {
      wrap.rotation.y = 0;
      wrap.position.set(-2.248 - .064 * Math.sin(phase * Math.PI), .844,
        packing.z + .27 * Math.max(0, (phase - .76) / .24));
    }
    wrap.scale.y = .96 - .16 * Math.sin(phase * Math.PI);
  }
  wrapParcel(0);
  pile(-2.11, .818, -6.83, 2, 1, 1.02, true);
  box(-1.711, .963, -7.09, .285, .293, .32, M.black);
  box(-1.755, 1.039, -7.09, .29, .088, .303, M.paper);
  box(-1.98, .884, -7.09, .227, .006, .13, M.barcode);
  const roll = new T.TorusGeometry(.075, .021, 7, 28);
  for (let i = 0; i < 3; i++) batch(roll, M.tape, -2.364, .844 + i * .038, -8.46, 1, 1, 1, 0, Math.PI / 2);
  box(-2.31, .846, -7.254, .147, .057, .097, M.tape);
  const manifest = tex(256, 336, (c, w, h) => {
    c.fillStyle = '#fbfaf2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#345675';
    c.fillRect(0, 0, w, 42);
    c.fillStyle = '#f6fbff';
    c.font = 'bold 23px Noto,sans-serif';
    c.fillText('每日出库记录', 24, 30);
    for (let j = 0; j < 13; j++) {
      c.fillStyle = j % 2 ? '#eee9e0' : '#d0dce2';
      c.fillRect(16, 58 + j * 20, 224, 18);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = '#334453';
        c.fillRect(21 + i * 56, 64 + j * 20, 7 + rnd() * 32, 4)
      }
    }
  });
  for (let j = 0; j < 2; j++) flat(mat(0xffffff, .77, 0, {
    map: manifest
  }), -1.095, 1.36, -7.89 + j * .309, .278, .374, -Math.PI / 2);
  for (let x of [1.88, 5.91]) {
    box(x, 1.36, .07, .152, .094, .04, M.paper);
    for (let i of [-1, 1]) box(x + i * .033, 1.361, .098, .041, .059, .019, M.desk);
    box(x, 2.352, .077, .017, 1.89, .028, M.silver);
  }
  plaque('01', '打包台', 'PACKING', -1.112, 1.96, -7.9, 1.57, -Math.PI / 2);
  for (let j = 0; j < 4; j++) carton(-1.59, -.86 - j * .61, [3, 4, 4, 3][j]);
  carton(-2.31, -1.55, 3);
  carton(-2.28, -2.15, 2);
  for (const [x, z, s, k] of [
      [-1.90, -3.62, .87, 1],
      [-1.64, -4.53, .99, 3],
      [-2.45, -4.55, .92, 5],
      [-8.22, -.83, .84, 1],
      [-6.48, -3.14, .87, 2],
      [-6.52, -5.36, .93, 0],
      [-2.78, -10.48, .8, 5]
    ]) sack(x, z, s, k);
  box(-4.94, .265, -10.283, 2.05, .38, .821, M.leather, true);
  const cushion = profile([
    [-.5, .01, .01],
    [-.47, .43, .44],
    [-.29, .49, .48],
    [.25, .5, .5],
    [.45, .43, .46],
    [.5, .01, .01]
  ], 20, .4);
  for (let a of [-1, 1]) {
    batch(cushion, M.leather, -4.94 + a * .462, .465, -10.22, .896, .217, .69);
    batch(cushion, M.leather, -4.94 + a * .462, .807, -10.58, .93, .29, .875, 0, 1.43);
    batch(cushion, M.leather, -4.94 + a * .991, .522, -10.27, .216, .566, .8);
  }
  targets.push({
    type: 'lounge',
    x: -4.94,
    z: -9.56,
    name: '休息区'
  });
  box(-1.52, 1.02, -10.38, .54, 2.04, .49, M.desk, true);
  for (let j = 0; j < 13; j++) box(-1.52, 1.87 - j * .032, -10.12, .459, .017, .035, M.metal);
  plant(-6.353, 0, -10.163, 2.7);
  // Keep hiring office 1 unchanged; office 2 is a dedicated bulk packing hall.
  for (const x of [-11.16, -13.41]) for (const dz of [-1.18,1.18]) officeDesk(x, offices[0].z+dz, -Math.PI/2, false, 1.36);
  const fullZ=offices[1].z,fullX=-13.05;
  table(fullX,fullZ,4.65,1.16);
  for(let i=0;i<8;i++){const x=fullX-1.99+i*.56;pile(x,.82,fullZ-.23,5+i%3,i,.92);pile(x,.82,fullZ+.25,4+i%4,i,.87,true)}
  for(let i=0;i<3;i++){carton(-16.15,5.35+i*1.52,2+i%2);pile(-16.15,1.15+(i%2)*.57,5.35+i*1.52,3+i,2,.80,true)}
  sack(-15.66,8.65,.72,3,.8);
  for(const x of [-14.05,-11.85])crew.push({x,z:fullZ+.95,angle:Math.PI,elder:true,bulk:true});
  const fullTarget={type:'fullpack',x:fullX,z:fullZ-1.12,name:'全托批量打包台'};
  targets.push(fullTarget);
  plaque('02','全托批量打包区','BULK PACKING  /  30–200',-16.78,2.37,fullZ,2.62,Math.PI/2);
  targets.push({type:'office',x:-15.12,z:offices[0].z,name:'经营中心'});
  table(-16.06,offices[0].z,.8,2.12);monitor(-16.06,offices[0].z,Math.PI/2);
  plaque('01','经营中心','OPERATIONS',-16.77,2.3,offices[0].z,1.8,Math.PI/2);
  targets.push({type:'food',x:-10.05,z:8.65,name:'补能站'});
  
  // The reference photos show a water dispenser, a blue crate and a small carton
  // at the glass pier between the two entrances.
  box(-8.62,.47,3.79,.42,.94,.40,M.desk,true);
  pipe(-8.62,1.14,3.79,.29,.4,M.blue);
  pipe(-8.62,1.335,3.79,.247,.045,M.silver);
  box(-8.402,.684,3.79,.02,.255,.302,M.black);
  for (const s of [-1,1]) box(-8.37,.777,3.79+s*.068,.076,.044,.051,s===1?M.pipe:M.blue);
  box(-8.62,.157,4.89,.51,.314,.71,M.blue,true);
  for(let i=0;i<9;i++) box(-8.358,.165,4.59+i*.075,.018,.296,.019,M.indigo);
  box(-8.62,.316,4.89,.541,.036,.752,M.blue);
  pile(-8.61,.324,4.89,2,0,.82,false,1.57);
  box(-8.58,.195,4.29,.53,.39,.475,M.box,true);
  pile(-8.56,.39,4.27,2,1,.87);
  plant(-16.34,0,.54,2.34);
  // Staged denim and pallets run down the other side of the passage.
  for (const [x, z, s, k, h] of [
      [-8.31,.55,.88,1,1.02],
      [-7.5,.62,.84,2,.76],
      [-7.06,1.15,.65,0,.66],
      [-1.68, .78, .89, 1, 1.12],
      [-.8, .75, .96, 3, .82],
      [.15, .69, 1, 1, 1.23],
      [.99, .69, .85, 5, 1.36],
      [1.59, 1.04, .62, 1, .82],
      [-.27, 1.48, .9, 2, .83],
      [.61, 1.49, .87, 1, .72],
      [8.18, .73, 1.2, 0, 1.12],
      [7.07, .74, .97, 5, 1],
      [8.05, 1.79, 1.21, 1, 1.38],
      [7.99, 2.95, .99, 3, .98],
      [-8.46,8.76,.81,2,1],
      [-1.63,5.46,1.12,0,1.21],
      [-2.62,5.27,1.14,3,1.16],
      [-3.31,5.02,.82,4,.84],
      [-1.77,6.55,1.17,2,1.32],
      [-2.77,6.22,1,1,.95],
      [-3.32,6.12,.74,2,1.18],
      [-1.78,7.61,1.12,3,1.11],
      [-1.73,8.65,.91,2,.86]
    ]) sack(x, z, s, k, h);
  pallet(-3.08,7.34,5);
  pallet(-3.08,8.39,4);
  // A welded wire cart carries wrapped stacks just beyond the blue pallets.
  const cartX=-2.82, cartZ=3.93;
  obstacle(cartX,cartZ,1.33,.82,1.05);
  box(cartX,.17,cartZ,1.32,.061,.82,M.metal);
  for (const a of [-1,1]) {
    for (const b of [-1,1]) {
      pipe(cartX+a*.603,.60,cartZ+b*.37,.028,.87,M.silver);
      pipe(cartX+a*.557,.081,cartZ+b*.32,.15,.059,M.black,'z');
    }
    for(let j=0;j<4;j++){
      pipe(cartX,.38+j*.19,cartZ+.372*a,.014,1.23,M.silver,'x');
      pipe(cartX+.608*a,.38+j*.19,cartZ,.014,.75,M.metal,'z');
    }
    pile(cartX+.297*a,.21,cartZ,9,a+1,.96,false,.1*a);
  }
  pallet(6.18, 1.92, 5);
  pallet(6.24, 3.08, 3);
  carton(-.57, 4.43, 2);
  for (let i = 0; i < 70; i++) {
    const x = -8.62 + i * .25;
    box(x, .007, 1.967, .25, .007, .066, M.tape);
    batch(cube, M.black, x, .012, 1.967, .094, .004, .082, .46);
  }
  // Bundled stock and a mixed shipment at the threshold.
  pile(.31, .015, 1.69, 12, 2, 1.07, false, .33);
  pile(1.34, .015, 1.51, 9, 3, 1.11, false, -.11);
  for (let [x, y, z] of [
      [.31, .914, 1.69],
      [1.34, .721, 1.51]
    ]) {
    box(x, .5 * y, z + .252, .021, y, .015, M.paper);
    box(x, y, z, .022, .012, .509, M.paper);
  }
  carton(-1.494, .897, 2);
  contact.push({
    x: .31,
    z: 1.69,
    w: .5,
    d: .435,
    h: 1
  }, {
    x: 1.34,
    z: 1.51,
    w: .48,
    d: .433,
    h: 1
  });
  for (let x of [1.84, 5.33])
    for (let i = 0; i < 8; i++) box(x, .009, .18 + i * .224, .044, .009, .218, i % 2 ? M.tape : M.black);
  // Warehouse. Model numbers are printed inventory labels; none is an interaction target.
  const shelfLabel = tex(512, 512, (c, w, h) => {
    for (let i = 0; i < 8; i++) {
      const y = i * 64;
      c.fillStyle = '#f6f2e7';
      c.fillRect(0, y, 512, 64);
      c.fillStyle = '#234055';
      c.fillRect(0, y, 83, 64);
      c.fillStyle = 'white';
      c.font = 'bold 38px Noto,sans-serif';
      c.fillText('0' + (i + 1), 20, y + 46);
      c.fillStyle = '#161d2a';
      c.font = 'bold 49px Noto,sans-serif';
      c.fillText(SKUS[i], 109, y + 51);
      for (let l = 302; l < 496; l += 4 + Math.floor(rnd() * 4)) c.fillRect(l, y + 9, 1 + Math.floor(rnd() * 3),
      46);
    }
  });

  function rack(x, z, k) {
    const width = .84,
      depth = 2.48;
    obstacle(x, z, width, depth, 2.22);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const xx = x + a * .403,
          zz = z + b * 1.21;
        pipe(xx, 1.107, zz, .04, 2.214, M.silver);
        pipe(xx, .066, zz, .062, .088, M.black);
        for (let j = 0; j < 5; j++) pipe(xx, .159 + j * .475, zz, .055, .072, M.metal);
      }
    for (let j = 0; j < 5; j++) {
      const y = .17 + j * .475;
      box(x, y, z, width, .038, depth, M.metal);
      for (let s of [-1, 1]) {
        box(x + s * .415, y + .021, z, .022, .032, depth, M.silver);
        box(x, y + .022, z + s * 1.229, width, .032, .021, M.silver);
      }
      for (let b = 0; b < 5; b++) {
        let idx = (k + (b >= 3 ? 1 : 0)) % 8;
        pile(x + (rnd() - .5) * .108, y + .019, z - .965 + b * .48, j < 4 ? 3 + Math.floor(rnd() * 4) : 2 + Math.floor(
          rnd() * 3), idx, 1);
      }
    }
    const face = new T.PlaneGeometry(.676, .092);
    let uv = face.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (k + 1 - uv.getY(i)) / 8);
    mesh(face, new T.MeshBasicMaterial({
      map: shelfLabel
    }), x, 1.62, z + 1.255, 1, 1, 1, warehouseOnly);
    box(x, 1.62, z + 1.242, .712, .117, .018, M.indigo);
  }
  rackBatch = true;
  const staffPickSpots=[];
  for (let i = 0; i < 8; i++){const x=[-.15,2.13,5.72,8.05][i%4],z=i<4?-7.9:-3.42;rack(x,z,i);staffPickSpots.push({sku:SKUS[i],x:x+(i%4===3?-1:1)*.94,z:z+1.52});}
  for (let [x, z, s, k, h] of [
      [.77, -1.24, 1, 2, 1.14],
      [1.91, -1.42, 1, 0, .9],
      [2.79, -1.74, .81, 1, .8],
      [5.73, -1.39, 1.06, 5, .98],
      [6.73, -1.58, .86, 3, .87],
      [7.76, -1.25, .99, 4, 1.23],
      [2.58, -5.64, 1, 4, 1.2],
      [5.62, -5.5, .91, 5, 1.15],
      [4.84, -7.91, .86, 2, .85],
      [.61, -10.38, .94, 0, .72],
      [6.28, -9.91, 1.18, 3, 1]
    ]) sack(x, z, s, k, h);
  for (let i = 0; i < 2; i++) carton(.37 + i * .714, -5.61, 2 + i);
  rackBatch = false;
  // The workshop is straight across from the studio. The central aisle leads to equipment.
  const machines = [];
  for (const x of [-14.74, -11.8, -8.37, -2.76])
    for (const z of [11.15, 13.34]) {
      table(x, z, 2.27, .97);
      pile(x - .76, .818, z, 4, 2);
      pile(x + .81, .818, z, 3, 1);
      // Industrial sewing head, thread cones, needle plate and task lamp.
      box(x, .82, z, .74, .022, .33, M.silver);
      box(x + .24, .995, z, .16, .344, .239, M.desk);
      box(x, 1.152, z, .65, .156, .235, M.desk);
      box(x - .24, 1.029, z, .122, .221, .175, M.desk);
      const needle = mesh(cyl,M.silver,x-.24,.88,z,.011,.089,.011);
      const lamp = mesh(ball,M.metal,x+.251,1.153,z-.12,.036,.036,.019);
      const sku = SKUS[machines.length];
      const ticket=tex(216,60,(c,w,h)=>{
        c.fillStyle='#20384b';c.fillRect(0,0,w,h);
        c.fillStyle='#fff1d2';c.font='bold 41px sans-serif';c.fillText(sku,18,45);
      });
      flat(new T.MeshBasicMaterial({map:ticket}),x,1.675,z-.053,.57,.158,Math.PI);
      box(x,1.821,z,.021,.46,.021,M.metal);
      machines.push({sku,needle,lamp});
      pipe(x + .344, 1.122, z, .159, .055, M.metal, 'x');
      for (const a of [-1,1]) {
        pipe(x + a * .091, 1.312, z, .065, .165, a < 0 ? M.indigo : M.tape);
        box(x + a * 1.12, 1.45, z, .053, 1.20, .053, M.metal);
      }
      box(x, 2.07, z, 2.3, .033, .14, M.metal);
      box(x, 2.04, z, 1.87, .024, .103, M.light);
    }
  function showProduction(batches, time) {
    for(const {sku,lamp,needle} of machines) {
      const active = !!batches[sku];
      lamp.material = active ? M.tape : M.metal;
      needle.position.y = active ? .879+.018*Math.sin(time*.025) : .89;
    }
  }
  targets.push({type: 'upgrade', x: workshop.x, z: 11.12, name: '生产车间'},
    {type: 'shipping', x: 4, z: 12.8, name: '物流发货区'},
    {type: 'vehicle', x: 7.7, z: 13.9, name: '厂区车辆'});
  plaque('03', '车间排产', 'PRODUCTION', -5.375, 2.43, 14.47, 2.12, Math.PI);
  plaque('04', '物流发货', 'DISPATCH', 4, 2.44, 14.44, 1.85, Math.PI);
  for (let i = 0; i < 3; i++) carton(1 + i * .8, 14.25, 2);
  for (const x of [1.06, 6.89]) {
    for (const z of [8.26, 10.78]) {
      pallet(x, z, 2);
      for (let j = -1; j <= 1; j+=2) box(x + .27*j, .64, z, .501, .60, .82, M.paper);
    }
    table(x, 6.51, 2.11, .92);
    pile(x, .818, 6.51, 5, 1, .94, true);
  }
  pallet(8, 12.8);
  const beds=[];
  const linen=mat(0xecece5,.92),blanket=mat(0x7c9caa,.9),iv=mat(0xc7e5ed,.16,0,{transparent:true,opacity:.8});
  for(const [i,z] of [7.5,9.7,11.9].entries()){
    const x=12.5;box(x,.48,z,1.96,.13,.83,M.silver,true);box(x,.61,z,1.91,.16,.79,linen);box(x+.66,.75,z,.43,.13,.66,linen);box(x-.3,.72,z,1.15,.065,.74,blanket);
    for(const a of [-1,1])for(const b of [-1,1])box(x+a*.83,.25,z+b*.34,.05,.5,.05,M.metal);
    box(x+.97,.88,z,.055,.69,.84,M.silver);box(x-.97,.72,z,.055,.4,.84,M.silver);
    const poleX=x+.7,poleZ=z-.56;pipe(poleX,1.0,poleZ,.035,1.94,M.silver);pipe(poleX,1.94,poleZ,.028,.38,M.silver,'x');box(poleX-.13,1.69,poleZ,.12,.26,.06,iv);box(poleX-.13,1.72,poleZ+.036,.07,.11,.008,M.paper);
    pipe(poleX-.13,1.19,poleZ,.009,.76,M.silver);beds.push({x:x+.75,z,approach:{x:10.9,z},angle:-Math.PI/2});
  }
  table(10.5,12.5,.9,.55);box(10.5,.88,12.5,.3,.16,.26,M.paper);box(10.5,.98,12.5,.20,.035,.02,M.pipe);
  // Three private shower cubicles along the east side, with a clear access aisle.
  const showers=[], showerTile=mat(0xc6d4d7,.32), showerDoor=mat(0x7e989b,.55), water=mat(0xb8eaff,.18,0,{transparent:true,opacity:.64}), towel=mat(0xe2dfd1,.96);
  for(let i=0;i<3;i++){
    const z=-.65+i*2, x=12.65;
    box(x,.035,z,2.05,.07,1.67,showerTile);
    box(x,1.12,z-.85,2.18,2.24,.09,showerTile,true);
    box(x,1.12,z+.85,2.18,2.24,.09,showerTile,true);
    box(11.57,1.09,z,.07,2.18,1.69,showerDoor,true);
    box(11.51,1.09,z,.035,2.09,1.56,showerDoor);
    pipe(11.47,1.06,z+.48,.035,.31,M.silver);
    box(x,.075,z,.24,.018,.24,M.metal);
    pipe(13.48,1.49,z,.025,1.49,M.silver);
    pipe(13.24,2.22,z,.027,.48,M.silver,'x');
    pipe(13.05,2.13,z,.17,.045,M.silver);
    const waterFX=new T.Group();scene.add(waterFX);waterFX.position.set(13.02,0,z);
    for(let j=0;j<8;j++)mesh(cyl,water,(j%3-1)*.07,1.28+Math.floor(j/3)*.18,(j%2-.5)*.1,.009,.62,.009,waterFX);
    waterFX.visible=false;
    // Clothing shelf is outside the private compartment.
    box(11.43,.78,z+.56,.28,.05,.32,M.silver);
    box(11.42,.835,z+.56,.25,.075,.25,towel);
    pile(11.42,.88,z+.56,1,i,.43);
    plaque('0'+(i+1),'淋浴间 '+(i+1),'SHOWER',11.49,2.43,z,.91,-Math.PI/2);
    const spot={type:'shower',x:10.75,z,name:'淋浴间 '+(i+1),waterFX,index:i};
    showers.push(spot);targets.push(spot)
  }
  box(12.55,.34,5.12,1.8,.52,.66,M.leather,true);box(13.35,.74,5.12,.26,.5,.66,M.leather);
  table(9.65,-1.05,.65,.65);pipe(9.65,.9,-1.05,.13,.19,M.paper);
  targets.push({type:'clinic',x:10.55,z:7.6,name:'员工医务室'},{type:'lounge',x:10.5,z:2.6,name:'员工休息室'});
  const staffPackSpots=[{x:packTarget.x,z:packTarget.z-.71,angle:Math.PI/2},{x:packTarget.x,z:packTarget.z+.71,angle:Math.PI/2}];
  for(const [x,z] of [[1.06,6.51],[6.89,6.51]])staffPackSpots.push({x,z:z-.79,angle:0});
  flush();
  const renderFloor = floorSurface(T, renderer, scene, tex, rnd, obs, contact);

  function draw(camera, now, quality) {
    const {
      x,
      z
    } = camera.position;
    const dir = camera.getWorldDirection(tmp.position);
    // The solid dividing wall hides every rack from the interior of the workroom.
    warehouseOnly.visible = !(z < -.1 && x < -1) && !(z > .3 && dir.z > .84);
    renderFloor(camera, now, quality);
  }
  return {
    obs,
    targets,
    packTarget, fullTarget, staffPickSpots, staffPackSpots, beds, showers,
    draw,
    wrapParcel,
    showProduction,
    crew,
    fans,
    dynamic,
    cube,
    ball,
    cyl,
    profile,
    packet,
    mat,
    mesh,
    M,
    tex,
    cloth
  };
}
