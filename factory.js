import {
  forms
} from './forms.js';
import {
  surfaces,
  floorSurface
} from './materials.js?v=1.1.1';
import {
  bay
} from './orders.js';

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
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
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
  for (let x of [-9, 9]) wall(x, 2, .14, 26);
  for (let z of [-11, 15]) wall(0, z, 18, .14);
  wall(-1, -5.5, .13, 11);
  wallWithDoors(0, -9, -1, [
    [-6.7, -4.05]
  ], true);
  wallWithDoors(0, -1, 9, [
    [bay.left, bay.right]
  ]);
  wallWithDoors(5, -9, -1, [
    [-7.45, -5.75],
    [-3.85, -2.15]
  ], true);
  wall(-5, 10, .12, 10, true);
  wall(-1, 10, .12, 10);
  wallWithDoors(5, -1, 9, [
    [2.9, 5.1]
  ]);
  plaque('01', '工作打包区', 'PACKING', -5.38, 2.91, .102, 2.04);
  plaque('02', '仓库拣货区', 'WAREHOUSE', bay.x, 2.91, .102, 2.12);
  plaque('03', '一号办公室', 'RECRUITMENT', -6.6, 2.91, 4.9, 1.83, Math.PI);
  plaque('04', '二号办公室', 'RECRUITMENT', -3, 2.91, 4.9, 1.83, Math.PI);
  plaque('05', '生产车间', 'PRODUCTION', 4, 2.91, 4.9, 1.96, Math.PI);
  plaque('01', '打包台  →', 'EXIT  /  PACKING', 3.9, 2.98, -.11, 2.08, Math.PI);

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
  for (let x of [-7, -3, 4]) windowWall(x, 15, x > 0 ? 6.8 : 3.15);
  box(0, 3.4, 2, 18, .12, 26, M.ceiling);
  for (const [cx, cz, w, d] of [
      [-5, -5.5, 8, 11],
      [-5, 10, 8, 10]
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
  for (let x of [-7, -3.3, .54, 4.4, 7.4]) {
    const fan = new T.Group();
    fan.position.set(x, 2.87, 2.5);
    scene.add(fan);
    pipe(x, 3.12, 2.5, .037, .445, M.silver);
    pipe(x, 2.864, 2.5, .21, .131, M.desk);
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
    table(x, z, a ? .85 : width, a ? width : .85);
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
    x: -3.02,
    z: -7.9,
    name: '打包台'
  };
  targets.push(packTarget);
  table(-2.01, -7.9, 1.055, 2.88);
  stool(packTarget.x, packTarget.z);
  pile(-2.003, .818, -8.93, 7, 1, .95, false, .12);
  pile(-1.85, .01, -8.86, 6, 1, 1.03, false, .32);
  pile(-1.85, .009, -6.85, 7, 2, .98, false, -.28);
  pile(-1.77, .82, -6.81, 4, 0, .66, false, -.38);
  sack(-1.77, -5.93, .9, 0, .97);
  for (let j = 0; j < 2; j++) pile(-2.83 + j * .12, .007, -3.41 + j * .65, 5, 2, .92, false, -.47);
  obstacle(-2.77, -3.09, .685, 1.15, .46);

  pile(-1.78, .82, -8.36, 3, 5, .71);
  const wrap = new T.Group();
  scene.add(wrap);
  wrap.position.set(-2.248, .844, -7.943);
  const jeans = mesh(packet, M.denim[1], 0, 0, 0, .439, .062, .334, wrap, Math.PI / 2);
  const mailer = mesh(packet, M.purple, 0, 0, 0, .467, .071, .361, wrap, Math.PI / 2);
  const sticker = mesh(cube, M.barcode, 0, .039, .072, .112, .004, .084, wrap);

  function wrapParcel(phase) {
    const f = Math.min(1, Math.max(0, (phase - .13) * 1.72));
    jeans.visible = f < .97;
    mailer.visible = f > .02;
    sticker.visible = phase > .72;
    mailer.scale.x = .467 * f;
    mailer.position.z = (1 - f) * .235;
    wrap.position.z = -7.943 + .27 * Math.max(0, (phase - .76) / .24);
    wrap.position.x = -2.248 - .064 * Math.sin(phase * Math.PI);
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
      [-2.01, -3.62, .87, 1],
      [-1.64, -4.53, .99, 3],
      [-2.45, -4.55, .92, 5],
      [-8.22, -.83, .84, 1],
      [-6.67, -3.36, .87, 2],
      [-6.75, -5.41, .93, 0],
      [-2.71, -9.9, .91, 5]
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
  // Offices on the other side of the corridor.
  for (const x of [-8.20, -5.78])
    for (const z of [7.25, 10.19]) officeDesk(x, z, 0, false, 1.32);
  for (const z of [7.25, 10.19]) officeDesk(-3.05, z, 0, true);
  targets.push({
    type: 'hire',
    office: 1,
    x: -6.6,
    z: 5.82,
    name: '一号办公室'
  }, {
    type: 'hire',
    office: 2,
    x: -3,
    z: 5.82,
    name: '二号办公室'
  }, {
    type: 'office',
    x: -6.9,
    z: 12.6,
    name: '经营中心'
  }, {
    type: 'food',
    x: -3.5,
    z: 12.8,
    name: '补能站'
  });
  table(-7.3, 13.5, 2, .8);
  monitor(-7.3, 13.5, Math.PI);
  table(-3.3, 13.6, 2, .8);
  for (let i = 0; i < 4; i++) pipe(-4 + i * .34, .91, 13.6, .13, .18, M.paper);
  plaque('03', '经营中心', 'OPERATIONS', -7, 2.3, 14.48, 1.82, Math.PI);
  plaque('04', '补能站', 'CAFÉ', -3, 2.3, 14.48, 1.82, Math.PI);
  for (const [x, z, s, k, h] of [
      [-8.13, .84, .9, 1, 1.14],
      [-7.22, .74, .83, 2, 1.22],
      [-8.21, 1.77, 1, 0, 1],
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
      [-8.18, 4.36, .72, 2, 1]
    ]) sack(x, z, s, k, h);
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
  for (let i = 0; i < 8; i++) rack([-.15, 2.13, 5.72, 8.05][i % 4], i < 4 ? -7.9 : -3.42, i);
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
      [.16, -9.96, .94, 0, .72],
      [6.83, -9.91, 1.18, 3, 1]
    ]) sack(x, z, s, k, h);
  for (let i = 0; i < 2; i++) carton(.37 + i * .714, -5.61, 2 + i);
  rackBatch = false;
  // Production floor and shipping
  for (const x of [1.2, 6.6])
    for (const z of [8, 11.5]) {
      table(x, z, 2.4, 1);
      for (let j = 0; j < 3; j++) pile(x - .8 + j * .8, .818, z, 4, j);
      for (const a of [-1, 1]) box(x + a * 1.2, 1.45, z, .06, 1.45, .06, M.metal);
      box(x, 2.1, z, 2.4, .06, .12, M.metal);
      box(x, 2.02, z, 1.7, .035, .15, M.light);
    }
  targets.push({
    type: 'upgrade',
    x: 4,
    z: 8.5,
    name: '设备升级区'
  }, {
    type: 'shipping',
    x: 4,
    z: 12.8,
    name: '物流发货区'
  }, {
    type: 'vehicle',
    x: 7.7,
    z: 13.9,
    name: '厂区车辆'
  });
  plaque('05', '设备升级', 'EQUIPMENT', 1.2, 1.87, 7.58, 1.42, Math.PI);
  plaque('06', '国际物流', 'DISPATCH', 4, 2.44, 14.44, 1.85, Math.PI);
  for (let i = 0; i < 3; i++) carton(1 + i * .8, 14.25, 2);
  pallet(8, 12.8);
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
    packTarget,
    draw,
    wrapParcel,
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
