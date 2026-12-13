// Articulated workers, modelled in metres. Parts on each rigid joint are combined
// into one coloured mesh so a room of staff can run on a mobile GPU.
export function people(T, scene, world) {
  const {
    mesh,
    mat,
    profile,
    tex,
    packet,
    M,
    cube,
    ball,
    cyl
  } = world;
  const combined = mat(0xffffff, .77, 0, {
    vertexColors: true
  });
  const oval = new T.SphereGeometry(1, 12, 8);
  const shadowMap = tex(96, 96, (c, w, h) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 47);
    g.addColorStop(0, 'rgba(32,21,16,.58)');
    g.addColorStop(.5, 'rgba(36,28,22,.26)');
    g.addColorStop(1, 'rgba(38,25,20,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const shadow = new T.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    depthWrite: false
  });
  const shadowPlane = new T.PlaneGeometry(1, .67);
  const cache = new Map();

  function merge(parts) {
    const positions = [],
      normals = [],
      colors = [],
      indices = [];
    for (const obj of parts) {
      obj.updateMatrix();
      const geo = obj.geometry,
        m = obj.matrix,
        nm = new T.Matrix3().getNormalMatrix(m),
        p = new T.Vector3();
      const first = positions.length / 3,
        {
          position,
          normal,
          color
        } = geo.attributes;
      const base = new T.Color(obj.material.color);
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i).applyMatrix4(m);
        positions.push(p.x, p.y, p.z);
        p.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize();
        normals.push(p.x, p.y, p.z);
        const s = color ? Math.max(.1, color.getX(i)) : 1;
        colors.push(base.r * s, base.g * s, base.b * s);
      }
      if (geo.index)
        for (let i of geo.index.array) indices.push(i + first);
      else
        for (let i = 0; i < position.count; i++) indices.push(i + first);
    }
    const g = new T.BufferGeometry();
    for (const [k, data] of [
        ['position', positions],
        ['normal', normals],
        ['color', colors]
      ])
      g.setAttribute(k, new T.Float32BufferAttribute(data, 3));
    g.setIndex(indices);
    return g;
  }

  function model(index, elder) {
    const main = index === 0,
      key = elder ? 'elder' : main ? 'lead' : index % 6 + 1;
    if (cache.has(key)) return cache.get(key);
    const skin = [0xe7b294, 0xd3a081, 0xc99677, 0xe0af93][index % 4],
      hair = elder ? 0x817b74 : 0x241b19,
      denim = main ? 0x344e69 : [0x394252, 0x30333c, 0x454e5a][index % 3],
      shirt = elder ? 0x778591 : [0xefe9d9, 0x546f75, 0x925d58, 0x8a856e, 0x3d5367, 0x667569, 0x839095][index % 7];
    const specs = {},
      sides = [-1, 1];

    function part(name, fn) {
      const g = new T.Group();
      const add = (geom, c, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, ry = 0, rx = 0, rz = 0) => {
        const o = new T.Object3D();
        o.geometry = geom;
        o.material = {
          color: c
        };
        o.position.set(x, y, z);
        o.rotation.set(rx, ry, rz);
        o.scale.set(w, h, d);
        g.add(o);
      };
      const sphere = (...args) => add(oval, ...args);
      const shape = (c, rows, power = 1, warp = null, res = main ? 24 : 14) => add(profile(rows, res, power, warp), c);
      const line = (col, r, ...v) => {
        const path = new T.CatmullRomCurve3(v.map(p => new T.Vector3(...p)));
        add(new T.TubeGeometry(path, Math.max(5, v.length * 2), r, 5, false), col);
      };
      fn(add, sphere, shape, line);
      specs[name] = merge(g.children);
    }
    part('torso', (add, sphere, shape, line) => {
      shape(denim, [
        [.752, .092, .073, 0, 0, .6],
        [.792, .164, .108, -.009],
        [.858, .185, .132, -.015],
        [.931, .179, .116, -.011],
        [1.01, .143, .094],
        [1.024, .141, .093]
      ]);
      shape(shirt, [
          [.97, .135, .088, 0, 0, .75],
          [1.016, .155, .113],
          [1.032, .15, .101, 0, 0, .79],
          [1.07, .155, .106],
          [1.174, .166, .11, .005],
          [1.25, .174, .124, .014],
          [1.324, .178, .115, .008],
          [1.384, .19, .095],
          [1.413, .162, .081],
          [1.44, .074, .067],
          [1.445, .055, .048]
        ], .9,
        (p, a, j) => {
          p[2] += .004 * Math.cos(a * 7 + j * .82);
          p[3] *= .95 + .06 * Math.sin(9 * a + j * .55)
        });
      shape(skin, [
        [1.419, .058, .061, 0, 0, .77],
        [1.464, .047, .049],
        [1.54, .049, .053]
      ]);
      shape(0xbfb7a7, [
        [1.428, .084, .072],
        [1.441, .08, .069],
        [1.442, .063, .052]
      ]);
      shape(0x503326, [
        [.95, .163, .112, -.008],
        [.988, .154, .104, -.004]
      ]);
      add(cube, 0xba9357, 0, .97, .106, .065, .039, .01);
      if (main) {
        shape(0x24435b, [
            [.97, .149, .114, .004],
            [1.096, .137, .09, .028],
            [1.198, .128, .093, .055],
            [1.302, .117, .084, .054]
          ], .7,
          (p, a) => {
            if (Math.cos(a) < 0) p[2] = .057
          });
        for (let s of sides) {
          line(0x2a4559, .016, [s * .092, 1.28, .117], [s * .111, 1.4, .069], [s * .12, 1.424, 0], [s * .122, 1.391,
              -.076
            ],
            [s * .074, 1.301, -.115], [-s * .039, 1.166, -.114], [-s * .139, 1.027, -.084]);
          line(0xb98750, .002, [s * .114, 1.396, -.077], [s * .077, 1.302, -.131], [-s * .043, 1.166, -.126], [-s *
            .139, 1.03, -.095
          ]);
          add(cube, 0x45637a, s * .084, .887, -.133, .111, .103, .011, s * -.29, 0, -s * .05);
          line(0xc39868, .002, [s * .028, .926, -.154], [s * .079, .924, -.144], [s * .135, .921, -.127]);
          line(0xc39868, .002, [s * .032, .9, -.154], [s * .086, .864, -.146], [s * .131, .896, -.129]);
          add(cube, 0x425c76, s * .088, .967, -.104, .019, .065, .014, s * -.23);
          sphere(0xbd9153, s * .116, 1.38, -.091, .014, .014, .009);
        }
        add(cube, 0xb5824c, 0, 1.218, -.129, .045, .05, .013, 0, 0, .78);
        sphere(0xdfac63, 0, 1.217, -.14, .008, .008, .006);
        add(cube, 0xb98450, .108, .968, -.094, .061, .029, .012, -.41);
        add(cube, 0x496780, 0, 1.21, .149, .162, .105, .01);
      }
    });
    part('head', (add, sphere, shape, line) => {
      shape(skin, [
        [-.117, .017, .027, .058, 0, .75],
        [-.104, .044, .058, .039],
        [-.071, .067, .084, .016],
        [-.023, .083, .098, .008],
        [.017, .084, .096, .005],
        [.052, .083, .095],
        [.084, .066, .079],
        [.108, .026, .034]
      ], .93);
      for (let s of sides) {
        sphere(skin, .085 * s, -.018, -.004, .015, .026, .012);
        sphere(0xe9dfd6, .033 * s, -.008, .097, .016, .0051, .0049, s * .25);
        sphere(0x332823, .032 * s, -.008, .101, .0054, .0053, .0027);
        if (main) {
          sphere(0xe5b264, .084 * s, -.039, -.002, .005, .007, .005);
          line(0x39201b, .0019, [s * .017, -.007, .103], [s * .033, -.003, .102], [s * .051, -.006, .094]);
        }
        sphere(hair, .034 * s, .009, .098, .02, .0031, .0038, s * .31, 0, -s * .081);
      }
      sphere(skin, 0, -.023, .104, .01, .025, .011);
      sphere(0xd3977c, 0, -.041, .106, .013, .008, .013);
      sphere(0x994948, 0, -.064, .101, .018, .0037, .003);
      sphere(0xc47769, 0, -.07, .1, .014, .004, .0038);
      shape(hair, [
          [-.093, .031, .026, -.059],
          [-.057, .075, .063, -.045],
          [-.009, .094, .078, -.032],
          [.035, .096, .089, -.018],
          [.059, .092, .105, -.009],
          [.099, .076, .083, -.012],
          [.124, .047, .05, -.016],
          [.131, .001, .001, -.022]
        ], 1,
        (p, a, i) => {
          p[3] *= .84 + .16 * Math.cos(a * 14 + i * .55);
          if (i === 4) p[1] += .019 * Math.sin(3 * a)
        });
      if (!elder) {
        for (const s of sides) {
          line(hair, .015, [s * .008, .109, .045], [s * .063, .069, .073], [s * .081, .026, .041], [s * .081, -.029,
            .026
          ]);
          if (main)
            for (let j = 0; j < 5; j++) {
              line(0x382824, .0024, [s * .089, .011 + j * .008, .031], [s * (.095 - j * .003), .018 + j * .017, -
                .03], [s * .056, .028 + j * .014, -.099], [0, .063, -.116]);
            }
        }
        sphere(hair, 0, .056, -.112, .052, .046, .053);
        sphere(0x9d613b, 0, .046, -.149, .038, .038, .027);
      } else {
        for (let s of sides) add(cube, 0x362c28, .041 * s, .002, .101, .066, .004, .006);
        add(cube, 0x594037, 0, .001, .102, .039, .004, .004);
      }
    });
    if (!elder) part('tail', (add, sphere, shape, line) => {
      shape(hair, [
          [-.29, .003, .002, -.006, .03],
          [-.255, .027, .018, .005, .017],
          [-.21, .047, .035, .001],
          [-.13, .046, .047, -.014],
          [-.057, .047, .04, -.028],
          [.001, .04, .041, -.009],
          [.021, .014, .016]
        ], 1,
        (p, a, i) => {
          p[3] *= .82 + Math.cos(a * 9 + i * .48) * .24;
        });
      if (main)
        for (let i = -3; i <= 3; i++) line(0x3b2924, .0027, [i * .006, 0, -.034], [i * .011, -.087, -.061], [i *
          .01, -.21, -.031
        ], [i * .005 + .02, -.295, -.012]);
    });
    for (const s of sides) {
      part('thigh' + s, (add, sphere, shape, line) => {
        shape(denim, [
          [-.465, .036, .041],
          [-.431, .069, .072],
          [-.387, .071, .077, 0, 0, .86],
          [-.352, .074, .081],
          [-.205, .085, .096],
          [-.095, .092, .111],
          [0, .095, .119, -.006],
          [.071, .068, .084]
        ], .92);
        if (main) line(0xa7825b, .0018, [s * .088, 0, -.061], [s * .093, -.126, -.022], [s * .085, -.218, -.012], [s
          * .07, -.41, .001
        ]);
      });
      part('calf' + s, (add, sphere, shape, line) => {
        shape(denim, [
          [-.382, .079, .087, 0, 0, .8],
          [-.36, .082, .084],
          [-.333, .073, .076, .003, 0, .78],
          [-.311, .079, .082],
          [-.236, .069, .077, -.004],
          [-.139, .073, .082, -.009],
          [-.059, .067, .074, 0, 0, .87],
          [.003, .071, .073],
          [.049, .059, .061]
        ], .93);
        if (main) line(0xa7825b, .0016, [s * .07, -.007, 0], [s * .075, -.141, -.016], [s * .073, -.28, -.013], [s *
          .08, -.371, -.007
        ]);
        shape(0xe1dfd4, [
          [-.445, .058, .118, .044],
          [-.427, .063, .124, .044],
          [-.407, .062, .118, .046],
          [-.396, .059, .096, .024],
          [-.354, .055, .066, -.003]
        ], .72);
        shape(0x8d8375, [
          [-.45, .059, .12, .044],
          [-.44, .064, .125, .044]
        ], .75);
        add(cube, 0xab693b, 0, -.393, -.067, .054, .026, .014);
      });
      part('upper' + s, (add, sphere, shape) => {
        shape(skin, [
          [-.305, .028, .027],
          [-.28, .042, .042],
          [-.189, .047, .051],
          [-.081, .052, .052],
          [0, .044, .052]
        ]);
        shape(shirt, [
          [-.172, .059, .065, 0, 0, .69],
          [-.167, .067, .071],
          [-.147, .069, .07],
          [-.139, .064, .066, 0, 0, .78],
          [-.047, .071, .077],
          [.008, .064, .071],
          [.045, .044, .055],
          [.053, .008, .014]
        ]);
      });
      part('lower' + s, (add, sphere, shape) => {
        shape(skin, [
          [-.244, .025, .023],
          [-.214, .026, .029],
          [-.126, .033, .04],
          [-.065, .045, .046],
          [-.001, .043, .042],
          [.036, .029, .027]
        ]);
        sphere(skin, 0, -.265, .001, .027, .048, .039);
        sphere(skin, -s * .022, -.269, .033, .011, .033, .018, 0, 0, s * .26);
        if (main)
          for (let j = 0; j < 4; j++) sphere(skin, -s * .003, -.313 + .004 * j, j * .016 - .026, .012, .032, .009);
        if (main && s === 1) add(cyl, 0x392d2b, 0, -.194, 0, .068, .028, .073);
      });
    }
    cache.set(key, specs);
    return specs;
  }

  function avatar(index = 0, elder = false) {
    const root = new T.Group(),
      g = new T.Group();
    root.add(g);
    scene.add(root);
    const specs = model(index, elder);

    function part(name, parent, x, y, z) {
      return mesh(specs[name], combined, x, y, z, 1, 1, 1, parent);
    }
    const body = part('torso', g, 0, 0, 0);
    const head = part('head', body, 0, 1.588, .016);
    const tail = elder ? null : part('tail', head, 0, .038, -.159);
    const legs = [],
      arms = [];
    for (let s of [-1, 1]) {
      const hip = part('thigh' + s, g, s * .091, .87, 0),
        knee = part('calf' + s, hip, 0, -.42, 0);
      legs.push({
        hip,
        knee,
        s
      });
      const shoulder = part('upper' + s, body, s * .189, 1.355, 0);
      const elbow = part('lower' + s, shoulder, 0, -.281, 0);
      arms.push({
        shoulder,
        elbow,
        s
      });
    }
    const carry = new T.Group();
    body.add(carry);
    carry.position.set(0, 1.058, .289);
    carry.visible = false;
    for (let i = 0; i < 3; i++) mesh(packet, M.denim[i], 0, .054 * i, 0, .394, .063, .287, carry, i * .061);
    mesh(cube, M.barcode, .061, .142, .061, .11, .003, .074, carry);
    const hammer = new T.Group();
    body.add(hammer);
    hammer.position.set(.285, 1.14, .309);
    mesh(cyl, M.black, 0, 0, 0, .039, .32, .039, hammer);
    mesh(ball, M.purple, 0, .16, 0, .105, .077, .077, hammer);
    hammer.visible = false;
    root.traverse(o => {
      o.castShadow = false
    });
    mesh(shadowPlane, shadow, 0, .017, .026, 1, 1, 1, root, 0, -Math.PI / 2).castShadow = false;
    return {
      root,
      g,
      body,
      head,
      tail,
      legs,
      arms,
      carry,
      hammer,
      phase: index * 1.86
    };
  }

  function pose(a, mode, dt = 0) {
    const walking = mode === 'walk',
      sit = mode === 'sit' || mode === 'type',
      packing = mode === 'pack',
      reach = mode === 'pick',
      work = mode === 'pack' || mode === 'type';
    a.phase += dt * (walking ? 9 : reach ? 13 : work ? 8 : 2.5);
    const p = a.phase,
      t = Math.sin(p);
    a.g.position.y = sit ? -.313 : walking ? Math.abs(Math.sin(p)) * .025 : .002 * t;
    a.g.rotation.set(0, 0, 0);
    a.body.rotation.set(packing ? .39 + .04 * t : reach ? .099 : work ? .156 : 0, walking ? t * .072 : 0, walking ? .013 * t : 0);
    a.body.position.z = -Math.sin(a.body.rotation.x) * .87;
    a.body.position.y = .87 * (1 - Math.cos(a.body.rotation.x));
    a.head.rotation.set(reach ? .22 : work ? .15 : .01 * t, walking ? -.066 * t : .045 * Math.cos(p * .5), 0);
    if (a.tail) a.tail.rotation.set((walking ? .19 : .045) + Math.cos(2 * p) * (walking ? .12 : .028), 0, walking ? .165
      * t : .035 * t);
    for (const {
        hip,
        knee,
        s
      }
      of a.legs) {
      hip.rotation.x = sit ? -1.5 : packing ? -.1 : walking ? t * .5 * s - .08 : -.025;
      knee.rotation.x = sit ? 1.52 : packing ? .20 : walking ? .13 + .63 * Math.max(0, -s * Math.cos(p)) : .044;
    }
    for (const {
        shoulder,
        elbow,
        s
      }
      of a.arms) {
      shoulder.rotation.z = s * .119;
      shoulder.rotation.x = walking ? -.405 * t * s : -.04 + t * .031;
      elbow.rotation.x = walking ? -.28 : -.13;
      if (packing) {
        // Feet planted, lean at the waist and fold the mailer with both hands.
        shoulder.rotation.z = -s * (.14 + .08 * t);
        shoulder.rotation.x = -.88 + .13 * Math.sin(p + s);
        elbow.rotation.x = -.46 - .14 * Math.sin(p + s);
      } else if (sit) {
        shoulder.rotation.x = work ? -.92 + Math.sin(p + s) * .146 : -.62;
        elbow.rotation.x = work ? -.978 : -.43
      } else if (reach) {
        shoulder.rotation.x = -.952 + s * t * .477;
        elbow.rotation.x = -.58 - s * t * .273
      } else if (a.carry.visible) {
        shoulder.rotation.x = -.34;
        elbow.rotation.x = -1.235;
        shoulder.rotation.z = -s * .015
      }
    }
    a.hammer.visible = mode === 'massage';
    if (a.hammer.visible) {
      a.hammer.rotation.z = Math.sin(p * 5) * .58;
      a.arms[1].shoulder.rotation.x = -1.18;
      a.arms[1].elbow.rotation.x = -.71;
      a.g.rotation.z = t * .036
    }
  }
  return {
    avatar,
    pose
  };
}
