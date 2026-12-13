export function surfaces(T, renderer, scene, tex, mat, rnd) {
  const repeat = (m, x, y) => {
    m.wrapS = m.wrapT = T.RepeatWrapping;
    m.repeat.set(x, y);
    return m
  };
  // Fabric threads and folds are drawn once. Every stack reuses the same GPU maps.
  function fleck(c, w, h, n, alpha, s = 1) {
    for (let i = 0; i < n; i++) {
      c.fillStyle = rnd() > .5 ? 'rgba(255,255,255,' + alpha + ')' : 'rgba(20,14,10,' + alpha + ')';
      c.fillRect(rnd() * w, rnd() * h, s, s);
    }
  }

  function stroke(c, x, y, X, Y, color, width = 1) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  }
  const weave = tex(256, 256, (c, w, h) => {
    c.fillStyle = '#e6e7e8';
    c.fillRect(0, 0, w, h);
    for (let i = -256; i < 512; i += 4) stroke(c, i, 0, i + 160, 256, i % 8 ? '#fff9' : '#34343a52', 1.6);
    fleck(c, w, h, 9600, .15);
  });
  const cloth = repeat(weave, 2, 2);
  const sack = tex(512, 256, (c, w, h) => {
    c.fillStyle = '#abc2a6';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 3) {
      stroke(c, i, 0, i, h, '#263b314d');
      stroke(c, 0, i, w, i, '#f4ffee73');
    }
    for (let j = 0; j < 65; j++) {
      let x = rnd() * w,
        y = rnd() * h,
        dx = rnd() * 130,
        dy = (rnd() - .6) * 42;
      stroke(c, x, y, x + dx, y + dy, '#20302132', 2 + rnd() * 3);
      stroke(c, x, y + 2, x + dx, y + dy + 2, '#faffee5c', 2);
    }
    for (let y of [14, 228, 234]) stroke(c, 0, y, w, y, '#3b594597', 2);
    fleck(c, w, h, 12000, .09);
  });
  const wrapper = tex(512, 256, (c, w, h) => {
    c.fillStyle = '#dddede';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
      let a = rnd() * w,
        b = rnd() * h,
        dx = (rnd() - .5) * 120;
      stroke(c, a, b, a + dx, b + 34, '#31384021', rnd() * 4);
      stroke(c, a, b + 2, a + dx, b + 37, '#ffffffa6', 1);
    }
    for (let i of [61, 67, 116, 204, 210]) stroke(c, 0, i, w, i, '#10143037', 2);
    fleck(c, w, h, 17000, .12);
  });
  // Clear garment film catches thin streaks of light along diagonal creases.
  const crinkles = tex(512, 256, (c, w, h) => {
    c.fillStyle = '#121212';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 50; j++) {
      const sx = rnd() * w,
        sy = rnd() * h;
      const dir = rnd() * 5,
        len = rnd() * 125 + 14;
      for (let i = 0; i < 5; i++) {
        const a = dir + .55 * rnd(),
          l = len * (.4 + .6 * rnd());
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l);
        c.lineTo(sx + Math.cos(a + .052) * l * .38, sy + Math.sin(a + .052) * l * .38);
        c.fillStyle = 'rgba(255,255,255,' + (.25 + rnd() * .7) + ')';
        c.fill();
      }
    }
    for (let y of [32, 40, 78, 202, 206, 218]) {
      for (let i = 0; i < 32; i++) {
        const x = rnd() * w;
        stroke(c, x, y, x + 18 + rnd() * 51, y + 2 - 5 * rnd(), '#ffffffe0', rnd() * 2.3);
      }
    }
  });
  crinkles.colorSpace = T.NoColorSpace;

  function wrapFilm(material) {
    material.onBeforeCompile = program => {
      program.uniforms.filmFolds = {
        value: crinkles
      };
      program.fragmentShader = 'uniform sampler2D filmFolds;\n' + program.fragmentShader.replace(
        '#include <opaque_fragment>', `
        float crease = texture2D(filmFolds, vMapUv).r;
        float rim = 1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
        vec3 refl = reflect(-normalize(vViewPosition),normal);
        float lights = smoothstep(.68,.99,cos(refl.x*7.+refl.z*4.));
        float sheen = (0.012+rim*rim*.085+lights*.07)*(.16+max(refl.y,0.));
        outgoingLight = outgoingLight*.84+vec3(.92,.96,1.)*(sheen+crease*(.155+rim*.38+lights*.42));
        #include <opaque_fragment>`);
    };
  }
  const carton = tex(512, 512, (c, w, h) => {
    c.fillStyle = '#c8a978';
    c.fillRect(0, 0, w, h);
    fleck(c, w, h, 18000, .09, 2);
    for (let i = 0; i < 512; i += 5) stroke(c, i, 0, i, h, '#38190013');
    c.lineWidth = 6;
    c.strokeStyle = '#785732';
    c.strokeRect(0, 0, w, h);
    c.fillStyle = '#8a613c';
    c.fillRect(254, 0, 4, h);
    c.fillStyle = '#e3bc7ca0';
    c.fillRect(230, 0, 52, h);
    c.fillStyle = '#453829';
    c.font = 'bold 45px sans-serif';
    c.fillText('DENIM', 36, 83);
    c.font = '24px monospace';
    c.fillText('D-024  /  30 PCS', 34, 125);
    c.font = 'bold 62px sans-serif';
    c.fillText('↑↑', 373, 89);
    c.font = '20px sans-serif';
    c.fillText('STYLE     XS   S   M   L   XL', 42, 328);
    for (let i = 0; i < 6; i++) stroke(c, 34, 300 + i * 29, 382, 300 + i * 29, '#453829', 2);
    for (let i of [34, 128, 177, 226, 275, 324, 382]) stroke(c, i, 300, i, 445, '#453829', 2);
    c.fillStyle = '#eee9d9';
    c.fillRect(310, 165, 176, 104);
    for (let i = 324; i < 470; i += 3 + Math.floor(rnd() * 6)) stroke(c, i, 183, i, 231, '#373734', 1 + Math.floor(
      rnd() * 4));
    c.fillStyle = '#292923';
    c.font = '14px monospace';
    c.fillText('T35    024-01', 331, 251);
  });
  const barcode = tex(256, 128, (c, w, h) => {
    c.fillStyle = '#fffcf3';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1e2428';
    c.font = 'bold 26px sans-serif';
    c.fillText('DNM    /    01', 12, 36);
    for (let i = 14; i < w - 14; i += 4 + Math.floor(rnd() * 5)) c.fillRect(i, 49, 1 + Math.floor(rnd() * 4), 57);
  });
  const desktop = tex(512, 284, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#69959e');
    g.addColorStop(.6, '#345770');
    g.addColorStop(1, '#101f39');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 3; j++) {
      c.beginPath();
      c.moveTo(0, h);
      for (let i = 0; i <= w; i += 12) c.lineTo(i, 135 + j * 35 + Math.sin(i * .023 + j) * 23 + rnd() * 17);
      c.lineTo(w, h);
      c.fillStyle = ['#627c8f', '#374f62', '#172b3f'][j];
      c.fill();
    }
    for (let i = 0; i < 7; i++) {
      c.fillStyle = i % 2 ? '#fff4ac' : '#bdddea';
      c.fillRect(10, 8 + i * 34, 12, 13)
    }
    c.fillStyle = '#15222f';
    c.fillRect(0, 266, w, 18);
    for (let j = 0; j < 7; j++) {
      c.fillStyle = ['#a0cce3', '#e9ba7d', '#dce2ed'][j % 3];
      c.fillRect(12 + j * 22, 270, 9, 10)
    }
  });
  const outside = tex(768, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c3def2');
    g.addColorStop(.58, '#fafafa');
    g.addColorStop(1, '#a4bdbe');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) {
      let x = rnd() * w,
        y = 230 + 150 * rnd();
      c.fillStyle = i % 3 ? '#bdd0db' : '#dae1dc';
      c.fillRect(x, y, 54, 320);
      for (let j = 0; j < 11; j++)
        for (let k = 0; k < 5; k++) {
          c.fillStyle = '#849eab77';
          c.fillRect(x + k * 10 + 3, y + j * 16 + 9, 7, 8);
        }
    }
    for (let i = 0; i < 300; i++) {
      c.beginPath();
      c.arc(rnd() * w, h - rnd() * 104, rnd() * 33, 0, 2 * Math.PI);
      c.fillStyle = ['#839d82', '#789779', '#a8b998', '#669281'][i % 4];
      c.fill();
    }
  });
  const plaster = tex(128, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (let [v, col] of [
        [0, '#acaba7'],
        [.07, '#e2e2df'],
        [.45, '#ffffff'],
        [.78, '#e8e5e1'],
        [1, '#a49f97']
      ]) g.addColorStop(v, col);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    fleck(c, w, h, 6000, .036);
  });
  const wood = tex(128, 256, (c, w, h) => {
    c.fillStyle = '#be8752';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 172; i++) {
      let x = rnd() * w;
      stroke(c, x, 0, x + rnd() * 8, h, i % 2 ? '#ffebd234' : '#59392133', .5 + rnd() * 2)
    }
  });
  const paper = mat(0xf3efe3);
  const M = {
    wall: mat(0xebeae4, .75, 0, {
      map: plaster
    }),
    beam: mat(0xd0d0c9),
    ceiling: mat(0xdadbd6, .85, 0, {
      emissive: 0x414345
    }),
    metal: mat(0x7b8283, .43, .28),
    black: mat(0x232931, .48),
    desk: mat(0xecebe4, .4),
    wood: mat(0xffffff, .68, 0, {
      map: wood
    }),
    glass: mat(0xa0c6c3, .12, .1, {
      transparent: true,
      opacity: .17,
      depthWrite: false,
      side: T.DoubleSide
    }),
    frost: mat(0xb7c9c6, .41, 0, {
      transparent: true,
      opacity: .76,
      depthWrite: false,
      side: T.DoubleSide
    }),
    window: new T.MeshBasicMaterial({
      map: outside,
      color: new T.Color(1.35, 1.35, 1.32),
      toneMapped: false
    }),
    light: mat(0xffffff, .2, 0, {
      emissive: 0xfffcf5,
      emissiveIntensity: 3.2
    }),
    box: mat(0xffffff, .83, 0, {
      map: carton
    }),
    sack: mat(0x839478, .74, 0, {
      map: sack,
      vertexColors: true
    }),
    purple: mat(0x7950a1, .32, .025, {
      map: wrapper,
      vertexColors: true
    }),
    paper,
    blue: mat(0x225db1, .44),
    pipe: mat(0x943638, .38, .22),
    leather: mat(0x333130, .47),
    screen: new T.MeshBasicMaterial({
      map: desktop
    }),
    tape: mat(0xf6bb35, .38),
    denim: [],
    barcode: mat(0xfaf7ed, .59, 0, {
      map: barcode
    }),
    silver: mat(0xb8b9b4, .32, .38),
    indigo: mat(0x233748),
    green: mat(0x567842),
    curtain: mat(0xd1c8c0, .92, 0, {
      emissive: 0x534b48
    }),
    stripe: mat(0x907c5c)
  };
  for (const col of [0x263649, 0x465364, 0x71839b, 0x666464, 0x853f52, 0x28282e, 0x6e7178, 0x465983])
    M.denim.push(mat(col, .33, .04, {
      map: wrapper,
      vertexColors: true
    }));
  // Surface relief is sampled in lighting, not baked into the painted colour.
  if(!renderer.software){
    const micro=tex(256,256,(c,w,h)=>{c.fillStyle='#808080';c.fillRect(0,0,w,h);for(let i=0;i<16000;i++){const v=90+Math.floor(rnd()*80);c.fillStyle='rgb('+v+','+v+','+v+')';c.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1)}});
    micro.colorSpace=T.NoColorSpace;repeat(micro,3,3);
    const relief=(m,t,s)=>{const b=t.clone();b.colorSpace=T.NoColorSpace;b.needsUpdate=true;m.bumpMap=b;m.bumpScale=s};
    relief(M.wall,plaster,.018);relief(M.wood,wood,.016);relief(M.sack,sack,.026);
    relief(M.box,carton,.011);relief(M.leather,micro,.009);relief(M.metal,micro,.004);
    for(const m of [...M.denim,M.purple])relief(m,crinkles,.012);
    M.glass.envMapIntensity=.7;M.metal.envMapIntensity=.8;M.silver.envMapIntensity=.85;
  }
  for (let m of [...M.denim, M.purple]) wrapFilm(m);
  // Soft falloff from the windows and shadow at the wall/ceiling junctions.
  function roomLight(material) {
    material.onBeforeCompile = program => {
      program.vertexShader = 'varying vec3 wallPos;\n' + program.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        vec4 v = vec4(transformed,1.0);
        #ifdef USE_INSTANCING
           v=instanceMatrix*v;
        #endif
        wallPos=(modelMatrix*v).xyz;`);
      program.fragmentShader = 'varying vec3 wallPos;\n' + program.fragmentShader.replace(
        '#include <opaque_fragment>', `
        float sky = 1.0-smoothstep(0.,5.6,min(wallPos.z+11.,15.-wallPos.z));
        float edge = min(13.-abs(wallPos.x+4.),min(abs(wallPos.z),abs(5.-wallPos.z)));
        float light = (.69+.63*sky+.105*cos(wallPos.x*1.7+wallPos.z*.56))*mix(.73,1.,smoothstep(0.,.62,edge));
        outgoingLight*=vec3(light,light+.012,light+.026);
        #include <opaque_fragment>`);
    };
  }
  [M.wall, M.ceiling, M.beam].forEach(roomLight);
  return {
    M,
    cloth
  };
}

// Reflect a reduced view of the actual room across y=0. Reproject the last
// texture while moving, so mobile devices need not render a second scene every frame.
export function floorSurface(T, renderer, scene, tex, rnd, obs, contact) {
  const tile = tex(768, 768, (c, w, h) => {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        let x = i * 192,
          y = j * 192,
          b = Math.floor(rnd() * 7);
        c.fillStyle = 'rgb(' + (177 + b) + ',' + (145 + b) + ',' + (126 + b) + ')';
        c.fillRect(x, y, 192, 192);
        c.strokeStyle = '#6d5a50';
        c.lineWidth = 1.95;
        c.strokeRect(x, y, 192, 192);
        c.strokeStyle = '#dac5b990';
        c.lineWidth = 1;
        c.strokeRect(x + 1.7, y + 1.7, 188.6, 188.6);
        for (let a = 0; a < 8; a++) {
          c.fillStyle = '#52423062';
          c.fillRect(x + 2 + rnd() * 187, y + 2 + rnd() * 187, rnd() * 2 + .5, .8);
        }
      }
    for (let i = 0; i < 62000; i++) {
      c.fillStyle = i % 2 ? '#0000000d' : '#ffffff0f';
      c.fillRect(rnd() * w, rnd() * h, rnd() * 3, rnd() * 1.4);
    }
    for (let i = 0; i < 320; i++) {
      let x = rnd() * w,
        y = rnd() * h;
      c.strokeStyle = '#3e2f281f';
      c.lineWidth = .7;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + rnd() * 16, y + rnd() * 4);
      c.stroke();
    }
  });
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  const ao = tex(832, 832, (c, w, h) => {
    c.fillStyle = '#d7d7d7';
    c.fillRect(0, 0, w, h);
    c.translate(544, 352);
    c.scale(32, 32);
    for (let [x, z, r, l] of [
        [-4.9, -10, 6, 1],
        [-16, 2.35, 5, .82],
        [-16, 7.05, 5, .82],
        [-13, 14, 5, .68],
        [4, -10.5, 8, 1],
        [4, 14, 7, .6],
        [-6, 14, 6, .65],
        [3, 2, 4, .5]
      ]) {
      let g = c.createRadialGradient(x, z, 0, x, z, r);
      g.addColorStop(0, 'rgba(255,255,255,' + l + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(x - r, z - r, r * 2, r * 2);
    }
    for (let {
        x,
        z,
        w,
        d,
        h
      }
      of [...obs, ...contact]) {
      for (let [pad, alpha] of [
          [.04, .30],
          [.12, .17],
          [.23, .11],
          [.36, .083],
          [.54, .055]
        ]) {
        let p = pad * Math.min(1, h + .14);
        c.beginPath();
        c.roundRect(x - w / 2 - p, z - d / 2 - p, w + 2 * p, d + 2 * p, Math.max(.015, p + .02));
        c.fillStyle = 'rgba(0,0,0,' + alpha + ')';
        c.fill();
      }
    }
  });
  ao.colorSpace = T.NoColorSpace;
  const size = 320,
    rt = new T.WebGLRenderTarget(size, 192, {
      minFilter: T.LinearMipmapLinearFilter,
      generateMipmaps: true
    });
  const reflected = new T.PerspectiveCamera(),
    flipY = new T.Matrix4().makeScale(1, -1, 1),
    flipX = new T.Matrix4().makeScale(-1, 1, 1);
  const proj = new T.Matrix4();
  const fm = new T.ShaderMaterial({
    uniforms: {
      tile: {
        value: tile
      },
      shade: {
        value: ao
      },
      mirror: {
        value: rt.texture
      },
      proj: {value: proj}, detail:{value:0}
    },
    vertexShader: `
      uniform mat4 proj;
      varying vec4 ref; varying vec3 pos;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        pos=p.xyz; ref=proj*p;gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      varying vec4 ref; varying vec3 pos;
      uniform sampler2D tile,shade,mirror; uniform float detail;
      void main(){
        vec3 V=normalize(cameraPosition-pos);
        vec2 uv=pos.xz/2.48;
        vec3 clay=texture2D(tile,uv).rgb;
        float light=texture2D(shade,vec2((17.+pos.x)/26.,(15.-pos.z)/26.)).r;
        vec2 sampleUV=ref.xy/max(.001,ref.w)*.5+.5;
        vec2 warp=vec2(sin(pos.z*119.0)*.00067, sin(pos.x*76.)*.00084)+(clay.rg-vec2(.45,.29))*.035;
        vec2 suv=clamp(sampleUV+warp,vec2(.003),vec2(.997));
        vec3 r=texture2D(mirror,suv,mix(1.6,.85,detail)).rgb;
        float hot=pow(max(0.,min(1.,dot(r,vec3(.29,.6,.11)))),4.);
        float fres=.065+.32*pow(1.-clamp(V.y,0.,1.),3.);
        float micro=sin(pos.x*390.)*sin(pos.z*360.)*.013*detail;
        vec3 lit=clay*(.45+light*.52);
        vec3 col=mix(lit,r,fres)+hot*vec3(.40,.43,.46)+micro;
        gl_FragColor=vec4(col*light,1.);
        #include <colorspace_fragment>
      }`
  });
  // Follow the exterior corner behind the studio. UVs retain the original
  // ambient-occlusion coordinates for the software renderer.
  const outline = [[-17,0],[-17,-15],[9,-15],[9,11],[-9,11],[-9,0]];
  const tiles = new T.ShapeGeometry(new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y))));
  const {position,uv} = tiles.attributes;
  for(let i=0;i<position.count;i++) uv.setXY(i,(position.getX(i)+17)/26,(position.getY(i)+15)/26);
  const floor = new T.Mesh(tiles, fm);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  if (renderer.software) return camera => renderer.render(scene, camera);
  const last = new T.Vector3(1e3, 0, 0),
    rot = new T.Quaternion();
  let next = 0,
    high = false, level='normal';
  return function draw(camera, now, quality) {
    if (quality !== level) {
      level=quality;high=quality!=='normal';
      const ultra=quality==='ultra';rt.setSize(ultra?1024:high?640:320,ultra?576:high?352:192);
      fm.uniforms.detail.value=ultra?1:high?.5:0;next=0;
    }
    const dist = last.distanceToSquared(camera.position),
      angle = rot.angleTo(camera.quaternion);
    if (now >= next || dist > .17 || angle > .145) {
      camera.updateMatrixWorld();
      reflected.projectionMatrix.copy(camera.projectionMatrix);
      reflected.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      reflected.matrixAutoUpdate = false;
      reflected.matrix.copy(flipY).multiply(camera.matrixWorld).multiply(flipX);
      reflected.matrixWorldNeedsUpdate = true;
      reflected.updateMatrixWorld(true);
      proj.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse);
      floor.visible = false;
      renderer.setRenderTarget(rt);
      renderer.render(scene, reflected);
      renderer.setRenderTarget(null);
      floor.visible = true;
      last.copy(camera.position);
      rot.copy(camera.quaternion);
      next = now + (level==='ultra'?85:(dist < .0001 && angle < .004)?525:high?55:134);
    }
    renderer.render(scene, camera);
  };
}
